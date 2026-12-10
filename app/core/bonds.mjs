// STORY-013 — Municipal bond issuances, payment schedules and disclosures (REQ-009).
//
//   issueBond           Enter an issuance: validates it, creates the bond and its debt record, and generates the
//                       debt-service schedule (level principal, interest on the declining balance).
//   processDuePayments  The automation: for every scheduled bond payment that is due, produces the financial report
//                       entry and an EMMA-style continuing-disclosure reminder. Idempotent: ids are keyed on the payment
//                       line, so running it twice creates nothing new.
//   recordPayment       Records a payment against a schedule line.
// Every issuance and payment activity is written together with its audit entry, in one all-or-nothing write.

import { ValidationError, NotFoundError, DebtBookError } from './errors.mjs';
import { authorize, auditBatch, logAudit } from './context.mjs';
import { nextId } from './store.mjs';
import { addMonths, addDays, isIsoDate, isMoney, localDay, round2, formatMoney } from './util.mjs';

export const FREQUENCIES = { semiannual: 6, annual: 12 };
export const EMMA_DAYS = 10;

const blank = (v) => v == null || (typeof v === 'string' && v.trim() === '');
const num = (v) => (blank(v) ? null : typeof v === 'number' ? v : Number(String(v).replace(/[$,%\s]/g, '')));
const str = (v) => (blank(v) ? null : String(v).trim());

export function normalizeIssuance(i) {
  return {
    seriesName: str(i.seriesName),
    name: str(i.name),
    parAmount: num(i.parAmount),
    interestRate: num(i.interestRate),
    issueDate: str(i.issueDate),
    finalMaturity: str(i.finalMaturity),
    frequency: str(i.frequency) ?? 'semiannual',
    coverageRatio: num(i.coverageRatio),
    owner: str(i.owner),
  };
}

export function validateIssuance(b, existingBonds = []) {
  const e = [];
  const add = (field, message) => e.push({ field, message });
  if (!b.seriesName) add('seriesName', 'series name is required');
  else if (b.seriesName.length > 80) add('seriesName', 'series name must be 80 characters or fewer');
  else if (existingBonds.some((x) => x.seriesName.toLowerCase() === b.seriesName.toLowerCase())) add('seriesName', `a bond series named "${b.seriesName}" already exists`);
  if (b.parAmount == null) add('parAmount', 'par amount is required');
  else if (!isMoney(b.parAmount) || b.parAmount <= 0) add('parAmount', 'par amount must be a positive dollar amount (at most 2 decimals)');
  else if (b.parAmount > 5_000_000_000) add('parAmount', 'par amount over $5,000,000,000 is outside TxDOT issuance limits');
  if (b.interestRate == null) add('interestRate', 'interest rate is required');
  else if (!(Number.isFinite(b.interestRate) && b.interestRate > 0 && b.interestRate <= 15)) add('interestRate', 'interest rate must be a percentage above 0 and at most 15');
  if (!isIsoDate(b.issueDate)) add('issueDate', 'issue date must be a real date (YYYY-MM-DD)');
  if (!isIsoDate(b.finalMaturity)) add('finalMaturity', 'final maturity must be a real date (YYYY-MM-DD)');
  else if (isIsoDate(b.issueDate)) {
    if (b.finalMaturity <= b.issueDate) add('finalMaturity', 'final maturity must be after the issue date');
    else if (b.finalMaturity > addMonths(b.issueDate, 40 * 12)) add('finalMaturity', 'final maturity cannot be more than 40 years after issue');
    else if (FREQUENCIES[b.frequency] && b.finalMaturity < addMonths(b.issueDate, FREQUENCIES[b.frequency])) add('finalMaturity', `final maturity must be at least one ${b.frequency} period after issue`);
  }
  if (!FREQUENCIES[b.frequency]) add('frequency', 'payment frequency must be semiannual or annual');
  if (b.coverageRatio != null && !(Number.isFinite(b.coverageRatio) && b.coverageRatio > 0)) add('coverageRatio', 'coverage ratio must be a number above 0');
  return e;
}

/**
 * The debt-service schedule. Payment dates step back from final maturity by the period, so the last payment is on the
 * maturity date. Principal is level (the last line takes the rounding remainder); interest runs on the declining balance.
 */
export function generateSchedule({ parAmount, interestRate, issueDate, finalMaturity, frequency }, idPrefix) {
  const months = FREQUENCIES[frequency];
  const dates = [];
  for (let k = 0; ; k += 1) {
    const d = addMonths(finalMaturity, -k * months);
    if (d <= issueDate) break;
    dates.unshift(d);
  }
  const n = dates.length;
  const level = Math.floor((parAmount / n) * 100) / 100;
  let balance = parAmount;
  return dates.map((dueDate, i) => {
    const principalDue = i === n - 1 ? round2(balance) : level;
    const interestDue = round2((balance * interestRate) / 100 * (months / 12));
    balance = round2(balance - principalDue);
    return { id: `${idPrefix}-${String(i + 1).padStart(3, '0')}`, dueDate, principalDue, interestDue, status: 'upcoming' };
  });
}

export function issueBond(ctx, actorId, input) {
  const actor = authorize(ctx, actorId, 'bond.write', { action: 'create', recordType: 'Bond issuance' });
  const b = normalizeIssuance(input);
  const bonds = ctx.store.read('bonds');
  const errors = validateIssuance(b, bonds);
  if (errors.length) {
    logAudit(ctx, actorId, { action: 'create', recordType: 'Bond issuance', outcome: 'rejected', summary: `Rejected: ${errors.map((x) => x.message).join('; ')}. Nothing was saved.`, details: { errors } });
    throw new ValidationError('Bond issuance not saved', errors);
  }
  const debtId = nextId(ctx.store.read('debts'), 'do');
  const bondId = nextId(bonds, 'bi');
  const schedule = generateSchedule(b, `${bondId}-l`);
  const scheduled = round2(schedule.reduce((t, l) => t + l.principalDue, 0));
  if (!schedule.length || scheduled !== b.parAmount) {
    const message = `Payment schedule not generated for ${b.seriesName}: ${schedule.length} payment date(s), ${formatMoney(scheduled)} of ${formatMoney(b.parAmount)} principal scheduled. Nothing was saved.`;
    logAudit(ctx, actorId, { action: 'create', recordType: 'Bond issuance', outcome: 'failed', summary: message });
    throw new DebtBookError('schedule-not-generated', message);
  }
  const at = ctx.now().toISOString();
  const debt = {
    id: debtId,
    name: b.name ?? `Bonds, ${b.seriesName}`,
    debtType: 'bond',
    originalAmount: b.parAmount,
    outstandingBalance: b.parAmount,
    issueDate: b.issueDate,
    maturityDate: b.finalMaturity,
    interestRate: b.interestRate,
    rateType: 'fixed',
    coverageRatio: b.coverageRatio,
    status: 'active',
    owner: b.owner ?? (actor.kind === 'human' ? actorId : null),
    schedule,
    version: 1,
    createdAt: at,
    updatedAt: at,
  };
  const bond = { id: bondId, debtId, seriesName: b.seriesName, parAmount: b.parAmount, issueDate: b.issueDate, interestRate: b.interestRate, finalMaturity: b.finalMaturity, frequency: b.frequency, createdAt: at };
  const total = round2(schedule.reduce((t, l) => t + l.principalDue + l.interestDue, 0));
  const batch = auditBatch(ctx, actorId);
  batch.add({ action: 'create', recordType: 'Bond issuance', recordId: bondId, summary: `Entered bond issuance ${b.seriesName}: ${formatMoney(b.parAmount)} at ${b.interestRate}%, ${b.issueDate} to ${b.finalMaturity}`, after: bond });
  batch.add({ action: 'create', recordType: 'Payment schedule', recordId: debtId, summary: `Generated ${schedule.length} ${b.frequency} debt-service payments for ${b.seriesName}, ${formatMoney(total)} in total; first due ${schedule[0].dueDate}`, before: null, after: schedule });
  ctx.store.write([{ collection: 'debts', record: debt }, { collection: 'bonds', record: bond }, ...batch.ops]);
  return { bond, debt };
}

/**
 * The due-payment automation. For each unpaid bond payment line due on or before `asOf` that has not been reported yet:
 * a financial report entry (the debt-service payment with its accounting lines) and an EMMA-style continuing-disclosure
 * reminder to the active disclosure officer. A reminder with nobody to send to is recorded as NOT SENT and audited as a failure.
 */
export function processDuePayments(ctx, actorId, { asOf = null } = {}) {
  authorize(ctx, actorId, 'bond.process-due', { action: 'report', recordType: 'Financial report' });
  const day = asOf ?? localDay(ctx.now());
  if (!isIsoDate(day)) throw new ValidationError('Due-payment run not started', [{ field: 'asOf', message: 'as-of date must be a real date (YYYY-MM-DD)' }]);
  const at = ctx.now().toISOString();
  const bonds = ctx.store.read('bonds');
  const debts = ctx.store.read('debts');
  const done = new Set(ctx.store.read('financialReports').map((r) => r.id));
  const officer = ctx.store.read('people').find((p) => p.role === 'disclosure officer' && p.active);
  const batch = auditBatch(ctx, actorId);
  const ops = [];
  const processed = [];
  let alreadyReported = 0;
  for (const bond of bonds) {
    const debt = debts.find((d) => d.id === bond.debtId);
    if (!debt) continue;
    for (const line of debt.schedule) {
      if (line.status === 'paid' || line.dueDate > day) continue;
      const reportId = `fr-${line.id}`;
      if (done.has(reportId)) {
        alreadyReported += 1;
        continue;
      }
      const total = round2(line.principalDue + line.interestDue);
      const report = {
        id: reportId,
        kind: 'Debt-service payment report',
        debtId: debt.id,
        bondId: bond.id,
        lineId: line.id,
        seriesName: bond.seriesName,
        dueDate: line.dueDate,
        principal: line.principalDue,
        interest: line.interestDue,
        total,
        accountingLines: [
          { account: 'Bonds payable (principal)', debit: line.principalDue, credit: 0 },
          { account: 'Interest expense', debit: line.interestDue, credit: 0 },
          { account: 'Cash — debt service fund', debit: 0, credit: total },
        ],
        generatedAt: at,
        generatedBy: actorId,
      };
      const reminder = {
        id: `dr-${line.id}`,
        kind: 'EMMA continuing-disclosure reminder',
        debtId: debt.id,
        bondId: bond.id,
        lineId: line.id,
        recipient: officer?.id ?? null,
        recipientName: officer?.display_name ?? null,
        message: `${bond.seriesName}: debt-service payment of ${formatMoney(total)} due ${line.dueDate}. Confirm it was made and post any required continuing-disclosure notice to EMMA (MSRB) by ${addDays(line.dueDate, EMMA_DAYS)}.`,
        respondBy: addDays(line.dueDate, EMMA_DAYS),
        status: officer ? 'sent' : 'not sent',
        sentAt: officer ? at : null,
        channel: 'in-app (working in the demo; no email leaves the workspace)',
      };
      ops.push({ collection: 'financialReports', record: report }, { collection: 'reminders', record: reminder });
      batch.add({ action: 'report', recordType: 'Financial report', recordId: reportId, summary: `Payment due ${line.dueDate} on ${bond.seriesName}: financial report produced automatically (${formatMoney(line.principalDue)} principal, ${formatMoney(line.interestDue)} interest)`, after: { total, lineId: line.id } });
      batch.add(officer
        ? { action: 'remind', recordType: 'Disclosure reminder', recordId: reminder.id, summary: `EMMA disclosure reminder sent to ${officer.display_name} (disclosure officer), respond by ${reminder.respondBy}`, after: { recipient: officer.id } }
        : { action: 'remind', recordType: 'Disclosure reminder', recordId: reminder.id, outcome: 'failed', summary: `Disclosure reminder NOT sent for ${bond.seriesName} payment due ${line.dueDate}: there is no active disclosure officer to receive it. Assign one and run again.` });
      processed.push({ report, reminder });
    }
  }
  batch.add({ action: 'report', recordType: 'Financial report', recordId: `due-run-${day}`, outcome: processed.some((p) => p.reminder.status !== 'sent') ? 'failed' : 'ok', summary: `Due-payment run as of ${day}: ${processed.length} new payment(s) reported, ${alreadyReported} already reported earlier`, details: { asOf: day } });
  ctx.store.write([...ops, ...batch.ops]);
  return { asOf: day, processed, alreadyReported };
}

export function recordPayment(ctx, actorId, { debtId, lineId, paidOn, amount }) {
  authorize(ctx, actorId, 'payment.record', { action: 'create', recordType: 'Payment', recordId: lineId });
  const debt = ctx.store.get('debts', debtId);
  const line = debt?.schedule.find((l) => l.id === lineId);
  if (!line) {
    logAudit(ctx, actorId, { action: 'create', recordType: 'Payment', recordId: lineId, outcome: 'rejected', summary: `Rejected: there is no payment line ${lineId} on ${debtId}.` });
    throw new NotFoundError(`There is no payment line ${lineId} on ${debtId}.`);
  }
  const amt = num(amount);
  const due = round2(line.principalDue + line.interestDue);
  const errors = [];
  if (line.status === 'paid') errors.push({ field: 'lineId', message: `the ${line.dueDate} payment is already recorded as paid` });
  if (!isIsoDate(paidOn)) errors.push({ field: 'paidOn', message: 'paid-on date must be a real date (YYYY-MM-DD)' });
  if (amt !== due) errors.push({ field: 'amount', message: `amount must equal the ${formatMoney(due)} due` });
  if (errors.length) {
    logAudit(ctx, actorId, { action: 'create', recordType: 'Payment', recordId: lineId, outcome: 'rejected', summary: `Rejected: ${errors.map((x) => x.message).join('; ')}.`, details: { errors } });
    throw new ValidationError('Payment not recorded', errors);
  }
  const status = paidOn > line.dueDate ? 'late' : 'paid';
  const nextLine = { ...line, status, paidOn };
  const next = {
    ...debt,
    schedule: debt.schedule.map((l) => (l.id === lineId ? nextLine : l)),
    outstandingBalance: round2(debt.outstandingBalance - line.principalDue),
    version: debt.version + 1,
    updatedAt: ctx.now().toISOString(),
  };
  const payment = { id: nextId(ctx.store.read('payments'), 'pay-', 4), debtId, lineId, paidOn, amount: amt, recordedBy: actorId, recordedAt: ctx.now().toISOString() };
  const batch = auditBatch(ctx, actorId);
  batch.add({ action: 'create', recordType: 'Payment', recordId: payment.id, summary: `Recorded ${formatMoney(amt)} paid on ${paidOn} against the ${line.dueDate} line of ${debt.name}${status === 'late' ? ' (late)' : ''}`, before: { status: line.status, outstandingBalance: debt.outstandingBalance }, after: { status, outstandingBalance: next.outstandingBalance } });
  ctx.store.write([{ collection: 'debts', record: next }, { collection: 'payments', record: payment }, ...batch.ops]);
  return { payment, debt: next };
}

