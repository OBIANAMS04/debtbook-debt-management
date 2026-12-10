// STORY-009 — Debt forecasting (deterministic stand-in for the AI forecasting model), human in the loop.
import test from 'node:test';
import assert from 'node:assert/strict';
import { runForecast, projectDebt, reviewForecast, updateDebt, FORECAST_METHOD, FORECAST_ADVISORY, AccessDeniedError, ValidationError } from '../app/core/index.mjs';
import { makeSystem, newAudit, PEOPLE } from './r0-fixture.mjs';

const ASOF = '2026-12-10';
const synthetic = (over = {}) => ({ id: 'dx1', name: 'Test Notes', debtType: 'note', status: 'active', originalAmount: 10000000, outstandingBalance: 10000000, interestRate: 5, rateType: 'fixed', issueDate: '2026-12-01', maturityDate: '2028-12-01', schedule: [], ...over });

test('STORY-009 AC1: Given historical debt data, when I run forecasting, then the system provides accurate projections.', () => {
  // Accuracy on a debt worked by hand: $10M at 5%, level principal semiannually to Dec 1, 2028.
  const t = projectDebt(synthetic(), ASOF, { years: 3 });
  assert.deepEqual(t.lines.map((l) => [l.dueDate, l.principal, l.interest]), [
    ['2027-06-01', 2500000, 250000], ['2027-12-01', 2500000, 187500], ['2028-06-01', 2500000, 125000], ['2028-12-01', 2500000, 62500],
  ]);
  assert.deepEqual(t.byYear.map((y) => [y.fiscalYear, y.total]), [['FY2027', 2750000], ['FY2028', 5312500], ['FY2029', 2562500]]);
  assert.deepEqual(t.balanceByYear.map((y) => y.endingBalance), [7500000, 2500000, 0]);

  const { ctx, store } = makeSystem();
  const run = runForecast(ctx, PEOPLE.analyst, { asOf: ASOF, years: 5 });
  const by = Object.fromEntries(run.results.map((r) => [r.debtId, r]));
  for (const id of ['do101', 'do102', 'do103', 'do104']) {
    const f = by[id];
    assert.equal(f.status, 'projected');
    assert.equal(f.reconciles, true, 'scheduled + projected principal = outstanding balance, to the cent');
    assert.equal(Math.round(f.lines.reduce((s, l) => s + l.principal, 0) * 100) / 100, store.get('debts', id).outstandingBalance);
    assert.equal(f.reviewStatus, 'held for review');
    assert.equal(f.method, FORECAST_METHOD);
    assert.equal(f.advisory, FORECAST_ADVISORY);
  }
  // The scheduled Apr 1, 2027 line of do101 is kept exactly; FY2028 is two projected payments worked by hand:
  // 2 × $19,992,647.05 principal + $13,595,000.00 + $13,195,147.06 interest.
  assert.equal(by.do101.byYear[0].total, 36013000);
  assert.equal(by.do101.byYear[1].total, 66775441.16);
  assert.match(by.do104.assumptions.join(' '), /variable rate held at today's 2.45%/);
  assert.equal(by.do105.status, 'not-applicable');
  assert.match(FORECAST_METHOD, /stand-in for the AI forecasting model; no external AI service/);
  // Deterministic.
  assert.deepEqual(projectDebt(store.get('debts', 'do103'), ASOF), projectDebt(store.get('debts', 'do103'), ASOF));
});

test('STORY-009 AC1 failure path: inconsistent data and a forecasting algorithm failure give no projection, and bad options are rejected', () => {
  assert.equal(projectDebt(synthetic({ outstandingBalance: 12000000 }), ASOF).status, 'inconsistent');
  const late = projectDebt(synthetic({ maturityDate: '2026-11-30', issueDate: '2020-01-01' }), ASOF);
  assert.equal(late.status, 'inconsistent');
  assert.match(late.message, /final maturity 2026-11-30 has passed/);
  const over = projectDebt(synthetic({ outstandingBalance: 1000000, schedule: [{ id: 'x', dueDate: '2027-06-01', principalDue: 2000000, interestDue: 0, status: 'upcoming' }] }), ASOF);
  assert.match(over.message, /unpaid scheduled principal \$2,000,000.00 is more than the balance/);
  const { ctx, store } = makeSystem();
  const run = runForecast(ctx, PEOPLE.analyst, { asOf: ASOF, debtIds: ['do101'], project: () => { throw new Error('model weights not loaded'); } });
  assert.equal(run.results[0].status, 'failed');
  assert.match(run.results[0].message, /forecasting model failed .* model weights not loaded\. No forecast was produced/);
  assert.equal(newAudit(store).at(-1).outcome, 'failed');
  assert.throws(() => runForecast(ctx, PEOPLE.analyst, { asOf: ASOF, years: 0 }), ValidationError);
});

test('STORY-009 AC2: Given incomplete data, when forecasting is attempted, then the system alerts to data gaps.', () => {
  const { ctx, store } = makeSystem();
  const run = runForecast(ctx, PEOPLE.analyst, { asOf: ASOF });
  const planned = run.results.find((r) => r.debtId === 'do106');
  assert.equal(planned.status, 'incomplete');
  assert.deepEqual(planned.missing, ['interest rate']);
  assert.equal(planned.byYear, undefined, 'no number is invented');
  assert.match(planned.message, /^Forecast not produced for Mobility Fund Bonds, Series 2027 \(planned\): missing interest rate/);
  updateDebt(ctx, PEOPLE.debtManager, 'do102', { interestRate: null });
  const again = runForecast(ctx, PEOPLE.analyst, { asOf: ASOF, debtIds: ['do102'] });
  assert.deepEqual(again.results[0].missing, ['interest rate']);
  assert.ok(newAudit(store).some((e) => e.recordType === 'Forecast' && e.outcome === 'alert' && /missing interest rate/.test(e.summary)));
  // Once the gap is filled the planned debt is projected on its planned amount.
  updateDebt(ctx, PEOPLE.debtManager, 'do106', { interestRate: 4.1 });
  const filled = runForecast(ctx, PEOPLE.analyst, { asOf: ASOF, debtIds: ['do106'], years: 3 }).results[0];
  assert.equal(filled.status, 'projected');
  assert.equal(filled.balance, 500000000);
});

test('STORY-009 AC3 (Trust): Forecasting results are logged with user actions and timestamps.', () => {
  const { ctx, store, tick } = makeSystem();
  const run = runForecast(ctx, PEOPLE.reviewer, { asOf: ASOF });
  const log = newAudit(store).filter((e) => e.recordType === 'Forecast');
  assert.equal(log.length, run.results.length, 'one entry per result, including the alert');
  for (const e of log) {
    assert.equal(e.actorId, 'p105');
    assert.equal(e.at, '2026-12-10T15:00:00.000Z');
    assert.equal(e.details.userAction, 'run forecasting');
    assert.equal(e.details.runId, run.runId);
  }
  assert.match(log[0].summary, /Tomas Vega \(p105\) ran forecasting: State Highway Fund Revenue Bonds, Series 2019/);
  // A different person reviews (four eyes); the review is logged too.
  tick();
  assert.throws(() => reviewForecast(ctx, PEOPLE.reviewer, 'fc-0001', { decision: 'accepted' }), /cannot review it/);
  const reviewed = reviewForecast(ctx, PEOPLE.analyst, 'fc-0001', { decision: 'accepted', note: 'Matches the debt-service calendar.' });
  assert.equal(reviewed.reviewStatus, 'accepted');
  const last = newAudit(store).at(-1);
  assert.deepEqual([last.action, last.actorId, last.at], ['review', 'p103', '2026-12-10T15:01:00.000Z']);
});

test('STORY-009 failure path: unauthorized forecasting access is refused and logged', () => {
  const { ctx, store } = makeSystem();
  for (const who of [PEOPLE.vendor, PEOPLE.deactivated, PEOPLE.disclosure]) assert.throws(() => runForecast(ctx, who, { asOf: ASOF }), AccessDeniedError);
  assert.equal(store.read('forecasts').length, 0);
  assert.deepEqual(newAudit(store).map((e) => e.outcome), ['refused', 'refused', 'refused']);
});
