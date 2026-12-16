'use strict';
const assert = require('node:assert/strict');
const src = require('node:fs').readFileSync(require.resolve('../public/mainloop.js'), 'utf8');
// Run the real frame gate without drawing, network or player state.
const gate = src.slice(src.indexOf('let frameT'), src.indexOf('  dlgTick();'));
function clock() {
  return new Function(`
    const performance = { now: () => 0 }, requestAnimationFrame = () => {}, placeBan = () => {};
    let lastInput = 0, joy = false, FPS_CAP, ECO, DPR_LOW, AUTO30, cvNew;
    ${gate}
      return frameT;
    }
    return (t, cap, eco = false, low = false, resize = false, idle = false) => {
      performance.now = () => idle ? 2000 : 0;
      FPS_CAP = cap; ECO = eco; AUTO30 = low; cvNew = resize;
      return frame(t);
    };
  `)();
}
function rate(hz, ...options) {
  const tick = clock();
  let frames = 0;
  for (let i = 0; i < hz * 10; i++) {
    if (tick(1000 + i * 1000 / hz, ...options) !== undefined) frames++;
  }
  return frames / 10;
}
const rates = [60, 75, 90, 120, 144].map(hz => [hz, rate(hz, 60), rate(hz, 30)]);
console.log('Hz / target 60 / target 30', rates);
for (const [hz, full, half] of rates) assert.deepEqual([full, half], [60, 30], String(hz));
assert.equal(rate(120, 0), 120);
assert.equal(rate(90, 0, true), 60);
assert.equal(rate(90, 0, true, true), 30);
assert.equal(rate(90, 60, true, true), 60);
const tick = clock();
assert.equal(tick(1000, 30), 1000);
assert.equal(tick(1008, 30), undefined);
assert.equal(tick(1009, 30, false, false, true), 1009);
assert.equal(tick(2000, 30), 2000);
assert.equal(tick(2008, 30), undefined);
assert.equal(tick(2017, 60), 2017);
assert.equal(rate(120, 0, true, false, false, true), 30);
assert.equal(rate(120, 60, true, false, false, true), 60);
