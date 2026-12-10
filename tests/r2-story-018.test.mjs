// STORY-018 — Native continuing disclosure tracking: automated reminders, audit history, every activity logged.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  runDisclosureReminders, recordDisclosureEvent, disclosureHistory, reminderStage, MAX_ATTEMPTS, FILING_RECORD, REMINDER_RECORD,
  generateComplianceReport, updateDebt, AccessDeniedError, ValidationError,
} from '../app/core/index.mjs';
import { makeSystem, newAudit, PEOPLE } from './r0-fixture.mjs';

test('STORY-018 AC1: Given a disclosure requirement, when it is due, then the system should send automated reminders.', () => {
  const { ctx, store } = makeSystem();
  // Stages: 30 days, 7 days, 1 day, overdue; filed filings and those further out get nothing.
  const f = (dueDate, extra = {}) => ({ dueDate, status: 'not started', filedOn: null, ...extra });
  assert.equal(reminderStage(f('2027-01-15'), '2026-12-10'), null);
  assert.equal(reminderStage(f('2027-01-09'), '2026-12-10').id, 'due-30');
  assert.equal(reminderStage(f('2026-12-17'), '2026-12-10').id, 'due-7');
  assert.equal(reminderStage(f('2026-12-11'), '2026-12-10').id, 'due-1');
  assert.equal(reminderStage(f('2026-12-10'), '2026-12-10').id, 'due-1');
  assert.deepEqual([reminderStage(f('2026-12-08'), '2026-12-10').id, reminderStage(f('2026-12-08'), '2026-12-10').days], ['overdue', -2]);
  assert.equal(reminderStage(f('2026-12-20', { status: 'filed', filedOn: '2026-12-01' }), '2026-12-10'), null);
  // The scheduled job sends the due reminders to the disclosure officer.
  const run = runDisclosureReminders(ctx, 'sys-scheduler', { asOf: '2026-12-10' });
  assert.deepEqual(run.reminders.map((r) => [r.id, r.status]), [['dr-df102-due-30', 'sent'], ['dr-df103-overdue', 'sent']]);
  assert.deepEqual(run.reminders[0].recipients, [{ id: 'p104', name: 'Priya Nair' }]);
  assert.match(run.reminders[1].message, /event notice for Mobility Fund Bonds, Series 2020B is overdue by 2 day\(s\) \(due 2026-12-08\)/);
  assert.equal(run.reminders[0].channel, 'in-app notice (demo)');
  // Running again the same day sends nothing twice; as the due date nears, the next stage goes out.
  const again = runDisclosureReminders(ctx, 'sys-scheduler', { asOf: '2026-12-10' });
  assert.equal(again.sent, 0);
  const later = runDisclosureReminders(ctx, 'sys-scheduler', { asOf: '2026-12-26' });
  assert.deepEqual(later.reminders.filter((r) => !r.skipped).map((r) => r.id), ['dr-df102-due-7', 'dr-df104-due-30']);
  assert.equal(store.read('disclosureReminders').length, 4);
});

test('STORY-018 AC1 failure paths: reminder not sent, user not notified, retries capped then administrators alerted', () => {
  const { ctx, store } = makeSystem();
  // Delivery fails: recorded as NOT SENT with the reason and retried next run.
  const run = runDisclosureReminders(ctx, 'sys-scheduler', { asOf: '2026-12-10', deliver: () => { throw new Error('notice service timed out after 2000 ms'); } });
  assert.equal(run.failed, 2);
  assert.deepEqual(run.reminders.map((r) => [r.status, r.attempts, r.error]), [['not sent', 1, 'delivery failed: notice service timed out after 2000 ms'], ['not sent', 1, 'delivery failed: notice service timed out after 2000 ms']]);
  assert.ok(newAudit(store).some((e) => e.outcome === 'failed' && /Reminder NOT sent \(attempt 1 of 3\).*retried on the next run/.test(e.summary)));
  const ok = runDisclosureReminders(ctx, 'sys-scheduler', { asOf: '2026-12-10' });
  assert.deepEqual(ok.reminders.map((r) => [r.status, r.attempts]), [['sent', 2], ['sent', 2]]);
  // Nobody to notify: the only disclosure officer is deactivated.
  const { ctx: c2, store: s2 } = makeSystem();
  const p = s2.get('people', 'p104');
  s2.write([{ collection: 'people', record: { ...p, active: false } }]);
  for (let i = 0; i < MAX_ATTEMPTS; i += 1) runDisclosureReminders(c2, 'sys-scheduler', { asOf: '2026-12-10' });
  const r = s2.get('disclosureReminders', 'dr-df103-overdue');
  assert.deepEqual([r.status, r.attempts, r.error], ['not sent', 3, 'no active disclosure officer to notify']);
  assert.ok(newAudit(s2).some((e) => e.outcome === 'alert' && /could not be delivered after 3 attempts \(no active disclosure officer to notify\)/.test(e.summary)));
  // After the cap, the job stops retrying.
  const fourth = runDisclosureReminders(c2, 'sys-scheduler', { asOf: '2026-12-10' });
  assert.equal(fourth.failed, 0);
  assert.equal(s2.get('disclosureReminders', 'dr-df103-overdue').attempts, 3);
  // Only the job, disclosure officers and administrators run reminders; bad dates are rejected.
  assert.throws(() => runDisclosureReminders(ctx, PEOPLE.vendor, {}), AccessDeniedError);
  assert.throws(() => runDisclosureReminders(ctx, 'sys-scheduler', { asOf: '2026-02-30' }), ValidationError);
});

test('STORY-018 AC2: Given a disclosure event, when it is logged, then the system should maintain an audit history.', () => {
  const { ctx, store, tick } = makeSystem();
  runDisclosureReminders(ctx, 'sys-scheduler', { asOf: '2026-12-10' });
  tick();
  recordDisclosureEvent(ctx, PEOPLE.disclosure, { filingId: 'df104', kind: 'started' });
  tick();
  recordDisclosureEvent(ctx, PEOPLE.disclosure, { filingId: 'df104', kind: 'note', note: 'Draft sent to bond counsel (sample).' });
  tick();
  const { filing, event } = recordDisclosureEvent(ctx, PEOPLE.disclosure, { filingId: 'df103', kind: 'filed', filedOn: '2026-12-10', reference: 'SUB-0001 (sample)' });
  assert.deepEqual([filing.status, filing.filedOn, filing.late, event.id], ['filed', '2026-12-10', true, 'de-0003']);
  assert.equal(store.get('disclosures', 'df104').status, 'in progress');
  const h = disclosureHistory(ctx, PEOPLE.auditor, 'df103');
  assert.equal(h.complete, true);
  assert.deepEqual(h.timeline.map((t) => t.source), ['audit', 'reminder', 'audit']);
  assert.match(h.timeline[2].what, /event notice df103: filed on 2026-12-10 \(reference SUB-0001 \(sample\)\), 2 day\(s\) after the 2026-12-08 due date/);
  assert.match(h.timeline[0].what, /Opened after the second reminder/, 'the sample history before tracking is kept');
  const h4 = disclosureHistory(ctx, PEOPLE.debtManager, 'df104');
  assert.deepEqual(h4.events.map((e) => e.kind), ['started', 'note']);
  assert.equal(h4.complete, true);
  // Once filed, the filing stops getting reminders.
  assert.equal(runDisclosureReminders(ctx, 'sys-scheduler', { asOf: '2026-12-11' }).reminders.filter((r) => r.filingId === 'df103' && !r.skipped).length, 0);
});

test('STORY-018 AC2 failure paths: disclosure not logged, audit history incomplete, system error during logging, bad entries', () => {
  const { ctx, store } = makeSystem();
  // The sample filing df105 is marked filed with no record of the filing: the history says so.
  const h = disclosureHistory(ctx, PEOPLE.auditor, 'df105');
  assert.equal(h.complete, false);
  assert.deepEqual(h.gaps, ['filing df105 is marked filed on 2026-08-05 but its audit history has no record of the filing']);
  // An event whose audit entry is missing is named.
  store.write([{ collection: 'disclosureEvents', record: { id: 'de-0099', filingId: 'df102', kind: 'note', at: '2026-12-10T10:00:00.000Z' } }]);
  assert.ok(disclosureHistory(ctx, PEOPLE.auditor, 'df102').gaps.includes('event de-0099 (note) has no audit entry'));
  // A system error while logging: nothing is recorded, neither the event nor the filing change.
  const write = store.write;
  store.write = (ops) => { if (ops.some((o) => o.collection === 'disclosureEvents')) throw new Error('audit log volume unavailable (simulated)'); return write(ops); };
  assert.throws(() => recordDisclosureEvent(ctx, PEOPLE.disclosure, { filingId: 'df104', kind: 'started' }), /audit log volume unavailable/);
  store.write = write;
  assert.equal(store.get('disclosures', 'df104').status, 'not started');
  // Bad entries are rejected and audited.
  assert.throws(() => recordDisclosureEvent(ctx, PEOPLE.disclosure, { filingId: 'df102', kind: 'filed', filedOn: '2027-01-02', reference: '' }), (e) => /filed date 2027-01-02 is in the future/.test(e.errors.map((x) => x.message).join()) && /filing reference/.test(e.errors.map((x) => x.message).join()));
  assert.throws(() => recordDisclosureEvent(ctx, PEOPLE.disclosure, { filingId: 'df101', kind: 'filed', filedOn: '2026-12-05', reference: 'x' }), /already filed on 2026-12-04; only a note can be added/);
  assert.throws(() => recordDisclosureEvent(ctx, PEOPLE.disclosure, { filingId: 'df999', kind: 'note', note: 'hello there' }), /no disclosure filing df999/);
  assert.throws(() => recordDisclosureEvent(ctx, PEOPLE.analyst, { filingId: 'df102', kind: 'started' }), /may not record disclosure events/);
  assert.throws(() => disclosureHistory(ctx, PEOPLE.vendor, 'df102'), AccessDeniedError);
  assert.equal(newAudit(store).filter((e) => e.recordType === FILING_RECORD && e.outcome === 'rejected').length, 3);
});

test('STORY-018 Trust: The system logs all disclosure activities with timestamps and user actions.', async () => {
  const { ctx, store, tick } = makeSystem();
  runDisclosureReminders(ctx, PEOPLE.disclosure, { asOf: '2026-12-10' });
  tick();
  recordDisclosureEvent(ctx, PEOPLE.disclosure, { filingId: 'df102', kind: 'note', note: 'Auditor letter received (sample).' });
  tick();
  recordDisclosureEvent(ctx, PEOPLE.admin, { filingId: 'df102', kind: 'filed', filedOn: '2026-12-10', reference: 'SUB-0002 (sample)' });
  const a = newAudit(store);
  const reminders = a.filter((e) => e.recordType === REMINDER_RECORD);
  assert.deepEqual(reminders.map((e) => e.action), ['remind', 'remind', 'run']);
  assert.ok(reminders.every((e) => e.actorName === 'Priya Nair' && e.at === '2026-12-10T15:00:00.000Z'));
  const filing = a.filter((e) => e.recordType === FILING_RECORD);
  assert.deepEqual(filing.map((e) => [e.action, e.actorName, e.actorRole, e.at]), [['note', 'Priya Nair', 'disclosure officer', '2026-12-10T15:01:00.000Z'], ['filed', 'Wei Chen', 'administrator', '2026-12-10T15:02:00.000Z']]);
  assert.deepEqual(filing[1].before, { status: 'in progress', filedOn: null });
  assert.deepEqual(filing[1].after, { status: 'filed', filedOn: '2026-12-10' });
  assert.deepEqual(filing[1].details.by, { id: 'p107', name: 'Wei Chen', role: 'administrator' });
  const report = await generateComplianceReport(ctx, PEOPLE.auditor, { periodStart: '2026-12-01', periodEnd: '2026-12-10' });
  assert.equal(report.checks.find((c) => c.id === 'audit-trail').status, 'pass', 'every reminder and event record has its audit entry');
});
