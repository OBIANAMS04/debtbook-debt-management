// Shared setup for the r0 tests: a fresh in-memory store seeded from demo/demo-spec.json, and a controllable clock.
// (Not a test file itself: the runner only picks up *.test.mjs.)
import fs from 'node:fs';
import { createMemoryStore, createContext, seedFromDemoSpec } from '../app/core/index.mjs';

export const spec = JSON.parse(fs.readFileSync(new URL('../demo/demo-spec.json', import.meta.url), 'utf8'));

export function makeSystem({ at = '2026-12-10T15:00:00.000Z', empty = false } = {}) {
  let clock = new Date(at);
  const seed = seedFromDemoSpec(spec);
  const store = createMemoryStore(empty ? { ...seed, debts: [], bonds: [] } : seed);
  const ctx = createContext({ store, now: () => new Date(clock) });
  const tick = (ms = 60_000) => {
    clock = new Date(clock.getTime() + ms);
  };
  return { store, ctx, tick };
}

/** Audit entries written by this test run (the seeded sample history is left out). */
export const newAudit = (store) => store.read('audit').filter((e) => e.id.startsWith('au-'));

export const PEOPLE = {
  debtManager: 'p101', // Elena Ruiz
  analyst: 'p103', // Marcus Bell, finance analyst
  disclosure: 'p104', // Priya Nair, disclosure officer
  reviewer: 'p105', // Tomas Vega, risk reviewer
  auditor: 'p106', // Leah Okafor
  admin: 'p107', // Wei Chen
  vendor: 'p108', // Sam Quinn, vendor staff (active)
  deactivated: 'p109', // Dara Flores, vendor staff, deactivated
};
