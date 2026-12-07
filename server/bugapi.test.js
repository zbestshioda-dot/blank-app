'use strict';
const test = require('node:test'), assert = require('assert'), B = require('./bugapi');
const TOK = 'x'.repeat(24), req = h => ({ headers: { authorization: h } });
test('token', () => {
  assert.ok(B.authed(req('Bearer ' + TOK), TOK));
  assert.ok(!B.authed(req('Bearer nope'), TOK));
  assert.ok(!B.authed(req(''), ''));
  assert.ok(!B.authed(req('Bearer short'), 'short'));   // too short = API off
});
test('open list hides done, player reports and image data', () => {
  const l = B.open([{ t: 1, text: 'a', img: 'data:..' }, { t: 2, text: 'b', done: 1 }, { t: 3, text: 'c', rep: 'x' }]);
  assert.deepStrictEqual(l, [{ t: 1, text: 'a', img: 1 }]);
});
test('find by time + login', () => {
  const bugs = [{ t: 5, login: 'a' }, { t: 5, login: 'b' }];
  assert.strictEqual(B.find(bugs, '5', 'b'), bugs[1]);
  assert.strictEqual(B.find(bugs, 5, 'c'), undefined);
});
test('gear view: only gear, upgrades, gear listings, last 80 money lines', () => {
  const v = B.gearView({ inv: { gr_doctor_2: 1, rice: 9 }, gup: [{ t: 'doctor', to: 9 }], listings: [{ item: 'gr_doctor_8' }, { item: 'rice' }], ledger: Array.from({ length: 90 }, (_, i) => [i]) });
  assert.deepStrictEqual(v.gear, { gr_doctor_2: 1 }); assert.strictEqual(v.gup.length, 1); assert.deepStrictEqual(v.listings, [{ item: 'gr_doctor_8' }]);
  assert.strictEqual(v.ledger.length, 80); assert.deepStrictEqual(v.ledger[0], [10]);
});
