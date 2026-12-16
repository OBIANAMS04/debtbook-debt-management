// Pre-render every guided-tour line in natural voices, so the tour speaks the same in Chrome, Edge, Firefox and Safari.
// Chrome on Windows has no Microsoft natural voices in speechSynthesis; Edge does. So each line is spoken once by Edge's
// "Andrew Online (Natural)" (OBI) or "Ava Online (Natural)" (Oge), captured by the loopback recorder, and saved next to
// the page as tour-audio/<key>.wav with tour-audio/index.json ({ key: seconds }). tour-audio/words.json ({ key: [seconds
// at which each word of the line starts] }, from Edge's word boundaries) lets the spot-zoom land as each box is named. The tour engine plays a clip when one
// exists for the line and falls back to live natural voices, then to captions only.
//   node framework/recordings/studio/tour-audio.mjs <page.html> [<page.html> ...]
// Clip name = FNV-1a 32-bit hex of "WHO|line text" (whitespace collapsed), the same hash the tour engine computes, so a
// reworded line gets a new clip. The render cache under rec-tools is keyed by sha1 of who, voice and spoken text.
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync, unlinkSync, copyFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { edgeSpeak, edgeTimes, timesFile, onsetSeconds, wordTimes, NATURAL } from './tts-edge.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const TOOLS = process.env.REC_TOOLS || resolve(here, '../../../../rec-tools');
const CACHE = join(TOOLS, 'out', 'tour-audio');
mkdirSync(CACHE, { recursive: true });

// Same spoken forms the tour engines use, so the clip says what the live voice would say.
const SAY = [[/\bOBI\b/g, 'Obi'], [/\bOGE\b|\bOge\b/g, 'Ogheh'], [/\bTxDOT\b/g, 'Tex-Dot'], [/\bSOW\b/g, 'S.O.W.'], [/\bRFO\b/g, 'R.F.O.'],
  [/\bESBD\b/g, 'E.S.B.D.'], [/\bN-0?(\d+)\b/g, 'N-$1'], [/\bGASB\b/g, 'gas-bee'], [/\b2020B\b/g, 'twenty-twenty B']];
const speakable = (s) => SAY.reduce((t, r) => t.replace(r[0], r[1]), String(s || ''));
const clean = (s) => String(s || '').replace(/\s+/g, ' ').trim();
export const keyOf = (who, text) => { let h = 0x811c9dc5; for (const ch of who + '|' + clean(text)) { h ^= ch.codePointAt(0); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16).padStart(8, '0'); };
const cacheOf = (who, text) => createHash('sha1').update(who + '|' + clean(text)).digest('hex').slice(0, 12);

const decode = (s) => s.replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
function linesOf(html) {
  const out = [];
  const re = /data-(?:tour|say)-script="([^"]*)"/g;
  let m;
  while ((m = re.exec(html))) {
    for (const raw of decode(m[1]).split('||')) {
      const s = raw.trim(); if (!s) continue;
      const mm = /^(OBI|OGE)\s*:\s*([\s\S]*)$/i.exec(s);
      const who = mm ? mm[1].toUpperCase() : 'OBI', text = clean(mm ? mm[2] : s);
      if (/[A-Za-z0-9]/.test(text)) out.push({ who, text }); // a pause beat such as "..." stays silent
    }
  }
  return out;
}
const wavSeconds = (f) => { const b = readFileSync(f); return (b.length - 44) / b.readUInt32LE(28); };

const pages = process.argv.slice(2);
if (!pages.length) { console.error('usage: node tour-audio.mjs <page.html> ...'); process.exit(2); }
const jobs = new Map();
const perPage = pages.map((p) => {
  const lines = linesOf(readFileSync(p, 'utf8'));
  for (const l of lines) {
    const key = cacheOf(l.who, l.text);
    if (!jobs.has(key)) jobs.set(key, { key, file: join(CACHE, key + '.wav'), text: speakable(l.text), voice: NATURAL[l.who], rate: l.who === 'OBI' ? 0.95 : 1.0 });
  }
  return { page: p, keys: [...new Map(lines.map((l) => [keyOf(l.who, l.text), cacheOf(l.who, l.text)])).entries()], texts: new Map(lines.map((l) => [keyOf(l.who, l.text), l.text])) };
});
console.log(await edgeSpeak([...jobs.values()], TOOLS));
console.log(await edgeTimes([...jobs.values()], TOOLS));

for (const { page, keys, texts } of perPage) {
  const dir = join(dirname(page), 'tour-audio');
  mkdirSync(dir, { recursive: true });
  const index = {};
  for (const [k, c] of keys) { copyFileSync(join(CACHE, c + '.wav'), join(dir, k + '.wav')); index[k] = Math.round(wavSeconds(join(dir, k + '.wav')) * 100) / 100; }
  for (const f of readdirSync(dir)) if (f.endsWith('.wav') && !(f.slice(0, -4) in index)) unlinkSync(join(dir, f)); // drop clips no line uses
  writeFileSync(join(dir, 'index.json'), JSON.stringify(index, null, 1) + '\n');
  const words = {};
  for (const [k, c] of keys) {
    const wav = join(CACHE, c + '.wav'), tf = timesFile(wav);
    if (!existsSync(tf)) continue;
    const t = wordTimes(texts.get(k), SAY, JSON.parse(readFileSync(tf, 'utf8')), onsetSeconds(wav));
    if (t) words[k] = t; else console.warn(`  timings do not fit the spoken text: ${texts.get(k).slice(0, 60)}`);
  }
  writeFileSync(join(dir, 'words.json'), JSON.stringify(words) + '\n');
  const secs = Object.values(index).reduce((a, b) => a + b, 0);
  console.log(`${page}: ${keys.length} clips, ${Math.round(secs)} s of speech -> ${dir}`);
}
