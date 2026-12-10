// STORY-011 — Debt-service forecasts and portfolio-level analyses (REQ-019). Builds on STORY-009's projectDebt.
//
// generateForecastAnalysis projects every debt and analyses the portfolio:
//   debt service by fiscal year (principal, interest, by debt type), peak year and the pledged revenue it needs at the
//   covenant floor, average annual debt service, principal retired within 5 years and within the horizon, weighted
//   average life of the remaining principal, interest cost, and the extra interest if variable rates rise.
// Debts with missing or inconsistent data are FLAGGED by name and kept out of the totals, which then say "partial".
// A projection that fails is flagged as failed; if the debt data cannot be retrieved at all, nothing is generated and
// the failure is logged. Every generation is logged with the user's id, name, role and the timestamp.
// Deterministic arithmetic; the same stand-in method as STORY-009, no external AI service. Advisory: a person decides.

import { authorize, auditBatch, logAudit } from './context.mjs';
import { ValidationError, DebtBookError } from './errors.mjs';
import { nextId } from './store.mjs';
import { isIsoDate, localDay, round2, formatMoney } from './util.mjs';
import { projectDebt, FORECAST_METHOD, FORECAST_ADVISORY } from './forecast.mjs';
import { fiscalYear } from './advanced.mjs';
import { DEBT_TYPES } from './debts.mjs';

const DAY_MS = 86_400_000;
const daysBetween = (a, b) => (Date.UTC(...b.split('-').map((n, i) => (i === 1 ? n - 1 : +n))) - Date.UTC(...a.split('-').map((n, i) => (i === 1 ? n - 1 : +n)))) / DAY_MS;

export function generateForecastAnalysis(ctx, actorId, { asOf = null, years = 10, rateShockBps = 100, coverageFloor = 1.25, project = projectDebt } = {}) {
  const actor = authorize(ctx, actorId, 'forecast.generate', { action: 'generate', recordType: 'Forecast analysis' });
  const day = asOf ?? localDay(ctx.now());
  const n = Number(years);
  const bps = Number(rateShockBps);
  const errors = [];
  if (!isIsoDate(day)) errors.push({ field: 'asOf', message: 'as-of date must be a real date (YYYY-MM-DD)' });
  if (!(Number.isInteger(n) && n >= 1 && n <= 30)) errors.push({ field: 'years', message: 'the horizon must be 1 to 30 fiscal years' });
  if (!(Number.isFinite(bps) && bps >= 0 && bps <= 500)) errors.push({ field: 'rateShockBps', message: 'the rate shock must be 0 to 500 basis points' });
  if (errors.length) {
    logAudit(ctx, actorId, { action: 'generate', recordType: 'Forecast analysis', outcome: 'rejected', summary: `Rejected: ${errors.map((e) => e.message).join('; ')}. Nothing was generated.` });
    throw new ValidationError('Forecast not generated', errors);
  }

  let debts;
  try {
    debts = ctx.store.read('debts');
  } catch (err) {
    let message = `Forecast not generated: the debt data could not be retrieved (${err.message}). Nothing was saved; try again when the data store is back.`;
    try {
      logAudit(ctx, actorId, { action: 'generate', recordType: 'Forecast analysis', outcome: 'failed', summary: message });
    } catch (logErr) {
      message += ` The failure could not be written to the audit log either (${logErr.message}).`;
    }
    throw new DebtBookError('data-retrieval', message);
  }

  const results = debts.map((d) => {
    try {
      return { ...project(d, day, { years: n }), debtType: d.debtType };
    } catch (err) {
      return { debtId: d.id, debtName: d.name, debtType: d.debtType, status: 'failed', message: `The forecast for ${d.name} could not be generated: ${err.message}.` };
    }
  });
  const projected = results.filter((r) => r.status === 'projected');
  const flags = results.filter((r) => ['incomplete', 'inconsistent', 'failed'].includes(r.status)).map((r) => ({ debtId: r.debtId, debtName: r.debtName, kind: r.status === 'incomplete' ? 'missing data' : r.status === 'inconsistent' ? 'inconsistent data' : 'generation failed', message: r.message }));
  const fy0 = fiscalYear(day);
  const fyKeys = Array.from({ length: n }, (_, i) => `FY${fy0 + i}`);

  let analyses = null;
  if (projected.length) {
    const byYear = fyKeys.map((fy, i) => {
      const rows = projected.map((p) => p.byYear[i]);
      const byType = Object.fromEntries(DEBT_TYPES.map((t) => [t, round2(projected.filter((p) => p.debtType === t).reduce((s, p) => s + p.byYear[i].total, 0))]).filter(([, v]) => v > 0));
      return { fiscalYear: fy, principal: round2(rows.reduce((s, r) => s + r.principal, 0)), interest: round2(rows.reduce((s, r) => s + r.interest, 0)), total: round2(rows.reduce((s, r) => s + r.total, 0)), byType };
    });
    const totalBalance = round2(projected.reduce((s, p) => s + p.balance, 0));
    const horizonTotal = round2(byYear.reduce((s, y) => s + y.total, 0));
    const peak = byYear.reduce((a, b) => (b.total > a.total ? b : a));
    const retiredIn = (k) => round2(byYear.slice(0, k).reduce((s, y) => s + y.principal, 0));
    const allLines = projected.flatMap((p) => p.lines);
    const lifePrincipal = allLines.reduce((s, l) => s + l.principal, 0);
    const wal = round2(allLines.reduce((s, l) => s + l.principal * (Math.max(0, daysBetween(day, l.dueDate)) / 365.25), 0) / lifePrincipal);
    const variable = projected.filter((p) => p.rateType === 'variable');
    const shocked = variable.map((p) => {
      const d = debts.find((x) => x.id === p.debtId);
      const s = project({ ...d, interestRate: round2(d.interestRate + bps / 100) }, day, { years: n });
      return { debtId: p.debtId, debtName: p.debtName, extra: round2(s.horizonTotal - p.horizonTotal) };
    });
    analyses = {
      byYear,
      byDebt: projected.map((p) => ({ debtId: p.debtId, debtName: p.debtName, debtType: p.debtType, planned: p.planned, horizonTotal: p.horizonTotal, share: horizonTotal ? round2((p.horizonTotal / horizonTotal) * 100) : 0 })).sort((a, b) => b.horizonTotal - a.horizonTotal),
      horizonTotal,
      averageAnnual: round2(horizonTotal / n),
      peak: { fiscalYear: peak.fiscalYear, total: peak.total, requiredRevenue: round2(peak.total * coverageFloor), coverageFloor },
      principal: { balance: totalBalance, retired5: retiredIn(Math.min(5, n)), retiredHorizon: retiredIn(n), retired5Pct: round2((retiredIn(Math.min(5, n)) / totalBalance) * 100), retiredHorizonPct: round2((retiredIn(n) / totalBalance) * 100) },
      interest: { horizon: round2(byYear.reduce((s, y) => s + y.interest, 0)), lifetime: round2(allLines.reduce((s, l) => s + l.interest, 0)) },
      weightedAverageLife: wal,
      rateSensitivity: { bps, debts: shocked, extra: round2(shocked.reduce((s, x) => s + x.extra, 0)) },
    };
  }
  const status = !results.length || (!projected.length && !flags.length) ? 'no-data' : !projected.length ? 'failed' : flags.length ? 'partial' : 'complete';
  const at = ctx.now().toISOString();
  const by = { id: actorId, name: actor.display_name, role: actor.role };
  const record = {
    id: nextId(ctx.store.read('forecastAnalyses'), 'fa-', 4),
    title: `Debt-service forecast and analysis, FY${fy0}–FY${fy0 + n - 1}, as of ${day}`,
    asOf: day,
    years: n,
    rateShockBps: bps,
    generatedAt: at,
    generatedBy: by,
    status,
    coverage: { projected: projected.length, flagged: flags.length, notApplicable: results.filter((r) => r.status === 'not-applicable').length },
    note: flags.length ? `Partial: the totals exclude ${flags.length} debt(s) flagged below (${flags.map((f) => f.debtName).join('; ')}).` : null,
    flags,
    analyses,
    method: FORECAST_METHOD,
    advisory: FORECAST_ADVISORY,
  };
  const batch = auditBatch(ctx, actorId);
  batch.add({
    action: 'generate',
    recordType: 'Forecast analysis',
    recordId: record.id,
    outcome: status === 'failed' ? 'failed' : flags.length ? 'alert' : 'ok',
    summary: analyses
      ? `${actor.display_name} (${actor.role}, ${actorId}) generated "${record.title}": ${formatMoney(analyses.horizonTotal)} of debt service, peak ${analyses.peak.fiscalYear} ${formatMoney(analyses.peak.total)}${flags.length ? `; ${flags.length} debt(s) flagged and excluded` : ''}`
      : `${actor.display_name} (${actor.role}, ${actorId}) generated "${record.title}": no debt could be projected; ${flags.length} flagged`,
    after: { status, flags: flags.map((f) => `${f.debtId}: ${f.kind}`) },
    details: { generatedBy: by, asOf: day, years: n, rateShockBps: bps },
  });
  ctx.store.write([{ collection: 'forecastAnalyses', record }, ...batch.ops]);
  return record;
}
