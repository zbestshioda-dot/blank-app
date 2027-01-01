// node server/buffs.test.js — food buffs from the chef's dishes
const assert = require('assert'), B = require('./buffs');
const T = (n, f) => { f(); console.log('ok  ', n); };
T('eating gives the buffs for 20 min', () => {
  const a = {}; assert.deepEqual(B.eat(a, 'tomyum', 0), ['warm', 'heal']); assert.ok(B.blocks(a, 'cold', 1000)); assert.ok(!B.blocks(a, 'poison', 1000));
  assert.ok(!B.blocks(a, 'cold', B.DUR + 1)); assert.deepEqual(B.eat(a, 'kaprao', 0), []);
});
T('regen, speed, spend, expiry', () => {
  const a = { health: 50, energy: 10, awake: 100 }; B.eat(a, 'steak', 0); B.eat(a, 'grilled_fish', 0);
  B.tick(a, 60, 1000, 100); assert.equal(Math.round(a.health), 52); assert.equal(a.awake, 40);
  assert.equal(B.speed(a, 1000), 1.2); assert.equal(B.spend(a, 1000), .7);
  assert.ok(B.tick(a, 1, B.DUR + 1, 100)); assert.equal(a.bf, undefined); assert.equal(B.speed(a, B.DUR + 2), 1);
});
T('every dish is a real chef recipe , comes out of a pickling jar or off the drying rack', () => { const D = require('./data'); for (const id in B.FOOD) assert.ok(D.RECIPES.some(r => r.id === id) || /^(dong|dk)_|^dryfish$/.test(id) && D.ITEMS[id]?.eat, id); });
{ const B = require('./buffs'), assert = require('assert'), a = { health: 100, energy: 100 }, t = 1e6;
  assert.strictEqual(B.gang(a, 'sit', t), 'gEco'); assert.strictEqual(B.spend(a, t + 1), .9); assert.strictEqual(B.gang(a, 'plan', t), null);
  B.gang(a, 'drink', t); B.gang(a, 'game', t); assert.strictEqual(B.pay(a, t + 1), .05); assert.strictEqual(B.xp(a, t + 1), 1.1);
  assert.strictEqual(B.xp(a, t + B.GDUR + 1), 1); a.bf.heal = t + 9e9; B.tick(a, 60, t + 1, 130, 120); assert.ok(a.health > 100 && a.health <= 120);
  console.log('ok   gang HQ buffs'); }
