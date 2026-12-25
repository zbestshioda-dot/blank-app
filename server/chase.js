'use strict';
// 🏃 what makes the running quests a game (user-set 25 Dec): the thief and runaway animals really flee (they sprint, get out of breath, slip out of your hands once),
// a lost dog comes to those who stand still, and long walks of every job have stars to pick up on the way. Plain rules: index.js passes in who stands where; `ok(x, y)` = may one stand there.
const KIND = {
  thief: { fast: 3.35, slow: 1.15, dash: 5, reach: 1.25, grabs: 2, see: 5.5 },     // (a player walks 3 tiles a second, runs 3.6)
  animal: { fast: 2.75, slow: 1, dash: 4.4, reach: 1.1, grabs: 2, see: 5 },
};
const BURST = 2.6, REST = 1.7, WEARY = 16, FREE = 1100;   // seconds of sprint, of panting; after so long a chase its legs give in for good; ms safe after slipping away
const RUN = { min: 16, gap: 9, max: 5, add: .03, cap: .15, reach: 1.3 };   // ⭐ stars on the way: from so many steps, one every `gap`, +3% pay each, 15% a mission at most
const turn = (a, b) => Math.cos(a - b);
// one step in the free direction closest to `an`, rather straight on than back and forth, rather into the open than into a corner
function step(c, an, d, ok) {
  let best = null, bs = -1e9;
  for (let k = 0; k < 16; k++) {
    const q = an + k * Math.PI / 8, x = c.cx + Math.cos(q) * d, y = c.cy + Math.sin(q) * d; if (!ok(x, y)) continue;
    const s = turn(q, an) + (c.hd === undefined ? 0 : turn(q, c.hd) * .7) + (ok(c.cx + Math.cos(q) * 1.3, c.cy + Math.sin(q) * 1.3) ? .8 : 0);
    if (s > bs) { bs = s; best = [x, y, q]; }
  }
  if (best) [c.cx, c.cy, c.hd] = best; return !!best;
}
// somebody who runs away from a = { x, y } -> '' · 'slip' (got loose, off again) · 'catch'
function flee(c, a, kind, dt, t, ok, rnd = Math.random) {
  const K = KIND[kind], d = Math.hypot(a.x - c.cx, a.y - c.cy); c.st ??= 1;
  if (d < K.reach && t >= (c.free || 0)) {
    c.g = (c.g || 0) + 1; if (c.g >= K.grabs) return 'catch';
    c.free = t + FREE; c.st = 1; c.ti = 0; c.hd = undefined; return 'slip';
  }
  if (d >= K.see && t >= (c.free || 0)) {   // nobody near: strolls about and slowly gets its breath back
    c.st = Math.min(1, c.st + dt / 7); if (c.st >= .5) c.ti = 0; if (!c.wdT || t > c.wdT) { c.wd = rnd() * 6.28; c.wdT = t + 1500 + rnd() * 2000; }
    if (!step(c, c.wd, .55 * dt, ok)) c.wdT = 0; return '';
  }
  c.flee = (c.flee || 0) + dt;
  if (c.ti) { c.st += dt / REST; if (c.st >= 1) { c.st = 1; c.ti = 0; } } else { c.st -= dt / BURST; if (c.st <= 0) { c.st = 0; c.ti = 1; } }
  const v = t < (c.free || 0) ? K.dash : c.ti ? K.slow : c.flee > WEARY ? K.slow + .5 : K.fast;
  step(c, Math.atan2(c.cy - a.y, c.cx - a.x), v * dt, ok); return '';
}
// 🐕 a lost dog: run at it and it darts off (three times at most), stand still close by and it comes to you -> '' · 'shy' · 'home'
function coax(c, a, dt, t, ok) {
  const d = Math.hypot(a.x - c.cx, a.y - c.cy); c.tr ??= 0;
  if (c.px === undefined || Math.hypot(a.x - c.px, a.y - c.py) > .04) { c.px = a.x; c.py = a.y; c.mv = t; }
  const still = t - c.mv > 350, to = Math.atan2(a.y - c.cy, a.x - c.cx);
  if (t < (c.free || 0)) { step(c, to + Math.PI, 4.2 * dt, ok); return ''; }
  if (d > 5.5) return '';
  if (c.tr >= 1) { c.ho = (c.ho || 0) + dt; if (d < 1.3 || c.ho > 3) return 'home'; step(c, to, 2.6 * dt, ok); return ''; }
  if (still) { c.tr = Math.min(1, c.tr + dt / 3); if (d > 1.2) { c.hd = undefined; step(c, to, 1 * dt, ok); } return ''; }
  if (d < 1.8) { if ((c.sh || 0) >= 3) return 'home'; c.sh = (c.sh || 0) + 1; c.tr *= .6; c.free = t + 850; c.hd = undefined; return 'shy'; }
  return '';
}
// ⭐ stars along the shortest way from a to b: [[x, y, 0], …]; open(x, y) = this tile can be walked on, road(x, y) = cars drive there (no star)
function stars(a, b, open, road, lim = 9000) {
  const sx = Math.floor(a.x), sy = Math.floor(a.y), gx = Math.floor(b.x), gy = Math.floor(b.y), K = (x, y) => y * 4096 + x, from = new Map([[K(sx, sy), -1]]), q = [[sx, sy]];
  if (Math.abs(gx - sx) + Math.abs(gy - sy) < RUN.min) return [];
  let end = null;
  for (let i = 0; i < q.length && i < lim && !end; i++) {
    const [x, y] = q[i];
    if (Math.abs(x - gx) + Math.abs(y - gy) <= 1) { end = q[i]; break; }
    for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) { const nx = x + dx, ny = y + dy, k = K(nx, ny); if (from.has(k) || !open(nx, ny)) continue; from.set(k, K(x, y)); q.push([nx, ny]); }
  }
  if (!end) return [];
  const way = []; for (let k = K(...end); k >= 0; k = from.get(k)) way.push([k % 4096, Math.floor(k / 4096)]); way.reverse();
  const out = []; let last = -3;
  for (let i = 6; i < way.length - 4 && out.length < RUN.max; i++) if (i - last >= RUN.gap && !road(...way[i])) { out.push([way[i][0] + .5, way[i][1] + .5, 0]); last = i; }
  return out;
}
// what is picked up standing at a -> how many
const pick = (list, a) => { let n = 0; for (const s of list || []) if (!s[2] && Math.hypot(a.x - s[0], a.y - s[1]) < RUN.reach) { s[2] = 1; n++; } return n; };
const pay = (had, n) => Math.min(RUN.cap, had + n * RUN.add) - had;   // the extra share of the pay for n more stars
module.exports = { KIND, RUN, flee, coax, stars, pick, pay };
