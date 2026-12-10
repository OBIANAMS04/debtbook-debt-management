// STORY-017 — Complete and up-to-date documentation (REQ-012): the documentation portal with version control.
//
//   docsBaseline          Puts the sample documents under version control once: each gets its sections and version 1
//                         of its history, with the SHA-256 of its content. Idempotent.
//   documentationStatus   Is the documentation complete (every feature, i.e. every workspace screen, has a user-guide
//                         section) and up to date (no system update has changed a feature a document covers since the
//                         document's last version; no outdated report is left open past its target; history intact)?
//   openDocument          A reader opens a document; it comes with its own status, so stale text is never shown as current.
//   reportOutdated        Anyone who reads the documentation can report a section as outdated; the report is logged.
//   updateDocument        The owner or an administrator saves a new version of a section: version number bumped, hash
//                         chained to the previous version, reports it answers resolved, all in one all-or-nothing write.
//   verifyDocHistory      Recomputes every hash: content changed outside version control, or a broken chain, is named.
// Working in the demo on sample documents.

import { ValidationError, NotFoundError, DebtBookError, StoreUnavailableError, AccessDeniedError } from './errors.mjs';
import { authorize, auditBatch, logAudit, findActor } from './context.mjs';
import { nextId } from './store.mjs';
import { sha256Hex } from './security.mjs';
import { stableJson } from './util.mjs';
import { GUIDE_SCREENS } from './training.mjs';
import { UPDATES } from './maintenance.mjs';

export const DOC_RECORD = 'Documentation';
export const FEEDBACK_RECORD = 'Documentation feedback';
/** How soon an outdated report should be answered. A PROPOSED target for TxDOT to set, not a commitment. */
export const FEEDBACK_TARGET_DAYS = 5;

/** What each sample document covers and its starting text. The user guide is built from the same screen list the app shows. */
const ARCH = [
  ['core', 'Domain core', 'All rules live in app/core/*.mjs: plain JavaScript modules with no dependencies that run in the browser and in the Node tests.'],
  ['store', 'Data store', 'A small store keeps each collection; every change is one all-or-nothing write that carries its audit entries. In the demo it is the browser\'s localStorage.'],
  ['audit', 'Audit trail', 'Every change, refusal, rejection and failure writes an audit entry with who, when and what, in the same write as the change.'],
  ['security', 'Security', 'Role checks on every operation, field-level masking, SHA-256 hashing and AES-GCM encryption through WebCrypto, working in the demo.'],
  ['integration', 'TxDOT integration', 'Debt records go to a simulated TxDOT ledger endpoint with timeouts and capped retries; no external system is connected in the demo.'],
];
export function sampleSections(docId, screens = GUIDE_SCREENS) {
  if (docId === 'doc101') return screens.map((s) => ({ feature: s.id, heading: s.label, text: `${s.use} ${s.steps.join(' ')}` }));
  if (docId === 'doc102') return ARCH.map(([feature, heading, text]) => ({ feature, heading, text }));
  if (docId === 'doc103') return [{ feature: 'disclosures', heading: 'Disclosure reminders', text: 'Reminders go out 30, 7 and 1 day before a filing is due and when it is overdue, once each, as in-app notices to the disclosure officers.' }];
  if (docId === 'doc104') return [
    { feature: 'disclosures', heading: 'Filing a disclosure', text: 'Open Disclosure tracking, open the filing and log the filing date and reference; the filing history shows every reminder and event.' },
    { feature: 'training', heading: 'Your role guide', text: 'Open the Training Portal to read the disclosure officer guide and take the knowledge check.' },
  ];
  return [];
}

export const docContent = (d) => ({ id: d.id, title: d.title, version: d.version, sections: d.sections.map((s) => [s.feature, s.heading, s.text]) });
export const docHash = (d) => sha256Hex(stableJson(docContent(d)));
export function bumpVersion(v) {
  const parts = String(v).split('.').map(Number);
  if (parts.length < 2 || parts.some((n) => !Number.isInteger(n) || n < 0)) return null;
  parts[1] += 1;
  for (let i = 2; i < parts.length; i++) parts[i] = 0;
  return parts.join('.');
}

const asUnavailable = (err, what) => {
  if (err instanceof StoreUnavailableError) return new DebtBookError('docs-unavailable', `${what} could not be loaded because the data store is unavailable (${err.message}). Nothing was changed. The role guides are also kept in the repository under docs/training/ and the support guide under docs/support/.`);
  return err;
};

export async function docsBaseline(ctx, actorId) {
  authorize(ctx, actorId, 'docs.read', { action: 'baseline', recordType: DOC_RECORD });
  const todo = ctx.store.read('documents').filter((d) => !d.versions);
  if (!todo.length) return { added: [] };
  const at = ctx.now().toISOString();
  const b = auditBatch(ctx, actorId);
  const ops = [];
  for (const d of todo) {
    const next = { ...d, sections: d.sections ?? sampleSections(d.id), updatedAt: at };
    const hash = await docHash(next);
    const op = b.add({ action: 'baseline', recordType: DOC_RECORD, recordId: d.id, summary: `${d.title} put under version control at version ${d.version} (SHA-256 ${hash.slice(0, 12)}…)`, details: { version: d.version, hash } });
    next.versions = [{ version: d.version, at, by: actorId, summary: 'Baseline of the sample document', hash, prevHash: null, auditId: op.record.id }];
    ops.push({ collection: 'documents', record: next });
  }
  ctx.store.write([...ops, ...b.ops]);
  return { added: todo.map((d) => d.id) };
}

/** Problems in one document's version history (no audit; callers decide). */
export async function verifyDocHistory(doc, auditIds = null) {
  const issues = [];
  const vs = doc.versions ?? [];
  if (!vs.length) return [`${doc.id} is not under version control`];
  for (let i = 1; i < vs.length; i++) if (vs[i].prevHash !== vs[i - 1].hash) issues.push(`${doc.id} version ${vs[i].version} does not link to version ${vs[i - 1].version}: the history was rewritten`);
  if (vs.at(-1).version !== doc.version) issues.push(`${doc.id} says version ${doc.version} but its history ends at ${vs.at(-1).version}`);
  else if (vs.at(-1).hash !== (await docHash(doc))) issues.push(`${doc.id} was changed outside version control: its content no longer matches version ${doc.version}`);
  if (auditIds) for (const v of vs) if (v.auditId && !auditIds.has(v.auditId)) issues.push(`${doc.id} version ${v.version} has no audit entry`);
  return issues;
}

const daysBetween = (a, b) => (Date.parse(b) - Date.parse(a)) / 86400000;

async function statusOf(ctx, doc, { applied, feedback, auditIds, now }) {
  const reasons = [];
  const features = new Set((doc.sections ?? []).map((s) => s.feature));
  for (const u of applied) {
    const changed = (u.affects ?? []).filter((f) => features.has(f));
    if (changed.length && u.finishedAt > doc.updatedAt) reasons.push(`update ${u.version} (${u.finishedAt.slice(0, 10)}) changed ${changed.map((f) => GUIDE_SCREENS.find((s) => s.id === f)?.label ?? f).join(', ')} after version ${doc.version} of this document`);
  }
  for (const f of feedback.filter((x) => x.docId === doc.id && x.status === 'open')) {
    const age = daysBetween(f.reportedAt, now);
    reasons.push(`reported outdated by ${f.reportedBy.name} (${f.id}${f.feature ? `, ${f.feature}` : ''}): ${f.note}${age > FEEDBACK_TARGET_DAYS ? ` — open ${Math.floor(age)} days, past the proposed ${FEEDBACK_TARGET_DAYS}-day target` : ''}`);
  }
  reasons.push(...(await verifyDocHistory(doc, auditIds)));
  return { id: doc.id, title: doc.title, version: doc.version, upToDate: reasons.length === 0, reasons };
}

/** Completeness and currency of the whole documentation set. `features` defaults to every workspace screen. */
export async function documentationStatus(ctx, actorId, { features = GUIDE_SCREENS } = {}) {
  authorize(ctx, actorId, 'docs.read', { action: 'check', recordType: DOC_RECORD });
  try {
    const docs = ctx.store.read('documents');
    const applied = ctx.store.read('updates').filter((u) => u.status === 'applied').map((u) => ({ ...u, affects: UPDATES.find((x) => x.version === u.version)?.affects ?? [] }));
    const feedback = ctx.store.read('docFeedback');
    const auditIds = new Set(ctx.store.read('audit').map((e) => e.id));
    const now = ctx.now().toISOString();
    const guides = docs.filter((d) => d.itemType === 'user guide');
    const documented = new Set(guides.flatMap((d) => (d.sections ?? []).map((s) => s.feature)));
    const missing = features.filter((f) => !documented.has(f.id)).map((f) => ({ id: f.id, label: f.label }));
    const perDoc = [];
    for (const d of docs) perDoc.push(await statusOf(ctx, d, { applied, feedback, auditIds, now }));
    const overdue = feedback.filter((f) => f.status === 'open' && daysBetween(f.reportedAt, now) > FEEDBACK_TARGET_DAYS).map((f) => f.id);
    return { complete: missing.length === 0, upToDate: perDoc.every((d) => d.upToDate), missing, documents: perDoc, openReports: feedback.filter((f) => f.status === 'open').length, overdue };
  } catch (err) {
    throw asUnavailable(err, 'The documentation status');
  }
}

export async function openDocument(ctx, actorId, docId) {
  try {
    authorize(ctx, actorId, 'docs.read', { action: 'read', recordType: DOC_RECORD, recordId: docId ?? null });
    const doc = docId ? ctx.store.get('documents', docId) : null;
    if (!doc) {
      logAudit(ctx, actorId, { action: 'read', recordType: DOC_RECORD, recordId: docId ?? null, outcome: 'rejected', summary: `Rejected: there is no document ${docId ?? '(none given)'}.` });
      throw new NotFoundError(`There is no document ${docId ?? '(none given)'}.`);
    }
    const all = await documentationStatus(ctx, actorId);
    const status = all.documents.find((d) => d.id === doc.id);
    logAudit(ctx, actorId, { action: 'read', recordType: DOC_RECORD, recordId: doc.id, summary: `${findActor(ctx, actorId).display_name} opened ${doc.title} version ${doc.version}${status.upToDate ? '' : ' (flagged as possibly out of date)'}` });
    return { doc, status };
  } catch (err) {
    throw asUnavailable(err, 'The document');
  }
}

export function reportOutdated(ctx, actorId, { docId, feature = '', note = '' } = {}) {
  const actor = authorize(ctx, actorId, 'docs.read', { action: 'report', recordType: FEEDBACK_RECORD, recordId: docId ?? null });
  const doc = docId ? ctx.store.get('documents', docId) : null;
  const errors = [];
  if (!doc) errors.push({ field: 'docId', message: `there is no document ${docId ?? '(none given)'}` });
  else if (feature && !(doc.sections ?? []).some((s) => s.feature === feature)) errors.push({ field: 'feature', message: `${doc.title} has no section for ${feature}` });
  if (String(note).trim().length < 10) errors.push({ field: 'note', message: 'say what is out of date in at least 10 characters' });
  if (errors.length) {
    logAudit(ctx, actorId, { action: 'report', recordType: FEEDBACK_RECORD, recordId: docId ?? null, outcome: 'rejected', summary: `Rejected: ${errors.map((e) => e.message).join('; ')}. No report was logged.` });
    throw new ValidationError('Report not logged', errors);
  }
  const at = ctx.now().toISOString();
  const f = { id: nextId(ctx.store.read('docFeedback'), 'fb-', 4), docId, docVersion: doc.version, feature: feature || null, note: String(note).trim(), reportedAt: at, reportedBy: { id: actorId, name: actor.display_name, role: actor.role }, dueBy: new Date(Date.parse(at) + FEEDBACK_TARGET_DAYS * 86400000).toISOString(), status: 'open', resolvedAt: null, resolvedIn: null };
  const b = auditBatch(ctx, actorId);
  b.add({ action: 'report', recordType: FEEDBACK_RECORD, recordId: f.id, summary: `${actor.display_name} (${actor.role}) reported ${doc.title} version ${doc.version}${f.feature ? ` (${f.feature})` : ''} as outdated: ${f.note}`, details: { docId, docVersion: doc.version } });
  try {
    ctx.store.write([{ collection: 'docFeedback', record: f }, ...b.ops]);
  } catch (err) {
    throw new DebtBookError('feedback-not-logged', `Your report was NOT logged (${err.message}). Nothing was saved; please report it again, or tell the document owner directly.`);
  }
  return f;
}

/** Saves a new version of one section (or adds a section for a feature). Owner or administrator only. */
export async function updateDocument(ctx, actorId, { docId, expectedVersion, feature, heading = '', text = '', summary = '', resolves = [] } = {}) {
  const actor = authorize(ctx, actorId, 'docs.read', { action: 'update', recordType: DOC_RECORD, recordId: docId ?? null });
  const doc = docId ? ctx.store.get('documents', docId) : null;
  const reject = (errors) => {
    logAudit(ctx, actorId, { action: 'update', recordType: DOC_RECORD, recordId: docId ?? null, outcome: 'rejected', summary: `Rejected: ${errors.map((e) => e.message).join('; ')}. The document was not changed.` });
    throw new ValidationError('Document not updated', errors);
  };
  if (!doc) reject([{ field: 'docId', message: `there is no document ${docId ?? '(none given)'}` }]);
  if (actor.role !== 'administrator' && doc.owner !== actorId) {
    logAudit(ctx, actorId, { action: 'update', recordType: DOC_RECORD, recordId: doc.id, outcome: 'refused', summary: `Refused: ${actor.display_name} (${actor.role}) is not the owner of ${doc.title} and not an administrator.` });
    throw new AccessDeniedError(`${actor.display_name} may not update ${doc.title}: only its owner or an administrator can. The refusal is logged.`);
  }
  const errors = [];
  if (!doc.versions) errors.push({ field: 'docId', message: `${doc.title} is not under version control yet` });
  else {
    const issues = await verifyDocHistory(doc);
    if (issues.length) errors.push({ field: 'docId', message: `version control error: ${issues.join('; ')}; restore the last version before saving a new one` });
  }
  if (expectedVersion !== doc.version) errors.push({ field: 'expectedVersion', message: `you edited version ${expectedVersion ?? '(none)'} but the document is now at version ${doc.version}; reload it and apply your change again` });
  if (!feature) errors.push({ field: 'feature', message: 'pick the section to update' });
  if (String(text).trim().length < 10) errors.push({ field: 'text', message: 'write the section text in at least 10 characters' });
  if (String(summary).trim().length < 5) errors.push({ field: 'summary', message: 'say what changed in at least 5 characters' });
  const open = ctx.store.read('docFeedback').filter((f) => f.docId === docId && f.status === 'open');
  for (const id of resolves) if (!open.some((f) => f.id === id)) errors.push({ field: 'resolves', message: `${id} is not an open report on this document` });
  const existing = (doc.sections ?? []).find((s) => s.feature === feature);
  if (!errors.length && existing && existing.text === String(text).trim() && (!heading || heading === existing.heading)) errors.push({ field: 'text', message: 'the text is unchanged; nothing to version' });
  if (errors.length) reject(errors);
  const version = bumpVersion(doc.version);
  if (!version) reject([{ field: 'docId', message: `version control error: version ${doc.version} cannot be incremented` }]);
  const sections = existing
    ? doc.sections.map((s) => (s.feature === feature ? { ...s, heading: heading || s.heading, text: String(text).trim() } : s))
    : [...doc.sections, { feature, heading: heading || feature, text: String(text).trim() }];
  const at = ctx.now().toISOString();
  const next = { ...doc, version, sections, updatedAt: at, updatedOn: at.slice(0, 10) };
  const hash = await docHash(next);
  const b = auditBatch(ctx, actorId);
  const op = b.add({ action: 'update', recordType: DOC_RECORD, recordId: doc.id, summary: `${actor.display_name} updated ${doc.title} (${existing ? existing.heading : `new section ${feature}`}) from version ${doc.version} to ${version}: ${String(summary).trim()}${resolves.length ? `. Resolves ${resolves.join(', ')}` : ''}`, before: { version: doc.version, text: existing?.text ?? null }, after: { version, text: String(text).trim() }, details: { hash, prevHash: doc.versions.at(-1).hash } });
  next.versions = [...doc.versions, { version, at, by: actorId, summary: String(summary).trim(), hash, prevHash: doc.versions.at(-1).hash, auditId: op.record.id }];
  const fops = open.filter((f) => resolves.includes(f.id)).map((f) => {
    b.add({ action: 'resolve', recordType: FEEDBACK_RECORD, recordId: f.id, summary: `${f.id} resolved by version ${version} of ${doc.title}, ${daysBetween(f.reportedAt, at).toFixed(1)} day(s) after it was reported` });
    return { collection: 'docFeedback', record: { ...f, status: 'resolved', resolvedAt: at, resolvedIn: version } };
  });
  ctx.store.write([{ collection: 'documents', record: next }, ...fops, ...b.ops]);
  return next;
}
