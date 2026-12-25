'use strict';
// 👑 God mode page: every order has all its parts and the server knows it, every key a tab names is there
const assert = require('assert'), fs = require('fs'), R = p => fs.readFileSync(require('path').join(__dirname, '..', p), 'utf8');
const src = R('public/godview.js'), srv = require('./server_src').src(), i = src.indexOf('const gvCmds'), j = src.indexOf('\nconst gvRow');
const C = new Function('me', 'G', 'FCS', 'wd', 'CU', 'WW', 'ZN', 'esc', src.slice(i, j) + '; return gvCmds();')({ god: {} }, {}, {}, null, { ph: 'off' }, { ph: 'off' }, { ph: 'off' }, s => s);
const act = srv.slice(srv.indexOf('function godAct'), srv.indexOf('function resetChar')), page = require('./client_src.js').src();
for (const [k, c] of Object.entries(C)) {
  assert(c.length === 6 && c[0] && c[1] && c[3] && c[5], k); assert.strictEqual(typeof c[4], c[5].sw || c[5].all ? 'boolean' : 'number', k);
  if (c[3].t === 'god') assert(act.includes(`m.op === '${c[3].op}'`), `the server knows ${c[3].op}`); else assert(page.includes(`  ${c[3].fn}(`), `a handler for ${c[3].fn}`);
  if (c[3].kind) assert(page.includes(`case '${c[3].kind}'`), c[3].kind);
}
for (const m of src.matchAll(/(?:R\(|= |\{)\[((?:'[a-z]+', ?)*'[a-z]+')\](?:\)|\.map\(k => gvRow)/g)) for (const k of m[1].match(/[a-z]+/g)) assert(C[k], k);
for (const m of src.matchAll(/gvRow\(C, '([a-z]+)'\)/g)) assert(C[m[1]], m[1]);
console.log('ok god view', Object.keys(C).length);
