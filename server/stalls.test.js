'use strict';
const assert = require('assert'), S = require('./stalls');
const st = { l: 'secret_login', id: 41, name: 'มะลิ', sign: 'ผลไม้สด', x: 5, y: 6, items: [{ id: 1, item: 'mango', qty: 60, price: 30 }] }, all = new Map([[st.l, st]]);
const p = S.pub(st, { g: 'f' }); assert(!/secret/.test(JSON.stringify(p))); assert.deepStrictEqual([p.l, p.theme, p.f.g, p.items.length], ['41', 'classic', 'f', 1]);
assert.strictEqual(S.find(all, '41'), st); assert.strictEqual(S.find(all, 41), st); assert.strictEqual(S.find(all, 'Secret_Login'), st); assert.strictEqual(S.find(all, 'x'), undefined); assert.strictEqual(S.find(all), undefined);
const ok = m => !!S.pick(st, 'me', { id: 1, qty: 1, ...m });
assert(ok({})); assert(ok({ qty: 50, price: 30, item: 'mango' }));
for (const m of [{ qty: 0 }, { qty: 51 }, { qty: 1.5 }, { qty: '2' }, { id: 2 }, { price: 29 }, { item: 'rice' }]) assert(!ok(m), JSON.stringify(m));
assert(!S.pick(st, st.l, { id: 1, qty: 1 })); assert(!S.pick(undefined, 'me', { id: 1, qty: 1 }));   // not from yourself, not from a stall that is gone
assert.strictEqual(S.net(100), 97); assert.strictEqual(S.net(1), 0); assert.strictEqual(S.THEMES.length, 4);
console.log('ok   player stalls: what others see, finding one, the check before a sale');
