// STORY-001 — Create and manage debt records. One test per acceptance criterion, plus the failure paths the story names.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createDebt, updatePaymentSchedule, updateDebt, getDebt, ValidationError, AccessDeniedError, StoreUnavailableError } from '../app/core/index.mjs';
import { makeSystem, newAudit, PEOPLE } from './r0-fixture.mjs';

const NEW_DEBT = {
  name: 'Texas Mobility Fund Notes, Series 2026',
  debtType: 'note',
  originalAmount: '250,000,000',
  outstandingBalance: '250000000',
  issueDate: '2026-12-01',
  maturityDate: '2031-12-01',
  interestRate: '3.75',
  rateType: 'fixed',
  coverageRatio: '2.4',
  owner: PEOPLE.debtManager,
};

test('STORY-001 AC1: Given a new debt record, when I enter the details, then the system saves it correctly.', () => {
  const { ctx, store } = makeSystem();
  const saved = createDebt(ctx, PEOPLE.debtManager, NEW_DEBT);
  assert.equal(saved.id, 'do107');
  const reread = getDebt(ctx, saved.id);
  assert.deepEqual(
    { name: reread.name, type: reread.debtType, orig: reread.originalAmount, out: reread.outstandingBalance, issue: reread.issueDate, mat: reread.maturityDate, rate: reread.interestRate, cov: reread.coverageRatio, owner: reread.owner, status: reread.status },
    { name: NEW_DEBT.name, type: 'note', orig: 250000000, out: 250000000, issue: '2026-12-01', mat: '2031-12-01', rate: 3.75, cov: 2.4, owner: 'p101', status: 'active' },
  );
  assert.equal(store.read('debts').length, 7);
});

test('STORY-001 AC1 failure path: invalid debt record data is rejected with every reason, and nothing is saved', () => {
  const { ctx, store } = makeSystem();
  assert.throws(
    () => createDebt(ctx, PEOPLE.debtManager, { ...NEW_DEBT, name: '', originalAmount: '-5', outstandingBalance: 'lots', maturityDate: '2020-01-01', owner: PEOPLE.deactivated }),
    (err) => {
      assert.ok(err instanceof ValidationError);
      const fields = err.errors.map((e) => e.field).sort();
      assert.deepEqual(fields, ['maturityDate', 'name', 'originalAmount', 'outstandingBalance', 'owner'].sort());
      assert.match(err.message, /^Debt record not saved: name is required/);
      return true;
    },
  );
  assert.equal(store.read('debts').length, 6, 'nothing saved');
  const [rejected] = newAudit(store);
  assert.equal(rejected.outcome, 'rejected');
  assert.match(rejected.summary, /Nothing was saved/);
});

test('STORY-001 AC2: Given an existing debt record, when I update the payment schedule, then the system reflects the changes.', () => {
  const { ctx } = makeSystem();
  const before = getDebt(ctx, 'do104');
  assert.equal(before.schedule.length, 1);
  const lines = [
    ...before.schedule,
    { dueDate: '2027-03-15', principalDue: '25000000', interestDue: '540000', status: 'upcoming' },
  ];
  lines[0] = { ...lines[0], principalDue: 30000000 };
  const updated = updatePaymentSchedule(ctx, PEOPLE.debtManager, 'do104', lines);
  const reread = getDebt(ctx, 'do104');
  assert.deepEqual(reread.schedule, updated.schedule);
  assert.equal(reread.schedule.length, 2);
  assert.equal(reread.schedule[0].principalDue, 30000000);
  assert.deepEqual(reread.schedule[1], { id: reread.schedule[1].id, dueDate: '2027-03-15', principalDue: 25000000, interestDue: 540000, status: 'upcoming' });
  assert.equal(reread.version, before.version + 1);
});

test('STORY-001 AC2 failure path: a schedule line outside the debt term or with a bad amount is refused and the old schedule stays', () => {
  const { ctx } = makeSystem();
  const before = getDebt(ctx, 'do104');
  assert.throws(() => updatePaymentSchedule(ctx, PEOPLE.debtManager, 'do104', [{ dueDate: '2035-01-01', principalDue: 'abc', interestDue: 0 }]), (err) => err instanceof ValidationError && /outside the debt's term/.test(err.message) && /principal must be/.test(err.message));
  assert.deepEqual(getDebt(ctx, 'do104').schedule, before.schedule);
});

test('STORY-001 AC3 (Trust): All changes to debt records are logged for audit purposes.', () => {
  const { ctx, store, tick } = makeSystem();
  const created = createDebt(ctx, PEOPLE.debtManager, NEW_DEBT);
  tick();
  updateDebt(ctx, PEOPLE.admin, created.id, { outstandingBalance: '240000000' });
  tick();
  updatePaymentSchedule(ctx, PEOPLE.debtManager, created.id, [{ dueDate: '2027-06-01', principalDue: 10000000, interestDue: 4687500 }]);
  const log = newAudit(store);
  assert.equal(log.length, 3, 'one entry per change');
  const [c, u, s] = log;
  assert.deepEqual([c.action, c.recordType, c.recordId, c.actorId, c.actorName, c.outcome], ['create', 'Debt', created.id, 'p101', 'Elena Ruiz', 'ok']);
  assert.equal(c.before, null);
  assert.equal(c.after.name, NEW_DEBT.name);
  assert.deepEqual([u.actorId, u.before, u.after], ['p107', { outstandingBalance: 250000000 }, { outstandingBalance: 240000000 }]);
  assert.deepEqual(s.before, []);
  assert.equal(s.after[0].dueDate, '2027-06-01');
  assert.ok(c.at < u.at && u.at < s.at, 'each entry has its own timestamp');
  assert.throws(() => store.write([{ collection: 'audit', record: { ...c, summary: 'tampered' } }]), /append-only/);
});

test('STORY-001 failure path: an unauthorized access attempt is refused, changes nothing, and is itself logged', () => {
  const { ctx, store } = makeSystem();
  for (const who of [PEOPLE.vendor, PEOPLE.deactivated, 'p999']) {
    assert.throws(() => createDebt(ctx, who, NEW_DEBT), AccessDeniedError);
  }
  assert.equal(store.read('debts').length, 6);
  const refused = newAudit(store);
  assert.equal(refused.length, 3);
  assert.ok(refused.every((e) => e.outcome === 'refused' && /^Refused:/.test(e.summary)));
  assert.match(refused[1].summary, /deactivated/);
});

test('STORY-001 failure path: a database connection failure saves nothing and says so', () => {
  const { ctx, store } = makeSystem();
  store.setAvailable(false);
  assert.throws(() => createDebt(ctx, PEOPLE.debtManager, NEW_DEBT), (err) => err instanceof StoreUnavailableError && /Nothing was changed/.test(err.message));
  store.setAvailable(true);
  assert.equal(store.read('debts').length, 6);
  assert.equal(newAudit(store).length, 0, 'no audit entry without its change');
});
