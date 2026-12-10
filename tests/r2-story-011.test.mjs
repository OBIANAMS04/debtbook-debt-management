// STORY-011 — Debt-service forecasts and portfolio-level analyses (builds on STORY-009's projection).
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateForecastAnalysis, projectDebt, generateComplianceReport, updateDebt, AccessDeniedError, ValidationError, DebtBookError } from '../app/core/index.mjs';
import { makeSystem, newAudit, PEOPLE } from './r0-fixture.mjs';

const ASOF = '2026-12-10';

test('STORY-011 AC1: Given debt data, when I generate forecasts, then the system provides detailed analyses.', () => {
  const { ctx, store } = makeSystem();
  const r = generateForecastAnalysis(ctx, PEOPLE.analyst, { asOf: ASOF, years: 10 });
  const a = r.analyses;
  assert.equal(r.id, 'fa-0001');
  assert.equal(a.byYear.length, 10);
  // The portfolio is the sum of the per-debt projections: FY2027 = 36,013,000 + 5,638,500 + 49,940,625 + 128,675,000.
  assert.equal(a.byYear[0].total, 220267125);
  for (const [i, y] of a.byYear.entries()) {
    const sum = ['do101', 'do102', 'do103', 'do104'].reduce((s, id) => s + projectDebt(store.get('debts', id), ASOF, { years: 10 }).byYear[i].total, 0);
    assert.equal(y.total, Math.round(sum * 100) / 100, `${y.fiscalYear} adds up`);
    assert.equal(Math.round((y.principal + y.interest) * 100) / 100, y.total);
  }
  assert.deepEqual(Object.keys(a.byYear[0].byType), ['bond', 'note']);
  assert.deepEqual(a.peak, { fiscalYear: 'FY2028', total: 236208790.73, requiredRevenue: 295260988.41, coverageFloor: 1.25 });
  assert.equal(a.averageAnnual, Math.round((a.horizonTotal / 10) * 100) / 100);
  assert.equal(a.principal.balance, 2276250000);
  assert.equal(a.principal.retired5Pct, 29.83);
  assert.equal(a.weightedAverageLife, 8.76);
  // Variable-rate sensitivity worked by hand: +100bp on do104's projected lines owed 150M, 100M, 50M for half a year each.
  assert.deepEqual(a.rateSensitivity.debts, [{ debtId: 'do104', debtName: 'Commercial Paper Notes, Program 2023', extra: 1500000 }]);
  assert.equal(a.byDebt.reduce((s, d) => s + d.share, 0).toFixed(0), '100');
  assert.match(r.method, /no external AI service/);
});

test('STORY-011 AC1: weighted average life worked by hand on one debt', () => {
  const { ctx, store } = makeSystem();
  store.write([{ collection: 'debts', record: { id: 'do101', name: 'Test Notes', debtType: 'note', status: 'active', originalAmount: 10000000, outstandingBalance: 10000000, interestRate: 5, rateType: 'fixed', issueDate: '2026-12-01', maturityDate: '2028-12-01', schedule: [], version: 1 } }]);
  const r = generateForecastAnalysis(ctx, PEOPLE.analyst, { asOf: ASOF, years: 3 });
  const one = r.analyses.byDebt.find((d) => d.debtName === 'Test Notes');
  assert.equal(one.horizonTotal, 10625000, '10M principal + 625,000 interest');
  // Payments on Jun 1 2027, Dec 1 2027, Jun 1 2028, Dec 1 2028: 173, 356, 539, 722 days out; equal principal.
  const solo = makeSystem({ empty: true });
  solo.store.write([{ collection: 'debts', record: store.get('debts', 'do101') }]);
  assert.equal(generateForecastAnalysis(solo.ctx, PEOPLE.analyst, { asOf: ASOF, years: 3 }).analyses.weightedAverageLife, Math.round(((173 + 356 + 539 + 722) / 4 / 365.25) * 100) / 100);
});

test('STORY-011 AC1 failure path: a forecast generation failure is flagged; if every debt fails nothing is passed off as a forecast; bad options are rejected', () => {
  const { ctx, store } = makeSystem();
  const flaky = (d, day, o) => { if (d.id === 'do103') throw new Error('amortization overflow'); return projectDebt(d, day, o); };
  const r = generateForecastAnalysis(ctx, PEOPLE.analyst, { asOf: ASOF, project: flaky });
  assert.equal(r.status, 'partial');
  assert.ok(r.flags.some((f) => f.debtId === 'do103' && f.kind === 'generation failed' && /amortization overflow/.test(f.message)));
  const all = generateForecastAnalysis(ctx, PEOPLE.analyst, { asOf: ASOF, project: () => { throw new Error('engine down'); } });
  assert.equal(all.status, 'failed');
  assert.equal(all.analyses, null);
  assert.equal(newAudit(store).at(-1).outcome, 'failed');
  assert.throws(() => generateForecastAnalysis(ctx, PEOPLE.analyst, { asOf: ASOF, rateShockBps: 9000 }), ValidationError);
});

test('STORY-011 AC1 failure path: a data retrieval error generates nothing and is logged', () => {
  const { ctx, store } = makeSystem();
  const broken = { ...ctx, store: { ...store, read: (c) => { if (c === 'debts') throw new Error('debt table unreachable'); return store.read(c); } } };
  assert.throws(() => generateForecastAnalysis(broken, PEOPLE.analyst, { asOf: ASOF }), (err) => err instanceof DebtBookError && err.code === 'data-retrieval' && /could not be retrieved \(debt table unreachable\)\. Nothing was saved/.test(err.message));
  assert.equal(store.read('forecastAnalyses').length, 0);
  assert.equal(newAudit(store).at(-1).outcome, 'failed');
});

test('STORY-011 AC2: Given missing data, when forecasts are generated, then the system flags the issue.', () => {
  const { ctx } = makeSystem();
  const r = generateForecastAnalysis(ctx, PEOPLE.analyst, { asOf: ASOF });
  assert.equal(r.status, 'partial');
  assert.deepEqual(r.flags.map((f) => [f.debtId, f.kind]), [['do106', 'missing data']]);
  assert.match(r.flags[0].message, /missing interest rate/);
  assert.match(r.note, /^Partial: the totals exclude 1 debt\(s\) flagged below \(Mobility Fund Bonds, Series 2027 \(planned\)\)/);
  updateDebt(ctx, PEOPLE.debtManager, 'do103', { interestRate: null });
  const r2 = generateForecastAnalysis(ctx, PEOPLE.analyst, { asOf: ASOF });
  assert.deepEqual(r2.flags.map((f) => f.debtId), ['do103', 'do106']);
  assert.ok(!r2.analyses.byDebt.some((d) => d.debtId === 'do103'), 'a flagged debt is not in the totals');
});

test('STORY-011 AC3 (Trust): Forecast generation is logged with user details and timestamps.', async () => {
  const { ctx, store } = makeSystem();
  const r = generateForecastAnalysis(ctx, PEOPLE.admin, { asOf: ASOF, years: 5 });
  assert.deepEqual(r.generatedBy, { id: 'p107', name: 'Wei Chen', role: 'administrator' });
  assert.equal(r.generatedAt, '2026-12-10T15:00:00.000Z');
  const e = newAudit(store).find((x) => x.recordType === 'Forecast analysis');
  assert.deepEqual([e.actorId, e.actorName, e.actorRole, e.at, e.recordId], ['p107', 'Wei Chen', 'administrator', '2026-12-10T15:00:00.000Z', 'fa-0001']);
  assert.match(e.summary, /Wei Chen \(administrator, p107\) generated "Debt-service forecast and analysis, FY2027–FY2031, as of 2026-12-10"/);
  assert.deepEqual(e.details.generatedBy, r.generatedBy);
  assert.deepEqual((await generateComplianceReport(ctx, PEOPLE.auditor, { periodStart: '2026-12-01', periodEnd: '2026-12-31' })).flags, []);
});

test('STORY-011 failure path: unauthorized forecast access is refused and logged', () => {
  const { ctx, store } = makeSystem();
  for (const who of [PEOPLE.vendor, PEOPLE.deactivated, PEOPLE.reviewer]) assert.throws(() => generateForecastAnalysis(ctx, who, { asOf: ASOF }), AccessDeniedError);
  assert.equal(store.read('forecastAnalyses').length, 0);
  assert.deepEqual(newAudit(store).map((e) => e.outcome), ['refused', 'refused', 'refused']);
});
