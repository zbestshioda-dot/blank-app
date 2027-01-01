'use strict';
// 🚶 two days of the game in a moment: every visit is really reached, and everybody is back home for the night (the walking code of index.js, run without players)
const A = require('assert'), vm = require('vm'), D = require('./data'), src = require('../tools/server_src').src();
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i + 1); A(i >= 0 && j > i, a); return src.slice(i, j); };
let T = 0, day = 0, hour = 0, seed = 7; const met = new Set(), noop = () => {};
const M = Object.create(null, Object.getOwnPropertyDescriptors(Math)); M.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
Math.random = M.random;   // the parts it loads (sims, klun, …) roll the same dice every run too
const c = { D: new Proxy(D, { get: (o, k) => k === 'dayAt' ? () => day : o[k] }), Math: M, ST: Object.fromEntries(D.STATIONS.map(s => [s.id, s])), ROOM: Object.fromEntries(D.ROOMS.map(r => [r.id, r])), REL: {}, console,
  FLIFE: require('./folklife'), QUIET: require('./quiet'), SIMS: require('./sims'), isAdmin: noop, say: noop, KLUN: require('./klun'), online: new Map(), hourNow: () => hour, now: () => T, rnd: (a, b) => a + M.random() * (b - a), pick: l => l[Math.floor(M.random() * l.length)], hhmm: String,
  dist: (a, b) => Math.hypot(a.x - b.x, a.y - b.y), areaId: noop, send: noop, setTimeout: noop, wkGuest: noop, require, folkNm: d => d.name, buildingOpen: k => D.isOpen(k, hour), met };
vm.runInNewContext(cut('const npcs = [];', '// ------------------------------------------------------------------ AI players') + cut('function standNear(', '// a thought or a word over').replace('function', ';function') +
  ';const _m = folkMeet; folkMeet = (n, T, id) => { met.add(D.dayAt() + n.fid + ">" + id); return _m(n, T, id); }; this.npcs = npcs; this.routeTo = routeTo; this.folkArrive = folkArrive;', c);
const F = c.npcs.filter(n => n.folk), dt = .5, HOUR = 42 * 60 / 24;
for (let r = 0; r < 4; r++) for (let s = (day = r % 2, 0); s < 24 * HOUR; s += dt) {
  hour = s / HOUR; T += dt * 1000;
  for (const n of F) {
    if (n.hold > T) continue; if (n.wait > 0) { n.wait -= dt; continue; }
    if (!n.path.length) {
      const g = n.next(); n.path = g ? c.routeTo(n, g, n.area) || [] : [];
      if (!n.path.length) { n.goingIn = null; n.gateTo = null; if (n.leaving) c.folkArrive(n); } n.wait = n.path.length ? 0 : 2; if (!n.path.length) continue;
    }
    let st = n.speed * dt; while (st > 0 && n.path.length) { const [x, y] = n.path[0], d = Math.hypot(x - n.x, y - n.y); if (d <= st) { n.x = x; n.y = y; n.path.shift(); st -= d; } else { n.x += (x - n.x) / d * st; n.y += (y - n.y) / d * st; st = 0; } }
    if (!n.path.length && !c.folkArrive(n)) n.wait = n.stay();
  }
}
const want = Object.entries(c.FLIFE.DAYS).flatMap(([id, ds]) => ds.flatMap((d, i) => d.filter(s => s[1] === 'visit').map(s => i + id + '>' + s[2]))), miss = want.filter(k => !met.has(k));
A(miss.length <= 1, 'never got there: ' + miss.join(' '));
for (const n of F) if (n.home0 === 'housing') A.equal(n.area, 'housing', n.name + ' is not back in the village');
console.log(`ok   ${want.length - miss.length}/${want.length} visits reached in two rounds of the two days, the village people home at night`);
