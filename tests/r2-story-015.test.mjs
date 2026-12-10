// STORY-015 — Automated debt accounting schedules and GASB reporting support.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  generateAccountingSchedules, accountingSchedule, generateGasbReport, GASB_CHECKS, GASB_SCOPE, SCHEDULE_RECORD, GASB_RECORD,
  generateForecastAnalysis, projectDebt as projectDebtReal, AccessDeniedError, ValidationError, DebtBookError,
} from '../app/core/index.mjs';
import { makeSystem, newAudit, PEOPLE } from './r0-fixture.mjs';

const ASOF = '2026-12-10';
const sum = (rows, k) => Math.round(rows.reduce((t, r) => t + r[k], 0) * 100) / 100;

test('STORY-015 AC1: Given debt accounting data, when I initiate schedule automation, then the system should generate schedules automatically.', () => {
  const { ctx, store } = makeSystem();
  const run = generateAccountingSchedules(ctx, PEOPLE.analyst, { asOf: ASOF });
  assert.equal(run.status, 'complete');
  assert.equal(run.fiscalYear, 'FY2027');
  const by = Object.fromEntries(run.schedules.map((s) => [s.debtId, s]));
  assert.deepEqual(Object.fromEntries(run.schedules.map((s) => [s.debtId, s.status])), { do101: 'generated', do102: 'generated', do103: 'generated', do104: 'generated', do105: 'retired', do106: 'excluded' });
  // Each schedule runs from today's balance to zero at maturity, year by year, and every year rolls forward.
  for (const id of ['do101', 'do102', 'do103', 'do104']) {
    const s = by[id];
    assert.equal(s.years[0].beginning, store.get('debts', id).outstandingBalance);
    assert.equal(s.years.at(-1).ending, 0);
    assert.equal(sum(s.years, 'principal'), store.get('debts', id).outstandingBalance);
    s.years.forEach((y, i) => { if (i) assert.equal(y.beginning, s.years[i - 1].ending); });
    assert.equal(s.years.at(-1).fiscalYear, `FY${Number(store.get('debts', id).maturityDate.slice(0, 4)) + (store.get('debts', id).maturityDate.slice(5, 7) >= '09' ? 1 : 0)}`);
  }
  // do104 worked by hand: $25M scheduled Dec 15, 2026, then $150M amortized semiannually back from Feb 15, 2028 at 2.45%.
  assert.deepEqual(by.do104.years.map((y) => [y.fiscalYear, y.beginning, y.principal, y.interest, y.ending]), [['FY2027', 175000000, 125000000, 3675000, 50000000], ['FY2028', 50000000, 50000000, 612500, 0]]);
  // Fiscal-year totals agree with the STORY-011 forecast built on the same data.
  const fa = generateForecastAnalysis(ctx, PEOPLE.analyst, { asOf: ASOF, years: 3 });
  const fy27 = sum(run.schedules.filter((s) => s.status === 'generated').map((s) => s.years.find((y) => y.fiscalYear === 'FY2027')), 'total');
  assert.equal(fy27, fa.analyses.byYear[0].total);
  // Automation is idempotent: the same data and date give the same run, nothing new is written.
  const again = generateAccountingSchedules(ctx, PEOPLE.admin, { asOf: ASOF });
  assert.equal(again.id, run.id);
  assert.equal(again.reused, true);
  assert.equal(store.read('accountingRuns').length, 1);
  // The scheduled job can run it too.
  assert.equal(generateAccountingSchedules(ctx, 'sys-scheduler', { asOf: '2027-01-15' }).id, 'acs-0002');
});

test('STORY-015 AC1 failure paths: schedule automation fails, data inconsistency, bad input, no access', () => {
  const { ctx, store } = makeSystem();
  // The amortization step throws for one debt: it is reported, the others are still scheduled.
  const run = generateAccountingSchedules(ctx, PEOPLE.analyst, { asOf: ASOF, project: (d, ...rest) => { if (d.id === 'do102') throw new Error('rate table unavailable'); return projectDebtReal(d, ...rest); } });
  assert.equal(run.status, 'partial');
  assert.ok(run.problems.includes('Mobility Fund Bonds, Series 2020B: schedule automation failed: rate table unavailable'));
  assert.equal(newAudit(store).at(-1).outcome, 'alert');
  // Every debt failing: the run is failed.
  const all = generateAccountingSchedules(ctx, PEOPLE.analyst, { asOf: '2026-12-11', project: () => { throw new Error('engine down'); } });
  assert.equal(all.status, 'failed');
  assert.equal(newAudit(store).at(-1).outcome, 'failed');
  // Inconsistent data: more unpaid principal scheduled than is owed.
  const d = store.get('debts', 'do104');
  const bad = accountingSchedule({ ...d, outstandingBalance: 10000000 }, ASOF);
  assert.equal(bad.status, 'inconsistent');
  assert.match(bad.reason, /unpaid scheduled principal \$25,000,000.00 is more than the balance \$10,000,000.00/);
  assert.equal(accountingSchedule({ ...d, interestRate: null }, ASOF).status, 'incomplete');
  assert.throws(() => generateAccountingSchedules(ctx, PEOPLE.analyst, { asOf: '2026-13-01' }), ValidationError);
  assert.throws(() => generateAccountingSchedules(ctx, PEOPLE.vendor, { asOf: ASOF }), (e) => e instanceof AccessDeniedError && /may not generate accounting schedules/.test(e.message));
});

test('STORY-015 AC2: Given a GASB reporting requirement, when I generate the report, then it should comply with GASB standards.', () => {
  const { ctx } = makeSystem();
  const run = generateAccountingSchedules(ctx, PEOPLE.analyst, { asOf: ASOF });
  const r = generateGasbReport(ctx, PEOPLE.analyst);
  assert.equal(r.runId, run.id);
  assert.equal(r.compliant, true);
  assert.equal(r.status, 'meets the checked GASB elements');
  assert.deepEqual(r.checks.map((c) => [c.id, c.status]), GASB_CHECKS.map((c) => [c.id, 'pass']));
  // Changes in long-term debt (GASB 34), separated into direct borrowings and other debt (GASB 88).
  const other = r.rollforward.find((x) => x.class === 'other');
  assert.deepEqual([other.beginning, other.additions, other.reductions, other.ending], [2307550000, 0, 31300000, 2276250000]);
  assert.equal(other.dueWithinOneYear, 235330627.13);
  assert.deepEqual(r.rollforward.find((x) => x.class === 'direct').ending, 0);
  // Requirements to maturity (GASB 38): FY2027–FY2031 single years, then five-year increments; principal = ending balance.
  const m = r.maturity.other;
  assert.deepEqual(m.slice(0, 6).map((b) => b.label), ['FY2027', 'FY2028', 'FY2029', 'FY2030', 'FY2031', 'FY2032–FY2036']);
  assert.ok(m.slice(5).every((b) => b.to - b.from === 4));
  assert.equal(sum(m, 'principal'), other.ending);
  assert.equal(m[0].total, 220267125);
  assert.match(r.checks.find((c) => c.id === 'variable-rate').detail, /Commercial Paper Notes, Program 2023: 2.45% in effect at 2026-12-10/);
  assert.ok(r.excluded.some((x) => /Series 2027 \(planned\): planned, not yet issued/.test(x)));
  assert.match(GASB_SCOPE, /GASB Statement No. 34.*GASB No. 38.*GASB No. 88.*not an auditor's opinion/);
});

test('STORY-015 AC2 failure paths: non-compliance named, report generation errors, missing audit trail, no schedules', () => {
  const { ctx, store } = makeSystem();
  assert.throws(() => generateGasbReport(ctx, PEOPLE.analyst), /generate the accounting schedules first/);
  // Data inconsistency: do103's schedule cannot be generated, so its balance is not in the maturity table.
  const d = store.get('debts', 'do103');
  store.write([{ collection: 'debts', record: { ...d, schedule: [...d.schedule, { id: 'x', dueDate: '2027-10-01', principalDue: 2000000000, interestDue: 0, status: 'upcoming' }] } }]);
  generateAccountingSchedules(ctx, PEOPLE.analyst, { asOf: ASOF });
  const r = generateGasbReport(ctx, PEOPLE.analyst);
  assert.equal(r.compliant, false);
  assert.equal(r.status, 'does not meet the checked GASB elements');
  const failed = Object.fromEntries(r.checks.filter((c) => c.status === 'fail').map((c) => [c.id, c.detail]));
  assert.deepEqual(Object.keys(failed).sort(), ['complete', 'maturity']);
  assert.match(failed.maturity, /Bonds and other debt: principal to maturity \$1,233,950,000.00 does not equal the ending balance \$2,276,250,000.00/);
  assert.match(failed.complete, /State Highway Fund Revenue Bonds, Series 2021A/);
  assert.equal(newAudit(store).at(-1).outcome, 'alert');
  // A report built on a schedule run with no audit entry fails the audit-trail check.
  const { ctx: c2, store: s2 } = makeSystem();
  const run = generateAccountingSchedules(c2, PEOPLE.analyst, { asOf: ASOF });
  s2.write([{ collection: 'accountingRuns', record: { ...run, id: 'acs-0099' } }]);
  const r2 = generateGasbReport(c2, PEOPLE.analyst, { runId: 'acs-0099' });
  assert.equal(r2.checks.find((c) => c.id === 'audit-trail').status, 'fail');
  assert.match(r2.checks.find((c) => c.id === 'audit-trail').detail, /acs-0099 has no audit entry/);
  // A broken run cannot be turned into a report: the error is reported and nothing is saved.
  s2.write([{ collection: 'accountingRuns', record: { ...run, id: 'acs-0100', schedules: null } }]);
  assert.throws(() => generateGasbReport(c2, PEOPLE.analyst, { runId: 'acs-0100' }), (e) => e instanceof DebtBookError && e.code === 'report-generation-failed');
  assert.equal(s2.read('gasbReports').length, 1);
  assert.throws(() => generateGasbReport(c2, PEOPLE.disclosure), /may not generate GASB reports/);
});

test('STORY-015 Trust: The system logs all schedule generations and report outputs with compliance checks.', () => {
  const { ctx, store, tick } = makeSystem();
  const run = generateAccountingSchedules(ctx, PEOPLE.analyst, { asOf: ASOF });
  tick();
  const r = generateGasbReport(ctx, PEOPLE.auditor);
  const a = newAudit(store);
  const s = a.find((e) => e.recordType === SCHEDULE_RECORD);
  assert.deepEqual([s.recordId, s.actorName, s.outcome], [run.id, 'Marcus Bell', 'ok']);
  assert.match(s.summary, /4 generated; 2 excluded or retired/);
  const g = a.find((e) => e.recordType === GASB_RECORD);
  assert.deepEqual([g.recordId, g.actorName, g.actorRole, g.at], [r.id, 'Leah Okafor', 'auditor', r.generatedAt]);
  assert.match(g.summary, /meets the checked GASB elements \(7 of 7 checks passed\)/);
  assert.deepEqual(g.details.checks, GASB_CHECKS.map((c) => ({ id: c.id, status: 'pass' })));
  assert.equal(r.generatedBy.name, 'Leah Okafor');
});
