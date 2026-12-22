const assert = require('assert'), S = require('./shadow');
for (let k = 0; k < 200; k++) {
  const c = S.makeCase(k % 4, 'นายเก่ง');
  const cul = c.sus[c.ci];
  assert.strictEqual(c.sus.filter(q => q.hand === cul.hand && q.job === cul.job).length, 1);   // both traits single out the culprit
  assert.strictEqual(c.sus.filter(q => q.hand === cul.hand || q.job === cul.job).length, 3);   // each look-alike shares one trait
  assert.ok(!c.sus.some(q => q.name === 'นายเก่ง')); assert.strictEqual(new Set(c.sus.map(q => q.name)).size, 3);
  assert.strictEqual(c.code.length, [...c.place].length); assert.ok(Object.keys(c.known).length >= 1);
  for (const [e, ch] of Object.entries(c.known)) assert.strictEqual([...c.place][c.code.indexOf(e)], ch);
}
console.log('ok   culprit is the only one matching both traits; names and cipher fit');
const c = S.makeCase(0), v = S.view(c, 1);
assert.ok(!('ci' in v) && !('mi' in v) && !('wi' in v) && !v.place && !v.ev.length && !v.loot);
assert.ok(Object.keys(v.known).length < new Set(c.code).size || new Set(c.code).size === 1);
console.log('ok   view hides answers, place and evidence until earned');
c.decoded = c.seen = true; assert.ok(S.view(c, 1).place && S.view(c, 1).ev.length === 4);
console.log('ok   decoded + at scene shows place and evidence');
assert.ok(S.guess(c, c.place) && !S.guess(c, 'x'));
const pins = { who: ['blade'], why: ['motive'], how: ['method'] };
assert.ok(!S.filed({ who: 0, why: 0, how: 0, pins: { who: ['blade'], why: [], how: ['x'] } })); assert.ok(S.filed({ who: 0, why: 0, how: 0, pins }));
console.log('ok   every slot needs a pinned evidence');
let j = S.judge(c, { who: c.ci, why: c.mi, how: c.wi, pins }); assert.ok(j.all && j.pay === S.PAY.all && !j.goat);
j = S.judge(c, { who: (c.ci + 1) % 3, why: c.mi, how: c.wi, pins }); assert.ok(!j.all && j.pay === S.PAY.part && j.goat === c.sus[(c.ci + 1) % 3].name);
j = S.judge(c, { who: (c.ci + 1) % 3, why: (c.mi + 1) % 4, how: c.wi, pins }); assert.strictEqual(j.pay, 0);
console.log('ok   judge: all 3 / 2 of 3 / wrong, scapegoat named');
{ const bad = { who: (c.ci + 1) % 3, why: c.mi, how: (c.wi + 1) % 4, pins }, R = S.solution(c, bad); assert.deepStrictEqual(R.map(r => r.ok), [false, true, false]); assert.strictEqual(R[0].ans, c.sus[c.ci].name); assert.strictEqual(R[0].you, c.sus[bad.who].name);
  assert.ok(R.every(r => r.ans && r.you && r.why) && R[0].why.includes(c.sus[c.ci].job)); assert.ok(S.solution(c, { who: c.ci, why: c.mi, how: c.wi }).every(r => r.ok)); }
console.log('ok   answer card: truth, your answer, and why');
assert.ok(S.reveal(0) > S.reveal(1) && S.reveal(1) > S.reveal(2) && S.reveal(9) === S.reveal(2));
assert.ok(S.payMul(2, false) > S.payMul(0, false) && S.payMul(0, true) > 1);
assert.ok(S.letter({ ...c, goat: 'ป้าแดง' })[0].includes('ป้าแดง'));
console.log('ok   wrongs: fewer hints, more pay, the letter taunts the scapegoat');
