// STORY-005 — Advanced analytics in reports: detailed insights, data gaps highlighted, usage logged.
import test from 'node:test';
import assert from 'node:assert/strict';
import { applyAdvancedAnalytics, ANALYTICS_SECTIONS, fiscalYear, inspectDebt, updateDebt, AccessDeniedError, ValidationError } from '../app/core/index.mjs';
import { makeSystem, newAudit, PEOPLE } from './r0-fixture.mjs';

const ASOF = '2026-12-10';

test('STORY-005 AC1: Given debt data, when I apply advanced analytics, then the system provides detailed insights.', () => {
  const { ctx, store } = makeSystem();
  const r = applyAdvancedAnalytics(ctx, PEOPLE.analyst, { asOf: ASOF });
  assert.equal(r.id, 'aa-0001');
  assert.equal(r.debtsAnalysed, 4, 'the four active debts with a balance');
  assert.deepEqual(r.sections.map((s) => s.status), Array(ANALYTICS_SECTIONS.length).fill('ok'));
  assert.equal(r.insights.length, ANALYTICS_SECTIONS.length, 'one insight per section');
  const s = Object.fromEntries(r.sections.map((x) => [x.id, x]));
  // Hand-checked against the sample debts: 702.15M + 356.8M + 1,042.3M + 175M = 2,276.25M outstanding.
  assert.equal(s.cost.data.weightedRate, 3.53, '(4×702.15 + 3.25×356.8 + 3.5×1042.3 + 2.45×175) / 2276.25');
  assert.equal(s.concentration.data.hhi, 3353);
  assert.equal(s.concentration.data.band, 'high');
  assert.match(s.concentration.insight, /largest debt, State Highway Fund Revenue Bonds, Series 2021A, is 45.79%/);
  assert.equal(s.composition.data.variableShare, 7.69);
  assert.equal(s.progress.data.overall, 18.71);
  assert.equal(s.coverage.data.weightedCoverage, 2.48);
  assert.deepEqual(s.coverage.data.thin.map((t) => t.key), ['do102', 'do104']);
  assert.equal(s.trend.data.byYear[0].key, 'FY2027');
  assert.equal(s.trend.data.byYear[0].value, 117204625, 'the four unpaid scheduled lines due in FY2027');
  assert.equal(s.ladder.data.ladder.reduce((t, b) => t + b.value, 0), 2276250000, 'the ladder adds up to the balance');
  assert.equal(store.read('analyticsRuns').length, 1);
  // TxDOT fiscal year: Sep 1 – Aug 31.
  assert.deepEqual([fiscalYear('2026-08-31'), fiscalYear('2026-09-01')], [2026, 2027]);
  // Scope narrows like the STORY-003 report.
  assert.equal(applyAdvancedAnalytics(ctx, PEOPLE.analyst, { asOf: ASOF, debtType: 'note' }).debtsAnalysed, 1);
});

test('STORY-005 AC1 failure path: a section that fails is reported as failed and the others still run; an empty scope says "No data available"', () => {
  const { ctx, store } = makeSystem();
  const broken = [...ANALYTICS_SECTIONS.slice(0, 2), { id: 'broken', label: 'Broken section', run: () => { throw new Error('division by zero in the yield curve'); } }];
  const r = applyAdvancedAnalytics(ctx, PEOPLE.analyst, { asOf: ASOF, sections: broken });
  assert.equal(r.status, 'partial');
  assert.deepEqual(r.sections.map((x) => x.status), ['ok', 'ok', 'failed']);
  assert.match(r.sections[2].insight, /could not be computed: division by zero in the yield curve/);
  assert.equal(newAudit(store).at(-1).outcome, 'failed');
  const none = applyAdvancedAnalytics(ctx, PEOPLE.analyst, { asOf: ASOF, debtType: 'other' });
  assert.equal(none.status, 'no-data');
  assert.match(none.message, /^No data available/);
  assert.throws(() => applyAdvancedAnalytics(ctx, PEOPLE.analyst, { asOf: '2026-13-40' }), ValidationError);
});

test('STORY-005 AC2: Given incomplete data, when I apply analytics, then the system highlights data gaps.', () => {
  const { ctx } = makeSystem();
  const r = applyAdvancedAnalytics(ctx, PEOPLE.analyst, { asOf: ASOF });
  assert.equal(r.status, 'gaps');
  assert.deepEqual(r.gaps.map((g) => `${g.debtId}:${g.field}`), ['do106:interestRate', 'do106:coverageRatio', 'do106:schedule']);
  assert.match(r.gaps[0].message, /interest rate is missing/);
  assert.equal(r.completeness, 87.5, '3 of 24 required inputs missing across 6 debts');
  // Taking the coverage ratio off an active debt: the gap is highlighted and the coverage section says what it covers.
  updateDebt(ctx, PEOPLE.debtManager, 'do101', { coverageRatio: null });
  const r2 = applyAdvancedAnalytics(ctx, PEOPLE.analyst, { asOf: ASOF });
  assert.ok(r2.gaps.some((g) => g.debtId === 'do101' && g.field === 'coverageRatio'));
  assert.equal(r2.sections.find((x) => x.id === 'coverage').covered, 3);
});

test('STORY-005 AC2 failure path: inconsistent data is highlighted and left out of the figures it would distort', () => {
  const { ctx, store } = makeSystem();
  const d = store.get('debts', 'do104');
  // Outstanding more than the original amount: written straight to the store, as a bad import would.
  store.write([{ collection: 'debts', record: { ...d, outstandingBalance: 350000000 } }]);
  const r = applyAdvancedAnalytics(ctx, PEOPLE.analyst, { asOf: ASOF });
  assert.ok(r.inconsistencies.some((i) => i.debtId === 'do104' && /is more than the original/.test(i.message)));
  assert.deepEqual(r.excluded.map((x) => x.debtId), ['do104']);
  assert.equal(r.debtsAnalysed, 3);
  assert.equal(inspectDebt({ ...d, status: 'paid off' }, ASOF).issues[0].field, 'status');
});

test('STORY-005 AC3 (Trust): Advanced analytics usage is logged with user actions.', () => {
  const { ctx, store } = makeSystem();
  applyAdvancedAnalytics(ctx, PEOPLE.auditor, { asOf: ASOF, debtType: 'bond' });
  const [e] = newAudit(store);
  assert.equal(e.recordType, 'Advanced analytics');
  assert.equal(e.actorId, 'p106');
  assert.equal(e.at, '2026-12-10T15:00:00.000Z');
  assert.equal(e.details.userAction, 'apply advanced analytics');
  assert.deepEqual(e.details.options, { scope: 'bond debts', asOf: ASOF, sections: ANALYTICS_SECTIONS.map((s) => s.id) });
  assert.match(e.summary, /Leah Okafor \(auditor\) applied advanced analytics to bond debts as of 2026-12-10: 8 of 8 sections computed over 3 debt\(s\); 3 data gap\(s\)/);
});

test('STORY-005 failure path: unauthorized analytics access is refused and logged', () => {
  const { ctx, store } = makeSystem();
  assert.throws(() => applyAdvancedAnalytics(ctx, PEOPLE.vendor, { asOf: ASOF }), AccessDeniedError);
  assert.throws(() => applyAdvancedAnalytics(ctx, PEOPLE.disclosure, { asOf: ASOF }), AccessDeniedError);
  assert.equal(store.read('analyticsRuns').length, 0);
  assert.deepEqual(newAudit(store).map((e) => e.outcome), ['refused', 'refused']);
});
