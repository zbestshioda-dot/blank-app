'use strict';
// node server/town_hours.test.js — closing time: who goes out, who finishes first, where somebody wakes
const assert = require('assert'), D = require('./data');
let h = 23.1; const said = [], online = new Map(), K = D.ROOMS.find(r => r.rk === 'kitchen'), B = D.ROOMS.find(r => r.rk === 'bar');
const T = require('./town_hours')({ hourNow: () => h, isAdmin: a => !!a.adm, nightPass: a => !!a.fresh, online, teleport: (a, x, y) => { a.x = x; a.y = y; }, toast: (a, m) => said.push([a.n, m]) });
const man = (n, o = {}) => { const a = { n, x: K.spawn.x, y: K.spawn.y, ...o }; online.set(n, a); return a; }, inside = a => D.roomAt(a.x, a.y) === K;
const plain = man('plain'), chef = man('chef', { shf: {} }), cook = man('cook', { cook: {} }), fresh = man('fresh', { fresh: 1 }), adm = man('adm', { adm: 1, god: { doors: 1 } }), bar = man('bar', { x: B.spawn.x, y: B.spawn.y });
T.hoursTick(h, () => false); assert(inside(plain), 'nothing happens between the hours');
T.hoursTick(h, x => x === 23); assert(!inside(plain) && inside(chef) && inside(cook) && inside(fresh) && inside(adm)); assert.strictEqual(D.roomAt(bar.x, bar.y), B); assert.match(said[0][1], /23:00.*05:00/); console.log('ok   23:00: out, but a shift or a dish is finished first');
chef.shf = null; T.hoursTick(h, () => false); assert(!inside(chef) && inside(cook)); console.log('ok   the shift is over: out too, no second one in a closed kitchen');
h = 6; cook.cook = null; T.hoursTick(h, () => false); assert(inside(cook) && !cook.over); console.log('ok   open again meanwhile: stays');
h = 1; const late = { x: K.spawn.x, y: K.spawn.y }; T.wakeOut(late); assert(!inside(late)); const f = { x: K.spawn.x, y: K.spawn.y, fresh: 1 }; T.wakeOut(f); assert(inside(f)); const s = { x: K.spawn.x, y: K.spawn.y, shf: {} }; T.wakeOut(s); assert(inside(s));
h = 12; const day = { x: K.spawn.x, y: K.spawn.y }; T.wakeOut(day); assert(inside(day)); console.log('ok   login in a closed shop: in front of it; by day where you were');
