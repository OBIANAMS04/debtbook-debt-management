// STORY-002 — Predictive analytics for debt repayment risk (REQ-002), human in the loop.
//
// This is a transparent, deterministic, RULES-BASED STAND-IN for the AI model the full system will use. It calls no
// external AI service. Each rule shows its points and its reason, so a reviewer can see exactly why a level was given.
// Every result is advisory: it waits for a person (a risk reviewer) to accept or override it. Every run is logged with
// its timestamp and the user id that ran it. If a required input is missing, the debt gets an alert naming the missing
// fields instead of a score.

import { authorize, auditBatch } from './context.mjs';
import { nextId } from './store.mjs';
import { addMonths, localDay, round2 } from './util.mjs';
import { DebtBookError } from './errors.mjs';

export const ADVISORY = 'Advisory — a person decides. This rating counts only after a risk reviewer accepts or overrides it.';
export const METHOD = 'rules-v1 (rules-based stand-in for the AI model; no external AI service is called)';

export const REQUIRED_INPUTS = [
  ['outstandingBalance', 'outstanding balance'],
  ['maturityDate', 'maturity date'],
  ['interestRate', 'interest rate'],
  ['rateType', 'rate type (fixed or variable)'],
  ['coverageRatio', 'coverage ratio'],
];

const x = (n) => `${round2(n)}x`;
const pct = (n) => `${Math.round(n * 100)}%`;

/** The rules. Each returns { points, reason }. Exported so the method is inspectable and testable. */
export const RULES = [
  {
    id: 'coverage',
    label: 'Revenue coverage',
    evaluate: (d) =>
      d.coverageRatio < 1.25
        ? { points: 3, reason: `Coverage ${x(d.coverageRatio)} is below the 1.25x covenant floor` }
        : d.coverageRatio < 1.5
          ? { points: 2, reason: `Coverage ${x(d.coverageRatio)} is thin (under 1.5x)` }
          : d.coverageRatio < 2
            ? { points: 1, reason: `Coverage ${x(d.coverageRatio)} is adequate but under 2x` }
            : { points: 0, reason: `Coverage ${x(d.coverageRatio)} is comfortably above the covenant floor` },
  },
  {
    id: 'rate',
    label: 'Interest-rate exposure',
    evaluate: (d) =>
      d.rateType === 'variable'
        ? { points: 2, reason: `Variable rate (${d.interestRate}% today): debt service rises if rates rise` }
        : d.interestRate > 6
          ? { points: 1, reason: `Fixed rate of ${d.interestRate}% is high for the portfolio` }
          : { points: 0, reason: `Fixed rate of ${d.interestRate}%: no rate exposure` },
  },
  {
    id: 'maturity',
    label: 'Maturity concentration',
    evaluate: (d, asOf) => {
      const horizon = addMonths(asOf, 24);
      const due = d.maturityDate <= horizon
        ? d.outstandingBalance
        : d.schedule.filter((l) => l.status !== 'paid' && l.dueDate > asOf && l.dueDate <= horizon).reduce((t, l) => t + l.principalDue, 0);
      const share = d.outstandingBalance > 0 ? due / d.outstandingBalance : 0;
      if (share >= 0.5) return { points: 2, reason: `${pct(share)} of the outstanding balance falls due within 24 months` };
      if (share >= 0.2) return { points: 1, reason: `${pct(share)} of the outstanding balance falls due within 24 months` };
      return { points: 0, reason: `${pct(share)} of the outstanding balance falls due within 24 months` };
    },
  },
  {
    id: 'history',
    label: 'Payment history',
    evaluate: (d, asOf) => {
      const late = d.schedule.filter((l) => l.status === 'late' || (l.status === 'upcoming' && l.dueDate < asOf));
      if (late.length >= 2) return { points: 3, reason: `${late.length} payments were late or are past due` };
      if (late.length === 1) return { points: 2, reason: `1 payment was late or is past due (${late[0].dueDate})` };
      const paid = d.schedule.filter((l) => l.status === 'paid').length;
      return { points: 0, reason: `No late payments in ${paid} recorded payment(s)` };
    },
  },
];

export const levelFor = (score) => (score >= 4 ? 'high' : score >= 2 ? 'medium' : 'low');

/** Assesses one debt. Pure: same debt, same date, same answer. */
export function assessDebt(debt, asOf, rules = RULES) {
  if (debt.status === 'paid off' || debt.status === 'closed') {
    return { debtId: debt.id, debtName: debt.name, status: 'not-applicable', message: `${debt.name} is ${debt.status}; there is no repayment risk to assess.` };
  }
  const missing = REQUIRED_INPUTS.filter(([k]) => debt[k] == null || debt[k] === '').map(([, label]) => label);
  if (!debt.schedule?.length) missing.push('payment schedule');
  if (missing.length) {
    return { debtId: debt.id, debtName: debt.name, status: 'incomplete', missing, message: `Not assessed — missing information for ${debt.name}: ${missing.join(', ')}. Add it and run the analysis again.` };
  }
  const factors = rules.map((r) => {
    const out = r.evaluate(debt, asOf);
    if (!out || !Number.isFinite(out.points)) throw new DebtBookError('model-failure', `rule "${r.id}" returned no score`);
    return { rule: r.id, label: r.label, points: out.points, reason: out.reason };
  });
  const score = factors.reduce((t, f) => t + f.points, 0);
  const triggered = factors.filter((f) => f.points > 0).map((f) => f.reason);
  return {
    debtId: debt.id,
    debtName: debt.name,
    status: 'assessed',
    riskLevel: levelFor(score),
    score,
    factors,
    reasons: triggered.length ? triggered : ['No risk factor triggered'],
    advisory: ADVISORY,
    reviewStatus: 'awaiting review',
    method: METHOD,
  };
}

/**
 * Runs the analysis over historical debt data (all debts, or `debtIds`). Every per-debt result — a rating, an alert,
 * or a model failure — is stored and audited with the run's timestamp and the user id, in one all-or-nothing write.
 */
export function runAnalysis(ctx, actorId, { debtIds = null, asOf = null, rules = RULES } = {}) {
  authorize(ctx, actorId, 'analysis.run', { action: 'analyze', recordType: 'Risk assessment' });
  const at = ctx.now().toISOString();
  const day = asOf ?? localDay(ctx.now());
  const debts = ctx.store.read('debts').filter((d) => !debtIds || debtIds.includes(d.id));
  const existing = ctx.store.read('assessments');
  const runId = `run-${at}`;
  const results = debts.map((d) => {
    try {
      return assessDebt(d, day, rules);
    } catch (err) {
      // A model failure on one debt is reported for that debt (and audited below); it never becomes a silent score.
      return { debtId: d.id, debtName: d.name, status: 'failed', message: `The risk model failed on ${d.name}: ${err.message}. No rating was produced.` };
    }
  });
  const batch = auditBatch(ctx, actorId);
  const ops = results.map((r) => {
    const record = { id: nextId(existing, 'ra-', 4), runId, runAt: at, runBy: actorId, asOf: day, ...r };
    existing.push(record);
    batch.add({
      action: 'analyze',
      recordType: 'Risk assessment',
      recordId: record.id,
      outcome: r.status === 'assessed' ? 'ok' : r.status === 'failed' ? 'failed' : r.status === 'incomplete' ? 'alert' : 'ok',
      summary: r.status === 'assessed' ? `${r.debtName}: ${r.riskLevel} risk (score ${r.score}) — advisory, awaiting a reviewer` : r.message,
      after: r.status === 'assessed' ? { riskLevel: r.riskLevel, score: r.score, reasons: r.reasons } : { status: r.status, missing: r.missing ?? null },
      details: { runId, debtId: r.debtId, asOf: day, method: METHOD },
    });
    return { collection: 'assessments', record };
  });
  ctx.store.write([...ops, ...batch.ops]);
  return { runId, at, by: actorId, asOf: day, results: ops.map((o) => o.record) };
}

export function listAssessments(ctx) {
  return ctx.store.read('assessments');
}
