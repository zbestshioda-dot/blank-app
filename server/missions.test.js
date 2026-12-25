'use strict';
// node server/missions.test.js — every named mission place must be reachable on foot from the town spawn
// (a place behind a fence = the arrow points there but the step never completes; the server snaps it, this test catches new ones)
const assert = require('node:assert/strict');
const D = require('./data'), MIS = require('./missions');
const ST = Object.fromEntries(D.STATIONS.map(s => [s.id, s])), A = D.AREAS.find(r => r.id === 'town');
const sx = Math.floor(D.SPAWN.x), sy = Math.floor(D.SPAWN.y), seen = new Set([sy * 4096 + sx]), q = [[sx, sy]];
for (let i = 0; i < q.length; i++) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
  const x = q[i][0] + dx, y = q[i][1] + dy, k = y * 4096 + x;
  if (x <= A.x || y <= A.y || x >= A.x + A.w - 1 || y >= A.y + A.h - 1 || seen.has(k) || D.blocked(x + .5, y + .5)) continue;
  seen.add(k); q.push([x, y]);
}
const far = [];
for (const [p, id] of Object.entries(MIS.PLACES)) {
  const st = ST[id]; if (!st) { far.push(`${p}: no station ${id}`); continue; }
  const d = Math.min(...q.map(([x, y]) => Math.hypot(x + .5 - st.x, y + .5 - st.y)));
  if (d > 4) far.push(`${p} (${id}) nearest walkable ${d.toFixed(1)} tiles away`);
}
try { assert.deepEqual(far, []); console.log('ok   every mission place has walkable ground within 4 tiles'); }
catch { console.log('FAIL mission places out of reach:\n ', far.join('\n  ')); process.exitCode = 1; }
{ const { insideTarget } = require('./missions'); const assert = require('assert');
  assert.ok(insideTarget({ k: 'go', x: 8, y: 45.6 }, { x: 8.5, y: 46.4 }), 'inside the building = there');
  assert.ok(!insideTarget({ k: 'go', x: 50, y: 45 }, { x: 8.5, y: 46.4 }), 'other building');
  assert.ok(!insideTarget({ k: 'find', x: 8, y: 45.6 }, { x: 8.5, y: 46.4 }), 'only go steps');
  assert.ok(!insideTarget({ k: 'go', x: 8, y: 45.6 }, null), 'outdoors');
  console.log('ok   go step done when already inside the target building'); }
{ const { M, PLACES } = require('./missions'), bad = [];   // playtest 22 Dec: 6-12 missions repeat within the hour; two answers = a coin flip
  for (const [c, L] of Object.entries(M)) {
    if (L.length < 20) bad.push(`${c}: only ${L.length} missions`); if (new Set(L.map(m => m[0])).size < L.length) bad.push(`${c}: same title twice`);
    for (const m of L) for (const s of m[3]) {
      if (!['near', 'far', 'here'].includes(s[1]) && !PLACES[s[1]]) bad.push(`${m[0]}: no place ${s[1]}`); if (s[0] === 'escort' && !PLACES[s[2]]) bad.push(`${m[0]}: no place ${s[2]}`);
      if (s[0] === 'talk' && (s[4].length < 3 || new Set(s[4]).size < s[4].length || !s[4][s[5]])) bad.push(`${m[0]}: answers of "${s[3]}"`);
    }
  }
  assert.deepEqual(bad, []); console.log('ok   20+ missions per career, 3 answers per question, every place known'); }
{ const D = require('./data'), { spotAt, PLACES, WALK_IN } = require('./missions'), tiles = []; for (let y = 0; y < 12; y++) for (let x = 44; x < 57; x++) if (!D.blocked(x + .5, y + .5)) tiles.push([x, y]);
  const g = D.STATIONS.find(s => s.id === PLACES.housing), [x, y] = spotAt(g, tiles); assert.ok(WALK_IN.includes(g.id)); assert.ok(Math.hypot(x - g.x, y - g.y) >= 2.8 && Math.hypot(x - g.x, y - g.y) < 4 && Math.abs(x - g.x) < 1 && y > g.y, `the village gate's people stand before it, not in it: ${x},${y}`);
  assert.deepEqual(spotAt({ id: 'door_x', x: 50, y: 6 }, tiles), [50, 6], 'an ordinary place stays where it is'); assert.deepEqual(spotAt({ id: 'r', x: 50, y: 6 }, [[60, 6]]), [60.5, 6.5]);
  const page = require('fs').readFileSync(__dirname + '/../public/mainloop.js', 'utf8'); for (const p of Object.values(PLACES)) if (new RegExp('[|(]' + p + '\\$').test(page)) assert.ok(WALK_IN.includes(p), p + ' takes you through as you walk in');
  console.log('ok   mission people stand clear of a walk-in gate', x, y); }
