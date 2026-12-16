// Spot-zoom checker: does the ring land on the box the narrator names, while the name is being said?
// Standing rule (2026-11-24): spot-zoom follows the words (no moving pointer), footnote captions grow to fit, no text
// spills out of its box. This plays each guided tour for real (its own natural-voice clips, muted) in Google Chrome,
// logs which box the ring is on at every moment of every clip, and compares that with when each word is said
// (tour-audio/words.json: Edge's own word boundaries for that clip).
//
//   node scripts/spot-check.mjs [page.html ...]       tours (default: the framework page, m0..m7, prep-3)
//   node scripts/spot-check.mjs --videos [plan ...]   video plans (framework/recordings/studio/plans.mjs)
//   options: --no-overflow, --overflow-only, --json <file>
// Needs `node scripts/serve.mjs 4400` running, and Playwright in REC_TOOLS (default ../rec-tools).
//
// For every line it finds the things the line names (IDs such as STORY-000, numbers, said or written, names, and words
// that only one or two boxes on the stop carry) and asks:
//   MISS    the thing is on the stop, but the ring was not on a box holding it within 0.5 s before to 0.8 s after
//           the word was said;
//   EARLY / LATE  the ring moved to a box more than 0.5 s before / after the word that names that box
//           (the ring counts as arrived 0.3 s after it starts moving: its ease is 80 % there by then);
//   STRAY   the ring moved, mid-line, to a box that the line does not name at all;
//   OFF     the ring, once settled, is not on its box, is outside the content area or under the footnote;
//   NAMED-NOT-SHOWN  an ID or number the line says is nowhere on the stop (wording to fix: say what is shown).
// And, at 1440x900 and 390x844, any text that spills out of its box or is cut off (OVERFLOW).
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve, relative } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const repo = resolve(fileURLToPath(new URL('..', import.meta.url)));
const TOOLS = process.env.REC_TOOLS || resolve(repo, '../rec-tools');
const { chromium } = createRequire(join(TOOLS, 'package.json'))('playwright');
const ORIGIN = process.env.SPOT_ORIGIN || 'http://localhost:4400/';
const args = process.argv.slice(2);
const flag = (f) => { const i = args.indexOf(f); if (i < 0) return false; args.splice(i, 1); return true; };
const opt = (f) => { const i = args.indexOf(f); if (i < 0) return null; const v = args[i + 1]; args.splice(i, 2); return v; };
const FAST = flag('--fast'), VIDEOS = flag('--videos'), NO_OVERFLOW = flag('--no-overflow'), OVERFLOW_ONLY = flag('--overflow-only');
const JSON_OUT = opt('--json'), PARALLEL = +(opt('--parallel') || 3);
const DEFAULT_PAGES = ['framework/PROJECT-FRAMEWORK.html', ...['m0', 'm1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7', 'prep-3'].map((d) => `framework/presentations/${d}/index.html`)];
const ARRIVE = 0.3, TOL = 0.5;

// ---- The engine's own word handling (framework/tour-snippet.html), so "sixteen" matches "16" and STORY-011 matches 11.
const STOP = new Set(('a an the and or but of to in on at by for from with as is are was were be been being it its this that these those there here ' +
  'we you i our your their they he she his her them me my so do does did not no yes than then too very can will would just also into over under about ' +
  'what which who whom how when where why all any each every has have had if hi am let now get gets got say says said tell okay oh well right really ' +
  'thing things way much more most some only even still yet ok sure exactly so lot').split(' '));
const ONES = { zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13,
  fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, first: 1, third: 3, fourth: 4, fifth: 5, sixth: 6, seventh: 7,
  eighth: 8, ninth: 9, tenth: 10, eleventh: 11, twelfth: 12, thirteenth: 13, fourteenth: 14, fifteenth: 15, sixteenth: 16,
  seventeenth: 17, eighteenth: 18, nineteenth: 19, twentieth: 20, thirtieth: 30 };
const TENS = { twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
const MONTHS = { january: 'jan', february: 'feb', march: 'mar', april: 'apr', june: 'jun', july: 'jul', august: 'aug', september: 'sep', october: 'oct', november: 'nov', december: 'dec' };
function stem(w) {
  w = w.replace(/['’]s$/, '');
  if (MONTHS[w]) return MONTHS[w];
  if (/^\d+$/.test(w)) return String(parseInt(w, 10));
  if (w.length > 4 && /ies$/.test(w)) return w.slice(0, -3) + 'y';
  if (w.length > 4 && /(ss|x|ch|sh)es$/.test(w)) return w.slice(0, -2);
  if (w.length > 6 && /ing$/.test(w)) w = w.slice(0, -3);
  else if (w.length > 5 && /ed$/.test(w)) w = w.slice(0, -2);
  else if (w.length > 3 && /s$/.test(w) && !/ss$/.test(w)) w = w.slice(0, -1);
  if (/([b-df-hj-km-np-tv-z])\1$/.test(w) && !/(ss|ll)$/.test(w)) w = w.slice(0, -1);
  if (w.length > 4 && /e$/.test(w)) w = w.slice(0, -1);
  return w;
}
function tokens(text) {
  const out = [];
  let num = null, numPos = 0;
  const flush = () => { if (num) { out.push({ pos: numPos, tok: String(num.total + num.cur), num: true }); num = null; } };
  const all = String(text || '').match(/\S+/g) || [];
    (String(text || '').match(/\S+/g) || []).forEach((w, pos) => {
    // An ID is one name (2026-12-15): "STORY-000" -> story, story-0; its digits are not the number zero ("Milestone zero").
    const id = /^([a-z]{1,8})-(\d{1,4})[a-z]?$/.exec(w.toLowerCase().replace(/^[^a-z0-9]+|[^a-z0-9]+$/g, '').replace(/['’]s$/, ''));
    if (id) { flush(); out.push({ pos, tok: id[1] }, { pos, tok: 'id-' + parseInt(id[2], 10) }, { pos, tok: id[1] + '-' + parseInt(id[2], 10) }); return; }
      // A zero-padded number ("001", "013") is an ID said or shown short: it also matches STORY-001 and STORY-013.
      const zp = /^0\d{1,3}$/.exec(w.replace(/^[^0-9]+|[^0-9]+$/g, ''));
      if (zp && /^[^a-z]*0\d{1,3}[^a-z]*$/i.test(w)) { flush(); out.push({ pos, tok: String(parseInt(zp[0], 10)) }, { pos, tok: 'id-' + parseInt(zp[0], 10) }); return; }
    w.toLowerCase().split(/[^a-z0-9'’]+/).forEach((p) => {
      p = p.replace(/^['’]+|['’]+$/g, '');
      if (!p) return;
      // A lone 'first' is not the number 1 ('my first question', 'the first build story') unless a date follows: 'first of'.
      if (p === 'first' && !num && !/^of$/i.test(all[pos + 1] || '')) return;
      // A lone 'one' that ends a phrase or follows each/this/no is a pronoun ('invent one.', 'each one'), not the number 1.
      if (p === 'one' && !num && (/[.,;:!?]$/.test(w) || /^(each|this|that|which|no|any|every|the|a)$/i.test(all[pos - 1] || ''))) return;
      if (p in ONES || p in TENS || p === 'hundred' || p === 'thousand') {
        if (!num) { num = { total: 0, cur: 0 }; numPos = pos; }
        if (p === 'hundred') num.cur = (num.cur || 1) * 100;
        else if (p === 'thousand') { num.total += (num.cur || 1) * 1000; num.cur = 0; }
        else num.cur += p in ONES ? ONES[p] : TENS[p];
        if (/(st|nd|rd|th)$/.test(p) && !/^(thousand)$/.test(p)) flush(); // an ordinal ends its number: "ninth and tenth" is 9 then 10
        return;
      }
      if (p === 'and' && num) return;
      if (p === 'second' && num && num.cur % 10 === 0 && num.cur >= 20 && /^of$/i.test(all[pos + 1] || '')) { num.cur += 2; return; } // "twenty-second of December", not "ninety-second"
      flush();
      const mr = /^([mr])(\d{1,2})$/.exec(p);
      if (mr) { out.push({ pos, tok: mr[1] === 'm' ? 'milestone' : 'release' }, { pos, tok: String(+mr[2]), num: true }); return; }
      if (STOP.has(p)) return;
      const t = stem(p);
      if (t.length > 1 || /\d/.test(t)) out.push({ pos, tok: t, num: /^\d+$/.test(t) });
    });
      if (/[.,;:!?]$/.test(w)) flush();
  });
  flush();
  return out;
}
const tokSet = (s) => new Set(tokens(s).map((t) => t.tok));
const clean = (s) => String(s || '').replace(/\s+/g, ' ').trim();
const fnv = (s) => { let h = 0x811c9dc5; for (const ch of s) { h ^= ch.codePointAt(0); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16).padStart(8, '0'); };
const keyOf = (who, text) => fnv(who + '|' + clean(text));
const decode = (s) => s.replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const SPEAKERS = new Set(['obi', 'oge', 'ogheh']);
// Tiny numbers ("one", "two") and ordinals are said all the time without naming a box.
const weakNum = (t) => /^\d+$/.test(t) && +t <= 3;

// What a line names: [{ w: word index, tok, kind, word }]. df: token -> how many boxes of the stop carry it.
function named(text, df, stopToks) {
  const words = String(text).match(/\S+/g) || [];
  const out = [];
  const toks = tokens(text);
  toks.forEach((t, i) => {
    if (SPEAKERS.has(t.tok) || !stopToks.has(t.tok)) return;
    const word = words[t.pos] || '';
    if (toks[i + 1] && toks[i + 1].pos === t.pos) return; // "M4" -> milestone, 4; "STORY-000" -> story, story-0: the last is the name
    if (weakNum(t.tok)) return;
    if (t.num && /^(minutes?|seconds?|hours?)\b/i.test(words[t.pos + 1] || '')) return; // a length of time ('in four minutes'), not a box
    const id = /^[A-Z]{1,6}-\d+/.test(word) || /^[A-Z]\d{1,3}\b/.test(word);
    const cap = t.pos > 0 && /^[A-Z][a-z]/.test(word) && !/[.!?:]$/.test(words[t.pos - 1] || '');
    const kind = id ? 'id' : t.num && !weakNum(t.tok) ? 'num' : cap ? 'name' : (df.get(t.tok) || 99) <= 2 ? 'rare' : null;
    if (kind) out.push({ w: t.pos, tok: t.tok, kind, word: word.replace(/[^\w'’-]+$/, '') });
  });
  return out;
}
// The clause (between punctuation marks) holding word w: a plain word ("proposal") only needs the ring on a box
// the clause is about; an ID, number or name needs the ring on the box that shows it.
// The words of the clause (or, for videos, the sentence) a word is said in: a plain word is covered when the ring is
// on a box the same clause names ('Elena Ruiz, the debt manager, reviews it': the ring on 'accepted by Elena Ruiz').
function clauseToks(text, w, sentence) {
  const words = String(text).match(/\S+/g) || [], end = sentence ? /[.?!]$/ : /[,.;:?!]$/;
  let a = w, b = w;
  while (a > 0 && !end.test(words[a - 1])) a--;
  while (b < words.length - 1 && !end.test(words[b])) b++;
  return new Set(tokens(words.slice(a, b + 1).join(' ')).map((t) => t.tok).filter((t) => !SPEAKERS.has(t)));
}
// IDs and numbers a line says that the stop does not show at all.
function notShown(text, stopToks) {
  const words = String(text).match(/\S+/g) || [];
  return tokens(text).filter((t) => {
    const word = words[t.pos] || '';
    const id = /^[A-Z]{1,6}-\d+/.test(word);
    if (id && !/^id-/.test(t.tok)) return false; // an ID counts as shown when its number is shown as an ID (STORY-010, "010")
    return (id || (t.num && !weakNum(t.tok) && +t.tok < 1900)) && !stopToks.has(t.tok);
  }).map((t) => (words[t.pos] || '').replace(/[^\w'’-]+$/, ''));
}

// Text of a box: every text node, space-separated (innerText runs grid and flex children together: "38points"),
// plus the names a box carries for the ear: aria-label, image alt text, data-spot aliases.
const TEXT_OF = `window.__textOf = (e) => { const p = []; const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); for (let n = w.nextNode(); n; n = w.nextNode()) { const pe = n.parentElement; if (pe && pe.closest('script, style, template, [hidden], [aria-hidden="true"]') && !(pe.closest('svg'))) continue; p.push(n.nodeValue); } p.push(e.getAttribute('aria-label') || '', e.getAttribute('data-spot') || ''); e.querySelectorAll('img[alt]').forEach((i) => p.push(i.alt)); e.querySelectorAll('[data-spot], [aria-label]').forEach((d) => { if (d !== e) p.push(d.getAttribute('data-spot') || '', d.getAttribute('aria-label') || ''); }); return p.join(' ').replace(/\\s+/g, ' ').trim(); };`;
// ---- In the page: the units the checker reads, and text that spills or is cut off.
const UNITS = 'svg g, li, tbody tr, figure, .tile, .step, .cell, .card, [class*="card"], article, dl > div, p, h1, h2, h3, h4, h5, td, th, dt, dd, figcaption, blockquote, label, button';
const BOXES = UNITS + ', div, span';
function overflowScan(scope) {
  const own = (e) => e.closest('.tour-panel, .tour-foot, .tour-spot, .tour-launch, .tour-cursor, [hidden], template, script, style');
  const out = [];
  const W = document.documentElement.clientWidth;
  if (document.documentElement.scrollWidth > W + 1) out.push({ kind: 'page wider than the screen', box: `${document.documentElement.scrollWidth}px > ${W}px`, text: '' });
  const root = scope || document.body;
  const isBox = (e) => { const cs = getComputedStyle(e); return parseFloat(cs.borderTopWidth) > 0 || parseFloat(cs.borderLeftWidth) > 0 || (cs.backgroundColor !== 'rgba(0, 0, 0, 0)' && cs.backgroundColor !== 'transparent') || cs.overflow !== 'visible' || /^(TD|TH|BUTTON|LI)$/.test(e.tagName); };
  const label = (e) => (e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (typeof e.className === 'string' && e.className.trim() ? '.' + e.className.trim().split(/\s+/).join('.') : ''));
  const seen = new Set();
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    if (!n.nodeValue.trim()) continue;
    const el = n.parentElement;
    if (!el || own(el) || el.closest('svg')) continue;
    if (!el.getClientRects().length) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.display === 'none') continue;
    // The nearest box (border, background or clipping) holding this text.
    let box = el;
    while (box && box !== root && !isBox(box)) box = box.parentElement;
    if (!box) continue;
    const range = document.createRange(); range.selectNodeContents(n);
    const br = box.getBoundingClientRect();
    for (const r of range.getClientRects()) {
      if (r.width < 1) continue;
      const over = Math.max(r.right - br.right, br.left - r.left, r.bottom - br.bottom, br.top - r.top);
      if (over > 2) { const k = label(box) + '|' + n.nodeValue.trim().slice(0, 30); if (!seen.has(k)) { seen.add(k); out.push({ kind: 'text spills out of its box', box: label(box), by: Math.round(over), text: clean2(n.nodeValue).slice(0, 60) }); } break; }
    }
  }
  // Cut off: a clipping box whose text is wider or taller than the box (deliberate one-line ellipsis or line-clamp aside).
  root.querySelectorAll('*').forEach((e) => {
    if (own(e) || e.closest('svg') || !e.getClientRects().length) return;
    const cs = getComputedStyle(e);
    if (!/hidden|clip/.test(cs.overflowX + cs.overflowY)) return;
    if (cs.textOverflow === 'ellipsis' || cs.webkitLineClamp !== 'none' && cs.webkitLineClamp) return;
    if (!clean2(e.innerText)) return;
    if (e.scrollWidth > e.clientWidth + 2 || e.scrollHeight > e.clientHeight + 2) {
      // only text that is really out of sight: a child's text rectangle outside the box
      const br = e.getBoundingClientRect(); let cut = false;
      const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
      for (let n = w.nextNode(); n && !cut; n = w.nextNode()) { if (!n.nodeValue.trim()) continue; const rg = document.createRange(); rg.selectNodeContents(n); for (const r of rg.getClientRects()) if (r.width >= 1 && (r.right > br.right + 2 || r.bottom > br.bottom + 2)) { cut = true; break; } }
      if (cut) out.push({ kind: 'text cut off', box: label(e), text: clean2(e.innerText).slice(0, 60) });
    }
  });
  function clean2(s) { return String(s || '').replace(/\s+/g, ' ').trim(); }
  return out;
}

async function overflow(browser, url, deck) {
  const found = [];
  for (const [w, h] of [[1440, 900], [390, 844]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    await page.goto(url, { waitUntil: 'load' });
    await page.waitForTimeout(600);
    const n = deck ? await page.evaluate(() => (window.__deck ? window.__deck.slides.length : 1)) : 1;
    for (let k = 0; k < n; k++) {
      if (deck) { await page.evaluate((k) => window.__deck.go(k), k); await page.waitForTimeout(250); }
      const r = await page.evaluate(`(${overflowScan.toString()})(${deck ? 'document.querySelector(".stage") || document.body' : 'null'})`);
      r.forEach((x) => found.push({ viewport: `${w}x${h}`, where: deck ? `slide ${k + 1}` : 'page', ...x }));
    }
    await ctx.close();
  }
  return found;
}

// ---- One tour, played for real.
async function tour(browser, file) {
  const url = ORIGIN + file.replace(/\\/g, '/');
  const html = readFileSync(join(repo, file), 'utf8');
  const deck = /data-mode="deck"/.test(html);
  const dir = join(repo, dirname(file), 'tour-audio');
  const index = existsSync(join(dir, 'index.json')) ? JSON.parse(readFileSync(join(dir, 'index.json'), 'utf8')) : {};
  const words = existsSync(join(dir, 'words.json')) ? JSON.parse(readFileSync(join(dir, 'words.json'), 'utf8')) : {};
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  await ctx.addInitScript(() => {
    const A = window.Audio;
    window.Audio = function (src) { const a = src === undefined ? new A() : new A(src); window.__aud = a; return a; };
    window.Audio.prototype = A.prototype;
    try { localStorage.setItem('tour-voice', 'on'); } catch (e) {}
  });
  await ctx.addInitScript(TEXT_OF);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log('  page error:', e.message));
  await page.goto(url, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__tour && window.__tour.spotted, null, { timeout: 15000 });
  await page.waitForTimeout(800);
  // Stops, their lines, the boxes each stop holds (for "which box carries this word").
  const stops = await page.evaluate(({ deck, sel }) => {
    const clean = (s) => String(s || '').replace(/\s+/g, ' ').trim();
    const list = deck ? window.__deck.slides.map((s, k) => ({ k, script: s.getAttribute('data-say-script') || '', fallback: s.getAttribute('data-say') || '' }))
      : Array.from(document.querySelectorAll('[data-tour]')).filter((el) => el.getClientRects().length && !el.closest('.tour-panel')).map((el, k) => ({ k, script: el.getAttribute('data-tour-script') || '', fallback: el.getAttribute('data-tour') || '', el }));
    return list.map((s) => {
      if (deck) window.__deck.go(s.k);
      const root = deck ? window.__deck.stage : s.el;
      const txt = window.__textOf;
      const boxes = Array.from(root.querySelectorAll(sel.boxes)).filter((e) => e.getClientRects().length && !e.closest('[hidden]')).map(txt);
      const units = Array.from(root.querySelectorAll(sel.units)).filter((e) => e.getClientRects().length && !e.closest('[hidden]')).map(txt);
      return { k: s.k, script: s.script, fallback: s.fallback, all: txt(root), units, boxes };
    });
  }, { deck, sel: { units: UNITS, boxes: BOXES } });
  if (deck) await page.evaluate(() => window.__deck.go(0));
  let log = [], els = [], fastTl = null;
  if (FAST) {
    // --fast: no playback. The engine's own plan for every line (__tour.planAll), timed by the word timings the way
    // the engine times it (each move SPOT_LEAD = 0.3 s before its word). For quick rounds; the live run is the proof.
    fastTl = new Map();
    els = await page.evaluate(async ({ n, deck }) => {
      const reg = new Map(); const id = (el) => { if (!reg.has(el)) reg.set(el, reg.size); return reg.get(el); };
      window.__tour.start(); window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ' }));
      const out = [];
      for (let k = 0; k < n; k++) {
        window.__tour.go(k); await new Promise((r) => setTimeout(r, 700));
        window.__tour.planAll().forEach((p, line) => out.push({ k, line, moves: p.map((m) => ({ at: m.at, sid: id(m.el) })) }));
      }
      window.__tour.end();
      window.__fastPlans = out;
      return Array.from(reg.entries()).map(([el, i]) => ({ i, text: window.__textOf(el) }));
    }, { n: stops.length, deck });
    const plans = await page.evaluate(() => window.__fastPlans);
    plans.forEach((p) => fastTl.set(`${p.k}|${p.line}`, p.moves));
  } else {
  // Sample: which box the ring is on, against the clip's own clock.
  await page.evaluate(() => {
    const reg = new Map(); const log = []; window.__spotLog = log; window.__spotEls = reg;
    const id = (el) => { if (!el) return -1; if (!reg.has(el)) reg.set(el, reg.size); return reg.get(el); };
    let last = '', lastW = 0;
    const tick = () => {
      const T = window.__tour, s = T.state(), a = window.__aud, sp = T.spotted();
      const key = a && a.src ? a.src.split('/').pop().replace(/\.wav$/, '') : '';
      const sid = id(sp), now = performance.now();
      const sig = [s.idx, s.lineIdx, key, sid, a && !a.paused].join('|');
      const ring = T.ring().getBoundingClientRect(), foot = T.foot().getBoundingClientRect(), panel = document.getElementById('tour-panel').getBoundingClientRect();
      const er = sp && sp.isConnected ? sp.getBoundingClientRect() : null;
      if (sig !== last || now - lastW > 100) {
        log.push({ w: now, stop: s.idx, line: s.lineIdx, key, sid, playing: !!(a && !a.paused && a.currentTime > 0), ct: a ? a.currentTime : 0, running: s.running,
          ring: [ring.left, ring.top, ring.right, ring.bottom], op: +getComputedStyle(T.ring()).opacity, el: er && [er.left, er.top, er.right, er.bottom], footTop: foot.top, panelR: panel.right, vh: innerHeight, vw: innerWidth });
        last = sig; lastW = now;
      }
      if (s.running || log.length < 5) requestAnimationFrame(tick);
    };
    window.__tour.start();
    requestAnimationFrame(tick);
  });
  const budget = Object.values(index).reduce((a, b) => a + b, 0) * 1000 + 60000 + stops.length * 4000;
  // Wait for the tour to finish; report a stall (nothing moves for 30 s) instead of waiting forever.
  const t0 = Date.now(); let lastSig = '', still = 0;
  for (;;) {
    await page.waitForTimeout(3000);
    const st = await page.evaluate(() => { const s = window.__tour.state(), a = window.__aud; return { running: s.running, tourPaused: s.paused, idx: s.idx, line: s.lineIdx, phase: s.phase, p: Math.round(s.p * 100), ct: a ? Math.round(a.currentTime * 10) : -1, src: a ? a.src.split('/').pop() : '', paused: a ? a.paused : null, n: window.__spotLog.length }; });
    if (!st.running) break;
    const sig = JSON.stringify([st.idx, st.line, st.phase, st.p, st.ct]);
    still = sig === lastSig ? still + 3 : 0; lastSig = sig;
    if (still >= 30 || Date.now() - t0 > budget) throw new Error('tour stalled: ' + JSON.stringify(st));
  }
  log = await page.evaluate(() => window.__spotLog);
  els = await page.evaluate(() => Array.from(window.__spotEls.entries()).map(([el, i]) => ({ i, text: window.__textOf(el) })));
  }
  await ctx.close();
  const elToks = new Map(els.map((e) => [e.i, tokSet(e.text)]));
  const elText = new Map(els.map((e) => [e.i, e.text]));

  // Lines by clip key.
  const lineByKey = new Map();
  stops.forEach((s) => {
    const parts = s.script.split('||').map((x) => x.trim()).filter(Boolean);
    const lines = parts.length ? parts.map((x) => { const m = /^(OBI|OGE)\s*:\s*([\s\S]*)$/i.exec(x); return m ? { who: m[1].toUpperCase(), text: m[2].trim() } : { who: 'OBI', text: x }; }) : [{ who: 'OBI', text: s.fallback.trim() }];
    lines.forEach((l, n) => lineByKey.set(`${s.k}|${n}`, { ...l, key: keyOf(l.who, l.text) }));
  });
  const findings = [], perLine = [];
  for (const s of stops) {
    const df = new Map(); s.units.forEach((u) => tokSet(u).forEach((t) => df.set(t, (df.get(t) || 0) + 1)));
    const stopToks = tokSet(s.all);
    for (let n = 0; lineByKey.has(`${s.k}|${n}`); n++) {
      const line = lineByKey.get(`${s.k}|${n}`);
      const ev = log.filter((e) => e.stop === s.k && e.line === n && e.running);
      const T = words[line.key];
      const where = deck ? `slide ${s.k + 1}` : `stop ${s.k + 1}`;
      const base = { page: file, where, line: n + 1, who: line.who, text: line.text };
      if (!FAST && !ev.length) { findings.push({ ...base, kind: 'NOT PLAYED' }); continue; }
      if (!index[line.key]) findings.push({ ...base, kind: 'NO CLIP', detail: 'no natural-voice clip for this line (re-voice it)' });
      // Timeline of (clip seconds, box) for this line.
      const myEv = ev.filter((e) => e.key === line.key);
      const tl = []; let prev = null;
      if (FAST) (fastTl.get(`${s.k}|${n}`) || []).forEach((m, i) => { const t = i === 0 ? 0 : Math.max(0, (T ? T[Math.min(m.at, T.length - 1)] : 0) - 0.3); if (m.sid !== prev) { tl.push({ t, sid: m.sid }); prev = m.sid; } });
      else for (const e of (myEv.length ? myEv : ev)) {
        const t = e.playing ? e.ct : 0;
        if (e.sid !== prev) { tl.push({ t, sid: e.sid }); prev = e.sid; }
      }
      const boxAt = (t) => { let sid = tl.length ? tl[0].sid : -1; for (const x of tl) if (x.t <= t) sid = x.sid; return sid; };
      const has = (sid, tok) => sid >= 0 && elToks.get(sid) && elToks.get(sid).has(tok);
      const short = (sid) => (sid < 0 ? '(nothing)' : `"${(elText.get(sid) || '').slice(0, 60)}"`);
      const dur = index[line.key] || 1, wc = (line.text.match(/\S+/g) || []).length;
      const wt = (w) => (T ? T[Math.min(w, T.length - 1)] : 0.12 + (dur - 0.24) * w / Math.max(1, wc));
      const terms = named(line.text, df, stopToks);
      const rec = { ...base, moves: tl.map((x) => ({ t: +x.t.toFixed(2), box: short(x.sid) })), terms: terms.map((x) => `${x.word}@${wt(x.w).toFixed(2)}s`), timed: !!T };
      perLine.push(rec);
      // MISS
      for (const x of terms) {
        const t0 = wt(x.w);
        const inWin = tl.filter((m, i) => { const end = i + 1 < tl.length ? tl[i + 1].t : 1e9; return m.t <= t0 + 0.8 && end >= t0 - TOL; });
        if (inWin.some((m) => has(m.sid, x.tok))) continue;
        if (x.kind === 'rare') { const cl = clauseToks(line.text, x.w); if (inWin.some((m) => [...cl].some((t) => has(m.sid, t)))) continue; }
        const holder = s.boxes.filter((u) => tokSet(u).has(x.tok)).sort((a, b) => a.length - b.length)[0];
        if (!holder) continue;
        findings.push({ ...base, kind: 'MISS', named: x.word, at: +t0.toFixed(2), ring: inWin.map((m) => short(m.sid)).join(' then ') || short(boxAt(t0)), shouldBe: `"${holder.slice(0, 60)}"` });
      }
      // EARLY / LATE / STRAY: each move after the first.
      const lineToks = tokens(line.text).filter((t) => !SPEAKERS.has(t.tok));
      let fromW = 0;
      tl.forEach((m, i) => {
        if (i === 0 && m.t < 0.2) return; // the box the line opens on, before the first word
        const hit = lineToks.filter((t) => t.pos >= Math.max(0, fromW - 2) && has(m.sid, t.tok)).sort((a, b) => Math.abs(wt(a.pos) - (m.t + ARRIVE)) - Math.abs(wt(b.pos) - (m.t + ARRIVE)))[0];
        if (!hit) { if (m.t > 0.2 && terms.length) findings.push({ ...base, kind: 'STRAY', at: +m.t.toFixed(2), ring: short(m.sid), detail: 'the ring moved to a box the line does not name' }); return; }
        fromW = hit.pos;
        const d = m.t + ARRIVE - wt(hit.pos);
        if (Math.abs(d) > TOL) findings.push({ ...base, kind: d < 0 ? 'EARLY' : 'LATE', named: (line.text.match(/\S+/g) || [])[hit.pos], at: +wt(hit.pos).toFixed(2), ring: short(m.sid), by: +d.toFixed(2) });
      });
      // OFF: once settled (0.8 s after a move), the ring must sit on its box, inside the content area, above the footnote.
      tl.forEach((m, i) => {
        if (m.sid < 0) return;
        // Only samples from this visit: a line can leave a box and come back to it ("a practice run ... six decisions").
        const until = i + 1 < tl.length ? tl[i + 1].t : 1e9;
        const e = myEv.find((x) => x.sid === m.sid && x.playing && x.ct >= m.t + 0.8 && x.ct < until) || null;
        if (!e || !e.el || e.op < 0.5) return;
        const [l, t, r, b] = e.ring, [el, et, er, eb] = e.el;
        const off = Math.max(Math.abs(l + 6 - el), Math.abs(t + 6 - et), Math.abs(r - 6 - er), Math.abs(b - 6 - eb));
        const outside = l < e.panelR - 8 || t < -8 || r > e.vw + 8 || b > e.footTop + 8;
        if (off > 12 || outside) findings.push({ ...base, kind: 'OFF', ring: short(m.sid), detail: off > 12 ? `ring ${Math.round(off)} px away from its box` : `ring outside the content area or under the footnote (ring bottom ${Math.round(b)}, footnote top ${Math.round(e.footTop)})` });
      });
      for (const w of notShown(line.text, stopToks)) findings.push({ ...base, kind: 'NAMED-NOT-SHOWN', named: w, at: '-', detail: 'said, but nowhere on this stop' });
    }
  }
  return { page: file, deck, stops: stops.length, lines: perLine.length, timed: perLine.filter((l) => l.timed).length, findings, perLine };
}

// ---- Video plans: each line's ring moves (record.mjs writes <plan>.spots.json beside the video) against its words.
async function videos(names) {
  const { plans } = await import(pathToFileURL(join(repo, 'framework/recordings/studio/plans.mjs')).href);
  const out = [];
  for (const name of names.length ? names : Object.keys(plans)) {
    const f = join(repo, 'framework/recordings/videos', `${name}.spots.json`);
    if (!existsSync(f)) { out.push({ page: name, findings: [{ page: name, kind: 'NO SPOT LOG', detail: 're-record with record.mjs (it writes the spot log)' }], perLine: [], lines: 0 }); continue; }
    const log = JSON.parse(readFileSync(f, 'utf8'));
    const findings = [], perLine = [];
    for (const L of log.lines) {
      const base = { page: name, where: `${L.video.toFixed(1)} s`, line: L.n, who: L.who, text: L.text };
      const T = L.words;
      const df = new Map(); (L.units || []).forEach((u) => tokSet(u).forEach((t) => df.set(t, (df.get(t) || 0) + 1)));
      const stopToks = tokSet((L.units || []).join(' ') + ' ' + (L.screen || ''));
      const terms = named(L.text, df, stopToks);
      const tl = L.moves.map((m) => ({ t: m.t, text: m.text || '', carried: !!m.carried, toks: tokSet(m.text || '') }));
      perLine.push({ ...base, moves: tl.map((m) => ({ t: m.t, box: `"${m.text.slice(0, 60)}"` })), terms: terms.map((x) => `${x.word}@${(T ? T[x.w] : 0).toFixed(2)}s`), timed: !!T });
      if (!T) { findings.push({ ...base, kind: 'NO TIMINGS' }); continue; }
      for (const x of terms) {
        const t0 = T[x.w];
        const inWin = tl.filter((m, i) => { const end = i + 1 < tl.length ? tl[i + 1].t : 1e9; return m.t <= t0 + 0.8 && end >= t0 - TOL; });
        if (inWin.some((m) => m.toks.has(x.tok))) continue;
        // No ring at all while the word is said (a ring: null step, the narrator is not pointing): only an ID or a number
        // the screen shows counts as a miss; plain words and names do not.
        if (!inWin.some((m) => m.text) && (x.kind === 'rare' || x.kind === 'name')) continue;
        if (x.kind === 'rare') { const cl = clauseToks(L.text, x.w, true); if (inWin.some((m) => [...cl].some((t) => m.toks.has(t)))) continue; }
        const holder = (L.units || []).filter((u) => tokSet(u).has(x.tok)).sort((a, b) => a.length - b.length)[0];
        if (!holder) continue;
        findings.push({ ...base, kind: 'MISS', named: x.word, at: t0, ring: inWin.map((m) => `"${m.text.slice(0, 60)}"`).join(' then ') || '(no ring)', shouldBe: `"${holder.slice(0, 60)}"` });
      }
      const lineToks = tokens(L.text).filter((t) => !SPEAKERS.has(t.tok));
      let fromW = 0;
      tl.forEach((m, i) => {
        if (!m.text) return; // zoom out
        if (m.t < 0.2 && i === 0) return; // the box the line opens on (carried over, or the first on a new screen)
        const hit = lineToks.filter((t) => t.pos >= Math.max(0, fromW - 2) && m.toks.has(t.tok)).sort((a, b) => Math.abs(T[a.pos] - (m.t + ARRIVE)) - Math.abs(T[b.pos] - (m.t + ARRIVE)))[0];
        if (!hit) { if (terms.length) findings.push({ ...base, kind: 'STRAY', at: m.t, ring: `"${m.text.slice(0, 60)}"`, detail: 'ringed during a line that does not name it' }); return; }
        fromW = hit.pos;
        const d = m.t + ARRIVE - T[hit.pos];
        if (Math.abs(d) > TOL) findings.push({ ...base, kind: d < 0 ? 'EARLY' : 'LATE', named: (L.text.match(/\S+/g) || [])[hit.pos], at: T[hit.pos], ring: `"${m.text.slice(0, 60)}"`, by: +d.toFixed(2) });
      });
    }
    out.push({ page: name, lines: perLine.length, timed: perLine.filter((l) => l.timed).length, findings, perLine });
  }
  return out;
}

// ---- Run. A few tours at a time (each plays in real time; too many at once and the clips stutter).
async function pool(items, n, fn) { const out = new Array(items.length); let i = 0; await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => { while (i < items.length) { const k = i++; out[k] = await fn(items[k]); console.log(`  played ${items[k]}`); } })); return out; }
const results = [];
if (VIDEOS) results.push(...await videos(args));
else {
  const ARGS = ['--autoplay-policy=no-user-gesture-required', '--mute-audio', '--disable-features=AudioFocusEnforcement,HardwareMediaKeyHandling,MediaSessionService'];
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ARGS });
  // Each tour plays in its own browser: tours sharing one can take the audio from each other and pause a clip.
  const own = async (p) => { const b = await chromium.launch({ channel: 'chrome', headless: true, args: ARGS }); try { return await tour(b, p); } finally { await b.close(); } };
  const pages = args.length ? args.map((p) => relative(repo, resolve(p)).replace(/\\/g, '/')) : DEFAULT_PAGES;
  // All tours at once (each plays in real time), then overflow.
  const runs = OVERFLOW_ONLY ? pages.map((p) => ({ page: p, findings: [], perLine: [], lines: 0 })) : await pool(pages, PARALLEL, (p) => own(p).catch((e) => ({ page: p, findings: [{ page: p, kind: 'ERROR', detail: e.message.split('\n')[0] }], perLine: [], lines: 0 })));
  for (const r of runs) {
    if (!NO_OVERFLOW) {
      const deck = /data-mode="deck"/.test(readFileSync(join(repo, r.page), 'utf8'));
      (await overflow(browser, ORIGIN + r.page, deck)).forEach((o) => r.findings.push({ page: r.page, kind: 'OVERFLOW', where: `${o.where} at ${o.viewport}`, detail: `${o.kind}: ${o.box}${o.by ? ` by ${o.by}px` : ''}`, text: o.text }));
    }
    results.push(r);
  }
  await browser.close();
}
let bad = 0;
for (const r of results) {
  const counts = {};
  r.findings.forEach((f) => (counts[f.kind] = (counts[f.kind] || 0) + 1));
  bad += r.findings.length;
  console.log(`\n${r.page}: ${r.lines} lines${r.timed !== undefined ? ` (${r.timed} with word timings)` : ''}, ${r.findings.length ? Object.entries(counts).map(([k, v]) => `${v} ${k}`).join(', ') : 'clean'}`);
  r.findings.forEach((f) => console.log(`  ${f.kind.padEnd(8)} ${f.where || ''} L${f.line || ''} ${f.who || ''}: ${f.named ? `"${f.named}" at ${f.at}s; ` : ''}${f.ring ? `ring on ${f.ring}` : ''}${f.shouldBe ? ` (it is in ${f.shouldBe})` : ''}${f.by !== undefined ? ` [${f.by > 0 ? '+' : ''}${f.by}s]` : ''}${f.detail ? ' ' + f.detail : ''}${f.text ? ` | ${f.text.slice(0, 90)}` : ''}`));
}
if (JSON_OUT) { mkdirSync(dirname(resolve(JSON_OUT)), { recursive: true }); writeFileSync(resolve(JSON_OUT), JSON.stringify(results, null, 1)); }
console.log(`\n${bad ? bad + ' finding(s)' : 'all clean'}`);
process.exitCode = bad ? 1 : 0;
