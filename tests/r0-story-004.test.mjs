// STORY-004 — TxDOT financial-system integration, against the SIMULATED ledger endpoint in this repo.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSimulatedTxdotEndpoint, createTxdotAdapter, syncDebts, updateDebt, ENDPOINT_LABEL, AccessDeniedError } from '../app/core/index.mjs';
import { makeSystem, newAudit, PEOPLE } from './r0-fixture.mjs';

const setup = (mode = 'ok', opts = {}) => {
  const sys = makeSystem();
  const endpoint = createSimulatedTxdotEndpoint({ mode, ...opts });
  const adapter = createTxdotAdapter({ endpoint, timeoutMs: 40, maxRetries: 2 });
  return { ...sys, endpoint, adapter };
};
const attempts = (store) => newAudit(store).filter((e) => e.details?.attempt);

test('STORY-004 AC1: Given the TxDOT financial systems are available, when I initiate integration, then the system should connect and synchronize debt data.', async () => {
  const { ctx, store, endpoint, adapter } = setup();
  const job = await syncDebts(ctx, PEOPLE.admin, adapter);
  assert.deepEqual(job.counts, { created: 5, updated: 0, unchanged: 0, skipped: 1, failed: 0 }, 'the draft is not sent');
  assert.equal(endpoint.count(), 5);
  assert.equal(endpoint.ledger.get('do101').outstandingBalance, 702150000);
  assert.equal(job.endpoint, ENDPOINT_LABEL);
  assert.match(ENDPOINT_LABEL, /SIMULATED/);
  assert.equal(store.read('syncState').length, 5);
});

test('STORY-004 AC1: synchronizing is idempotent — a second run creates no duplicates, and a change is sent as an update', async () => {
  const { ctx, endpoint, adapter } = setup();
  await syncDebts(ctx, PEOPLE.admin, adapter);
  const sent = endpoint.requestCount;
  const again = await syncDebts(ctx, PEOPLE.admin, adapter);
  assert.deepEqual(again.counts, { created: 0, updated: 0, unchanged: 5, skipped: 1, failed: 0 });
  assert.equal(endpoint.count(), 5, 'still five records in the ledger');
  assert.equal(endpoint.requestCount, sent, 'nothing re-sent');
  updateDebt(ctx, PEOPLE.debtManager, 'do101', { outstandingBalance: 700000000 });
  const third = await syncDebts(ctx, PEOPLE.admin, adapter);
  assert.equal(third.counts.updated, 1);
  assert.equal(endpoint.count(), 5);
  assert.equal(endpoint.ledger.get('do101').outstandingBalance, 700000000);
});

test('STORY-004 AC2: Given a failure in integration, when I check the logs, then I should see detailed error messages.', async () => {
  const cases = [
    ['down', 'endpoint-unavailable', /Integration endpoint unavailable: could not connect \(connect ECONNREFUSED/, 3],
    ['timeout', 'timeout', /Network timeout: the endpoint gave no answer within 40 ms/, 3],
    ['auth', 'auth-failure', /Authentication failure: HTTP 401\. The integration credential was not accepted\. Not retried/, 1],
    ['mismatch', 'data-mismatch', /Data mismatch during sync of do101: sent outstanding balance \$702,150,000\.00, the ledger recorded \$702,000,000\.00/, 1],
    ['bad-format', 'bad-format', /Unexpected data format: expected a JSON object .* got text\/html "<html>/, 1],
  ];
  for (const [mode, code, message, tries] of cases) {
    const { ctx, store, adapter } = setup(mode);
    const job = await syncDebts(ctx, PEOPLE.admin, adapter, { debtIds: ['do101'] });
    assert.equal(job.counts.failed, 1, mode);
    assert.equal(job.results[0].code, code, mode);
    const log = attempts(store);
    assert.equal(log.length, tries, `${mode}: ${tries} attempt(s), retries capped`);
    for (const e of log) {
      assert.equal(e.outcome, 'failed');
      assert.equal(e.details.code, code);
      assert.match(e.summary, message, mode);
      assert.match(e.summary, new RegExp(`^Attempt ${e.details.attempt} of 3: sending do101`));
    }
    assert.equal(store.read('syncState').length, 0, `${mode}: nothing marked as synced`);
  }
});

test('STORY-004 AC2: a transient failure is retried and recovers within the cap', async () => {
  const { ctx, store, adapter } = setup('ok', { failFirst: 2 });
  const job = await syncDebts(ctx, PEOPLE.admin, adapter, { debtIds: ['do101'] });
  assert.equal(job.counts.created, 1);
  assert.deepEqual(attempts(store).map((e) => e.outcome), ['failed', 'failed', 'ok']);
});

test('STORY-004 AC2: a record that breaks TxDOT business rules is not sent, and the log says why', async () => {
  const { ctx, store, endpoint, adapter } = setup();
  const debts = store.read('debts');
  debts[0].outstandingBalance = debts[0].originalAmount + 1; // corrupt the stored record directly
  store.write([{ collection: 'debts', record: debts[0] }]);
  const job = await syncDebts(ctx, PEOPLE.admin, adapter, { debtIds: [debts[0].id] });
  assert.equal(job.results[0].code, 'business-rule');
  assert.match(job.results[0].message, /breaks TxDOT business rules: outstanding balance cannot be more than the original amount/);
  assert.equal(endpoint.requestCount, 0);
});

test('STORY-004 AC3 (Trust): The system logs all integration attempts with timestamps and outcomes.', async () => {
  const { ctx, store, adapter, tick } = setup('ok', { failFirst: 1 });
  await syncDebts(ctx, PEOPLE.admin, adapter);
  tick();
  await syncDebts(ctx, 'sys-scheduler', adapter);
  const log = newAudit(store).filter((e) => e.recordType === 'TxDOT integration');
  const tries = log.filter((e) => e.details?.attempt);
  assert.equal(tries.length, 6, '5 debts sent, one of them needed a second attempt');
  for (const e of log) {
    assert.ok(!Number.isNaN(Date.parse(e.at)), 'timestamped');
    assert.ok(['ok', 'failed'].includes(e.outcome), 'outcome recorded');
  }
  const jobs = log.filter((e) => /^Integration job (started|finished)/.test(e.summary));
  assert.equal(jobs.length, 4, 'two jobs, each with a start and a finish entry');
  assert.equal(jobs[3].actorName, 'Scheduled job (debt service and TxDOT sync)');
  assert.match(jobs[3].summary, /5 unchanged/);
});

test('STORY-004 failure path: the adapter refuses an unbounded wait or unbounded retries, and unauthorized runs are refused', async () => {
  const endpoint = createSimulatedTxdotEndpoint();
  assert.throws(() => createTxdotAdapter({ endpoint, timeoutMs: 0 }), /timeoutMs/);
  assert.throws(() => createTxdotAdapter({ endpoint, maxRetries: 50 }), /maxRetries/);
  const { ctx, store, adapter } = setup();
  await assert.rejects(syncDebts(ctx, PEOPLE.vendor, adapter), AccessDeniedError);
  assert.equal(newAudit(store)[0].outcome, 'refused');
});
