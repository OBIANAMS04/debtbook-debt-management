// Assemble framework/PROJECT-FRAMEWORK.html from head.html (styles), body.html (content and tour dialogue)
// and tour-snippet.html (the guided-tour engine: spot-zoom, footnote captions, OBI male, Oge female).
//   node framework/build.js
const fs = require('fs');
const path = require('path');
const read = (f) => fs.readFileSync(path.join(__dirname, f), 'utf8');
const out = '<!DOCTYPE html>\n' + read('head.html').trim() + '\n\n' + read('body.html').trim() + '\n\n' + read('tour-snippet.html').trim() + '\n';
fs.writeFileSync(path.join(__dirname, 'PROJECT-FRAMEWORK.html'), out);
console.log('wrote PROJECT-FRAMEWORK.html', out.length, 'bytes');
