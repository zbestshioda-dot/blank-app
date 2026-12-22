'use strict';
// 🐾 node tools/petfollow.test.js: where a pet keeps when its owner walks, drives, parks and flies (public/missions.js stepPets)
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const src = fs.readFileSync(path.join(__dirname, '../public/missions.js'), 'utf8'), a = src.indexOf('// 🚗 how far behind'), b = src.indexOf('const vis0 = q =>'); assert(a > 0 && b > a, 'the pet part is where it was');
let now = 1000, walls = () => false, pool = () => false;
const P = new Map(), PETST = new Map(), T = 48;
const ctx = vm.createContext({ P, PETST, performance: { now: () => now }, Math, Set, Map, areaOf: () => ({ id: 'town' }), roomOf: () => null, nearPoolW: (x, y) => pool(x, y), petOnBike: () => false, eerPet: () => false, petPlay() { }, vis0: () => false,
  petDist: (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]), FX: { play() { }, float() { }, burst() { } }, PET_VOICE: {}, myId: 1, blockedAt: (x, y) => walls(x, y), VEH_SCALE: {}, atlas: { tile: T }, vehSpr: k => k === 'car' ? [0, 0, 139, 44] : k === 'heli' ? [0, 0, 192, 77] : null,
  G: { pool: { x0: 0, y1: 0 }, shop: { vehicles: { car: { kind: 'car' }, heli: { kind: 'heli', fly: 1 } } } } });
vm.runInContext(src.slice(a, b) + ';this.step=stepPets', ctx);
const own = o => { P.clear(); PETST.clear(); const p = { id: 1, pt: 'cat', x: 20, y: 20, rx: 20, ry: 20, ...o }; P.set(1, p); return p; };
const run = (p, s, vx = 0, vy = 0) => { for (let i = 0; i < s * 60; i++) { p.rx += vx / 60; p.ry += vy / 60; p.x = p.rx; p.y = p.ry; now += 1000 / 60; ctx.step(1 / 60); } return PETST.get(1); };
const half = 139 / T / 2, off = (p, q) => Math.abs(q.x - p.rx) > half + .35 || Math.abs(q.y - p.ry) > 1.45;   // not on the car
let p = own({}), q = run(p, 2); assert(Math.hypot(q.x - 20, q.y - 20) > .6 && Math.hypot(q.x - 20, q.y - 20) < 1.1, 'on foot: close by');
q = run(p, 3, -3); q = run(p, 1.5); assert(Math.abs(q.x - p.rx - 1) < .1 && !q.up, 'on foot: a tile behind, on the ground');
p = own({ veh: 'car' }); q = run(p, 2); assert(off(p, q), 'parked: beside the car, not on its door');
for (const [vx, vy] of [[-6, 0], [6, 0], [0, 6], [0, -6]]) { q = run(p, 2, vx, vy); assert(off(p, q), 'driving: never on the car'); assert(Math.hypot(q.x - p.rx, q.y - p.ry) < 3.6, 'driving: keeps up'); q = run(p, 1.5); assert(off(p, q), 'stopped: beside or behind it'); }
q = run(p, 1.5, -5); q = run(p, .25, 0, -5); q = run(p, 2); assert(off(p, q), 'stopped right after a corner');
p = own({ veh: 'car' }); walls = x => x < 19; q = run(p, 2); assert(q.x > 21 && off(p, q), 'a wall on its side: goes round to the other'); walls = () => true; p = own({ veh: 'car' }); q = run(p, 1); assert(Math.abs(q.x - 20) < 1, 'walls on both sides: stays'); walls = () => false;
p = own({ fl: 1 }); q = run(p, 2); assert(Math.abs(q.up - .8) < .02, 'flies along'); pool = x => x < 18; q = run(p, 2, -3); assert(q.x < 18, 'over the pool too'); pool = () => false; p.fl = 0; q = run(p, 2); assert.strictEqual(q.up, 0, 'and lands');
p = own({ veh: 'heli' }); q = run(p, 2); assert(Math.abs(q.up - 1.2) < .02 && Math.abs(q.x - 20) > 2, 'beside the helicopter');
console.log('ok   pets keep off the car and fly along');
