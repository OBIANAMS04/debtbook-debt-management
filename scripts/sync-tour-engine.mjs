// One tour engine for every page. framework/tour-snippet.html is the source; each deck carries a copy between
// <!-- deck-tour start --> and <!-- deck-tour end --> (same script and styles, deck mode, no page-only launch button).
// This copies the snippet's <style> and <script> into build/base.html and every deck, then rebuilds the framework page.
//   node scripts/sync-tour-engine.mjs            (writes)
//   node scripts/sync-tour-engine.mjs --check    (exit 1 if any copy differs)
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = resolve(fileURLToPath(new URL('..', import.meta.url)));
const fw = join(repo, 'framework');
const snippet = readFileSync(join(fw, 'tour-snippet.html'), 'utf8');
const block = (s, open, close) => { const a = s.indexOf(open), b = s.indexOf(close, a); if (a < 0 || b < 0) throw new Error('block not found: ' + open); return [a, b + close.length]; };
const [ss, se] = block(snippet, '<style>', '</style>');
const style = snippet.slice(ss, se).replace(/\/\* tour-launch: page only \(start\) \*\/[\s\S]*?\/\* tour-launch: page only \(end\) \*\/\n/, '');
const [cs, ce] = block(snippet, '<script>', '</script>');
const script = snippet.slice(cs, ce);

const decks = ['presentations/build/base.html', ...['m0', 'm1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7', 'prep-3'].map((d) => `presentations/${d}/index.html`), 'presentations/m0/artifact.html']
  .map((f) => join(fw, f)).filter(existsSync);
const check = process.argv.includes('--check');
let differ = 0;
for (const f of decks) {
  const s = readFileSync(f, 'utf8');
  const [a, b] = block(s, '<!-- deck-tour start -->', '<!-- deck-tour end -->');
  let t = s.slice(a, b);
  const [s1, s2] = block(t, '<style>', '</style>'); t = t.slice(0, s1) + style + t.slice(s2);
  const [c1, c2] = block(t, '<script>', '</script>'); t = t.slice(0, c1) + script + t.slice(c2);
  const out = s.slice(0, a) + t + s.slice(b);
  if (out !== s) { differ++; if (check) console.log('differs:', f); else { writeFileSync(f, out); console.log('synced:', f); } }
}
if (check) { if (differ) process.exit(1); console.log(`all ${decks.length} decks carry the snippet's engine`); }
else { execFileSync(process.execPath, [join(fw, 'build.js')], { stdio: 'inherit' }); console.log(`${differ} of ${decks.length} decks updated`); }
