// STORY-P4 — the needs loop, repo side: when a real answer lands, resolve the need and update the draft from it.
//
// An answer comes back from the Tab Board (Enterprise tab, "Needs you") as Sharath, Ali or Kes gave it.
// Save it as docs/proposal/answers/N-xx.json:
//   { "need": "N-06", "answeredBy": "Sharath", "answeredOn": "2026-12-15",
//     "source": "Publisher SLA v3, page 2 (Tab Board answer)",
//     "text": "Support runs 7 a.m. to 7 p.m. Central ...",
//     "replacements": ["optional: one text per placeholder, in file order, when they ask different things"] }
// Then run:  node scripts/apply-need-answer.mjs docs/proposal/answers/N-06.json          (dry run, prints the plan)
//            node scripts/apply-need-answer.mjs docs/proposal/answers/N-06.json --write  (applies it)
//            node scripts/build-proposal-package.mjs                                      (rebuilds the package)
//
// Trust rules (the story's third line): a need is never closed without a real answer, naming who gave it, when,
// and from what source; a signature is never filled here (it goes on the form itself); the answerer must be a
// person the need is routed to. Applying the same answer twice changes nothing.

import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

export class NeedAnswerError extends Error {}

const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** The NEEDS.md table row for a need, as { line, index, cells }. */
export function findNeedRow(needsMd, need) {
  const lines = needsMd.split('\n');
  const index = lines.findIndex((l) => l.startsWith(`| ${need} |`));
  if (index < 0) return null;
  const cells = lines[index].split('|').slice(1, -1).map((c) => c.trim());
  return { line: lines[index], index, cells }; // cells: ID, Type, Need, Used in, Routed to, Status
}

/** Every [PLACEHOLDER: N-xx ...] marker whose first need is this one (markers may span lines). */
export function placeholderPattern(need) {
  return new RegExp(`\\[PLACEHOLDER: ${need}(?!\\d)[^\\]]*\\]`, 'g');
}

function check(answer, row) {
  const missing = ['need', 'answeredBy', 'answeredOn', 'source', 'text'].filter((k) => !String(answer[k] ?? '').trim());
  if (missing.length) throw new NeedAnswerError(`Not applied: the answer has no ${missing.join(', ')}. A need closes only with a real answer.`);
  if (!DATE.test(answer.answeredOn)) throw new NeedAnswerError(`Not applied: answeredOn must be YYYY-MM-DD, got "${answer.answeredOn}".`);
  if (!row) throw new NeedAnswerError(`Not applied: ${answer.need} is not in NEEDS.md.`);
  const [, type, , , routedTo] = row.cells;
  if (type === 'signature') throw new NeedAnswerError(`Not applied: ${answer.need} is a signature. Signatures go on the form itself and are never filled in from here.`);
  if (!routedTo.toLowerCase().includes(String(answer.answeredBy).trim().toLowerCase()))
    throw new NeedAnswerError(`Not applied: ${answer.need} is routed to "${routedTo}", not ${answer.answeredBy}.`);
}

/**
 * Pure: returns the updated NEEDS.md and draft files. drafts = { 'name.md': text }.
 * Result: { needsMd, drafts, changedFiles, replaced, alreadyResolved }.
 */
export function applyAnswer({ needsMd, drafts, answer }) {
  const row = findNeedRow(needsMd, answer.need);
  check(answer, row);
  const cite = ` (Source: ${answer.source}; ${answer.answeredBy}, ${answer.answeredOn}.)`;
  const extra = Array.isArray(answer.replacements) ? answer.replacements : [];
  let n = 0;
  const changedFiles = [];
  const sectionsHit = [];
  const out = {};
  for (const name of Object.keys(drafts).sort()) {
    const before = drafts[name];
    const after = before.replace(placeholderPattern(answer.need), () => `${String(extra[n++] ?? answer.text).trim()}${cite}`);
    out[name] = after;
    if (after !== before) { changedFiles.push(name); sectionsHit.push(name.replace(/\.md$/, '')); }
  }
  if (extra.length && extra.length !== n)
    throw new NeedAnswerError(`Not applied: ${extra.length} replacements given but ${answer.need} has ${n} placeholder(s) in the draft.`);

  const status = row.cells[5];
  const alreadyResolved = /\*\*resolved\*\*/.test(status);
  let needsOut = needsMd;
  if (!alreadyResolved) {
    const where = sectionsHit.length ? `Applied in ${sectionsHit.join(', ')}.` : 'No placeholder was left in the draft.';
    const cells = [...row.cells];
    cells[5] = `**resolved** ${answer.answeredOn}: ${where} Source: ${answer.answeredBy}, ${answer.source}, ${answer.answeredOn}.`;
    const lines = needsMd.split('\n');
    lines[row.index] = `| ${cells.join(' | ')} |`;
    needsOut = lines.join('\n');
  }
  return { needsMd: needsOut, drafts: out, changedFiles, replaced: n, alreadyResolved };
}

// ---- command line ----
const here = dirname(fileURLToPath(import.meta.url));
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const [file, flag] = process.argv.slice(2);
  if (!file) { console.error('Usage: node scripts/apply-need-answer.mjs <answers/N-xx.json> [--write]'); process.exit(2); }
  const root = join(here, '..');
  const needsPath = join(root, 'docs/proposal/NEEDS.md');
  const draftDir = join(root, 'docs/proposal/draft-v1');
  const drafts = Object.fromEntries(readdirSync(draftDir).filter((f) => f.endsWith('.md')).map((f) => [f, readFileSync(join(draftDir, f), 'utf8')]));
  try {
    const answer = JSON.parse(readFileSync(file, 'utf8'));
    const r = applyAnswer({ needsMd: readFileSync(needsPath, 'utf8'), drafts, answer });
    console.log(`${answer.need}: ${r.replaced} placeholder(s) in ${r.changedFiles.join(', ') || 'no file'}; NEEDS.md ${r.alreadyResolved ? 'already resolved' : 'marked resolved'}.`);
    if (flag !== '--write') { console.log('Dry run. Add --write to apply.'); process.exit(0); }
    for (const f of r.changedFiles) writeFileSync(join(draftDir, f), r.drafts[f]);
    if (!r.alreadyResolved) writeFileSync(needsPath, r.needsMd);
    console.log(`Written. Next: node ${relative(process.cwd(), join(here, 'build-proposal-package.mjs'))}`);
  } catch (e) {
    console.error(e instanceof NeedAnswerError ? e.message : `Failed: ${e.message}`);
    process.exit(1);
  }
}
