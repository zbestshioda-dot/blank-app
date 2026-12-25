'use strict';
const assert = require('assert'), C = require('./chase'), D = require('./data.js');
const ok = (x, y) => !D.blocked(x, y) && D.areaAt(x, y)?.id === 'town', dt = .1;
// a player on foot (3 tiles a second) runs straight at it; walls stop them as in the game
const go = (p, c, v) => { const an = Math.atan2(c.cy - p.y, c.cx - p.x), d = Math.min(v * dt, Math.hypot(c.cx - p.x, c.cy - p.y)); for (const k of [0, .5, -.5, 1, -1, 1.6, -1.6]) { const x = p.x + Math.cos(an + k) * d, y = p.y + Math.sin(an + k) * d; if (ok(x, y)) { p.x = x; p.y = y; return; } } };
const spots = []; for (let i = 0; spots.length < 60 && i < 9999; i++) { const A = D.AREAS.find(a => a.id === 'town'), x = A.x + 3 + Math.random() * (A.w - 6), y = A.y + 3 + Math.random() * (A.h - 6); if (ok(x, y) && ok(x + 1, y) && ok(x - 1, y) && ok(x, y + 1) && ok(x, y - 1) && ok(x + 3, y)) spots.push([x, y]); }
for (const kind of ['thief', 'animal']) {
  const T = []; let slips = 0;
  for (const [x, y] of spots) { const c = { cx: x + 3, cy: y }, p = { x, y }; let r = '', s = 0; for (; s < 60 && r !== 'catch'; s += dt) { go(p, c, 3); r = C.flee(c, p, kind, dt, s * 1000 + 1e6, ok); if (r === 'slip') slips++; assert(ok(c.cx, c.cy), 'never inside a wall'); } if (r === 'catch') T.push(s); }
  T.sort((a, b) => a - b); console.log(kind, 'caught', T.length, 'of', spots.length, 'median', T[T.length >> 1].toFixed(1), 's, slowest', T.at(-1).toFixed(1));
  assert(T.length >= spots.length * .93, 'nearly always caught on foot'); assert(T[T.length >> 1] > 3 && T[T.length >> 1] < 25, 'a chase, not a walk'); assert(slips >= T.length);
}
{ const c = { cx: 50, cy: 50 }, p = { x: 47, y: 50 }, any = () => true; let s = 0, r = ''; for (; s < 20 && r !== 'home'; s += dt) r = C.coax(c, p, dt, s * 1000 + 1e6, any); assert(r === 'home' && s < 8, 'stand still: it comes'); }
{ const c = { cx: 50, cy: 50 }, p = { x: 46, y: 50 }, any = () => true; let s = 0, r = '', shy = 0; for (; s < 40 && r !== 'home'; s += dt) { p.x += (c.cx - p.x > 0 ? 1 : -1) * .3; p.y += Math.sign(c.cy - p.y) * .1; r = C.coax(c, p, dt, s * 1000 + 1e6, any); if (r === 'shy') shy++; } assert.strictEqual(r, 'home'); assert.strictEqual(shy, 3, 'three times at most'); }
{ const st = C.stars({ x: 5, y: 5 }, { x: 60, y: 5 }, (x, y) => x >= 0 && y >= 0 && x < 80 && y < 40, () => false); assert.strictEqual(st.length, 5); assert.strictEqual(C.pick(st, { x: st[0][0], y: st[0][1] }), 1); assert.strictEqual(C.pick(st, { x: st[0][0], y: st[0][1] }), 0);
  assert.deepStrictEqual(C.stars({ x: 5, y: 5 }, { x: 9, y: 5 }, () => true, () => false), []); assert(Math.abs(C.pay(.14, 2) - .01) < 1e-9, 'never above the cap'); }
console.log('ok   chase');
