// STORY-019 — The debt management platform as the system of record for all debt obligations (REQ-013).
//
// Every debt obligation has one register entry: its system-of-record id and a hash chain of its versions. Each version
// stores the SHA-256 of the record's content and the hash of the version before it, so a change made outside the
// platform (the record no longer matches its latest hash) or a rewritten history (a broken link) is detectable.
//
//   enterObligation      Records a new obligation (STORY-001 validation), registers version 1, reads it back and confirms
//                        the stored record matches its hash and has its audit entry. Otherwise: not recorded.
//   reviseObligation     Updates an obligation (STORY-014: current version only, consistency checks, read-back) and
//                        appends the new version to its chain.
//   registerBaseline     Registers obligations that were on the book before the register (the sample debts) — once.
//   verifySystemOfRecord Checks every obligation: registered, matches its latest hash, chain intact, every version
//                        audited, bond issues agree with their debt, and whether the TxDOT ledger copy is current.
// Working in the demo on sample data.

import { DebtBookError } from './errors.mjs';
import { authorize, auditBatch, logAudit } from './context.mjs';
import { createDebt } from './debts.mjs';
import { updateDebtRecord } from './records.mjs';
import { syncPayload } from './integration.mjs';
import { sha256Hex } from './security.mjs';
import { stableJson, fingerprint } from './util.mjs';

export const REGISTER_RECORD = 'System of record';
const CONTENT = ['name', 'debtType', 'originalAmount', 'outstandingBalance', 'issueDate', 'maturityDate', 'interestRate', 'rateType', 'coverageRatio', 'status', 'owner'];

/** The content the register hashes: every field of the record and its schedule (not bookkeeping like updatedAt). */
export const recordContent = (d) => ({ id: d.id, version: d.version, ...Object.fromEntries(CONTENT.map((k) => [k, d[k] ?? null])), schedule: (d.schedule ?? []).map((l) => [l.id, l.dueDate, l.principalDue, l.interestDue, l.status]) });
export const contentHash = (d) => sha256Hex(stableJson(recordContent(d)));
const sorId = (debtId) => `sor-${debtId}`;

async function appendVersion(ctx, actorId, debt, kind, auditId) {
  const reg = ctx.store.get('obligationRegister', sorId(debt.id)) ?? { id: sorId(debt.id), debtId: debt.id, versions: [] };
  const prev = reg.versions.at(-1) ?? null;
  const hash = await contentHash(debt);
  const at = ctx.now().toISOString();
  const v = { version: debt.version, hash, prevHash: prev?.hash ?? null, at, by: actorId, kind, auditId };
  const next = { ...reg, versions: [...reg.versions, v], latestHash: hash, latestVersion: debt.version };
  const b = auditBatch(ctx, actorId);
  b.add({ action: kind, recordType: REGISTER_RECORD, recordId: next.id, summary: `${debt.name} recorded in the system of record as version ${debt.version} (SHA-256 ${hash.slice(0, 12)}…)`, details: { debtId: debt.id, version: debt.version, hash, prevHash: v.prevHash, sourceAuditId: auditId } });
  ctx.store.write([{ collection: 'obligationRegister', record: next }, ...b.ops]);
  return next;
}

/** Read back after a write: the stored record must hash to what was registered, and the change must be audited. */
async function confirm(ctx, actorId, debtId, kind) {
  const stored = ctx.store.get('debts', debtId);
  const reg = ctx.store.get('obligationRegister', sorId(debtId));
  const ok = stored && reg && reg.latestVersion === stored.version && reg.latestHash === (await contentHash(stored));
  const audited = ctx.store.read('audit').some((e) => e.recordId === debtId && e.recordType === 'Debt' && e.outcome === 'ok');
  if (!ok || !audited) {
    const message = `${stored?.name ?? debtId} was not confirmed as recorded in the system of record (${!ok ? 'the stored record does not match its registered version' : 'its audit entry is missing'}). It is flagged for correction; do not rely on it until it verifies.`;
    logAudit(ctx, actorId, { action: kind, recordType: REGISTER_RECORD, recordId: sorId(debtId), outcome: 'failed', summary: message });
    throw new DebtBookError('not-recorded', message);
  }
  return { debt: stored, register: reg };
}

export async function enterObligation(ctx, actorId, input) {
  const debt = createDebt(ctx, actorId, input);
  const entry = ctx.store.read('audit').filter((e) => e.recordId === debt.id && e.recordType === 'Debt' && e.action === 'create').at(-1);
  await appendVersion(ctx, actorId, debt, 'enter', entry?.id ?? null);
  return confirm(ctx, actorId, debt.id, 'enter');
}

export async function reviseObligation(ctx, actorId, id, changes, { expectedVersion } = {}) {
  const reg = ctx.store.get('obligationRegister', sorId(id));
  if (!reg) {
    authorize(ctx, actorId, 'debt.write', { action: 'update', recordType: 'Debt', recordId: id });
    const message = `${id} is not in the system of record yet; register the book first so its history starts from a known version.`;
    logAudit(ctx, actorId, { action: 'revise', recordType: REGISTER_RECORD, recordId: sorId(id), outcome: 'rejected', summary: `Rejected: ${message}` });
    throw new DebtBookError('not-registered', message);
  }
  const r = updateDebtRecord(ctx, actorId, id, changes, { expectedVersion });
  if (!r.changed.length) return { debt: r.debt, register: reg, changed: [] };
  await appendVersion(ctx, actorId, r.debt, 'revise', r.auditId);
  const out = await confirm(ctx, actorId, id, 'revise');
  return { ...out, changed: r.changed, before: r.before, after: r.after };
}

/** Registers every obligation not yet in the register at its current version. Idempotent. */
export async function registerBaseline(ctx, actorId) {
  authorize(ctx, actorId, 'register.manage', { action: 'register', recordType: REGISTER_RECORD });
  const added = [];
  for (const d of ctx.store.read('debts')) {
    if (ctx.store.get('obligationRegister', sorId(d.id))) continue;
    await appendVersion(ctx, actorId, d, 'baseline', null);
    added.push(d.id);
  }
  return { added };
}

export async function verifySystemOfRecord(ctx, actorId) {
  authorize(ctx, actorId, 'register.verify', { action: 'verify', recordType: REGISTER_RECORD });
  // Changes made through the platform's other screens (lifecycle, payments, schedules) are audited: they are registered
  // as new versions first. A change with no audit entry after it is not, and is reported below as made outside.
  const caughtUp = [];
  for (const d of ctx.store.read('debts')) {
    const reg = ctx.store.get('obligationRegister', sorId(d.id));
    if (!reg || reg.latestVersion >= d.version || !d.updatedAt) continue;
    // A payment is audited under its payment id, so the debt's payments count as its audited changes too.
    const ids = new Set([d.id, ...ctx.store.read('payments').filter((x) => x.debtId === d.id).map((x) => x.id)]);
    const last = ctx.store.read('audit').filter((e) => ids.has(e.recordId) && e.recordType !== REGISTER_RECORD && e.outcome !== 'refused' && e.outcome !== 'rejected').sort((a, b) => a.at.localeCompare(b.at)).at(-1);
    if (last && last.at >= d.updatedAt) {
      await appendVersion(ctx, actorId, d, 'catch-up', last.id);
      caughtUp.push(d.id);
    }
  }
  const debts = ctx.store.read('debts');
  const register = ctx.store.read('obligationRegister');
  const audit = ctx.store.read('audit');
  const auditIds = new Set(audit.map((e) => e.id));
  const bonds = ctx.store.read('bonds');
  const rows = [];
  for (const d of debts) {
    const reg = register.find((r) => r.debtId === d.id);
    const issues = [];
    let ledger = 'not sent';
    if (!reg) issues.push('not registered in the system of record');
    else {
      if (reg.latestVersion !== d.version || reg.latestHash !== (await contentHash(d))) issues.push(`the record does not match its registered version ${reg.latestVersion}: it was changed outside the platform`);
      reg.versions.forEach((v, i) => {
        if (i && v.prevHash !== reg.versions[i - 1].hash) issues.push(`version ${v.version} does not link to version ${reg.versions[i - 1].version}: the history was altered`);
        if (!audit.some((e) => e.recordType === REGISTER_RECORD && e.recordId === reg.id && e.details?.version === v.version && e.details?.hash === v.hash)) issues.push(`version ${v.version} has no audit entry`);
        if (v.auditId && !auditIds.has(v.auditId)) issues.push(`version ${v.version} names audit entry ${v.auditId}, which is missing`);
      });
    }
    for (const b of bonds.filter((x) => x.debtId === d.id)) {
      if (d.debtType !== 'bond') issues.push(`bond issue ${b.seriesName} points at a ${d.debtType}`);
      if (b.parAmount !== d.originalAmount) issues.push(`bond issue ${b.seriesName} par ${b.parAmount} differs from the record's original amount ${d.originalAmount}`);
    }
    const sync = ctx.store.get('syncState', d.id);
    if (sync) ledger = sync.hash === fingerprint(syncPayload(d)) ? 'current' : 'behind: changed since the last sync';
    rows.push({ debtId: d.id, name: d.name, sorId: reg?.id ?? null, version: d.version, versions: reg?.versions.length ?? 0, hash: reg?.latestHash ?? null, ledger, status: issues.length ? 'inconsistent' : 'verified', issues });
  }
  for (const b of bonds) if (!debts.some((d) => d.id === b.debtId)) rows.push({ debtId: b.debtId, name: `bond issue ${b.seriesName}`, sorId: null, version: null, versions: 0, hash: null, ledger: 'n/a', status: 'inconsistent', issues: [`bond issue ${b.seriesName} points at ${b.debtId}, which is not in the debt book`] });
  const bad = rows.filter((r) => r.status !== 'verified');
  logAudit(ctx, actorId, { action: 'verify', recordType: REGISTER_RECORD, outcome: bad.length ? 'alert' : 'ok', summary: `System of record verified: ${rows.length - bad.length} of ${rows.length} obligations consistent${bad.length ? `; inconsistent: ${bad.map((r) => r.debtId).join(', ')}` : ''}` });
  return { rows, verified: rows.length - bad.length, inconsistent: bad.length, caughtUp };
}
