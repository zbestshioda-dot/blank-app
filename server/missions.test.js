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
