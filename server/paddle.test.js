// node server/paddle.test.js — Paddle rules (no network)
const assert = require('assert');
const P = require('./paddle');
const o = { ref: '123456789012345', thb: 29 };
const T = (status, ref, g, c = 'THB') => ({ status, currency_code: c, custom_data: { ref }, details: { totals: { grand_total: String(g) } } });
assert.strictEqual(P.amt(29), 2900);
const b = P.txnBody(o.ref, 29, 'x', 'https://a/pay?ref=1');
assert.strictEqual(b.items[0].price.unit_price.amount, '2900'); assert.strictEqual(b.custom_data.ref, o.ref); assert.strictEqual(b.currency_code, 'THB');
assert.strictEqual(P.judge(o, T('completed', o.ref, 2900)).st, 'paid');
assert.strictEqual(P.judge(o, T('paid', o.ref, 3103)).st, 'paid');        // + tax
assert.strictEqual(P.judge(o, T('completed', o.ref, 2899)).st, 'bad');    // short (discount)
assert.strictEqual(P.judge(o, T('completed', '999', 2900)).st, 'bad');    // other order
assert.strictEqual(P.judge(o, T('completed', o.ref, 2900, 'USD')).st, 'bad');
assert.strictEqual(P.judge(o, T('ready', o.ref, 2900)).st, 'open');
assert.strictEqual(P.judge(o, {}).st, 'open');
assert.strictEqual(P.judge(o, { status: 'canceled' }).st, 'dead');
assert.strictEqual(P.hookRef({ data: { custom_data: { ref: o.ref } } }), o.ref);
assert.strictEqual(P.hookRef({ x: 1 }), '');
assert.strictEqual(P.hookRef(null), '');
assert.ok(P.payPage().includes('paddle.js'));
console.log('paddle ok');
