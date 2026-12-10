// Speaks each narration line with Microsoft Edge's natural voices and saves it as a WAV.
// Why this way: Edge lists its natural (online) voices only when it runs as a normal browser; Playwright's automation
// flags hide them. And Edge plays them outside the tab, so a tab recording cannot hear them. So Edge is started
// normally (attached over the DevTools port), each line is spoken with speechSynthesis, and what Windows plays is
// recorded with a small WASAPI loopback recorder (REC_TOOLS/loopback/out/loopback.exe, built with NAudio), then
// trimmed and converted to 24 kHz mono 16-bit here (toVoiceWav), with no other tool.
// Keep the PC quiet while it runs: anything else Windows plays in those seconds is recorded too.
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { existsSync, mkdtempSync, rmSync, statSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export const NATURAL = { OBI: 'Microsoft Andrew Online (Natural) - English (United States)', OGE: 'Microsoft Ava Online (Natural) - English (United States)' };
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(existsSync);

export async function edgeSpeak(lines, tools) {
  const require = createRequire(join(tools, 'package.json'));
  const { chromium } = require('playwright');
  const loopback = join(tools, 'loopback/out/loopback.exe');
  if (!existsSync(loopback)) throw new Error(`Loopback recorder missing: ${loopback}`);
  const todo = lines.filter((l) => !existsSync(l.file));
  if (!todo.length) return `made 0 of ${lines.length} lines (Edge natural voices)`;
  const prof = mkdtempSync(join(tmpdir(), 'edge-voices-'));
  const port = 9400 + Math.floor(Math.random() * 400);
  const edge = spawn(EDGE, [`--remote-debugging-port=${port}`, `--user-data-dir=${prof}`, '--no-first-run', '--autoplay-policy=no-user-gesture-required', '--window-position=0,0', '--window-size=500,300', 'about:blank'], { stdio: 'ignore' });
  let browser;
  try {
    for (let i = 0; i < 40 && !browser; i++) { await new Promise((r) => setTimeout(r, 300)); browser = await chromium.connectOverCDP(`http://127.0.0.1:${port}`).catch(() => null); }
    if (!browser) throw new Error('Edge did not open its DevTools port');
    const page = browser.contexts()[0].pages()[0] || await browser.contexts()[0].newPage();
    await page.goto('about:blank');
    const have = await page.evaluate(async (want) => {
      for (let i = 0; i < 120; i++) { const v = speechSynthesis.getVoices(); if (want.every((w) => v.some((x) => x.name === w))) return true; await new Promise((r) => setTimeout(r, 250)); }
      return speechSynthesis.getVoices().filter((v) => /Natural/.test(v.name)).map((v) => v.name);
    }, [...new Set(todo.map((l) => l.voice))]);
    if (have !== true) throw new Error(`Natural voices not available: ${JSON.stringify(have).slice(0, 300)}`);
    let made = 0;
    for (const l of todo) {
      // The online natural voices sometimes answer "synthesis-failed"; retry a line up to 3 times (capped), then stop.
      for (let attempt = 1; ; attempt++) {
      const raw = l.file.replace(/\.wav$/, '.raw.wav');
      const rec = spawn(loopback, [raw], { stdio: ['pipe', 'pipe', 'inherit'] });
      await new Promise((res, rej) => { rec.stdout.on('data', (d) => /ready/.test(String(d)) && res()); rec.on('exit', () => rej(new Error('loopback exited early'))); });
      await new Promise((r) => setTimeout(r, 250));
      const ok = await page.evaluate(({ text, voice, rate }) => new Promise((res) => {
        const u = new SpeechSynthesisUtterance(text);
        u.voice = speechSynthesis.getVoices().find((v) => v.name === voice); u.rate = rate;
        u.onend = () => res(true); u.onerror = (e) => res('error: ' + e.error);
        speechSynthesis.speak(u);
        setTimeout(() => res('timeout'), 60000);
      }), { text: l.text, voice: l.voice, rate: l.rate });
      await new Promise((r) => setTimeout(r, 300));
      rec.stdin.write('\n');
      await new Promise((r) => rec.on('exit', r));
      if (ok !== true) { rmSync(raw, { force: true }); if (attempt < 3) { await new Promise((r) => setTimeout(r, 3000 * attempt)); continue; } throw new Error(`Line failed after ${attempt} tries (${ok}): ${l.text.slice(0, 60)}`); }
      toVoiceWav(raw, l.file);
      rmSync(raw, { force: true });
      if (statSync(l.file).size < 24000) throw new Error(`Line came out silent: ${l.text.slice(0, 60)} (is the PC muted or another output selected?)`);
      made++;
      break;
      }
    }
    return `made ${made} of ${lines.length} lines (Edge natural voices)`;
  } finally {
    await browser?.close().catch(() => {});
    const gone = new Promise((r) => edge.once('exit', r)); edge.kill(); await Promise.race([gone, new Promise((r) => setTimeout(r, 5000))]);
    // Edge can hold its profile for a moment after exit; a leftover temp folder is harmless
    for (let i = 0; i < 10; i++) { try { rmSync(prof, { recursive: true, force: true }); break; } catch { await new Promise((r) => setTimeout(r, 500)); } }
  }
}

// The loopback WAV is the mixer's format (usually 32-bit float, 48 kHz, stereo). Mix to mono, trim the silence at both
// ends (keeping 120 ms either side), resample to 24 kHz by averaging pairs (or linear for other rates), write PCM 16-bit.
export function toVoiceWav(src, dest) {
  const b = readFileSync(src);
  let p = 12, fmt = null, data = null;
  while (p + 8 <= b.length) {
    const id = b.toString('ascii', p, p + 4), n = b.readUInt32LE(p + 4);
    if (id === 'fmt ') fmt = { tag: b.readUInt16LE(p + 8), ch: b.readUInt16LE(p + 10), rate: b.readUInt32LE(p + 12), bits: b.readUInt16LE(p + 22), ext: n >= 40 ? b.readUInt16LE(p + 32) : 0 };
    if (id === 'data') { data = b.subarray(p + 8, p + 8 + Math.min(n, b.length - p - 8)); break; }
    p += 8 + n + (n & 1);
  }
  if (!fmt || !data) throw new Error('Not a WAV: ' + src);
  const float = fmt.tag === 3 || (fmt.tag === 0xfffe && fmt.bits === 32 && fmt.ext !== 1);
  const bps = fmt.bits / 8, frames = Math.floor(data.length / (bps * fmt.ch));
  const read = (i) => (float ? data.readFloatLE(i) : bps === 2 ? data.readInt16LE(i) / 32768 : data.readInt32LE(i) / 2147483648);
  const mono = new Float32Array(frames);
  for (let f = 0; f < frames; f++) { let v = 0; for (let c = 0; c < fmt.ch; c++) v += read((f * fmt.ch + c) * bps); mono[f] = v / fmt.ch; }
  const thr = 0.003, keep = Math.round(fmt.rate * 0.12);
  let a = 0, z = frames - 1;
  while (a < frames && Math.abs(mono[a]) < thr) a++;
  while (z > a && Math.abs(mono[z]) < thr) z--;
  if (z <= a) throw new Error('Silent recording: ' + src);
  a = Math.max(0, a - keep); z = Math.min(frames - 1, z + keep);
  const out = 24000, n = Math.floor((z - a + 1) * out / fmt.rate);
  const pcm = Buffer.alloc(44 + n * 2);
  for (let i = 0; i < n; i++) {
    const x = a + i * fmt.rate / out, j = Math.floor(x), t = x - j;
    const v = fmt.rate === 2 * out ? (mono[j] + (mono[j + 1] ?? mono[j])) / 2 : mono[j] * (1 - t) + (mono[j + 1] ?? mono[j]) * t;
    pcm.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(v * 32767))), 44 + i * 2);
  }
  pcm.write('RIFF', 0); pcm.writeUInt32LE(36 + n * 2, 4); pcm.write('WAVE', 8); pcm.write('fmt ', 12);
  pcm.writeUInt32LE(16, 16); pcm.writeUInt16LE(1, 20); pcm.writeUInt16LE(1, 22); pcm.writeUInt32LE(out, 24); pcm.writeUInt32LE(out * 2, 28);
  pcm.writeUInt16LE(2, 32); pcm.writeUInt16LE(16, 34); pcm.write('data', 36); pcm.writeUInt32LE(n * 2, 40);
  writeFileSync(dest, pcm);
}
