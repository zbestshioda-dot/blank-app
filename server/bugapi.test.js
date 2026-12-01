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
