'use strict';
// 🚶 people with needs (sims.js) and the passers-by who live by them (simwalk.js), a whole town day in a moment
const A = require('assert'), D = require('./data'), S = require('./sims');
let seed = 5; const r = () => (seed = seed * 16807 % 2147483647) / 2147483647, all = Object.keys(S.DO), full = { food: 90, rest: 90, fun: 90, soc: 90, trait: 'walker', last: '' };
for (const [need, k] of [['food', 'eat'], ['rest', 'sit'], ['soc', 'chat']]) A.equal(S.choose({ ...full, [need]: 3 }, all, r), k, need);
A(['ride', 'fish', 'shop'].includes(S.choose({ ...full, fun: 3 }, all, r))); A.equal(S.choose({ ...full, food: 3 }, ['walk'], r), 'walk', 'nothing open: a walk');
{ const s = { ...full, food: 10 }; S.tick(s, S.secs(s, 'eat', r), 'eat'); A(s.food > 90 && s.soc < 90, 'eating fills, the rest goes on falling'); }
A.deepEqual([S.want(0, 12), S.want(8, 12), S.want(200, 12), S.want(0, 2), S.want(200, 2)], [32, 30, 16, 18, 9]);
// the walkers: one player standing in the square; the clock runs here
let T = 1e6, hour = 12, roster = 0; const said = [], npcs = [], ST = Object.fromEntries(D.STATIONS.map(s => [s.id, s])), ROOM = Object.fromEntries(D.ROOMS.map(r => [r.id, r])), me = { area: 'town', x: D.SPAWN.x, y: D.SPAWN.y }, dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const open = (area, x, y) => !D.blocked(x, y), walk = {}, walkableIn = id => walk[id] ||= (A_ => { const o = []; for (let y = A_.y + 1; y < A_.y + A_.h - 1; y++) for (let x = A_.x + 1; x < A_.x + A_.w - 1; x++) if (open(id, x + .5, y + .5)) o.push([x, y]); return o; })(D.AREAS.find(q => q.id === id));
const standNear = (area, x, y) => { let b = null, d0 = 1e9; for (const [tx, ty] of walkableIn(area)) { const d = Math.hypot(tx + .5 - x, ty + .5 - y); if (d < d0) { d0 = d; b = [tx + .5, ty + .5]; } } return b; };
const W = require('./simwalk')({ npcs, ST, ROOM, SPEED: 4, online: new Map([[1, me]]), areaId: o => o.area, buildingOpen: () => true, dirty: () => roster++, dist, faceTo() { }, hourNow: () => hour, inArena: () => false, isAdmin: () => false, now: () => T, pick: L => L[Math.floor(Math.random() * L.length)], randLook: () => ({}), rnd: (a, b) => a + Math.random() * (b - a),
  say: (n, t) => said.push(t), standNear, walkableIn, PUBLIC_DOORS: D.STATIONS.filter(s => s.type === 'door' && s.area === 'town' && s.house === undefined && !s.renov && ROOM[s.to]) });
const did = new Set(); let low = 1e9;
for (let i = 0; i < 1500; i++) {
  T += 1000; const had = new Map(npcs.map(n => [n, [n.x, n.y, n.area]])); W.botTick(T);
  for (const [n, [x, y, area]] of had) if (!npcs.includes(n)) A(!(area === 'town' && dist({ x, y }, me) < 18), 'nobody vanishes before the eyes of a player');
  for (const n of npcs) {
    if (!had.has(n)) { A(dist(n, me) > 12, 'nobody pops up beside a player'); continue; }
    if (n.hold > T) continue; if (n.wait > 0) { n.wait -= 1; continue; }
    const g = n.next(); if (!g) { n.wait = 2; continue; }
    n.x = g[0]; n.y = g[1];   // (walks there in no time)
    if (n.goingIn) { const R = ROOM[n.goingIn.to]; n.goingIn = null; n.inside = { room: R }; n.area = R.id; n.x = R.spawn.x; n.y = R.spawn.y; continue; }
    if (n.leaving) { const R = n.inside.room; n.leaving = false; n.inside = null; n.area = 'town'; n.x = R.outside.x; n.y = R.outside.y; continue; }
    n.wait = n.stay(); if (n.bot.doing) did.add(n.bot.doing);
  }
  if (i > 300) low = Math.min(low, npcs.length);
}
A(low >= 26 && npcs.length <= 33, 'the town stays full: ' + low + '…' + npcs.length); for (const k of ['eat', 'sit', 'chat', 'shop', 'work', 'walk']) A(did.has(k), 'nobody ever did: ' + k); A(did.has('ride') || did.has('fish')); A(said.includes('🍜') && said.includes('👋'));
const P = W.botPub(npcs[0]); A(P.npc === 1 && P.cw === 1 && P.name === '', 'shown as a passer-by, never as a player');
hour = 2; for (let i = 0; i < 900; i++) { T += 1000; W.botTick(T); for (const n of npcs) if (n.hold > T) n.hold = 0; } A(npcs.length <= 24, 'fewer at night: ' + npcs.length);
console.log('ok   passers-by: hungry goes to eat, tired sits, lonely chats; never appear or vanish beside a player, fewer at night');
