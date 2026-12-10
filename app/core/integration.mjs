// STORY-004 — TxDOT financial-system integration (REQ-006, REQ-016).
//
// Three parts:
//   createSimulatedTxdotEndpoint  A stand-in for the TxDOT general ledger, IN THIS REPO, clearly labelled SIMULATED.
//                                 It speaks text over a request/response interface like HTTP, and can be switched into
//                                 each failure the story names (down, timeout, auth failure, data mismatch, bad format).
//   createTxdotAdapter            The client: an explicit timeout on every call and capped retries (CLAUDE.md rule).
//                                 Only transient failures (unavailable, timeout) are retried; the rest stop at once.
//   syncDebts                     The integration job: checks TxDOT business rules, sends each debt, and is idempotent
//                                 (the ledger upserts by debt id, and unchanged debts are not re-sent). Every attempt is
//                                 audited with its timestamp and outcome; every failure carries a detailed message.

import { authorize, auditBatch, logAudit } from './context.mjs';
import { validateDebt } from './debts.mjs';
import { fingerprint, formatMoney } from './util.mjs';
import { seal, open, SECURITY_RECORD } from './security.mjs';

/** Content type of an encrypted body (STORY-006): a JSON envelope from seal(), AES-GCM-256. */
export const ENCRYPTED_TYPE = 'application/vnd.debtbook.aes-gcm+json';

export const ENDPOINT_LABEL = 'TxDOT financial system (general ledger) — SIMULATED endpoint in this repo';
export const ENDPOINT_MODES = ['ok', 'down', 'timeout', 'auth', 'mismatch', 'bad-format'];
// Not a secret: the simulated endpoint accepts this fixed placeholder. A real deployment reads its credential from the
// environment, never from code.
export const SIMULATED_TOKEN = 'simulated-not-a-secret';

const text = (status, body, type = 'application/json') => ({ status, headers: { 'content-type': type }, body: typeof body === 'string' ? body : JSON.stringify(body) });

/**
 * The simulated ledger. `ledger` is a Map of debt id -> record; pass one in to keep it across page loads.
 * With `channel` (STORY-006) it decrypts encrypted bodies; with `requireEncryption` it refuses plaintext ones.
 */
export function createSimulatedTxdotEndpoint({ mode = 'ok', ledger = new Map(), failFirst = 0, channel = null, requireEncryption = false } = {}) {
  let current = mode;
  let failuresLeft = failFirst;
  let requests = 0;
  const endpoint = {
    label: ENDPOINT_LABEL,
    simulated: true,
    ledger,
    get mode() {
      return current;
    },
    setMode(m) {
      if (!ENDPOINT_MODES.includes(m)) throw new Error(`Unknown simulated endpoint mode: ${m}`);
      current = m;
    },
    get requestCount() {
      return requests;
    },
    count: () => ledger.size,
    /** The last body exactly as it crossed the wire (to show it is ciphertext). */
    lastWireBody: null,
    request({ method, path, headers = {}, body = null, signal } = {}) {
      endpoint.lastWireBody = body;
      requests += 1;
      if (failuresLeft > 0) {
        failuresLeft -= 1;
        return Promise.reject(Object.assign(new Error('connect ECONNREFUSED txdot-gl.simulated:443'), { code: 'ECONNREFUSED' }));
      }
      if (current === 'down') return Promise.reject(Object.assign(new Error('connect ECONNREFUSED txdot-gl.simulated:443'), { code: 'ECONNREFUSED' }));
      if (current === 'timeout') {
        return new Promise((_, reject) => {
          signal?.addEventListener('abort', () => reject(Object.assign(new Error('aborted'), { name: 'AbortError' })));
        });
      }
      if (current === 'auth' || headers.authorization !== `Bearer ${SIMULATED_TOKEN}`) {
        return Promise.resolve(text(401, { error: 'invalid_token', error_description: 'The integration credential was not accepted.' }));
      }
      if (current === 'bad-format') return Promise.resolve(text(200, '<html><body>Scheduled maintenance</body></html>', 'text/html'));
      const m = /^\/gl\/debts\/([a-z0-9-]+)$/.exec(path ?? '');
      if (method !== 'PUT' || !m) return Promise.resolve(text(404, { error: 'not_found' }));
      const encrypted = headers['content-type'] === ENCRYPTED_TYPE;
      if (requireEncryption && !encrypted) return Promise.resolve(text(400, { error: 'plaintext_refused', error_description: 'This endpoint accepts only AES-GCM-256 encrypted bodies.' }));
      if (encrypted) {
        if (!channel) return Promise.resolve(text(400, { error: 'integrity_failure', error_description: 'No key is shared with this endpoint.' }));
        let envelope;
        try {
          envelope = JSON.parse(body);
        } catch (err) {
          return Promise.resolve(text(400, { error: 'bad_request', error_description: `Envelope is not JSON: ${err.message}` }));
        }
        return open(channel, envelope).then((plain) => store(m[1], plain), (err) => text(400, { error: 'integrity_failure', error_description: err.message }));
      }
      return Promise.resolve(store(m[1], body));
    },
  };
  return endpoint;
  function store(id, body) {
    let payload;
    try {
      payload = JSON.parse(body);
    } catch (err) {
      return text(400, { error: 'bad_request', error_description: `Body is not JSON: ${err.message}` });
    }
    const created = !ledger.has(id);
    const stored = { ...payload, outstandingBalance: current === 'mismatch' ? payload.outstandingBalance - 150000 : payload.outstandingBalance };
    ledger.set(id, stored);
    return text(created ? 201 : 200, { id, outstandingBalance: stored.outstandingBalance, created });
  }
}

/** One call with a hard timeout. Never waits longer than `timeoutMs`. */
async function callOnce(endpoint, req, timeoutMs) {
  const controller = new AbortController();
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => {
      // Settle as a timeout first, then cancel the request, so the cancellation can never win the race.
      reject(Object.assign(new Error(`no answer within ${timeoutMs} ms`), { code: 'TIMEOUT' }));
      controller.abort();
    }, timeoutMs);
  });
  try {
    return await Promise.race([endpoint.request({ ...req, signal: controller.signal }), timeout]);
  } finally {
    clearTimeout(timer);
  }
}

function classify(err, res, sent) {
  if (err) {
    if (err.code === 'TIMEOUT' || err.name === 'AbortError') return { code: 'timeout', retryable: true, message: `Network timeout: the endpoint gave ${err.message}` };
    return { code: 'endpoint-unavailable', retryable: true, message: `Integration endpoint unavailable: could not connect (${err.message})` };
  }
  if (res.status >= 500) return { code: 'endpoint-unavailable', retryable: true, message: `Integration endpoint unavailable: HTTP ${res.status}` };
  if (res.status === 401 || res.status === 403) {
    let why = '';
    try {
      why = JSON.parse(res.body).error_description ?? '';
    } catch (parseErr) {
      why = `(error body unreadable: ${parseErr.message})`;
    }
    return { code: 'auth-failure', retryable: false, message: `Authentication failure: HTTP ${res.status}. ${why} Not retried; check the integration credential.` };
  }
  let body;
  try {
    body = JSON.parse(res.body);
  } catch (parseErr) {
    return { code: 'bad-format', retryable: false, message: `Unexpected data format: expected a JSON object with id and outstandingBalance, got ${res.headers?.['content-type'] ?? 'unknown type'} "${String(res.body).slice(0, 60)}" (${parseErr.message})` };
  }
  if (body?.error === 'integrity_failure') return { code: 'integrity-failure', retryable: false, message: `Security: the ledger could not verify the encrypted record (${body.error_description}). Not retried.` };
  if (body?.error === 'plaintext_refused') return { code: 'plaintext-refused', retryable: false, message: `Security: the ledger refused an unencrypted body (${body.error_description})` };
  if (res.status >= 400) return { code: 'rejected', retryable: false, message: `The endpoint rejected the record: HTTP ${res.status} ${body.error ?? ''} ${body.error_description ?? ''}`.trim() };
  if (!body || typeof body !== 'object' || typeof body.id !== 'string' || typeof body.outstandingBalance !== 'number') {
    return { code: 'bad-format', retryable: false, message: `Unexpected data format: the reply is missing id or outstandingBalance (${JSON.stringify(body).slice(0, 80)})` };
  }
  if (body.id !== sent.id || body.outstandingBalance !== sent.outstandingBalance) {
    return { code: 'data-mismatch', retryable: false, message: `Data mismatch during sync of ${sent.id}: sent outstanding balance ${formatMoney(sent.outstandingBalance)}, the ledger recorded ${formatMoney(body.outstandingBalance)}. Not retried; reconcile before the next run.` };
  }
  return { code: 'ok', body };
}

/** The adapter. Every call has an explicit timeout; retries are capped at `maxRetries` (so at most 1 + maxRetries attempts). */
export function createTxdotAdapter({ endpoint, timeoutMs = 3000, maxRetries = 2, token = SIMULATED_TOKEN, channel = null } = {}) {
  if (!(timeoutMs > 0)) throw new Error('timeoutMs must be a positive number of milliseconds');
  if (!(Number.isInteger(maxRetries) && maxRetries >= 0 && maxRetries <= 5)) throw new Error('maxRetries must be a whole number from 0 to 5');
  return {
    endpoint,
    timeoutMs,
    maxRetries,
    channel,
    async upsertDebt(payload) {
      const attempts = [];
      const max = 1 + maxRetries;
      // STORY-006: with a channel, the body is sealed (AES-GCM-256). If sealing fails, nothing is sent: no plaintext fallback.
      let body = JSON.stringify(payload);
      let contentType = 'application/json';
      const encryption = channel ? { alg: channel.alg, keyId: channel.keyId } : null;
      if (channel) {
        try {
          body = JSON.stringify(await seal(channel, body));
          contentType = ENCRYPTED_TYPE;
        } catch (err) {
          const message = `${err.message} Nothing was sent; the job does not fall back to an unencrypted channel.`;
          attempts.push({ n: 1, of: max, ms: 0, outcome: 'failed', code: 'encryption-failure', message, httpStatus: null, encryption });
          return { ok: false, error: { code: 'encryption-failure', message }, attempts };
        }
      }
      for (let n = 1; n <= max; n += 1) {
        const started = Date.now();
        let res = null;
        let err = null;
        try {
          res = await callOnce(endpoint, { method: 'PUT', path: `/gl/debts/${payload.id}`, headers: { authorization: `Bearer ${token}`, 'content-type': contentType }, body }, timeoutMs);
        } catch (e) {
          err = e; // classified just below; never dropped
        }
        const c = classify(err, res, payload);
        const attempt = { n, of: max, ms: Date.now() - started, outcome: c.code === 'ok' ? 'ok' : 'failed', code: c.code, message: c.message ?? null, httpStatus: res?.status ?? null, encryption };
        attempts.push(attempt);
        if (c.code === 'ok') return { ok: true, created: Boolean(c.body.created), attempts };
        if (!c.retryable) return { ok: false, error: c, attempts };
      }
      const last = attempts.at(-1);
      return { ok: false, error: { code: last.code, message: `${last.message} — gave up after ${max} attempts (retries capped at ${maxRetries})` }, attempts };
    },
  };
}

/** What is sent for a debt: the fields the ledger keeps, plus a fingerprint of the payment schedule. */
export function syncPayload(d) {
  return {
    id: d.id,
    name: d.name,
    debtType: d.debtType,
    originalAmount: d.originalAmount,
    outstandingBalance: d.outstandingBalance,
    maturityDate: d.maturityDate,
    status: d.status,
    scheduleFingerprint: fingerprint(d.schedule.map((l) => [l.dueDate, l.principalDue, l.interestDue, l.status])),
  };
}

/** Runs the integration job. Idempotent: a second run with nothing changed sends nothing and creates nothing. */
export async function syncDebts(ctx, actorId, adapter, { debtIds = null } = {}) {
  authorize(ctx, actorId, 'integration.run', { action: 'sync', recordType: 'TxDOT integration' });
  const startedAt = ctx.now().toISOString();
  const jobId = `sync-${startedAt}`;
  const label = adapter.endpoint.label ?? 'TxDOT financial system';
  logAudit(ctx, actorId, { action: 'sync', recordType: 'TxDOT integration', recordId: jobId, summary: `Integration job started against ${label} (timeout ${adapter.timeoutMs} ms, retries capped at ${adapter.maxRetries})`, details: { jobId } });
  const people = ctx.store.read('people');
  const debts = ctx.store.read('debts').filter((d) => !debtIds || debtIds.includes(d.id));
  const results = [];
  for (const d of debts) {
    if (d.status === 'draft') {
      results.push({ debtId: d.id, outcome: 'skipped', message: 'Draft records are not sent to the ledger until issued.' });
      continue;
    }
    const payload = syncPayload(d);
    const hash = fingerprint(payload);
    const state = ctx.store.get('syncState', d.id);
    if (state && state.hash === hash) {
      results.push({ debtId: d.id, outcome: 'unchanged', message: `Unchanged since ${state.syncedAt}; not re-sent.` });
      continue;
    }
    // TxDOT business rules (REQ-016): a record that breaks one is not sent.
    const ruleErrors = validateDebt(d, people);
    if (ruleErrors.length) {
      const message = `Not sent: ${d.id} breaks TxDOT business rules: ${ruleErrors.map((e) => e.message).join('; ')}`;
      logAudit(ctx, actorId, { action: 'sync', recordType: 'TxDOT integration', recordId: d.id, outcome: 'failed', summary: message, details: { jobId, code: 'business-rule' } });
      results.push({ debtId: d.id, outcome: 'failed', code: 'business-rule', message, attempts: [] });
      continue;
    }
    const out = await adapter.upsertDebt(payload);
    const batch = auditBatch(ctx, actorId);
    for (const a of out.attempts) {
      batch.add({
        action: 'sync',
        recordType: 'TxDOT integration',
        recordId: d.id,
        outcome: a.outcome,
        summary: a.outcome === 'ok' ? `Attempt ${a.n} of ${a.of}: sent ${d.id} to ${label} — accepted (${a.ms} ms)${a.encryption ? `, encrypted ${a.encryption.alg}` : ''}` : `Attempt ${a.n} of ${a.of}: sending ${d.id} to ${label} failed — ${a.message}`,
        details: { jobId, attempt: a.n, of: a.of, code: a.code, httpStatus: a.httpStatus, ms: a.ms, encryption: a.encryption ?? null },
      });
    }
    // STORY-006: every encrypted transmission (or refusal to transmit) is also a security event.
    if (adapter.channel) {
      const sec = out.attempts.find((a) => ['encryption-failure', 'integrity-failure', 'plaintext-refused'].includes(a.code));
      batch.add(sec
        ? { action: 'transmit', recordType: SECURITY_RECORD, recordId: d.id, outcome: sec.code === 'integrity-failure' ? 'alert' : 'failed', summary: `${d.id} to ${label}: ${sec.message}`, details: { jobId, code: sec.code } }
        : { action: 'transmit', recordType: SECURITY_RECORD, recordId: d.id, outcome: out.ok ? 'ok' : 'failed', summary: `${d.id} sent to ${label} encrypted with ${adapter.channel.alg} (key ${adapter.channel.keyId})${out.ok ? '' : ', but the endpoint did not accept it'}`, details: { jobId, alg: adapter.channel.alg, keyId: adapter.channel.keyId } });
    }
    const ops = [...batch.ops];
    if (out.ok) ops.push({ collection: 'syncState', record: { id: d.id, hash, syncedAt: ctx.now().toISOString(), jobId } });
    ctx.store.write(ops);
    results.push(out.ok
      ? { debtId: d.id, outcome: out.created ? 'created' : 'updated', attempts: out.attempts }
      : { debtId: d.id, outcome: 'failed', code: out.error.code, message: out.error.message, attempts: out.attempts });
  }
  const counts = Object.fromEntries(['created', 'updated', 'unchanged', 'skipped', 'failed'].map((k) => [k, results.filter((r) => r.outcome === k).length]));
  const finishedAt = ctx.now().toISOString();
  logAudit(ctx, actorId, {
    action: 'sync',
    recordType: 'TxDOT integration',
    recordId: jobId,
    outcome: counts.failed ? 'failed' : 'ok',
    summary: `Integration job finished: ${counts.created} created, ${counts.updated} updated, ${counts.unchanged} unchanged, ${counts.skipped} skipped, ${counts.failed} failed`,
    details: { jobId, counts },
  });
  return { jobId, startedAt, finishedAt, endpoint: label, counts, results };
}
