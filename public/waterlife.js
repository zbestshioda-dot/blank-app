'use strict';
// 🐟 koi, ducks and crabs (part of game.js, see server/static.js): each goes its own round by the clock alone, so everyone sees the same ones
// [picture (it faces left: tools/cut_town6.py), map, middle of the round x, y from the map's corner, half its width, half its height, seconds a round]
const WLIFE = [
  ['w_ducks', 'town', 31, 70.5, 4.6, 1, 96], ['w_duck', 'town', 22.6, 70.8, 2, .9, 70], ['w_koi4', 'town', 39.4, 71.2, 2.6, 1, 62], ['w_koi1', 'town', 25.4, 72.8, 3, .8, 44], ['w_koi3', 'town', 33, 72.6, 3, .8, 50],   // the lake
  ['w_duck', 'town', 76.8, 52.2, 2, .7, 66], ['w_koi4', 'town', 78.6, 54.5, 2, .5, 56], ['w_koi2', 'town', 84, 55, 1.4, .3, 38],   // the park's pond
  ['w_koi1', 'temple', 22, 21.4, 3, 1.5, 34], ['w_koi2', 'temple', 22.3, 22, 2.6, 1.2, -40], ['w_koi3', 'temple', 21.6, 21.2, 3.4, 1.7, 46], ['w_koi4', 'temple', 22.2, 22.6, 2.2, .8, -52],   // the temple's
  ['d_crab', 'town', 100.8, 35.4, .7, 0, 17], ['d_crab', 'town', 100, 78, 1.1, 0, 23], ['d_crab', 'town', 100, 100.2, 1.1, 0, 19],   // the beach
];
function wlEnts(A, ents, vis) {
  const T = townMotion.matches ? 0 : (Date.now() + clockOff) / 1000;
  WLIFE.forEach(([s, map, cx, cy, rx, ry, P], i) => {
    if (A?.id !== map) return;
    if (s === 'd_crab') {   // a dash sideways, a rest, back again
      const u = (T / P + i * .37) % 1, go = v => v * v * (3 - 2 * v), k = u < .14 ? go(u / .14) : u < .5 ? 1 : u < .64 ? 1 - go((u - .5) / .14) : 0, x = cx + (k * 2 - 1) * rx, y = cy - (k > 0 && k < 1 ? Math.abs(Math.sin(T * 20)) * .05 : 0);
      if (vis(x, cy, 2)) ents.push([cy, 41, { draw(X, Y) { ctx.fillStyle = 'rgba(0,0,0,.16)'; ctx.beginPath(); ctx.ellipse(x * TS + X, cy * TS + Y, TS * .2, TS * .05, 0, 0, 7); ctx.fill(); spr(s, x, y, X, Y); } }]);
      return;
    }
    const a = T / P * Math.PI * 2 + i * 2.1, x = A.x + cx + Math.cos(a) * rx, y = A.y + cy + Math.sin(a) * ry; if (!vis(x, y, 2)) return;
    const turn = Math.sin(a) * Math.sign(P), k = Math.max(.3, Math.min(1, Math.abs(turn) * 5)) * (turn > 0 ? 1 : -1), fish = s[2] === 'k';   // 1 = heading left as painted; it narrows while it turns about
    ents.push([fish ? -1e9 - 1 : -1e8, 41, { draw(X, Y, t) { (fish ? drawKoi : drawDuck)(s, x * TS + X, y * TS + Y, k, Math.cos(a) * ry / rx * Math.sign(P), t, i); } }]);   // fish go under the lotus and the boats
  });
}
function wlPic(s, w0, h0, k) { const q = atlas.sprites[s]; ctx.scale(k, 1); aDraw(s, q, -w0 / 2, h0, w0, q[3] / atlas.tile * TS); }
function drawKoi(s, px, py, k, tilt, t, i) {   // seen through the water, its shade on the bottom
  const q = atlas?.sprites[s]; if (!q) return; const w = q[2] / atlas.tile * TS, h = q[3] / atlas.tile * TS;
  ctx.save(); ctx.translate(px, py); ctx.fillStyle = 'rgba(8,40,74,.2)'; ctx.beginPath(); ctx.ellipse(0, h * .5 + TS * .1, w * .36 * Math.abs(k), TS * .07, 0, 0, 7); ctx.fill();
  ctx.globalAlpha = .8; ctx.rotate(tilt * -.5 * Math.sign(k) + Math.sin(t / 210 + i) * .05); wlPic(s, w, -h / 2, k); ctx.restore();
}
function drawDuck(s, px, py, k, tilt, t, i) {   // ripples round its breast, two lines opening behind it
  const q = atlas?.sprites[s]; if (!q) return; const w = q[2] / atlas.tile * TS, h = q[3] / atlas.tile * TS, d = Math.sign(k), y = py - TS * .06;
  ctx.save(); ctx.lineWidth = Math.max(1, TS / 28);
  for (const [r, al] of [[.46, .5], [.58, .2]]) { ctx.strokeStyle = `rgba(255,255,255,${al})`; ctx.beginPath(); ctx.ellipse(px, y, w * r * Math.abs(k), TS * (r - .26), 0, .1, Math.PI - .1); ctx.stroke(); }
  if (Math.abs(k) === 1) { ctx.strokeStyle = 'rgba(255,255,255,.28)'; ctx.beginPath(); for (const v of [-.16, .2]) { ctx.moveTo(px + d * w * .5, y); ctx.lineTo(px + d * (w * .5 + TS * .7), y + v * TS); } ctx.stroke(); }
  ctx.translate(px, py + Math.sin(t / 520 + i) * TS * .025); wlPic(s, w, -h, k); ctx.restore();
}
