// STORY-007 — Compliance audit and reporting.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  generateComplianceReport, verifyComplianceDigest, COMPLIANCE_CHECKS, updateDebt, recordPayment, runAnalysis,
  createSimulatedTxdotEndpoint, createTxdotAdapter, syncDebts, AccessDeniedError, ValidationError,
} from '../app/core/index.mjs';
import { makeSystem, newAudit, PEOPLE } from './r0-fixture.mjs';

const PERIOD = { periodStart: '2026-12-01', periodEnd: '2026-12-31' };

test('STORY-007 AC1: Given an audit request, when it is initiated, then the system generates a compliance report.', async () => {
  const { ctx, store, tick } = makeSystem();
  updateDebt(ctx, PEOPLE.debtManager, 'do101', { coverageRatio: 3.0 });
  await syncDebts(ctx, PEOPLE.admin, createTxdotAdapter({ endpoint: createSimulatedTxdotEndpoint(), timeoutMs: 100, maxRetries: 0 }));
  tick();
  const r = await generateComplianceReport(ctx, PEOPLE.auditor, PERIOD);
  assert.equal(r.id, 'cr-0001');
  assert.deepEqual(r.checks.map((c) => c.id), COMPLIANCE_CHECKS.map((c) => c.id), 'every check is on the report');
  const by = Object.fromEntries(r.checks.map((c) => [c.id, c]));
  assert.equal(by['audit-trail'].status, 'pass');
  assert.equal(by.disclosures.status, 'finding');
  assert.match(by.disclosures.items[0], /event notice for do102 \(bi102\) was due 2026-12-08 and is not filed/);
  assert.equal(by.transmission.status, 'finding', 'the plaintext sync above is caught');
  assert.match(by.transmission.detail, /5 of 5 accepted transmission\(s\) were not encrypted/);
  assert.equal(r.status, 'findings');
  assert.match(r.auditDigest, /^[0-9a-f]{64}$/, 'SHA-256 digest of the entries reviewed');
  assert.ok(r.entriesReviewed > 10);
  assert.equal(store.read('complianceReports').length, 1);
  // The digest proves the reviewed entries have not changed since.
  tick();
  assert.equal(await verifyComplianceDigest(ctx, r), true);
  // An administrator may run it too.
  assert.equal((await generateComplianceReport(ctx, PEOPLE.admin, PERIOD)).id, 'cr-0002');
});

test('STORY-007 AC1 failure path: a check that cannot run is shown as failed (report "incomplete"), and bad periods are rejected', async () => {
  const { ctx, store } = makeSystem();
  const broken = [...COMPLIANCE_CHECKS, { id: 'broken', label: 'Broken check', run: () => { throw new Error('ledger extract unreadable'); } }];
  const r = await generateComplianceReport(ctx, PEOPLE.auditor, { ...PERIOD, checks: broken });
  assert.equal(r.status, 'incomplete');
  assert.match(r.checks.at(-1).detail, /could not run: ledger extract unreadable/);
  assert.equal(newAudit(store).at(-1).outcome, 'failed');
  await assert.rejects(generateComplianceReport(ctx, PEOPLE.auditor, { periodStart: '2026-12-31', periodEnd: '2026-12-01' }), ValidationError);
  await assert.rejects(generateComplianceReport(ctx, PEOPLE.auditor, { periodStart: 'last week', periodEnd: '2026-12-01' }), ValidationError);
  assert.equal(store.read('complianceReports').length, 1);
});

test('STORY-007 AC2: Given missing audit data, when a report is generated, then the system flags the issue.', async () => {
  const { ctx, store } = makeSystem();
  // A change made behind the core's back: the debt moves but no audit entry is written.
  const d = store.get('debts', 'do103');
  store.write([{ collection: 'debts', record: { ...d, outstandingBalance: 1000000000, version: 2, updatedAt: '2026-12-10T14:00:00.000Z' } }]);
  // A payment record with no audit entry.
  store.write([{ collection: 'payments', record: { id: 'pay-9999', debtId: 'do104', lineId: 'ps104', amount: 1 } }]);
  const r = await generateComplianceReport(ctx, PEOPLE.auditor, PERIOD);
  assert.equal(r.status, 'data-missing');
  assert.ok(r.flags.some((f) => /Debt do103 .* was changed 2026-12-10 14:00 UTC \(version 2\) but the change has no audit entry/.test(f)));
  assert.ok(r.flags.some((f) => /Payment pay-9999 has no audit entry/.test(f)));
  assert.equal(r.checks.find((c) => c.id === 'audit-trail').status, 'data-missing');
  // A period with no entries at all is flagged as a missing audit trail, not reported as clean.
  const empty = await generateComplianceReport(ctx, PEOPLE.auditor, { periodStart: '2025-01-01', periodEnd: '2025-01-31' });
  assert.ok(empty.flags.some((f) => /No audit entries were recorded between 2025-01-01 and 2025-01-31/.test(f)));
  // Changes made through the core are audited, so they raise no flag.
  const clean = makeSystem();
  updateDebt(clean.ctx, PEOPLE.debtManager, 'do101', { coverageRatio: 3.2 });
  recordPayment(clean.ctx, PEOPLE.debtManager, { debtId: 'do104', lineId: 'ps104', paidOn: '2026-12-15', amount: 25612500 });
  runAnalysis(clean.ctx, PEOPLE.analyst, { asOf: '2026-12-10' });
  assert.deepEqual((await generateComplianceReport(clean.ctx, PEOPLE.auditor, PERIOD)).flags, []);
});

test('STORY-007 AC3 (Trust): Audit reports are logged with timestamps and user IDs.', async () => {
  const { ctx, store } = makeSystem();
  const r = await generateComplianceReport(ctx, PEOPLE.auditor, PERIOD);
  assert.deepEqual(r.generatedBy, { id: 'p106', name: 'Leah Okafor', role: 'auditor' });
  assert.equal(r.generatedAt, '2026-12-10T15:00:00.000Z');
  const e = newAudit(store).find((x) => x.recordType === 'Compliance report');
  assert.equal(e.recordId, 'cr-0001');
  assert.equal(e.actorId, 'p106');
  assert.equal(e.at, '2026-12-10T15:00:00.000Z');
  assert.match(e.summary, /generated by Leah Okafor \(p106\)/);
  assert.equal(e.after.auditDigest, r.auditDigest);
});

test('STORY-007 failure path: unauthorized audit access is refused and logged', async () => {
  const { ctx, store } = makeSystem();
  for (const who of [PEOPLE.debtManager, PEOPLE.vendor, PEOPLE.deactivated]) {
    await assert.rejects(generateComplianceReport(ctx, who, PERIOD), AccessDeniedError);
  }
  assert.equal(store.read('complianceReports').length, 0);
  assert.deepEqual(newAudit(store).map((e) => [e.recordType, e.outcome]), Array(3).fill(['Compliance report', 'refused']));
});
