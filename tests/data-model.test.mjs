// The data model file has two readers: the Command Center reads `entities`, the demo kit reads `tables`.
// `tables` is derived from `entities` by scripts/data-model-tables.mjs and must never drift from it.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { toTables, tableName } from '../scripts/data-model-tables.mjs';

const model = JSON.parse(fs.readFileSync(new URL('../command-center/data-model.json', import.meta.url), 'utf8'));

test('tables are exactly what the approved entities give', () => {
  assert.deepEqual(model.tables, toTables(model));
});

test('every ref points at a table that exists, and every type is one the demo kit knows', () => {
  const names = new Set(model.tables.map((t) => t.name));
  const kit = new Set(['id', 'ref', 'enum', 'boolean', 'money', 'timestamp', 'text', 'date', 'number']);
  for (const t of model.tables) {
    for (const f of t.fields) {
      assert.ok(kit.has(f.type), `${t.name}.${f.name}: ${f.type}`);
      if (f.type === 'ref') assert.ok(names.has(f.note.split(/[\s,]/)[0]), `${t.name}.${f.name} -> ${f.note}`);
      if (f.type === 'enum') assert.ok(f.note.split('|').length > 1, `${t.name}.${f.name} has one value`);
    }
  }
});

test('table names are the lower-case form the kit uses for keys', () => {
  assert.equal(tableName('DebtObligation'), 'debt_obligation');
  assert.equal(tableName('AccountingScheduleEntry'), 'accounting_schedule_entry');
});
