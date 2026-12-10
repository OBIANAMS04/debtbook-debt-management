// The context every operation runs in: the store, the clock, who may do what, and the audit trail.
//
// Audit entries are written in the SAME all-or-nothing store write as the change they describe, so a change
// can never land without its audit entry (and if the audit entry cannot be written, the change is not made).

import { AccessDeniedError } from './errors.mjs';
import { nextId } from './store.mjs';

/** What each role may do. Roles are the ones in demo/demo-spec.json; the bond manager role is held by debt managers. */
export const PERMISSIONS = {
  'debt.write': ['debt manager', 'administrator'],
  'analysis.run': ['debt manager', 'finance analyst', 'risk reviewer'],
  'report.generate': ['debt manager', 'finance analyst', 'disclosure officer', 'auditor', 'administrator'],
  'integration.run': ['debt manager', 'finance analyst', 'administrator', 'system job'],
  'bond.write': ['debt manager', 'administrator'],
  'bond.process-due': ['debt manager', 'finance analyst', 'disclosure officer', 'administrator', 'system job'],
  'payment.record': ['debt manager', 'finance analyst'],
  // Release 2
  'security.manage': ['administrator'],
  'audit.conduct': ['auditor', 'administrator'],
  'analytics.advanced': ['debt manager', 'finance analyst', 'risk reviewer', 'auditor', 'administrator'],
  'scoring.evaluate': ['debt manager', 'finance analyst'],
  'scoring.resolve': ['debt manager', 'administrator'],
  'forecast.run': ['debt manager', 'finance analyst', 'risk reviewer'],
  'forecast.review': ['debt manager', 'finance analyst', 'risk reviewer'],
  'forecast.generate': ['debt manager', 'finance analyst', 'administrator'],
  'lifecycle.manage': ['debt manager', 'administrator'],
  'lifecycle.view': ['debt manager', 'finance analyst', 'disclosure officer', 'risk reviewer', 'auditor', 'administrator'],
  // The demo has no training-coordinator role; administrators act as trainers.
  'training.conduct': ['administrator'],
  'audit.prepare': ['debt manager', 'finance analyst', 'auditor', 'administrator'],
  'accounting.run': ['debt manager', 'finance analyst', 'administrator', 'system job'],
  'accounting.report': ['debt manager', 'finance analyst', 'auditor', 'administrator'],
  'disclosure.view': ['debt manager', 'finance analyst', 'disclosure officer', 'auditor', 'administrator'],
  'disclosure.manage': ['disclosure officer', 'debt manager', 'administrator'],
  'disclosure.remind': ['disclosure officer', 'administrator', 'system job'],
  'register.manage': ['debt manager', 'administrator'],
  'register.verify': ['debt manager', 'finance analyst', 'auditor', 'administrator'],
  // STORY-016: vendor staff are the support provider in the demo (they respond to support requests).
  'maintenance.apply': ['administrator', 'system job'],
  'support.request': ['debt manager', 'finance analyst', 'disclosure officer', 'risk reviewer', 'auditor', 'administrator'],
  'support.respond': ['administrator', 'vendor staff'],
  'support.monitor': ['administrator', 'vendor staff', 'system job'],
  'docs.read': ['debt manager', 'finance analyst', 'disclosure officer', 'risk reviewer', 'auditor', 'administrator', 'vendor staff'],
};

/** How a Release 2 permission reads in a refusal ("the vendor staff role may not <label>"). r0 wording is unchanged. */
export const PERMISSION_LABELS = {
  'security.manage': 'manage security lockouts',
  'audit.conduct': 'conduct compliance audits',
  'analytics.advanced': 'apply advanced analytics',
  'scoring.evaluate': 'evaluate submissions',
  'scoring.resolve': 'resolve scoring ties',
  'forecast.run': 'run forecasting',
  'forecast.review': 'review forecasts',
  'forecast.generate': 'generate forecasts',
  'lifecycle.manage': 'manage debt lifecycles',
  'lifecycle.view': 'view debt lifecycles',
  'training.conduct': 'conduct training or read another role\'s guide',
  'docs.read': 'read documentation',
  'audit.prepare': 'prepare audit packs',
  'accounting.run': 'generate accounting schedules',
  'accounting.report': 'generate GASB reports',
  'disclosure.view': 'view disclosure history',
  'disclosure.manage': 'record disclosure events',
  'disclosure.remind': 'run disclosure reminders',
  'register.manage': 'register obligations in the system of record',
  'register.verify': 'verify the system of record',
  'maintenance.apply': 'apply system updates',
  'support.request': 'request support',
  'support.respond': 'respond to support requests',
  'support.monitor': 'run the support response check',
};

/** Non-person actors. They act only where a role above names them, and every action is still audited. */
export const SYSTEM_ACTORS = [
  { id: 'sys-scheduler', display_name: 'Scheduled job (debt service and TxDOT sync)', role: 'system job', organization: 'TxDOT', active: true, kind: 'system' },
];

export function createContext({ store, now = () => new Date() }) {
  return { store, now };
}

export function findActor(ctx, actorId) {
  return SYSTEM_ACTORS.find((a) => a.id === actorId) ?? ctx.store.get('people', actorId);
}

function auditRecord(ctx, existing, actor, actorId, entry) {
  return {
    id: nextId(existing, 'au-', 5),
    at: ctx.now().toISOString(),
    actorId,
    actorName: actor?.display_name ?? 'Unknown account',
    actorRole: actor?.role ?? null,
    actorKind: actor?.kind ?? (actor ? 'human' : 'unknown'),
    action: entry.action,
    recordType: entry.recordType,
    recordId: entry.recordId ?? null,
    outcome: entry.outcome ?? 'ok',
    summary: entry.summary,
    before: entry.before ?? null,
    after: entry.after ?? null,
    details: entry.details ?? null,
  };
}

/**
 * Builds audit ops for one write. Call `add` once per entry; ids stay unique inside the batch.
 * Returns { add(entry) -> op, ops }.
 */
export function auditBatch(ctx, actorId) {
  const actor = findActor(ctx, actorId);
  const existing = ctx.store.read('audit');
  const ops = [];
  return {
    ops,
    add(entry) {
      const record = auditRecord(ctx, existing, actor, actorId, entry);
      existing.push(record);
      const op = { collection: 'audit', record };
      ops.push(op);
      return op;
    },
  };
}

/** Writes one audit entry on its own (for refusals, rejections and failures, where nothing else changes). */
export function logAudit(ctx, actorId, entry) {
  const batch = auditBatch(ctx, actorId);
  batch.add(entry);
  ctx.store.write(batch.ops);
  return batch.ops[0].record;
}

/**
 * Checks the actor may do `permission`. Unknown, deactivated or under-privileged accounts are refused,
 * and the refusal is itself written to the audit trail before the error is raised.
 */
export function authorize(ctx, actorId, permission, { action, recordType, recordId = null }) {
  const actor = findActor(ctx, actorId);
  let reason = null;
  if (!actor) reason = `account ${actorId ?? '(none)'} is not known to TxDOT identity management`;
  else if (!actor.active) reason = `${actor.display_name}'s account is deactivated in TxDOT identity management`;
  else if (ctx.store.read('lockouts').some((l) => l.id === actorId && !l.clearedAt)) reason = `${actor.display_name}'s account is locked after repeated refused requests (possible security breach); an administrator must clear it`;
  else if (!(PERMISSIONS[permission] ?? []).includes(actor.role)) reason = `the ${actor.role} role may not ${PERMISSION_LABELS[permission] ?? permission.replace('.', ' ').replace('-', ' ')}`;
  if (reason) {
    logAudit(ctx, actorId, { action, recordType, recordId, outcome: 'refused', summary: `Refused: ${reason}. Nothing was changed or shown.` });
    throw new AccessDeniedError(`Not allowed: ${reason}.`, { actorId, permission });
  }
  return actor;
}

export function auditLog(ctx, { recordType = null, recordId = null } = {}) {
  return ctx.store
    .read('audit')
    .filter((e) => (!recordType || e.recordType === recordType) && (!recordId || e.recordId === recordId))
    .sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : b.id.localeCompare(a.id)));
}
