// demo/demo-spec.json against the rules the demo contract sets for the sample (docs/demo-kit/DEMO_SPEC_CONTRACT.md).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = (p) => JSON.parse(fs.readFileSync(new URL(`../${p}`, import.meta.url), 'utf8'));
const spec = read('demo/demo-spec.json');
const plan = read('.colaberry/plan.json');
const manifest = read('.colaberry/manifest.json');
const rowsOf = (k) => spec.entities[k].rows;
const has = (k, id) => rowsOf(k).some((r) => r.id === id);

test('it is a demo, at schema 2, built from the current plan', () => {
  assert.equal(spec.schema_version, 2);
  assert.equal(spec.environment, 'demo');
  assert.equal(spec.source.plan_sha256, manifest.plan_sha256);
  assert.equal(spec.source.refined, true);
});

test('every ref in every row points at a row that exists', () => {
  for (const [k, e] of Object.entries(spec.entities)) {
    for (const f of e.fields.filter((x) => x.type === 'ref')) {
      for (const r of e.rows) if (r[f.key] != null) assert.ok(has(f.ref, r[f.key]), `${k}.${r.id}.${f.key} -> ${r[f.key]}`);
    }
    for (const r of e.rows) assert.match(r.id, /^[a-z0-9]+$/, `${k} row id ${r.id}`);
  }
});

test('enum values are ones the field declares', () => {
  for (const [k, e] of Object.entries(spec.entities)) {
    for (const f of e.fields.filter((x) => x.type === 'enum')) {
      for (const r of e.rows) if (r[f.key] != null) assert.ok(f.values.includes(r[f.key]), `${k}.${r.id}.${f.key} = ${r[f.key]}`);
    }
  }
});

test('two dates of one type, in declaration order, never run backwards (rule 7)', () => {
  const when = (v) => (v ? Date.parse(v.replace(/,\s*(\d{1,2}:\d{2}\s*[AP]M)$/, ' $1')) : NaN);
  for (const [k, e] of Object.entries(spec.entities)) {
    for (const type of ['date', 'datetime']) {
      const pair = e.fields.filter((f) => f.type === type).slice(0, 2);
      if (pair.length < 2) continue;
      for (const r of e.rows) {
        const a = when(r[pair[0].key]);
        const b = when(r[pair[1].key]);
        if (!Number.isNaN(a) && !Number.isNaN(b)) assert.ok(b >= a, `${k}.${r.id}: ${pair[0].key} ${r[pair[0].key]} after ${pair[1].key} ${r[pair[1].key]}`);
      }
    }
  }
});

test('every plan story has a screen in coverage, and every screen it names exists', () => {
  const covered = new Map(spec.coverage.map((c) => [c.story, c]));
  // Release r1 holds the proposal stories (P1 to P8): documents, not screens, so the demo does not cover them.
  for (const s of plan.stories.filter((x) => x.release !== 'r1')) {
    const c = covered.get(s.id);
    assert.ok(c, `${s.id} missing from coverage`);
    assert.ok(c.screen ? spec.screens[c.screen] : c.note, `${s.id}: no screen and no reason`);
  }
});

test('every guardrail in the plan appears and says where it holds', () => {
  const safe = plan.requirements.filter((r) => r.kind === 'SAFE').map((r) => r.id).sort();
  assert.deepEqual(spec.guardrails.map((g) => g.id).sort(), safe);
  for (const g of spec.guardrails) assert.ok(g.shown_as && g.shown_as.length > 20, `${g.id} has no shown_as`);
});

test('the sample keeps the guardrails: secure links only, and an inactive account sees nothing', () => {
  for (const s of rowsOf('system_integration')) assert.equal(s.secure_transmission, true, `${s.id} is not secure`);
  const inactive = new Set(rowsOf('person').filter((p) => !p.active).map((p) => p.id));
  for (const a of rowsOf('audit_entry').filter((x) => inactive.has(x.actor))) assert.match(a.before_after, /^Refused/, `${a.id}: an inactive account was let in`);
  for (const k of ['payment', 'forecast', 'risk_assessment', 'report', 'proposal_score']) {
    for (const r of rowsOf(k)) for (const v of Object.values(r)) assert.ok(!inactive.has(v), `${k}.${r.id} credits an inactive account`);
  }
});

test('no field is private, so no value is hiding in one; sample people are invented', () => {
  for (const e of Object.values(spec.entities)) for (const f of e.fields) if (f.type === 'private') for (const r of e.rows) assert.equal(r[f.key], undefined);
  for (const p of rowsOf('person')) assert.match(p.identity_reference, /^idm-/);
});

test('a decision waits on the persona and ripples elsewhere when made', () => {
  const q = spec.screens[spec.nav.flatMap((g) => g.items).find((i) => i.screen === 'approvals').screen];
  const pending = rowsOf(q.entity).filter((r) => Object.entries(q.pending).every(([k, v]) => r[k] === v));
  assert.equal(pending.length, 1);
  for (const a of q.actions) assert.ok(a.also && a.also.length && a.log, `${a.label} changes nothing else`);
  const held = rowsOf('forecast').filter((f) => f.debt === pending[0].debt && f.reviewed_by === null);
  assert.equal(held.length, 1, 'the forecast the decision releases');
});

test('events name rows, link causes inside their own work, and verify no identity', () => {
  const ids = new Set(spec.events.map((e) => e.event_id));
  const byId = new Map(spec.events.map((e) => [e.event_id, e]));
  for (const e of spec.events) {
    assert.ok(Object.values(spec.entities).some((x) => x.rows.some((r) => r.id === e.work_id)), `${e.event_id} work_id ${e.work_id}`);
    if (e.parent_event_id) {
      assert.ok(ids.has(e.parent_event_id), `${e.event_id} parent`);
      assert.equal(byId.get(e.parent_event_id).work_id, e.work_id, `${e.event_id} parent is other work`);
    }
    assert.equal(e.actor.verified, false);
    assert.equal(e.environment, 'demo');
    if (['failed', 'reverted'].includes(e.status)) assert.ok(e.recovery_ref, `${e.event_id} has no way back`);
    for (const r of e.policy_refs) assert.ok(plan.requirements.some((q) => q.id === r), `${e.event_id} cites ${r}`);
  }
  assert.ok(spec.events.some((e) => e.actor.type === 'human' && e.autonomy_tier === 'A0'), 'a person acts in the timeline');
});
