'use strict';
// node server/decor.test.js — the look-only town dressing never changes how the game plays
const assert = require('node:assert/strict');
const T = (name, fn) => { try { fn(); console.log('ok  ', name); } catch (e) { console.log('FAIL', name, '\n', e.message); process.exitCode = 1; } };
const before = JSON.stringify(require('./data.js').TILES);
const D = require('./data.js'), { WALK } = require('./decor');
T('server tiles stay as they were', () => assert.equal(JSON.stringify(D.TILES), before));
T('look only repaints plain grass with walkable ground', () => { const L = D.DECOR.look; for (let i = 0; i < L.length; i += 3) { assert.equal(D.TILES[L[i + 1]][L[i]], '.'); assert.ok(WALK.has(L[i + 2])); } });
T('decorations are separate from the server props and keep off every station', () => {
  assert.ok(!D.PROPS.some(p => D.DECOR.props.includes(p)));
  for (const p of D.DECOR.props) assert.ok(!D.STATIONS.some(s => s.x > 0 && s.area && Math.hypot(s.x - p.x, s.y - p.y) < .9), p.s + ' ' + p.x + ',' + p.y);
});
