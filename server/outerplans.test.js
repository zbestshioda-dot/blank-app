'use strict';
// 🗺️ the village, the temple and the poisoned forest: every spot can be walked to from the way in, homes stand apart, what the save files and other parts point at is still there
const assert = require('assert'), D = require('./data');
const ok = (c, m) => { assert.ok(c, m); console.log('ok  ', m); };
const flood = (A, x0, y0) => {   // half-tile steps
  const key = (x, y) => x * 2 + y * 2 * 10000, seen = new Set([key(x0, y0)]), q = [[x0, y0]];
  while (q.length) { const [x, y] = q.pop(); for (const [X, Y] of [[x + .5, y], [x - .5, y], [x, y + .5], [x, y - .5]]) if (X > A.x && Y > A.y && X < A.x + A.w && Y < A.y + A.h && !seen.has(key(X, Y)) && !D.blocked(X, Y)) { seen.add(key(X, Y)); q.push([X, Y]); } }
  return (x, y, r) => { for (let Y = Math.ceil((y - r) * 2) / 2; Y <= y + r; Y += .5) for (let X = Math.ceil((x - r) * 2) / 2; X <= x + r; X += .5) if (Math.hypot(X - x, Y - y) <= r && seen.has(key(X, Y))) return true; return false; };
};
const G = D.GATES, half = v => Math.round(v * 2) / 2, area = id => D.AREAS.find(a => a.id === id);
for (const [id, gate] of [['housing', 'housing_in'], ['temple', 'temple_in'], ['toxic', 'toxic_in'], ['sea', 'sea_in']]) {
  const A = area(id), g = G[gate]; assert.ok(!D.blocked(g.x, g.y), gate + ' is free');
  const near = flood(A, half(g.x), half(g.y)), S = D.STATIONS.filter(s => s.area === id && s.x > 0);
  const far = S.filter(s => !near(s.x, s.y, Math.min(s.r || 1, 1.6) * .95)).map(s => s.id);
  ok(!far.length, `${id}: every spot can be reached from its gate (${S.length})${far.length ? ' · not: ' + far : ''}`);
  for (const r of D.ROOMS) if (r.outside && D.areaAt(r.outside.x, r.outside.y)?.id === id) assert.ok(!D.blocked(r.outside.x, r.outside.y) && near(r.outside.x, r.outside.y, .8), 'step out of ' + r.id);
  ok(true, id + ': stepping out of its rooms lands on free ground');
  for (const [k, v] of Object.entries(G)) if (D.areaAt(v.x, v.y)?.id === id) assert.ok(!D.blocked(v.x, v.y) && near(v.x, v.y, .8), 'gate ' + k);
  if (id === 'temple') for (const [x, y] of require('./undertaker').SPOTS || []) assert.ok(near(A.x + x + .5, A.y + y + .5, 1.2), `burial spot ${x},${y}`);
}
{ // homes: a lot each, the pictures of two neighbours never cross, a door and a yard gate each
  const H = D.BUILDINGS.filter(b => b.house !== undefined), AT = require('../public/assets/atlas.json'), wide = Math.max(...D.HOME_LV.map(l => AT.sprites[l.spr][2] / AT.tile));
  ok(H.length === 38 && H.every((b, i) => b.house === i), '38 homes, in the order the saves know');
  H.forEach((a, i) => H.slice(i + 1).forEach(b => { if (Math.abs(a.y + a.h - b.y - b.h) < 1) assert.ok(Math.abs(a.x + a.w / 2 - b.x - b.w / 2) >= wide, `${a.id} / ${b.id} too close for a level 10 home`); }));
  for (const b of H) { const d = D.STATIONS.find(s => s.id === 'door_' + b.id), y = G['yardout' + b.house]; assert.ok(d.x === b.x + b.w / 2 && Math.hypot(d.x - y.x, d.y - y.y) < 1.5, b.id); }
  ok(true, `room for the widest home (${wide.toFixed(1)} tiles) on every lot`);
}
{ const T = require('./toxicplan'), n = require('./toxic'); for (const [x, y] of [[120, 72], [126, 70], [143, 68], [124, 76], [149, 75]]) assert.ok(T.onTrail(x, y) && !D.blocked(x + .5, y + .5), `trail ${x},${y}`); ok(!T.onTrail(138, 60) && T.onTrail(126, 60), 'the forest trail is open and nothing is rolled on it'); }
{ // 🌾 the farm map is gone (23 Dec, user-set): nothing points at it any more
  assert.ok(!area('farm') && !G.farm_in && !G.town_from_farm && !D.STATIONS.some(s => s.area === 'farm' || /^(coop|farmbuy|lot|gplot)$/.test(s.type)) && !D.FISH.river, 'farm');
  assert.ok(D.STATIONS.filter(s => s.type === 'gate').every(s => G[s.to]), 'every gate leads somewhere');
  const bites = new Set(Object.values(D.FISH).flat().map(r => r[0])); const lost = Object.keys(D.ITEMS).filter(id => D.ITEMS[id].kind === 'fish' && !D.ITEMS[id].set && !bites.has(id)); assert.deepStrictEqual(lost, []); ok(true, 'no farm left, every gate leads somewhere, every fish bites somewhere');
}
{ // 🛖 the village on the water: shut, every later stand can be reached, and a deck that is not mended yet closes only what lies behind it
  const S = require('./seaplan'), A = area('sea'), g = G.sea_in, spots = Object.entries(S.SPOTS).flatMap(([k, v]) => (Array.isArray(v[0]) ? v : [v]).map(q => [k, q]));
  assert.ok(!A.open && !D.STATIONS.some(s => s.area !== 'sea' && s.to === 'sea_in'), 'the village is shut: no way in from the town');
  const near = flood(A, half(g.x), half(g.y)); for (const [k, [x, y]] of spots) assert.ok(near(x, y, .8), 'sea spot ' + k);
  const shutOff = k => { const was = []; for (const [a, b, c, d] of S.DECKS[k]) for (let y = b; y <= d; y++) for (let x = a; x <= c; x++) { was.push([A.x + x, A.y + y, D.TILES[A.y + y][A.x + x]]); D.setTile(A.x + x, A.y + y, 'w'); }
    const n = flood(A, half(g.x), half(g.y)), r = [...new Set(spots.filter(([, [x, y]]) => !n(x, y, .8)).map(q => q[0]))].sort().join(); for (const t of was) D.setTile(...t); return r; };
  assert.deepStrictEqual(Object.fromEntries(S.STAGES.map(([k]) => [k, shutOff(k)])), { bridge: 'homes', market: 'boats,fish', west: 'homes', pens: '', shut: 'shut' });
  ok(true, 'the village on the water: shut, all its stands reachable, each repair opens its own part');
}
