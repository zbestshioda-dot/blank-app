'use strict';
// node server/auth.test.js — PIN hashing (scrypt + old sha256 kinds) and the growing lock-out
const assert = require('node:assert/strict');
const A = require('./auth');
const T = async (name, fn) => { try { await fn(); console.log('ok  ', name); } catch (e) { console.log('FAIL', name, '\n', e.message); process.exitCode = 1; } };

(async () => {
  await T('new hash: scrypt, right PIN ok, wrong PIN no', async () => {
    const a = { salt: 'abc123' }; a.hash = await A.hashPin('1234', a.salt);
    assert.ok(a.hash.startsWith('s$')); assert.equal(a.hash, A.hashPinSync('1234', a.salt));
    assert.equal(await A.checkPin('1234', a), true); assert.equal(await A.checkPin('1235', a), false);
    assert.equal(A.needsUpgrade(a.hash), false);
  });
  await T('old sha256 hash still logs in, and is marked for upgrade', async () => {
    const a = { salt: 'ff00', hash: A.sha('4321', 'ff00') };
    assert.ok(A.isOld(a.hash)); assert.equal(await A.checkPin('4321', a), true); assert.equal(await A.checkPin('0000', a), false);
    assert.equal(A.needsUpgrade(a.hash), true);
  });
  await T('boot upgrade: wrapped old hash checks the same PIN', async () => {
    const a = { salt: 'ff00', hash: A.sha('4321', 'ff00') }; a.hash = await A.wrapOld(a.hash, a.salt);
    assert.ok(a.hash.startsWith('w$')); assert.equal(A.isOld(a.hash), false);
    assert.equal(await A.checkPin('4321', a), true); assert.equal(await A.checkPin('4322', a), false);
    assert.equal(A.needsUpgrade(a.hash), true);
  });
  await T('junk / missing hash never matches', async () => {
    assert.equal(await A.checkPin('1234', { salt: 'x', hash: '' }), false);
    assert.equal(await A.checkPin('1234', { salt: 'x' }), false);
  });
  await T('lock: 3 free tries, then 1, 2, 4 min ... capped at 24 h', () => {
    assert.deepEqual([1, 2, 3, 4, 5, 6].map(A.lockMs), [0, 0, 0, 60000, 120000, 240000]);
    assert.equal(A.lockMs(40), 24 * 3600000);
    let L = null; for (let i = 0; i < 3; i++) L = A.addFail(L, 1000);
    assert.equal(A.lockLeft(L, 1000), 0);
    L = A.addFail(L, 1000); assert.equal(A.lockLeft(L, 1000), 60000); assert.equal(A.lockLeft(L, 61000), 0);
  });
  await T('lock: guessing every 4-digit PIN takes years', () => {
    let t = 0, L = null, tries = 0;
    while (t < 365 * 86400000) { t = Math.max(t, L?.until || 0); L = A.addFail(L, t); tries++; }
    assert.ok(tries < 400, `${tries} tries in a year`);
  });
  await T('wait text', () => {
    assert.equal(A.waitText(60000), '1 นาที'); assert.equal(A.waitText(3 * 3600000), '3 ชั่วโมง');
  });
})();
