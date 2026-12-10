// STORY-001 — Create and manage debt records (REQ-001, REQ-008).
// Create, validate, update the record and its payment schedule. Every change is written together with an
// append-only audit entry (who, when, what, before and after). Rejected and refused attempts are audited too.

import { ValidationError, NotFoundError } from './errors.mjs';
import { authorize, auditBatch, logAudit } from './context.mjs';
import { nextId } from './store.mjs';
import { isIsoDate, isMoney, round2, formatMoney } from './util.mjs';

export const DEBT_TYPES = ['bond', 'note', 'loan', 'other'];
export const DEBT_STATUSES = ['draft', 'active', 'paid off', 'closed'];
export const RATE_TYPES = ['fixed', 'variable'];
export const LINE_STATUSES = ['upcoming', 'paid', 'late'];

const blank = (v) => v == null || (typeof v === 'string' && v.trim() === '');
const num = (v) => (blank(v) ? null : typeof v === 'number' ? v : Number(String(v).replace(/[$,\s]/g, '')));
const str = (v) => (blank(v) ? null : String(v).trim());

/** Turns form values (strings, blanks) into the record's types. Blank becomes null; validation decides if null is allowed. */
export function normalizeDebtInput(input) {
  return {
    name: str(input.name),
    debtType: str(input.debtType),
    originalAmount: num(input.originalAmount),
    outstandingBalance: num(input.outstandingBalance),
    issueDate: str(input.issueDate),
    maturityDate: str(input.maturityDate),
    interestRate: num(input.interestRate),
    rateType: str(input.rateType),
    coverageRatio: num(input.coverageRatio),
    status: str(input.status) ?? 'active',
    owner: str(input.owner),
  };
}

export function validateDebt(d, people = null) {
  const e = [];
  const add = (field, message) => e.push({ field, message });
  if (!d.name) add('name', 'name is required');
  else if (d.name.length > 120) add('name', 'name must be 120 characters or fewer');
  if (!DEBT_TYPES.includes(d.debtType)) add('debtType', `debt type must be one of ${DEBT_TYPES.join(', ')}`);
  if (d.originalAmount == null) add('originalAmount', 'original amount is required');
  else if (!isMoney(d.originalAmount) || d.originalAmount <= 0) add('originalAmount', 'original amount must be a positive dollar amount (at most 2 decimals)');
  if (d.outstandingBalance == null) add('outstandingBalance', 'outstanding balance is required');
  else if (!isMoney(d.outstandingBalance)) add('outstandingBalance', 'outstanding balance must be a dollar amount of zero or more (at most 2 decimals)');
  else if (isMoney(d.originalAmount) && d.outstandingBalance > d.originalAmount) add('outstandingBalance', 'outstanding balance cannot be more than the original amount');
  if (!isIsoDate(d.issueDate)) add('issueDate', 'issue date must be a real date (YYYY-MM-DD)');
  if (!isIsoDate(d.maturityDate)) add('maturityDate', 'maturity date must be a real date (YYYY-MM-DD)');
  else if (isIsoDate(d.issueDate) && d.maturityDate <= d.issueDate) add('maturityDate', 'maturity date must be after the issue date');
  if (d.interestRate != null && !(Number.isFinite(d.interestRate) && d.interestRate >= 0 && d.interestRate <= 25)) add('interestRate', 'interest rate must be a percentage from 0 to 25');
  if (d.rateType != null && !RATE_TYPES.includes(d.rateType)) add('rateType', `rate type must be ${RATE_TYPES.join(' or ')}`);
  if (d.coverageRatio != null && !(Number.isFinite(d.coverageRatio) && d.coverageRatio > 0 && d.coverageRatio <= 100)) add('coverageRatio', 'coverage ratio must be a number above 0 (for example 2.5 for 2.5x)');
  if (!DEBT_STATUSES.includes(d.status)) add('status', `status must be one of ${DEBT_STATUSES.join(', ')}`);
  if (people) {
    const owner = people.find((p) => p.id === d.owner);
    if (!d.owner) add('owner', 'an owner is required');
    else if (!owner) add('owner', `owner ${d.owner} is not a known person`);
    else if (!owner.active) add('owner', `owner ${owner.display_name} has a deactivated account`);
  }
  return e;
}

export function normalizeLine(l) {
  return { id: str(l.id), dueDate: str(l.dueDate), principalDue: num(l.principalDue) ?? 0, interestDue: num(l.interestDue) ?? 0, status: str(l.status) ?? 'upcoming' };
}

export function validateSchedule(lines, debt) {
  const e = [];
  const seen = new Set();
  let principal = 0;
  lines.forEach((l, i) => {
    const n = `line ${i + 1}`;
    if (!isIsoDate(l.dueDate)) e.push({ field: `schedule.${i}.dueDate`, message: `${n}: due date must be a real date (YYYY-MM-DD)` });
    else {
      if (l.dueDate < debt.issueDate || l.dueDate > debt.maturityDate) e.push({ field: `schedule.${i}.dueDate`, message: `${n}: due date ${l.dueDate} is outside the debt's term (${debt.issueDate} to ${debt.maturityDate})` });
      if (seen.has(l.dueDate)) e.push({ field: `schedule.${i}.dueDate`, message: `${n}: ${l.dueDate} appears twice; combine the two lines` });
      seen.add(l.dueDate);
    }
    if (!isMoney(l.principalDue)) e.push({ field: `schedule.${i}.principalDue`, message: `${n}: principal must be a dollar amount of zero or more` });
    if (!isMoney(l.interestDue)) e.push({ field: `schedule.${i}.interestDue`, message: `${n}: interest must be a dollar amount of zero or more` });
    if (isMoney(l.principalDue) && isMoney(l.interestDue) && l.principalDue + l.interestDue === 0) e.push({ field: `schedule.${i}`, message: `${n}: a payment of zero is not a payment` });
    if (!LINE_STATUSES.includes(l.status)) e.push({ field: `schedule.${i}.status`, message: `${n}: status must be one of ${LINE_STATUSES.join(', ')}` });
    if (isMoney(l.principalDue)) principal += l.principalDue;
  });
  if (round2(principal) > debt.originalAmount) e.push({ field: 'schedule', message: `scheduled principal ${formatMoney(principal)} is more than the original amount ${formatMoney(debt.originalAmount)}` });
  return e;
}

const summary = (d) => ({
  name: d.name,
  debtType: d.debtType,
  originalAmount: d.originalAmount,
  outstandingBalance: d.outstandingBalance,
  issueDate: d.issueDate,
  maturityDate: d.maturityDate,
  interestRate: d.interestRate,
  rateType: d.rateType,
  coverageRatio: d.coverageRatio,
  status: d.status,
  owner: d.owner,
});

export function listDebts(ctx) {
  return ctx.store.read('debts');
}

export function getDebt(ctx, id) {
  return ctx.store.get('debts', id);
}

export function createDebt(ctx, actorId, input) {
  authorize(ctx, actorId, 'debt.write', { action: 'create', recordType: 'Debt' });
  const d = normalizeDebtInput(input);
  const errors = validateDebt(d, ctx.store.read('people'));
  if (errors.length) {
    logAudit(ctx, actorId, { action: 'create', recordType: 'Debt', outcome: 'rejected', summary: `Rejected: ${errors.map((x) => x.message).join('; ')}. Nothing was saved.`, details: { errors } });
    throw new ValidationError('Debt record not saved', errors);
  }
  const at = ctx.now().toISOString();
  const record = { id: nextId(ctx.store.read('debts'), 'do'), ...d, schedule: [], version: 1, createdAt: at, updatedAt: at };
  const batch = auditBatch(ctx, actorId);
  batch.add({ action: 'create', recordType: 'Debt', recordId: record.id, summary: `Created debt record: ${record.name}`, before: null, after: summary(record) });
  ctx.store.write([{ collection: 'debts', record }, ...batch.ops]);
  return record;
}

function loadForChange(ctx, actorId, id, action) {
  const debt = getDebt(ctx, id);
  if (!debt) {
    logAudit(ctx, actorId, { action, recordType: 'Debt', recordId: id, outcome: 'rejected', summary: `Rejected: there is no debt record ${id}.` });
    throw new NotFoundError(`There is no debt record ${id}.`);
  }
  return debt;
}

/** Changes fields on an existing record. Only fields that really change are recorded in before/after. */
export function updateDebt(ctx, actorId, id, changes) {
  authorize(ctx, actorId, 'debt.write', { action: 'update', recordType: 'Debt', recordId: id });
  const debt = loadForChange(ctx, actorId, id, 'update');
  const next = { ...debt, ...Object.fromEntries(Object.entries(normalizeDebtInput({ ...summary(debt), ...changes })).filter(([k]) => k in changes)) };
  const errors = validateDebt(next, ctx.store.read('people'));
  if (errors.length) {
    logAudit(ctx, actorId, { action: 'update', recordType: 'Debt', recordId: id, outcome: 'rejected', summary: `Rejected: ${errors.map((x) => x.message).join('; ')}. Nothing was saved.`, details: { errors } });
    throw new ValidationError('Debt record not updated', errors);
  }
  const before = {};
  const after = {};
  for (const k of Object.keys(summary(debt))) if (debt[k] !== next[k]) { before[k] = debt[k]; after[k] = next[k]; }
  if (!Object.keys(after).length) return debt;
  next.version = debt.version + 1;
  next.updatedAt = ctx.now().toISOString();
  const batch = auditBatch(ctx, actorId);
  batch.add({ action: 'update', recordType: 'Debt', recordId: id, summary: `Updated ${Object.keys(after).join(', ')} on ${debt.name}`, before, after });
  ctx.store.write([{ collection: 'debts', record: next }, ...batch.ops]);
  return next;
}

/** Replaces the payment schedule. The audit entry carries the full schedule before and after. */
export function updatePaymentSchedule(ctx, actorId, id, lines) {
  authorize(ctx, actorId, 'debt.write', { action: 'update', recordType: 'Payment schedule', recordId: id });
  const debt = loadForChange(ctx, actorId, id, 'update');
  const normalized = (lines ?? []).map(normalizeLine).sort((a, b) => (a.dueDate ?? '').localeCompare(b.dueDate ?? ''));
  const errors = validateSchedule(normalized, debt);
  if (errors.length) {
    logAudit(ctx, actorId, { action: 'update', recordType: 'Payment schedule', recordId: id, outcome: 'rejected', summary: `Rejected: ${errors.map((x) => x.message).join('; ')}. The schedule was not changed.`, details: { errors } });
    throw new ValidationError('Payment schedule not saved', errors);
  }
  let n = 0;
  const schedule = normalized.map((l) => ({ ...l, id: l.id ?? `${id}-l${String((n += 1)).padStart(3, '0')}-${l.dueDate}` }));
  const next = { ...debt, schedule, version: debt.version + 1, updatedAt: ctx.now().toISOString() };
  const batch = auditBatch(ctx, actorId);
  const total = (s) => round2(s.reduce((t, l) => t + l.principalDue + l.interestDue, 0));
  batch.add({
    action: 'update',
    recordType: 'Payment schedule',
    recordId: id,
    summary: `Payment schedule for ${debt.name}: ${debt.schedule.length} line(s), ${formatMoney(total(debt.schedule))} to ${schedule.length} line(s), ${formatMoney(total(schedule))}`,
    before: debt.schedule,
    after: schedule,
  });
  ctx.store.write([{ collection: 'debts', record: next }, ...batch.ops]);
  return next;
}
