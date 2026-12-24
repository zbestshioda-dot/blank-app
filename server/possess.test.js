'use strict';
// 👻 node server/possess.test.js
const assert = require('assert'), P = require('./possess'), st = P.make(), book = [], adm = o => !!o.adm;
const a = { login: 'boss', name: 'Boss', adm: 1 }, o = { login: 'joe', name: 'Joe', ws: 1, id: 7, x: 1, y: 2, money: 50.4, phone: '0999', pinHash: 'SECRET', gmail: 'x@y', mail: ['LETTER'], contacts: [1], inv: { rice: 2 }, ledger: [[1, 5, 'ขาย', 50]] };
assert(P.mayWatch(a, o, adm) && !P.mayWatch(a, a, adm) && !P.mayWatch(a, { login: 'b', adm: 1 }, adm) && !P.mayWatch(a, { login: 'g', guest: 1 }, adm) && !P.mayWatch(a, undefined, adm));
P.note(st, 'joe', 'fish', 'ตกปลา', 1); assert(!st.acts.size, 'nobody watches: nothing is noted');
P.start(st, 'boss', 'Boss', o, book, 1000); assert(P.watched(st, 'joe') && book.length === 1);
P.note(st, 'joe', 'act', 'ขาย', 2000); P.note(st, 'joe', 'act', 'ขาย', 3000); P.note(st, 'joe', 'chat', 'แชท', 3100); P.note(st, 'joe', 'call_msg', 'โทร', 3100); P.note(st, 'joe', 'odd', 'odd', 3200);
assert.deepStrictEqual(st.acts.get('joe'), [[3000, 'ขาย', 2]], 'counted; talk is never noted, nor a name nobody gave');
const X = { career: () => 'เชฟ', lv: () => 3, gear: () => [], quests: () => [], home: () => ({}) };
for (const tab of P.TABS) { const s = JSON.stringify(P.view(st, 'boss', o, tab, 4000, X)); for (const bad of ['0999', 'SECRET', 'x@y', 'LETTER', 'contacts']) assert(!s.includes(bad), tab + ' shows ' + bad); }
const before = JSON.stringify(o); P.view(st, 'boss', o, 'act', 4000, X); assert.strictEqual(JSON.stringify(o), before, 'looking changes nothing on the player');
const p2 = { ...o, login: 'ann', name: 'Ann' }; P.start(st, 'boss', 'Boss', p2, book, 61000); assert.strictEqual(book[0][3], 60); assert(!P.watched(st, 'joe') && !st.acts.has('joe'));
P.stop(st, 'boss', book, 62000); assert(!st.by.size && !st.acts.size && book[1][3] === 1);
for (let i = 0; i < 400; i++) P.start(st, 'boss', 'Boss', o, book, i); assert.strictEqual(book.length, P.BOOK);
console.log('ok possess');
