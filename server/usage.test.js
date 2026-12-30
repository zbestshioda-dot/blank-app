'use strict';
// 🧭 node server/usage.test.js: which systems are used, every door of a system together
const assert = require('assert'), fs = require('fs'), path = require('path'), U = require('./usage'), D = require('./data');
const rd = f => fs.readFileSync(path.join(__dirname, f), 'utf8'), types = new Set(D.STATIONS.map(s => s.type)), panels = rd('../public/renderpanel.js');
const cmds = new Set(fs.readdirSync(__dirname).filter(f => /^cmd_/.test(f)).flatMap(f => [...rd(f).matchAll(/^    ([a-zA-Z0-9_]+): /gm)].map(m => m[1]))), OWN = ['td_open', 'pay', 'w:shift', 'w:story'];
for (const s of U.SYS) for (const d of s.d) assert(OWN.includes(d) || (d.startsWith('s:') ? types.has(d.slice(2)) : d.startsWith('w:') ? panels.includes(`case '${d.split(':')[1]}'`) : cmds.has(d)), `${s.n}: no such door ${d}`);
assert.strictEqual(new Set(U.SYS.map(s => s.n)).size, U.SYS.length); { const all = U.SYS.flatMap(s => s.d); assert.strictEqual(new Set(all).size, all.length, 'a door belongs to one system'); }
// every app of the phone is one of them (its window or tab), so no app can hide from the count
const ph = rd('../public/phone.js'), apps = ph.slice(ph.indexOf('const PH_APPS'), ph.indexOf('const phOk'));
for (const [, k] of apps.matchAll(/fn: 'open', kind: '(\w+)'/g)) assert(k === 'god' || U.winKey(k), 'app window not counted: ' + k); for (const [, t] of apps.matchAll(/fn: 'qtab', set: \{ tab: '(\w+)'/g)) assert(U.winKey('phone:' + t), 'app tab not counted: ' + t);
assert.deepStrictEqual(['phone:fish', 'bank:stock', 'bank:x', 'bag:wear', 'phone:home', 'god', '__proto__', ''].map(U.winKey), ['w:phone:fish', 'w:bank:stock', '', 'w:bag:wear', '', '', '', ''].map((x, i) => i === 2 ? U.winKey('bank:x') : x));
assert.strictEqual(U.winKey('bank:x'), 'w:bank', 'an unknown page of a window = the window');
const on = new Set(Array.from({ length: 40 }, (_, i) => 'p' + i)), day = o => ({ __t: 1, ...o }), L = {}; for (let d = 90; d <= 100; d++) L[d] = day({ gang: [3, ['p1', 'p2']], 'w:gang': [1, ['p3']], shop: [2, ['p5', 'gone']], trade_offer: [1, ['p9']] });
let V = U.view(L, 100, on, t => t === 'fashion' ? ['shop'] : []), r = n => V.sys.find(x => x.n === n);
assert.deepStrictEqual([r('แก๊ง').u, r('แก๊ง').pct, r('แก๊ง').c, r('แก๊ง').low], [3, 7.5, 28, 0], 'three doors, three people, 7 days'); assert.strictEqual(r('ร้านแฟชั่น').u, 1, 'who left is not counted'); assert.strictEqual(r('แลกของกับผู้เล่น').low, 1); assert.strictEqual(r('แชท').low, 0, 'never hide'); assert(V.sys[0].u === 0 && V.sys.at(-1).u === 3);
for (let d = 90; d < 97; d++) delete L[d]['w:gang']; V = U.view(L, 100, on, () => []); assert.strictEqual(V.days, 3); assert.strictEqual(r('ปฏิทิน').low, 0, 'windows: not judged before seven days'); assert.strictEqual(r('แลกของกับผู้เล่น').low, 1, 'commands were counted long before');
assert(!U.view(L, 100, new Set(['p1']), () => []).sys.some(x => x.low), 'too few players'); assert.strictEqual(U.view({}, 100, on, () => []).days, 0); assert(!/p\d/.test(JSON.stringify(V)), 'never who');
// the counter itself: windows by name, odd names never touch the server's own objects
{ const src = require('../tools/server_src').src(), a = src.indexOf('const TD_K'), b = src.indexOf('const USE_N', a), log = {}, X = require('vm').createContext({ UG: U, isAdmin: () => false, ST: {}, stKey: () => '', USE_SKIP: new Set(['pn']), dayNum: () => 5, useLog: log, lk: x => x.login }), p = { login: 'x' };
  require('vm').runInContext(src.slice(a, b) + ';this.U=useMark', X); for (const m of [{ t: 'pn', k: 'phone:fish' }, { t: 'pn', k: 'god' }, { t: 'pn', k: '' }, { t: 'pn' }, { t: '__proto__' }, { t: 'constructor' }, { t: '__t' }, { t: 'gang' }]) X.U(p, m);
  assert.deepStrictEqual(Object.keys(log[5]).sort(), ['__t', 'gang', 'w:phone:fish']); assert.strictEqual(({})[0], undefined); assert.strictEqual(p.lastDid, 'gang'); }
console.log('ok   systems in use:', U.SYS.length, 'systems, every phone app among them; judged after 7 days only');
