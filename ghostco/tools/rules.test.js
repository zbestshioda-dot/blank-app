'use strict';
// node ghostco/tools/rules.test.js   (กติกาของบริษัทปราบผี + จำลองเงินทั้งเกม)
const assert = require('assert'), D = require('../public/data_office'), R = require('../public/rules');
const spots = D.ROOMS.flatMap(r => Object.keys(r.spots)), HOW = ['catch', 'send', 'hire'];
assert.strictEqual(new Set(spots).size, 18); assert.deepStrictEqual(Object.keys(D.EMPTY).sort(), [...spots].sort());
const quick = []; for (const k in D.QK) D.WHO.forEach((_, a) => D.WHY.forEach((_, b) => quick.push(`q-${k}-${a}-${b}-${(a + b) % D.QCLIENT.length}`)));
const okCase = c => {
  for (const k of R.CATS) assert.strictEqual(c.clues.filter(x => x[0] === k).length, c.quick ? 3 : 2, c.id + ' ' + k);
  for (const x of c.clues) { assert(x[2].length > 9, c.id); for (const s of x[1]) assert(spots.includes(s), c.id + ' ' + s); }
  for (const t of c.talk) { assert.strictEqual(t.a.length, 3); assert.strictEqual(t.a.filter(a => a[1]).length, 2); }
  assert(c.call.length === 3 && c.call[c.lie]); for (const h of HOW) assert(c.end[h].length && c.review[h].length === 2);
};
const play = (id, rule, s) => {
  const j = R.makeJob(s * 31, id, rule, ['camera', 'thread']), a = R.answer(id);
  assert.strictEqual(Object.values(j.at).filter(x => !x.fake).length, 6); assert.strictEqual(Object.values(j.at).filter(x => x.fake).length, rule === 'liar' ? 1 : 0);
  for (const k of R.CATS) { assert(j.opt[k].includes(a[k])); assert.notStrictEqual(j.cut[k], a[k]); assert.strictEqual(new Set(j.opt[k]).size, 4); }
  for (const x of Object.keys(j.at)) R.search(j, x); assert(j.haunt < R.MAXH);
  const f = R.face(j, R.judge(j, a)); assert(R.choices(f).send); R.hit(f, true); assert(f.won);
};
D.CASES.forEach(okCase); for (const c of D.CASES) for (const rule in D.RULES) for (let s = 1; s <= 60; s++) play(c.id, rule, s);
quick.forEach((id, i) => { okCase(R.caseOf(id)); for (const rule in D.RULES) play(id, rule, i + 1); }); assert.strictEqual(R.caseOf('q-x-1-1-1'), undefined);
for (const c of D.CASES) { const s = D.STAFF[c.id]; assert(s && s.chat.length === 3 && s.mem.length === 2 && s.chat.every(x => x[1][1] === 1 && x[2][1] === 0), c.id); }
for (const t in D.TEAM) assert(D.TEAM[t].secret && D.EMPTY2[t].length === 3, t);
{ const j = R.makeJob(5, 'seek'), f = R.face(j, R.judge(j, {})); assert(!R.choices(f).send && !R.choices(f).hire && R.choices(f).catch); R.hit(f, false); R.hit(f, false); assert(f.lost && !f.won); }
{ const j = R.makeJob(5, 'seek', 'none', ['incense']); R.addHaunt(j, 50); assert(R.burn(j)); assert.strictEqual(j.haunt, 15); assert(!R.burn(j)); }
// พลังของทีม ห้อง ผี มีผลจริง
{ const e = (r, c) => R.effects(r, c), T = R.TEAM0; assert.strictEqual(e('none').empty, 7); assert.strictEqual(e('dark').start, 8); assert(e('none', { duty: 'rice' }).empty < 7); assert(e('none', { rooms: { rest: 5 } }).empty < 7); assert.strictEqual(e('none', { team: ['chai', 'yak', 'muay'] }).lives, 1);
  assert.strictEqual(R.makeJob(1, 'seek', 'none', [], { duty: 'seek' }).hint.length, 2); assert(e('none', { duty: 'vow' }).pay > .29); assert(e('quiet', { team: [...T.slice(0, 2), 'jaem'] }).empty < e('quiet').empty); }
// เซฟช่วงที่ 1 เล่นต่อได้ ไม่มีอะไรหาย
{ const old = { v: 1, jobs: 9, money: 1234, merit: 24, ends: { seek: { send: 1 }, vow: { hire: 1 } }, ran: { ceil: 1 }, hired: ['vow'], gear: ['incense', 'thread', 'glass'], last: 'vow', mute: true, soft: true }, s = R.loadSave(old); for (const k in old) assert.deepStrictEqual(s[k], old[k], k); assert.strictEqual(s.rooms.lobby, 1); assert.strictEqual(s.team.length, 3);
  assert.deepStrictEqual(R.loadSave(JSON.parse(JSON.stringify(s))), s); const b = R.loadSave({ money: 'x', gear: ['nope', 'camera'], hired: null, team: ['zzz'], duty: 'rice', rooms: null }); assert.deepStrictEqual([b.money, b.gear, b.team, b.duty], [0, ['camera'], R.TEAM0, '']); }
{ const s = R.newSave(); assert(!R.buy(s, 'glass')); s.money = 700; assert(R.buy(s, 'glass')); assert.strictEqual(s.money, 0); assert(!R.buy(s, 'glass')); }
// ออฟฟิศ: ผีหาเงินตอนปิดเกม เพดาน 8 ชม. ย้อนนาฬิกาไม่ได้
{ const H = 36e5, s = R.newSave(); s.hired = ['seek', 'vow', 'rice']; s.money = 9999; assert.strictEqual(R.perHour(s), 0); assert(R.build(s, 'ghost', 1)); assert.strictEqual(s.money, 9699); R.settle(s, H); assert.strictEqual(R.working(s).length, 2); const p = R.perHour(s); assert(p > 20 && p < 110);
  assert.strictEqual(R.waiting(s, H * 2), p); assert.strictEqual(R.waiting(s, H * 100), p * 8); assert.strictEqual(R.waiting(s, 0), 0); const m = s.money; assert.strictEqual(R.settle(s, H * 3), p * 2); assert.strictEqual(s.money, m + p * 2); assert.strictEqual(R.waiting(s, H * 3), 0); R.settle(s, H * 999); assert(s.hired.every(x => R.moodOf(s, x) >= 20));
  assert(R.care(s, 'seek', 'food', 'd1')); assert(!R.care(s, 'seek', 'food', 'd1')); assert(R.care(s, 'seek', 'talk', 'd1', true)); assert(R.care(s, 'seek', 'food', 'd2')); assert.strictEqual(R.nextMem(s, 'seek'), 0); assert(!R.care(s, 'ceil', 'food', 'd1')); }
// จำลองผู้เล่น 200 คน: งานละ 8 นาที เล่นวันละ 1 ชม. จนต่อเติมครบ
function sim(seed) { const r = R.rng(seed), s = R.newSave(); let now = 1e12, days = 0, log = {}, seen = new Set(), repeat = 0; const mark = (k, v) => { if (v && !log[k]) log[k] = s.jobs; }, max = () => Object.keys(D.OFFICE).every(k => s.rooms[k] === 5);
  while (!max() && days < 90) { days++; R.settle(s, now); for (const id of s.hired) { R.care(s, id, 'food', 'd' + days); R.care(s, id, 'talk', 'd' + days, true); }
    for (let i = 0; i < 7; i++) { const o = R.offers(s, r), x = o[r() * o.length | 0]; assert.strictEqual(new Set(o.map(y => y.caseId)).size, o.length); assert(o.every(y => R.caseOf(y.caseId) && y.caseId !== s.last)); if (seen.has(x.caseId)) repeat++; seen.add(x.caseId);
      const j = R.makeJob(s.jobs * 97 + 3, x.caseId, x.rule, [], s), m = s.money, how = r() < .12 ? 'run' : R.pick(r, HOW), p = R.finish(s, j, how); assert(p.total > 0 && s.money === m + p.total); now += 480e3; if (R.dramaNow(s)) R.drama(s, r() * 2 | 0); R.recruit(s);
      for (let g = 1; g;) { const k = Object.keys(D.OFFICE).filter(k => R.roomPrice(s, k)).sort((a, b) => R.roomPrice(s, a) - R.roomPrice(s, b))[0]; g = k && R.build(s, k, now); } mark('ห้องแรก', s.rooms.ghost); mark('ผีตนแรก', s.hired.length); mark('ลูกทีมใหม่', s.staff.length > 3); mark('ครบ 4 ห้อง', Object.keys(s.rooms).length === 4); mark('ลูกทีมครบ', s.staff.length === 7); mark('เต็มทุกห้อง', max()); }
    now += 23 * 36e5; }
  assert(max(), 'never finishes the office'); return { ...log, วัน: days, ซ้ำ: repeat }; }
{ const L = Array.from({ length: 200 }, (_, i) => sim(i * 7919 + 1)), at = (k, q) => L.map(x => x[k]).sort((a, b) => a - b)[L.length * q | 0], T = {}; for (const k of ['ผีตนแรก', 'ห้องแรก', 'ลูกทีมใหม่', 'ครบ 4 ห้อง', 'ลูกทีมครบ', 'เต็มทุกห้อง', 'วัน', 'ซ้ำ']) T[k] = [at(k, .5), at(k, .95)];
  console.log('     200 คน เล่นวันละชั่วโมง ถึงงานที่ [ครึ่งหนึ่งของคน, 95% ของคน]', JSON.stringify(T)); assert(T['ห้องแรก'][0] <= 2 && T['ห้องแรก'][1] <= 4 && T['ครบ 4 ห้อง'][1] <= 11 && T['วัน'][0] >= 5 && T['วัน'][1] <= 16); }
console.log(`ok   คดีเขียนมือ ${D.CASES.length} · งานด่วน ${quick.length} แบบ × ${Object.keys(D.RULES).length} กฎ เล่นจบได้ทุกแบบ · ออฟฟิศ เงิน เซฟเก่า ถูกต้อง`);
