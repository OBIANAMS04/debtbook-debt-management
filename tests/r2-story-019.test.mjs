// STORY-019 — The debt management platform as the system of record for all debt obligations.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  enterObligation, reviseObligation, registerBaseline, verifySystemOfRecord, contentHash, REGISTER_RECORD,
  advanceStage, recordPayment, generateComplianceReport, AccessDeniedError, ValidationError, DebtBookError,
} from '../app/core/index.mjs';
import { makeSystem, newAudit, PEOPLE } from './r0-fixture.mjs';

const NEW = { name: 'Sample Toll Revenue Notes, Series 2026', debtType: 'note', originalAmount: '12,000,000', outstandingBalance: '12,000,000', issueDate: '2026-12-01', maturityDate: '2029-12-01', interestRate: '3', rateType: 'fixed', coverageRatio: '2.1', status: 'active', owner: 'p102' };

test('STORY-019 AC1: Given a debt obligation, when I enter it into the platform, then it should be recorded as the system of record.', async () => {
  const { ctx, store } = makeSystem();
  const base = await registerBaseline(ctx, PEOPLE.admin);
  assert.deepEqual(base.added, ['do101', 'do102', 'do103', 'do104', 'do105', 'do106']);
  assert.deepEqual((await registerBaseline(ctx, PEOPLE.admin)).added, [], 'registering twice adds nothing');
  const { debt, register } = await enterObligation(ctx, PEOPLE.debtManager, NEW);
  assert.equal(debt.id, 'do107');
  assert.deepEqual([debt.originalAmount, debt.outstandingBalance, debt.owner, debt.version], [12000000, 12000000, 'p102', 1]);
  assert.equal(register.id, 'sor-do107');
  assert.equal(register.versions.length, 1);
  assert.equal(register.versions[0].prevHash, null);
  assert.equal(register.latestHash, await contentHash(store.get('debts', 'do107')), 'the stored record matches its registered hash');
  assert.match(register.latestHash, /^[0-9a-f]{64}$/);
  const v = await verifySystemOfRecord(ctx, PEOPLE.auditor);
  assert.deepEqual([v.verified, v.inconsistent], [7, 0]);
  assert.equal(v.rows.find((r) => r.debtId === 'do107').status, 'verified');
});

test('STORY-019 AC1 failure paths: obligation not recorded, user unable to access the platform, bad entries', async () => {
  const { ctx, store } = makeSystem();
  // Data entry errors: nothing is recorded and nothing is registered.
  await assert.rejects(enterObligation(ctx, PEOPLE.debtManager, { ...NEW, originalAmount: '' }), ValidationError);
  assert.equal(store.read('obligationRegister').length, 0);
  // The record lands but does not match what was registered (the store altered it): reported as NOT recorded.
  const write = store.write;
  store.write = (ops) => write(ops.map((o) => (o.collection === 'debts' && o.record.version === 1 && o.record.name === NEW.name ? { ...o, record: { ...o.record, outstandingBalance: 1 } } : o)));
  const enter = enterObligation(ctx, PEOPLE.debtManager, NEW);
  store.write = write;
  // (The register hashes what createDebt returned; the stored copy differs, so the read-back fails.)
  await assert.rejects(enter, (e) => e instanceof DebtBookError && e.code === 'not-recorded' && /was not confirmed as recorded in the system of record/.test(e.message));
  assert.equal(newAudit(store).at(-1).outcome, 'failed');
  // Users who cannot use the platform are told why, and the refusal is logged.
  await assert.rejects(enterObligation(ctx, PEOPLE.vendor, NEW), (e) => e instanceof AccessDeniedError && /vendor staff role may not/.test(e.message));
  await assert.rejects(enterObligation(ctx, PEOPLE.deactivated, NEW), /deactivated in TxDOT identity management/);
  await assert.rejects(enterObligation(ctx, 'p999', NEW), /not known to TxDOT identity management/);
  await assert.rejects(verifySystemOfRecord(ctx, PEOPLE.vendor), /may not verify the system of record/);
  await assert.rejects(registerBaseline(ctx, PEOPLE.analyst), /may not register obligations/);
});

test('STORY-019 AC2: Given an update to a debt obligation, when I make changes, then the system should reflect them accurately.', async () => {
  const { ctx, store, tick } = makeSystem();
  await registerBaseline(ctx, PEOPLE.admin);
  tick();
  const r = await reviseObligation(ctx, PEOPLE.debtManager, 'do102', { outstandingBalance: '350,000,000', coverageRatio: '1.5' }, { expectedVersion: 1 });
  assert.deepEqual(r.changed, ['outstandingBalance', 'coverageRatio']);
  assert.deepEqual(r.after, { outstandingBalance: 350000000, coverageRatio: 1.5 });
  const saved = store.get('debts', 'do102');
  assert.deepEqual([saved.outstandingBalance, saved.coverageRatio, saved.version], [350000000, 1.5, 2]);
  assert.equal(r.register.versions.length, 2);
  assert.equal(r.register.versions[1].prevHash, r.register.versions[0].hash, 'version 2 links to version 1');
  assert.equal(r.register.latestHash, await contentHash(saved));
  // Changes made through the platform's other screens are registered as new versions when the book is verified.
  tick();
  advanceStage(ctx, PEOPLE.debtManager, { debtId: 'do105', to: 'closed', reason: 'final payment reconciled' });
  tick();
  const line = store.get('debts', 'do104').schedule[0];
  recordPayment(ctx, PEOPLE.analyst, { debtId: 'do104', lineId: line.id, paidOn: '2026-12-10', amount: 25612500 });
  const v = await verifySystemOfRecord(ctx, PEOPLE.auditor);
  assert.deepEqual(v.caughtUp.sort(), ['do104', 'do105']);
  assert.equal(v.inconsistent, 0);
  assert.equal(store.get('obligationRegister', 'sor-do104').latestVersion, store.get('debts', 'do104').version);
});

test('STORY-019 AC2 failure paths: update not reflected, system-of-record inconsistency, altered history, stale edits', async () => {
  const { ctx, store } = makeSystem();
  await assert.rejects(reviseObligation(ctx, PEOPLE.debtManager, 'do101', { coverageRatio: 3 }, { expectedVersion: 1 }), /not in the system of record yet/);
  await registerBaseline(ctx, PEOPLE.admin);
  await reviseObligation(ctx, PEOPLE.admin, 'do101', { coverageRatio: 3 }, { expectedVersion: 1 });
  await assert.rejects(reviseObligation(ctx, PEOPLE.debtManager, 'do101', { coverageRatio: 3.3 }, { expectedVersion: 1 }), /changed by someone else since you opened it/);
  assert.equal(store.get('debts', 'do101').coverageRatio, 3);
  // A change made outside the platform (no audit entry, no new version) is named.
  const d = store.get('debts', 'do103');
  store.write([{ collection: 'debts', record: { ...d, outstandingBalance: 1 } }]);
  // A rewritten history (a version that no longer links to the one before) is named.
  const reg = store.get('obligationRegister', 'sor-do101');
  store.write([{ collection: 'obligationRegister', record: { ...reg, versions: [reg.versions[0], { ...reg.versions[1], prevHash: '0'.repeat(64) }] } }]);
  // A bond issue that disagrees with its debt, and one pointing at a debt that is not on the book.
  const bond = store.read('bonds')[0];
  store.write([{ collection: 'bonds', record: { ...bond, parAmount: bond.parAmount + 1 } }, { collection: 'bonds', record: { ...bond, id: 'bi999', seriesName: 'Ghost Series', debtId: 'do999' } }]);
  const v = await verifySystemOfRecord(ctx, PEOPLE.auditor);
  const issues = Object.fromEntries(v.rows.map((r) => [r.debtId, r.issues.join(' | ')]));
  assert.match(issues.do103, /does not match its registered version 1: it was changed outside the platform/);
  assert.match(issues.do101, /version 2 does not link to version 1: the history was altered/);
  assert.match(issues[bond.debtId], /par .* differs from the record's original amount/);
  assert.match(issues.do999, /points at do999, which is not in the debt book/);
  assert.equal(newAudit(store).at(-1).outcome, 'alert');
});

test('STORY-019 Trust: The system logs all debt obligation entries and updates with user and timestamp.', async () => {
  const { ctx, store, tick } = makeSystem();
  await registerBaseline(ctx, PEOPLE.admin);
  tick();
  await enterObligation(ctx, PEOPLE.debtManager, NEW);
  tick();
  await reviseObligation(ctx, PEOPLE.admin, 'do107', { outstandingBalance: '11000000' }, { expectedVersion: 1 });
  const a = newAudit(store);
  const debt = a.filter((e) => e.recordType === 'Debt' && e.recordId === 'do107');
  assert.deepEqual(debt.map((e) => [e.action, e.actorName, e.at]), [['create', 'Elena Ruiz', '2026-12-10T15:01:00.000Z'], ['update', 'Wei Chen', '2026-12-10T15:02:00.000Z']]);
  const reg = a.filter((e) => e.recordType === REGISTER_RECORD && e.recordId === 'sor-do107');
  assert.deepEqual(reg.map((e) => [e.action, e.actorId, e.details.version]), [['enter', 'p101', 1], ['revise', 'p107', 2]]);
  assert.equal(reg[1].details.sourceAuditId, debt[1].id, 'each registered version points at the audit entry of the change');
  const versions = store.get('obligationRegister', 'sor-do107').versions;
  assert.deepEqual(versions.map((v) => [v.by, v.at]), [['p101', '2026-12-10T15:01:00.000Z'], ['p107', '2026-12-10T15:02:00.000Z']]);
  // A version whose audit entry is lost is reported by verification; the compliance audit finds the register audited.
  const report = await generateComplianceReport(ctx, PEOPLE.auditor, { periodStart: '2026-12-01', periodEnd: '2026-12-10' });
  assert.equal(report.checks.find((c) => c.id === 'audit-trail').status, 'pass');
  const r = store.get('obligationRegister', 'sor-do107');
  store.write([{ collection: 'obligationRegister', record: { ...r, versions: r.versions.map((v, i) => (i === 1 ? { ...v, auditId: 'au-gone' } : v)) } }]);
  const v = await verifySystemOfRecord(ctx, PEOPLE.auditor);
  assert.match(v.rows.find((x) => x.debtId === 'do107').issues.join(), /version 2 names audit entry au-gone, which is missing/);
});
