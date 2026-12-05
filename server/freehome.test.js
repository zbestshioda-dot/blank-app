// node server/freehome.test.js — free homes for everyone, one refund for those who paid
const assert = require('assert'), F = require('./freehome');
const T = (n, f) => { f(); console.log('ok  ', n); };
T('a paid big home gets its full price back once and keeps its floors', () => {
  const a = { money: 5, hown: { style: 2, tier: 2 }, hlv: 2, yz: [0, 2] };
  assert.equal(F.refund(a), 160000); assert.equal(a.money, 160005); assert.equal(a.hlv, 2); assert.deepEqual(a.yz, [0, 2]);
  assert.equal(F.refund(a), 0); assert.equal(a.money, 160005); assert.equal(F.sellBack(a), 0);
});
T('no home: nothing back, a free one is given', () => {
  const a = { money: 0, furniture: ['gfield', 'sofa'] }; assert.equal(F.refund(a), 0);
  assert.ok(F.give(a, 1)); assert.deepEqual(a.hown, { style: 1, tier: 0, lv: 1, paid: 0 }); assert.deepEqual(a.furniture, ['sofa']); assert.ok(!F.give(a, 0));
});
T('a home bought after (bigger tier) sells for 60% of what was paid', () => assert.equal(F.sellBack({ hown: { tier: 1, paid: 65000 } }), 39000));
