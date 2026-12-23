'use strict';
// loading screen: the worker (public/loadwalk.js) driven like the page does, on a made-up clock and canvas
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert/strict'), rd = f => fs.readFileSync(path.join(__dirname, '../public', f), 'utf8');
const F = vm.runInNewContext(rd('loadscr.js').match(/window\.LTFOLK = (\{[\s\S]*?\});/)[0].replace('window.LTFOLK = ', '(').replace(/;$/, ')'));
const canvas = () => { const seen = [], c = { width: 0, height: 0, seen }, g = new Proxy({}, { get: (o, k) => k in o ? o[k] : (...a) => { if (k === 'translate') seen.push(a[0]); if (k === 'clearRect') seen.length = 0; }, set: (o, k, v) => { o[k] = v; return true; } }); c.getContext = () => g; return c; };
const meta = JSON.parse(rd('assets/login/cat.json')), wait = () => new Promise(r => setImmediate(r));
async function stage(still) {
  let T = 1000, next = null; const out = [], w = { requestAnimationFrame: f => { next = f; }, postMessage: m => out.push(m) }, cv = canvas(), lv = canvas(), pic = { close() { } };
  vm.runInNewContext(rd('loadwalk.js'), { self: w, performance: { now: () => T }, fetch: async u => ({ blob: async () => u, json: async () => meta }), createImageBitmap: async () => pic, setTimeout });
  const say = d => w.onmessage({ data: d }), run = async (ms, dt = 16) => { for (const end = T + ms; T < end;) { T += dt; const f = next; next = null; f?.(T); } await wait(); };
  say({ F, still, cv, lv }); say({ open: { W: 390, H: 156, w: 390, h: 844, dpr: 1, x0: 20, x1: 300 } }); for (let i = 0; i < 6; i++) await wait();
  return { say, run, out, cv, lv, S: 156 / 1.6, cat: () => cv.seen.at(-1), alive: () => !!next };
}
(async () => {
  let s = await stage(false); assert.ok(s.out[0].say >= 0 && s.out[0].say < F.says.length, 'somebody has the word at once');
  const at = p => 20 + (300 - s.S * .24 - 20) * p; s.say({ p: .5 }); await s.run(6000);
  assert.ok(Math.abs(s.cat() - at(.5)) < 2, `the cat stands at the end of the fill (${s.cat()} / ${at(.5)})`); assert.ok(s.cv.seen.length > 2, 'people have come in behind it'); assert.ok(s.cv.seen.every(x => x < s.cat() + 1), 'nobody is ahead of the cat');
  console.log('ok   the line follows the bar');
  s.out.length = 0; s.say({ tap: s.cat() }); assert.deepEqual(JSON.parse(JSON.stringify(s.out)), [{ snd: ['pet', 'cat'] }]); s.out.length = 0; s.say({ tap: s.cv.seen.at(-2) }); assert.ok(s.out.some(o => o.say >= 0) && s.out.some(o => o.snd?.[0] === 'pop')); s.out.length = 0; s.say({ tap: 385 }); assert.equal(s.out.length, 0);
  console.log('ok   a tap reaches the one under the finger');
  s.say({ p: 1 }); await s.run(2500, 250); assert.ok(Math.abs(s.cat() - at(1)) < 2); assert.equal(s.out.filter(o => o.say === -1).length, 1); assert.equal(s.out.filter(o => o.snd?.[0] === 'ding').length, 1);
  console.log('ok   at 100% everybody is there and it rings once, also on a phone that draws 4 times a second');
  s.say({ off: 1 }); await s.run(100); assert.equal(s.cv.width * s.lv.width, 1); assert.ok(!s.alive()); s.say({ open: { W: 844, H: 106, w: 844, h: 390, dpr: 2, x0: 30, x1: 740 } }); await wait(); assert.equal(s.cv.width, 1688); assert.ok(s.alive());
  console.log('ok   closed = memory freed and no more drawing, and it opens again');
  s = await stage(true); s.say({ p: .5 }); await s.run(200); assert.ok(Math.abs(s.cat() - (20 + (300 - s.S * .24 - 20) * .5)) < 1); console.log('ok   reduced motion: they just stand in their places');
})().catch(e => { console.error('not ok', e.message); process.exit(1); });
