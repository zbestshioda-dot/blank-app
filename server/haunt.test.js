'use strict';
// node server/haunt.test.js — 🏚️ the haunted house rules
const assert = require('node:assert/strict');
const H = require('./haunt');
const T = (name, fn) => { try { fn(); console.log('ok  ', name); } catch (e) { console.log('FAIL', name, '\n', e.message); process.exitCode = 1; } };
const seq = (...v) => { let i = 0; return () => v[i++ % v.length]; };
const P = (id, room, x, y) => ({ id, room, x, y });
const grab = (run, k) => { const it = run.items.find(i => i.k === k); it.got = 1; return it; };

T('every round: things on distinct spots, every layout solvable, doors wired both ways', () => {
  const lay = new Set();
  for (let n = 0; n < 400; n++) {
    const run = H.newRun([1, 2], 0), spots = new Set(run.items.map(i => i.room + ':' + i.x + ':' + i.y)), c = run.items.length;
    assert.ok(c === 7 || c === 8 && run.items.some(i => i.k === 'yant')); assert.equal(spots.size, c);
    assert.ok(run.items.every(i => i.room !== H.SHRINE));
    // play it: pick up whatever is reachable until nothing changes; all keys + rite things must end up collected, the shrine open
    const have = new Set(); let grew = true;
    while (grew) { grew = false; const R = H.reach(run.edges, have); for (const it of run.items) if (it.k[0] === 'k' && R.has(it.room) && !have.has(+it.k[1])) { have.add(+it.k[1]); grew = true; } }
    const R = H.reach(run.edges, have); assert.equal(have.size, 3); assert.ok(R.has(H.SHRINE)); assert.ok(run.items.every(i => R.has(i.room)));
    for (const [a, b] of run.edges) { assert.equal(H.door({ ...run, items: run.items.map(i => ({ ...i, got: 1 })) }, a, H.SLOTS[a][0]).room, H.SLOTS[b][0]); }
    lay.add(JSON.stringify(run.edges));
  }
  assert.ok(lay.size >= 20, 'layouts vary: ' + lay.size);
});
T('a locked door says which key it needs (from outside only), then opens', () => {
  const run = H.newRun([1, 2], 0), [a, b, k] = run.edges.find(e => e[2] >= 0);
  assert.deepEqual(H.door(run, a, H.SLOTS[a][0]), { need: k });
  assert.equal(H.door(run, b, H.SLOTS[b][0]).room, H.SLOTS[a][0]);   // from inside it just opens
  grab(run, 'k' + k); assert.equal(H.door(run, a, H.SLOTS[a][0]).room, H.SLOTS[b][0]);
  assert.equal(H.door(run, a, 4 === H.SLOTS[a][0] ? 3 : 4), null);   // not a door of that room
});
T('pick only what lies in reach, once', () => {
  const run = H.newRun([1, 2], 0), it = run.items[0];
  assert.equal(H.pick(run, P(1, it.room, it.x + 3, it.y)), null);
  assert.equal(H.pick(run, P(1, it.room, it.x + .5, it.y)), it); assert.equal(it.got, 1);
  assert.equal(H.pick(run, P(2, it.room, it.x, it.y)), null);
});
T('ghost freezes, friend revives, shrine is safe', () => {
  const run = H.newRun([1, 2], 0);
  assert.deepEqual(H.touch(run, [{ room: 1, x: 5, y: 5, r: .7 }], [P(1, 1, 5.3, 5), P(2, 1, 9, 5)], 10), [1]);
  assert.deepEqual(H.touch(run, [{ room: H.SHRINE, x: 5, y: 5, r: .7 }], [P(2, H.SHRINE, 5, 5)], 10), []);
  assert.equal(H.revive(run, P(1, 1, 5.3, 5), [P(1, 1, 5.3, 5)]), null);   // the frozen one can't do it
  assert.equal(H.revive(run, P(2, 1, 6, 5), [P(1, 1, 5.3, 5), P(2, 1, 6, 5)]), 1); assert.equal(run.down[1], undefined);
});
T('rite needs all 4 things and everyone on their own candle', () => {
  const run = H.newRun([1, 2], 0), [c0, c1] = H.CANDLES, S = H.SHRINE;
  const on = [P(1, S, c0[0], c0[1]), P(2, S, c1[0], c1[1])];
  assert.equal(H.riteStep(run, on, 0), null);
  for (const k of H.RITE) grab(run, k);
  assert.equal(H.riteStep(run, [P(1, S, c0[0], c0[1]), P(2, S, c0[0], c0[1])], 0), null);   // same candle
  assert.equal(H.riteStep(run, on, 0), 'start');
  assert.equal(H.riteStep(run, [on[0]], 1000), 'break');
  assert.equal(H.riteStep(run, on, 2000), 'start');
  assert.equal(H.riteStep(run, on, 2000 + H.CFG.riteMs), 'done'); assert.equal(run.ph, 'escape');
});
T('escape through the front door, win when all are out', () => {
  const run = H.newRun([1, 2], 0), [r, x, y] = H.EXIT;
  assert.equal(H.exit(run, P(1, r, x, y)), false);   // not before the rite
  run.ph = 'escape';
  assert.equal(H.exit(run, P(1, r, x, y)), true); assert.equal(H.over(run, 1), null);
  H.leave(run, 2); assert.equal(H.over(run, 1), 'win');
});
T('lose on time or when all are frozen', () => {
  const run = H.newRun([1, 2], 0);
  assert.equal(H.over(run, H.CFG.ms), 'lose');
  const r2 = H.newRun([1, 2], 0); r2.down = { 1: 1, 2: 1 }; assert.equal(H.over(r2, 1), 'lose');
});
T('rewards: perfect bonus, daily cap, solo pays a little', () => {
  const run = H.newRun([1, 2], 0); run.mod = 'none';
  assert.equal(H.reward(run, true, 0, () => 0), Math.round(H.CFG.win[0] * H.CFG.perfect));
  run.caught = 1; assert.equal(H.reward(run, true, 0, () => 0), H.CFG.win[0]);
  assert.equal(H.reward(run, true, H.CFG.perDay), 0); assert.equal(H.reward(run, false, H.CFG.perDay), 0); assert.equal(H.reward(run, false, 0), H.CFG.lose);
  const so = H.reward(H.newRun([1], 0), true, 0); assert.ok(so >= H.CFG.soloWin[0] && so <= H.CFG.soloWin[1] * H.CFG.perfect * 1.25);
  assert.equal(H.reward(H.newRun([1], 0), false, 0), 0); assert.equal(H.reward(H.newRun([1], 0), true, H.CFG.perDay), 0);
});
T('ghosts warp to where people are, never the shrine; hall once the door opens', () => {
  const run = H.newRun([1, 2], 0);
  assert.equal(H.warpRoom(run, [P(1, H.SHRINE, 1, 1), P(2, 3, 1, 1)], seq(0)), 3);
  assert.equal(H.warpRoom(run, [P(1, H.SHRINE, 1, 1)]), -1);
  run.ph = 'escape'; assert.equal(H.warpRoom(run, []), H.EXIT[0]);
});
T('a revived friend is safe for a moment', () => {
  const run = H.newRun([1, 2], 0), g = [{ room: 1, x: 5, y: 5, r: .7 }];
  H.touch(run, g, [P(1, 1, 5, 5)], 0); H.revive(run, P(2, 1, 6, 5), [P(1, 1, 5, 5), P(2, 1, 6, 5)], 100);
  assert.deepEqual(H.touch(run, g, [P(1, 1, 5, 5)], 1000), []); assert.deepEqual(H.touch(run, g, [P(1, 1, 5, 5)], 100 + H.CFG.safeMs), [1]);
});
T('a talisman takes one grab', () => {
  const run = H.newRun([1, 2], 0), g = [{ room: 1, x: 5, y: 5, r: .7 }]; run.ward[1] = 1;
  assert.deepEqual(H.touch(run, g, [P(1, 1, 5, 5)], 10), []); assert.deepEqual(run.saved, [1]); assert.equal(run.ward[1], undefined);
  assert.deepEqual(H.touch(run, g, [P(1, 1, 5, 5)], 10 + H.CFG.safeMs), [1]);
});
T('a team of 3 meets one more ghost; the blackout falls mid-round', () => {
  assert.equal(H.newRun([1, 2], 0).ghosts.length, H.CFG.ghosts); assert.equal(H.newRun([1, 2, 3], 0).ghosts.length, Math.min(5, H.CFG.ghosts + 1));
  const run = H.newRun([1, 2], 0); assert.ok(run.black > H.CFG.ms * .3 && run.black < H.CFG.ms * .65);
});
T('the queue counts down once 2 are in, and stops when one leaves', () => {
  assert.equal(H.qDue(1, 0, 100), 0); const d = H.qDue(2, 0, 100); assert.equal(d, 100 + H.WAIT.team);
  assert.equal(H.qDue(3, d, 5000), d); assert.equal(H.qDue(1, d, 5000), 0);
});
