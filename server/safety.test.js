'use strict';
// node server/safety.test.js — rude-word mask, block list, reports + auto-mute (no server needed)
const assert = require('node:assert/strict');
const S = require('./safety');
const T = (name, fn) => { try { fn(); console.log('ok  ', name); } catch (e) { console.log('FAIL', name, '\n', e.message); process.exitCode = 1; } };
const P = login => ({ login, name: login.toUpperCase() });

T('mask: rude words become stars, same length', () => {
  assert.equal(S.mask('ไอ้ควย สวัสดี'), 'ไอ้*** สวัสดี');
  assert.equal(S.mask('ไอ้เหี้ย'), 'ไอ้*****');
  assert.equal(S.mask('fuck you'), '**** you');
  assert.equal(S.mask('FUCKKK'), '******');
  assert.equal(S.mask('อีหี'), 'อี**');
});
T('mask: ordinary words that contain them stay', () => {
  for (const w of ['หีบสมบัติ', 'เหี้ยมโหด', 'ขายควาย', 'ร้านสัตว์เลี้ยง', 'ใบไม้เหี่ยว', 'ผู้หญิง', 'shiitake']) assert.equal(S.mask(w), w, w);
});
T('block: toggles on and off, by login (a rename does not escape it)', () => {
  const a = P('a'), o = P('Bob');
  assert.equal(S.toggleBlock(a, o), true); assert.equal(S.blocks(a, o), true);
  o.name = 'NEWNAME'; assert.equal(S.blocks(a, o), true);
  assert.equal(S.toggleBlock(a, o), false); assert.equal(S.blocks(a, o), false);
});
T('block: admins are never blocked; the list keeps the newest 100', () => {
  const a = P('a'), adm = P('adm'); S.toggleBlock(a, adm);
  assert.equal(S.blocks(a, adm, x => x.login === 'adm'), false);
  for (let i = 0; i < 120; i++) S.toggleBlock(a, P('p' + i));
  assert.equal(a.blk.length, S.BLOCK_MAX); assert.equal(a.blk[a.blk.length - 1].l, 'p119');
});
T('report: one per reporter per hour; 3 different reporters = muted 30 min', () => {
  const o = P('troll'), t = 1e12;
  assert.deepEqual(S.report(o, P('r1'), t), { ok: true, muted: false });
  assert.deepEqual(S.report(o, P('r1'), t + 1000), { ok: false, dup: true });
  assert.equal(S.report(o, P('r2'), t + 2000).muted, false);
  assert.equal(S.report(o, P('r3'), t + 3000).muted, true);
  assert.equal(S.muteLeft(o, t + 3000), 30);
  assert.equal(S.muteLeft(o, t + 3000 + S.MUTE_MS), 0);
});
T('report: old reports (over an hour) do not count; admins are never muted', () => {
  const o = P('x'), t = 1e12;
  S.report(o, P('r1'), t); S.report(o, P('r2'), t);
  assert.equal(S.report(o, P('r3'), t + 3600e3 + 1).muted, false);
  const adm = P('adm'); S.report(adm, P('r1'), t, true); S.report(adm, P('r2'), t, true);
  assert.equal(S.report(adm, P('r3'), t, true).muted, false);
});
T('mayor helper: over 5 kicks/mutes in an hour trips, old ones drop off', () => {
  const log = [], t = 1e12;
  for (let i = 0; i < S.MAYOR_MOD_MAX; i++) assert.equal(S.modSpam(log, t + i), false);
  assert.equal(S.modSpam(log, t + 10), true);
  const l2 = [t, t + 1, t + 2, t + 3, t + 4]; assert.equal(S.modSpam(l2, t + 3600e3 + 5), false); assert.equal(l2.length, 1);
});
T('mods: toggle by login, case-insensitive; mute capped; staff cannot be targeted', () => {
  const mods = [];
  assert.equal(S.toggleMod(mods, 'Helper'), true); assert.equal(S.isMod(P('HELPER'), mods), true);
  assert.equal(S.isMod(P('x'), mods), false); assert.equal(S.isMod(null, mods), false);
  assert.equal(S.toggleMod(mods, 'helper'), false); assert.equal(mods.length, 0);
  const x = P('troll'), t = 1e12;
  assert.equal(S.modMute(x, t, 30), 30); assert.equal(S.muteLeft(x, t), 30);
  assert.equal(S.modMute(x, t, 99999), S.MOD_MUTE_MAX);
  assert.equal(S.modMute(x, t, 0), 0); assert.equal(S.muteLeft(x, t), 0);
  const me = P('me'), staff = o => o.login === 'adm';
  assert.equal(S.modTarget(x, me, staff), ''); assert.ok(S.modTarget(me, me, staff));
  assert.ok(S.modTarget(P('adm'), me, staff)); assert.ok(S.modTarget(null, me, staff));
});
T('badName: rude words hidden by spaces/dots/digits are refused; normal names pass', () => {
  for (const n of ['ควย', 'ค.ว.ย', 'ค ว ย', 'ไอ้เหี้ย', 'f u c k', 'Fuck123', 's.h.i.t', 'อีดอก']) assert.ok(S.badName(n), n);
  for (const n of ['หีบสมบัติ', 'เหี้ยมโหด', 'ขายควาย', 'มะลิ', 'Shiitake', 'สัตว์เลี้ยง', 'Bob 99']) assert.ok(!S.badName(n), n);
});
{ const S = require('./safety'); const assert = require('assert');
  for (const w of ['หรรมใหญ่', 'หำใหญ่', 'ห.ร.ร.ม', 'ไอ้สัด', 'เย้ด', 'อีดอกทอง', 'ร่านมาก', 'dick99', 'p u s s y']) assert(S.badName(w), w);
  for (const w of ['สัดส่วน', 'กระดอง', 'อิหร่าน', 'ออร่านีออน', 'เฮี้ยน', 'เฮี้ยบ', 'ส่วนสัด', 'คุณจิ๋ม', 'Somporn', 'หนอนร่าน', 'สหัมบดี']) assert(!S.badName(w), w);
  console.log('ok   sound-alike rude names refused, normal words kept'); }
