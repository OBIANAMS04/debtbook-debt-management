// STORY-017 — Complete and up-to-date documentation: the documentation portal with version control.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  docsBaseline, documentationStatus, openDocument, reportOutdated, updateDocument, verifyDocHistory, docHash,
  applyUpdate, GUIDE_SCREENS, DOC_RECORD, FEEDBACK_RECORD, FEEDBACK_TARGET_DAYS, generateComplianceReport,
  AccessDeniedError, ValidationError, DebtBookError, StoreUnavailableError,
} from '../app/core/index.mjs';
import { makeSystem, newAudit } from './r0-fixture.mjs';

test('STORY-017 AC1: Given a new system feature, when I access the documentation, then it should be complete and up-to-date.', async () => {
  const { ctx, store, tick } = makeSystem();
  assert.deepEqual((await docsBaseline(ctx, 'p107')).added, ['doc101', 'doc102', 'doc103', 'doc104']);
  assert.deepEqual((await docsBaseline(ctx, 'p107')).added, []); // idempotent
  let s = await documentationStatus(ctx, 'p103');
  assert.equal(s.complete, true);
  assert.equal(s.upToDate, true);
  // The user guide has a section for every workspace screen.
  const guide = store.get('documents', 'doc101');
  assert.deepEqual(guide.sections.map((x) => x.feature), GUIDE_SCREENS.map((x) => x.id));
  // A new feature ships (update 2.0.1 changes Disclosure tracking): the documents that cover it are flagged at once.
  tick();
  applyUpdate(ctx, 'p107', { version: '2.0.1', changeApproval: 'CAB-1' });
  s = await documentationStatus(ctx, 'p103');
  assert.equal(s.upToDate, false);
  assert.deepEqual(s.documents.filter((d) => !d.upToDate).map((d) => d.id), ['doc101', 'doc103', 'doc104']);
  assert.match(s.documents[0].reasons[0], /update 2\.0\.1 \(2026-12-10\) changed Disclosure tracking after version 1\.3 of this document/);
  // The owners document it; the documentation is then complete and up to date again.
  tick();
  const text = 'Filed filings now show whether they were filed late. Reminders are delivered in-app.';
  await updateDocument(ctx, 'p107', { docId: 'doc101', expectedVersion: '1.3', feature: 'disclosures', text, summary: 'Late flag from update 2.0.1' });
  await updateDocument(ctx, 'p107', { docId: 'doc103', expectedVersion: '1.3.0', feature: 'disclosures', text: 'Reminders as before; filed filings now carry a late flag (update 2.0.1).', summary: 'Update 2.0.1' });
  await updateDocument(ctx, 'p104', { docId: 'doc104', expectedVersion: '1.1', feature: 'disclosures', text: 'Log the filing date and reference; a filing after its due date is marked late.', summary: 'Late flag' });
  s = await documentationStatus(ctx, 'p103');
  assert.equal(s.complete && s.upToDate, true, JSON.stringify(s.documents.map((d) => d.reasons)));
  const { doc, status } = await openDocument(ctx, 'p103', 'doc101');
  assert.equal(doc.version, '1.4');
  assert.equal(doc.sections.find((x) => x.feature === 'disclosures').text, text);
  assert.equal(status.upToDate, true);
});

test('STORY-017 AC1 failure paths: documentation not updated, user unable to access documentation', async () => {
  const { ctx, store, tick } = makeSystem();
  await docsBaseline(ctx, 'p107');
  // A feature with no user-guide section: the documentation is reported incomplete, naming it.
  const s = await documentationStatus(ctx, 'p101', { features: [...GUIDE_SCREENS, { id: 'refunding', label: 'Refunding analysis' }] });
  assert.equal(s.complete, false);
  assert.deepEqual(s.missing, [{ id: 'refunding', label: 'Refunding analysis' }]);
  // A reader who opens a stale document is told it may be out of date.
  tick();
  applyUpdate(ctx, 'p107', { version: '2.0.1', changeApproval: 'CAB-1' });
  const r = await openDocument(ctx, 'p104', 'doc104');
  assert.equal(r.status.upToDate, false);
  assert.ok(newAudit(store).some((e) => e.action === 'read' && /flagged as possibly out of date/.test(e.summary)));
  // Unable to access: a deactivated account and the system job are refused (logged); a store outage says so and
  // points to the copies kept in the repository; an unknown document is named.
  await assert.rejects(openDocument(ctx, 'p109', 'doc101'), AccessDeniedError);
  await assert.rejects(openDocument(ctx, 'sys-scheduler', 'doc101'), AccessDeniedError);
  await assert.rejects(openDocument(ctx, 'p101', 'doc999'), /no document doc999/);
  const read = store.read;
  store.read = (c) => { if (c === 'documents') throw new StoreUnavailableError(); return read.call(store, c); };
  store.get = ((get) => (c, id) => { if (c === 'documents') throw new StoreUnavailableError(); return get.call(store, c, id); })(store.get);
  await assert.rejects(openDocument(ctx, 'p101', 'doc101'), (e) => e instanceof DebtBookError && e.code === 'docs-unavailable' && /docs\/training\//.test(e.message));
});

test('STORY-017 AC2: Given outdated documentation, when I report it, then it should be updated promptly.', async () => {
  const { ctx, store, tick } = makeSystem();
  await docsBaseline(ctx, 'p107');
  const f = reportOutdated(ctx, 'p104', { docId: 'doc104', feature: 'training', note: 'The guide does not mention the knowledge check pass mark.' });
  assert.equal(f.id, 'fb-0001');
  assert.equal(f.dueBy, '2026-12-15T15:00:00.000Z'); // proposed 5-day target
  let s = await documentationStatus(ctx, 'p104');
  assert.equal(s.upToDate, false);
  assert.match(s.documents.find((d) => d.id === 'doc104').reasons.join(' '), /reported outdated by Priya Nair \(fb-0001, training\)/);
  tick(3600_000);
  const doc = await updateDocument(ctx, 'p104', { docId: 'doc104', expectedVersion: '1.1', feature: 'training', text: 'Open the Training Portal, read your guide and take the knowledge check: 3 of 4 correct is a pass.', summary: 'Pass mark added', resolves: ['fb-0001'] });
  assert.equal(doc.version, '1.2');
  const fb = store.get('docFeedback', 'fb-0001');
  assert.deepEqual([fb.status, fb.resolvedIn], ['resolved', '1.2']);
  assert.ok(fb.resolvedAt <= fb.dueBy, 'resolved within the proposed target');
  s = await documentationStatus(ctx, 'p104');
  assert.equal(s.upToDate, true);
  assert.equal(s.openReports, 0);
  assert.equal(FEEDBACK_TARGET_DAYS, 5);
});

test('STORY-017 AC2 failure paths: feedback not logged, outdated information persists, version control errors', async () => {
  const { ctx, store, tick } = makeSystem();
  await docsBaseline(ctx, 'p107');
  // Feedback not logged: invalid reports are refused with the reasons; a store failure tells the reporter.
  assert.throws(() => reportOutdated(ctx, 'p103', { docId: 'doc101', feature: 'nowhere', note: 'short' }), (e) => e instanceof ValidationError && e.errors.length === 2);
  const write = store.write;
  store.write = (ops) => { if (ops.some((o) => o.collection === 'docFeedback')) throw new Error('connection refused'); return write.call(store, ops); };
  assert.throws(() => reportOutdated(ctx, 'p103', { docId: 'doc101', note: 'The reports section is out of date.' }), (e) => e.code === 'feedback-not-logged' && /NOT logged/.test(e.message));
  store.write = write;
  assert.equal(store.read('docFeedback').length, 0);
  // Outdated information persists: a report left open past the target is flagged as overdue.
  reportOutdated(ctx, 'p103', { docId: 'doc101', feature: 'reports', note: 'The reports section is out of date.' });
  tick(6 * 86400_000);
  const s = await documentationStatus(ctx, 'p103');
  assert.deepEqual(s.overdue, ['fb-0001']);
  assert.match(s.documents[0].reasons.join(' '), /past the proposed 5-day target/);
  // Version control errors: a stale version, an unchanged text, a non-owner, content changed outside version control.
  await assert.rejects(updateDocument(ctx, 'p107', { docId: 'doc101', expectedVersion: '1.2', feature: 'reports', text: 'New reports text here.', summary: 'Fix' }), /now at version 1\.3/);
  const same = store.get('documents', 'doc101').sections.find((x) => x.feature === 'reports').text;
  await assert.rejects(updateDocument(ctx, 'p107', { docId: 'doc101', expectedVersion: '1.3', feature: 'reports', text: same, summary: 'Nothing' }), /unchanged; nothing to version/);
  await assert.rejects(updateDocument(ctx, 'p103', { docId: 'doc101', expectedVersion: '1.3', feature: 'reports', text: 'New reports text here.', summary: 'Fix' }), AccessDeniedError);
  const d = store.get('documents', 'doc101');
  store.write([{ collection: 'documents', record: { ...d, sections: d.sections.map((x) => (x.feature === 'reports' ? { ...x, text: 'edited behind the back of version control' } : x)) } }]);
  assert.match((await verifyDocHistory(store.get('documents', 'doc101'))).join(' '), /changed outside version control/);
  await assert.rejects(updateDocument(ctx, 'p107', { docId: 'doc101', expectedVersion: '1.3', feature: 'reports', text: 'New reports text here.', summary: 'Fix' }), /version control error/);
  assert.equal(store.get('documents', 'doc101').versions.length, 1);
});

test('STORY-017 Trust: The system logs all documentation updates with version control.', async () => {
  const { ctx, store, tick } = makeSystem();
  await docsBaseline(ctx, 'p107');
  tick();
  reportOutdated(ctx, 'p101', { docId: 'doc102', feature: 'store', note: 'Say which collections the store keeps.' });
  tick();
  const v2 = await updateDocument(ctx, 'p107', { docId: 'doc102', expectedVersion: '1.0', feature: 'store', text: 'One collection per record type; each change is one all-or-nothing write with its audit entries.', summary: 'Collections named', resolves: ['fb-0001'] });
  tick();
  const v3 = await updateDocument(ctx, 'p107', { docId: 'doc102', expectedVersion: '1.1', feature: 'docs', heading: 'Documentation portal', text: 'Documents are versioned with a SHA-256 hash chain; every update is audited.', summary: 'New section' });
  assert.deepEqual(v3.versions.map((v) => v.version), ['1.0', '1.1', '1.2']);
  assert.equal(v3.versions[2].prevHash, v2.versions[1].hash);
  assert.equal(v3.versions[2].hash, await docHash(v3));
  assert.deepEqual(await verifyDocHistory(v3, new Set(store.read('audit').map((e) => e.id))), []);
  const entries = newAudit(store).filter((e) => e.recordId === 'doc102' || e.recordType === FEEDBACK_RECORD);
  assert.deepEqual(entries.map((e) => `${e.recordType}:${e.action}`), [`${DOC_RECORD}:baseline`, `${FEEDBACK_RECORD}:report`, `${DOC_RECORD}:update`, `${FEEDBACK_RECORD}:resolve`, `${DOC_RECORD}:update`]);
  const up = entries.find((e) => e.action === 'update');
  assert.deepEqual([up.actorName, up.before.version, up.after.version], ['Wei Chen', '1.0', '1.1']);
  for (const v of v3.versions) assert.ok(store.read('audit').some((e) => e.id === v.auditId), `version ${v.version} names its audit entry`);
  // A rewritten history is named.
  const bad = { ...v3, versions: v3.versions.map((v, i) => (i === 1 ? { ...v, hash: 'f'.repeat(64) } : v)) };
  assert.match((await verifyDocHistory(bad)).join(' '), /version 1\.2 does not link to version 1\.1/);
  // The compliance audit finds every feedback report audited.
  const rep = await generateComplianceReport(ctx, 'p106', { periodStart: '2026-12-01', periodEnd: '2026-12-10' });
  assert.equal(rep.checks.find((c) => c.id === 'audit-trail').status, 'pass');
});
