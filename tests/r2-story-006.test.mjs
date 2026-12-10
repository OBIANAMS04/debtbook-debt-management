// STORY-006 — Security measures for data protection: access control, encryption in transit, security event log.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  requestDataAccess, clearLockout, activeLockout, securityEvents, createSecureChannel, seal, open, tamper, secureTransmit,
  createSecureReceiver, sha256Hex, SECURITY_RECORD, CIPHER, ENCRYPTED_TYPE,
  createSimulatedTxdotEndpoint, createTxdotAdapter, syncDebts, runAnalysis, AccessDeniedError, NotFoundError,
} from '../app/core/index.mjs';
import { makeSystem, newAudit, PEOPLE } from './r0-fixture.mjs';

const sec = (store) => newAudit(store).filter((e) => e.recordType === SECURITY_RECORD);

test('STORY-006 AC1: Given a data access request, when it is unauthorized, then the system denies access.', () => {
  const { ctx, store } = makeSystem();
  // Vendor staff, a deactivated account and an unknown account are all denied, and nothing is returned.
  for (const who of [PEOPLE.vendor, PEOPLE.deactivated, 'p999']) {
    assert.throws(() => requestDataAccess(ctx, who, { collection: 'debts', id: 'do104' }), AccessDeniedError);
  }
  // A role that may not read a collection is denied too (a risk reviewer cannot read the audit trail).
  assert.throws(() => requestDataAccess(ctx, PEOPLE.reviewer, { collection: 'audit', id: 'ae101' }), /Access denied: the risk reviewer role may not read audit entries/);
  assert.deepEqual(sec(store).map((e) => e.outcome), ['refused', 'refused', 'refused', 'refused']);
  for (const e of sec(store)) assert.match(e.summary, /Nothing was shown/);
  // Authorized requests are granted; sensitive fields are masked for roles that may not see them.
  const { record } = requestDataAccess(ctx, PEOPLE.debtManager, { collection: 'debts', id: 'do104' });
  assert.equal(record.outstandingBalance, 175000000);
  const audited = requestDataAccess(ctx, PEOPLE.auditor, { collection: 'people', id: 'p103' });
  assert.equal(audited.record.identity_reference, '••••77');
  assert.deepEqual(audited.masked, ['identity_reference']);
  assert.equal(requestDataAccess(ctx, PEOPLE.admin, { collection: 'people', id: 'p103' }).record.identity_reference, 'idm-40177');
  assert.equal(store.get('people', 'p103').identity_reference, 'idm-40177', 'masking never changes the stored record');
});

test('STORY-006 AC1 failure path: repeated unauthorized requests look like a breach — the account is locked everywhere until an administrator clears it', () => {
  const { ctx, store } = makeSystem();
  for (let i = 0; i < 3; i += 1) assert.throws(() => requestDataAccess(ctx, PEOPLE.vendor, { collection: 'debts', id: 'do101' }), AccessDeniedError);
  assert.ok(activeLockout(ctx, PEOPLE.vendor));
  const alert = sec(store).find((e) => e.action === 'alert');
  assert.match(alert.summary, /Possible security breach: 3 refused data requests inside 15 minutes from p108/);
  // The lock holds for every permission, not just data requests (authorize checks it).
  assert.throws(() => runAnalysis(ctx, PEOPLE.vendor), /locked after repeated refused requests/);
  assert.throws(() => clearLockout(ctx, PEOPLE.debtManager, PEOPLE.vendor), AccessDeniedError, 'only an administrator clears it');
  clearLockout(ctx, PEOPLE.admin, PEOPLE.vendor);
  assert.equal(activeLockout(ctx, PEOPLE.vendor), null);
  assert.throws(() => requestDataAccess(ctx, PEOPLE.debtManager, { collection: 'debts', id: 'nope' }), NotFoundError);
});

test('STORY-006 AC2: Given a data transmission, when it occurs, then it is encrypted.', async () => {
  const { ctx, store } = makeSystem();
  const channel = await createSecureChannel({ name: 'TxDOT ledger link' });
  const receiver = createSecureReceiver(channel);
  const payload = { id: 'do101', outstandingBalance: 702150000, name: 'State Highway Fund Revenue Bonds, Series 2019' };
  const out = await secureTransmit(ctx, PEOPLE.admin, channel, payload, (env) => receiver.receive(env));
  assert.equal(out.envelope.alg, CIPHER);
  assert.ok(!JSON.stringify(out.envelope).includes('702150000') && !JSON.stringify(out.envelope).includes('Highway'), 'the plaintext is not on the wire');
  assert.deepEqual(receiver.received[0], payload, 'the far end decrypts it exactly');
  assert.equal(out.ciphertextSha256, await sha256Hex(out.envelope.ct));
  // Fresh IV every time: the same payload never gives the same ciphertext.
  assert.notEqual((await seal(channel, 'x')).ct, (await seal(channel, 'x')).ct);
  const [e] = sec(store);
  assert.equal(e.action, 'transmit');
  assert.match(e.summary, /encrypted with AES-GCM-256 \(key k-[0-9a-f]{12}\); ciphertext SHA-256/);
  assert.ok(!JSON.stringify(e).includes('702150000'), 'the log holds the ciphertext hash, not the data');
});

test('STORY-006 AC2: the TxDOT integration job sends every record encrypted, and an endpoint that requires encryption refuses plaintext', async () => {
  const { ctx, store } = makeSystem();
  const channel = await createSecureChannel();
  const endpoint = createSimulatedTxdotEndpoint({ channel, requireEncryption: true });
  const job = await syncDebts(ctx, PEOPLE.admin, createTxdotAdapter({ endpoint, timeoutMs: 200, maxRetries: 0, channel }));
  assert.deepEqual(job.counts, { created: 5, updated: 0, unchanged: 0, skipped: 1, failed: 0 });
  assert.equal(endpoint.ledger.get('do101').outstandingBalance, 702150000, 'decrypted correctly at the ledger');
  assert.ok(!endpoint.lastWireBody.includes('outstandingBalance'), 'what crossed the wire is ciphertext');
  assert.equal(JSON.parse(endpoint.lastWireBody).alg, CIPHER);
  assert.equal(sec(store).filter((e) => e.action === 'transmit' && e.outcome === 'ok').length, 5);
  // Plaintext is refused by the same endpoint.
  const plain = await syncDebts(makeSystem().ctx, PEOPLE.admin, createTxdotAdapter({ endpoint: createSimulatedTxdotEndpoint({ channel, requireEncryption: true }), timeoutMs: 200, maxRetries: 0 }));
  assert.equal(plain.counts.failed, 5);
  assert.match(plain.results.find((r) => r.outcome === 'failed').message, /refused an unencrypted body/);
  assert.equal(ENCRYPTED_TYPE, 'application/vnd.debtbook.aes-gcm+json');
});

test('STORY-006 AC2 failure path: an encryption failure sends nothing (no plaintext fallback), and tampering in transit is detected and rejected', async () => {
  const { ctx, store } = makeSystem();
  const broken = await createSecureChannel({ broken: true });
  let sent = 0;
  await assert.rejects(secureTransmit(ctx, PEOPLE.admin, broken, { id: 'do101' }, async () => { sent += 1; }), /Encryption failure/);
  assert.equal(sent, 0, 'nothing went out');
  const endpoint = createSimulatedTxdotEndpoint();
  const job = await syncDebts(ctx, PEOPLE.admin, createTxdotAdapter({ endpoint, timeoutMs: 200, maxRetries: 2, channel: broken }));
  assert.equal(job.counts.failed, 5);
  assert.equal(endpoint.requestCount, 0, 'the integration job sent nothing either');
  // Tampering: one flipped byte fails the GCM tag check.
  const channel = await createSecureChannel();
  const env = await seal(channel, '{"id":"do101"}');
  await assert.rejects(open(channel, tamper(env)), (err) => err.code === 'integrity-failure');
  const receiver = createSecureReceiver(channel);
  await assert.rejects(secureTransmit(ctx, PEOPLE.admin, channel, { id: 'do102' }, (e) => receiver.receive(tamper(e))), /Integrity failure/);
  assert.equal(receiver.received.length, 0);
  const outcomes = sec(store).map((e) => e.outcome);
  assert.ok(outcomes.includes('failed') && outcomes.includes('alert'));
  assert.match(sec(store).find((e) => e.outcome === 'alert').summary, /Possible security breach: the message .* was altered in transit and was rejected/);
});

test('STORY-006 AC3 (Trust): All security events are logged for audit purposes.', async () => {
  const { ctx, store } = makeSystem();
  requestDataAccess(ctx, PEOPLE.auditor, { collection: 'debts', id: 'do101' });
  for (let i = 0; i < 3; i += 1) assert.throws(() => requestDataAccess(ctx, PEOPLE.vendor, { collection: 'payments', id: 'x' }));
  clearLockout(ctx, PEOPLE.admin, PEOPLE.vendor);
  const channel = await createSecureChannel();
  await secureTransmit(ctx, PEOPLE.admin, channel, { id: 'do101' }, async () => ({ ok: true }));
  assert.throws(() => runAnalysis(ctx, PEOPLE.deactivated), AccessDeniedError); // a refusal from authorize()
  const events = securityEvents(ctx).filter((e) => e.id.startsWith('au-'));
  const kinds = events.map((e) => `${e.action}:${e.outcome}`).sort();
  assert.deepEqual(kinds, ['access:ok', 'access:refused', 'access:refused', 'access:refused', 'alert:alert', 'analyze:refused', 'clear:ok', 'transmit:ok']);
  for (const e of events) {
    assert.ok(e.at && e.actorId && e.summary, 'who, when, what');
  }
  // Append-only: a logged security event cannot be rewritten.
  assert.throws(() => store.write([{ collection: 'audit', record: { ...events[0], summary: 'edited' } }]), /append-only/);
});
