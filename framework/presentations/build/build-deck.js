// Build a milestone deck from build/base.html (shell, charts helpers, narrated deck tour with spot-zoom and footnote
// captions; OBI male, Oge female), build/<name>-slides.html and build/<name>-charts.js.
//   node framework/presentations/build/build-deck.js m0
// Writes presentations/<name>/index.html (the public copy) and presentations/<name>/artifact.html (the artifact source).
const fs = require('fs');
const path = require('path');
const name = process.argv[2];
const titles = { m0: 'DebtBook Milestone 0: the Command Center' };
if (!titles[name]) throw new Error('usage: build-deck.js ' + Object.keys(titles).join('|'));
const root = path.resolve(__dirname, '..');
let d = fs.readFileSync(path.join(__dirname, 'base.html'), 'utf8');
d = d.replace(/<title>[^<]*<\/title>/, `<title>${titles[name]}</title>`);
const t0 = d.indexOf('<template id="slides">');
const t1 = d.indexOf('</template>') + '</template>'.length;
d = d.slice(0, t0) + fs.readFileSync(path.join(__dirname, `${name}-slides.html`), 'utf8').trim() + d.slice(t1);
const c0 = d.indexOf('  function points(host) {');
const cStart = d.indexOf('  var charts = {', c0);
const c1 = d.indexOf('\n  };', cStart) + '\n  };'.length;
if (c0 < 0 || cStart < 0) throw new Error('charts block not found');
d = d.slice(0, c0) + fs.readFileSync(path.join(__dirname, `${name}-charts.js`), 'utf8').trimEnd() + d.slice(c1);
fs.mkdirSync(path.join(root, name, 'screens'), { recursive: true });
fs.writeFileSync(path.join(root, name, 'index.html'), d);
const artifact = d.replace(/^<!doctype html>\s*<html[^>]*>\s*<head>\s*<meta charset="utf-8">\s*<meta name="viewport"[^>]*>\s*/i, '').replace(/<\/head>\s*<body>\s*/i, '').replace(/\s*<\/body>\s*<\/html>\s*$/i, '\n');
fs.writeFileSync(path.join(root, name, 'artifact.html'), artifact);
console.log(`${name} built: ${(d.match(/class="slide"/g) || []).length} slides, ${(d.match(/data-say-script=/g) || []).length} dialogues`);
