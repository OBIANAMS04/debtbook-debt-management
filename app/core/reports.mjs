// STORY-003 — Basic reporting: key debt metrics for the dashboard (REQ-003).
// With no data in scope the report says "No data available" instead of showing zeros that read as results.
// Every generation (including the empty one) is logged with the requesting user's id, name and role.

import { authorize, auditBatch } from './context.mjs';
import { nextId } from './store.mjs';
import { addMonths, localDay, round2, formatMoney } from './util.mjs';
import { DEBT_TYPES } from './debts.mjs';

export const NO_DATA = 'No data available';

/** Pure metric computation over a list of debts. Returns null when nothing is in scope. */
export function computeMetrics(debts, asOf) {
  const inScope = debts.filter((d) => d.status !== 'draft' && d.status !== 'closed' && d.outstandingBalance > 0);
  if (!inScope.length) return null;
  const horizon = addMonths(asOf, 12);
  const next12 = inScope.flatMap((d) => d.schedule.filter((l) => l.status !== 'paid' && l.dueDate >= asOf && l.dueDate <= horizon).map((l) => ({ ...l, debtId: d.id, debtName: d.name })));
  const byType = DEBT_TYPES.map((t) => {
    const of = inScope.filter((d) => d.debtType === t);
    return { debtType: t, count: of.length, outstanding: round2(of.reduce((s, d) => s + d.outstandingBalance, 0)) };
  }).filter((r) => r.count > 0);
  const totalOutstanding = round2(inScope.reduce((s, d) => s + d.outstandingBalance, 0));
  return {
    asOf,
    debtCount: inScope.length,
    totalOutstanding,
    totalOriginal: round2(inScope.reduce((s, d) => s + d.originalAmount, 0)),
    debtServiceNext12: {
      principal: round2(next12.reduce((s, l) => s + l.principalDue, 0)),
      interest: round2(next12.reduce((s, l) => s + l.interestDue, 0)),
      total: round2(next12.reduce((s, l) => s + l.principalDue + l.interestDue, 0)),
      lines: next12.sort((a, b) => a.dueDate.localeCompare(b.dueDate)),
    },
    byType: byType.map((r) => ({ ...r, share: totalOutstanding ? round2((r.outstanding / totalOutstanding) * 100) : 0 })),
    upcomingMaturities: [...inScope].sort((a, b) => a.maturityDate.localeCompare(b.maturityDate)).slice(0, 5).map((d) => ({ debtId: d.id, name: d.name, maturityDate: d.maturityDate, outstanding: d.outstandingBalance })),
  };
}

/** Generates and stores a report. `debtType` narrows the scope; a scope with no debts gives the "No data available" report. */
export function generateReport(ctx, actorId, { debtType = null, asOf = null } = {}) {
  const actor = authorize(ctx, actorId, 'report.generate', { action: 'generate', recordType: 'Report' });
  const at = ctx.now().toISOString();
  const day = asOf ?? localDay(ctx.now());
  const debts = ctx.store.read('debts').filter((d) => !debtType || d.debtType === debtType);
  const metrics = computeMetrics(debts, day);
  const scope = debtType ? `${debtType} debts` : 'all debts';
  const record = {
    id: nextId(ctx.store.read('reports'), 'rp-', 4),
    title: `Debt metrics, ${scope}, as of ${day}`,
    scope,
    generatedAt: at,
    requestedBy: { id: actorId, name: actor.display_name, role: actor.role },
    status: metrics ? 'ok' : 'no-data',
    message: metrics ? null : `${NO_DATA}: there are no active debts with a balance in scope (${scope}).`,
    metrics,
  };
  const batch = auditBatch(ctx, actorId);
  batch.add({
    action: 'generate',
    recordType: 'Report',
    recordId: record.id,
    outcome: 'ok',
    summary: metrics
      ? `Generated "${record.title}" for ${actor.display_name} (${actor.role}): ${metrics.debtCount} debts, ${formatMoney(metrics.totalOutstanding)} outstanding`
      : `Generated "${record.title}" for ${actor.display_name} (${actor.role}): ${NO_DATA}`,
    after: { status: record.status, scope },
    details: { requestedBy: record.requestedBy },
  });
  ctx.store.write([{ collection: 'reports', record }, ...batch.ops]);
  return record;
}
