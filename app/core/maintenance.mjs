// STORY-016 — Standard product maintenance and support services (REQ-011).
//
// Maintenance (the headless job; the Support and maintenance screen only monitors and starts it):
//   UPDATES            The update catalogue. Each update has a version, notes, the data migrations it makes and a check
//                      that proves each migration was applied correctly.
//   applyUpdate        Applies an available update: needs a change-approval reference (TxDOT CAB procedure, to be agreed),
//                      runs in a maintenance window, writes every migrated record and the new version in ONE all-or-nothing
//                      write, then verifies the result. If the store goes down, nothing is applied; if a check fails after
//                      writing, the old records are restored (rollback) and the system stays on its old version.
// Support:
//   SUPPORT_TIERS      Response targets by priority. PROPOSED terms for TxDOT to select, not commitments.
//   requestSupport     Logs a support request with its response-due time. If it cannot be logged, the requester is told.
//   respondToTicket    First response and later replies; whether the first response met the target is recorded.
//   checkSupportSla    The scheduled check: a ticket past its target with no response is escalated to administrators, once.
//   resolveTicket      Closes a ticket with the resolution.
// Working in the demo on sample data.

import { ValidationError, NotFoundError, DebtBookError, StoreUnavailableError } from './errors.mjs';
import { authorize, auditBatch, logAudit } from './context.mjs';
import { nextId } from './store.mjs';

export const UPDATE_RECORD = 'System update';
export const SUPPORT_RECORD = 'Support request';
export const BASE_VERSION = '2.0.0';

/** Proposed response targets (hours from the request). TxDOT selects the support level; these are not commitments. */
export const SUPPORT_TIERS = [
  { id: 'P1', label: 'Critical: the debt book cannot be used', responseHours: 1, status: 'proposed' },
  { id: 'P2', label: 'High: a function is failing with no workaround', responseHours: 4, status: 'proposed' },
  { id: 'P3', label: 'Normal: a function is failing with a workaround', responseHours: 24, status: 'proposed' },
  { id: 'P4', label: 'Low: a question or a request', responseHours: 72, status: 'proposed' },
];

/** The update catalogue. `affects` names the workspace features an update changes (the documentation check reads it). Migrations are pure (record -> record); `check` proves the migrated record is right. */
export const UPDATES = [
  {
    version: '2.0.1',
    kind: 'patch',
    notes: 'Fix: disclosure filings record whether they were filed late; existing filed filings get the flag worked out from their dates.',
    requires: '2.0.0',
    affects: ['disclosures'],
    migrations: [{
      collection: 'disclosures',
      applies: (f) => f.filedOn != null && f.late === undefined,
      migrate: (f) => ({ ...f, late: f.filedOn > f.dueDate }),
      check: (f) => f.filedOn == null || f.late === (f.filedOn > f.dueDate),
    }],
  },
  {
    version: '2.1.0',
    kind: 'update',
    notes: 'Update: every disclosure filing records how its reminders are delivered (in-app in the demo; email and EMMA are not connected).',
    requires: '2.0.1',
    affects: ['disclosures'],
    migrations: [{
      collection: 'disclosures',
      applies: (f) => f.reminderChannel === undefined,
      migrate: (f) => ({ ...f, reminderChannel: 'in-app' }),
      check: (f) => f.reminderChannel === 'in-app',
    }],
  },
];

export function systemVersion(ctx) {
  return ctx.store.get('systemInfo', 'version')?.value ?? BASE_VERSION;
}
export function availableUpdates(ctx) {
  const applied = new Set(ctx.store.read('updates').filter((u) => u.status === 'applied').map((u) => u.version));
  return UPDATES.filter((u) => !applied.has(u.version));
}

/**
 * Applies one update. `options.fault` exists to exercise the failure paths in tests and the demo:
 * 'store-down' (the data store becomes unavailable during the update) or 'bad-patch' (a migration writes a wrong value).
 */
export function applyUpdate(ctx, actorId, { version, changeApproval = '', fault = null } = {}) {
  const actor = authorize(ctx, actorId, 'maintenance.apply', { action: 'apply', recordType: UPDATE_RECORD, recordId: version ?? null });
  const u = UPDATES.find((x) => x.version === version);
  const current = systemVersion(ctx);
  const errors = [];
  if (!u) errors.push({ field: 'version', message: `there is no update ${version ?? '(none given)'}` });
  else if (ctx.store.read('updates').some((x) => x.version === version && x.status === 'applied')) errors.push({ field: 'version', message: `update ${version} is already applied` });
  else if (u.requires !== current) errors.push({ field: 'version', message: `update ${version} needs version ${u.requires} first; the system is on ${current}` });
  if (String(changeApproval).trim().length < 3) errors.push({ field: 'changeApproval', message: 'give the change-approval reference (TxDOT CAB procedure, to be agreed) before applying an update' });
  if (errors.length) {
    logAudit(ctx, actorId, { action: 'apply', recordType: UPDATE_RECORD, recordId: version ?? null, outcome: 'rejected', summary: `Rejected: ${errors.map((e) => e.message).join('; ')}. Nothing was changed.`, details: { errors } });
    throw new ValidationError('Update not applied', errors);
  }
  const startedAt = ctx.now().toISOString();
  const runId = nextId(ctx.store.read('updates'), 'up-', 4);
  // Work out every migrated record first; nothing is written until all of them are ready.
  const before = [];
  const after = [];
  for (const m of u.migrations) {
    for (const r of ctx.store.read(m.collection).filter(m.applies)) {
      let next = m.migrate(r);
      if (fault === 'bad-patch') next = { ...next, late: 'unknown', reminderChannel: 'unknown' };
      before.push({ collection: m.collection, record: r });
      after.push({ collection: m.collection, record: next });
    }
  }
  const run = { id: runId, version, kind: u.kind, notes: u.notes, from: current, changeApproval: String(changeApproval).trim(), startedAt, appliedBy: { id: actorId, name: actor.display_name, role: actor.role }, records: after.length };
  const fail = (status, message) => {
    const rec = { ...run, status, finishedAt: ctx.now().toISOString(), message };
    try {
      const b = auditBatch(ctx, actorId);
      b.add({ action: 'apply', recordType: UPDATE_RECORD, recordId: runId, outcome: 'failed', summary: `Update ${version} NOT applied: ${message}`, details: { appliedBy: run.appliedBy, changeApproval: run.changeApproval } });
      ctx.store.write([{ collection: 'updates', record: rec }, ...b.ops]);
    } catch (err) {
      // The store itself is down: the failure cannot be written to the audit trail, so it is reported to the caller only.
      throw new DebtBookError('update-failed', `Update ${version} NOT applied: ${message} The failure could not be logged either (${err.message}); the system is still on ${current}.`);
    }
    throw new DebtBookError('update-failed', `Update ${version} NOT applied: ${message}`);
  };
  // Maintenance window: one write carries every migrated record, the new version and the audit entry.
  const b = auditBatch(ctx, actorId);
  b.add({ action: 'apply', recordType: UPDATE_RECORD, recordId: runId, summary: `Update ${version} (${u.kind}) applied by ${actor.display_name} under change approval ${run.changeApproval}: ${after.length} record(s) migrated, ${current} to ${version}`, details: { appliedBy: run.appliedBy, changeApproval: run.changeApproval, notes: u.notes } });
  const applied = { ...run, status: 'applied', finishedAt: ctx.now().toISOString() };
  try {
    if (fault === 'store-down') throw new StoreUnavailableError('The data store could not be written. Nothing was changed.', new Error('connection refused (simulated maintenance outage)'));
    ctx.store.write([...after, { collection: 'systemInfo', record: { id: 'version', value: version, since: applied.finishedAt } }, { collection: 'updates', record: applied }, ...b.ops]);
  } catch (err) {
    if (!(err instanceof StoreUnavailableError)) throw err;
    return fail('failed', `the data store went down during the maintenance window (${err.message}); nothing was applied and the system is still on ${current}.`);
  }
  // Verify: every migrated record must pass its migration's check. Otherwise restore the old records (rollback).
  const wrong = [];
  for (const m of u.migrations) for (const r of ctx.store.read(m.collection)) if (before.some((x) => x.collection === m.collection && x.record.id === r.id) && !m.check(r)) wrong.push(`${m.collection} ${r.id}`);
  if (wrong.length) {
    const rb = auditBatch(ctx, actorId);
    rb.add({ action: 'rollback', recordType: UPDATE_RECORD, recordId: runId, outcome: 'alert', summary: `Update ${version} failed its post-update check on ${wrong.length} record(s) (${wrong.slice(0, 5).join(', ')}); the old records were restored and the system is back on ${current}.` });
    ctx.store.write([...before, { collection: 'systemInfo', record: { id: 'version', value: current, since: ctx.now().toISOString() } }, { collection: 'updates', record: { ...applied, status: 'rolled back', message: `post-update check failed on ${wrong.length} record(s)` } }, ...rb.ops]);
    throw new DebtBookError('patch-not-applied', `Update ${version} was not applied correctly (${wrong.length} record(s) failed the post-update check), so it was rolled back. The system is still on ${current}.`);
  }
  return applied;
}

function loadTicket(ctx, actorId, id, action) {
  const t = id ? ctx.store.get('supportTickets', id) : null;
  if (!t) {
    logAudit(ctx, actorId, { action, recordType: SUPPORT_RECORD, recordId: id ?? null, outcome: 'rejected', summary: `Rejected: there is no support request ${id ?? '(none given)'}.` });
    throw new NotFoundError(`There is no support request ${id ?? '(none given)'}.`);
  }
  return t;
}
const addHours = (iso, h) => new Date(Date.parse(iso) + h * 3600000).toISOString();

export function requestSupport(ctx, actorId, { summary = '', detail = '', priority = 'P3' } = {}) {
  const actor = authorize(ctx, actorId, 'support.request', { action: 'request', recordType: SUPPORT_RECORD });
  const tier = SUPPORT_TIERS.find((t) => t.id === priority);
  const errors = [];
  if (String(summary).trim().length < 5) errors.push({ field: 'summary', message: 'describe the issue in at least 5 characters' });
  if (!tier) errors.push({ field: 'priority', message: `priority must be one of ${SUPPORT_TIERS.map((t) => t.id).join(', ')}` });
  if (errors.length) {
    logAudit(ctx, actorId, { action: 'request', recordType: SUPPORT_RECORD, outcome: 'rejected', summary: `Rejected: ${errors.map((e) => e.message).join('; ')}. No request was logged.` });
    throw new ValidationError('Support request not logged', errors);
  }
  const at = ctx.now().toISOString();
  const t = { id: nextId(ctx.store.read('supportTickets'), 'st-', 4), summary: String(summary).trim(), detail: String(detail).trim(), priority, tier: tier.label, requestedAt: at, requestedBy: { id: actorId, name: actor.display_name, role: actor.role }, responseDue: addHours(at, tier.responseHours), status: 'open', firstResponseAt: null, metTarget: null, escalated: false, messages: [], resolvedAt: null, resolution: null };
  const b = auditBatch(ctx, actorId);
  b.add({ action: 'request', recordType: SUPPORT_RECORD, recordId: t.id, summary: `${actor.display_name} (${actor.role}) asked for support, ${priority}: ${t.summary}. Response due by ${t.responseDue} (proposed target ${tier.responseHours} h).`, details: { requestedBy: t.requestedBy, priority } });
  try {
    ctx.store.write([{ collection: 'supportTickets', record: t }, ...b.ops]);
  } catch (err) {
    throw new DebtBookError('support-not-logged', `Your support request was NOT logged (${err.message}). Nothing was saved; try again, or for a ${priority} issue use the out-of-system contact your administrator holds.`);
  }
  return t;
}

export function respondToTicket(ctx, actorId, { ticketId, message = '' } = {}) {
  const actor = authorize(ctx, actorId, 'support.respond', { action: 'respond', recordType: SUPPORT_RECORD, recordId: ticketId ?? null });
  const t = loadTicket(ctx, actorId, ticketId, 'respond');
  const errors = [];
  if (t.status === 'resolved') errors.push({ field: 'ticketId', message: `request ${t.id} is resolved` });
  if (String(message).trim().length < 5) errors.push({ field: 'message', message: 'write a response of at least 5 characters' });
  if (errors.length) {
    logAudit(ctx, actorId, { action: 'respond', recordType: SUPPORT_RECORD, recordId: t.id, outcome: 'rejected', summary: `Rejected: ${errors.map((e) => e.message).join('; ')}.` });
    throw new ValidationError('Response not recorded', errors);
  }
  const at = ctx.now().toISOString();
  const first = !t.firstResponseAt;
  const next = { ...t, status: 'responded', messages: [...t.messages, { at, by: { id: actorId, name: actor.display_name, role: actor.role }, message: String(message).trim() }] };
  if (first) { next.firstResponseAt = at; next.metTarget = at <= t.responseDue; }
  const b = auditBatch(ctx, actorId);
  b.add({ action: 'respond', recordType: SUPPORT_RECORD, recordId: t.id, outcome: first && !next.metTarget ? 'alert' : 'ok', summary: `${actor.display_name} responded to ${t.id}${first ? (next.metTarget ? ' within the response target' : ` AFTER the response target (due ${t.responseDue})`) : ''}: ${next.messages.at(-1).message}`, details: { by: next.messages.at(-1).by } });
  ctx.store.write([{ collection: 'supportTickets', record: next }, ...b.ops]);
  return next;
}

/** The scheduled SLA check: escalates (once) every open ticket past its response target with no response. */
export function checkSupportSla(ctx, actorId, { asOf = null } = {}) {
  authorize(ctx, actorId, 'support.monitor', { action: 'check', recordType: SUPPORT_RECORD });
  const now = asOf ?? ctx.now().toISOString();
  const late = ctx.store.read('supportTickets').filter((t) => !t.firstResponseAt && !t.escalated && t.status !== 'resolved' && t.responseDue < now);
  if (!late.length) return { escalated: [] };
  const b = auditBatch(ctx, actorId);
  const ops = late.map((t) => {
    b.add({ action: 'escalate', recordType: SUPPORT_RECORD, recordId: t.id, outcome: 'alert', summary: `Delayed support response: ${t.id} (${t.priority}, ${t.summary}) had no response by ${t.responseDue}. Escalated to administrators.` });
    return { collection: 'supportTickets', record: { ...t, escalated: true, escalatedAt: now } };
  });
  ctx.store.write([...ops, ...b.ops]);
  return { escalated: late.map((t) => t.id) };
}

export function resolveTicket(ctx, actorId, { ticketId, resolution = '' } = {}) {
  const actor = authorize(ctx, actorId, 'support.respond', { action: 'resolve', recordType: SUPPORT_RECORD, recordId: ticketId ?? null });
  const t = loadTicket(ctx, actorId, ticketId, 'resolve');
  if (String(resolution).trim().length < 5 || t.status === 'resolved') {
    const message = t.status === 'resolved' ? `request ${t.id} is already resolved` : 'describe the resolution in at least 5 characters';
    logAudit(ctx, actorId, { action: 'resolve', recordType: SUPPORT_RECORD, recordId: t.id, outcome: 'rejected', summary: `Rejected: ${message}.` });
    throw new ValidationError('Request not resolved', [{ field: 'resolution', message }]);
  }
  const at = ctx.now().toISOString();
  const next = { ...t, status: 'resolved', resolvedAt: at, resolution: String(resolution).trim(), resolvedBy: { id: actorId, name: actor.display_name } };
  const b = auditBatch(ctx, actorId);
  b.add({ action: 'resolve', recordType: SUPPORT_RECORD, recordId: t.id, summary: `${actor.display_name} resolved ${t.id}: ${next.resolution}` });
  ctx.store.write([{ collection: 'supportTickets', record: next }, ...b.ops]);
  return next;
}
