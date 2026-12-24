'use strict';
const assert = require('assert'), { hold, rosterHold, onHead } = require('./hold');
const ITEMS = { box: { name: 'กล่อง' }, hoe: { name: 'จอบ', hold: 1 } };
const a = { inv: { box: 1, hoe: 1 } };
assert.ok(hold(a, { item: 'box' }, ITEMS)); assert.deepStrictEqual(rosterHold(a), { hd: 'box', hh: 0 });
assert.ok(hold(a, { item: 'box', head: 1 }, ITEMS)); assert.deepStrictEqual(rosterHold(a), { hd: 'box', hh: 1 });
assert.ok(hold(a, { item: 'hoe', head: 1 }, ITEMS)); assert.deepStrictEqual(rosterHold(a), { hd: 'hoe', hh: 0 });   // tools in the hand only
assert.ok(!hold(a, { item: 'gold' }, ITEMS)); assert.strictEqual(a.held, 'hoe');   // not owned: nothing changes
assert.ok(hold(a, { item: '' }, ITEMS)); assert.deepStrictEqual(rosterHold(a), { hd: '', hh: 0 });
a.held = 'box'; a.heldH = true; a.inv.box = 0; assert.deepStrictEqual(rosterHold(a), { hd: '', hh: 0 });   // used up: hands empty
a.inv.box = 1; assert.ok(onHead(a)); a.heldH = false; assert.ok(!onHead(a));   // 🙌 on the head = hands busy
console.log('ok   hold: hand / head, tools hand only, used-up item drops');
{ const I = { sd_carrot: {}, sd_durian: {} }, b = { inv: {} }; assert.ok(hold(b, { item: 'sd_carrot' }, I)); assert.strictEqual(rosterHold(b).hd, 'sd_carrot'); assert.ok(!hold(b, { item: 'sd_durian' }, I)); b.fseed = { carrot: 0 }; assert.strictEqual(rosterHold(b).hd, '', 'the last free seed is sown'); }
