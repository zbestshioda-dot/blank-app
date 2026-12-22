'use strict';
const assert = require('node:assert/strict');
function extract(file, start, end) {
  const src = require('node:fs').readFileSync(require.resolve('../public/' + file + '.js'), 'utf8');
  return src.slice(src.indexOf(start), src.indexOf(end, src.indexOf(start)));
}
const { townTint, windowLight, shadow } = new Function(`
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
  const ctx = { save(){}, restore(){}, translate(){}, rotate(){} };
  const performance = { now: () => 100 }, hourNow = () => 12, nightAt = () => 0;
  let count = 0, drawArea;
  const TS = 40, FX_LOW = false, softShadow = () => count++;
  ${extract('drawing', 'function townTint(', 'function draw(t)')}
  ${extract('traffic', 'function windowLight(', 'function drawLights(')}
  ${extract('shadows', 'let SUNV =', 'function drawMayorFx(')}
  return { townTint, windowLight, shadow(kind) {
    drawArea = { kind }; sunShadow(0, 0, 60, 10); return count;
  }};
`)();
assert.equal(townTint(.48, 19), 'rgba(8,12,48,0.384)');
assert.notEqual(townTint(.2, 6), townTint(.2, 18));
assert.equal(windowLight(23, .5), 1);
assert.ok(Math.abs(windowLight(23.9, .5) - .5) < 1e-8);
assert.equal(windowLight(0, .5), 0);
assert.equal(windowLight(0, .9), 1);
assert.equal(windowLight(5, .9), 0);
assert.equal(windowLight(5.3, .9), 1);
assert.deepEqual(['town', 'room', 'town'].map(shadow), [1, 1, 2]);
console.log('ok twilight, window fades, indoor shadow transition');

// Record the actual plaza bulb positions without a browser.
const lights = new Function('now', 'ECO', 'FX_LOW', 'reduce', 'X', `
  const bulbs = [], performance = { now: () => now }, townMotion = { matches: reduce };
  const ctx = { save(){}, restore(){}, fillRect(x, y) { bulbs.push([x, y]); } };
  const TS = 32, VW = 800, VH = 800, G = { map: { buildings: [] } }, wd = {};
  const drawArea = { id: 'town' }, traffic = [], LP = { lamp: [], flo: [], big: [] };
  const lightProps = () => {}, glowAt = () => {}, glowImg = () => {}, hourNow = () => 22, parkLights = () => {}, nyLights = () => {};   // (parkLights: tested below)
  ${extract('traffic', 'function drawLights(', '\n}\n') + '\n}'}
  drawLights(X, -600, .5, 1);
  return bulbs;
`);
const plaza = (time, eco = false, low = false, reduce = false) => lights(time, eco, low, reduce, -1200);
const a = plaza(0), b = plaza(1200);
assert.equal(a.length, 40);
for (const [i, end] of [[0, 19], [20, 39]]) {
  assert.deepEqual(a[i], b[i]);
  assert.deepEqual(a[end], b[end]);
  assert.notEqual(a[i + 10][0], b[i + 10][0]);
}
for (const mode of [[true, false, false], [false, true, false], [false, false, true]]) {
  assert.deepEqual(plaza(0, ...mode), plaza(1200, ...mode));
}
assert.equal(lights(0, false, false, false, 0).length, 0);
console.log('ok plaza anchors, wind, ECO, low effects, reduced motion and offscreen culling');

// 🎡 the fun park's bulbs (amusement.js): drawn when the rides are on the screen, nothing when they are far away
const park = new Function('X', 'Y', 'only', `
  const bulbs = [], ctx = { fillRect(x, y) { bulbs.push([x, y]); } }, TS = 32, VW = 1200, VH = 800, clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
  const glowAt = () => {}, glowImg = () => {}, RIDE_IMG = () => true, rideBottom = s => s.cy + s.h / 2, rH = (n, w) => w * .8;
  const R = { ride_carousel: { cx: 11, cy: 100, h: 6 }, ride_ferris: { cx: 22, cy: 100, h: 8 }, ride_coaster: { cx: 36, cy: 100, h: 6 }, ride_pool: { cx: 12.5, cy: 113, w: 11, h: 6 }, ride_bumper: { cx: 26, cy: 112, w: 10, h: 6 } }, STN = id => !only || only === id ? R[id] : undefined, G = { football: { pitch: { x: 58, y: 104, w: 18, h: 10 }, deco: [['light', 55.6, 103.9]] } };
  ${extract('amusement', 'const RG = {', 'function coasterImgPt(')}
  ${extract('amusement', 'const PARK_BULB', 'function coasterPt(')}
  parkLights(.5, 0, true, X, Y); return bulbs;
`);
assert.ok(park(-10 * 32, -90 * 32).length >= 50);
assert.equal(park(-10 * 32, 0).length, 0);
{ const X = -10 * 32, Y = -100 * 32, at = park(X, Y, 'ride_bumper').map(([x, y]) => [(x + 1.5 - X) / 32, (y + 1.5 - Y) / 32]);   // the four lamps on the arena's corners
  assert.equal(at.length, 4); for (const [x, y] of at) assert.ok(Math.abs(Math.abs(x - 26) - 4.67) < .01 && y > 107 && y < 115); assert.equal(park(X, Y, 'ride_pool').length, 0); }
console.log('ok fun park bulbs');
