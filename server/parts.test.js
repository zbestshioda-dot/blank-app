'use strict';
// node server/parts.test.js — game.js parts are put back in place, nothing else is touched
const assert = require('assert'), STA = require('./static.js'), fs = require('fs'), path = require('path');
const read = n => ({ 'a.js': "'use strict';\nconst A = 1;\n", 'b.js': 'const B = 2;\n' })[n];
const g = Buffer.from("(() => {\nx();\n//#part a.js\n//#part b.js\ny();\n})();\n");
assert.strictEqual(STA.parts('public/game.js', g, read).toString(), "(() => {\nx();\nconst A = 1;\n\nconst B = 2;\n\ny();\n})();\n");
assert.strictEqual(STA.parts('public/other.js', g, read), g);            // only game.js
assert.deepStrictEqual(STA.partNames(g.toString()), ['a.js', 'b.js']);
// the real game.js: every part it names exists, and the whole thing is valid code
const R = p => path.join(__dirname, '..', p), src = fs.readFileSync(R('public/game.js'), 'utf8');
for (const n of STA.partNames(src)) assert.ok(fs.existsSync(R('public/' + n)), 'missing part ' + n);
new Function(require('../tools/client_src.js').src());   // throws on a syntax error (parse only, not run)
console.log('ok   game.js parts: put back in place, all present, whole page code parses');
