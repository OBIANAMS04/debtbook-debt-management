// STORY-010 — Complete lifecycle management of debt obligations: issuance, repayment schedule, stages, audit.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  recordIssuance, scheduleRepayment, advanceStage, getLifecycle, lifecycleBoard, LIFECYCLE_RECORD, updateDebt,
  generateComplianceReport, AccessDeniedError, ValidationError, NotFoundError,
} from '../app/core/index.mjs';
import { makeSystem, newAudit, PEOPLE } from './r0-fixture.mjs';

test('STORY-010 AC1: Given a new debt issuance, when it is recorded, then the system tracks its lifecycle.', () => {
  const { ctx, store, tick } = makeSystem();
  // The planned Series 2027 (draft, no coupon yet) is issued.
  const before = getLifecycle(ctx, PEOPLE.analyst, 'do106');
  assert.equal(before.stage, 'draft');
  assert.equal(before.canIssue, true);
  const { debt, event } = recordIssuance(ctx, PEOPLE.debtManager, { debtId: 'do106', interestRate: '4.10', frequency: 'semiannual' });
  assert.equal(debt.status, 'active');
  assert.equal(debt.outstandingBalance, 500000000);
  assert.equal(debt.schedule.length, 50);
  assert.equal(Math.round(debt.schedule.reduce((t, l) => t + l.principalDue, 0) * 100) / 100, 500000000);
  assert.equal(debt.schedule.at(-1).dueDate, '2052-03-01');
  assert.deepEqual([event.id, event.kind, event.fromStage, event.toStage], ['le-0001', 'issue', 'draft', 'active']);
  const life = getLifecycle(ctx, PEOPLE.auditor, 'do106');
  assert.equal(life.stage, 'active');
  assert.equal(life.status, 'tracked');
  assert.deepEqual(life.nextStages, ['paid off']);
  assert.equal(life.events.length, 1);
  assert.equal(life.position.unscheduledPrincipal, 0);
  assert.equal(life.position.nextDue.dueDate, '2027-09-01');
  assert.ok(life.timeline.some((t) => t.source === 'lifecycle' && t.eventId === 'le-0001'));

  // A brand-new debt entered as issued also starts its lifecycle, and the board counts it by stage.
  tick();
  const fresh = recordIssuance(ctx, PEOPLE.admin, { name: 'Sample Toll Revenue Notes, Series 2026', debtType: 'note', parAmount: '12,000,000', interestRate: '3', issueDate: '2026-12-01', maturityDate: '2029-12-01', frequency: 'annual', owner: 'p102' });
  assert.equal(fresh.debt.id, 'do107');
  assert.deepEqual(fresh.debt.schedule.map((l) => [l.dueDate, l.principalDue, l.interestDue]), [['2027-12-01', 4000000, 360000], ['2028-12-01', 4000000, 240000], ['2029-12-01', 4000000, 120000]]);
  // A paid-off debt moves on to closed.
  advanceStage(ctx, PEOPLE.debtManager, { debtId: 'do105', to: 'closed', reason: 'final payment reconciled with the trustee' });
  const board = lifecycleBoard(ctx, PEOPLE.reviewer);
  assert.deepEqual(board.byStage, { draft: 0, active: 6, 'paid off': 0, closed: 1, unknown: 0 });
  assert.equal(board.attention, 0);
  assert.equal(store.read('lifecycleEvents').length, 3);
});

test('STORY-010 AC1 failure paths: data entry errors, a planned debt issued twice, bad stage moves, a tracking failure, and unauthorized lifecycle access', () => {
  const { ctx, store } = makeSystem();
  // Data entry errors: no coupon on the plan, then a mistyped date, zero coupon and an unknown frequency.
  assert.throws(() => recordIssuance(ctx, PEOPLE.debtManager, { debtId: 'do106' }), (e) => e instanceof ValidationError && /coupon rate is required/.test(e.errors[0].message));
  assert.throws(() => recordIssuance(ctx, PEOPLE.debtManager, { name: 'X', parAmount: '1000', interestRate: '0', issueDate: '2026-02-30', maturityDate: '2030-01-01', frequency: 'monthly' }), (e) => {
    const msgs = e.errors.map((x) => x.message).join(' | ');
    return /issue date must be a real date/.test(msgs) && /coupon rate must be above 0/.test(msgs) && /frequency must be semiannual or annual/.test(msgs);
  });
  assert.throws(() => recordIssuance(ctx, PEOPLE.debtManager, { debtId: 'do999', interestRate: 4 }), NotFoundError);
  assert.equal(store.get('debts', 'do106').status, 'draft', 'nothing saved');
  recordIssuance(ctx, PEOPLE.debtManager, { debtId: 'do106', interestRate: 4 });
  assert.throws(() => recordIssuance(ctx, PEOPLE.debtManager, { debtId: 'do106', interestRate: 4 }), /already active; only a planned \(draft\) debt can be issued/);
  // Stage moves the record does not support.
  assert.throws(() => advanceStage(ctx, PEOPLE.debtManager, { debtId: 'do101', to: 'paid off', reason: 'early close' }), /still has \$702,150,000.00 outstanding/);
  assert.throws(() => advanceStage(ctx, PEOPLE.debtManager, { debtId: 'do101', to: 'closed', reason: 'skip ahead' }), /cannot move from active to closed/);
  assert.throws(() => advanceStage(ctx, PEOPLE.debtManager, { debtId: 'do105', to: 'closed', reason: '' }), /reason of at least 5 characters/);
  // Lifecycle tracking failure: a record that cannot be read is shown as a failure and audited; the rest still show.
  const board = lifecycleBoard(ctx, PEOPLE.auditor, { track: (d, ...rest) => { if (d.id === 'do103') throw new Error('schedule is not a list'); return { debtId: d.id, stage: d.status, status: 'tracked', issues: [] }; } });
  const bad = board.rows.find((r) => r.debtId === 'do103');
  assert.equal(bad.status, 'tracking failed');
  assert.match(bad.issues[0], /Lifecycle tracking failed for State Highway Fund Revenue Bonds, Series 2021A: schedule is not a list/);
  assert.equal(board.rows.length, 6);
  assert.equal(newAudit(store).at(-1).outcome, 'failed');
  // A stage changed outside lifecycle management is detected.
  updateDebt(ctx, PEOPLE.debtManager, 'do106', { status: 'paid off', outstandingBalance: 0 });
  const drift = getLifecycle(ctx, PEOPLE.auditor, 'do106');
  assert.equal(drift.status, 'needs attention');
  assert.ok(drift.issues.some((i) => /changed outside lifecycle management/.test(i)));
  assert.ok(drift.issues.some((i) => /marked paid off but \$0.00 is outstanding and 50 repayment\(s\) are unpaid/.test(i)));
  // Unauthorized lifecycle access: vendor staff may not view, a finance analyst may not change, a deactivated account is refused.
  assert.throws(() => lifecycleBoard(ctx, PEOPLE.vendor), (e) => e instanceof AccessDeniedError && /may not view debt lifecycles/.test(e.message));
  assert.throws(() => getLifecycle(ctx, PEOPLE.vendor, 'do101'), AccessDeniedError);
  assert.throws(() => recordIssuance(ctx, PEOPLE.analyst, { debtId: 'do106', interestRate: 4 }), /may not manage debt lifecycles/);
  assert.throws(() => scheduleRepayment(ctx, PEOPLE.deactivated, { debtId: 'do101' }), /deactivated/);
  assert.equal(newAudit(store).filter((e) => e.outcome === 'refused' && e.recordType === LIFECYCLE_RECORD).length, 4);
});

test('STORY-010 AC2: Given a debt repayment, when it is scheduled, then the system updates the schedule accurately.', () => {
  const { ctx, store } = makeSystem();
  // do104: $175M outstanding, $25M already scheduled (Dec 15, 2026), so $150M is unscheduled.
  assert.equal(getLifecycle(ctx, PEOPLE.debtManager, 'do104').position.unscheduledPrincipal, 150000000);
  const r = scheduleRepayment(ctx, PEOPLE.debtManager, { debtId: 'do104', dueDate: '2027-06-15', principalDue: '50,000,000', interestDue: '1,225,000.00' });
  assert.equal(r.unscheduledPrincipal, 100000000);
  const saved = store.get('debts', 'do104');
  assert.deepEqual(saved.schedule.map((l) => [l.dueDate, l.principalDue, l.interestDue, l.status]), [['2026-12-15', 25000000, 612500, 'upcoming'], ['2027-06-15', 50000000, 1225000, 'upcoming']]);
  assert.equal(saved.version, 2);
  assert.equal(saved.outstandingBalance, 175000000, 'scheduling a repayment does not change the balance; paying it does');
  // Lines stay in date order when an earlier one is added.
  scheduleRepayment(ctx, PEOPLE.debtManager, { debtId: 'do104', dueDate: '2027-02-15', principalDue: '100000000', interestDue: '0' });
  assert.deepEqual(store.get('debts', 'do104').schedule.map((l) => l.dueDate), ['2026-12-15', '2027-02-15', '2027-06-15']);
  const life = getLifecycle(ctx, PEOPLE.debtManager, 'do104');
  assert.equal(life.position.unscheduledPrincipal, 0);
  assert.equal(life.position.unpaidPrincipal, 175000000);
  assert.equal(life.status, 'tracked');
});

test('STORY-010 AC2 failure paths: repayments that would make the schedule wrong are rejected and nothing changes', () => {
  const { ctx, store } = makeSystem();
  const was = store.get('debts', 'do104');
  const errs = (input) => {
    try {
      scheduleRepayment(ctx, PEOPLE.debtManager, { debtId: 'do104', ...input });
    } catch (e) {
      assert.ok(e instanceof ValidationError);
      return e.errors.map((x) => x.message).join(' | ');
    }
    assert.fail('expected a rejection');
  };
  assert.match(errs({ dueDate: '2027-06-15', principalDue: '150000000.01' }), /more than the \$150,000,000.00 still unscheduled/);
  assert.match(errs({ dueDate: '2026-12-15', principalDue: '1' }), /already scheduled on 2026-12-15/);
  assert.match(errs({ dueDate: '2026-12-01', principalDue: '1' }), /must be after today \(2026-12-10\)/);
  assert.match(errs({ dueDate: '2028-03-01', principalDue: '1' }), /outside the debt's term/);
  assert.match(errs({ dueDate: '2027-13-01', principalDue: '1' }), /real date/);
  assert.match(errs({ dueDate: '2027-06-15', principalDue: '-5', interestDue: '1.234' }), /principal must be a dollar amount.*interest must be a dollar amount/);
  assert.match(errs({ dueDate: '2027-06-15', principalDue: '0', interestDue: '0' }), /zero is not a repayment/);
  assert.deepEqual(store.get('debts', 'do104'), was, 'the schedule was not touched');
  assert.throws(() => scheduleRepayment(ctx, PEOPLE.debtManager, { debtId: 'do106', dueDate: '2027-09-01', principalDue: '1' }), /is draft; repayments can be scheduled only on an active debt \(record its issuance first\)/);
  assert.throws(() => scheduleRepayment(ctx, PEOPLE.debtManager, { debtId: 'do105', dueDate: '2027-09-01', principalDue: '1' }), /is paid off/);
  assert.equal(newAudit(store).filter((e) => e.outcome === 'rejected').length, 9);
});

test('STORY-010 Trust: All lifecycle events are logged for audit purposes.', async () => {
  const { ctx, store, tick } = makeSystem();
  recordIssuance(ctx, PEOPLE.debtManager, { debtId: 'do106', interestRate: 4.1 });
  tick();
  scheduleRepayment(ctx, PEOPLE.admin, { debtId: 'do104', dueDate: '2027-06-15', principalDue: 50000000, interestDue: 0 });
  tick();
  advanceStage(ctx, PEOPLE.debtManager, { debtId: 'do105', to: 'closed', reason: 'final payment reconciled' });
  const events = store.read('lifecycleEvents');
  const audit = store.read('audit');
  assert.equal(events.length, 3);
  for (const ev of events) {
    const entry = audit.find((a) => a.id === ev.auditId);
    assert.ok(entry, `event ${ev.id} has its audit entry`);
    assert.equal(entry.recordType, LIFECYCLE_RECORD);
    assert.equal(entry.recordId, ev.id);
    assert.equal(entry.at, ev.at);
    assert.equal(entry.actorId, ev.actorId);
    assert.ok(entry.actorName && entry.actorRole);
    assert.equal(entry.details.debtId, ev.debtId);
    // ... and the change to the debt itself is audited in the same write, with before and after.
    const change = audit.find((a) => a.recordId === ev.debtId && a.at === ev.at && a.recordType !== LIFECYCLE_RECORD);
    assert.ok(change?.before !== undefined && change.after, `debt change for ${ev.id} audited`);
  }
  assert.deepEqual(audit.find((a) => a.id === events[2].auditId).before, { stage: 'paid off' });
  assert.deepEqual(audit.find((a) => a.id === events[2].auditId).after, { stage: 'closed' });
  // A lifecycle event that loses its audit entry is reported by the lifecycle view and by the compliance audit.
  const report = await generateComplianceReport(ctx, PEOPLE.auditor, { periodStart: '2026-12-01', periodEnd: '2026-12-10' });
  assert.equal(report.checks.find((c) => c.id === 'audit-trail').status, 'pass');
  store.write([{ collection: 'lifecycleEvents', record: { ...events[0], id: 'le-0099', auditId: 'au-missing' } }]);
  assert.ok(getLifecycle(ctx, PEOPLE.auditor, 'do106').issues.includes('lifecycle event le-0099 has no audit entry'));
  const again = await generateComplianceReport(ctx, PEOPLE.auditor, { periodStart: '2026-12-01', periodEnd: '2026-12-10' });
  assert.ok(again.checks.find((c) => c.id === 'audit-trail').items.includes('Debt lifecycle event le-0099 has no audit entry.'));
  // If the audit entry cannot be written, the lifecycle change is not made either (all-or-nothing).
  const n = store.read('lifecycleEvents').length;
  const write = store.write;
  store.write = (ops) => { if (ops.some((o) => o.collection === 'lifecycleEvents')) throw new Error('audit volume full (simulated)'); return write(ops); };
  assert.throws(() => scheduleRepayment(ctx, PEOPLE.debtManager, { debtId: 'do101', dueDate: '2027-10-01', principalDue: 1000 }), /audit volume full/);
  store.write = write;
  assert.equal(store.read('lifecycleEvents').length, n);
  assert.equal(store.get('debts', 'do101').schedule.length, 2);
});
