'use strict';
// 🗺️ the town plan: every door, counter and bench can be walked to, no building stands on another, nothing the save files point at moved in the list
const assert = require('assert'), D = require('./data'), P = require('./townplan');
const ok = (c, m) => { assert.ok(c, m); console.log('ok  ', m); };
const W = 110, H = 125, town = D.STATIONS.filter(s => s.area === 'town' && s.x < W && s.y < H), key = (x, y) => x * 2 + y * 2 * 1000;
// flood from the square in half-tile steps
const seen = new Set([key(50, 36.5)]), q = [[50, 36.5]];
while (q.length) { const [x, y] = q.pop(); for (const [X, Y] of [[x + .5, y], [x - .5, y], [x, y + .5], [x, y - .5]]) if (X > 0 && Y > 0 && X < W && Y < H && !seen.has(key(X, Y)) && !D.blocked(X, Y)) { seen.add(key(X, Y)); q.push([X, Y]); } }
const near = (x, y, r) => { for (let Y = Math.ceil((y - r) * 2) / 2; Y <= y + r; Y += .5) for (let X = Math.ceil((x - r) * 2) / 2; X <= x + r; X += .5) if (Math.hypot(X - x, Y - y) <= r && seen.has(key(X, Y))) return true; return false; };
const R = D.RANCH, inRanch = s => s.x >= R.x0 && s.x <= R.x1 + 1 && s.y >= R.y0 && s.y <= R.y1 + 1;   // its gate starts shut
const far = town.filter(s => !inRanch(s) && !near(s.x, s.y, Math.min(s.r || 1, 1.6) * .95)).map(s => s.id);
ok(!far.length, `every spot in town can be reached on foot (${town.length})${far.length ? ' · not: ' + far : ''}`);
const B = D.BUILDINGS.filter(b => (!b.area || b.area === 'town') && b.x < W && b.y < H), over = [];
B.forEach((a, i) => B.slice(i + 1).forEach(b => { if (a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h) over.push(a.id + '/' + b.id); }));
ok(!over.length, `no building stands on another (${B.length}) ${over}`);
// pictures: side by side in a street they may not cover a neighbour's door
const AT = require('../public/assets/atlas.json'), span = b => { const w = AT.sprites[b.sprite][2] / AT.tile * (b.sc || 1), c = b.x + b.w / 2; return [c - w / 2, c + w / 2]; };
B.forEach((a, i) => B.slice(i + 1).forEach(b => { if (Math.abs(a.y + a.h - b.y - b.h) < .1) { const p = span(a), s = span(b); assert.ok(p[0] >= s[1] - .3 || s[0] >= p[1] - .3, `${a.id} and ${b.id} cover each other`); } }));
ok(true, 'neighbours in a street do not cover each other');
for (const id of Object.keys(P.LOTS)) { const b = D.BUILDINGS.find(q => q.id === id), [cx, front, sc] = P.LOTS[id]; assert.ok(b && b.x + b.w / 2 === cx && b.y + b.h === front && b.sc === sc, id + ' stands on its lot'); }
ok(true, `${Object.keys(P.LOTS).length} buildings stand on their lots`);
for (const r of D.ROOMS) if (r.outside && r.outside.x < W && r.outside.y < H) assert.ok(!D.blocked(r.outside.x, r.outside.y) && near(r.outside.x, r.outside.y, .8), 'step out of ' + r.id);
ok(true, 'stepping out of every room lands on free ground');
{ const g = D.GATES.town_from_temple, t = D.STATIONS.find(s => s.id === 'gate_temple'); ok(!D.blocked(g.x, g.y) && near(g.x, g.y, .6) && near(t.x, t.y, 1) && t.facade.w === P.WAT.w, 'the temple gate: in and out are free'); }
ok(D.STATIONS.find(s => s.id === 'fishclub2')?.type === 'fishclub' && near(D.STATIONS.find(s => s.id === 'fishclub2').x, D.STATIONS.find(s => s.id === 'fishclub2').y, 1.2), 'the second fish shop has a counter');
// sponsored benches are saved by their place in this list (server/index.js SPON): same benches, same order as before the plan
{ const L = []; for (const s of D.STATIONS.filter(s => s.area === 'town' && s.label === 'ม้านั่ง')) if (!L.find(b => Math.abs(b.y - s.y) < .3 && Math.abs(b.x - s.x) < 1.4)) L.push(s);
  ok(L.length >= 12, `sponsor benches: ${L.length} pairs, the first 12 are sold`); for (const s of L.slice(0, 12)) assert.ok(near(s.x, s.y, 1.5), 'bench ' + s.id); }
ok(!D.PROPS.some(p => /^(foodtruck|icecream|cartstall|b_cafe2_f)$/.test(p.s) && p.x < 60 && p.y > 90), 'no food trucks or carts in the fun park (user 21 Dec)');
{ const n = D.NB_SPAWN, g = D.STATIONS.find(s => s.id === 'guide'), j = D.STATIONS.find(s => s.id === 'staff_beggar'), d = Math.hypot(n.x - g.x, n.y - g.y);   // 🐣 user 22 Dec: newcomers start on the square
  ok(!D.blocked(n.x, n.y) && near(n.x, n.y, .8) && D.TILES[n.y | 0][n.x | 0] === 'k' && d > g.r && d < 4 && near(j.x, j.y, 1.2), 'newcomers start on the paving of the square, พี่ฟ้า beside them, and can walk to ลุงจุก');
  ok(!D.blocked(D.LAKE_EDGE.x, D.LAKE_EDGE.y) && near(D.LAKE_EDGE.x, D.LAKE_EDGE.y, .8), "the lake's edge (out of the haunted house) is free"); }
// 🏗️ what the town built together (saved as finished) must have free ground in every plan: the temple once stood on the memorial
for (const [id, p] of Object.entries(D.PROJ_PLACE)) {
  for (const [x0, y0, x1, y1] of p.solid || []) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) assert.ok(!D.blocked(x + .5, y + .5, .1), `${id}: something stands on its place (${x},${y})`);
  if (p.solid) assert.ok(near(p.cx, p.by, 2), id + ' can be walked to');   // (the bridge is reached from the piers)
}
ok(true, 'the four town projects stand on free ground');
{ const m = /const BUS99 = \{ x: ([\d.]+), y: ([\d.]+)/.exec(require('fs').readFileSync(__dirname + '/index.js', 'utf8')), s = D.STATIONS.find(q => q.id === 'bus_temple');
  ok(Math.hypot(m[1] - s.x, m[2] - s.y) < 3.5 && near(+m[1], +m[2], 1), "bus 99 stops at the temple's bus stop"); }
{ const has = new Set(D.TREES.map(t => t[0] + ',' + t[1])), L = []; for (let y = 0; y < D.H; y++) for (let x = 0; x < D.W; x++) if (D.TILES[y][x] === 'T' && !has.has(x + ',' + y)) L.push(x + ',' + y);
  ok(!L.length && near(6.5, 122.5, .6), `no unseen walls where a tree used to stand ${L.slice(0, 5)}`); }
