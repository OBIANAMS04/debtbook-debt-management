// STORY-002 — Predictive analytics (rules-based stand-in for the AI model), human in the loop.
import test from 'node:test';
import assert from 'node:assert/strict';
import { runAnalysis, assessDebt, RULES, ADVISORY, AccessDeniedError } from '../app/core/index.mjs';
import { makeSystem, newAudit, PEOPLE } from './r0-fixture.mjs';

const ASOF = '2026-12-10';

test('STORY-002 AC1: Given historical debt data, when I run the AI analysis, then the system provides risk assessments.', () => {
  const { ctx, store } = makeSystem();
  const run = runAnalysis(ctx, PEOPLE.analyst, { asOf: ASOF });
  const byId = Object.fromEntries(run.results.map((r) => [r.debtId, r]));
  // Variable-rate notes, 1.4x coverage, all principal due inside 24 months: every rule fires and the level is high.
  assert.equal(byId.do104.status, 'assessed');
  assert.equal(byId.do104.riskLevel, 'high');
  assert.equal(byId.do104.score, 6);
  assert.equal(byId.do104.reasons.length, 3);
  assert.match(byId.do104.reasons.join(' '), /Variable rate/);
  assert.equal(byId.do102.riskLevel, 'medium', 'thin 1.45x coverage');
  assert.equal(byId.do101.riskLevel, 'low');
  for (const r of run.results.filter((x) => x.status === 'assessed')) {
    assert.equal(r.factors.length, RULES.length, 'every rule shows its points and reason');
    assert.equal(r.advisory, ADVISORY);
    assert.equal(r.reviewStatus, 'awaiting review', 'a person decides');
    assert.match(r.method, /rules-based stand-in/);
  }
  assert.equal(byId.do105.status, 'not-applicable', 'a paid-off loan has no repayment risk');
  assert.equal(store.read('assessments').length, run.results.length, 'results are kept');
  // Deterministic: same data, same day, same answer.
  assert.deepEqual(assessDebt(store.get('debts', 'do104'), ASOF), assessDebt(store.get('debts', 'do104'), ASOF));
});

test('STORY-002 AC1: payment history counts — a late payment raises the rating', () => {
  const { store } = makeSystem();
  const d = store.get('debts', 'do101');
  const base = assessDebt(d, ASOF);
  const late = assessDebt({ ...d, schedule: d.schedule.map((l) => (l.status === 'paid' ? { ...l, status: 'late' } : l)) }, ASOF);
  assert.equal(late.score, base.score + 2);
  assert.match(late.reasons.join(' '), /1 payment was late/);
});

test('STORY-002 AC2: Given incomplete data, when I run the AI analysis, then the system alerts me to missing information.', () => {
  const { ctx } = makeSystem();
  const run = runAnalysis(ctx, PEOPLE.analyst, { asOf: ASOF, debtIds: ['do106'] });
  const [r] = run.results;
  assert.equal(r.status, 'incomplete');
  assert.equal(r.riskLevel, undefined, 'no score is invented');
  assert.deepEqual(r.missing, ['interest rate', 'coverage ratio', 'payment schedule']);
  assert.match(r.message, /^Not assessed — missing information for Mobility Fund Bonds, Series 2027 \(planned\): interest rate, coverage ratio, payment schedule/);
});

test('STORY-002 AC3 (Trust): AI analysis results are logged with timestamps and user IDs.', () => {
  const { ctx, store } = makeSystem();
  const run = runAnalysis(ctx, PEOPLE.reviewer, { asOf: ASOF });
  const log = newAudit(store).filter((e) => e.action === 'analyze');
  assert.equal(log.length, run.results.length, 'one entry per result, including the alert');
  for (const e of log) {
    assert.equal(e.actorId, 'p105');
    assert.equal(e.at, '2026-12-10T15:00:00.000Z');
    assert.equal(e.details.runId, run.runId);
  }
  for (const r of store.read('assessments')) assert.deepEqual([r.runBy, r.runAt], ['p105', '2026-12-10T15:00:00.000Z']);
  assert.ok(log.some((e) => e.outcome === 'alert' && /missing information/.test(e.summary)));
});

test('STORY-002 failure path: an AI model failure is reported per debt, logged as failed, and gives no rating', () => {
  const { ctx, store } = makeSystem();
  const broken = [...RULES, { id: 'broken', label: 'Broken rule', evaluate: () => { throw new Error('model weights not loaded'); } }];
  const run = runAnalysis(ctx, PEOPLE.analyst, { asOf: ASOF, debtIds: ['do101'], rules: broken });
  assert.equal(run.results[0].status, 'failed');
  assert.match(run.results[0].message, /risk model failed .* model weights not loaded\. No rating was produced/);
  assert.equal(newAudit(store)[0].outcome, 'failed');
});

test('STORY-002 failure path: unauthorized AI access is refused and logged', () => {
  const { ctx, store } = makeSystem();
  assert.throws(() => runAnalysis(ctx, PEOPLE.vendor), AccessDeniedError);
  assert.throws(() => runAnalysis(ctx, PEOPLE.deactivated), AccessDeniedError);
  assert.equal(store.read('assessments').length, 0);
  assert.deepEqual(newAudit(store).map((e) => e.outcome), ['refused', 'refused']);
});
