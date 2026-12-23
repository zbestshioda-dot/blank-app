'use strict';
// 📰 node server/paper.test.js: the town paper: what is kept, which story leads, who is in the picture, no login leaves the server
const assert = require('assert'), fs = require('fs'), P = require('./paper');
const logs = { '2026-12-19': ['old'], '2026-12-22': ['🏢 A ย้ายเข้าคอนโด', '💍 B กับ C แต่งงานกันแล้ว'] }, who = { '2026-12-19': { old: ['x'] } }, T = '2026-12-23';
P.add(logs, who, '2026-12-22', '🏮 D ได้ไข่สัตว์เลี้ยงจากตลาดนัดกลางคืน', { by: ['d1'] }); who['2026-12-22']['💍 B กับ C แต่งงานกันแล้ว'] = ['b1', 'c1'];
P.add(logs, who, T, '🤝 today'); assert(!logs['2026-12-19'] && !who['2026-12-19'], 'older than three days goes'); assert.deepStrictEqual(logs[T], ['🤝 today']);
const seen = l => l === 'gone' ? null : { n: 'N' + l.length, g: 'f' }, V = (x = {}) => P.view({ logs, who, ads: [], today: T, rich: [], bday: [], seen, ...x });
let v = V(); assert.strictEqual(v.items[v.top], '💍 B กับ C แต่งงานกันแล้ว', 'a wedding leads, not the newest line'); assert.strictEqual(v.who.length, 2); assert.strictEqual(v.items.length, 3); assert.strictEqual(v.y, '2026-12-22');
for (let i = 0; i < 20; i++) P.add(logs, who, '2026-12-22', `🏢 ${i} ย้ายเข้าคอนโด`); v = V(); assert.strictEqual(v.items.length, P.SHOW); assert.strictEqual(v.items[v.top], '💍 B กับ C แต่งงานกันแล้ว', 'a busy evening does not push it out');
for (let i = 0; i < 60; i++) P.add(logs, who, T, 'x' + i); assert.strictEqual(logs[T].length, P.MAX);
assert.strictEqual(P.lead([]), -1); assert.strictEqual(P.lead(['🤝 เป้าหมายเมือง "a" ไปได้ 1/2 ไม่ทันครบ', '🪑 ม้านั่ง']), 1, 'a missed goal does not lead'); assert.strictEqual(P.lead(['🤝 ก ครบ 5', '🤝 ข ครบ 6']), 1, 'the newest of two');
v = P.view({ logs: {}, who: {}, ads: [{ id: 1, by: 'E', text: 'hi', gold: true, t: 5, l: 'secret1' }, { id: 2, by: 'F', text: 'old one', t: 6 }], today: T, rich: [['G', 9, 'secret2'], ['H', 5]], bday: ['ป้า'], seen });
assert.strictEqual(v.top, -1); assert(!/secret/.test(JSON.stringify(v)), 'logins stay here'); assert.strictEqual(v.ads[0].gold, 1); assert(v.ads[0].ch && !v.ads[1].ch && v.rich[0][2] && !v.rich[1][2]);
assert.deepStrictEqual(P.view({ logs: { '2026-12-22': ['🚌 x'] }, who: { '2026-12-22': { '🚌 x': ['gone'] } }, ads: [], today: T, rich: [], bday: [], seen }).who, [], 'a person who left is not in the picture');
// every kind of news the server writes has its place on the front page and its own picture (public/paper.js)
const kinds = [...fs.readFileSync(require.resolve('./index.js'), 'utf8').matchAll(/paperAdd\(`(\S+)/g)].map(m => m[1]).concat('🗺️', '🌅'), client = fs.readFileSync(__dirname + '/../public/paper.js', 'utf8');
for (const k of new Set(kinds)) { assert(P.lead([k]) === 0, k); assert(client.includes(`'${k}'`), `${k}: no picture for this news in public/paper.js`); }
console.log('ok   town paper:', new Set(kinds).size, 'kinds of news');
