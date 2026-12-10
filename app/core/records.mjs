// STORY-014 — Debt record accuracy and audit preparation (REQ-010).
//
//   updateDebtRecord   Updates a debt record with checks beyond field validation: the edit must be made on the current
//                      version (a stale edit is refused, so one person cannot silently overwrite another), the result must
//                      be consistent with the record's schedule and status, and after saving the stored record is read back
//                      and compared with what was intended, and its audit entry is confirmed. Anything else is an error.
//   checkRecordAccuracy  Every debt record checked for inconsistencies (balance, schedule, status, maturity, owner).
//   prepareAuditPack   One action for the auditor: record accuracy, the change register (every create/update in the period
//                      with user, time, before and after), changes with no audit entry, payments reconciled to schedule
//                      lines, refused and rejected attempts, and a SHA-256 digest of the pack. A section that fails is named
//                      and the pack is marked incomplete; a store outage produces no pack and says so.
// Working in the demo on sample data.

import { ValidationError, DebtBookError, StoreUnavailableError } from './errors.mjs';
import { authorize, auditBatch, logAudit } from './context.mjs';
import { nextId } from './store.mjs';
import { updateDebt } from './debts.mjs';
import { COMPLIANCE_CHECKS } from './compliance.mjs';
import { sha256Hex } from './security.mjs';
import { isIsoDate, localDay, round2, formatMoney, stableJson } from './util.mjs';

export const AUDIT_PACK_RECORD = 'Audit preparation pack';
const EDITABLE = ['name', 'outstandingBalance', 'interestRate', 'rateType', 'coverageRatio', 'maturityDate', 'status', 'owner'];
const day = (iso) => (iso ? iso.slice(0, 10) : null);
const unpaidPrincipal = (d) => round2((d.schedule ?? []).filter((l) => l.status !== 'paid').reduce((t, l) => t + (l.principalDue ?? 0), 0));

/** Inconsistencies in one debt record (pure). Each is a sentence naming the record. */
export function recordIssues(d, { people = [], asOf, payments = [] } = {}) {
  const out = [];
  const n = `${d.id} (${d.name})`;
  if (d.outstandingBalance > d.originalAmount) out.push(`${n}: outstanding ${formatMoney(d.outstandingBalance)} is more than the original ${formatMoney(d.originalAmount)}`);
  const owed = unpaidPrincipal(d);
  if (owed > d.outstandingBalance) out.push(`${n}: unpaid scheduled principal ${formatMoney(owed)} is more than the ${formatMoney(d.outstandingBalance)} outstanding`);
  if (d.status === 'paid off' && d.outstandingBalance > 0) out.push(`${n}: marked paid off with ${formatMoney(d.outstandingBalance)} outstanding`);
  if (d.status === 'active' && d.outstandingBalance === 0) out.push(`${n}: active with nothing outstanding; should it be paid off?`);
  if (d.status === 'active' && asOf && d.maturityDate < asOf && d.outstandingBalance > 0) out.push(`${n}: matured ${d.maturityDate} with ${formatMoney(d.outstandingBalance)} still outstanding`);
  if (d.status !== 'draft' && d.interestRate == null) out.push(`${n}: no interest rate on an ${d.status} debt`);
  const owner = people.find((p) => p.id === d.owner);
  if (!owner) out.push(`${n}: owner ${d.owner ?? '(none)'} is not a known person`);
  else if (!owner.active) out.push(`${n}: owner ${owner.display_name} has a deactivated account`);
  for (const p of payments.filter((x) => x.debtId === d.id)) {
    const line = (d.schedule ?? []).find((l) => l.id === p.lineId);
    if (!line) out.push(`${n}: payment ${p.id} names schedule line ${p.lineId}, which does not exist`);
    else if (line.status !== 'paid') out.push(`${n}: payment ${p.id} was recorded but line ${line.dueDate} is still ${line.status}`);
    else if (round2(line.principalDue + line.interestDue) !== p.amount) out.push(`${n}: payment ${p.id} of ${formatMoney(p.amount)} does not match line ${line.dueDate} (${formatMoney(round2(line.principalDue + line.interestDue))})`);
  }
  return out;
}

export function checkRecordAccuracy(ctx, { asOf = null } = {}) {
  const people = ctx.store.read('people');
  const payments = ctx.store.read('payments');
  const at = asOf ?? localDay(ctx.now());
  const rows = ctx.store.read('debts').map((d) => ({ debtId: d.id, name: d.name, version: d.version, issues: recordIssues(d, { people, asOf: at, payments }) }));
  return { asOf: at, rows, accurate: rows.filter((r) => !r.issues.length).length, inaccurate: rows.filter((r) => r.issues.length).length };
}

/**
 * Updates a debt record. `expectedVersion` is the version the person was looking at. Field errors come from the
 * STORY-001 validation; this adds the version check, the consistency checks and the read-back.
 */
export function updateDebtRecord(ctx, actorId, id, changes, { expectedVersion } = {}) {
  authorize(ctx, actorId, 'debt.write', { action: 'update', recordType: 'Debt', recordId: id });
  const current = ctx.store.get('debts', id);
  const errors = [];
  const keys = Object.keys(changes ?? {});
  const unknown = keys.filter((k) => !EDITABLE.includes(k));
  if (unknown.length) errors.push({ field: unknown[0], message: `${unknown.join(', ')} cannot be changed here (original amount, issue date and type are fixed at issuance; the schedule has its own editor)` });
  if (current && expectedVersion != null && Number(expectedVersion) !== current.version) errors.push({ field: 'version', message: `${current.name} was changed by someone else since you opened it (you had version ${expectedVersion}, it is now version ${current.version}); reload it and make your change again` });
  if (current && !errors.length) {
    const preview = { ...current };
    for (const k of keys) preview[k] = changes[k] === '' ? null : ['outstandingBalance', 'interestRate', 'coverageRatio'].includes(k) && changes[k] != null ? Number(String(changes[k]).replace(/[$,%\s]/g, '')) : changes[k];
    if (Number.isFinite(preview.outstandingBalance)) {
      const owed = unpaidPrincipal(preview);
      if (owed > preview.outstandingBalance) errors.push({ field: 'outstandingBalance', message: `outstanding ${formatMoney(preview.outstandingBalance)} would be less than the ${formatMoney(owed)} of unpaid principal still scheduled; change the schedule first` });
      if (preview.status === 'paid off' && preview.outstandingBalance > 0) errors.push({ field: 'status', message: `cannot mark paid off with ${formatMoney(preview.outstandingBalance)} outstanding` });
    }
  }
  if (errors.length) {
    logAudit(ctx, actorId, { action: 'update', recordType: 'Debt', recordId: id, outcome: 'rejected', summary: `Rejected: ${errors.map((x) => x.message).join('; ')}. Nothing was saved.`, details: { errors } });
    throw new ValidationError('Debt record not updated', errors);
  }
  const before = current;
  const startedAt = ctx.now().toISOString();
  const saved = updateDebt(ctx, actorId, id, changes);
  if (saved === before || saved.version === before?.version) return { debt: saved, changed: [], verified: true, auditId: null };
  // Read back: the stored record must be exactly what was intended, and its audit entry must be there.
  const stored = ctx.store.get('debts', id);
  const changed = EDITABLE.filter((k) => before[k] !== stored[k]);
  const mismatch = EDITABLE.filter((k) => stored[k] !== saved[k]);
  const entry = ctx.store.read('audit').filter((e) => e.recordId === id && e.recordType === 'Debt' && e.action === 'update' && e.outcome === 'ok' && e.at >= startedAt).at(-1);
  // The entry written with this save: made since the save started, by this user, carrying every changed field's new value.
  const loggedAll = entry && entry.actorId === actorId && changed.every((k) => k in (entry.after ?? {}) && entry.after[k] === stored[k]);
  if (mismatch.length || !loggedAll) {
    const message = mismatch.length ? `The saved record of ${stored.name} does not match the change (${mismatch.join(', ')}); it has been flagged for correction.` : `The update to ${stored.name} has no complete audit entry; it has been flagged for correction.`;
    logAudit(ctx, actorId, { action: 'verify', recordType: 'Debt', recordId: id, outcome: 'failed', summary: message, details: { mismatch, changed } });
    throw new DebtBookError(mismatch.length ? 'record-mismatch' : 'update-not-logged', message);
  }
  return { debt: stored, changed, verified: true, auditId: entry.id, before: Object.fromEntries(changed.map((k) => [k, before[k]])), after: Object.fromEntries(changed.map((k) => [k, stored[k]])) };
}

/** The sections of an audit pack. Each gets the data and returns { title, status, rows, note }. */
export const AUDIT_PACK_SECTIONS = [
  { id: 'accuracy', title: 'Debt record accuracy', run: ({ data, period }) => {
    const rows = data.debts.map((d) => ({ debtId: d.id, name: d.name, version: d.version, issues: recordIssues(d, { people: data.people, asOf: period.end, payments: data.payments }) }));
    const bad = rows.filter((r) => r.issues.length);
    return { status: bad.length ? 'finding' : 'pass', note: `${rows.length - bad.length} of ${rows.length} records consistent`, rows };
  } },
  { id: 'changes', title: 'Change register (creates and updates in the period)', run: ({ inPeriod }) => {
    const rows = inPeriod.filter((e) => ['Debt', 'Payment schedule', 'Payment', 'Bond issuance', 'Debt lifecycle'].includes(e.recordType) && e.outcome === 'ok')
      .map((e) => ({ at: e.at, user: `${e.actorName} (${e.actorId}, ${e.actorRole ?? 'no role'})`, recordType: e.recordType, recordId: e.recordId, action: e.action, summary: e.summary, before: e.before, after: e.after, auditId: e.id }));
    return { status: 'pass', note: `${rows.length} change(s), each with user and timestamp`, rows };
  } },
  { id: 'unlogged', title: 'Changes with no audit entry', run: ({ audit, inPeriod, data, period }) => {
    const out = COMPLIANCE_CHECKS.find((c) => c.id === 'audit-trail').run({ audit, inPeriod, data, period });
    const rows = out.items.filter((i) => /^Debt |has no audit entry/.test(i));
    return { status: rows.length ? 'finding' : 'pass', note: rows.length ? `${rows.length} change(s) not logged` : 'every created or changed record has its audit entry', rows };
  } },
  { id: 'payments', title: 'Payments reconciled to schedule lines', run: ({ data, period }) => {
    const rows = data.debts.flatMap((d) => (d.schedule ?? []).filter((l) => l.status === 'paid' && l.dueDate >= period.start && l.dueDate <= period.end)
      .map((l) => { const p = data.payments.find((x) => x.lineId === l.id); return { debtId: d.id, dueDate: l.dueDate, due: round2(l.principalDue + l.interestDue), paid: p?.amount ?? null, paymentId: p?.id ?? null, match: p ? p.amount === round2(l.principalDue + l.interestDue) : d.sample ? 'sample history' : false }; }));
    const bad = rows.filter((r) => r.match === false);
    return { status: bad.length ? 'finding' : 'pass', note: `${rows.length} paid line(s) in the period${bad.length ? `, ${bad.length} without a matching payment record` : ''}`, rows };
  } },
  { id: 'attempts', title: 'Refused and rejected attempts', run: ({ inPeriod }) => {
    const rows = inPeriod.filter((e) => e.outcome === 'refused' || e.outcome === 'rejected').map((e) => ({ at: e.at, user: `${e.actorName} (${e.actorId})`, recordType: e.recordType, outcome: e.outcome, summary: e.summary }));
    return { status: 'pass', note: `${rows.length} attempt(s) that changed nothing`, rows };
  } },
];

export async function prepareAuditPack(ctx, actorId, { periodStart, periodEnd, sections = AUDIT_PACK_SECTIONS } = {}) {
  const actor = authorize(ctx, actorId, 'audit.prepare', { action: 'generate', recordType: AUDIT_PACK_RECORD });
  const errors = [];
  if (!isIsoDate(periodStart)) errors.push({ field: 'periodStart', message: 'period start must be a real date (YYYY-MM-DD)' });
  if (!isIsoDate(periodEnd)) errors.push({ field: 'periodEnd', message: 'period end must be a real date (YYYY-MM-DD)' });
  if (!errors.length && periodEnd < periodStart) errors.push({ field: 'periodEnd', message: 'period end must be on or after the period start' });
  if (errors.length) {
    logAudit(ctx, actorId, { action: 'generate', recordType: AUDIT_PACK_RECORD, outcome: 'rejected', summary: `Rejected: ${errors.map((e) => e.message).join('; ')}. No pack was produced.` });
    throw new ValidationError('Audit pack not produced', errors);
  }
  const period = { start: periodStart, end: periodEnd };
  let audit;
  let data;
  try {
    audit = ctx.store.read('audit');
    data = Object.fromEntries(['debts', 'people', 'payments', 'bonds', 'reports', 'assessments', 'financialReports', 'reminders', 'forecasts', 'complianceReports', 'analyticsRuns', 'scores', 'tieResolutions', 'forecastAnalyses', 'lifecycleEvents', 'trainingSessions', 'trainingNotices', 'knowledgeChecks', 'auditPacks'].map((c) => [c, ctx.store.read(c)]));
  } catch (err) {
    if (!(err instanceof StoreUnavailableError)) throw err;
    // The store is down: nothing can be read, so nothing is produced and nothing partial is saved. The failure cannot be
    // written to the audit trail either (it lives in the same store), so the message says so plainly.
    throw new DebtBookError('audit-prep-unavailable', `The debt book could not be read (${err.message}), so no audit pack was produced and nothing was saved. Try again when the data store is back; this attempt could not be logged because the audit trail is in the same store.`);
  }
  const inPeriod = audit.filter((e) => day(e.at) >= periodStart && day(e.at) <= periodEnd);
  const results = sections.map((s) => {
    try {
      const out = s.run({ audit, inPeriod, data, period });
      if (!out?.status) throw new Error('the section returned nothing');
      return { id: s.id, title: s.title, ...out };
    } catch (err) {
      return { id: s.id, title: s.title, status: 'failed', note: `This section could not be produced: ${err.message}`, rows: [] };
    }
  });
  const failed = results.filter((r) => r.status === 'failed');
  const status = failed.length ? 'incomplete' : results.some((r) => r.status === 'finding') ? 'findings' : 'ready';
  const at = ctx.now().toISOString();
  const body = { periodStart, periodEnd, sections: results };
  const pack = {
    id: nextId(data.auditPacks, 'ap-', 4),
    title: `Audit preparation pack, ${periodStart} to ${periodEnd}`,
    periodStart,
    periodEnd,
    generatedAt: at,
    generatedBy: { id: actorId, name: actor.display_name, role: actor.role },
    status,
    sections: results,
    steps: 1,
    replaces: results.length,
    digest: await sha256Hex(stableJson(body)),
  };
  const b = auditBatch(ctx, actorId);
  b.add({ action: 'generate', recordType: AUDIT_PACK_RECORD, recordId: pack.id, outcome: failed.length ? 'failed' : 'ok', summary: `${pack.title} produced by ${actor.display_name}: ${status}${failed.length ? ` (${failed.map((f) => f.title).join(', ')} could not be produced)` : ''}; ${results.length} sections in one step`, after: { status, digest: pack.digest }, details: { generatedBy: pack.generatedBy } });
  ctx.store.write([{ collection: 'auditPacks', record: pack }, ...b.ops]);
  return pack;
}
