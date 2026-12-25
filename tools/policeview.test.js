'use strict';
// 👮 the station's counter at night: no new case, drill or shift while the job givers sleep; on the page and on the server
const assert = require('assert'), fs = require('fs'), src = require('./client_src.js').src(), srv = fs.readFileSync(__dirname + '/../server/index.js', 'utf8'), D = require('../server/data.js');
const part = (a, b, s = srv) => { const i = s.indexOf(a); assert(i > 0, a); return s.slice(i, s.indexOf(b, i)); }, work = fs.readFileSync(__dirname + '/../server/act_work.js', 'utf8');
for (const k of ['police.dog', 'police.thief']) { const c = part(`'${k}': (`, 'spend(a,', work); assert(c.includes("deskShut(a, 'police')"), k); }
assert(part('function jobGame(a, m)', 'spend(a,').includes('deskShut(a, J.career)'), 'drills');
const line = src.match(/const deskSleeps = .*/)[0], f = (me, h) => new Function('me', 'G', 'isOpen', line + '; return deskSleeps;')(me, { deskOf: D.DESK_OF }, k => D.isOpen(k, h));
assert.strictEqual(f({}, 23)('police'), true); assert.strictEqual(f({}, 10)('police'), false); assert.strictEqual(f({ np: 1 }, 23)('police'), false); assert.strictEqual(f({}, 23)('thug'), false);
const r = new Function(src.match(/const PO_RANK = .*/)[0] + src.match(/const poRank = .*/)[0] + 'return poRank;')();
assert.deepStrictEqual([0, 4, 5, 60, 999].map(n => r(n).i), [0, 0, 1, 3, 4]); assert.strictEqual(r(999).next, undefined);
console.log('ok   police station');
