const assert = require('assert'); const R = require('./rbattle');
const s = R.stats(5, 3); assert.deepStrictEqual(s, { lv: 5, max: 100, hp: 100, atk: 23, def: 14.5, spd: 18, deb: 0, cd: 0 }); assert(R.foe(5).hp === R.foe(5).max && R.foe(5).max === 160);
const fight = (me = 5, foe = 5, tell = 'block') => ({ me: { ...R.stats(me), name: 'A', drinks: 2 }, foe: { ...R.foe(foe), name: 'B' }, cust: 'ป้าแดง', turn: 0, tell });
// a move lands, the rival acts too, the turn counts and he shows the next move
let b = fight(), o = R.round(b, 'dash', () => 0, 1); assert(b.foe.hp < b.foe.max && o.ev.length === 2 && b.turn === 1 && o.end === '' && R.FOE[b.tell]);
// each of his four moves has one answer: it stops him and hits harder
assert.deepStrictEqual(Object.values(R.COUNTER).sort(), Object.keys(R.FOE).sort());
for (const [mv, k] of Object.entries(R.COUNTER)) { b = fight(5, 5, k); b.me.hp = 50; o = R.round(b, mv, () => 0, 1); assert(o.ev[0].ans && o.ev[0].dmg > 0 && o.ev[1].stop && b.me.hp >= 50 && b.me.deb === 0, mv); }
const hit = (q, k = 'shout') => { const b = fight(5, 5, k); R.round(b, 'dash', () => 0, q); return b.foe.max - b.foe.hp; };
assert(hit(2) > hit(1) && hit(1) > hit(0) && hit(1, 'corner') > hit(1)); assert.strictEqual(hit('x'), hit(1)); assert.strictEqual(hit(99), hit(1), 'a made-up needle is a plain hit');
// drinks: two, then none left
b = fight(); b.me.hp = 10; R.round(b, 'drink', () => .99); R.round(b, 'drink', () => .99); assert.strictEqual(b.me.drinks, 0); o = R.round(b, 'drink', () => .99); assert(o.ev.some(e => e.text.includes('หมดแล้ว')));
// smile heals, then rests 2 turns, and is no answer while it rests
b = fight(); b.me.hp = 20; R.round(b, 'smile', () => .99, 1); assert(b.me.hp > 20); b.tell = 'call'; o = R.round(b, 'smile', () => .99, 1); assert(o.ev.some(e => e.text.includes('ไม่ได้ผล')) && !o.ev.some(e => e.stop));
// honk weakens the rival; a move that does not answer can miss
b = fight(); R.round(b, 'honk', () => .5); assert(b.foe.deb > 0); b = fight(); o = R.round(b, 'cut', () => .99); b = fight(5, 5, 'corner'); o = R.round(b, 'cut', () => .99); assert(o.ev.some(e => e.who === 'me' && e.miss));
// how often each kind of player wins at an equal level, and in how many rounds
const play = (read, qs, n = 3000, lv = 10) => { let w = 0, t = 0; for (let i = 0; i < n; i++) { const b = fight(lv, lv); b.tell = R.tell(b); let o = { end: '' }; while (!o.end && b.turn < 60) { const good = Object.keys(R.COUNTER).find(k => R.COUNTER[k] === b.tell), mv = Math.random() < read ? good : b.me.hp < b.me.max * .35 && b.me.drinks ? 'drink' : ['dash', 'cut', 'honk', 'smile'][Math.random() * 4 | 0]; o = R.round(b, mv, Math.random, qs[Math.random() * qs.length | 0]); } assert(o.end); w += o.end === 'win'; t += b.turn; } return [w / n, t / n]; };
const sharp = play(.95, [1, 2, 2]), usual = play(.6, [0, 1, 1, 2]), blind = play(0, [0, 1, 1]); console.log('     wins, rounds: sharp', sharp.map(v => v.toFixed(2)).join(' '), '· usual', usual.map(v => v.toFixed(2)).join(' '), '· guessing', blind.map(v => v.toFixed(2)).join(' '));
assert(sharp[0] > .95 && usual[0] > .7 && blind[0] < .5 && sharp[1] >= 3 && usual[1] < 9);
assert(R.NAMES.length && R.CUST.length);
console.log('rbattle ok');
