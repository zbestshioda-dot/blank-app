'use strict';
// node ghostco/tools/rules.test.js   (กติกาของบริษัทปราบผี)
const assert = require('assert'), D = require('../public/data'), R = require('../public/rules');
const spots = D.ROOMS.flatMap(r => Object.keys(r.spots));
assert.strictEqual(new Set(spots).size, 18); assert.deepStrictEqual(Object.keys(D.EMPTY).sort(), [...spots].sort());
for (const c of D.CASES) {
  for (const k of ['k', 'w', 'y']) assert.strictEqual(c.clues.filter(x => x[0] === k).length, 2, c.id + ' ' + k);
  for (const x of c.clues) for (const s of x[1]) assert(spots.includes(s), c.id + ' ' + s);
  for (const t of c.talk) { assert.strictEqual(t.a.length, 3); assert.strictEqual(t.a.filter(a => a[1]).length, 2); }
  for (const h of ['catch', 'send', 'hire']) assert(c.end[h].length && c.review[h].length === 2);
}
let kinds = new Set();
for (const c of D.CASES) for (const rule in D.RULES) for (let s = 1; s <= 200; s++) {
  const j = R.makeJob(s * 31, c.id, rule, ['camera', 'thread']), a = R.answer(c.id);
  assert.strictEqual(Object.values(j.at).filter(x => !x.fake).length, 6);
  assert.strictEqual(Object.values(j.at).filter(x => x.fake).length, rule === 'liar' ? 1 : 0);
  for (const k of R.CATS) { assert(j.opt[k].includes(a[k])); assert.notStrictEqual(j.cut[k], a[k]); assert.strictEqual(new Set(j.opt[k]).size, k === 'k' ? 3 : 4); }
  kinds.add(c.id + rule + JSON.stringify(Object.keys(j.at).sort()));
  // ค้นเจอครบได้ก่อนผีรู้ตัวเต็มที่ ถ้าค้นไม่พลาดเกิน
  for (const x of Object.keys(j.at)) R.search(j, x); assert(j.haunt < R.MAXH); assert.strictEqual(R.search(j, Object.keys(j.at)[0]).again, true);
  const f = R.face(j, R.judge(j, a)); assert(R.choices(f).send); R.hit(f, true); assert(f.won);
}
{ const j = R.makeJob(5, 'seek', 'none', []), f = R.face(j, R.judge(j, {})); assert(!R.choices(f).send && !R.choices(f).hire && R.choices(f).catch); R.hit(f, false); R.hit(f, false); assert(f.lost && !f.won); }
{ const j = R.makeJob(5, 'seek', 'none', ['incense']); R.addHaunt(j, 50); assert(R.burn(j)); assert.strictEqual(j.haunt, 15); assert(!R.burn(j)); }
{ const s = R.newSave(); s.jobs = 0; assert.strictEqual(R.offers(s, R.rng(1)).length, 1);
  for (let i = 0; i < 300; i++) { const o = R.offers(s, R.rng(i)), x = o[i % o.length]; assert.notStrictEqual(x.caseId, s.last); if (o[1]) assert.notStrictEqual(o[0].caseId, o[1].caseId);
    const how = ['catch', 'send', 'hire', 'run'][i % 4], m = s.money, p = R.finish(s, R.makeJob(i, x.caseId, x.rule, []), how); assert(p.total > 0); assert.strictEqual(s.money, m + p.total); }
  assert(D.CASES.every(c => Object.keys(s.ends[c.id]).length === 3)); assert.strictEqual(new Set(s.hired).size, s.hired.length);
  const back = R.loadSave(JSON.parse(JSON.stringify(s))); assert.deepStrictEqual(back, s); }
assert.deepStrictEqual(R.loadSave({ money: 'x', gear: ['nope', 'camera'], hired: null }), { ...R.newSave(), gear: ['camera'] });
{ const s = R.newSave(); assert(!R.buy(s, 'glass')); s.money = 700; assert(R.buy(s, 'glass')); assert.strictEqual(s.money, 0); assert(!R.buy(s, 'glass')); }
console.log('ok   6 คดี × 4 กฎ × 200 รอบ: เบาะแสครบ คำตอบมีเสมอ เล่นจบได้ · วางเบาะแสต่างกัน ' + kinds.size + ' แบบ · เงินกับเซฟถูกต้อง');
