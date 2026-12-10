// STORY-006 — Security measures for data protection (REQ-004, REQ-017). Runs headless; the workspace only monitors it.
//
// Working in the demo, not in production, and not certified against any standard:
//   requestDataAccess   Role-based read policy per collection, with field-level masking. Unknown, deactivated, locked or
//                       under-privileged accounts are denied and nothing is returned. Three refused requests from one
//                       account inside 15 minutes is treated as a possible breach: the account is locked (for every
//                       permission, see authorize in context.mjs) until an administrator clears it.
//   createSecureChannel AES-GCM-256 through WebCrypto (globalThis.crypto.subtle — the same API in Node and the browser).
//   seal / open         Authenticated encryption: a changed byte in transit fails the tag check and is rejected.
//   secureTransmit      Seals, then sends. If sealing fails nothing is sent: there is no plaintext fallback.
// Every one of these writes a "Security event" to the append-only audit trail; refusals from authorize() are security
// events too, so securityEvents() returns both. The key is random per session and never stored or logged; only a
// SHA-256 fingerprint of it (the key id) is.

import { findActor, logAudit, auditBatch, authorize } from './context.mjs';
import { AccessDeniedError, DebtBookError, NotFoundError } from './errors.mjs';

export const SECURITY_RECORD = 'Security event';
export const CIPHER = 'AES-GCM-256';
export const BREACH_WINDOW_MINUTES = 15;
export const BREACH_THRESHOLD = 3;

const ANALYSTS = ['debt manager', 'finance analyst', 'disclosure officer', 'risk reviewer', 'auditor', 'administrator'];

/** Who may read what. `masked` lists fields hidden from everyone except the roles named (and, for people, the person). */
export const DATA_POLICY = {
  debts: { label: 'Debt record', plural: 'debt records', read: ANALYSTS },
  bonds: { label: 'Bond issue', plural: 'bond issues', read: ANALYSTS },
  payments: { label: 'Payment', plural: 'payments', read: ['debt manager', 'finance analyst', 'auditor', 'administrator'] },
  people: { label: 'Person', plural: 'people records', read: ['debt manager', 'auditor', 'administrator'], masked: { identity_reference: ['administrator'] } },
  audit: { label: 'Audit entry', plural: 'audit entries', read: ['auditor', 'administrator'] },
};

export const mask = (v) => (v == null ? v : `••••${String(v).slice(-2)}`);

/** The account's open lockout, if any. */
export function activeLockout(ctx, actorId) {
  return ctx.store.read('lockouts').find((l) => l.id === actorId && !l.clearedAt) ?? null;
}

function recentRefusals(ctx, actorId) {
  const since = new Date(ctx.now().getTime() - BREACH_WINDOW_MINUTES * 60_000).toISOString();
  return ctx.store.read('audit').filter((e) => e.recordType === SECURITY_RECORD && e.action === 'access' && e.outcome === 'refused' && e.actorId === actorId && e.at >= since);
}

/** Denies, logs the denial, and locks the account if this is the third refusal inside the window. */
function deny(ctx, actorId, recordId, reason) {
  logAudit(ctx, actorId, { action: 'access', recordType: SECURITY_RECORD, recordId, outcome: 'refused', summary: `Data access denied: ${reason}. Nothing was shown.` });
  const refusals = recentRefusals(ctx, actorId);
  if (refusals.length >= BREACH_THRESHOLD && actorId && !activeLockout(ctx, actorId)) {
    const at = ctx.now().toISOString();
    const lock = { id: actorId, lockedAt: at, reason: `${refusals.length} refused data requests inside ${BREACH_WINDOW_MINUTES} minutes`, clearedAt: null, clearedBy: null };
    const batch = auditBatch(ctx, actorId);
    batch.add({ action: 'alert', recordType: SECURITY_RECORD, recordId: actorId, outcome: 'alert', summary: `Possible security breach: ${lock.reason} from ${actorId}. The account is locked until an administrator clears it.`, after: lock });
    ctx.store.write([{ collection: 'lockouts', record: lock }, ...batch.ops]);
  }
  throw new AccessDeniedError(`Access denied: ${reason}.`, { actorId, recordId });
}

/**
 * One data access request. Returns a copy of the record with masked fields hidden, or throws AccessDeniedError
 * (unauthorized) / NotFoundError. Granted and denied requests are both security events.
 */
export function requestDataAccess(ctx, actorId, { collection, id }) {
  const policy = DATA_POLICY[collection];
  const ref = `${collection}/${id}`;
  const actor = findActor(ctx, actorId);
  if (!policy) deny(ctx, actorId, ref, `"${collection}" is not a collection that can be requested`);
  if (!actor) deny(ctx, actorId, ref, `account ${actorId ?? '(none)'} is not known to TxDOT identity management`);
  if (!actor.active) deny(ctx, actorId, ref, `${actor.display_name}'s account is deactivated in TxDOT identity management`);
  if (activeLockout(ctx, actorId)) deny(ctx, actorId, ref, `${actor.display_name}'s account is locked after repeated refused requests`);
  if (!policy.read.includes(actor.role)) deny(ctx, actorId, ref, `the ${actor.role} role may not read ${policy.plural}`);
  const record = ctx.store.get(collection, id);
  if (!record) {
    logAudit(ctx, actorId, { action: 'access', recordType: SECURITY_RECORD, recordId: ref, outcome: 'rejected', summary: `Data access: there is no ${policy.label.toLowerCase()} ${id}.` });
    throw new NotFoundError(`There is no ${policy.label.toLowerCase()} ${id}.`);
  }
  const masked = [];
  for (const [field, roles] of Object.entries(policy.masked ?? {})) {
    const self = collection === 'people' && record.id === actorId;
    if (field in record && !roles.includes(actor.role) && !self) {
      record[field] = mask(record[field]);
      masked.push(field);
    }
  }
  logAudit(ctx, actorId, { action: 'access', recordType: SECURITY_RECORD, recordId: ref, outcome: 'ok', summary: `Data access granted to ${actor.display_name} (${actor.role}): ${policy.label.toLowerCase()} ${id}${masked.length ? `, with ${masked.join(', ')} masked` : ''}.`, details: { masked } });
  return { record, masked };
}

/** An administrator clears a lockout. Audited. */
export function clearLockout(ctx, adminId, actorId) {
  authorize(ctx, adminId, 'security.manage', { action: 'clear', recordType: SECURITY_RECORD, recordId: actorId });
  const lock = activeLockout(ctx, actorId);
  if (!lock) throw new NotFoundError(`${actorId} is not locked.`);
  const next = { ...lock, clearedAt: ctx.now().toISOString(), clearedBy: adminId };
  const batch = auditBatch(ctx, adminId);
  batch.add({ action: 'clear', recordType: SECURITY_RECORD, recordId: actorId, summary: `Lockout on ${actorId} cleared by an administrator.`, before: lock, after: next });
  ctx.store.write([{ collection: 'lockouts', record: next }, ...batch.ops]);
  return next;
}

// ---------- encryption (WebCrypto AES-GCM-256) ----------

const subtle = () => globalThis.crypto?.subtle ?? null;
const toB64 = (bytes) => {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s);
};
const fromB64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');

/** SHA-256 of a string, hex. A real cryptographic hash (WebCrypto). */
export async function sha256Hex(text) {
  if (!subtle()) throw new DebtBookError('crypto-unavailable', 'WebCrypto is not available here, so nothing can be hashed.');
  return hex(await subtle().digest('SHA-256', new TextEncoder().encode(text)));
}

/**
 * A secure channel with a fresh random 256-bit key. The key is non-extractable once imported; only its SHA-256 key id
 * is ever shown. `broken: true` makes a channel with no usable key, to demonstrate the encryption-failure path.
 */
export async function createSecureChannel({ name = 'TxDOT link', broken = false } = {}) {
  if (!subtle()) throw new DebtBookError('encryption-failure', 'Encryption failure: WebCrypto is not available, so no secure channel can be opened.');
  if (broken) return { name, alg: CIPHER, keyId: 'none', key: null };
  const raw = globalThis.crypto.getRandomValues(new Uint8Array(32));
  const keyId = `k-${(await sha256Hex(toB64(raw))).slice(0, 12)}`;
  const key = await subtle().importKey('raw', raw, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
  raw.fill(0);
  return { name, alg: CIPHER, keyId, key };
}

/** Encrypts a string. Returns an envelope { v, alg, keyId, iv, ct }; the plaintext is not in it. */
export async function seal(channel, plaintext) {
  if (!channel?.key || !subtle()) throw new DebtBookError('encryption-failure', `Encryption failure: the ${channel?.name ?? 'secure'} channel has no usable key.`);
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
  const ct = await subtle().encrypt({ name: 'AES-GCM', iv, additionalData: new TextEncoder().encode(channel.keyId) }, channel.key, new TextEncoder().encode(plaintext));
  return { v: 1, alg: CIPHER, keyId: channel.keyId, iv: toB64(iv), ct: toB64(new Uint8Array(ct)) };
}

/** Decrypts an envelope. A wrong key or any changed byte fails the GCM tag check: code 'integrity-failure'. */
export async function open(channel, envelope) {
  if (!channel?.key) throw new DebtBookError('encryption-failure', 'Encryption failure: no key to decrypt with.');
  if (!envelope || envelope.alg !== CIPHER || envelope.keyId !== channel.keyId) {
    throw new DebtBookError('integrity-failure', `Integrity failure: the message is not an ${CIPHER} envelope for key ${channel.keyId}.`);
  }
  try {
    const pt = await subtle().decrypt({ name: 'AES-GCM', iv: fromB64(envelope.iv), additionalData: new TextEncoder().encode(channel.keyId) }, channel.key, fromB64(envelope.ct));
    return new TextDecoder().decode(pt);
  } catch (err) {
    throw new DebtBookError('integrity-failure', `Integrity failure: the message was altered or sealed with another key (authentication tag did not verify: ${err.name}).`);
  }
}

/** Flips one byte of the ciphertext: what an attacker changing data in transit would do. For the demo and tests. */
export function tamper(envelope) {
  const ct = fromB64(envelope.ct);
  ct[Math.floor(ct.length / 2)] ^= 0x01;
  return { ...envelope, ct: toB64(ct) };
}

/**
 * Sends `payload` over `channel` through `send(envelope)` (an async function standing for the wire). Always encrypted:
 * if sealing fails, nothing is sent and the failure is logged. The log keeps the ciphertext's SHA-256, never the plaintext.
 */
export async function secureTransmit(ctx, actorId, channel, payload, send, { destination = 'TxDOT financial system (simulated)' } = {}) {
  const text = JSON.stringify(payload);
  let envelope;
  try {
    envelope = await seal(channel, text);
  } catch (err) {
    logAudit(ctx, actorId, { action: 'transmit', recordType: SECURITY_RECORD, recordId: destination, outcome: 'failed', summary: `${err.message} Nothing was sent to ${destination}; there is no unencrypted fallback.` });
    throw err;
  }
  const digest = await sha256Hex(envelope.ct);
  let reply;
  try {
    reply = await send(envelope);
  } catch (err) {
    const breach = err.code === 'integrity-failure';
    logAudit(ctx, actorId, {
      action: 'transmit', recordType: SECURITY_RECORD, recordId: destination, outcome: breach ? 'alert' : 'failed',
      summary: breach
        ? `Possible security breach: the message to ${destination} was altered in transit and was rejected (${err.message})`
        : `Encrypted send to ${destination} failed: ${err.message}`,
      details: { alg: envelope.alg, keyId: envelope.keyId, ciphertextSha256: digest },
    });
    throw err;
  }
  logAudit(ctx, actorId, { action: 'transmit', recordType: SECURITY_RECORD, recordId: destination, summary: `Sent ${text.length} bytes to ${destination} encrypted with ${envelope.alg} (key ${envelope.keyId}); ciphertext SHA-256 ${digest.slice(0, 16)}…`, details: { alg: envelope.alg, keyId: envelope.keyId, ciphertextSha256: digest, bytes: text.length } });
  return { envelope, ciphertextSha256: digest, reply };
}

/** A receiving end for secureTransmit: decrypts with the shared channel, refuses anything that does not verify. */
export function createSecureReceiver(channel, { onMessage = () => ({ ok: true }) } = {}) {
  const received = [];
  return {
    received,
    async receive(envelope) {
      const payload = JSON.parse(await open(channel, envelope));
      received.push(payload);
      return onMessage(payload);
    },
  };
}

/** Every security event: the Security event entries plus every refusal written by authorize(), newest first. */
export function securityEvents(ctx) {
  return ctx.store
    .read('audit')
    .filter((e) => e.recordType === SECURITY_RECORD || e.outcome === 'refused')
    .sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : b.id.localeCompare(a.id)));
}
