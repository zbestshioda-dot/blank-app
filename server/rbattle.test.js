const assert = require('assert'); const R = require('./rbattle');
const s = R.stats(5, 3); assert.deepStrictEqual(s, { lv: 5, max: 100, hp: 100, atk: 23, def: 14.5, spd: 18, deb: 0, cd: 0 });
const fight = (me = 5, foe = 5) => ({ me: { ...R.stats(me), name: 'A', drinks: 2 }, foe: { ...R.stats(foe), name: 'B' }, cust: 'ป้าแดง', turn: 0 });
// a move that always lands (r = 0): damage, the rival answers, turn counted
let b = fight(), o = R.round(b, 'dash', () => 0);
assert(b.foe.hp < b.foe.max && o.ev[0].who && b.turn === 1 && o.end === '');
// drinks: two, then none left
b = fight(); b.me.hp = 10; R.round(b, 'drink', () => .99); R.round(b, 'drink', () => .99);
assert.strictEqual(b.me.drinks, 0); o = R.round(b, 'drink', () => .99); assert(o.ev.some(e => e.text.includes('หมดแล้ว')));
// smile heals, then rests 2 turns (cooldown)
b = fight(); b.me.hp = 20; R.round(b, 'smile', () => .99); assert(b.me.hp > 20); const hp = b.me.hp;
o = R.round(b, 'smile', () => .99); assert(o.ev.some(e => e.text.includes('ไม่ได้ผล')));
// honk weakens the rival's hits
b = fight(); R.round(b, 'honk', () => .5); assert(b.foe.deb > 0);
// miss when the roll is above the hit chance
b = fight(); o = R.round(b, 'cut', () => .99); assert(o.ev.some(e => e.who === 'me' && e.miss));
// a strong player wins, a weak one loses; the fight always ends
b = fight(40, 1); o = { end: '' }; for (let i = 0; i < 50 && !o.end; i++) o = R.round(b, 'dash', () => .3); assert.strictEqual(o.end, 'win');
b = fight(1, 40); o = { end: '' }; for (let i = 0; i < 50 && !o.end; i++) o = R.round(b, 'dash', () => .3); assert.strictEqual(o.end, 'lose');
assert(hp > 0 && R.NAMES.length && R.CUST.length);
console.log('rbattle ok');
