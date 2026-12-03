'use strict';
const assert = require('node:assert/strict');
const EG = require('./eggs');

const T = (name, fn) => { try { fn(); console.log('ok  ', name); } catch (e) { console.log('FAIL', name, '\n', e.message); process.exitCode = 1; } };

T('has 13 Easter eggs', () => {
  assert.equal(EG.TOTAL, 13);
});

T('secret phone numbers work and 990013 respects 03:00-04:00', () => {
  assert.ok(EG.checkPhone('990013', '123456', 14).hint);
  assert.equal(EG.checkPhone('990013', '123456', 3.5).id, 'phone_99');
  assert.equal(EG.checkPhone('000000', '123456', 12).id, 'phone_00');
  assert.equal(EG.checkPhone('111111', '123456', 12).id, 'phone_11');
  assert.equal(EG.checkPhone('555123', '555123', 12).id, 'phone_self');
  assert.equal(EG.checkPhone('999888', '555123', 12), null);
});

T('secret chat triggers match location, time, and birthday NPC', () => {
  assert.equal(EG.checkChat('สาย 99', { nearSquare: true, hour: 3.2 }).id, 'chat_99');
  assert.equal(EG.checkChat('สาย 99', { nearSquare: true, hour: 10 }), null);
  assert.equal(EG.checkChat('สาธุครับ', { inTemple: true, hour: 12 }).id, 'chat_sathu');
  assert.equal(EG.checkChat('ใครอยู่ตรงนั้น', { inToxic: true, hour: 21 }).id, 'chat_who');
  assert.equal(EG.checkChat('ใครอยู่ตรงนั้น', { inToxic: true, hour: 12 }), null);
  assert.equal(EG.checkChat('ใครอยู่ตรงนั้น', { inHaunt: true, hour: 12 }).id, 'chat_who');
  assert.equal(EG.checkChat('สุขสันต์วันเกิดนะ', { bdayNpc: 'ป้าสมใจ' }).id, 'chat_hbd');
});

T('trigger pays gems only once per account and interpolates vars', () => {
  const a = {};
  const r1 = EG.trigger(a, 'chat_who', { name: 'บอย' });
  assert.equal(r1.isNew, 1);
  assert.equal(r1.gems, 5);
  assert.equal(r1.got, 1);
  assert.ok(r1.text.includes('บอย'));
  assert.equal(EG.trigger(a, 'chat_who', { name: 'บอย' }), null);
  const r2 = EG.trigger(a, 'chat_who', { name: 'บอย' }, true);
  assert.equal(r2.isNew, 0);
  assert.equal(r2.gems, 0);
});
