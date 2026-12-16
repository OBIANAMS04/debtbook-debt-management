// Records the DebtBook demo-prep videos: node framework/recordings/studio/record.mjs [plan ...]
// Needs `node scripts/serve.mjs` running (http://localhost:4400) and a tools folder with Playwright
// (REC_TOOLS, default ../rec-tools next to this repo: `npm i playwright fix-webm-duration`). Uses the installed Edge.
// 1. Each narration line is spoken to a WAV with natural voices: OBI = Andrew (male), Oge = Ava (always a natural female voice).
//    Edge's natural voices by default (tts-edge.mjs); Azure neural voices when OBI's own key is set. Never the robotic Windows voices.
// 2. Edge opens stage.html, which captures its own tab (picture and sound) with MediaRecorder.
// 3. The plan runs: decks change slide, the live workspace is clicked for real, each line plays and is captioned.
// 4. The recording is given its duration (so players can seek) and saved to framework/recordings/videos/<plan>.webm.
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync, appendFileSync, copyFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { plans, say as spoken, SAY_RULES } from './plans.mjs';
import { edgeSpeak, edgeTimes, timesFile, onsetSeconds, wordTimes, NATURAL } from './tts-edge.mjs';

const here = fileURLToPath(new URL('.', import.meta.url));
const repo = resolve(here, '../../..');
const tools = process.env.REC_TOOLS || resolve(repo, '../rec-tools');
const require = createRequire(join(tools, 'package.json'));
const { chromium } = require('playwright');
const fixWebm = readFileSync(require.resolve('fix-webm-duration'), 'utf8');
const ORIGIN = 'http://localhost:4400/';
// The voice cache is shared (named by a hash of voice and text); this repo's takes go in their own folder so another
// project's studio never overwrites them.
const cache = join(tools, 'out');
const work = join(tools, 'out', 'debtbook');
const samples = join(repo, 'framework/recordings/sample-files');
const videos = join(repo, 'framework/recordings/videos');
mkdirSync(work, { recursive: true });
mkdirSync(videos, { recursive: true });

// Voices. With AZURE_SPEECH_KEY and AZURE_SPEECH_REGION set (Obi's own Azure AI Speech resource; free tier F0 is
// enough), the lines are spoken by Microsoft's neural voices through the official Azure text-to-speech REST API.
// Without them, Edge's natural voices are used (tts-edge.mjs). The key is read from the environment, never stored here.
const AZURE = process.env.AZURE_SPEECH_KEY && process.env.AZURE_SPEECH_REGION;
const VOICE = AZURE
  ? { OBI: { voice: 'en-US-AndrewMultilingualNeural', rate: '-4%' }, OGE: { voice: 'en-US-AvaMultilingualNeural', rate: '0%' } }
  : { OBI: { voice: NATURAL.OBI, rate: 1.0 }, OGE: { voice: NATURAL.OGE, rate: 1.0 } };
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
async function azureSpeak(lines) {
  let made = 0;
  for (const l of lines) {
    if (existsSync(l.file)) continue;
    const ssml = `<speak version="1.0" xml:lang="en-US"><voice name="${l.voice}"><prosody rate="${l.rate}">${esc(l.text)}</prosody></voice></speak>`;
    const r = await fetch(`https://${process.env.AZURE_SPEECH_REGION}.tts.speech.microsoft.com/cognitiveservices/v1`, {
      method: 'POST',
      headers: { 'Ocp-Apim-Subscription-Key': process.env.AZURE_SPEECH_KEY, 'Content-Type': 'application/ssml+xml', 'X-Microsoft-OutputFormat': 'riff-24khz-16bit-mono-pcm', 'User-Agent': 'demo-prep-studio' },
      body: ssml,
    });
    if (!r.ok) throw new Error(`Azure speech ${r.status}: ${await r.text()}`);
    writeFileSync(l.file, Buffer.from(await r.arrayBuffer()));
    made++;
  }
  return `made ${made} of ${lines.length} lines (Azure neural voices)`;
}
// The tour engine's clip name: FNV-1a 32-bit hex of WHO|text (as in tour-audio.mjs and tour-snippet.html).
const keyOf = (who, text) => { let h = 0x811c9dc5; for (const ch of who + '|' + String(text || '').replace(/\s+/g, ' ').trim()) { h ^= ch.codePointAt(0); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16).padStart(8, '0'); };
const wavSeconds = (f) => { const b = readFileSync(f); const d = b.indexOf('data', 12); return b.readUInt32LE(d + 4) / b.readUInt32LE(28); };

async function record(name) {
  const plan = plans[name];
  if (!plan) throw new Error(`No plan called ${name}`);
  // 1. Voices.
  const audio = join(cache, 'audio');
  mkdirSync(audio, { recursive: true });
  // A deck narrated with its own guided-tour lines (plan.tourAudio: the deck's tour-audio folder) uses the deck's clips
  // and word timings, so the video says each line exactly as the tour does (same natural voice, same pace).
  const tourDir = plan.tourAudio && join(repo, plan.tourAudio);
  const tourWords = tourDir && existsSync(join(tourDir, 'words.json')) ? JSON.parse(readFileSync(join(tourDir, 'words.json'), 'utf8')) : {};
  const lines = plan.steps.filter((s) => s.say).flatMap((s) => {
    const k = tourDir && keyOf(s.say, s.text);
    if (k && existsSync(join(tourDir, k + '.wav')) && tourWords[k]) { s.wav = 'tour-' + k + '.wav'; copyFileSync(join(tourDir, k + '.wav'), join(audio, s.wav)); s.tourTimes = tourWords[k]; return []; }
    return [(() => {
    const v = { ...VOICE[s.say], ...(!AZURE && plan.rate ? { rate: plan.rate } : {}) };
    const text = spoken(s.text);
    const id = createHash('sha1').update(`${v.voice}|${v.rate}|${text}`).digest('hex').slice(0, 16);
    s.wav = `${id}.wav`;
    return { file: join(audio, s.wav), voice: v.voice, rate: v.rate, text };
    })()];
  });
  const fromTour = plan.steps.filter((s) => s.tourTimes).length;
  if (fromTour) console.log(`${fromTour} lines from the deck's own tour clips (${plan.tourAudio})`);
  writeFileSync(join(work, `${name}.lines.json`), JSON.stringify(lines));
  console.log(AZURE ? await azureSpeak(lines) : await edgeSpeak(lines, tools));
  // Word timings (Edge word boundaries), so each ring lands as its box is named. Azure lines have none: rings then
  // go at the start of the line.
  if (!AZURE) console.log(await edgeTimes(lines, tools));
  plan.steps.filter((s) => s.say).forEach((s) => {
    if (s.tourTimes) { s.times = s.tourTimes; return; }
    const f = join(audio, s.wav), tf = timesFile(f);
    s.times = existsSync(tf) ? wordTimes(s.text, SAY_RULES, JSON.parse(readFileSync(tf, 'utf8')), onsetSeconds(f)) : null;
    if (!s.times) console.warn(`  no word timings: ${s.text.slice(0, 60)}`);
  });
  const said = plan.steps.filter((s) => s.say), talk = said.reduce((t, s) => t + wavSeconds(join(audio, s.wav)), 0);
  console.log(`${name}: ${said.length} lines, ${Math.round(talk)} s of speech`);

  // 2. Stage.
  // A real window (no emulated viewport) at scale 1, sized so the page area is exactly 1280 x 720: tab capture
  // records the real window, so an emulated viewport would record a blank surface.
  const browser = await chromium.launch({ channel: 'msedge', headless: false, args: ['--auto-accept-this-tab-capture', '--autoplay-policy=no-user-gesture-required', '--force-device-scale-factor=1', '--window-size=1296,860', '--window-position=0,0'] });
  const page = await browser.newPage({ viewport: null });
  await page.goto(ORIGIN + 'framework/recordings/studio/stage.html');
  const cdp = await page.context().newCDPSession(page);
  const { windowId } = await cdp.send('Browser.getWindowForTarget');
  const fit = async () => {
    for (let i = 0; i < 5; i++) {
      const [w, h] = await page.evaluate(() => [innerWidth, innerHeight]);
      if (w === 1280 && h === 720) return;
      const { bounds } = await cdp.send('Browser.getWindowBounds', { windowId });
      await cdp.send('Browser.setWindowBounds', { windowId, bounds: { width: bounds.width + 1280 - w, height: bounds.height + 720 - h } });
      await page.waitForTimeout(400);
    }
  };
  await fit();
  console.log('  page area', await page.evaluate(() => `${innerWidth}x${innerHeight} at ${devicePixelRatio}x`));
  await page.route('**/__studio_audio/*', (r) => r.fulfill({ path: join(audio, r.request().url().split('/').pop()), contentType: 'audio/wav' }));
  const out = join(work, `${name}.webm`);
  writeFileSync(out, '');
  await page.exposeFunction('studioChunk', (b64) => appendFileSync(out, Buffer.from(b64, 'base64')));
  await page.reload();
  await page.addScriptTag({ content: fixWebm });
  await page.evaluate((t) => window.studio.tag(t), plan.title);
  const voiced = (x) => (AZURE && typeof x === 'string' ? x.replace(/synthetic Windows voices?/g, 'synthetic Microsoft natural voices') : x);
  // the corner tag already says natural synthetic voices (Edge or Azure)
  await page.evaluate(async () => {
    const stream = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 24, width: 1280, height: 720, cursor: 'never' }, audio: { suppressLocalAudioPlayback: false }, preferCurrentTab: true });
    const rec = new MediaRecorder(stream, { mimeType: 'video/webm;codecs=vp9,opus', videoBitsPerSecond: 700000, audioBitsPerSecond: 64000 });
    window.__rec = { rec, stream, chunks: [], t0: performance.now() };
    rec.ondataavailable = (e) => e.data.size && window.__rec.chunks.push(e.data);
    rec.start(1000);
  });
  // Edge shows a "sharing this tab" bar once capture starts, which shortens the page: fit it back to 1280 x 720.
  await page.waitForTimeout(800);
  await fit();
  console.log('  page area while recording', await page.evaluate(() => `${innerWidth}x${innerHeight}`));

  // 3. The plan.
  const frame = () => page.frame({ name: 'screen' });
  let deckUrl = null, ringed = false;
  // Spot-zoom on deck slides (standing rule 2026-11-24; 2026-12-15 timed to the words): the deck's own tour engine
  // (framework/tour-snippet.html, injected into a deck that has none) plans which boxes each line names and at which
  // word, exactly as the deck's guided tour does; each ring is then timed to that word in this line's clip.
  const snippet = readFileSync(join(repo, 'framework/tour-snippet.html'), 'utf8');
  const box = (r) => r && { x: Math.max(4, r.x), y: Math.max(4, r.y), width: Math.min(r.width, 1270 - Math.max(4, r.x)), height: Math.min(r.height, r.vh - 10 - Math.max(4, r.y)) };
  const deckMoves = async (s, hold) => {
    const f = frame();
    await f.evaluate((html) => {
      if (window.__tour && window.__tour.planText) return;
      const d = document.createElement('div'); d.innerHTML = html;
      Array.from(d.childNodes).forEach((n) => { if (n.tagName === 'SCRIPT') { const x = document.createElement('script'); x.textContent = n.textContent; document.body.append(x); } else document.body.append(n); });
    }, snippet);
    await hideTour();
    const plan = await f.evaluate(([text, times, hold]) => {
      const root = (window.__deck && window.__deck.stage) || [...document.querySelectorAll('.slide')].find((x) => !x.hidden && x.getClientRects().length) || document.querySelector('main') || document.body;
      return window.__tour.planText(text, root, times, hold).map((p) => { const r = p.el.getBoundingClientRect(); return { at: p.at, r: { x: r.x, y: r.y, width: r.width, height: r.height, vh: innerHeight }, text: (function t(n) { return n.nodeType === 3 ? n.textContent : n.nodeType === 1 ? Array.from(n.childNodes).map(t).join(' ') : ''; })(p.el).replace(/\s+/g, ' ').trim(), head: p.el === root || /^H[1-3]$/.test(p.el.tagName) }; });
    }, [s.text, s.times, hold]).catch((e) => { console.warn('  planner:', e.message.split('\n')[0]); return []; });
    return plan.map((p) => ({ t: p.at === 0 || !s.times ? 0 : Math.max(0, s.times[Math.min(p.at, s.times.length - 1)] - LEAD), box: box(p.r), text: p.text }));
  };
  // A ring step waits for the next line and lands on the word that names its box: the step's at: 'phrase' if it has
  // one, else the first word of the line that the box shows; else at the start of the line.
  const LEAD = 0.3;
  const wordAt = (s, ringText, at) => {
    const words = s.text.split(/\s+/);
    if (at) { const want = at.toLowerCase().split(/\s+/); for (let i = 0; i + want.length <= words.length; i++) if (want.every((w, j) => words[i + j].toLowerCase().replace(/[^a-z0-9'-]/g, '') === w.replace(/[^a-z0-9'-]/g, ''))) return i; console.warn(`  at "${at}" not in: ${s.text.slice(0, 60)}`); return 0; }
    const norm = (w) => w.toLowerCase().replace(/[^a-z0-9]/g, '').replace(/s$/, '');
    const have = new Set(String(ringText || '').split(/\s+/).map(norm).filter((w) => w.length > 2));
    const skip = new Set(['the', 'and', 'for', 'with', 'who', 'what', 'this', 'that', 'its', 'now', 'here', 'then', 'there', 'are', 'was', 'has', 'have', 'one', 'two', 'all', 'not', 'obi', 'oge', 'into', 'from', 'when', 'where', 'but', 'each', 'every', 'which', 'she', 'his', 'her', 'him', 'they', 'can', 'just', 'run']);
    const i = words.findIndex((w) => { const n = norm(w); return n.length > 2 && !skip.has(n) && have.has(n); });
    return i < 0 ? 0 : i;
  };
  // Several ring steps in a row each wait for their own word in the next line ("the filings list ... the Series 2020B
  // notice": the table, then the row).
  let pendingRings = [], current = { text: '' };
  const spotLog = [];
  const applyPending = async () => { const p = pendingRings.pop(); pendingRings = []; if (!p) return; await page.evaluate((b) => window.studio.ring(b), p.box); current = { text: p.text }; };
  // Decks hide their own tour button; a plan's deckCss (e.g. tighter padding) makes a slide fit the recording frame.
  const hideTour = async () => frame().addStyleTag({ content: '.tour-launch,#tour-launch,.tour-panel{display:none!important}' + (plan.deckCss || '') }).catch(() => {});
  const target = (t) => {
    const f = frame();
    if (t === 'notice') return f.locator('main .notice[role=status], main .notice[role=alert]').first();
    if (t.startsWith('button:')) return f.getByRole('button', { name: t.slice(7) }).first();
    if (t.startsWith('text:')) return f.getByText(t.slice(5)).first();
    return f.locator(t).first();
  };
  const settle = (ms = 700) => page.waitForTimeout(ms);
  let drift = 0;
  // Watch the page area all the way through, not only between steps: when Edge resizes it (the sharing bar comes
  // or goes, the window is nudged), fit it back within a quarter of a second and log when it happened.
  const t0 = Date.now(); let fitting = false;
  const watch = setInterval(async () => {
    if (fitting) return; fitting = true;
    try {
      const [w, h] = await page.evaluate(() => [innerWidth, innerHeight]);
      if (w !== 1280 || h !== 720) { drift++; console.log(`  drift at ${((Date.now() - t0) / 1000).toFixed(1)} s: ${w}x${h}`); await fit(); }
    } catch {} finally { fitting = false; }
  }, 250);
  for (const s of plan.steps) {
    if (pendingRings.length && !s.say && !s.pause && s.ring === undefined) await applyPending();
    // Keep the page area at exactly 1280 x 720 all the way through: if Edge resizes it (a bar appears, the window
    // is nudged), the capture would shrink the picture into black borders.
    const [vw, vh] = await page.evaluate(() => [innerWidth, innerHeight]);
    if (vw !== 1280 || vh !== 720) { drift++; await fit(); }
    if (s.card !== undefined) { await page.evaluate((c) => window.studio.card(c), s.card && { ...s.card, body: (s.card.body || []).map(voiced) }); if (s.hold) await settle(s.hold); }
    if (s.deck) {
      if (deckUrl !== s.deck) { await page.evaluate((u) => window.studio.load(u), ORIGIN + s.deck); deckUrl = s.deck; await hideTour(); await settle(600); }
      await frame().evaluate((n) => { location.hash = '#s' + n; }, s.slide);
      ringed = false; current = { text: '' }; await page.evaluate(() => window.studio.ring(null));
      await settle(600);
    } else if (s.slide) {
      ringed = false; current = { text: '' }; await page.evaluate(() => window.studio.ring(null));
      await frame().evaluate((n) => { location.hash = '#s' + n; }, s.slide);
      await settle(700);
    }
    if (s.ws) {
      deckUrl = null; ringed = false; current = { text: "" };
      await page.evaluate((u) => window.studio.load(u), `${ORIGIN}workspace/#/${s.ws}`);
      await frame().waitForSelector('main h1');
      await settle(900);
    }
    if (s.load) {
      deckUrl = null; ringed = false; current = { text: "" };
      await page.evaluate(() => window.studio.ring(null));
      await page.evaluate((u) => window.studio.load(u), ORIGIN + s.load);
      await settle(1800);
    }
    if (s.act) {
      // Zoom back out first: Playwright cannot click inside a screen that is scaled past the window edge.
      if (ringed || current.text) { ringed = false; current = { text: "" }; await page.evaluate(() => window.studio.ring(null)); await settle(650); }
      const f = frame();
      if (s.act === 'actor') await f.locator('#actor').selectOption({ label: s.label });
      if (s.act === 'respondent') { const r = f.getByLabel('Respondent'); await r.scrollIntoViewIfNeeded(); await r.fill(''); await r.pressSequentially(s.name, { delay: 55 }); }
      if (s.act === 'attach') {
        const inputs = f.locator('main input[type=file]');
        for (let i = 0; i < s.count; i++) {
          const file = readdirSync(samples).find((n) => n.startsWith(`vendor-${s.vendor}-${i + 1}-`));
          await inputs.nth(i).scrollIntoViewIfNeeded();
          await inputs.nth(i).setInputFiles(join(samples, file));
          await settle(450);
        }
      }
      if (s.act === 'click') { const b = f.getByRole('button', { name: s.name }).first(); await b.scrollIntoViewIfNeeded(); await b.click(); }
      // The DebtBook workspace (app/index.html): fill a field, pick an option, or move to another screen (#id).
      if (s.act === 'fill') { const el = f.locator(s.sel).first(); await el.scrollIntoViewIfNeeded(); await el.fill(''); if (s.type) await el.pressSequentially(s.value, { delay: 55 }); else await el.fill(s.value); }
      if (s.act === 'choose') { const el = f.locator(s.sel).first(); await el.scrollIntoViewIfNeeded(); await el.selectOption(s.value); }
      if (s.act === 'screen') { await page.evaluate(() => window.studio.ring(null)); ringed = false; current = { text: '' }; await f.evaluate((h) => { location.hash = h; }, s.hash); await f.waitForSelector('main h1'); await f.evaluate(() => { document.activeElement && document.activeElement.blur(); scrollTo(0, 0); }); }
      if (s.act === 'open') { await f.evaluate((h) => { location.hash = '#/' + h; }, s.hash); await f.waitForSelector('main h1'); }
      await settle(900);
    }
    if (s.ring !== undefined) {
      ringed = s.ring !== null;
      if (s.ring === null) { pendingRings = []; current = { text: '' }; await page.evaluate(() => window.studio.ring(null)); }
      else {
        const el = target(s.ring);
        await el.scrollIntoViewIfNeeded().catch(() => {});
        await settle(300);
        // measured inside the screen frame (its own coordinates), so a zoom already on screen does not skew it
        const got = await el.evaluate((e) => { const r = e.getBoundingClientRect(); return { r: { x: r.x, y: r.y, width: r.width, height: r.height, vh: innerHeight }, text: (e.innerText || e.textContent || '').replace(/\s+/g, ' ').trim() + ' ' + (e.tagName === 'SELECT' ? e.selectedOptions[0]?.text || '' : '') }; }).catch(() => null);
        if (!got) console.warn(`  (nothing to highlight for "${s.ring}")`);
        else pendingRings.push({ box: box(got.r), text: got.text + (s.spot ? ' ' + s.spot : ''), at: s.at }); // spot: what the narrator calls the box, as data-spot in a page
      }
    }
    if (s.say) {
      let moves = [];
      if (pendingRings.length) {
        moves = pendingRings.map((p) => { const w = wordAt(s, p.text, p.at); return { t: w === 0 || !s.times ? 0 : Math.max(0, s.times[w] - LEAD), box: p.box, text: p.text }; });
        pendingRings = [];
      } else if (deckUrl && !ringed) moves = await deckMoves(s, current.text ? false : undefined); // a ring already up stays until the line names another box
      // What is on screen for this line (the checker's "which box shows that word").
      const units = await frame().evaluate(() => Array.from(document.querySelectorAll('li, tr, figure, .tile, .card, article, p, h1, h2, h3, td, th, label, button, .kpi, .msg, select, dd, dt')).filter((e) => { const r = e.getBoundingClientRect(); return r.width > 4 && r.height > 4 && r.bottom > 0 && r.top < innerHeight && !e.closest('[hidden], .tour-panel'); }).map((e) => (function t(n) { return n.nodeType === 3 ? n.textContent : n.nodeType === 1 ? Array.from(n.childNodes).map(t).join(' ') : ''; })(e).replace(/\s+/g, ' ').trim()).filter(Boolean)).catch(() => []);
      const carried = current.text;
      const log = await page.evaluate(([w, t, src, mv]) => window.studio.say(w, t, src, mv), [s.say, s.text, `${ORIGIN}__studio_audio/${s.wav}`, moves]);
      if (!log) throw new Error(`Line did not play: ${s.text.slice(0, 50)}`);
      if (log.moves.length) { current = { text: log.moves[log.moves.length - 1].text }; ringed = ringed || false; }
      spotLog.push({ n: spotLog.length + 1, who: s.say, text: s.text, video: log.video, words: s.times, moves: [...(carried ? [{ t: 0, text: carried, carried: true }] : []), ...log.moves], units });
      await settle(350);
    }
    if (s.pause) await settle(s.pause);
  }
  clearInterval(watch);
  if (drift) console.log(`  page area corrected ${drift} time(s) during the recording`);
  await page.evaluate(() => window.studio.caption(null, ''));
  await settle(800);

  // 4. Stop, add the duration, hand the file over in pieces.
  writeFileSync(out, '');
  const secs = await page.evaluate(async () => {
    const R = window.__rec;
    const stopped = new Promise((r) => (R.rec.onstop = r));
    R.rec.stop();
    await stopped;
    R.stream.getTracks().forEach((t) => t.stop());
    const ms = performance.now() - R.t0;
    const fixed = await window.ysFixWebmDuration(new Blob(R.chunks, { type: 'video/webm' }), ms, { logger: false });
    const buf = new Uint8Array(await fixed.arrayBuffer());
    for (let i = 0; i < buf.length; i += 1 << 20) {
      const part = buf.subarray(i, i + (1 << 20));
      let bin = '';
      for (let j = 0; j < part.length; j += 0x8000) bin += String.fromCharCode(...part.subarray(j, j + 0x8000));
      await window.studioChunk(btoa(bin));
    }
    return ms / 1000;
  });
  await browser.close();
  const dest = join(videos, `${name}.webm`);
  copyFileSync(out, dest);
  writeFileSync(join(videos, `${name}.spots.json`), JSON.stringify({ plan: name, lead: LEAD, lines: spotLog }, null, 1));
  console.log(`${name}: ${Math.floor(secs / 60)}:${String(Math.round(secs % 60)).padStart(2, '0')} long, ${(statSync(dest).size / 1e6).toFixed(1)} MB -> ${dest}`);
}

for (const name of process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(plans)) await record(name);
