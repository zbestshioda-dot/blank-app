// 📔 the life diary: every moment once, nothing lost, old players start with a full book
const assert = require('assert'), DI = require('./diary'), D = require('./data'), DAY = 864e5, t = 2e12;
const X = { D, folk: () => ({ n: 'โจ้', f: { g: 'm', lk: {}, of: '' } }), face: () => undefined, gang: () => 'แก๊งแมว' }, face = { g: 'f', lk: {}, of: 'hoodie' };
const T = (n, f) => { f(); console.log('ok  ', n); }, keys = a => a.diary.p.map(e => e.k);
T('a new player: the first day only, then each moment with the clothes of that day, once', () => {
  const a = { created: t, career: 'none', hown: { lv: 1 } };
  assert.deepStrictEqual(DI.check(a, t, X, face), []); assert.deepStrictEqual(keys(a), ['start']);
  a.career = 'police'; const [e] = DI.check(a, t + 5, X, face); assert.deepStrictEqual([e.k, e.t, e.v, e.f.of], ['job:police', t + 5, 'police', 'hoodie']);
  assert.deepStrictEqual(DI.check(a, t + 6, X, face), []);
  a.career = 'none'; DI.check(a, t + 7, X, face); a.career = 'police'; assert.deepStrictEqual(DI.check(a, t + 8, X, face), [], 'the same job again is no news');
});
T('an old player: known dates kept, the others 0, no pile of messages', () => {
  const a = { created: t - 40 * DAY, career: 'doctor', xp: { doctor: 1e9 }, hown: { lv: 6 }, pets: Object.keys(D.PETS).slice(0, 3), endings: { happy: { at: t - DAY } }, spouse: { login: 'x', name: 'มะลิ', since: t - 9 * DAY } };
  assert.deepStrictEqual(DI.check(a, t, X, face), []); const by = Object.fromEntries(a.diary.p.map(e => [e.k, e]));
  for (const k of ['age7', 'age30', 'job:doctor', 'lv50', 'home5', 'pet', 'end:happy', 'wed:' + (t - 9 * DAY)]) assert.ok(by[k], k);
  assert.ok(!by.age100 && !by.home10); assert.strictEqual(by['job:doctor'].t, 0); assert.strictEqual(by['end:happy'].t, t - DAY); assert.strictEqual(by.age7.t, t - 33 * DAY); assert.ok(!by['job:doctor'].f, 'no made-up clothes');
  const v = DI.view(a).p; assert.strictEqual(v[0].k, 'start'); assert.ok(v.every((e, i) => i < 2 || (v[i - 1].t || 0) <= (e.t || 0)), 'in the order of the life');
});
T('what is over stays written; the player can hide a page and bring it back', () => {
  const a = { created: t - 3 * DAY, spouse: { login: 'x', name: 'มะลิ', since: t - DAY }, vehicles: ['escoot'] }; DI.check(a, t, X, face); a.spouse = null; a.vehicles = [];   // save-ok (a made-up player)
  DI.check(a, t + 1, X, face); const w = 'wed:' + (t - DAY); assert.ok(keys(a).includes(w) && keys(a).includes('car'));
  assert.ok(DI.hide(a, w)); a.spouse = { login: 'x', name: 'มะลิ', since: t - DAY }; assert.deepStrictEqual(DI.check(a, t + 2, X, face), []); assert.strictEqual(DI.view(a).hid, 1); assert.ok(!DI.view(a).p.some(e => e.k === w));
  assert.ok(!DI.hide(a, 'start')); assert.ok(DI.hide(a, '')); assert.strictEqual(DI.view(a).hid, 0);
});
T('work vehicles are not "my first car"; the book has an end', () => {
  const a = { created: t, vehicles: ['delivery', 'police', 'mlimo'] }; DI.check(a, t, X, face); assert.ok(!keys(a).includes('car'));
  a.diary.p = Array.from({ length: DI.CAP }, (_, i) => ({ k: 'q' + i, t })); a.career = 'police'; DI.check(a, t, X, face); assert.strictEqual(a.diary.p.length, DI.CAP);
});
T('in the town: a new moment sends the book and one line, an old player gets no line', () => {
  const said = [], town = { accounts: new Map(), faceOf: () => face, now: () => t, send: (a, m) => said.push(m.t), toast: () => said.push('toast'), FOLK_DEF: {}, gangs: new Map(), dirty: false }, P = require('./town_diary')(town), a = { id: 0, created: t - 9 * DAY, career: 'none' };
  P.diaryTick(a, 0, 1000); assert.ok(a.sd && town.dirty); assert.deepStrictEqual(said, []); a.sd = false; P.diaryTick(a, 0, 1000); assert.ok(!a.sd, 'nothing new = nothing saved');
  a.career = 'police'; P.diaryTick(a, 2000, 1000); assert.deepStrictEqual(said, [], 'not this player\'s second'); P.diaryTick(a, 5000, 1000); assert.deepStrictEqual(said, ['diary', 'toast']); assert.ok(a.sd);
});
