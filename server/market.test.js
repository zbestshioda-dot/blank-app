'use strict';
const assert = require('assert'), M = require('./market');
const me = { name: 'me', login: 'secret-me', listings: [{ item: 'rice', qty: 9, price: 1 }] };
const a = { name: 'a', login: 'secret-a', phone: '111', listings: [{ item: 'rice', qty: 3, price: 20 }, { item: 'egg', qty: 1, price: 5 }] };
const b = { name: 'b', login: 'secret-b', listings: [{ item: 'rice', qty: 2, price: 10 }, { item: 'rice', qty: 0, price: 2 }] }, c = { name: 'c' };
const L = M.offers([me, a, b, c], me, 'rice');
assert.deepStrictEqual(L.map(([l, o]) => [o.name, l.price, l.qty]), [['b', 10, 2], ['a', 20, 3]]);          // cheapest first, never your own, nothing empty
const k = M.book(L, o => ({ g: 'm' }));
assert.deepStrictEqual(k, { n: 5, b: [{ p: 10, q: 2, n: 'b', f: { g: 'm' } }, { p: 20, q: 3, n: 'a', f: { g: 'm' } }] });
assert(!/secret|111/.test(JSON.stringify(k)));                                                                // no login, no phone number
assert.strictEqual(M.book(L, () => 0, 3).n, 3); assert.strictEqual(M.book(L, () => 0, 50, 1).b.length, 1);
assert.deepStrictEqual([1, 2, 3, 5].map(n => M.total(k.b, n)), [10, 20, 40, 80]);
assert.strictEqual(M.net(100), 92); assert.strictEqual(M.net(1), 0); assert.strictEqual(M.FEE, require('./bids').FEE);
console.log('ok   market offers, price list, fee');
