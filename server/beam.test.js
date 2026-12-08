// node server/beam.test.js — Beam Checkout rules (no network)
const assert = require('assert');
const B = require('./beam');
const o = { ref: '123456789012345', thb: 29 };
const ok = (st, why) => (r => { assert.strictEqual(r.st, st, why + ' → ' + JSON.stringify(r)); })(B.judge(o, why === 1 ? {} : why));
assert.strictEqual(B.amt(29), 2900);
assert.strictEqual(B.amt(19.5), 1950);
const lb = B.linkBody(o.ref, 29, 'x', 'https://a/?paid=1', 0);
assert.strictEqual(lb.order.netAmount, 2900); assert.strictEqual(lb.order.referenceId, o.ref); assert.strictEqual(lb.order.currency, 'THB');
assert.strictEqual(B.judge(o, { status: 'PAID', order: { referenceId: o.ref, netAmount: 2900, currency: 'THB' } }).st, 'paid');
assert.strictEqual(B.judge(o, { status: 'PAID', order: { referenceId: o.ref, netAmount: 2899, currency: 'THB' } }).st, 'bad');   // short
assert.strictEqual(B.judge(o, { status: 'PAID', order: { referenceId: '999', netAmount: 2900 } }).st, 'bad');                     // other order
assert.strictEqual(B.judge(o, { status: 'PAID', order: { referenceId: o.ref, netAmount: 2900, currency: 'USD' } }).st, 'bad');
assert.strictEqual(B.judge(o, { status: 'ACTIVE' }).st, 'open');
assert.strictEqual(B.judge(o, {}).st, 'open');
assert.strictEqual(B.judge(o, { status: 'EXPIRED' }).st, 'dead');
assert.strictEqual(B.judge(o, { status: 'REFUNDED' }).st, 'bad');
assert.strictEqual(B.hookRef({ order: { referenceId: o.ref } }), o.ref);
assert.strictEqual(B.hookRef({ referenceId: o.ref }), o.ref);
assert.strictEqual(B.hookRef({ x: 1 }), '');
assert.strictEqual(B.hookRef(null), '');
console.log('beam ok');
