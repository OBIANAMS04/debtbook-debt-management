// Storage abstraction. One interface, two backends: in memory (tests, Node) and localStorage (the browser workspace).
//
//   read(collection)        -> array of copies (callers can never mutate stored rows by accident)
//   get(collection, id)     -> one copy or null
//   write(ops)              -> applies every { collection, record } upsert, or none of them (all-or-nothing)
//
// The `audit` collection is append-only: write() refuses to replace an audit entry that already exists.
// A backend that cannot be read or written raises StoreUnavailableError; nothing is half-written.

import { StoreUnavailableError } from './errors.mjs';
import { clone } from './util.mjs';

export const APPEND_ONLY = new Set(['audit']);

function createStore(backend) {
  const load = () => {
    let state;
    try {
      state = backend.load();
    } catch (err) {
      throw new StoreUnavailableError('The data store could not be read. Nothing was changed.', err);
    }
    return state ?? {};
  };

  return {
    kind: backend.kind,
    read(collection) {
      return clone(load()[collection] ?? []);
    },
    get(collection, id) {
      const row = (load()[collection] ?? []).find((r) => r.id === id);
      return row ? clone(row) : null;
    },
    write(ops) {
      const state = clone(load());
      for (const { collection, record } of ops) {
        if (!record || typeof record.id !== 'string') throw new Error(`write(${collection}): every record needs a string id`);
        const rows = (state[collection] ??= []);
        const i = rows.findIndex((r) => r.id === record.id);
        if (i >= 0 && APPEND_ONLY.has(collection)) throw new Error(`${collection} is append-only: entry ${record.id} already exists and cannot be changed`);
        if (i >= 0) rows[i] = clone(record);
        else rows.push(clone(record));
      }
      try {
        backend.save(state);
      } catch (err) {
        throw new StoreUnavailableError('The data store could not be written. Nothing was changed.', err);
      }
    },
    /** Replaces everything (used to seed or reset the sample). */
    reset(state) {
      try {
        backend.save(clone(state));
      } catch (err) {
        throw new StoreUnavailableError('The data store could not be reset.', err);
      }
    },
  };
}

/** In-memory store. `setAvailable(false)` simulates a database connection failure for tests and the demo. */
export function createMemoryStore(initial = {}) {
  let state = clone(initial);
  let available = true;
  const store = createStore({
    kind: 'memory',
    load() {
      if (!available) throw new Error('connection refused (simulated database outage)');
      return state;
    },
    save(next) {
      if (!available) throw new Error('connection refused (simulated database outage)');
      state = next;
    },
  });
  store.setAvailable = (v) => {
    available = Boolean(v);
  };
  return store;
}

/** localStorage store: the whole state under one key, so a save is a single setItem (all-or-nothing). */
export function createLocalStore(storage, key = 'debtbook.r0.v1') {
  let available = true;
  const store = createStore({
    kind: 'localStorage',
    load() {
      if (!available) throw new Error('connection refused (simulated database outage)');
      const raw = storage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    },
    save(next) {
      if (!available) throw new Error('connection refused (simulated database outage)');
      storage.setItem(key, JSON.stringify(next));
    },
  });
  store.setAvailable = (v) => {
    available = Boolean(v);
  };
  store.isEmpty = () => storage.getItem(key) == null;
  return store;
}

/** Next id in a collection: prefix plus one more than the highest number already used. */
export function nextId(rows, prefix, width = 3) {
  const used = rows.map((r) => (r.id.startsWith(prefix) ? Number(r.id.slice(prefix.length)) : NaN)).filter(Number.isFinite);
  const n = (used.length ? Math.max(...used) : 0) + 1;
  return `${prefix}${String(n).padStart(width, '0')}`;
}
