// STORY-008 — Scoring mechanism (rules-based stand-in for the AI model), ties to a person, everything logged.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluateSubmission, rankSolicitation, resolveTie, scoreCriterion, generateComplianceReport,
  SCORING_CRITERIA, SAMPLE_SUBMISSIONS, SAMPLE_SOLICITATION, SCORING_METHOD, SCORING_ADVISORY,
  AccessDeniedError, ValidationError, DebtBookError,
} from '../app/core/index.mjs';
import { makeSystem, newAudit, PEOPLE } from './r0-fixture.mjs';

const [C, D, E] = SAMPLE_SUBMISSIONS;
const sub = (s) => ({ solicitationId: SAMPLE_SOLICITATION, ...s });

test('STORY-008 AC1: Given a submission, when it is evaluated, then the system assigns a score based on AI analysis.', () => {
  const { ctx, store } = makeSystem();
  assert.equal(SCORING_CRITERIA.reduce((t, c) => t + c.weight, 0), 100, 'weights add to 100');
  const { score } = evaluateSubmission(ctx, PEOPLE.analyst, sub(D));
  assert.equal(score.id, 'sc-0001');
  // Firm D shows 3/4 experience signals (TxDOT, transportation, bond series), 2/4 disclosure, 2/4 approach, 3/4 team.
  assert.deepEqual(score.criteria.map((c) => [c.criterion, c.matched, c.points]), [['experience', 3, 22.5], ['disclosure', 2, 10], ['approach', 2, 12.5], ['team', 3, 18.75]]);
  assert.equal(score.total, 63.75);
  assert.ok(score.criteria[0].evidence.some((e) => /TxDOT/.test(e)), 'the matched words are quoted back as evidence');
  assert.equal(score.method, SCORING_METHOD);
  assert.match(score.method, /rules-based stand-in for the AI model.*no external AI service/);
  assert.equal(score.advisory, SCORING_ADVISORY);
  assert.equal(score.reviewStatus, 'awaiting evaluator', 'a person confirms');
  assert.equal(evaluateSubmission(ctx, PEOPLE.analyst, sub(C)).score.total, 100);
  // Deterministic and idempotent: the same submission again writes nothing and returns the same score.
  const again = evaluateSubmission(ctx, PEOPLE.analyst, sub(D));
  assert.equal(again.repeated, true);
  assert.equal(again.score.id, 'sc-0001');
  assert.equal(store.read('scores').length, 2);
  assert.deepEqual(scoreCriterion(SCORING_CRITERIA[0], D.responses.experience), scoreCriterion(SCORING_CRITERIA[0], D.responses.experience));
  assert.deepEqual(rankSolicitation(ctx, SAMPLE_SOLICITATION).rows.map((r) => [r.name, r.rank]), [['Firm C (fictional)', 1], ['Firm D (fictional)', 2]]);
});

test('STORY-008 AC1 failure path: data input errors are refused with every reason; a scoring algorithm failure gives no score', () => {
  const { ctx, store } = makeSystem();
  assert.throws(() => evaluateSubmission(ctx, PEOPLE.analyst, { solicitationId: SAMPLE_SOLICITATION, name: '', responses: { experience: 'x', bogus: 'y' } }), (err) => {
    assert.ok(err instanceof ValidationError);
    const msgs = err.errors.map((e) => e.message).join(' | ');
    assert.match(msgs, /submission name is required/);
    assert.match(msgs, /a response for "Disclosure support" is required/);
    assert.match(msgs, /"bogus" is not a criterion/);
    return true;
  });
  assert.throws(() => evaluateSubmission(ctx, PEOPLE.analyst, sub({ ...D, responses: { ...D.responses, team: 'x'.repeat(4001) } })), /over 4000 characters/);
  evaluateSubmission(ctx, PEOPLE.analyst, sub(D));
  assert.throws(() => evaluateSubmission(ctx, PEOPLE.analyst, sub({ ...D, responses: { ...D.responses, team: 'changed' } })), /already scored \(sc-0001\) with different responses/);
  const broken = [...SCORING_CRITERIA.slice(0, 3), { ...SCORING_CRITERIA[3], score: () => { throw new Error('tokenizer crashed'); } }];
  assert.throws(() => evaluateSubmission(ctx, PEOPLE.analyst, sub(E), { criteria: broken }), (err) => err instanceof DebtBookError && err.code === 'scoring-failure' && /No score was given/.test(err.message));
  assert.equal(store.read('scores').length, 1);
  assert.deepEqual(newAudit(store).map((e) => e.outcome), ['rejected', 'rejected', 'ok', 'rejected', 'failed']);
});

test('STORY-008 AC2: Given a tie in scores, when it occurs, then the system highlights the tie for manual resolution.', () => {
  const { ctx, store } = makeSystem();
  evaluateSubmission(ctx, PEOPLE.analyst, sub(C));
  evaluateSubmission(ctx, PEOPLE.analyst, sub(D));
  const { ranking } = evaluateSubmission(ctx, PEOPLE.analyst, sub(E));
  assert.equal(ranking.unresolved.length, 1);
  const [tie] = ranking.unresolved;
  assert.equal(tie.total, 63.75);
  assert.deepEqual(tie.names, ['Firm D (fictional)', 'Firm E (fictional)']);
  assert.deepEqual(ranking.rows.map((r) => r.rank), [1, null, null], 'no rank is given to tied submissions');
  const alert = newAudit(store).find((e) => e.outcome === 'alert');
  assert.match(alert.summary, /Tie in .*: Firm D \(fictional\) and Firm E \(fictional\) each scored 63.75\. Highlighted for manual resolution/);
  // A person resolves it, with a rationale; only then are ranks given.
  assert.throws(() => resolveTie(ctx, PEOPLE.debtManager, SAMPLE_SOLICITATION, { order: tie.scoreIds, rationale: 'ok' }), /rationale of at least 10 characters/);
  assert.throws(() => resolveTie(ctx, PEOPLE.debtManager, SAMPLE_SOLICITATION, { order: ['sc-0001', 'sc-0002'], rationale: 'Firm C is first anyway' }), /exactly the submissions in one unresolved tie/);
  assert.throws(() => resolveTie(ctx, PEOPLE.analyst, SAMPLE_SOLICITATION, { order: tie.scoreIds, rationale: 'Analyst cannot decide this' }), AccessDeniedError);
  const out = resolveTie(ctx, PEOPLE.debtManager, SAMPLE_SOLICITATION, { order: ['sc-0003', 'sc-0002'], rationale: 'Firm E has a Texas office and deeper disclosure calendar practice.' });
  assert.deepEqual(out.ranking.rows.map((r) => [r.name, r.rank]), [['Firm C (fictional)', 1], ['Firm E (fictional)', 2], ['Firm D (fictional)', 3]]);
  assert.equal(out.ranking.unresolved.length, 0);
});

test('STORY-008 AC3 (Trust): Scoring activities are logged with user details and timestamps.', async () => {
  const { ctx, store, tick } = makeSystem();
  evaluateSubmission(ctx, PEOPLE.analyst, sub(D));
  tick();
  evaluateSubmission(ctx, PEOPLE.debtManager, sub(E));
  tick();
  resolveTie(ctx, PEOPLE.admin, SAMPLE_SOLICITATION, { order: ['sc-0001', 'sc-0002'], rationale: 'Firm D has direct TxDOT experience.' });
  const log = newAudit(store).filter((e) => e.recordType === 'Proposal score');
  assert.deepEqual(log.map((e) => [e.action, e.outcome, e.actorId, e.actorName, e.actorRole, e.at]), [
    ['score', 'ok', 'p103', 'Marcus Bell', 'finance analyst', '2026-12-10T15:00:00.000Z'],
    ['score', 'ok', 'p101', 'Elena Ruiz', 'debt manager', '2026-12-10T15:01:00.000Z'],
    ['score', 'alert', 'p101', 'Elena Ruiz', 'debt manager', '2026-12-10T15:01:00.000Z'],
    ['resolve', 'ok', 'p107', 'Wei Chen', 'administrator', '2026-12-10T15:02:00.000Z'],
  ]);
  assert.match(log[0].summary, /Marcus Bell \(finance analyst, p103\) evaluated "Firm D \(fictional\)"/);
  assert.deepEqual(store.read('scores')[0].evaluatedBy, { id: 'p103', name: 'Marcus Bell', role: 'finance analyst' });
  assert.equal(store.read('tieResolutions')[0].resolvedBy.id, 'p107');
  // Every scoring record is named by an audit entry (the compliance audit checks it).
  const report = await generateComplianceReport(ctx, PEOPLE.auditor, { periodStart: '2026-12-01', periodEnd: '2026-12-31' });
  assert.deepEqual(report.flags, []);
});

test('STORY-008 failure path: unauthorized scoring access is refused and logged', () => {
  const { ctx, store } = makeSystem();
  for (const who of [PEOPLE.vendor, PEOPLE.deactivated, PEOPLE.disclosure]) assert.throws(() => evaluateSubmission(ctx, who, sub(C)), AccessDeniedError);
  assert.equal(store.read('scores').length, 0);
  assert.deepEqual(newAudit(store).map((e) => e.outcome), ['refused', 'refused', 'refused']);
});
