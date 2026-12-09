#!/usr/bin/env node
/*
 * Write `tables` into command-center/data-model.json from its `entities`.
 *
 *   node scripts/data-model-tables.mjs          rewrite the file
 *   node scripts/data-model-tables.mjs --check  exit 1 if `tables` is out of step with `entities`
 *
 * WHY: the file has two readers that expect two shapes. The Command Center's Data model tab reads
 * `entities` (fields as [name, type, note] in plain words). The platform's demo kit
 * (docs/demo-kit/scaffold-demo-spec.mjs) and the portal's demo link read `tables` (fields as
 * {name, type, note} in the kit's type words: id, ref, enum, boolean, money, timestamp, ...).
 * `entities` is the model the owner reviewed and approved; `tables` is derived from it here and
 * never edited by hand, so the two cannot disagree.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const file = path.join(root, 'command-center', 'data-model.json');

/** DebtObligation -> debt_obligation: the kit uses a table's name as its key and its row prefix. */
export const tableName = (s) => s.replace(/([a-z0-9])([A-Z])/g, '$1_$2').toLowerCase();

/** "draft, active, paid off, closed" or "TxDOT or vendor" -> "draft|active|paid off|closed". */
const choices = (note) => note.split(/,\s*|\s+or\s+/).map((v) => v.trim()).filter(Boolean).join('|');

export function toTables(model) {
  const names = new Set(model.entities.map((e) => e.name));
  return model.entities.map((e) => ({
    name: tableName(e.name),
    purpose: e.purpose,
    derived_from: e.from_requirements || [],
    fields: e.fields.map(([name, type, note = '']) => {
      if (type === 'identifier') return { name, type: 'id', note };
      if (names.has(type)) {
        // The kit reads the referenced table from the first word of the note, and "null" as optional.
        const optional = /\boptional\b/i.test(note);
        return { name, type: 'ref', note: [tableName(type), optional ? 'nullable' : '', note].filter(Boolean).join(', ') };
      }
      if (type === 'choice') return { name, type: 'enum', note: choices(note) };
      if (type === 'yes or no') return { name, type: 'boolean', note };
      if (type === 'date and time') return { name, type: 'timestamp', note };
      if (type === 'money') return { name, type: 'money', note: note ? `USD, ${note}` : 'USD' };
      if (['text', 'date', 'number'].includes(type)) return { name, type, note };
      throw new Error(`${e.name}.${name}: no kit type for "${type}"`);
    }),
  }));
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const model = JSON.parse(fs.readFileSync(file, 'utf8'));
  const tables = toTables(model);
  if (process.argv.includes('--check')) {
    const same = JSON.stringify(model.tables) === JSON.stringify(tables);
    console.log(same ? 'tables match entities' : 'tables are out of step with entities: run node scripts/data-model-tables.mjs');
    process.exit(same ? 0 : 1);
  }
  model.tables = tables;
  fs.writeFileSync(file, JSON.stringify(model, null, 2) + '\n');
  console.log(`wrote ${tables.length} tables, ${tables.reduce((n, t) => n + t.fields.length, 0)} fields`);
}
