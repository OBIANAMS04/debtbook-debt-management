// STORY-P4 — the needs loop, repo side (scripts/apply-need-answer.mjs).
// These tests use a made-up need table and draft. They never touch the real NEEDS.md or draft-v1.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { applyAnswer, NeedAnswerError, findNeedRow, placeholderPattern } from '../scripts/apply-need-answer.mjs';

const NEEDS = [
  '| ID | Type | Need | Used in | Routed to | Status |',
  '|---|---|---|---|---|---|',
  '| N-06 | file | Support SLA | Section 5 | Sharath | open |',
  '| N-15 | signature | Signature on 3-02 | Section 1 | Ali | open |',
  '| N-60 | fact | Something else | Section 5 | Sharath | open |',
].join('\n');
const DRAFTS = {
  '05-approach.md': 'Hours: [PLACEHOLDER: N-06 support hours,\n  from the SLA.] and figures [PLACEHOLDER: N-06]. Keep [PLACEHOLDER: N-60 other].',
  '08-schedule.md': 'Support [PLACEHOLDER: N-06].',
};
const ANSWER = { need: 'N-06', answeredBy: 'Sharath', answeredOn: '2026-12-15', source: 'Publisher SLA v3', text: '8 a.m. to 6 p.m. CT' };

test('STORY-P4 AC2: Given Sharath answers a need, when the answer lands, then the need resolves and the draft updates from it', () => {
  const r = applyAnswer({ needsMd: NEEDS, drafts: DRAFTS, answer: ANSWER });
  assert.equal(r.replaced, 3);
  assert.deepEqual(r.changedFiles, ['05-approach.md', '08-schedule.md']);
  assert.doesNotMatch(Object.values(r.drafts).join('\n'), /PLACEHOLDER: N-06/);
  assert.match(r.drafts['08-schedule.md'], /8 a\.m\. to 6 p\.m\. CT \(Source: Publisher SLA v3; Sharath, 2026-12-15\.\)/);
  assert.match(r.drafts['05-approach.md'], /\[PLACEHOLDER: N-60 other\]/, 'other needs are left alone');
  assert.match(findNeedRow(r.needsMd, 'N-06').cells[5], /^\*\*resolved\*\* 2026-12-15: .*Source: Sharath, Publisher SLA v3/);
  assert.equal(findNeedRow(r.needsMd, 'N-60').cells[5], 'open');
});

test('STORY-P4 AC2: different placeholders can take different texts, in file order', () => {
  const r = applyAnswer({ needsMd: NEEDS, drafts: DRAFTS, answer: { ...ANSWER, replacements: ['hours A', 'figures B', 'channel C'] } });
  assert.match(r.drafts['05-approach.md'], /Hours: hours A .* figures figures B/s);
  assert.match(r.drafts['08-schedule.md'], /Support channel C/);
  assert.throws(() => applyAnswer({ needsMd: NEEDS, drafts: DRAFTS, answer: { ...ANSWER, replacements: ['only one'] } }), NeedAnswerError);
});

test('STORY-P4 AC2: applying the same answer twice changes nothing the second time', () => {
  const once = applyAnswer({ needsMd: NEEDS, drafts: DRAFTS, answer: ANSWER });
  const twice = applyAnswer({ needsMd: once.needsMd, drafts: once.drafts, answer: ANSWER });
  assert.equal(twice.replaced, 0);
  assert.equal(twice.alreadyResolved, true);
  assert.equal(twice.needsMd, once.needsMd);
  assert.deepEqual(twice.drafts, once.drafts);
});

test('STORY-P4 AC3: a need is never closed without a real answer (who, when, source, text)', () => {
  for (const k of ['answeredBy', 'answeredOn', 'source', 'text']) {
    assert.throws(() => applyAnswer({ needsMd: NEEDS, drafts: DRAFTS, answer: { ...ANSWER, [k]: ' ' } }), NeedAnswerError, k);
  }
  assert.throws(() => applyAnswer({ needsMd: NEEDS, drafts: DRAFTS, answer: { ...ANSWER, answeredOn: '15 Dec' } }), NeedAnswerError);
  assert.throws(() => applyAnswer({ needsMd: NEEDS, drafts: DRAFTS, answer: { ...ANSWER, need: 'N-99' } }), NeedAnswerError);
});

test('STORY-P4 AC3: a signature is never synthesized, and only the routed person can answer', () => {
  assert.throws(() => applyAnswer({ needsMd: NEEDS, drafts: DRAFTS, answer: { ...ANSWER, need: 'N-15', answeredBy: 'Ali' } }), /signature/);
  assert.throws(() => applyAnswer({ needsMd: NEEDS, drafts: DRAFTS, answer: { ...ANSWER, answeredBy: 'Claude' } }), /routed to/);
});

test('STORY-P4: every Sharath need in the real NEEDS.md still has a placeholder the loop can fill', () => {
  const needsMd = readFileSync(new URL('../docs/proposal/NEEDS.md', import.meta.url), 'utf8');
  const dir = new URL('../docs/proposal/draft-v1/', import.meta.url);
  const all = readdirSync(dir).filter((f) => f.endsWith('.md')).map((f) => readFileSync(new URL(f, dir), 'utf8')).join('\n');
  for (const need of ['N-03', 'N-04', 'N-05', 'N-06', 'N-07', 'N-09', 'N-10', 'N-17', 'N-20']) {
    const row = findNeedRow(needsMd, need);
    assert.ok(row, need);
    assert.match(row.cells[4], /Sharath/, `${need} routed to Sharath`);
    if (/^open/.test(row.cells[5])) assert.match(all, placeholderPattern(need), `${need} is open, so the draft must still mark it`);
  }
});
