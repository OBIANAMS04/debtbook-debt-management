// STORY-009 — Debt forecasting (REQ-019), human in the loop.
//
// This is a transparent, deterministic STAND-IN for the AI forecasting model the full system will use. It calls no
// external AI service. For each debt it projects future debt service from the historical record:
//   1. every unpaid scheduled line is kept exactly as scheduled (past-due unpaid lines are flagged and kept);
//   2. the principal not yet scheduled is amortized level, semiannually, back from final maturity;
//   3. interest on projected lines runs on the declining balance at the debt's rate (a variable rate is held at today's
//      rate, and the forecast says so).
// A projection reconciles: scheduled plus projected principal equals the outstanding balance to the cent, or it is not
// issued. Missing inputs give an alert naming them, never an invented number; contradictory data is reported as
// inconsistent. Every result is advisory, "held for review", and logged with the user, the action and the timestamp.

import { authorize, auditBatch, logAudit } from './context.mjs';
import { ValidationError, NotFoundError } from './errors.mjs';
import { nextId } from './store.mjs';
import { addMonths, isIsoDate, localDay, round2, formatMoney } from './util.mjs';
import { fiscalYear } from './advanced.mjs';

export const FORECAST_METHOD = 'forecast-v1 (deterministic schedule-and-amortization projection; stand-in for the AI forecasting model; no external AI service is called)';
export const FORECAST_ADVISORY = 'Advisory — held for review. A person accepts or rejects this forecast before it is used.';
export const PERIOD_MONTHS = 6;

const REQUIRED = [['interestRate', 'interest rate'], ['maturityDate', 'maturity date']];

/**
 * Projects one debt. Pure: same debt, same day, same answer.
 * Returns { status: 'projected' | 'incomplete' | 'inconsistent' | 'not-applicable', lines, byYear, ... }.
 */
export function projectDebt(debt, asOf, { years = 5 } = {}) {
  const base = { debtId: debt.id, debtName: debt.name, debtType: debt.debtType };
  if (debt.status === 'paid off' || debt.status === 'closed') return { ...base, status: 'not-applicable', message: `${debt.name} is ${debt.status}; there is no future debt service to forecast.` };
  const planned = debt.status === 'draft';
  const balance = planned ? debt.originalAmount : debt.outstandingBalance;
  const missing = REQUIRED.filter(([k]) => debt[k] == null || debt[k] === '').map(([, label]) => label);
  if (balance == null) missing.push(planned ? 'planned amount' : 'outstanding balance');
  if (planned && !debt.issueDate) missing.push('issue date');
  if (missing.length) return { ...base, status: 'incomplete', missing, message: `Forecast not produced for ${debt.name}: missing ${missing.join(', ')}. Add it and run forecasting again.` };

  const unpaid = (debt.schedule ?? []).filter((l) => l.status !== 'paid').sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const scheduledPrincipal = round2(unpaid.reduce((t, l) => t + l.principalDue, 0));
  const issues = [];
  if (debt.outstandingBalance > debt.originalAmount) issues.push(`outstanding ${formatMoney(debt.outstandingBalance)} is more than the original ${formatMoney(debt.originalAmount)}`);
  if (scheduledPrincipal > balance) issues.push(`unpaid scheduled principal ${formatMoney(scheduledPrincipal)} is more than the balance ${formatMoney(balance)}`);
  if (balance > 0 && debt.maturityDate <= asOf) issues.push(`final maturity ${debt.maturityDate} has passed with ${formatMoney(balance)} outstanding`);
  if (issues.length) return { ...base, status: 'inconsistent', issues, message: `Forecast not produced for ${debt.name}: the data is inconsistent — ${issues.join('; ')}. Correct the record and run forecasting again.` };

  const pastDue = unpaid.filter((l) => l.dueDate < asOf);
  const lines = unpaid.map((l) => ({ dueDate: l.dueDate, principal: l.principalDue, interest: l.interestDue, source: l.dueDate < asOf ? 'past due' : 'scheduled' }));
  const remaining = round2(balance - scheduledPrincipal);
  const start = [asOf, planned ? debt.issueDate : null, unpaid.at(-1)?.dueDate].filter(Boolean).sort().at(-1);
  const assumptions = [];
  if (remaining > 0) {
    const dates = [];
    for (let k = 0; ; k += 1) {
      const d = addMonths(debt.maturityDate, -k * PERIOD_MONTHS);
      if (d <= start) break;
      dates.unshift(d);
    }
    if (!dates.length) dates.push(debt.maturityDate);
    const level = Math.floor((remaining / dates.length) * 100) / 100;
    dates.forEach((dueDate, i) => lines.push({ dueDate, principal: i === dates.length - 1 ? round2(remaining - level * (dates.length - 1)) : level, interest: null, source: 'projected' }));
    assumptions.push(`${formatMoney(remaining)} of principal not yet scheduled is amortized level over ${dates.length} semiannual payment(s) to ${debt.maturityDate}`);
  }
  if (debt.rateType === 'variable') assumptions.push(`variable rate held at today's ${debt.interestRate}% (no rate path is modelled; see the rate sensitivity in the forecast analysis)`);
  if (planned) assumptions.push(`planned debt: projected on its ${formatMoney(balance)} planned amount from the ${debt.issueDate} issue date`);
  if (pastDue.length) assumptions.push(`${pastDue.length} past-due unpaid line(s) are counted in the first fiscal year`);
  lines.sort((a, b) => a.dueDate.localeCompare(b.dueDate) || (a.source === 'projected') - (b.source === 'projected'));
  // One pass in date order: a projected line's interest is one period on the balance still owed just before it.
  let owed = balance;
  for (const l of lines) {
    if (l.source === 'projected') l.interest = round2((owed * debt.interestRate) / 100 * (PERIOD_MONTHS / 12));
    owed = round2(owed - l.principal);
  }

  const projectedPrincipal = round2(lines.reduce((t, l) => t + l.principal, 0));
  const reconciles = projectedPrincipal === round2(balance);
  if (!reconciles) throw new Error(`projection does not reconcile: ${formatMoney(projectedPrincipal)} projected against ${formatMoney(balance)} owed`);
  const fy0 = fiscalYear(asOf);
  const byYear = Array.from({ length: years }, (_, i) => {
    const fy = fy0 + i;
    const of = lines.filter((l) => (l.dueDate < asOf ? fy === fy0 : fiscalYear(l.dueDate) === fy));
    const principal = round2(of.reduce((t, l) => t + l.principal, 0));
    const interest = round2(of.reduce((t, l) => t + l.interest, 0));
    return { fiscalYear: `FY${fy}`, principal, interest, total: round2(principal + interest), scheduled: of.filter((l) => l.source !== 'projected').length, projected: of.filter((l) => l.source === 'projected').length };
  });
  let owedEnd = balance;
  const balanceByYear = byYear.map((y) => { owedEnd = round2(owedEnd - y.principal); return { fiscalYear: y.fiscalYear, endingBalance: owedEnd }; });
  return { ...base, status: 'projected', planned, balance, rate: debt.interestRate, rateType: debt.rateType, lines, byYear, balanceByYear, reconciles, assumptions, horizonTotal: round2(byYear.reduce((t, y) => t + y.total, 0)) };
}

/** Runs forecasting over the historical debt data. Every per-debt result is stored and logged in one all-or-nothing write. */
export function runForecast(ctx, actorId, { asOf = null, years = 5, debtIds = null, project = projectDebt } = {}) {
  const actor = authorize(ctx, actorId, 'forecast.run', { action: 'forecast', recordType: 'Forecast' });
  const day = asOf ?? localDay(ctx.now());
  const errors = [];
  if (!isIsoDate(day)) errors.push({ field: 'asOf', message: 'as-of date must be a real date (YYYY-MM-DD)' });
  if (!(Number.isInteger(Number(years)) && years >= 1 && years <= 30)) errors.push({ field: 'years', message: 'the horizon must be 1 to 30 fiscal years' });
  if (errors.length) {
    logAudit(ctx, actorId, { action: 'forecast', recordType: 'Forecast', outcome: 'rejected', summary: `Rejected: ${errors.map((e) => e.message).join('; ')}. No forecast was run.` });
    throw new ValidationError('Forecast not run', errors);
  }
  const at = ctx.now().toISOString();
  const runId = `frun-${at}`;
  const debts = ctx.store.read('debts').filter((d) => !debtIds || debtIds.includes(d.id));
  const existing = ctx.store.read('forecasts');
  const by = { id: actorId, name: actor.display_name, role: actor.role };
  const results = debts.map((d) => {
    try {
      return project(d, day, { years: Number(years) });
    } catch (err) {
      return { debtId: d.id, debtName: d.name, status: 'failed', message: `The forecasting model failed on ${d.name}: ${err.message}. No forecast was produced.` };
    }
  });
  const batch = auditBatch(ctx, actorId);
  const ops = results.map((r) => {
    const record = { id: nextId(existing, 'fc-', 4), runId, asOf: day, years: Number(years), generatedAt: at, generatedBy: by, method: FORECAST_METHOD, aiAssisted: true, advisory: FORECAST_ADVISORY, reviewStatus: r.status === 'projected' ? 'held for review' : null, ...r };
    existing.push(record);
    batch.add({
      action: 'forecast',
      recordType: 'Forecast',
      recordId: record.id,
      outcome: r.status === 'projected' || r.status === 'not-applicable' ? 'ok' : r.status === 'failed' ? 'failed' : 'alert',
      summary: r.status === 'projected'
        ? `${actor.display_name} (${actorId}) ran forecasting: ${r.debtName}, ${formatMoney(r.horizonTotal)} of debt service over FY${fiscalYear(day)}–FY${fiscalYear(day) + Number(years) - 1} — advisory, held for review`
        : r.message,
      after: r.status === 'projected' ? { horizonTotal: r.horizonTotal, byYear: r.byYear.map((y) => [y.fiscalYear, y.total]) } : { status: r.status, missing: r.missing ?? null },
      details: { runId, userAction: 'run forecasting', asOf: day, years: Number(years), method: FORECAST_METHOD },
    });
    return { collection: 'forecasts', record };
  });
  ctx.store.write([...ops, ...batch.ops]);
  return { runId, at, by, asOf: day, years: Number(years), results: ops.map((o) => o.record) };
}

/** A person accepts or rejects a forecast. The person who ran it cannot review it (four eyes). Audited. */
export function reviewForecast(ctx, actorId, forecastId, { decision, note = '' }) {
  const actor = authorize(ctx, actorId, 'forecast.review', { action: 'review', recordType: 'Forecast', recordId: forecastId });
  const f = ctx.store.get('forecasts', forecastId);
  if (!f) throw new NotFoundError(`There is no forecast ${forecastId}.`);
  const errors = [];
  if (!['accepted', 'rejected'].includes(decision)) errors.push({ field: 'decision', message: 'the decision must be accepted or rejected' });
  if (f.reviewStatus !== 'held for review') errors.push({ field: 'forecastId', message: `forecast ${forecastId} is not waiting for review (${f.reviewStatus ?? f.status})` });
  if (f.generatedBy.id === actorId) errors.push({ field: 'actor', message: 'the person who ran a forecast cannot review it' });
  if (errors.length) {
    logAudit(ctx, actorId, { action: 'review', recordType: 'Forecast', recordId: forecastId, outcome: 'rejected', summary: `Rejected review: ${errors.map((e) => e.message).join('; ')}.` });
    throw new ValidationError('Forecast not reviewed', errors);
  }
  const next = { ...f, reviewStatus: decision, reviewedBy: { id: actorId, name: actor.display_name, role: actor.role }, reviewedAt: ctx.now().toISOString(), reviewNote: String(note).trim() || null };
  const batch = auditBatch(ctx, actorId);
  batch.add({ action: 'review', recordType: 'Forecast', recordId: forecastId, summary: `${actor.display_name} ${decision} forecast ${forecastId} for ${f.debtName}${next.reviewNote ? `: ${next.reviewNote}` : ''}`, before: { reviewStatus: f.reviewStatus }, after: { reviewStatus: decision } });
  ctx.store.write([{ collection: 'forecasts', record: next }, ...batch.ops]);
  return next;
}
