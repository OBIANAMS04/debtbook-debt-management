// STORY-013 — Municipal bond issuances, payment schedules and disclosures.
import test from 'node:test';
import assert from 'node:assert/strict';
import { issueBond, processDuePayments, recordPayment, generateSchedule, ValidationError, AccessDeniedError, StoreUnavailableError } from '../app/core/index.mjs';
import { makeSystem, newAudit, PEOPLE } from './r0-fixture.mjs';

const ISSUE = { seriesName: 'Series 2026C', parAmount: '120,000,000', interestRate: '4.25', issueDate: '2026-12-15', finalMaturity: '2031-12-01', frequency: 'semiannual', coverageRatio: '2.2' };

test('STORY-013 AC1: Given a new bond issuance, when I enter the details, then the system should track and schedule payments.', () => {
  const { ctx, store } = makeSystem();
  const { bond, debt } = issueBond(ctx, PEOPLE.debtManager, ISSUE);
  assert.equal(bond.id, 'bi105');
  assert.equal(bond.debtId, debt.id);
  assert.equal(debt.debtType, 'bond');
  assert.equal(debt.outstandingBalance, 120000000);
  // Semiannual, stepping back from 1 Dec 2031: 1 Jun 2027 ... 1 Dec 2031 = 10 payments.
  assert.equal(debt.schedule.length, 10);
  assert.equal(debt.schedule[0].dueDate, '2027-06-01');
  assert.equal(debt.schedule.at(-1).dueDate, '2031-12-01', 'the last payment is on final maturity');
  assert.equal(debt.schedule.reduce((t, l) => t + l.principalDue, 0), 120000000, 'principal adds up to par');
  assert.equal(debt.schedule[0].interestDue, 2550000, '120M x 4.25% / 2');
  assert.equal(debt.schedule[1].interestDue, 2295000, 'interest falls with the balance');
  assert.ok(debt.schedule.every((l) => l.status === 'upcoming'));
  assert.ok(store.get('debts', debt.id) && store.get('bonds', bond.id), 'both tracked');
});

test('STORY-013 AC1 failure path: incorrect bond details are rejected with every reason, and nothing is saved', () => {
  const { ctx, store } = makeSystem();
  assert.throws(
    () => issueBond(ctx, PEOPLE.debtManager, { seriesName: 'Series 2019', parAmount: '0', interestRate: '22', issueDate: '2026-02-30', finalMaturity: 'soon', frequency: 'monthly' }),
    (err) => err instanceof ValidationError && err.errors.map((e) => e.field).sort().join() === 'finalMaturity,frequency,interestRate,issueDate,parAmount,seriesName'.split(',').sort().join(),
  );
  assert.equal(store.read('bonds').length, 4);
  assert.equal(newAudit(store)[0].outcome, 'rejected');
});

test('STORY-013 AC1 failure path: a schedule that cannot be generated stops the issuance', () => {
  assert.equal(generateSchedule({ parAmount: 1, interestRate: 1, issueDate: '2026-03-01', finalMaturity: '2026-03-01', frequency: 'semiannual' }, 'x').length, 0, 'no payment date after issue');
  const { ctx } = makeSystem();
  assert.throws(() => issueBond(ctx, PEOPLE.debtManager, { ...ISSUE, finalMaturity: '2027-03-01' }), /at least one semiannual period/);
});

test('STORY-013 AC2: Given a scheduled payment, when it is due, then the system should automate the financial reporting.', () => {
  const { ctx, store } = makeSystem();
  const { debt } = issueBond(ctx, PEOPLE.debtManager, ISSUE);
  const notYet = processDuePayments(ctx, 'sys-scheduler', { asOf: '2027-03-31' });
  assert.equal(notYet.processed.length, 0, 'nothing is due before 1 Apr 2027');
  const run = processDuePayments(ctx, 'sys-scheduler', { asOf: '2027-06-01' });
  // Due by 1 Jun 2027: the three sample bonds' 1 Apr lines and the new issue's first payment.
  assert.equal(run.processed.length, 4);
  const mine = run.processed.find((p) => p.report.debtId === debt.id);
  assert.equal(mine.report.kind, 'Debt-service payment report');
  assert.equal(mine.report.total, 12000000 + 2550000);
  assert.deepEqual(mine.report.accountingLines.map((l) => l.account), ['Bonds payable (principal)', 'Interest expense', 'Cash — debt service fund']);
  assert.equal(mine.reminder.kind, 'EMMA continuing-disclosure reminder');
  assert.deepEqual([mine.reminder.status, mine.reminder.recipient, mine.reminder.respondBy], ['sent', 'p104', '2027-06-11']);
  // Idempotent: running again produces nothing new.
  const again = processDuePayments(ctx, 'sys-scheduler', { asOf: '2027-06-01' });
  assert.equal(again.processed.length, 0);
  assert.equal(again.alreadyReported, 4);
  assert.equal(store.read('financialReports').length, 4);
  assert.equal(store.read('reminders').length, 4);
});

test('STORY-013 AC2 failure path: a disclosure reminder with nobody to send to is recorded as NOT sent and audited as a failure', () => {
  const { ctx, store } = makeSystem();
  const people = store.read('people').map((p) => (p.role === 'disclosure officer' ? { ...p, active: false } : p));
  store.write(people.map((record) => ({ collection: 'people', record })));
  const run = processDuePayments(ctx, PEOPLE.debtManager, { asOf: '2027-04-01' });
  assert.ok(run.processed.length > 0);
  assert.ok(run.processed.every((p) => p.reminder.status === 'not sent'));
  const failed = newAudit(store).filter((e) => e.recordType === 'Disclosure reminder');
  assert.ok(failed.every((e) => e.outcome === 'failed' && /NOT sent/.test(e.summary)));
});

test('STORY-013 AC2 failure path: if reporting automation cannot write, nothing is half-done and the next run picks it up', () => {
  const { ctx, store } = makeSystem();
  store.setAvailable(false);
  assert.throws(() => processDuePayments(ctx, 'sys-scheduler', { asOf: '2027-04-01' }), StoreUnavailableError);
  store.setAvailable(true);
  assert.equal(store.read('financialReports').length, 0);
  assert.equal(processDuePayments(ctx, 'sys-scheduler', { asOf: '2027-04-01' }).processed.length, 3);
});

test('STORY-013 AC3 (Trust): The system logs all bond issuance and payment activities with audit history.', () => {
  const { ctx, store, tick } = makeSystem();
  const { bond, debt } = issueBond(ctx, PEOPLE.debtManager, ISSUE);
  tick();
  processDuePayments(ctx, 'sys-scheduler', { asOf: '2027-06-01' });
  tick();
  const line = debt.schedule[0];
  recordPayment(ctx, PEOPLE.analyst, { debtId: debt.id, lineId: line.id, paidOn: '2027-06-01', amount: line.principalDue + line.interestDue });
  const log = newAudit(store);
  const types = log.map((e) => `${e.action}:${e.recordType}`);
  assert.deepEqual(types.slice(0, 2), ['create:Bond issuance', 'create:Payment schedule']);
  assert.equal(log[0].recordId, bond.id);
  assert.equal(log[1].after.length, 10, 'the generated schedule is in the history');
  assert.equal(types.filter((t) => t === 'report:Financial report').length, 5, 'four payments plus the run summary');
  assert.equal(types.filter((t) => t === 'remind:Disclosure reminder').length, 4);
  const pay = log.at(-1);
  assert.equal(pay.recordType, 'Payment');
  assert.deepEqual(pay.before, { status: 'upcoming', outstandingBalance: 120000000 });
  assert.deepEqual(pay.after, { status: 'paid', outstandingBalance: 108000000 });
  assert.ok(log.every((e) => e.at && e.actorId), 'every entry says who and when');
});

test('STORY-013 failure path: the audit log not updating means the change is not made either', () => {
  const { ctx, store } = makeSystem();
  store.setAvailable(false);
  assert.throws(() => issueBond(ctx, PEOPLE.debtManager, ISSUE), StoreUnavailableError);
  store.setAvailable(true);
  assert.equal(store.read('bonds').length, 4);
  assert.equal(newAudit(store).length, 0);
});

test('STORY-013 failure path: unauthorized bond entry and wrong payment amounts are refused and logged', () => {
  const { ctx, store } = makeSystem();
  assert.throws(() => issueBond(ctx, PEOPLE.vendor, ISSUE), AccessDeniedError);
  const d = store.get('debts', 'do101');
  const line = d.schedule.find((l) => l.status === 'upcoming');
  assert.throws(() => recordPayment(ctx, PEOPLE.analyst, { debtId: 'do101', lineId: line.id, paidOn: '2027-04-01', amount: 1 }), /amount must equal/);
  assert.deepEqual(newAudit(store).map((e) => e.outcome), ['refused', 'rejected']);
});
