// STORY-010 — Complete lifecycle management of debt obligations (REQ-018).
//
//   recordIssuance     Records a new issuance: either a planned (draft) debt goes to market, or a new debt is entered as
//                      issued. The repayment schedule is generated, the debt becomes active, and a lifecycle event is kept.
//   scheduleRepayment  Adds a repayment line to an active debt. The schedule can never promise more principal than is
//                      still owed, so the schedule stays accurate against the balance.
//   advanceStage       Moves a debt along draft -> active -> paid off -> closed, only when the record supports it.
//   getLifecycle       One debt's stage, timeline, schedule position and any tracking problem found.
//   lifecycleBoard     Every debt by stage. A debt whose lifecycle cannot be worked out is shown as a tracking failure
//                      (and audited), never silently dropped.
//
// Every lifecycle event is written in the same all-or-nothing write as its two audit entries: one naming the event
// ('Debt lifecycle') and one naming the debt change itself (before and after). Refused and rejected attempts are audited.

import { ValidationError, NotFoundError, DebtBookError } from './errors.mjs';
import { authorize, auditBatch, logAudit, findActor, PERMISSIONS } from './context.mjs';
import { nextId } from './store.mjs';
import { generateSchedule, FREQUENCIES } from './bonds.mjs';
import { normalizeDebtInput, validateDebt, DEBT_TYPES } from './debts.mjs';
import { isIsoDate, isMoney, localDay, round2, formatMoney } from './util.mjs';

export const LIFECYCLE_RECORD = 'Debt lifecycle';
export const LIFECYCLE_STAGES = ['draft', 'active', 'paid off', 'closed'];
/** The only moves allowed. Issuance (draft -> active) goes through recordIssuance so the schedule is generated with it. */
export const STAGE_MOVES = { draft: [], active: ['paid off'], 'paid off': ['closed'], closed: [] };

const blank = (v) => v == null || (typeof v === 'string' && v.trim() === '');
const num = (v) => (blank(v) ? null : typeof v === 'number' ? v : Number(String(v).replace(/[$,%\s]/g, '')));
const str = (v) => (blank(v) ? null : String(v).trim());
const unpaid = (d) => d.schedule.filter((l) => l.status !== 'paid');
const unpaidPrincipal = (d) => round2(unpaid(d).reduce((t, l) => t + l.principalDue, 0));
const sumAll = (s) => round2(s.reduce((t, l) => t + l.principalDue + l.interestDue, 0));

/** True when the actor's role holds the permission. No audit entry: used to decide what a screen offers, never to allow. */
export function canDo(ctx, actorId, permission) {
  const a = findActor(ctx, actorId);
  return Boolean(a?.active && (PERMISSIONS[permission] ?? []).includes(a.role));
}

function load(ctx, actorId, debtId, action) {
  const debt = debtId ? ctx.store.get('debts', debtId) : null;
  if (!debt) {
    logAudit(ctx, actorId, { action, recordType: LIFECYCLE_RECORD, recordId: debtId ?? null, outcome: 'rejected', summary: `Rejected: there is no debt record ${debtId ?? '(none given)'}. Nothing was changed.` });
    throw new NotFoundError(`There is no debt record ${debtId ?? '(none given)'}.`);
  }
  return debt;
}

function reject(ctx, actorId, action, recordId, what, errors) {
  logAudit(ctx, actorId, { action, recordType: LIFECYCLE_RECORD, recordId, outcome: 'rejected', summary: `Rejected: ${errors.map((x) => x.message).join('; ')}. Nothing was changed.`, details: { errors } });
  throw new ValidationError(what, errors);
}

/** Writes the debt, the lifecycle event and both audit entries together. */
function commit(ctx, actorId, { debt, before, event, debtAudit }) {
  const at = ctx.now().toISOString();
  const record = { id: nextId(ctx.store.read('lifecycleEvents'), 'le-', 4), debtId: debt.id, debtName: debt.name, at, actorId, ...event };
  const batch = auditBatch(ctx, actorId);
  const eventAudit = batch.add({ action: event.kind, recordType: LIFECYCLE_RECORD, recordId: record.id, summary: `${debt.name}: ${event.summary}`, before: before ? { stage: before.status } : null, after: { stage: debt.status }, details: { debtId: debt.id, kind: event.kind } });
  record.auditId = eventAudit.record.id;
  batch.add({ ...debtAudit, recordId: debt.id });
  ctx.store.write([{ collection: 'debts', record: debt }, { collection: 'lifecycleEvents', record }, ...batch.ops]);
  return record;
}

export function normalizeIssuanceInput(i) {
  return {
    debtId: str(i.debtId),
    name: str(i.name),
    debtType: str(i.debtType) ?? 'bond',
    parAmount: num(i.parAmount),
    interestRate: num(i.interestRate),
    issueDate: str(i.issueDate),
    maturityDate: str(i.maturityDate),
    frequency: str(i.frequency) ?? 'semiannual',
    coverageRatio: num(i.coverageRatio),
    owner: str(i.owner),
  };
}

/**
 * Records an issuance. With debtId: the planned (draft) debt is issued, taking any blank field from the plan.
 * Without: a new debt is created as issued. Either way the repayment schedule is generated (level principal,
 * interest on the declining balance) and the debt starts its lifecycle as active.
 */
export function recordIssuance(ctx, actorId, input) {
  const i = normalizeIssuanceInput(input ?? {});
  const actor = authorize(ctx, actorId, 'lifecycle.manage', { action: 'issue', recordType: LIFECYCLE_RECORD, recordId: i.debtId });
  const plan = i.debtId ? load(ctx, actorId, i.debtId, 'issue') : null;
  const errors = [];
  if (plan && plan.status !== 'draft') errors.push({ field: 'debtId', message: `${plan.name} is already ${plan.status}; only a planned (draft) debt can be issued` });
  const merged = {
    name: i.name ?? plan?.name ?? null,
    debtType: plan?.debtType ?? i.debtType,
    originalAmount: i.parAmount ?? plan?.originalAmount ?? null,
    issueDate: i.issueDate ?? plan?.issueDate ?? null,
    maturityDate: i.maturityDate ?? plan?.maturityDate ?? null,
    interestRate: i.interestRate ?? plan?.interestRate ?? null,
    coverageRatio: i.coverageRatio ?? plan?.coverageRatio ?? null,
    owner: i.owner ?? plan?.owner ?? (actor.kind === 'human' ? actorId : null),
  };
  const draft = normalizeDebtInput({ ...merged, outstandingBalance: merged.originalAmount, rateType: 'fixed', status: 'active' });
  for (const e of validateDebt(draft, ctx.store.read('people'))) if (e.field !== 'outstandingBalance') errors.push(e);
  if (draft.interestRate == null) errors.push({ field: 'interestRate', message: 'a coupon rate is required to generate the repayment schedule' });
  else if (draft.interestRate === 0) errors.push({ field: 'interestRate', message: 'coupon rate must be above 0 for a generated schedule' });
  if (!FREQUENCIES[i.frequency]) errors.push({ field: 'frequency', message: 'payment frequency must be semiannual or annual' });
  if (!DEBT_TYPES.includes(draft.debtType)) errors.push({ field: 'debtType', message: `debt type must be one of ${DEBT_TYPES.join(', ')}` });
  if (errors.length) reject(ctx, actorId, 'issue', i.debtId, 'Issuance not recorded', errors);

  const debtId = plan?.id ?? nextId(ctx.store.read('debts'), 'do');
  const schedule = generateSchedule({ parAmount: draft.originalAmount, interestRate: draft.interestRate, issueDate: draft.issueDate, finalMaturity: draft.maturityDate, frequency: i.frequency }, `${debtId}-l`);
  const scheduled = round2(schedule.reduce((t, l) => t + l.principalDue, 0));
  if (!schedule.length || scheduled !== draft.originalAmount) {
    const message = `Repayment schedule not generated for ${draft.name}: ${schedule.length} payment date(s), ${formatMoney(scheduled)} of ${formatMoney(draft.originalAmount)} scheduled. Nothing was changed.`;
    logAudit(ctx, actorId, { action: 'issue', recordType: LIFECYCLE_RECORD, recordId: plan?.id ?? null, outcome: 'failed', summary: message });
    throw new DebtBookError('schedule-not-generated', message);
  }
  const at = ctx.now().toISOString();
  const debt = { ...(plan ?? { createdAt: at, version: 0 }), id: debtId, ...draft, schedule, version: (plan?.version ?? 0) + 1, updatedAt: at };
  delete debt.sample;
  const total = sumAll(schedule);
  const event = {
    kind: 'issue',
    fromStage: plan ? 'draft' : null,
    toStage: 'active',
    summary: `issued ${formatMoney(debt.originalAmount)} at ${debt.interestRate}% on ${debt.issueDate}; ${schedule.length} ${i.frequency} repayments generated (${formatMoney(total)} in total), final ${debt.maturityDate}`,
    details: { parAmount: debt.originalAmount, interestRate: debt.interestRate, frequency: i.frequency, payments: schedule.length, totalDebtService: total },
  };
  const debtAudit = plan
    ? { action: 'update', recordType: 'Debt', summary: `Issued planned debt ${debt.name}: status draft to active, outstanding ${formatMoney(debt.outstandingBalance)}, ${schedule.length} repayments scheduled`, before: { status: plan.status, outstandingBalance: plan.outstandingBalance, interestRate: plan.interestRate, scheduleLines: plan.schedule.length }, after: { status: debt.status, outstandingBalance: debt.outstandingBalance, interestRate: debt.interestRate, scheduleLines: schedule.length } }
    : { action: 'create', recordType: 'Debt', summary: `Created debt record ${debt.name} as issued, with ${schedule.length} repayments scheduled`, before: null, after: { name: debt.name, debtType: debt.debtType, originalAmount: debt.originalAmount, status: debt.status, scheduleLines: schedule.length } };
  const record = commit(ctx, actorId, { debt, before: plan, event, debtAudit });
  return { debt, event: record };
}

/**
 * Adds one repayment line to an active debt. Checks: a real future date inside the term and not already used, dollar
 * amounts, and that the unpaid scheduled principal after the change is not more than the outstanding balance.
 */
export function scheduleRepayment(ctx, actorId, input) {
  const debtId = str(input?.debtId);
  authorize(ctx, actorId, 'lifecycle.manage', { action: 'schedule', recordType: LIFECYCLE_RECORD, recordId: debtId });
  const debt = load(ctx, actorId, debtId, 'schedule');
  const line = { dueDate: str(input.dueDate), principalDue: num(input.principalDue) ?? 0, interestDue: num(input.interestDue) ?? 0 };
  const errors = [];
  const add = (field, message) => errors.push({ field, message });
  const today = localDay(ctx.now());
  if (debt.status !== 'active') add('debtId', `${debt.name} is ${debt.status}; repayments can be scheduled only on an active debt${debt.status === 'draft' ? ' (record its issuance first)' : ''}`);
  if (!isIsoDate(line.dueDate)) add('dueDate', 'due date must be a real date (YYYY-MM-DD)');
  else {
    if (line.dueDate <= today) add('dueDate', `due date ${line.dueDate} must be after today (${today})`);
    if (line.dueDate < debt.issueDate || line.dueDate > debt.maturityDate) add('dueDate', `due date ${line.dueDate} is outside the debt's term (${debt.issueDate} to ${debt.maturityDate})`);
    if (debt.schedule.some((l) => l.dueDate === line.dueDate)) add('dueDate', `a repayment is already scheduled on ${line.dueDate}; change that line instead`);
  }
  if (!isMoney(line.principalDue)) add('principalDue', 'principal must be a dollar amount of zero or more (at most 2 decimals)');
  if (!isMoney(line.interestDue)) add('interestDue', 'interest must be a dollar amount of zero or more (at most 2 decimals)');
  if (isMoney(line.principalDue) && isMoney(line.interestDue) && line.principalDue + line.interestDue === 0) add('principalDue', 'a repayment of zero is not a repayment');
  const room = round2(debt.outstandingBalance - unpaidPrincipal(debt));
  if (isMoney(line.principalDue) && line.principalDue > room) add('principalDue', `principal ${formatMoney(line.principalDue)} is more than the ${formatMoney(room)} still unscheduled (outstanding ${formatMoney(debt.outstandingBalance)} less ${formatMoney(unpaidPrincipal(debt))} already scheduled)`);
  if (errors.length) reject(ctx, actorId, 'schedule', debt.id, 'Repayment not scheduled', errors);

  const newLine = { id: `${debt.id}-r${String(debt.schedule.length + 1).padStart(3, '0')}-${line.dueDate}`, ...line, status: 'upcoming' };
  const schedule = [...debt.schedule, newLine].sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const next = { ...debt, schedule, version: debt.version + 1, updatedAt: ctx.now().toISOString() };
  const event = {
    kind: 'schedule',
    fromStage: debt.status,
    toStage: debt.status,
    summary: `repayment scheduled ${line.dueDate}: ${formatMoney(line.principalDue)} principal + ${formatMoney(line.interestDue)} interest; unscheduled principal now ${formatMoney(round2(room - line.principalDue))}`,
    details: { line: newLine },
  };
  const debtAudit = { action: 'update', recordType: 'Payment schedule', summary: `Payment schedule for ${debt.name}: ${debt.schedule.length} line(s), ${formatMoney(sumAll(debt.schedule))} to ${schedule.length} line(s), ${formatMoney(sumAll(schedule))}`, before: debt.schedule, after: schedule };
  const record = commit(ctx, actorId, { debt: next, before: debt, event, debtAudit });
  return { debt: next, line: newLine, event: record, unscheduledPrincipal: round2(room - line.principalDue) };
}

/** Moves a debt to its next stage when the record supports it: paid off needs a zero balance and nothing unpaid. */
export function advanceStage(ctx, actorId, input) {
  const debtId = str(input?.debtId);
  const to = str(input?.to);
  const reason = str(input?.reason);
  authorize(ctx, actorId, 'lifecycle.manage', { action: 'stage', recordType: LIFECYCLE_RECORD, recordId: debtId });
  const debt = load(ctx, actorId, debtId, 'stage');
  const errors = [];
  if (!LIFECYCLE_STAGES.includes(to)) errors.push({ field: 'to', message: `stage must be one of ${LIFECYCLE_STAGES.join(', ')}` });
  else if (!STAGE_MOVES[debt.status]?.includes(to)) errors.push({ field: 'to', message: `${debt.name} cannot move from ${debt.status} to ${to}${debt.status === 'draft' && to === 'active' ? ' here; record its issuance so the schedule is generated with it' : ''}` });
  else if (to === 'paid off') {
    if (debt.outstandingBalance !== 0) errors.push({ field: 'to', message: `${debt.name} still has ${formatMoney(debt.outstandingBalance)} outstanding` });
    if (unpaid(debt).length) errors.push({ field: 'to', message: `${debt.name} has ${unpaid(debt).length} unpaid scheduled repayment(s)` });
  }
  if (!reason || reason.length < 5) errors.push({ field: 'reason', message: 'give a reason of at least 5 characters for the audit history' });
  if (errors.length) reject(ctx, actorId, 'stage', debt.id, 'Stage not changed', errors);
  const next = { ...debt, status: to, version: debt.version + 1, updatedAt: ctx.now().toISOString() };
  const event = { kind: 'stage', fromStage: debt.status, toStage: to, summary: `stage ${debt.status} to ${to}: ${reason}`, details: { reason } };
  const debtAudit = { action: 'update', recordType: 'Debt', summary: `Updated status on ${debt.name}`, before: { status: debt.status }, after: { status: to } };
  const record = commit(ctx, actorId, { debt: next, before: debt, event, debtAudit });
  return { debt: next, event: record };
}

/** Works out one debt's lifecycle from its record, its lifecycle events and the audit trail. Pure; throws on a broken record. */
export function trackLifecycle(debt, events, audit, asOf) {
  if (!debt || !LIFECYCLE_STAGES.includes(debt.status) || !Array.isArray(debt.schedule)) throw new Error(`record ${debt?.id ?? '(unknown)'} has no readable stage or schedule`);
  const mine = events.filter((e) => e.debtId === debt.id).sort((a, b) => a.at.localeCompare(b.at) || a.id.localeCompare(b.id));
  const auditIds = new Set(audit.map((e) => e.id));
  const issues = [];
  const owed = unpaidPrincipal(debt);
  if (debt.status === 'draft' && (debt.outstandingBalance > 0 || debt.schedule.length)) issues.push(`planned (draft) but has ${formatMoney(debt.outstandingBalance)} outstanding and ${debt.schedule.length} scheduled line(s)`);
  if (debt.status === 'active' && debt.outstandingBalance > 0 && !unpaid(debt).length) issues.push(`${formatMoney(debt.outstandingBalance)} outstanding with no repayment scheduled`);
  if (owed > debt.outstandingBalance) issues.push(`unpaid scheduled principal ${formatMoney(owed)} is more than the ${formatMoney(debt.outstandingBalance)} outstanding`);
  if (debt.status === 'active' && debt.maturityDate < asOf && debt.outstandingBalance > 0) issues.push(`final maturity ${debt.maturityDate} has passed with ${formatMoney(debt.outstandingBalance)} still outstanding`);
  if ((debt.status === 'paid off' || debt.status === 'closed') && (debt.outstandingBalance > 0 || unpaid(debt).length)) issues.push(`marked ${debt.status} but ${formatMoney(debt.outstandingBalance)} is outstanding and ${unpaid(debt).length} repayment(s) are unpaid`);
  const last = mine.at(-1);
  if (last && last.toStage !== debt.status) issues.push(`stage is ${debt.status} but the last lifecycle event left it ${last.toStage}: the stage was changed outside lifecycle management`);
  for (const e of mine) if (!e.auditId || !auditIds.has(e.auditId)) issues.push(`lifecycle event ${e.id} has no audit entry`);
  const history = audit
    .filter((e) => e.recordId === debt.id && e.recordType !== LIFECYCLE_RECORD)
    .map((e) => ({ at: e.at, source: 'audit', kind: e.action, summary: e.summary, outcome: e.outcome, actorName: e.actorName }));
  const timeline = [
    ...(debt.sample ? [{ at: null, source: 'sample', kind: 'on record', summary: `sample record, issued ${debt.issueDate}; recorded before lifecycle management`, outcome: 'ok' }] : []),
    ...mine.map((e) => ({ at: e.at, source: 'lifecycle', kind: e.kind, summary: e.summary, outcome: 'ok', eventId: e.id, auditId: e.auditId })),
    ...history,
  ].sort((a, b) => (a.at ?? '').localeCompare(b.at ?? ''));
  const paid = debt.schedule.filter((l) => l.status === 'paid');
  return {
    debtId: debt.id,
    name: debt.name,
    stage: debt.status,
    nextStages: STAGE_MOVES[debt.status],
    canIssue: debt.status === 'draft',
    status: issues.length ? 'needs attention' : 'tracked',
    issues,
    events: mine,
    timeline,
    position: {
      outstanding: debt.outstandingBalance,
      unpaidPrincipal: owed,
      unscheduledPrincipal: round2(debt.outstandingBalance - owed),
      linesPaid: paid.length,
      linesUnpaid: unpaid(debt).length,
      nextDue: unpaid(debt).sort((a, b) => a.dueDate.localeCompare(b.dueDate))[0] ?? null,
    },
  };
}

export function getLifecycle(ctx, actorId, debtId) {
  authorize(ctx, actorId, 'lifecycle.view', { action: 'view', recordType: LIFECYCLE_RECORD, recordId: debtId ?? null });
  const debt = load(ctx, actorId, debtId, 'view');
  return trackLifecycle(debt, ctx.store.read('lifecycleEvents'), ctx.store.read('audit'), localDay(ctx.now()));
}

/**
 * All debts by stage. A record whose lifecycle cannot be worked out is reported as a tracking failure and audited;
 * the board still shows every other debt. `track` can be swapped to exercise that path.
 */
export function lifecycleBoard(ctx, actorId, { track = trackLifecycle } = {}) {
  authorize(ctx, actorId, 'lifecycle.view', { action: 'view', recordType: LIFECYCLE_RECORD });
  const events = ctx.store.read('lifecycleEvents');
  const audit = ctx.store.read('audit');
  const asOf = localDay(ctx.now());
  const rows = ctx.store.read('debts').map((d) => {
    try {
      return track(d, events, audit, asOf);
    } catch (err) {
      const message = `Lifecycle tracking failed for ${d?.name ?? d?.id}: ${err.message}. It is shown here as untracked until the record is fixed.`;
      logAudit(ctx, actorId, { action: 'view', recordType: LIFECYCLE_RECORD, recordId: d?.id ?? null, outcome: 'failed', summary: message });
      return { debtId: d?.id ?? null, name: d?.name ?? '(unnamed)', stage: d?.status ?? 'unknown', status: 'tracking failed', issues: [message], events: [], timeline: [], nextStages: [], canIssue: false, position: null };
    }
  });
  const byStage = Object.fromEntries([...LIFECYCLE_STAGES, 'unknown'].map((s) => [s, rows.filter((r) => r.stage === s).length]));
  return { asOf, rows, byStage, attention: rows.filter((r) => r.status !== 'tracked').length };
}
