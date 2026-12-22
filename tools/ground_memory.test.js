'use strict';
const assert = require('node:assert/strict');
const src = require('node:fs').readFileSync(require.resolve('../public/maptiles.js'), 'utf8');
// Exercise the game's cache and preload logic with inert canvas objects instead of rasterizing tiles.
const code = src.slice(src.indexOf('const GCH ='), src.indexOf('let bakeBuf ='))
  .replace(/  const GD = DPR_LOW[^]*?  if \(oc\) \{ gCache.delete/, '  c = { width: 512, height: 512 }; if (oc) { gCache.delete');
const simulate = new Function('IOS', `
  const window = {}, A = { id: 'town' }; let come = false; const bldImg = () => come;
  ${code}
  for (let i = 0; i < 5000; i++) {
    gBuilt = 0;
    groundChunk(A, i, 0);
    groundAhead(A, i, 0, i + 6, 4);
  }
  const wide = gCache.size;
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
  return {wide, small, cells, hit, soft, closed, width: kept.width, remaining: gCache.size + gLast.size};
`);
for (const ios of [false, true]) {
  const result = simulate(ios);
  console.log('iOS', ios, 'wide', result.wide, 'small', result.small, 'cells', result.cells);
  const limit = ios ? 24 : 28;
  assert.deepEqual(result, {wide: 50, small: limit, cells: limit, hit: true, soft: true, closed: 1, width: 0, remaining: 0});
}
