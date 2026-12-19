// node server/undertaker.test.js — undertaker cemetery rules
const A = require('assert'), U = require('./undertaker');
A.ok(U.isSpiritHour(18) && U.isSpiritHour(23) && U.isSpiritHour(4) && !U.isSpiritHour(5) && !U.isSpiritHour(12), 'spirit hour 18–05');
for (let i = 0; i < 100; i++) {
  const d = U.makeDay(1); A.ok(d.ch.length >= 3 && d.ch.length <= 4, '3–4 chores');
  A.strictEqual(new Set(d.ch.map(c => c.x + ',' + c.y)).size, d.ch.length, 'chores on different spots');
  const n0 = U.makeNight(1, 0), n9 = U.makeNight(1, 100, U.LAMP_EXTRA);
  A.ok(n9.f.length > n0.f.length, 'more forage with peace + lamp');
  A.ok(n0.s.length >= 2 && n0.s.length <= 3, '2–3 spirits');
  const all = [...n9.f, ...n9.s].map(q => Math.floor(q.x) + ',' + Math.floor(q.y)); A.strictEqual(new Set(all).size, all.length, 'night spots distinct');
}
A.ok(U.rareChance(100) > U.rareChance(0), 'peace raises rare spirits');
let st0 = 0, st9 = 0; for (let i = 0; i < 4000; i++) { if (U.rollForage(0) === 'n_moonstone') st0++; if (U.rollForage(100) === 'n_moonstone') st9++; }
A.ok(st9 > st0 * 2, 'peace raises rare forage');
const u = U.fresh(); U.dayDecay(u, 'a'); A.strictEqual(u.peace, 30); U.dayDecay(u, 'b'); A.strictEqual(u.peace, 18, 'daily decay');
U.addPeace(u, 500); A.strictEqual(u.peace, 100); U.addPeace(u, -500); A.strictEqual(u.peace, 0, 'peace 0–100');
A.ok(U.released(.85) && !U.released(.5) && !U.released(1), 'gold zone');
const a = U.reward(3, 0, false), b = U.reward(3, 0, true); A.strictEqual(b.money, Math.round(a.money * 1.5), 'monk co-op ×1.5');
A.ok(U.reward(3, 1, false).money === a.money * 2, 'rare spirit ×2');
A.ok(U.canCraft({ n_jasmine: 2, n_firefly: 1 }, 'c_saisin') && !U.canCraft({ n_jasmine: 1, n_firefly: 1 }, 'c_saisin') && !U.canCraft({}, 'x'));
A.ok(U.REQUESTS.every(q => q.ask && q.bye && (q.k === 'bring' ? q.item : q.st && q.say)), 'requests complete');
console.log('undertaker ok');
