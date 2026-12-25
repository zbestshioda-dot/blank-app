'use strict';
// 🐢 the login page of a first visit stays small: the town's big pictures and the music wait for the first touch (late / lateImg in game.js); every way into the town opens the gate
const assert = require('assert'), src = require('./client_src.js').src();
for (const f of ['assets/icons.webp', 'assets/emotes.webp', 'assets/ev_dist.webp', 'assets/pchar/hairs.webp']) { const i = src.indexOf(`'${f}`) < 0 ? src.indexOf('`' + f) : src.indexOf(`'${f}`); assert(i > 0 && /lateImg\([^;]{0,60}$/.test(src.slice(0, i)), f + ' waits'); }
assert(/late\(\(\) => \{ if \(HALF_ATLAS\) plain\(\)/.test(src), 'the atlas waits'); assert(/BGM\.loading\[k\] \|\| !LATE\.on/.test(src), 'the music waits');
assert(/if \(on\) lateGo\(\)/.test(src) && /case 'init': lateGo\(\)/.test(src), 'the loading screen and the town open the gate');
const part = src.slice(src.indexOf('const LATE ='), src.indexOf("once: true });", src.indexOf('const LATE =')) + 14), ev = {};
const run = (has, hash = '') => new Function('localStorage', 'location', 'addEventListener', part + '; return { LATE, late, lateGo, lateImg };')({ getItem: () => has }, { hash }, (e, f) => { ev[e] = f; });
let n = 0, L = run(null); L.late(() => n++); assert.strictEqual(n, 0); ev.pointerdown(); ev.keydown(); assert.strictEqual(n, 1); L.late(() => n++); assert.strictEqual(n, 2);
L = run('{}'); L.late(() => n++); assert.strictEqual(n, 3, 'played before: at once'); L = run(null, '#gcred=x'); L.late(() => n++); assert.strictEqual(n, 4, 'back from Google: at once');
console.log('ok   login page stays small');
