// STORY-003 — Basic reporting and dashboard setup.
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateReport, NO_DATA, AccessDeniedError, StoreUnavailableError } from '../app/core/index.mjs';
import { makeSystem, newAudit, PEOPLE } from './r0-fixture.mjs';

const ASOF = '2026-12-10';

test('STORY-003 AC1: Given debt data, when I generate a report, then the system displays key metrics.', () => {
  const { ctx, store } = makeSystem();
  const r = generateReport(ctx, PEOPLE.debtManager, { asOf: ASOF });
  assert.equal(r.status, 'ok');
  const m = r.metrics;
  // Active debts with a balance: do101 702.15M + do102 356.8M + do103 1,042.3M + do104 175M. The paid-off loan and the draft are out.
  assert.equal(m.debtCount, 4);
  assert.equal(m.totalOutstanding, 2276250000);
  assert.deepEqual(m.byType.map((t) => [t.debtType, t.count, t.outstanding]), [['bond', 3, 2101250000], ['note', 1, 175000000]]);
  // Unpaid lines due 10 Dec 2026 to 10 Dec 2027: ps104 (25.6125M), ps105 (36.013M), ps106 (5.6385M), ps107 (49.940625M).
  assert.equal(m.debtServiceNext12.total, 117204625);
  assert.equal(m.debtServiceNext12.lines.length, 4);
  assert.equal(m.upcomingMaturities[0].debtId, 'do104', 'soonest maturity first');
  assert.ok(store.get('reports', r.id), 'the report is kept');
});

test('STORY-003 AC2: Given no data, when I generate a report, then the system indicates no data available.', () => {
  const { ctx } = makeSystem({ empty: true });
  const r = generateReport(ctx, PEOPLE.debtManager, { asOf: ASOF });
  assert.equal(r.status, 'no-data');
  assert.equal(r.metrics, null, 'no zeros that read as results');
  assert.match(r.message, new RegExp(`^${NO_DATA}`));
  const scoped = generateReport(makeSystem().ctx, PEOPLE.debtManager, { asOf: ASOF, debtType: 'other' });
  assert.equal(scoped.status, 'no-data', 'a scope with no debts says so too');
});

test('STORY-003 AC3 (Trust): Report generation is logged with user details.', () => {
  const { ctx, store } = makeSystem();
  generateReport(ctx, PEOPLE.analyst, { asOf: ASOF });
  generateReport(ctx, PEOPLE.auditor, { asOf: ASOF, debtType: 'loan' });
  const [a, b] = newAudit(store);
  assert.deepEqual([a.actorId, a.actorName, a.actorRole, a.action, a.recordType], ['p103', 'Marcus Bell', 'finance analyst', 'generate', 'Report']);
  assert.deepEqual(a.details.requestedBy, { id: 'p103', name: 'Marcus Bell', role: 'finance analyst' });
  assert.ok(a.at);
  assert.match(b.summary, /Leah Okafor \(auditor\): No data available/);
});

test('STORY-003 failure path: unauthorized report access is refused and logged', () => {
  const { ctx, store } = makeSystem();
  assert.throws(() => generateReport(ctx, PEOPLE.vendor), AccessDeniedError);
  assert.equal(store.read('reports').length, 0);
  assert.equal(newAudit(store)[0].outcome, 'refused');
});

test('STORY-003 failure path: a data retrieval error fails the report with a clear message and stores nothing', () => {
  const { ctx, store } = makeSystem();
  store.setAvailable(false);
  assert.throws(() => generateReport(ctx, PEOPLE.debtManager), StoreUnavailableError);
  store.setAvailable(true);
  assert.equal(store.read('reports').length, 0);
});
