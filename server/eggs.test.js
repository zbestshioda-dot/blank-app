'use strict';
const assert = require('node:assert/strict');
const EG = require('./eggs');

const T = (name, fn) => { try { fn(); console.log('ok  ', name); } catch (e) { console.log('FAIL', name, '\n', e.message); process.exitCode = 1; } };

T('has 18 Easter eggs and 5 hood clues', () => {
  assert.equal(EG.TOTAL, 18);
  assert.equal(EG.HOOD_LINES.length, 5);
});

T('secret phone numbers work including 666666 and 990013 window', () => {
  assert.ok(EG.checkPhone('990013', '123456', 14).hint);
  assert.equal(EG.checkPhone('990013', '123456', 3.5).id, 'phone_99');
  assert.equal(EG.checkPhone('000000', '123456', 12).id, 'phone_00');
  assert.equal(EG.checkPhone('111111', '123456', 12).id, 'phone_11');
  assert.equal(EG.checkPhone('666666', '123456', 12).id, 'phone_666');
  assert.equal(EG.checkPhone('555123', '555123', 12).id, 'phone_self');
  assert.equal(EG.checkPhone('999888', '555123', 12), null);
});

T('secret chat triggers match location, weather, time, and birthday NPC', () => {
  assert.equal(EG.checkChat('เปิดประตู', { nearFountain: true, hour: 3.5 }).id, 'ritual_3');
  assert.equal(EG.checkChat('เปิดประตู', { nearFountain: true, hour: 12 }), null);
  assert.equal(EG.checkChat('ใครกันแน่', { inTemple: true, rain: true, hour: 22 }).id, 'hood_5');
  assert.equal(EG.checkChat('ใครกันแน่', { inTemple: true, rain: false, hour: 22 }), null);
  assert.equal(EG.checkChat('สาย 99', { nearSquare: true, hour: 3.2 }).id, 'chat_99');
  assert.equal(EG.checkChat('สาธุครับ', { inTemple: true, hour: 12 }).id, 'chat_sathu');
  assert.equal(EG.checkChat('ใครอยู่ตรงนั้น', { inToxic: true, hour: 21 }).id, 'chat_who');
  assert.equal(EG.checkChat('สุขสันต์วันเกิดนะ', { bdayNpc: 'ป้าสมใจ' }).id, 'chat_hbd');
});

T('admin hotline: 1st finder 50 gems, each next one less, once each', () => {
  const counts = {}, g = () => EG.trigger({}, 'phone_11', {}, false, counts).gems;
  assert.equal(g(), 50); assert.equal(g(), 49); assert.equal(g(), 48);
  counts.phone_11b = 200; assert.equal(g(), 1);
  const a = {}; EG.trigger(a, 'phone_11', {}, false, counts); assert.equal(EG.trigger(a, 'phone_11', {}, false, counts), null);
});

T('trigger pays gems only once and increments global rank counter', () => {
  const counts = {};
  const a = {}, b = {};
  const r1 = EG.trigger(a, 'phone_666', { name: 'บอย', job: 'ตำรวจ', money: '500 LC' }, false, counts);
  assert.equal(r1.isNew, 1);
  assert.equal(r1.rank, 1);
  assert.equal(r1.scary, 1);
  assert.ok(r1.text.includes('บอย') && r1.text.includes('500 LC'));
  const r2 = EG.trigger(b, 'phone_666', { name: 'เอ', job: 'หมอ', money: '100 LC' }, false, counts);
  assert.equal(r2.rank, 2);
  assert.equal(EG.trigger(a, 'phone_666', {}, false, counts), null);
});
