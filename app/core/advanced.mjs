// STORY-005 — Advanced analytics in reports (REQ-003). Builds on STORY-003's report scope.
//
// applyAdvancedAnalytics computes a set of sections over the debt book, each with a plain-English insight:
//   composition, concentration (HHI), maturity ladder, cost of debt, remaining life, repayment progress,
//   debt-service trend by TxDOT fiscal year (Sep 1 – Aug 31), revenue coverage.
// Deterministic arithmetic, no AI and no external service. Data gaps (missing inputs) and inconsistencies (values that
// contradict each other) are HIGHLIGHTED per debt and field; a debt with an inconsistency is left out of the sections it
// would distort, and every section says how many debts it covers. A section that fails is reported as failed and the
// rest still run. Every use is logged with the user, the options chosen and the outcome.

import { authorize, auditBatch } from './context.mjs';
import { nextId } from './store.mjs';
import { addMonths, localDay, monthsBetween, round2, formatMoney, isIsoDate } from './util.mjs';
import { ValidationError } from './errors.mjs';
import { DEBT_TYPES } from './debts.mjs';
import { NO_DATA } from './reports.mjs';

const pct = (n) => `${round2(n)}%`;
const moneyM = (n) => `$${round2(n / 1e6).toLocaleString('en-US')}M`;
/** TxDOT's fiscal year runs Sep 1 – Aug 31; FY2027 starts Sep 1, 2026. */
export const fiscalYear = (iso) => {
  const [y, m] = iso.split('-').map(Number);
  return m >= 9 ? y + 1 : y;
};

/** Gaps (missing inputs) and inconsistencies (contradictions) for one debt, as of a day. */
export function inspectDebt(d, asOf) {
  const gaps = [];
  const issues = [];
  const gap = (field, message) => gaps.push({ debtId: d.id, debtName: d.name, field, message });
  const issue = (field, message) => issues.push({ debtId: d.id, debtName: d.name, field, message });
  if (d.status === 'closed') return { gaps, issues };
  if (d.interestRate == null) gap('interestRate', 'interest rate is missing');
  if (d.rateType == null) gap('rateType', 'rate type (fixed or variable) is missing');
  if (d.coverageRatio == null) gap('coverageRatio', 'coverage ratio is missing');
  if (!d.schedule?.length) gap('schedule', 'there is no payment schedule');
  else if (d.status === 'active' && d.outstandingBalance > 0 && !d.schedule.some((l) => l.status !== 'paid' && l.dueDate >= asOf)) gap('schedule', 'no upcoming payment is scheduled although a balance is outstanding');
  if (d.outstandingBalance > d.originalAmount) issue('outstandingBalance', `outstanding ${formatMoney(d.outstandingBalance)} is more than the original ${formatMoney(d.originalAmount)}`);
  if (d.status === 'paid off' && d.outstandingBalance > 0) issue('status', `marked paid off but ${formatMoney(d.outstandingBalance)} is outstanding`);
  if (d.status === 'active' && d.outstandingBalance === 0) issue('status', 'marked active with nothing outstanding');
  if (d.status === 'active' && d.maturityDate < asOf && d.outstandingBalance > 0) issue('maturityDate', `matured ${d.maturityDate} but ${formatMoney(d.outstandingBalance)} is still outstanding`);
  const upcoming = round2((d.schedule ?? []).filter((l) => l.status !== 'paid').reduce((t, l) => t + l.principalDue, 0));
  if (upcoming > d.outstandingBalance) issue('schedule', `unpaid scheduled principal ${formatMoney(upcoming)} is more than the outstanding balance ${formatMoney(d.outstandingBalance)}`);
  return { gaps, issues };
}

/** The sections. Each gets { debts (in scope, consistent), all, asOf } and returns { insight, data, covered }. */
export const ANALYTICS_SECTIONS = [
  {
    id: 'composition',
    label: 'Composition',
    run: ({ debts }) => {
      const total = debts.reduce((t, d) => t + d.outstandingBalance, 0);
      const byType = DEBT_TYPES.map((t) => ({ key: t, value: round2(debts.filter((d) => d.debtType === t).reduce((s, d) => s + d.outstandingBalance, 0)) })).filter((r) => r.value > 0).map((r) => ({ ...r, share: round2((r.value / total) * 100) }));
      const known = debts.filter((d) => d.rateType);
      const variable = known.filter((d) => d.rateType === 'variable').reduce((t, d) => t + d.outstandingBalance, 0);
      const knownTotal = known.reduce((t, d) => t + d.outstandingBalance, 0);
      const variableShare = knownTotal ? round2((variable / knownTotal) * 100) : null;
      return {
        covered: debts.length,
        data: { byType, variableShare },
        insight: `${byType.map((r) => `${r.key}s ${pct(r.share)}`).join(', ')} of ${moneyM(total)} outstanding; ${variableShare == null ? 'rate type unknown' : `${pct(variableShare)} is variable-rate`}.`,
      };
    },
  },
  {
    id: 'concentration',
    label: 'Concentration',
    run: ({ debts }) => {
      const total = debts.reduce((t, d) => t + d.outstandingBalance, 0);
      const shares = debts.map((d) => ({ key: d.id, label: d.name, value: d.outstandingBalance, share: round2((d.outstandingBalance / total) * 100) })).sort((a, b) => b.value - a.value);
      const hhi = Math.round(shares.reduce((t, s) => t + (s.value / total) ** 2, 0) * 10000);
      const band = hhi > 2500 ? 'high' : hhi >= 1500 ? 'moderate' : 'low';
      return { covered: debts.length, data: { shares, hhi, band }, insight: `Concentration is ${band} (HHI ${hhi.toLocaleString('en-US')}): the largest debt, ${shares[0].label}, is ${pct(shares[0].share)} of the outstanding balance.` };
    },
  },
  {
    id: 'ladder',
    label: 'Maturity ladder',
    run: ({ debts, asOf }) => {
      const buckets = [['Within 1 year', 0, 12], ['1–5 years', 12, 60], ['5–10 years', 60, 120], ['10–20 years', 120, 240], ['Over 20 years', 240, Infinity]];
      const ladder = buckets.map(([key, lo, hi]) => ({ key, value: round2(debts.filter((d) => { const m = monthsBetween(asOf, d.maturityDate); return m >= lo && m < hi; }).reduce((t, d) => t + d.outstandingBalance, 0)) }));
      const total = ladder.reduce((t, b) => t + b.value, 0);
      const near = ladder[0].value + ladder[1].value;
      return { covered: debts.length, data: { ladder: ladder.map((b) => ({ ...b, share: total ? round2((b.value / total) * 100) : 0 })) }, insight: `${pct((near / total) * 100)} of the outstanding balance (${moneyM(near)}) matures within 5 years; the largest bucket is "${[...ladder].sort((a, b) => b.value - a.value)[0].key}".` };
    },
  },
  {
    id: 'cost',
    label: 'Cost of debt',
    run: ({ debts }) => {
      const withRate = debts.filter((d) => d.interestRate != null);
      const w = withRate.reduce((t, d) => t + d.outstandingBalance, 0);
      const war = w ? round2(withRate.reduce((t, d) => t + d.interestRate * d.outstandingBalance, 0) / w) : null;
      const annualInterest = round2(withRate.reduce((t, d) => t + (d.interestRate / 100) * d.outstandingBalance, 0));
      return { covered: withRate.length, data: { weightedRate: war, annualInterest }, insight: war == null ? 'No debt in scope has an interest rate.' : `Weighted average interest rate ${war}% across ${withRate.length} debt(s): about ${moneyM(annualInterest)} of interest a year at today's balances.` };
    },
  },
  {
    id: 'life',
    label: 'Remaining life',
    run: ({ debts, asOf }) => {
      const total = debts.reduce((t, d) => t + d.outstandingBalance, 0);
      const years = round2(debts.reduce((t, d) => t + (monthsBetween(asOf, d.maturityDate) / 12) * d.outstandingBalance, 0) / total);
      return { covered: debts.length, data: { weightedYears: years }, insight: `Balance-weighted remaining life to final maturity is ${years} years.` };
    },
  },
  {
    id: 'progress',
    label: 'Repayment progress',
    run: ({ debts }) => {
      const rows = debts.map((d) => ({ key: d.id, label: d.name, retired: round2((1 - d.outstandingBalance / d.originalAmount) * 100) }));
      const orig = debts.reduce((t, d) => t + d.originalAmount, 0);
      const out = debts.reduce((t, d) => t + d.outstandingBalance, 0);
      const overall = round2((1 - out / orig) * 100);
      const slowest = [...rows].sort((a, b) => a.retired - b.retired)[0];
      return { covered: debts.length, data: { rows, overall }, insight: `${pct(overall)} of the original principal has been retired; least retired: ${slowest.label} (${pct(slowest.retired)}).` };
    },
  },
  {
    id: 'trend',
    label: 'Debt-service trend by fiscal year',
    run: ({ debts, asOf }) => {
      const fy0 = fiscalYear(asOf);
      const years = Array.from({ length: 5 }, (_, i) => fy0 + i);
      const lines = debts.flatMap((d) => d.schedule.filter((l) => l.status !== 'paid' && l.dueDate >= asOf));
      const byYear = years.map((fy) => {
        const of = lines.filter((l) => fiscalYear(l.dueDate) === fy);
        return { key: `FY${fy}`, principal: round2(of.reduce((t, l) => t + l.principalDue, 0)), interest: round2(of.reduce((t, l) => t + l.interestDue, 0)), value: round2(of.reduce((t, l) => t + l.principalDue + l.interestDue, 0)), lines: of.length };
      });
      const scheduled = debts.filter((d) => d.schedule.some((l) => l.status !== 'paid' && l.dueDate >= asOf)).length;
      const peak = [...byYear].sort((a, b) => b.value - a.value)[0];
      return { covered: scheduled, data: { byYear }, insight: `Scheduled debt service peaks in ${peak.key} at ${moneyM(peak.value)}. Only scheduled lines are counted (${scheduled} of ${debts.length} debts have upcoming lines); the forecasting dashboard projects the rest.` };
    },
  },
  {
    id: 'coverage',
    label: 'Revenue coverage',
    run: ({ debts }) => {
      const withCov = debts.filter((d) => d.coverageRatio != null);
      const w = withCov.reduce((t, d) => t + d.outstandingBalance, 0);
      const avg = w ? round2(withCov.reduce((t, d) => t + d.coverageRatio * d.outstandingBalance, 0) / w) : null;
      const thin = withCov.filter((d) => d.coverageRatio < 1.5);
      return { covered: withCov.length, data: { weightedCoverage: avg, thin: thin.map((d) => ({ key: d.id, label: d.name, coverage: d.coverageRatio })) }, insight: avg == null ? 'No debt in scope has a coverage ratio.' : `Balance-weighted coverage is ${avg}x; ${thin.length ? `${thin.map((d) => `${d.name} (${d.coverageRatio}x)`).join(', ')} ${thin.length === 1 ? 'is' : 'are'} under 1.5x` : 'no debt is under 1.5x'}.` };
    },
  },
];

/** Applies advanced analytics and stores the result. `debtType` narrows the scope like the STORY-003 report. */
export function applyAdvancedAnalytics(ctx, actorId, { asOf = null, debtType = null, sections = ANALYTICS_SECTIONS } = {}) {
  const actor = authorize(ctx, actorId, 'analytics.advanced', { action: 'analyze', recordType: 'Advanced analytics' });
  const day = asOf ?? localDay(ctx.now());
  if (!isIsoDate(day)) throw new ValidationError('Analytics not applied', [{ field: 'asOf', message: 'as-of date must be a real date (YYYY-MM-DD)' }]);
  const at = ctx.now().toISOString();
  const all = ctx.store.read('debts').filter((d) => !debtType || d.debtType === debtType);
  const inspected = all.map((d) => ({ d, ...inspectDebt(d, day) }));
  const gaps = inspected.flatMap((x) => x.gaps);
  const inconsistencies = inspected.flatMap((x) => x.issues);
  const bad = new Set(inconsistencies.map((i) => i.debtId));
  const inScope = all.filter((d) => d.status !== 'draft' && d.status !== 'closed' && d.outstandingBalance > 0);
  const usable = inScope.filter((d) => !bad.has(d.id));
  const scope = debtType ? `${debtType} debts` : 'all debts';
  let results = [];
  if (usable.length) {
    results = sections.map((s) => {
      try {
        const out = s.run({ debts: usable, all, asOf: day });
        if (!out?.insight) throw new Error('the section returned no insight');
        return { id: s.id, label: s.label, status: 'ok', ...out };
      } catch (err) {
        return { id: s.id, label: s.label, status: 'failed', insight: `This section could not be computed: ${err.message}. The other sections are unaffected.`, data: null, covered: 0 };
      }
    });
  }
  const required = ['interestRate', 'rateType', 'coverageRatio', 'schedule'];
  const notClosed = all.filter((d) => d.status !== 'closed');
  const completeness = notClosed.length ? round2(((notClosed.length * required.length - gaps.length) / (notClosed.length * required.length)) * 100) : null;
  const failed = results.filter((r) => r.status === 'failed');
  const status = !usable.length ? 'no-data' : failed.length ? 'partial' : gaps.length || inconsistencies.length ? 'gaps' : 'ok';
  const record = {
    id: nextId(ctx.store.read('analyticsRuns'), 'aa-', 4),
    asOf: day,
    scope,
    generatedAt: at,
    by: { id: actorId, name: actor.display_name, role: actor.role },
    status,
    message: usable.length ? null : `${NO_DATA}: no active debt with a balance and consistent data in scope (${scope}).`,
    debtsInScope: inScope.length,
    debtsAnalysed: usable.length,
    excluded: inScope.filter((d) => bad.has(d.id)).map((d) => ({ debtId: d.id, debtName: d.name, reason: 'inconsistent data' })),
    sections: results,
    insights: results.filter((r) => r.status === 'ok').map((r) => r.insight),
    gaps,
    inconsistencies,
    completeness,
  };
  const batch = auditBatch(ctx, actorId);
  batch.add({
    action: 'analyze',
    recordType: 'Advanced analytics',
    recordId: record.id,
    outcome: failed.length ? 'failed' : gaps.length || inconsistencies.length ? 'alert' : 'ok',
    summary: `${actor.display_name} (${actor.role}) applied advanced analytics to ${scope} as of ${day}: ${results.filter((r) => r.status === 'ok').length} of ${results.length} sections computed over ${usable.length} debt(s); ${gaps.length} data gap(s), ${inconsistencies.length} inconsistency(ies) highlighted${failed.length ? `; failed: ${failed.map((f) => f.label).join(', ')}` : ''}`,
    after: { status, insights: record.insights.length, gaps: gaps.length, inconsistencies: inconsistencies.length },
    details: { userAction: 'apply advanced analytics', options: { scope, asOf: day, sections: sections.map((s) => s.id) }, by: record.by },
  });
  ctx.store.write([{ collection: 'analyticsRuns', record }, ...batch.ops]);
  return record;
}
