'use strict';
// 🤝 the pair book: who may, what counts, when it ends, and that it brings no money
const assert = require('node:assert/strict'), MT = require('./mentor'), D = require('./data'), W = require('./worth'), K = MT.K, H = 3600e3, DAY = 24 * H, T = 1e12;
const kid = o => ({ created: T - H, playMin: 0, seen: [], ...o }), old = o => ({ created: T - 30 * DAY, playMin: 900, seen: [], ...o });
const mk = () => { const a = kid(), o = old(); assert.equal(MT.start(a, o, 'kid', 'old', T), true); return [a, o]; };
{ // who may
  assert.equal(MT.whyNot(old(), T), ''); assert.equal(MT.whyNot(old({ created: T - 6 * DAY }), T), 'young'); assert.equal(MT.whyNot(old({ playMin: 299 }), T), 'play'); assert.equal(MT.whyNot(old({ ban: 1 }), T), 'gone');
  assert.equal(MT.whyNot(old({ mtor: { off: 1 } }), T), 'off'); assert.equal(MT.whyNot(old({ mtor: { of: 'x' } }), T), 'busy'); assert.equal(MT.whyNot(null, T), 'gone');
  assert.equal(MT.isNew(kid(), T), true); assert.equal(MT.isNew(kid({ created: T - 73 * H }), T), false); assert.equal(MT.isNew(kid({ guest: 1 }), T), false); assert.equal(MT.isNew(old(), T), false, 'an account without anything new stays as it was');
  const [a, o] = mk(); assert.equal(o.mtor.of, 'kid'); assert.equal(MT.start(kid(), o, 'b', 'old', T), false, 'one newcomer at a time');
  MT.close(a, o, T + 1); assert.equal(o.mtor.of, ''); assert.equal(o.mtor.n || 0, 0, 'an unfinished book is not counted'); assert.equal(MT.start(a, old(), 'kid', 'z', T), false, 'once per account'); assert.equal(MT.start(o, o, 'old', 'old', T), false);
}
{ // the seven things
  const [a] = mk();
  assert.equal(MT.did(a, 't', 'hi', false, T), '+'); assert.equal(MT.did(a, 't', 'hi', false, T), '', 'saying hello twice is one hello'); assert.equal(MT.did(a, 'm', 'hi', false, T), 'hi');
  assert.equal(MT.did(a, 'm', 'task', true, T), '', "the helper's work is not the newcomer's"); assert.equal(MT.did(a, 't', 'task', false, T), 'job'); assert.equal(MT.did(a, 't', 'task', false, T), '');
  assert.equal(MT.did(a, 't', 'hplace', false, T), 'home'); assert.equal(MT.did(a, 't', 'visit', true, T), '', 'at home yourself is no visit'); assert.equal(MT.did(a, 'm', 'visit', false, T), 'visit');
  assert.equal(MT.count(a), 4); a.playMin = 99; assert.equal(MT.full(a), false, 'what can be done apart is not enough: they must have met');
  assert.equal(MT.did(a, 't', 'q.fish', false, T), '', 'far apart'); for (const [w, r] of [['t', '+'], ['t', '+'], ['t', ''], ['m', '+'], ['m', 'fish'], ['m', '']]) assert.equal(MT.did(a, w, 'q.fish', true, T), r);
  assert.equal(MT.full(a), true); a.playMin = 29; assert.equal(MT.full(a), false, '30 minutes of play as well');
  assert.equal(MT.did(a, 't', 'ride', true, T), '+'); assert.equal(MT.did(a, 'm', 'ride', true, T + K.win + 1), '+', 'too late'); assert.equal(MT.did(a, 't', 'ride', true, T + K.win + 2), 'ride');
  assert.equal(MT.did(a, 't', 'pray', true, T), '+'); assert.equal(MT.did(a, 't', 'pray', true, T + 9), '+', 'one of them twice is not two'); assert.equal(MT.did(a, 'm', 'pray', false, T + 10), ''); assert.equal(MT.did(a, 'm', 'pray', true, T + 11), 'pray');
  assert.equal(MT.did(a, 't', 'chat', true, T), ''); assert.deepEqual(Object.keys(a.mtee.s).sort(), [...MT.SLOTS].sort()); assert.equal(MT.did(kid(), 't', 'task', true, T), '');
}
{ // the end
  const [a, o] = mk(); assert.equal(MT.over(a, T + 7 * DAY - 1), false); assert.equal(MT.over(a, T + 7 * DAY), true);
  assert.equal(MT.close(a, o, T + 5, true), true); assert.equal(o.mtor.n, 1); assert.equal(a.mtee.ok, 1); assert.equal(MT.close(a, o, T + 6, true), false, 'never paid twice'); assert.equal(o.mtor.n, 1); assert.equal(MT.whyNot(o, T), '', 'free for the next one');
  const [b] = mk(); assert.equal(MT.close(b, null, T), true, 'the other account is gone');
}
{ // the present: nothing that can be sold, nothing that makes anybody richer
  const f = D.FURNITURE.mtlamp; assert.ok(f && f.price === 0 && f.craft); assert.equal(W.worth({ furniture: ['mtlamp'], keep: ['mtlamp'] }, D), 0);
  assert.deepEqual(D.ACHIEVEMENTS.filter(x => ['mentee', 'mentored'].includes(x.stat)).map(x => [x.stat, x.n, x.g || 0]), [['mentee', 1, 0], ['mentored', 1, 0], ['mentored', 3, 0], ['mentored', 10, 0]]);
}
{ // numbers
  const day = t => Math.floor((t + 7 * H) / DAY), now = T + 9 * DAY, a = kid({ refBy: 'old', seen: [day(T) + 7] }), o = old(), b = kid({ refBy: 'old', seen: [day(T)] }); MT.start(a, o, 'a', 'o', T); MT.did(a, 't', 'task', false, T); MT.close(a, o, T, true);
  const s = MT.stats([a, o, b, old({ refBy: 'x' })], now); assert.deepEqual([s.n, s.on, s.ok, s.m, s.d7, s.d70], [1, 0, 1, 1, [1, 1], [0, 1]]); assert.equal(s.s[1], 1); assert.equal(MT.stats([], now).n, 0);
}
console.log('ok   mentor: who may help, seven things, side by side, the end, no money');
