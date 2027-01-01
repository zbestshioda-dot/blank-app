'use strict';
// 🐢 the login page of a first visit stays small: the town's big pictures and the music wait for the first touch (late / lateImg in game.js); every way into the town opens the gate
const assert = require('assert'), src = require('./client_src.js').src();
for (const f of ['assets/icons.webp', 'assets/emotes.webp', 'assets/ev_dist.webp', 'assets/pchar/hairs.webp']) { const i = src.indexOf(`'${f}`) < 0 ? src.indexOf('`' + f) : src.indexOf(`'${f}`); assert(i > 0 && /lateImg\([^;]{0,60}$/.test(src.slice(0, i)), f + ' waits'); }
assert(/late\(\(\) => \{ if \(HALF_ATLAS\) plain\(\)/.test(src), 'the atlas waits'); assert(/BGM\.loading\[k\] \|\| !LATE\.on/.test(src), 'the music waits');
assert(/if \(on\) lateGo\(\)/.test(src) && /case 'init': lateGo\(\)/.test(src), 'the loading screen and the town open the gate');
const part = src.slice(src.indexOf('const LATE ='), src.indexOf("once: true });", src.indexOf('const LATE =')) + 14), ev = {};
const run = (has, hash = '') => new Function('localStorage', 'location', 'addEventListener', 'window', part + '; return { LATE, late, lateGo, lateImg };')({ getItem: () => has }, { hash }, (e, f) => { ev[e] = f; }, {});
let n = 0, L = run(null); L.late(() => n++); assert.strictEqual(n, 0); ev.pointerdown(); ev.keydown(); assert.strictEqual(n, 1); L.late(() => n++); assert.strictEqual(n, 2);
L = run('{}'); L.late(() => n++); assert.strictEqual(n, 3, 'played before: at once'); L = run(null, '#gcred=x'); L.late(() => n++); assert.strictEqual(n, 4, 'back from Google: at once');
// 🚀 first entry: small sheet first, the sharper one only inside the town; once it was here it is used at once; an iPhone never holds both
const at = src.slice(src.indexOf('const seen = put =>'), src.indexOf('const timer = setTimeout(rescue, 6500);'));
const open = (ios, kept) => { const im = {}, st = { lt_atl: kept }, w = { im, st, res: 0 }; w.stop = new Function('IOS', 'localStorage', 'url', 'rescue', 'performance', 'setInterval', 'clearInterval', 'im', 'keepPix', 'W', `let atlasImg = null, me = null; const LD = { on: true }; W.town = () => { atlasImg = { getContext() {}, width: 9 }; me = {}; W.old = atlasImg; }; W.up = () => { LD.on = false; }; W.cur = () => atlasImg; ${at}; return 1;`)(ios, { getItem: k => st[k] ?? null, setItem: (k, v) => { st[k] = v; } }, 'U', () => w.res++, { now: () => 0 }, f => { w.tick = f; return 1; }, () => { w.tick = null; }, im, () => { }, w); return w; };
let w = open(false); assert(w.res === 1 && !w.stop); w.town(); w.tick(); assert(!w.im.src, 'not behind the loading bar'); w.up(); w.tick(); assert.strictEqual(w.im.src, 'U'); assert(!w.tick); w.im.onload(); assert(w.cur() === w.im && w.old.width === 0 && w.st.lt_atl === 'U');
assert(open(false, 'U').stop && open(true).stop && open(false, 'older').res === 1);
assert(/window\.lgKept = 1/.test(require('fs').readFileSync(__dirname + '/../public/gamepick.js', 'utf8')) && /window\.lgKept \|\| localStorage/.test(src), 'picking the town starts its pictures');
assert(/LATE\.on \|\| !\(atlasImg && chImg && PXI\.map\)/.test(src), 'music after the pictures'); assert(/dev: DEVID, z: UNZ/.test(src) && (require('fs').readFileSync(__dirname + '/../server/town_login.js', 'utf8').match(/bigSend\(a\.ws, \{\s+t: 'init'/g) || []).length === 2, 'the first message is packed');
console.log('ok   login page stays small');
