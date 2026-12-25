'use strict';
// node server/misfun.test.js — mission mini-games, stars, tips, twists, the big co-op job
const assert = require('node:assert/strict');
const F = require('./misfun');
const T = (name, fn) => { try { fn(); console.log('ok  ', name); } catch (e) { console.log('FAIL', name, '\n', e.message); process.exitCode = 1; } };
T('each career gets its own kind of mini-game', () => {
  assert.equal(F.miniSpec('police').pub.g, 'mash'); assert.equal(F.miniSpec('mechanic').pub.g, 'tap');
  assert.equal(F.miniSpec('doctor').pub.g, 'pick'); assert.equal(F.miniSpec('teacher').pub.g, 'pick'); assert.equal(F.miniSpec('nope').pub.g, 'tap');
});
T('🐄 the farm: milk, eggs, food, a pig to wash', () => {
  const S = (icon, r) => F.miniSpec('rancher', Math.random, { icon }); assert.deepEqual(['🐄', '🥚', '🌾', '🥣', '🧼'].map(i => S(i).pub.g), ['milk', 'eggs', 'feed', 'feed', 'wipe']); assert.equal(S('🧼').pub.what, 'pig');
  assert.equal(F.miniScore(S('🐄'), { in: .5 }, 9000), .5); assert.equal(F.miniScore(S('🐄'), { in: 1 }, 1000), null); assert.equal(F.miniScore(S('🥚'), { hits: 7 }, 9000), .5); assert.equal(F.miniScore(S('🌾'), { hits: 14 }, 3000), null);
});
T('pick: right answers kept off the wire, graded on the server', () => {
  const s = F.miniSpec('doctor'); assert.equal(s.pub.rounds.length, 3); assert.ok(!('right' in s.pub));
  for (const r of s.pub.rounds) assert.equal(new Set(r.opts).size, 3);
  assert.equal(F.miniScore(s, { ans: s.right }, 3000), 1);
  assert.equal(F.miniScore(s, { ans: s.right.map(x => (x + 1) % 3) }, 3000), 0);
  assert.equal(F.miniScore(s, { ans: s.right }, 200), null);
});
T('math questions are right', () => { const s = F.miniSpec('merchant'); for (let i = 0; i < 3; i++) { const p = +s.pub.rounds[i].q.match(/ของ (\d+)/)[1]; assert.equal(+s.pub.rounds[i].opts[s.right[i]], 100 - p); } });
T('mash: capped by time, too early = null', () => {
  const s = F.miniSpec('police'); assert.equal(F.miniScore(s, { taps: 999 }, 1000), null);
  assert.equal(F.miniScore(s, { taps: 14 }, 5000), .5); assert.equal(F.miniScore(s, { taps: 28 }, 2400), 1); assert.equal(F.miniScore(s, { taps: 20 }, 2400), null); assert.equal(F.miniScore(s, { taps: 999 }, 5000), 1);
});
T('tap: hits / rounds', () => { const s = F.miniSpec('mechanic'); assert.equal(F.miniScore(s, { hits: 2 }, 3000), 2 / 3); assert.equal(F.miniScore(s, { hits: 9 }, 3000), 1); assert.equal(F.miniScore(s, { hits: 3 }, 500), null); });
T('stars', () => {
  assert.equal(F.stars({ frac: .3, acc: [1], wrong: 0 }), 3);
  assert.equal(F.stars({ frac: .6, acc: [1], wrong: 0 }), 2);
  assert.equal(F.stars({ frac: .9, acc: [.2], wrong: 1 }), 1);
  assert.equal(F.stars({ frac: .3, acc: [1], wrong: 0, pen: 1 }), 2);
  assert.equal(F.starWhy({ frac: .3, acc: [1] }), ''); assert.match(F.starWhy({ frac: .3, acc: [1], wrong: 1 }), /ตอบ/); assert.match(F.starWhy({ frac: .6, acc: [1] }), /เวลา/); assert.match(F.starWhy({ frac: .3, acc: [.4] }), /มินิเกม/); assert.match(F.starWhy({ frac: .3, acc: [1], pen: 1 }), /ไม่คาดคิด/);
});
T('a mini-game nobody saw never costs a star; one that was left does, and the card says so', () => {
  const m = { acc: [] }, unseen = {}, left = { mg: 1 };
  F.stood(m, unseen); assert.deepEqual(m.acc, []); assert.equal(F.stars({ frac: .3, acc: m.acc }), 3);
  F.stood(m, left); assert.deepEqual(m.acc, [.5]); assert.equal(F.stars({ frac: .3, acc: m.acc }), 2);
  assert.equal(F.starWhy({ frac: .3, acc: m.acc, skip: m.skip }), 'ข้ามมินิเกม');
  F.stood({ kind: 'icu' }, left);   // ICU cases keep no marks: nothing to break
});
T('tips grow with regulars', () => { assert.equal(F.tip(100, 1), 0); assert.equal(F.tip(100, 2), 8); assert.equal(F.tip(100, 3), 25); assert.equal(F.tip(100, 3, 50), 45); });
T('twists: one in six, all well formed', () => {
  assert.equal(F.twistRoll(() => .5), null); assert.ok(F.twistRoll(() => .1));
  for (const [id, icon, text, ch] of F.TWISTS) { assert.ok(id && icon && text); assert.ok(ch.length >= 2); }
});
T('big job: held at 90% with one helper, done with two; pay', () => {
  const bj = F.bjNew(0, () => 0); for (let i = 0; i < 200; i++) F.bjTap(bj, 'a', 'police');
  assert.equal(bj.prog, Math.floor(bj.max * .9)); assert.ok(!F.bjDone(bj));
  F.bjTap(bj, 'b', 'chef'); for (let i = 0; i < 20; i++) F.bjTap(bj, 'b', 'chef'); assert.ok(F.bjDone(bj));
  assert.equal(F.bjPay(3, 2), 0); assert.ok(F.bjPay(50, 2) > 250); assert.equal(F.bjPay(1e4, 6), Math.round(900 * 1.4));
});
