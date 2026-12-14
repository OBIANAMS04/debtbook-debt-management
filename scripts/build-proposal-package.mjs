// STORY-P7 groundwork: assemble the proposal submission PACKAGE from a draft, marked DRAFT / NOT FOR SUBMISSION.
//
//   node scripts/build-proposal-package.mjs [draftDir=docs/proposal/draft-v1] [outDir=package/draft-v1]
//
// It produces, in outDir:
//   Section-NN-<slug>.pdf       one PDF per RFO Section 13 section (header, watermark, DRAFT banner, page numbers)
//   html/Section-NN-<slug>.html the printable page each PDF was printed from
//   price/PRICE-FILE-SEALED.txt a sealed-price placeholder: pricing is owned by Ali and Kes only, no numbers here
//   compliance-matrix.html/.pdf RFO Section 13 sections, SOW items and AI points i-xii, with where each is addressed
//   manifest.json               files, sizes, sha256, placeholder counts, open needs; go_decision stays null
//
// Exporting is not submitting. The script never sets the go decision and never submits anything.
// No npm dependencies in this repo: PDF printing uses Playwright from the sibling ../rec-tools folder.
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const draftDir = path.resolve(repo, process.argv[2] ?? 'docs/proposal/draft-v1');
const outDir = path.resolve(repo, process.argv[3] ?? 'package/draft-v1');
const rfoFile = path.join(repo, 'docs/solicitation/RFO-601440000054425.md');

const RFO_NO = '601440000054425';
const SOLICITATION_LINE = `TxDOT Solicitation No. ${RFO_NO} · DebtBook's-Debt Management · Respondent: Colaberry`;
const DRAFT = 'DRAFT / NOT FOR SUBMISSION';
// Ali's decision on Basecamp, 13 Dec 2026: the pursuit is a practice run that ends at his final sign-off.
const PRACTICE = {
  decided_by: 'Ali (Managing Director), Basecamp',
  date: '2026-12-13',
  submitted: false,
  note: 'PRACTICE RUN: nothing is submitted to TxDOT and nothing is filed on Bonfire. SOW 1.6.7 requires a vendor whose "primary commercial offering [includes] municipal debt administration", and Colaberry is not one.',
};
// N-30 (Ali, 13 Dec 2026): mark only the publisher's SOC report details, if supplied, and say so on the cover.
const CONFIDENTIAL_NOTE = 'Confidential or proprietary information (Solicitation T&Cs III.05): only the platform publisher\'s SOC report details, if supplied, are marked. Nothing else in this Response is marked.';

function fail(msg) {
  console.error(`build-proposal-package: ${msg}`);
  process.exit(1);
}

// ---------------------------------------------------------------------------------------------------------
// 1. Inputs: the RFO (section list, SOW items, AI points) and the ten section files.
// ---------------------------------------------------------------------------------------------------------
if (!existsSync(rfoFile)) fail(`solicitation not found: ${path.relative(repo, rfoFile)}`);
if (!existsSync(draftDir)) fail(`draft folder not found: ${path.relative(repo, draftDir)}`);
const rfoLines = readFileSync(rfoFile, 'utf8').split(/\r?\n/);

function rfoRegion(startRe, endRe) {
  const start = rfoLines.findIndex((l) => startRe.test(l));
  if (start < 0) fail(`RFO: cannot find ${startRe}`);
  let end = rfoLines.findIndex((l, i) => i > start && endRe.test(l));
  if (end < 0) end = rfoLines.length;
  return rfoLines.slice(start, end);
}

// RFO Section 13: "Section N – Title: ..." and the AI points i-xii.
const s13 = rfoRegion(/^#+\s*13\.\s*ORGANIZATION OF RESPONSE/, /^#+\s*14\.\s*EVALUATION/);
const rfoSections = [];
for (const l of s13) {
  const m = l.match(/^Section (\d+)\s*[–-]\s*([^:]+):/);
  if (m) rfoSections.push({ n: Number(m[1]), title: m[2].trim() });
}
if (rfoSections.length !== 10) fail(`RFO Section 13: expected 10 sections, found ${rfoSections.length}`);

const ROMAN = ['i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii', 'ix', 'x', 'xi', 'xii'];
const aiPoints = [];
for (let i = 0; i < s13.length; i++) {
  const m = s13[i].match(/^([ivx]+)\.\s+(.*)$/);
  if (!m || !ROMAN.includes(m[1])) continue;
  let text = m[2];
  for (let j = i + 1; j < s13.length && s13[j].trim() && !/^([ivx]+)\.\s/.test(s13[j]); j++) text += ' ' + s13[j].trim();
  aiPoints.push({ id: m[1], text: text.trim() });
}
if (aiPoints.length !== 12) fail(`RFO Section 13, Section 10: expected AI points i-xii, found ${aiPoints.length}`);

// Statement of Work items, read from the SOW text (1 ... 9.2.5), up to the IRSR exhibit that follows it.
const sowStart = rfoLines.findIndex((l, i) => /^#+\s*Statement of Work/.test(l) && /REQUIREMENTS/.test(rfoLines[i + 2] ?? ''));
if (sowStart < 0) fail('RFO: cannot find the Statement of Work');
const sowEnd = rfoLines.findIndex((l, i) => i > sowStart && /^#+\s*Information Resources and Security Requirements/.test(l));
if (sowEnd < 0) fail('RFO: cannot find the end of the Statement of Work (the IRSR exhibit heading)');
const sowLines = rfoLines.slice(sowStart, sowEnd < 0 ? undefined : sowEnd);
const sowItems = [];
const seen = new Set();
for (let i = 0; i < sowLines.length; i++) {
  const clean = sowLines[i].replace(/^#+\s*/, '').replace(/<\/?u>/g, '').trim();
  const m = clean.match(/^(\d+(?:\.\d+)*)(?:\.\s*|\s+)(\S.*)$/);
  if (!m || seen.has(m[1])) continue; // a repeated number is a cross-reference on a continuation line
  const id = m[1];
  let text = m[2];
  for (let j = i + 1; j < sowLines.length; j++) {
    const nxt = sowLines[j].replace(/<\/?u>/g, '').trim();
    if (!nxt || nxt === '---' || /^#/.test(nxt) || /^\d+(\.\d+)*\.?\s/.test(nxt)) break;
    text += ' ' + nxt;
  }
  seen.add(id);
  sowItems.push({ id, text: text.replace(/\s+/g, ' ').trim() });
}
// The rows the package tracks: 1, 1.1-1.5, 1.5.1-1.5.3, 1.6.1-1.6.10, 1.7.1-1.7.10, 2.1-2.3, 3, 3.1,
// 4.1-4.7, 5, 5.1-5.2, 6, 7.1, 7.1.1-7.1.3, 7.2-7.3, 8, 8.1, 9, 9.1-9.2, 9.2.1-9.2.5.
// Left out: the 1.6, 1.7, 2, 4 and 7 headers (their children carry the requirements) and the 1.7.n.1 sub-clauses.
const SKIP = new Set(['1.6', '1.7', '2', '4', '7']);
const sowRows = sowItems.filter((s) => s.id.split('.').length <= 3 && !SKIP.has(s.id));
for (const need of ['1', '1.5.3', '1.6.10', '1.7.10', '2.3', '3.1', '4.7', '5.2', '6', '7.3', '8.1', '9.2.5']) {
  if (!sowRows.some((s) => s.id === need)) fail(`RFO: SOW item ${need} not found; the SOW parser needs a look`);
}

function shortOf(text, max = 90) {
  const t = text.replace(/\s+/g, ' ').trim();
  const titled = t.match(/^([A-Z][A-Z ,&'/-]{3,}):/); // "FUNCTIONAL SPECIFICATIONS: ..."
  if (titled) { // sentence case, keeping short acronyms such as IT
    const s = titled[1].split(' ').map((w) => (w.length <= 2 && w !== 'OF' && w !== 'TO' ? w : w.toLowerCase())).join(' ');
    return s.charAt(0).toUpperCase() + s.slice(1);
  }
  const first = t.split(/(?<=\.)\s/)[0];
  return first.length <= max ? first : first.slice(0, max).replace(/\s+\S*$/, '') + ' …';
}

// The ten section files: 01-...md to 10-...md. A missing one stops the build.
const draftFiles = readdirSync(draftDir);
const sections = [];
const missingFiles = [];
for (const s of rfoSections) {
  const nn = String(s.n).padStart(2, '0');
  const file = draftFiles.find((f) => f.startsWith(nn + '-') && f.endsWith('.md'));
  if (!file) { missingFiles.push(`${nn}-*.md (Section ${s.n} – ${s.title})`); continue; }
  const md = readFileSync(path.join(draftDir, file), 'utf8').replace(/\r\n/g, '\n');
  const slug = file.slice(3, -3);
  sections.push({ ...s, nn, file, slug, md, pdf: `Section-${nn}-${slug}.pdf`, html: `Section-${nn}-${slug}.html` });
}
if (missingFiles.length) fail(`section file(s) missing in ${path.relative(repo, draftDir)}:\n  ${missingFiles.join('\n  ')}`);

// ---------------------------------------------------------------------------------------------------------
// 2. A small markdown-to-HTML converter: headings, paragraphs, bold/italic, inline code, links,
//    blockquotes, ordered and unordered lists (nested by indent), pipe tables, rules.
// ---------------------------------------------------------------------------------------------------------
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function inline(src) {
  const codes = [];
  let s = src.replace(/`([^`]+)`/g, (_, c) => { codes.push(`<code>${esc(c)}</code>`); return `\u0000${codes.length - 1}\u0000`; });
  s = esc(s);
  s = s.replace(/\[(?:PRACTICE )?PLACEHOLDER[^\]]*\]/g, (m) => `<mark class="ph">${m}</mark>`);
  s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, t, u) => `<a href="${u}">${t}</a>`);
  s = s.replace(/(^|[\s(])(https?:\/\/[^\s<)]+?)(?=[.,;]?(?:\s|$|\)))/g, (_, pre, u) => `${pre}<a href="${u}">${u}</a>`);
  s = s.replace(/\*\*(?=\S)(.+?)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/(^|[^*\w])\*(?=\S)([^*]+?)\*(?!\*)/g, '$1<em>$2</em>');
  s = s.replace(/(^|[^\w])_(?=\S)([^_]+?)_(?!\w)/g, '$1<em>$2</em>');
  return s.replace(/\u0000(\d+)\u0000/g, (_, i) => codes[Number(i)]);
}

const LIST_RE = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/;
const indentOf = (l) => l.match(/^\s*/)[0].replace(/\t/g, '    ').length;
const isTableSep = (l) => /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(l ?? '');
const splitRow = (l) => l.trim().replace(/^\|/, '').replace(/\|$/, '').split(/(?<!\\)\|/).map((c) => c.trim().replace(/\\\|/g, '|'));

function startsBlock(l, next) {
  return /^#{1,6}\s/.test(l) || /^\s*>/.test(l) || LIST_RE.test(l) || /^\s*(-{3,}|\*{3,})\s*$/.test(l) || (/^\s*\|/.test(l) && isTableSep(next));
}

function parseList(lines, i, base) {
  const ordered = /\d/.test(lines[i].match(LIST_RE)[2]);
  const startNo = ordered ? parseInt(lines[i].match(LIST_RE)[2], 10) : 1;
  const items = [];
  while (i < lines.length) {
    const l = lines[i];
    const m = l.match(LIST_RE);
    if (m && indentOf(l) === base) { items.push({ text: m[3], sub: '' }); i++; continue; }
    if (m && indentOf(l) > base && items.length) { const r = parseList(lines, i, indentOf(l)); items.at(-1).sub += r.html; i = r.next; continue; }
    if (l.trim() && !m && indentOf(l) > base && items.length) { items.at(-1).text += ' ' + l.trim(); i++; continue; }
    if (!l.trim()) { // a blank line ends the list unless the list continues at this level or deeper
      let k = i + 1; while (k < lines.length && !lines[k].trim()) k++;
      const km = lines[k]?.match(LIST_RE);
      if (km && indentOf(lines[k]) >= base) { i = k; continue; }
    }
    break;
  }
  const tag = ordered ? 'ol' : 'ul';
  const attr = ordered && startNo !== 1 ? ` start="${startNo}"` : '';
  return { html: `<${tag}${attr}>${items.map((it) => `<li>${inline(it.text)}${it.sub}</li>`).join('')}</${tag}>`, next: i };
}

function mdToHtml(md) {
  const lines = md.replace(/\r\n/g, '\n').split('\n');
  const out = [];
  let i = 0;
  while (i < lines.length) {
    const l = lines[i];
    if (!l.trim()) { i++; continue; }
    let m;
    if ((m = l.match(/^(#{1,6})\s+(.*?)\s*#*\s*$/))) { out.push(`<h${m[1].length}>${inline(m[2])}</h${m[1].length}>`); i++; continue; }
    if (/^\s*(-{3,}|\*{3,})\s*$/.test(l)) { out.push('<hr>'); i++; continue; }
    if (/^\s*>/.test(l)) {
      const q = [];
      while (i < lines.length && /^\s*>/.test(lines[i])) q.push(lines[i++].replace(/^\s*>\s?/, ''));
      out.push(`<blockquote>${mdToHtml(q.join('\n'))}</blockquote>`);
      continue;
    }
    if (/^\s*\|/.test(l) && isTableSep(lines[i + 1])) {
      const head = splitRow(l);
      const aligns = splitRow(lines[i + 1]).map((c) => (/^:-+:$/.test(c) ? 'center' : /-+:$/.test(c) ? 'right' : ''));
      i += 2;
      const rows = [];
      while (i < lines.length && /^\s*\|/.test(lines[i])) rows.push(splitRow(lines[i++]));
      const cell = (tag, c, k) => `<${tag}${aligns[k] ? ` style="text-align:${aligns[k]}"` : ''}>${inline(c)}</${tag}>`;
      out.push(`<table><thead><tr>${head.map((c, k) => cell('th', c, k)).join('')}</tr></thead><tbody>${rows
        .map((r) => `<tr>${head.map((_, k) => cell('td', r[k] ?? '', k)).join('')}</tr>`).join('')}</tbody></table>`);
      continue;
    }
    if (LIST_RE.test(l)) { const r = parseList(lines, i, indentOf(l)); out.push(r.html); i = r.next; continue; }
    const para = [l.trim()];
    i++;
    while (i < lines.length && lines[i].trim() && !startsBlock(lines[i], lines[i + 1])) para.push(lines[i++].trim());
    out.push(`<p>${inline(para.join(' '))}</p>`);
  }
  return out.join('\n');
}

// ---------------------------------------------------------------------------------------------------------
// 3. Printable pages: RFO Section 13 header, DRAFT banner, diagonal watermark, yellow placeholders.
// ---------------------------------------------------------------------------------------------------------
const CSS = `
  @page { size: Letter; margin: 0.75in; }
  * { box-sizing: border-box; }
  body { font: 10.5pt/1.45 "Segoe UI", Calibri, Arial, sans-serif; color: #1a1a1a; margin: 0; }
  .watermark { position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%) rotate(-35deg);
    font: 700 54pt/1 "Segoe UI", Arial, sans-serif; color: rgba(200, 0, 0, 0.13); white-space: nowrap;
    pointer-events: none; z-index: 1000; letter-spacing: 2pt; }
  .banner { background: #b00020; color: #fff; text-align: center; font-weight: 700; letter-spacing: 1.5pt;
    padding: 6pt 8pt; margin-bottom: 10pt; border-radius: 3pt; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .practice { border: 1.5pt solid #b00020; background: #fff4f4; color: #5a0010; padding: 5pt 8pt; margin-bottom: 10pt;
    font-size: 9pt; border-radius: 3pt; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .practice p { margin: 2pt 0; }
  .rfo-header { border-bottom: 2pt solid #1f3a5f; padding-bottom: 6pt; margin-bottom: 12pt; }
  .rfo-header .sec { font-size: 17pt; font-weight: 700; color: #1f3a5f; margin: 0; }
  .rfo-header .sol { font-size: 9.5pt; color: #444; margin: 3pt 0 0; }
  h1, h2, h3, h4 { color: #1f3a5f; break-after: avoid; }
  h1 { font-size: 15pt; } h2 { font-size: 13pt; margin-top: 16pt; } h3 { font-size: 11.5pt; }
  blockquote { margin: 8pt 0; padding: 4pt 10pt; border-left: 3pt solid #8aa4c8; background: #f2f5fa; color: #333;
    -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  blockquote p { margin: 3pt 0; }
  table { border-collapse: collapse; width: 100%; margin: 8pt 0; font-size: 9.5pt; }
  th, td { border: 0.75pt solid #9aa5b5; padding: 3pt 5pt; vertical-align: top; text-align: left; }
  th { background: #e3e9f2; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  tr { break-inside: avoid; }
  code { font-family: Consolas, monospace; font-size: 9pt; background: #f1f1f1; padding: 0 2pt; }
  mark.ph { background: #fff200; color: #000; padding: 0 1pt; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  a { color: #1a4d8f; word-break: break-all; }
  hr { border: 0; border-top: 0.75pt solid #bbb; margin: 12pt 0; }
  ul, ol { padding-left: 18pt; } li { margin: 2pt 0; }
  @media screen { body { padding: 24px 32px; } }
`;

function page({ title, headerTitle, body }) {
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>${esc(title)}</title><style>${CSS}</style></head>
<body>
<div class="watermark" aria-hidden="true">${DRAFT}</div>
<div class="banner">${DRAFT}</div>
<div class="practice"><p><strong>${esc(PRACTICE.note)}</strong> (${esc(PRACTICE.decided_by)}, ${PRACTICE.date})</p><p>${esc(CONFIDENTIAL_NOTE)}</p></div>
<header class="rfo-header"><p class="sec">${esc(headerTitle)}</p><p class="sol">${esc(SOLICITATION_LINE)}</p></header>
<main>
${body}
</main>
</body></html>
`;
}

function sectionBody(sec) {
  const lines = sec.md.split('\n');
  // The page header replaces the file's own "# Section N – Title" line and its "Response to TxDOT ..." byline.
  let i = 0;
  while (i < lines.length && !lines[i].trim()) i++;
  const h1 = lines[i]?.match(/^#\s+Section\s+(\d+)\s*[–-]\s*(.+)$/);
  if (h1) {
    if (Number(h1[1]) !== sec.n || h1[2].trim() !== sec.title) {
      console.warn(`warning: ${sec.file} heading "${lines[i]}" differs from RFO Section 13 "Section ${sec.n} – ${sec.title}"; the RFO title is used`);
    }
    i++;
    while (i < lines.length && !lines[i].trim()) i++;
    if (/^Response to TxDOT Solicitation/.test(lines[i] ?? '')) while (i < lines.length && lines[i].trim()) i++;
  }
  return mdToHtml(lines.slice(i).join('\n'));
}

// ---------------------------------------------------------------------------------------------------------
// 4. Compliance matrix: each requirement, where the draft addresses it, and its status.
// ---------------------------------------------------------------------------------------------------------
// Index every draft file into headings (with their bodies), table rows and list items.
function indexFile(sec) {
  const lines = sec.md.split('\n');
  const headings = [];
  const rows = [];
  const bullets = [];
  let current = null;
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    const h = l.match(/^(#{1,6})\s+(.*)$/);
    if (h) { current = { level: h[1].length, text: h[2].trim(), body: [] }; headings.push(current); continue; }
    if (current) current.body.push(l);
    if (/^\s*\|/.test(l) && !isTableSep(l)) rows.push({ cells: splitRow(l), text: l, heading: current?.text ?? '' });
    const b = l.match(LIST_RE);
    if (b) {
      let text = b[3];
      for (let j = i + 1; j < lines.length && lines[j].trim() && !LIST_RE.test(lines[j]) && indentOf(lines[j]) > indentOf(l); j++) text += ' ' + lines[j].trim();
      bullets.push({ text, heading: current?.text ?? '' });
    }
  }
  // A heading's addressing text runs to the next heading of the same or a higher level.
  for (let k = 0; k < headings.length; k++) {
    const body = [...headings[k].body];
    for (let n = k + 1; n < headings.length && headings[n].level > headings[k].level; n++) body.push(headings[n].text, ...headings[n].body);
    headings[k].full = headings[k].text + '\n' + body.join('\n');
  }
  return { sec, headings, rows, bullets };
}
const index = sections.map(indexFile);
const sec05 = index.find((x) => x.sec.n === 5);

const num = (id) => id.split('.').map(Number);
function inRange(id, a, b) {
  const [x, lo, hi] = [num(id), num(a), num(b)];
  if (x.length !== lo.length || lo.length !== hi.length) return false;
  if (x.slice(0, -1).join('.') !== lo.slice(0, -1).join('.') || lo.slice(0, -1).join('.') !== hi.slice(0, -1).join('.')) return false;
  return x.at(-1) >= lo.at(-1) && x.at(-1) <= hi.at(-1);
}
function mentions(text, id) {
  const idRe = id.replace(/\./g, '\\.');
  if (new RegExp(`(^|[^\\d.])${idRe}(?![\\d]|\\.\\d)`).test(text)) return true;
  for (const m of text.matchAll(/(\d+(?:\.\d+)+)\s*[–-]\s*(\d+(?:\.\d+)+)/g)) if (inRange(id, m[1], m[2])) return true;
  return false;
}
const strip = (s) => s.replace(/\*\*/g, '').trim();
const statusOf = (text) => (/\[(?:PRACTICE )?PLACEHOLDER/.test(text) ? 'placeholder' : 'addressed');

function locateSow(id) {
  // SOW 4-9 share their numbers with IRSR items (4.1-4.11, 5.1-5.7), so they are looked up only under
  // Section 5's own "SOW N – ..." heading: a list item that starts with the number, else that heading when
  // its text names the item (or a range that covers it).
  const top = Number(id.split('.')[0]);
  if (top >= 4) {
    const h = sec05.headings.find((x) => new RegExp(`^SOW ${top}\\s*[–-]`).test(x.text));
    if (!h) return null;
    const re = new RegExp(`^\\**${id.replace(/\./g, '\\.')}(\\s|\\*)`);
    const b = sec05.bullets.find((x) => x.heading === h.text && re.test(x.text));
    if (b) return { where: `${sec05.sec.file} › ${h.text} (item ${id})`, text: b.text };
    if (id === String(top) || mentions(h.full, id)) return { where: `${sec05.sec.file} › ${h.text}`, text: h.full };
    return null;
  }
  const order = [sec05, ...index.filter((x) => x !== sec05)];
  for (const f of order) { // most specific first: a table row whose first cell is the item
    const r = f.rows.find((row) => strip(row.cells[0] ?? '') === id);
    if (r) return { where: `${f.sec.file} › ${r.heading} (table row ${id})`, text: r.text };
  }
  for (const f of order) { // a list item that starts with the item number, e.g. "**1.5.1 Standard ..."
    const b = f.bullets.find((x) => new RegExp(`^\\**${id.replace(/\./g, '\\.')}(\\s|\\*)`).test(x.text));
    if (b) return { where: `${f.sec.file} › ${b.heading} (item ${id})`, text: b.text };
  }
  for (const f of order) { // the deepest heading that names the item (or a range that covers it)
    const hs = f.headings.filter((h) => mentions(h.text, id));
    if (hs.length) { const h = hs.sort((a, b) => b.level - a.level)[0]; return { where: `${f.sec.file} › ${h.text}`, text: h.full }; }
  }
  return null;
}

function locateAi(id) {
  const f = index.find((x) => x.sec.n === 10);
  const r = f.rows.find((row) => new RegExp(`^${id}\\.\\s`).test(strip(row.cells[0] ?? '')));
  return r ? { where: `${f.sec.file} › ${r.heading || 'AI Explanation'} (row ${strip(r.cells[0])})`, text: r.text } : null;
}

const matrix = [];
for (const s of sections) {
  const h1 = s.md.match(/^#\s+(.*)$/m)?.[1] ?? '(no heading)';
  matrix.push({ group: 'RFO Section 13 sections', requirement: `Section ${s.n} – ${s.title}`, ref: `RFO Section 13, Section ${s.n}`, where: `${s.file} › ${h1}`, status: statusOf(s.md) });
}
for (const it of sowRows) {
  const hit = locateSow(it.id);
  matrix.push({ group: 'Statement of Work', requirement: shortOf(it.text), ref: `SOW ${it.id}`, where: hit?.where ?? '—', status: hit ? statusOf(hit.text) : 'missing' });
}
for (const p of aiPoints) {
  const hit = locateAi(p.id);
  matrix.push({ group: 'AI Explanation (RFO Section 13, Section 10)', requirement: shortOf(p.text), ref: `RFO Section 13, Section 10, point ${p.id}`, where: hit?.where ?? '—', status: hit ? statusOf(hit.text) : 'missing' });
}
const counts = { addressed: 0, placeholder: 0, missing: 0 };
for (const r of matrix) counts[r.status]++;

function matrixHtml() {
  const groups = [...new Set(matrix.map((r) => r.group))];
  const badge = (s) => `<span class="st st-${s}">${s}</span>`;
  const body = `
<p>Built from <code>${esc(path.relative(repo, draftDir).replace(/\\/g, '/'))}</code>. Requirements are read from
<code>docs/solicitation/RFO-${RFO_NO}.md</code> (RFO Section 13 and the Statement of Work). A row is <b>placeholder</b> when its
addressing text still holds a [PLACEHOLDER], and <b>missing</b> when no heading or row in the draft mentions it.</p>
<table class="summary"><tr><th>Rows</th><th>Addressed</th><th>Placeholder</th><th>Missing</th></tr>
<tr><td>${matrix.length}</td><td>${counts.addressed}</td><td>${counts.placeholder}</td><td>${counts.missing}</td></tr></table>
${groups.map((g) => `<h2>${esc(g)}</h2>
<table class="matrix"><thead><tr><th style="width:30%">Requirement</th><th style="width:17%">RFO reference</th><th>Where it is addressed (file › heading)</th><th style="width:10%">Status</th></tr></thead><tbody>
${matrix.filter((r) => r.group === g).map((r) => `<tr><td>${esc(r.requirement)}</td><td>${esc(r.ref)}</td><td>${esc(r.where)}</td><td>${badge(r.status)}</td></tr>`).join('\n')}
</tbody></table>`).join('\n')}`;
  return page({ title: 'Compliance matrix', headerTitle: 'Compliance Matrix (internal working document, not an RFO Section 13 section)', body })
    .replace('</style>', `.st{font-weight:700;padding:0 4pt;border-radius:2pt;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.st-addressed{background:#d7f0dc;color:#14532d}.st-placeholder{background:#fff200;color:#000}.st-missing{background:#f8d0d0;color:#8b0000}
table.summary{width:auto}table.summary td,table.summary th{text-align:center;padding:3pt 12pt}</style>`);
}

// ---------------------------------------------------------------------------------------------------------
// 5. Sealed price placeholder. Pricing belongs to Ali and Kes only: no numbers are ever written here.
// ---------------------------------------------------------------------------------------------------------
const PRICE_TEXT = `${DRAFT}

SEALED PRICE FILE: PLACEHOLDER ONLY

The Price Schedule (TxDOT form 5-04 Price Schedule.xlsx, RFO Section 3) is completed and sealed by Ali and Kes.
Pricing is owned only by Ali and Kes. It is never drafted, estimated or posted by the build team or by Claude.

The completed Price Schedule is NOT part of this repository and is never committed to it, posted on Basecamp,
or shared outside the people Ali and Kes choose.

This package is INCOMPLETE until Ali and Kes add the sealed Price Schedule themselves, outside this repository,
at the time of submission.

Exporting is not submitting.
`;

// ---------------------------------------------------------------------------------------------------------
// 6. Build: write HTML, print PDFs, write the matrix, the price file, the preview and the manifest.
// ---------------------------------------------------------------------------------------------------------
function loadPlaywright() {
  const req = createRequire(path.resolve(repo, '../rec-tools/package.json'));
  try { return req('playwright'); } catch (e) {
    fail(`Playwright not found in ../rec-tools/node_modules (${e.message}). Run "npm install" in ../rec-tools.`);
  }
}

async function launch(chromium) {
  try { return { browser: await chromium.launch({ channel: 'msedge' }), engine: 'msedge' }; } catch (e) {
    console.warn(`warning: Edge not available (${e.message.split('\n')[0]}); using bundled Chromium`);
    return { browser: await chromium.launch(), engine: 'chromium' };
  }
}

const footer = (label) => `<div style="width:100%;font:8pt 'Segoe UI',Arial,sans-serif;color:#555;padding:0 0.75in;display:flex;justify-content:space-between">
  <span>${esc(label)}</span><span style="color:#b00020;font-weight:700">${DRAFT}</span><span>Page <span class="pageNumber"></span> of <span class="totalPages"></span></span></div>`;

async function printPdf(ctx, htmlFile, pdfFile, label, landscape = false) {
  const pg = await ctx.newPage();
  try {
    await pg.goto(pathToFileURL(htmlFile).href, { waitUntil: 'load', timeout: 30000 });
    await pg.pdf({
      path: pdfFile, format: 'Letter', landscape, printBackground: true,
      margin: { top: '0.75in', bottom: '0.75in', left: '0.75in', right: '0.75in' },
      displayHeaderFooter: true, headerTemplate: '<div></div>', footerTemplate: footer(label),
    });
  } finally { await pg.close(); }
}

function pdfPages(file) {
  const s = readFileSync(file).toString('latin1');
  return (s.match(/\/Type\s*\/Page(?![s\w])/g) ?? []).length;
}

function sha256(file) { return createHash('sha256').update(readFileSync(file)).digest('hex'); }
function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? walk(path.join(dir, d.name)) : [path.join(dir, d.name)]));
}

mkdirSync(path.join(outDir, 'html'), { recursive: true });
mkdirSync(path.join(outDir, 'price'), { recursive: true });

const { chromium } = loadPlaywright();
const { browser, engine } = await launch(chromium);
const pageCounts = {};
try {
  const ctx = await browser.newContext({ viewport: { width: 1000, height: 1300 } });
  for (const s of sections) {
    const htmlFile = path.join(outDir, 'html', s.html);
    writeFileSync(htmlFile, page({ title: `Section ${s.n} – ${s.title}`, headerTitle: `Section ${s.n} – ${s.title}`, body: sectionBody(s) }));
    await printPdf(ctx, htmlFile, path.join(outDir, s.pdf), `Section ${s.n} – ${s.title} · Solicitation No. ${RFO_NO}`);
    pageCounts[s.pdf] = pdfPages(path.join(outDir, s.pdf));
    console.log(`  ${s.pdf}  ${pageCounts[s.pdf]} page(s)`);
  }
  const mHtml = path.join(outDir, 'compliance-matrix.html');
  writeFileSync(mHtml, matrixHtml());
  await printPdf(ctx, mHtml, path.join(outDir, 'compliance-matrix.pdf'), `Compliance matrix · Solicitation No. ${RFO_NO}`, true);
  pageCounts['compliance-matrix.pdf'] = pdfPages(path.join(outDir, 'compliance-matrix.pdf'));

  // Preview: the first screen of Section 5's page, so a reviewer can see the header, banner and watermark.
  const s5 = sections.find((s) => s.n === 5);
  const pv = await ctx.newPage();
  try {
    await pv.emulateMedia({ media: 'print' });
    await pv.goto(pathToFileURL(path.join(outDir, 'html', s5.html)).href, { waitUntil: 'load', timeout: 30000 });
    await pv.screenshot({ path: path.join(outDir, 'preview-section-05.png') });
  } finally { await pv.close(); }
} finally { await browser.close(); }

writeFileSync(path.join(outDir, 'price', 'PRICE-FILE-SEALED.txt'), PRICE_TEXT);

let gitCommit = null;
try { gitCommit = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: repo, encoding: 'utf8', timeout: 10000 }).trim(); } catch (e) {
  console.warn(`warning: git rev-parse failed (${e.message.split('\n')[0]}); git_commit is null`);
}

// Needs named inside a [PLACEHOLDER ...] marker. A plain mention (for example "N-13, decided by Ali") is not a gap.
const needIds = [...new Set(sections.flatMap((s) => [...s.md.matchAll(/\[(?:PRACTICE )?PLACEHOLDER[^\]]*\]/g)]
  .flatMap((m) => m[0].match(/\bN-\d{2}\b/g) ?? [])))].sort();
// Every need NEEDS.md lists as open, including those with no placeholder in a section (for example the
// pass/fail N-22), so the manifest never reads as if a gate were clear when it is not (judge run 3, A-14).
const needsFile = path.join(path.dirname(draftDir), 'NEEDS.md');
const openNeedsAll = existsSync(needsFile)
  ? [...new Set(readFileSync(needsFile, 'utf8').split(/\r?\n/)
    .map((l) => l.split('|').map((c) => c.trim()))
    .filter((c) => /^N-\d{2}$/.test(c[1] ?? '') && /^\**open/i.test(c.at(-2) ?? ''))
    .map((c) => c[1]))].sort()
  : needIds;
const openNeedsNoPlaceholder = openNeedsAll.filter((n) => !needIds.includes(n));
const manifestFile = path.join(outDir, 'manifest.json');
const rel = (f) => path.relative(outDir, f).replace(/\\/g, '/');
const files = walk(outDir).filter((f) => f !== manifestFile).sort().map((f) => {
  const name = rel(f);
  const role = name.startsWith('price/') ? 'sealed price placeholder (Ali and Kes add the real file)'
    : /^Section-\d\d-.*\.pdf$/.test(name) ? 'RFO Section 13 section document'
      : name.startsWith('compliance-matrix') ? 'compliance matrix (internal)'
        : name.startsWith('html/') ? 'printable source page' : 'review aid';
  return { name, bytes: statSync(f).size, sha256: sha256(f), role, ...(pageCounts[name] ? { pages: pageCounts[name] } : {}) };
});

const manifest = {
  package: `TxDOT RFO ${RFO_NO} DebtBook's-Debt Management: Colaberry response package (${path.basename(outDir)})`,
  rfo_number: RFO_NO,
  built_at: new Date().toISOString(),
  draft_dir: path.relative(repo, draftDir).replace(/\\/g, '/'),
  git_commit: gitCommit,
  status: DRAFT,
  practice_run: PRACTICE,
  cover_note: CONFIDENTIAL_NOTE,
  go_decision: null,
  go_decision_note: 'A human go/no-go is required (the gold gate). This script never sets it. Exporting is not submitting.',
  pdf_engine: engine,
  price_file: { name: 'price/PRICE-FILE-SEALED.txt', sha256: sha256(path.join(outDir, 'price', 'PRICE-FILE-SEALED.txt')), note: 'Placeholder. The Price Schedule (5-04) is completed and sealed by Ali and Kes and is not in this repository.' },
  compliance_counts: { rows: matrix.length, ...counts },
  placeholders_per_section: Object.fromEntries(sections.map((s) => [`Section ${s.n} – ${s.title}`, (s.md.match(/\[(?:PRACTICE )?PLACEHOLDER/g) ?? []).length])),
  open_needs: needIds,
  open_needs_all: openNeedsAll,
  open_needs_without_placeholder: openNeedsNoPlaceholder,
  files,
};
writeFileSync(manifestFile, JSON.stringify(manifest, null, 2) + '\n');

console.log(`\nPackage: ${path.relative(repo, outDir)}  (${DRAFT})`);
console.log(PRACTICE.note);
console.log(`Compliance matrix: ${matrix.length} rows · ${counts.addressed} addressed · ${counts.placeholder} placeholder · ${counts.missing} missing`);
console.log(`Open needs: ${needIds.join(', ')}`);
console.log(`Open in NEEDS.md, no placeholder: ${openNeedsNoPlaceholder.join(', ') || 'none'}`);
console.log('go_decision: null. A human go/no-go is required. Exporting is not submitting.');
