// STORY-016 — Standard product maintenance and support services: updates, patches, fixes and support requests.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyUpdate, availableUpdates, systemVersion, requestSupport, respondToTicket, checkSupportSla, resolveTicket,
  SUPPORT_TIERS, UPDATE_RECORD, SUPPORT_RECORD, generateComplianceReport, AccessDeniedError, ValidationError, DebtBookError,
} from '../app/core/index.mjs';
import { makeSystem, newAudit } from './r0-fixture.mjs';

test('STORY-016 AC1: Given a system update is available, when I apply it, then the system should update without errors.', () => {
  const { ctx, store } = makeSystem();
  assert.equal(systemVersion(ctx), '2.0.0');
  assert.deepEqual(availableUpdates(ctx).map((u) => u.version), ['2.0.1', '2.1.0']);
  // The patch: the administrator applies it under a change-approval reference; it migrates the two filed filings.
  const patch = applyUpdate(ctx, 'p107', { version: '2.0.1', changeApproval: 'CAB-DEMO-001' });
  assert.equal(patch.status, 'applied');
  assert.equal(patch.records, 2);
  assert.equal(systemVersion(ctx), '2.0.1');
  assert.deepEqual(store.read('disclosures').filter((f) => f.filedOn).map((f) => [f.id, f.late]), [['df101', false], ['df105', false]]);
  // The update (run by the scheduled job after the patch) migrates every filing.
  const upd = applyUpdate(ctx, 'sys-scheduler', { version: '2.1.0', changeApproval: 'CAB-DEMO-002' });
  assert.equal(upd.records, 5);
  assert.equal(systemVersion(ctx), '2.1.0');
  assert.ok(store.read('disclosures').every((f) => f.reminderChannel === 'in-app'));
  assert.deepEqual(availableUpdates(ctx), []);
  // Applying twice is refused, not repeated (idempotent).
  assert.throws(() => applyUpdate(ctx, 'p107', { version: '2.1.0', changeApproval: 'CAB-DEMO-002' }), ValidationError);
  assert.equal(store.read('updates').filter((u) => u.status === 'applied').length, 2);
});

test('STORY-016 AC1 failure paths: update fails, downtime during the update, patch not applied correctly', () => {
  const { ctx, store } = makeSystem();
  // Out of order, unknown, no change approval, wrong role: refused with every reason, nothing changed.
  assert.throws(() => applyUpdate(ctx, 'p107', { version: '2.1.0', changeApproval: '' }), (e) => e instanceof ValidationError && e.errors.length === 2 && /needs version 2.0.1 first/.test(e.message));
  assert.throws(() => applyUpdate(ctx, 'p107', { version: '9.9.9', changeApproval: 'CAB-1' }), /there is no update 9.9.9/);
  assert.throws(() => applyUpdate(ctx, 'p101', { version: '2.0.1', changeApproval: 'CAB-1' }), AccessDeniedError);
  assert.throws(() => applyUpdate(ctx, 'p108', { version: '2.0.1', changeApproval: 'CAB-1' }), AccessDeniedError);
  const before = JSON.stringify(store.read('disclosures'));
  // Downtime during the update: nothing applied, the failure recorded, the system stays on its old version.
  assert.throws(() => applyUpdate(ctx, 'p107', { version: '2.0.1', changeApproval: 'CAB-1', fault: 'store-down' }), (e) => e instanceof DebtBookError && e.code === 'update-failed' && /still on 2.0.0/.test(e.message));
  assert.equal(JSON.stringify(store.read('disclosures')), before);
  assert.equal(systemVersion(ctx), '2.0.0');
  assert.equal(store.read('updates')[0].status, 'failed');
  // Patch not applied correctly: the post-update check catches it and the old records are restored.
  assert.throws(() => applyUpdate(ctx, 'p107', { version: '2.0.1', changeApproval: 'CAB-1', fault: 'bad-patch' }), (e) => e.code === 'patch-not-applied' && /rolled back/.test(e.message));
  assert.equal(JSON.stringify(store.read('disclosures')), before);
  assert.equal(systemVersion(ctx), '2.0.0');
  assert.equal(store.read('updates')[1].status, 'rolled back');
  // The failed attempts do not block a correct apply afterwards.
  assert.equal(applyUpdate(ctx, 'p107', { version: '2.0.1', changeApproval: 'CAB-1' }).status, 'applied');
  const outcomes = newAudit(store).filter((e) => e.recordType === UPDATE_RECORD).map((e) => `${e.action}:${e.outcome}`);
  assert.deepEqual(outcomes, ['apply:rejected', 'apply:rejected', 'apply:refused', 'apply:refused', 'apply:failed', 'apply:ok', 'rollback:alert', 'apply:ok']);
});

test('STORY-016 AC2: Given a system issue, when I request support, then I should receive timely assistance.', () => {
  const { ctx, store, tick } = makeSystem();
  assert.ok(SUPPORT_TIERS.every((t) => t.status === 'proposed'));
  const t = requestSupport(ctx, 'p103', { summary: 'Advanced report will not open', detail: 'Error after choosing the as-of date.', priority: 'P2' });
  assert.equal(t.id, 'st-0001');
  assert.equal(t.responseDue, '2026-12-10T19:00:00.000Z'); // proposed P2 target: 4 hours
  tick(30 * 60_000);
  const r = respondToTicket(ctx, 'p108', { ticketId: t.id, message: 'Reproduced; a fix is in the next patch. Workaround: use the Reporting Dashboard.' });
  assert.equal(r.metTarget, true);
  assert.equal(r.status, 'responded');
  tick(60_000);
  const done = resolveTicket(ctx, 'p108', { ticketId: t.id, resolution: 'Fixed by update 2.0.1.' });
  assert.equal(done.status, 'resolved');
  assert.equal(store.get('supportTickets', t.id).resolution, 'Fixed by update 2.0.1.');
  // The SLA check finds nothing late.
  assert.deepEqual(checkSupportSla(ctx, 'sys-scheduler').escalated, []);
});

test('STORY-016 AC2 failure paths: support request not logged, delayed support response', () => {
  const { ctx, store, tick } = makeSystem();
  // Not logged: invalid input is refused with the reasons; a store outage tells the requester it was NOT logged.
  assert.throws(() => requestSupport(ctx, 'p101', { summary: 'x', priority: 'P9' }), (e) => e instanceof ValidationError && e.errors.length === 2);
  const write = store.write;
  store.write = (ops) => { if (ops.some((o) => o.collection === 'supportTickets')) throw new Error('connection refused'); return write.call(store, ops); };
  assert.throws(() => requestSupport(ctx, 'p101', { summary: 'Cannot save a payment', priority: 'P1' }), (e) => e.code === 'support-not-logged' && /NOT logged/.test(e.message));
  store.write = write;
  assert.equal(store.read('supportTickets').length, 0);
  assert.throws(() => requestSupport(ctx, 'p108', { summary: 'Vendor asking itself', priority: 'P3' }), AccessDeniedError);
  // Delayed response: past the P1 target with no response, the check escalates to administrators, once.
  const t = requestSupport(ctx, 'p101', { summary: 'Cannot save a payment', priority: 'P1' });
  tick(2 * 3600_000);
  assert.deepEqual(checkSupportSla(ctx, 'sys-scheduler').escalated, ['st-0001']);
  assert.deepEqual(checkSupportSla(ctx, 'sys-scheduler').escalated, []);
  const late = respondToTicket(ctx, 'p107', { ticketId: t.id, message: 'Looking at it now.' });
  assert.equal(late.metTarget, false);
  assert.ok(late.escalated);
  assert.ok(newAudit(store).some((e) => e.action === 'respond' && e.outcome === 'alert' && /AFTER the response target/.test(e.summary)));
  assert.throws(() => respondToTicket(ctx, 'p107', { ticketId: 'st-9999', message: 'hello there' }), /no support request st-9999/);
});

test('STORY-016 Trust: The system logs all updates and support interactions with timestamps.', async () => {
  const { ctx, store, tick } = makeSystem();
  applyUpdate(ctx, 'p107', { version: '2.0.1', changeApproval: 'CAB-1' });
  tick();
  const t = requestSupport(ctx, 'p104', { summary: 'Reminder did not arrive', priority: 'P3' });
  tick();
  respondToTicket(ctx, 'p108', { ticketId: t.id, message: 'Checked: the reminder is in the in-app notices.' });
  tick();
  resolveTicket(ctx, 'p107', { ticketId: t.id, resolution: 'Explained where reminders appear.' });
  const entries = newAudit(store).filter((e) => e.recordType === UPDATE_RECORD || e.recordType === SUPPORT_RECORD);
  assert.deepEqual(entries.map((e) => e.action), ['apply', 'request', 'respond', 'resolve']);
  for (const e of entries) assert.ok(!Number.isNaN(Date.parse(e.at)) && e.actorId && e.actorName && e.summary, `entry ${e.id} carries who and when`);
  assert.ok(entries.every((e, i) => i === 0 || e.at > entries[i - 1].at));
  const u = store.read('updates')[0];
  assert.ok(u.startedAt && u.finishedAt && u.appliedBy.name === 'Wei Chen' && u.changeApproval === 'CAB-1');
  // The compliance audit finds an audit entry for every update and support request.
  const rep = await generateComplianceReport(ctx, 'p106', { periodStart: '2026-12-01', periodEnd: '2026-12-10' });
  assert.equal(rep.checks.find((c) => c.id === 'audit-trail').status, 'pass');
  // And it finds an update record that lost its audit entry.
  store.write([{ collection: 'updates', record: { ...u, id: 'up-0099' } }]);
  const rep2 = await generateComplianceReport(ctx, 'p106', { periodStart: '2026-12-01', periodEnd: '2026-12-10' });
  assert.match(rep2.checks.find((c) => c.id === 'audit-trail').items.join(' '), /System update up-0099 has no audit entry/);
});
