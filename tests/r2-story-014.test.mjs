// STORY-014 — Debt record accuracy and streamlined audit preparation.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  updateDebtRecord, checkRecordAccuracy, recordIssues, prepareAuditPack, AUDIT_PACK_SECTIONS, AUDIT_PACK_RECORD, recordPayment,
  AccessDeniedError, ValidationError, DebtBookError, StoreUnavailableError,
} from '../app/core/index.mjs';
import { makeSystem, newAudit, PEOPLE } from './r0-fixture.mjs';

test('STORY-014 AC1: Given existing debt records, when I update them, then the system should reflect changes accurately.', () => {
  const { ctx, store } = makeSystem();
  const r = updateDebtRecord(ctx, PEOPLE.debtManager, 'do102', { outstandingBalance: '350,000,000.00', coverageRatio: '1.5', owner: 'p102' }, { expectedVersion: 1 });
  assert.equal(r.verified, true);
  assert.deepEqual(r.changed, ['outstandingBalance', 'coverageRatio', 'owner']);
  assert.deepEqual(r.before, { outstandingBalance: 356800000, coverageRatio: 1.45, owner: 'p101' });
  assert.deepEqual(r.after, { outstandingBalance: 350000000, coverageRatio: 1.5, owner: 'p102' });
  const saved = store.get('debts', 'do102');
  assert.deepEqual([saved.outstandingBalance, saved.coverageRatio, saved.owner, saved.version], [350000000, 1.5, 'p102', 2]);
  assert.equal(saved.originalAmount, 410000000, 'fields not changed stay exactly as they were');
  assert.deepEqual(saved.schedule, store.get('debts', 'do102').schedule);
  // A second update on the new version works; the accuracy check still finds every record consistent.
  updateDebtRecord(ctx, PEOPLE.admin, 'do102', { interestRate: '3.3' }, { expectedVersion: 2 });
  assert.equal(store.get('debts', 'do102').interestRate, 3.3);
  const acc = checkRecordAccuracy(ctx);
  assert.deepEqual([acc.accurate, acc.inaccurate], [6, 0]);
  // No real change: nothing saved, no version bump.
  assert.deepEqual(updateDebtRecord(ctx, PEOPLE.admin, 'do102', { interestRate: 3.3 }, { expectedVersion: 3 }).changed, []);
  assert.equal(store.get('debts', 'do102').version, 3);
});

test('STORY-014 AC1 failure paths: data entry errors, stale edits, inaccurate records, updates that are not logged', () => {
  const { ctx, store } = makeSystem();
  const was = store.get('debts', 'do101');
  const errs = (changes, opts = { expectedVersion: 1 }, id = 'do101') => {
    try {
      updateDebtRecord(ctx, PEOPLE.debtManager, id, changes, opts);
    } catch (e) {
      assert.ok(e instanceof ValidationError, e.message);
      return e.errors.map((x) => x.message).join(' | ');
    }
    assert.fail('expected a rejection');
  };
  assert.match(errs({ outstandingBalance: 'abc' }), /outstanding balance must be a dollar amount/);
  assert.match(errs({ maturityDate: '2018-01-01' }), /maturity date must be after the issue date/);
  assert.match(errs({ originalAmount: 1 }), /originalAmount cannot be changed here/);
  assert.match(errs({ outstandingBalance: '1000' }), /would be less than the \$22,400,000.00 of unpaid principal still scheduled/);
  assert.match(errs({ status: 'paid off' }), /cannot mark paid off with \$702,150,000.00 outstanding/);
  assert.match(errs({ owner: 'p109' }), /deactivated account/);
  // A stale edit: someone else saved first.
  updateDebtRecord(ctx, PEOPLE.admin, 'do101', { coverageRatio: 3.0 }, { expectedVersion: 1 });
  assert.match(errs({ coverageRatio: 3.2 }), /was changed by someone else since you opened it \(you had version 1, it is now version 2\)/);
  assert.equal(store.get('debts', 'do101').coverageRatio, 3.0, 'the other person\'s change was not overwritten');
  assert.equal(store.get('debts', 'do101').outstandingBalance, was.outstandingBalance);
  // Inaccurate records are found and named.
  const bad = { ...was, status: 'paid off', schedule: [...was.schedule, { id: 'x', dueDate: '2027-10-01', principalDue: 800000000, interestDue: 0, status: 'upcoming' }] };
  const issues = recordIssues(bad, { people: store.read('people'), asOf: '2026-12-10' });
  assert.ok(issues.some((i) => /marked paid off with \$702,150,000.00 outstanding/.test(i)));
  assert.ok(issues.some((i) => /unpaid scheduled principal \$822,400,000.00 is more than/.test(i)));
  store.write([{ collection: 'debts', record: bad }]);
  assert.equal(checkRecordAccuracy(ctx).inaccurate, 1);
  // An update whose audit entry does not land is caught on read-back and reported, never shown as saved.
  const { ctx: c2, store: s2 } = makeSystem();
  const write = s2.write;
  s2.write = (ops) => write(ops.filter((o) => !(o.collection === 'audit' && o.record.recordType === 'Debt' && o.record.outcome === 'ok')));
  assert.throws(() => updateDebtRecord(c2, PEOPLE.debtManager, 'do103', { coverageRatio: 2.7 }, { expectedVersion: 1 }), (e) => e instanceof DebtBookError && e.code === 'update-not-logged' && /has no complete audit entry; it has been flagged/.test(e.message));
  s2.write = write;
  assert.equal(newAudit(s2).at(-1).outcome, 'failed');
  // Unauthorized edits are refused.
  assert.throws(() => updateDebtRecord(ctx, PEOPLE.auditor, 'do104', { coverageRatio: 2 }, { expectedVersion: 1 }), AccessDeniedError);
});

test('STORY-014 AC2: Given an audit preparation task, when I generate reports, then the system should streamline the process.', async () => {
  const { ctx, store, tick } = makeSystem();
  updateDebtRecord(ctx, PEOPLE.debtManager, 'do102', { coverageRatio: 1.5 }, { expectedVersion: 1 });
  tick();
  const line = store.get('debts', 'do104').schedule[0];
  recordPayment(ctx, PEOPLE.analyst, { debtId: 'do104', lineId: line.id, paidOn: '2026-12-10', amount: 25612500 });
  tick();
  assert.throws(() => updateDebtRecord(ctx, PEOPLE.vendor, 'do101', { name: 'x' }), AccessDeniedError);
  tick();
  const pack = await prepareAuditPack(ctx, PEOPLE.auditor, { periodStart: '2026-12-01', periodEnd: '2026-12-31' });
  // One step produces every section the auditor needs.
  assert.equal(pack.steps, 1);
  assert.deepEqual(pack.sections.map((s) => s.id), AUDIT_PACK_SECTIONS.map((s) => s.id));
  assert.deepEqual(pack.sections.map((s) => s.id), ['accuracy', 'changes', 'unlogged', 'payments', 'attempts']);
  assert.equal(pack.status, 'ready');
  const changes = pack.sections.find((s) => s.id === 'changes').rows;
  const upd = changes.find((r) => r.recordId === 'do102' && r.action === 'update');
  assert.deepEqual([upd.before, upd.after], [{ coverageRatio: 1.45 }, { coverageRatio: 1.5 }]);
  assert.match(upd.user, /Elena Ruiz \(p101, debt manager\)/);
  const pay = pack.sections.find((s) => s.id === 'payments').rows.find((r) => r.debtId === 'do104');
  assert.deepEqual([pay.due, pay.paid, pay.match], [25612500, 25612500, true]);
  assert.ok(pack.sections.find((s) => s.id === 'attempts').rows.some((r) => /Sam Quinn/.test(r.user)));
  assert.match(pack.digest, /^[0-9a-f]{64}$/);
  assert.deepEqual(pack.generatedBy, { id: 'p106', name: 'Leah Okafor', role: 'auditor' });
  assert.equal(store.read('auditPacks').length, 1);
});

test('STORY-014 AC2 failure paths: report generation fails, system downtime during audit prep, unlogged changes found, bad period, no access', async () => {
  const { ctx, store } = makeSystem();
  // A section that cannot be produced is named; the pack is marked incomplete and the failure audited.
  const broken = [...AUDIT_PACK_SECTIONS.slice(0, 2), { id: 'boom', title: 'Ledger extract', run: () => { throw new Error('ledger extract timed out'); } }];
  const p = await prepareAuditPack(ctx, PEOPLE.auditor, { periodStart: '2026-12-01', periodEnd: '2026-12-31', sections: broken });
  assert.equal(p.status, 'incomplete');
  assert.match(p.sections[2].note, /could not be produced: ledger extract timed out/);
  assert.equal(newAudit(store).at(-1).outcome, 'failed');
  // A change made outside the system (no audit entry) shows up as a finding.
  const d = store.get('debts', 'do103');
  store.write([{ collection: 'debts', record: { ...d, coverageRatio: 9.9, version: 2, updatedAt: '2026-12-09T10:00:00.000Z' } }]);
  const q = await prepareAuditPack(ctx, PEOPLE.auditor, { periodStart: '2026-12-01', periodEnd: '2026-12-31' });
  assert.equal(q.status, 'findings');
  assert.ok(q.sections.find((s) => s.id === 'unlogged').rows.some((r) => /do103 .* but the change has no audit entry/.test(r)));
  // Downtime: nothing is produced, nothing partial is saved, and the message says so.
  const before = store.read('auditPacks').length;
  // The store goes down after the auditor is signed in and authorized, while the pack is being prepared.
  const read = store.read;
  store.read = (col) => { if (col === 'debts') throw new StoreUnavailableError('The data store could not be read. Nothing was changed.'); return read(col); };
  await assert.rejects(prepareAuditPack(ctx, PEOPLE.auditor, { periodStart: '2026-12-01', periodEnd: '2026-12-31' }), (e) => e.code === 'audit-prep-unavailable' && /no audit pack was produced and nothing was saved/.test(e.message));
  store.read = read;
  assert.equal(store.read('auditPacks').length, before);
  await assert.rejects(prepareAuditPack(ctx, PEOPLE.auditor, { periodStart: '2026-12-31', periodEnd: '2026-12-01' }), ValidationError);
  await assert.rejects(prepareAuditPack(ctx, PEOPLE.vendor, { periodStart: '2026-12-01', periodEnd: '2026-12-31' }), /may not prepare audit packs/);
});

test('STORY-014 Trust: The system logs all updates to debt records with user and timestamp.', async () => {
  const { ctx, store, tick } = makeSystem();
  updateDebtRecord(ctx, PEOPLE.debtManager, 'do101', { coverageRatio: 3.2 }, { expectedVersion: 1 });
  tick();
  updateDebtRecord(ctx, PEOPLE.admin, 'do101', { interestRate: 4.05, name: 'State Highway Fund Revenue Bonds, Series 2019 (restated)' }, { expectedVersion: 2 });
  tick();
  assert.throws(() => updateDebtRecord(ctx, PEOPLE.debtManager, 'do101', { outstandingBalance: -1 }, { expectedVersion: 3 }), ValidationError);
  const entries = newAudit(store).filter((e) => e.recordType === 'Debt' && e.recordId === 'do101');
  assert.deepEqual(entries.map((e) => [e.actorId, e.actorName, e.outcome]), [['p101', 'Elena Ruiz', 'ok'], ['p107', 'Wei Chen', 'ok'], ['p101', 'Elena Ruiz', 'rejected']]);
  assert.deepEqual(entries.map((e) => e.at), ['2026-12-10T15:00:00.000Z', '2026-12-10T15:01:00.000Z', '2026-12-10T15:02:00.000Z']);
  assert.deepEqual(entries[1].before, { name: 'State Highway Fund Revenue Bonds, Series 2019', interestRate: 4 });
  assert.deepEqual(entries[1].after, { name: 'State Highway Fund Revenue Bonds, Series 2019 (restated)', interestRate: 4.05 });
  assert.ok(Math.abs(Date.parse(store.get('debts', 'do101').updatedAt) - Date.parse(entries[1].at)) < 1000, 'the record and its audit entry carry the same time');
  // The audit pack itself is logged with the user and time.
  const pack = await prepareAuditPack(ctx, PEOPLE.analyst, { periodStart: '2026-12-01', periodEnd: '2026-12-31' });
  const e = newAudit(store).find((x) => x.recordType === AUDIT_PACK_RECORD);
  assert.deepEqual([e.recordId, e.actorName, e.actorRole, e.at], [pack.id, 'Marcus Bell', 'finance analyst', pack.generatedAt]);
  assert.equal(pack.sections.find((s) => s.id === 'unlogged').status, 'pass');
});
