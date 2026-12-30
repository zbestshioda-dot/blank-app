'use strict';
const assert = require('node:assert/strict');
const src = require('./client_src').src();
// Exercise the game's cache and preload logic with inert canvas objects instead of rasterizing tiles.
const code = src.slice(src.indexOf('const GCH ='), src.indexOf('let bakeBuf ='))
  .replace(/function bakeStart[^]*?\n}\n/, "function bakeStart(A, cx, cy, key) { return { A, cx, cy, key, c: { width: 512, height: 512 }, g: {}, soft: new Set(), it: (function* () { for (let i = 0; i < 30; i++) { ROWS.n++; clock += 1; yield; } })() }; }\n")
  .replace(/function\* bakeRows[^]*?\n}[^\n]*\n/, '');
const simulate = new Function('IOS', `
  const window = {}, A = { id: 'town' }, ROWS = { n: 0 }, mainCtx = {}; let ctx = mainCtx, clock = 1e6; const performance = { now: () => clock }; let come = false; const bldImg = () => come;
  ${code}
  for (let i = 0; i < 5000; i++) {
    gBuilt = 0;
    groundChunk(A, i, 0);
    groundAhead(A, i, 0, i + 6, 4);
  }
  const wide = gCache.size;
  // walking on: what comes into view was painted before, a few rows a frame, never a whole piece ahead of time in one
  clearGroundCache(); let most = 0, late = 0; const view = (i, first) => { gBuilt = 0; for (let y = 0; y < 5; y++) for (let x = i; x < i + 3; x++) groundChunk(A, x, y); const n = ROWS.n; if (gBuilt && !first) late++; groundAhead(A, i, 0, i + 2, 4); if (!first) most = Math.max(most, ROWS.n - n); };
  for (let i = 0; i < 12; i++) for (let f = 0; f < 400; f++) view(i, !i && !f); for (let i = 11; i > 4; i--) for (let f = 0; f < 400; f++) view(i);
  const ahead = { most, late }; clearGroundCache(); for (let i = 4800; i < 5000; i++) { gBuilt = 0; groundChunk(A, i, 0); groundAhead(A, i, 0, i + 6, 4); }
  const kept = groundChunk(A, 4999, 0);
  for (let i = 0; i < 120; i++) {
    gBuilt = 0;
    groundChunk(A, 4999, 0);
    groundAhead(A, 4999, 0, 5000, 1);
  }
  const small = gCache.size, cells = gLast.size;
  const hit = groundChunk(A, 4999, 0) === kept;
  // a piece that was baked with a blurred stand-in: kept while the sharp picture is on its way, baked once more when it is in, then kept again
  const again = () => { gBuilt = 0; gRebakeT = -1e9; return groundChunk(A, 4999, 0); };
  SOFT.set([...gCache].find(e => e[1] === kept)[0], ['tree']);
  const waits = again() === kept; come = true; const sharp = again(), soft = waits && sharp !== kept && again() === sharp && !SOFT.size && gCache.size === small;
  let closed = 0;
  gCache.set('bitmap', { close() { closed++; } });
  clearGroundCache();
  return {ahead, wide, small, cells, hit, soft, closed, width: kept.width, remaining: gCache.size + gLast.size};
`);
for (const ios of [false, true]) {
  const result = simulate(ios);
  console.log('iOS', ios, 'wide', result.wide, 'small', result.small, 'cells', result.cells);
  const limit = ios ? 24 : 28;
  assert(result.ahead.most <= 3, 'a few rows a frame: ' + result.ahead.most); assert(result.ahead.late <= (ios ? 1 : 0), 'nothing is painted in a hurry (an iPhone keeps less: one piece when you turn round)'); delete result.ahead;
  assert.deepEqual(result, {wide: ios ? 50 : 65, small: limit, cells: limit, hit: true, soft: true, closed: 1, width: 0, remaining: 0});
}
