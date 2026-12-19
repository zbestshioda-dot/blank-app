// node server/templeboy.test.js — temple boy rules
const A = require('assert'), T = require('./templeboy');
A.strictEqual(T.pintoCap(1), 4); A.strictEqual(T.pintoCap(2), 4); A.strictEqual(T.pintoCap(3), 10);
const s = T.fresh(); for (let i = 0; i < 4; i++) A.ok(T.pintoAdd(s, 1, 'khaotom')); A.ok(!T.pintoAdd(s, 1, 'khaotom'), 'pinto full at 4'); A.ok(T.pintoAdd(s, 3, 'x'), 'Lv.3: 10');
T.newDay(s, 'd1'); A.ok(!T.canMeal(s, 11), 'meal after 11:30 only'); A.ok(T.canMeal(s, 12)); s.meals = 2; A.ok(!T.canMeal(s, 13), '2 a day'); T.newDay(s, 'd2'); A.ok(T.canMeal(s, 13), 'resets daily');
A.ok(T.isAlmsHour(5) && T.isAlmsHour(9.9) && !T.isAlmsHour(10) && !T.isAlmsHour(4));
for (let i = 0; i < 50; i++) { const c = T.makeChores(1); A.ok(c.ch.length >= 3 && c.ch.length <= 4); A.ok(new Set(c.ch.map(q => q.k)).size === 3, 'one of each chore'); }
const p = T.fresh(); A.strictEqual(T.feed(p, 'dang', 'stone', 0).err, 'food'); let r;
for (let t = 0, i = 0; i < 7; i++, t += 30e3) r = T.feed(p, 'dang', 'tb_rice', t);
A.ok(r.aff === 100 && r.ready, 'adopt at 100'); A.strictEqual(T.feed(p, 'dang', 'tb_rice', 1).err, 'cd', 'cooldown');
A.ok(T.kutiDue(5) && !T.kutiDue(4)); A.strictEqual(T.xpMul({ kuti: 1 }, 'monk'), 1.2); A.strictEqual(T.xpMul({ kuti: 1 }, 'chef'), 1); A.strictEqual(T.xpMul({}, 'monk'), 1);
A.strictEqual(T.hungerMul({ kuti: 1 }), .85); A.ok(Math.abs(T.hungerMul({ kuti: 1, pet: 'tabby', tb: { adopted: ['som'] } }) - .765) < 1e-9);
A.strictEqual(T.reach({ pet: 'bangkaew', tb: { adopted: ['dang'] } }), 2); A.strictEqual(T.reach({ pet: 'bangkaew', tb: { adopted: [] } }), 0);
const e = { ...T.errand(), until: 100 }; A.ok(!T.errandLate(e, 99) && T.errandLate(e, 101));
console.log('templeboy ok');
