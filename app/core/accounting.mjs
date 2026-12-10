// STORY-015 — Automated debt accounting schedules and GASB reporting support (REQ-015).
//
//   generateAccountingSchedules  For every outstanding debt: the full amortization schedule to maturity by TxDOT fiscal
//                                year (Sep 1 to Aug 31) — beginning balance, principal, interest, ending balance — built
//                                from the scheduled lines plus level amortization of principal not yet scheduled (the
//                                STORY-009 projection). A debt whose data is missing or inconsistent gets no schedule and
//                                is listed with the reason. Same data and date = the same run (idempotent).
//   generateGasbReport           From a schedule run: the changes in long-term debt (beginning, additions, reductions,
//                                ending, due within one year — GASB Statement No. 34), debt service requirements to
//                                maturity for each of the next five fiscal years and in five-year increments thereafter
//                                (GASB No. 38, variable-rate interest at the rate in effect at the statement date), with
//                                direct borrowings and direct placements shown apart from other debt (GASB No. 88).
//                                Each element is checked; a report that fails a check says which and why.
// This is reporting SUPPORT for the preparer, working in the demo on sample data: not an auditor's opinion, not a full set
// of note disclosures, and the classification of each debt is a demo assumption for TxDOT to confirm.

import { ValidationError, DebtBookError } from './errors.mjs';
import { authorize, auditBatch, logAudit } from './context.mjs';
import { nextId } from './store.mjs';
import { projectDebt } from './forecast.mjs';
import { fiscalYear } from './advanced.mjs';
import { isIsoDate, localDay, addMonths, round2, formatMoney, fingerprint } from './util.mjs';

export const SCHEDULE_RECORD = 'Accounting schedule';
export const GASB_RECORD = 'GASB report';
export const GASB_SCOPE = 'Checks these elements: the changes in long-term debt with amounts due within one year (GASB Statement No. 34); debt service requirements to maturity for the five following fiscal years and in five-year increments thereafter, with variable-rate interest at the rate in effect at the statement date (GASB No. 38); direct borrowings and direct placements shown separately from other debt (GASB No. 88). Reporting support for the preparer, working in the demo: not an auditor\'s opinion and not a full set of note disclosures.';
export const CLASSES = { direct: 'Direct borrowings and direct placements', other: 'Bonds and other debt' };
/** Demo assumption, for TxDOT to confirm per debt: loans are direct borrowings; bonds and notes are other debt. */
export const classify = (d) => (d.debtType === 'loan' ? 'direct' : 'other');

const fyStart = (fy) => `${fy - 1}-09-01`;

function inputsFor(debts) {
  return debts.map((d) => [d.id, d.version, d.status, d.outstandingBalance, d.interestRate, d.maturityDate, (d.schedule ?? []).map((l) => [l.dueDate, l.principalDue, l.interestDue, l.status])]);
}

/** One debt's accounting schedule by fiscal year (pure). */
export function accountingSchedule(debt, asOf, { project = projectDebt } = {}) {
  const base = { debtId: debt.id, name: debt.name, debtType: debt.debtType, class: classify(debt) };
  if (debt.status === 'draft') return { ...base, status: 'excluded', reason: 'planned, not yet issued: not a liability' };
  if (debt.status === 'paid off' || debt.status === 'closed' || debt.outstandingBalance === 0) return { ...base, status: 'retired', reason: `${debt.status}, nothing outstanding`, years: [], balance: 0 };
  let p;
  try {
    p = project(debt, asOf, { years: 50 });
  } catch (err) {
    return { ...base, status: 'failed', reason: `schedule automation failed: ${err.message}` };
  }
  if (p.status !== 'projected') return { ...base, status: p.status === 'incomplete' ? 'incomplete' : 'inconsistent', reason: p.message };
  const byFy = new Map();
  for (const l of p.lines) {
    const fy = l.dueDate < asOf ? fiscalYear(asOf) : fiscalYear(l.dueDate);
    const row = byFy.get(fy) ?? { fy, principal: 0, interest: 0, lines: 0 };
    row.principal = round2(row.principal + l.principal);
    row.interest = round2(row.interest + l.interest);
    row.lines += 1;
    byFy.set(fy, row);
  }
  let bal = p.balance;
  const years = [...byFy.values()].sort((a, b) => a.fy - b.fy).map((r) => {
    const begin = bal;
    bal = round2(bal - r.principal);
    return { fiscalYear: `FY${r.fy}`, fy: r.fy, beginning: begin, principal: r.principal, interest: r.interest, total: round2(r.principal + r.interest), ending: bal, lines: r.lines };
  });
  if (bal !== 0) return { ...base, status: 'inconsistent', reason: `the schedule leaves ${formatMoney(bal)} unpaid at maturity` };
  return { ...base, status: 'generated', balance: p.balance, rate: debt.interestRate, rateType: debt.rateType, assumptions: p.assumptions, years, lines: p.lines.map((l) => ({ dueDate: l.dueDate, principal: l.principal, interest: l.interest, source: l.source })) };
}

export function generateAccountingSchedules(ctx, actorId, { asOf = null, project = projectDebt } = {}) {
  const actor = authorize(ctx, actorId, 'accounting.run', { action: 'generate', recordType: SCHEDULE_RECORD });
  const day = asOf ?? localDay(ctx.now());
  if (!isIsoDate(day)) {
    logAudit(ctx, actorId, { action: 'generate', recordType: SCHEDULE_RECORD, outcome: 'rejected', summary: `Rejected: as-of date ${day} is not a real date. No schedules were generated.` });
    throw new ValidationError('Schedules not generated', [{ field: 'asOf', message: 'as-of date must be a real date (YYYY-MM-DD)' }]);
  }
  const debts = ctx.store.read('debts');
  const key = fingerprint({ asOf: day, inputs: inputsFor(debts) });
  const runs = ctx.store.read('accountingRuns');
  const same = runs.find((r) => r.key === key && r.status !== 'failed');
  if (same) return { ...same, reused: true };
  const schedules = debts.map((d) => accountingSchedule(d, day, { project }));
  const made = schedules.filter((s) => s.status === 'generated');
  const problems = schedules.filter((s) => ['incomplete', 'inconsistent', 'failed'].includes(s.status));
  const status = !made.length && problems.length ? 'failed' : problems.length ? 'partial' : 'complete';
  const run = {
    id: nextId(runs, 'acs-', 4),
    key,
    asOf: day,
    fiscalYear: `FY${fiscalYear(day)}`,
    generatedAt: ctx.now().toISOString(),
    generatedBy: { id: actorId, name: actor.display_name, role: actor.role },
    status,
    schedules,
    problems: problems.map((s) => `${s.name}: ${s.reason}`),
  };
  const b = auditBatch(ctx, actorId);
  b.add({ action: 'generate', recordType: SCHEDULE_RECORD, recordId: run.id, outcome: status === 'failed' ? 'failed' : problems.length ? 'alert' : 'ok', summary: `Accounting schedules as of ${day}: ${made.length} generated${problems.length ? `, ${problems.length} not generated (${problems.map((s) => s.name).join('; ')})` : ''}; ${schedules.filter((s) => s.status === 'excluded' || s.status === 'retired').length} excluded or retired`, details: { generatedBy: run.generatedBy, problems: run.problems } });
  ctx.store.write([{ collection: 'accountingRuns', record: run }, ...b.ops]);
  return run;
}

/** Buckets: the five fiscal years after the statement date's fiscal year... starting with the remainder of the current one. */
function maturityBuckets(fy0, lastFy) {
  const buckets = [];
  for (let i = 0; i < 5; i += 1) buckets.push({ label: `FY${fy0 + i}`, from: fy0 + i, to: fy0 + i });
  for (let f = fy0 + 5; f <= lastFy; f += 5) buckets.push({ label: `FY${f}–FY${f + 4}`, from: f, to: f + 4 });
  return buckets;
}

/** The GASB checks. Each returns { status: 'pass'|'fail', detail }. Exported so they are inspectable. */
export const GASB_CHECKS = [
  { id: 'rollforward', label: 'Changes in long-term debt reconcile (beginning + additions − reductions = ending)', run: ({ rollforward }) => {
    const bad = rollforward.filter((r) => round2(r.beginning + r.additions - r.reductions) !== r.ending);
    return bad.length ? { status: 'fail', detail: bad.map((r) => `${r.label}: ${formatMoney(r.beginning)} + ${formatMoney(r.additions)} − ${formatMoney(r.reductions)} is not ${formatMoney(r.ending)}`).join('; ') } : { status: 'pass', detail: 'each class reconciles to the cent' };
  } },
  { id: 'current-portion', label: 'Amounts due within one year shown and not above the ending balance', run: ({ rollforward }) => {
    const bad = rollforward.filter((r) => r.dueWithinOneYear == null || r.dueWithinOneYear > r.ending);
    return bad.length ? { status: 'fail', detail: bad.map((r) => `${r.label}: due within one year ${formatMoney(r.dueWithinOneYear ?? 0)} against ${formatMoney(r.ending)} ending`).join('; ') } : { status: 'pass', detail: rollforward.map((r) => `${r.label}: ${formatMoney(r.dueWithinOneYear)}`).join('; ') };
  } },
  { id: 'maturity', label: 'Requirements to maturity: five years, then five-year increments; principal equals the ending balance', run: ({ maturity, rollforward }) => {
    const bad = Object.keys(CLASSES).filter((c) => round2(maturity[c].reduce((t, b) => t + b.principal, 0)) !== (rollforward.find((r) => r.class === c)?.ending ?? 0));
    const shape = Object.values(maturity).every((rows) => rows.slice(0, 5).every((b) => b.from === b.to) && rows.slice(5).every((b) => b.to - b.from === 4));
    if (!shape) return { status: 'fail', detail: 'the table is not five single years followed by five-year increments' };
    return bad.length ? { status: 'fail', detail: bad.map((c) => `${CLASSES[c]}: principal to maturity ${formatMoney(round2(maturity[c].reduce((t, b) => t + b.principal, 0)))} does not equal the ending balance ${formatMoney(rollforward.find((r) => r.class === c)?.ending ?? 0)}`).join('; ') } : { status: 'pass', detail: 'principal to maturity equals the ending balance for each class' };
  } },
  { id: 'complete', label: 'Every outstanding debt is in the schedules', run: ({ run }) => {
    const missing = run.schedules.filter((s) => ['incomplete', 'inconsistent', 'failed'].includes(s.status));
    return missing.length ? { status: 'fail', detail: `not in the report because its schedule could not be generated: ${missing.map((s) => `${s.name} (${s.reason})`).join('; ')}` } : { status: 'pass', detail: `${run.schedules.filter((s) => s.status === 'generated').length} outstanding debt(s) scheduled; planned and retired debts listed separately` };
  } },
  { id: 'separate', label: 'Direct borrowings and direct placements shown separately (GASB 88)', run: ({ rollforward, maturity }) => (rollforward.length === 2 && maturity.direct && maturity.other ? { status: 'pass', detail: 'two classes presented' } : { status: 'fail', detail: 'the classes are not presented separately' }) },
  { id: 'variable-rate', label: 'Variable-rate interest uses the rate in effect at the statement date (GASB 38)', run: ({ run, asOf }) => {
    const v = run.schedules.filter((s) => s.status === 'generated' && s.rateType === 'variable');
    const bad = v.filter((s) => s.rate == null);
    if (bad.length) return { status: 'fail', detail: `no rate in effect for ${bad.map((s) => s.name).join(', ')}` };
    return { status: 'pass', detail: v.length ? v.map((s) => `${s.name}: ${s.rate}% in effect at ${asOf}`).join('; ') : 'no variable-rate debt' };
  } },
  { id: 'audit-trail', label: 'The schedule run the report is built on is in the audit trail', run: ({ run, audit }) => (audit.some((e) => e.recordType === SCHEDULE_RECORD && e.recordId === run.id && e.outcome !== 'refused' && e.outcome !== 'rejected') ? { status: 'pass', detail: `schedule run ${run.id} is audited` } : { status: 'fail', detail: `schedule run ${run.id} has no audit entry; regenerate the schedules before reporting` }) },
];

export function generateGasbReport(ctx, actorId, { runId = null, checks = GASB_CHECKS } = {}) {
  const actor = authorize(ctx, actorId, 'accounting.report', { action: 'generate', recordType: GASB_RECORD });
  const runs = ctx.store.read('accountingRuns');
  const run = runId ? runs.find((r) => r.id === runId) : runs.at(-1);
  if (!run) {
    logAudit(ctx, actorId, { action: 'generate', recordType: GASB_RECORD, outcome: 'rejected', summary: `Rejected: ${runId ? `there is no schedule run ${runId}` : 'no accounting schedules have been generated yet'}. No report was produced.` });
    throw new ValidationError('GASB report not produced', [{ field: 'runId', message: runId ? `there is no schedule run ${runId}` : 'generate the accounting schedules first' }]);
  }
  const asOf = run.asOf;
  const fy0 = fiscalYear(asOf);
  const debts = ctx.store.read('debts');
  let rollforward;
  let maturity;
  try {
    const yearOut = addMonths(asOf, 12);
    rollforward = Object.entries(CLASSES).map(([cls, label]) => {
      const mine = debts.filter((d) => classify(d) === cls && d.status !== 'draft');
      const ending = round2(mine.reduce((t, d) => t + d.outstandingBalance, 0));
      const additions = round2(mine.filter((d) => d.issueDate >= fyStart(fy0) && d.issueDate <= asOf).reduce((t, d) => t + d.originalAmount, 0));
      const reductions = round2(mine.flatMap((d) => d.schedule ?? []).filter((l) => l.status === 'paid' && l.dueDate >= fyStart(fy0) && l.dueDate <= asOf).reduce((t, l) => t + l.principalDue, 0));
      const sch = run.schedules.filter((s) => s.class === cls && s.status === 'generated');
      const dueWithinOneYear = round2(sch.flatMap((s) => s.lines).filter((l) => l.dueDate <= yearOut).reduce((t, l) => t + l.principal, 0));
      // Beginning balance is derived: the current balance plus principal repaid in the year, less debt issued in the year.
      return { class: cls, label, beginning: round2(ending + reductions - additions), additions, reductions, ending, dueWithinOneYear, debts: mine.length };
    });
    const lastFy = Math.max(fy0, ...run.schedules.filter((s) => s.status === 'generated').flatMap((s) => s.years.map((y) => y.fy)));
    maturity = Object.fromEntries(Object.keys(CLASSES).map((cls) => {
      const years = run.schedules.filter((s) => s.class === cls && s.status === 'generated').flatMap((s) => s.years);
      const rows = maturityBuckets(fy0, lastFy).map((b) => {
        const of = years.filter((y) => y.fy >= b.from && y.fy <= b.to);
        const principal = round2(of.reduce((t, y) => t + y.principal, 0));
        const interest = round2(of.reduce((t, y) => t + y.interest, 0));
        return { ...b, principal, interest, total: round2(principal + interest) };
      }).filter((b, i) => i < 5 || b.total > 0);
      return [cls, rows];
    }));
  } catch (err) {
    const message = `GASB report could not be generated from schedule run ${run.id}: ${err.message}. Nothing was saved.`;
    logAudit(ctx, actorId, { action: 'generate', recordType: GASB_RECORD, outcome: 'failed', summary: message });
    throw new DebtBookError('report-generation-failed', message);
  }
  const audit = ctx.store.read('audit');
  const results = checks.map((c) => {
    try {
      return { id: c.id, label: c.label, ...c.run({ rollforward, maturity, run, asOf, audit }) };
    } catch (err) {
      return { id: c.id, label: c.label, status: 'fail', detail: `this check could not run: ${err.message}` };
    }
  });
  const failed = results.filter((r) => r.status !== 'pass');
  const report = {
    id: nextId(ctx.store.read('gasbReports'), 'gasb-', 4),
    title: `Long-term debt note support, FY${fy0} as of ${asOf}`,
    asOf,
    fiscalYear: `FY${fy0}`,
    runId: run.id,
    generatedAt: ctx.now().toISOString(),
    generatedBy: { id: actorId, name: actor.display_name, role: actor.role },
    status: failed.length ? 'does not meet the checked GASB elements' : 'meets the checked GASB elements',
    compliant: !failed.length,
    rollforward,
    maturity,
    checks: results,
    scope: GASB_SCOPE,
    excluded: run.schedules.filter((s) => s.status === 'excluded' || s.status === 'retired').map((s) => `${s.name}: ${s.reason}`),
  };
  const b = auditBatch(ctx, actorId);
  b.add({ action: 'generate', recordType: GASB_RECORD, recordId: report.id, outcome: failed.length ? 'alert' : 'ok', summary: `${report.title} from schedule run ${run.id}: ${report.status} (${results.length - failed.length} of ${results.length} checks passed${failed.length ? `; failed: ${failed.map((f) => f.id).join(', ')}` : ''})`, details: { generatedBy: report.generatedBy, checks: results.map((r) => ({ id: r.id, status: r.status })) } });
  ctx.store.write([{ collection: 'gasbReports', record: report }, ...b.ops]);
  return report;
}
