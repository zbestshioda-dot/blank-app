'use strict';
// 🕊️ angel wings (part of game.js, see server/static.js): p.wg from the server (server/fly.js): the gacha's top prize, and the admins'. They beat while flying, rest folded on the ground;
// on foot the wearer glides just over the ground. The light behind them turns gold → rose → violet → sky, a shine runs out over the feathers, the tips glitter, loose feathers sail down (they stay where they fell)
// the sheets: tools/cut_wings.py. wings.webp: rows front / back / side (facing left), frames up / level / down, 152 x 86 a frame, the shoulder point at 76, 50. wingsfx.webp: the light, 74 x 52 a frame (a third of the size, 35 px of room round it), then 2 feathers
const WING_PX = 56; let WING_IMG = null, WING_FX = null, WING_TIP = null, WING_CV = null;   // that many pixels of the picture make a tile
const WING_COL = ['#ffe28a', '#ffc4e6', '#c9b8ff', '#a8ecff'];
let TRYWG = 0; const wgOf = p => p.wg || (TRYWG && p.id === myId && performance.now() < TRYWG ? 1 : 0);   // 👀 tried on for a few seconds: only you see them
function wingsReady() {
  if (!WING_IMG) { WING_IMG = new Image(); WING_IMG.src = 'assets/wings.webp?v=1'; WING_FX = new Image(); WING_FX.src = 'assets/wingsfx.webp?v=1'; }
  if (!WING_IMG.naturalWidth) return false;
  if (!WING_TIP) {   // where the feathers end: the last pixel seen from the shoulder in 12 directions, for every frame (the glitter sits there)
    const c = document.createElement('canvas'); c.width = 456; c.height = 258; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(WING_IMG, 0, 0); const d = g.getImageData(0, 0, 456, 258).data;
    WING_TIP = Array.from({ length: 9 }, (_, i) => { const o = [], fx = i % 3 * 152 + 76, fy = (i / 3 | 0) * 86 + 50; for (let a = 0; a < 12; a++) { const cx = Math.cos(a * .5236 + .26), cy = Math.sin(a * .5236 + .26); for (let r = 72; r > 20; r -= 2) { const x = Math.round(cx * r), y = Math.round(cy * r); if (Math.abs(x) < 76 && y > -50 && y < 36 && d[((fy + y) * 456 + fx + x) * 4 + 3] > 99) { o.push([x, y]); break; } } } return o; });
  }
  return true;
}
// where and how they are held right now: [frame, row, x, y, pixels → screen, turned to the right]
function wingAt(p, px, py, H, view, dir, moving, t) {
  const beat = p.fl ? t / 130 : t / 210, calm = (t / 1000 + (+p.id || 0) % 7) % 6, row = view === 'front' ? 0 : view === 'back' ? 1 : 2;
  const f = p.fl || moving ? [0, 1, 2, 1][Math.floor(beat) % 4] : calm < .9 ? [1, 0, 1][Math.floor(calm / .3)] : 2;
  return [f, row, Math.round(px + (row < 2 ? 0 : TS * .13 * (dir === 'left' ? 1 : -1))), Math.round(py - H * .4), TS / WING_PX * (p.small || 1), row === 2 && dir !== 'left'];
}
function wingGlow(p, w, t) {   // the light, always behind the body
  if (!WING_FX.naturalWidth) return; const [f, row, x, y, k, flip] = w, s = .5 + .5 * Math.sin(t / 1700 + (+p.id || 0) % 7), b = .82 + .18 * Math.sin(t / 420), a0 = ctx.globalAlpha;
  ctx.save(); ctx.translate(x, y); if (flip) ctx.scale(-1, 1); ctx.imageSmoothingEnabled = true;
  for (const [set, a] of [[0, s], [3, 1 - s]]) if (a > .03) { ctx.globalAlpha = a0 * Math.min(1, a * 1.6) * b; ctx.drawImage(WING_FX, f * 74, (set + row) * 52, 74, 52, -111 * k, -85 * k, 222 * k, 156 * k); }
  ctx.restore();
}
function drawWings(p, w, t) {
  const [f, row, x, y, k, flip] = w; let im = WING_IMG, sx = f * 152, sy = row * 86;
  {   // the feathers take on the colour of the light towards their ends, and a shine runs out over them
    const c = WING_CV ||= Object.assign(document.createElement('canvas'), { width: 152, height: 86 }), g = c.getContext('2d'), h = 285 + 75 * Math.sin(t / 3500), cell = op => { g.globalCompositeOperation = op; g.drawImage(WING_IMG, sx, sy, 152, 86, 0, 0, 152, 86); };
    cell('copy'); let q = g.createRadialGradient(76, 50, 16, 76, 50, 78); q.addColorStop(0, '#fff'); q.addColorStop(.45, `hsl(${h + 40},100%,92%)`); q.addColorStop(.75, `hsl(${h},100%,85%)`); q.addColorStop(1, `hsl(${h - 25},100%,77%)`);   // (never yellow-green)
    g.globalCompositeOperation = 'multiply'; g.fillStyle = q; g.fillRect(0, 0, 152, 86); cell('destination-in');
    const r = t / 2600 % 1 * 190 - 14; if (r < 92) { q = g.createRadialGradient(76, 50, Math.max(0, r - 11), 76, 50, Math.max(1, r + 11)); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(.5, 'rgba(255,255,255,.85)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.globalCompositeOperation = 'source-atop'; g.fillStyle = q; g.fillRect(0, 0, 152, 86); }
    im = c; sx = sy = 0;
  }
  ctx.save(); ctx.translate(x, y); if (flip) ctx.scale(-1, 1); ctx.drawImage(im, sx, sy, 152, 86, Math.round(-76 * k), Math.round(-50 * k), Math.round(152 * k), Math.round(86 * k)); ctx.restore();
}
// over the body: glitter on the tips, the feathers that came loose. X, Y = where the town's corner is on the screen
function wingDust(p, w, moving, X, Y, t, trail = 4) {   // trail 0: another effect has the trail (fxplace.js), no new feathers
  const [f, row, x, y, k, flip] = w, tips = WING_TIP[row * 3 + f], F = p._wf ||= [], id = (+p.id || 0) % 97, low = FX_LOW;
  for (let i = 0; i < (low ? 3 : 6); i++) {
    const ph = t / 900 + i * 1.618 + id, n = Math.floor(ph), u = ph - n, q = tips[(n * 7 + i * 5) % tips.length]; if (u > .7) continue; const s = Math.sin(u / .7 * Math.PI);
    _auStar4(x + q[0] * k * (flip ? -1 : 1), y + q[1] * k, TS * (.1 + i % 3 * .035) * s, 0, WING_COL[(n + i) % 4]);
  }
  if (!WING_FX.naturalWidth) return;
  if (trail && t > (p._wfT || 0)) { if (p._wfT && F.length < (low ? 5 : 12)) { const s = Math.random() < .5 ? -1 : 1; F.push({ x: (x - X) / TS + s * (.5 + Math.random() * .5), y: (y - Y) / TS, g: (y - Y) / TS + .5 + Math.random() * .35, s: Math.random() * 6.3, t, k: Math.random() < .35 ? 1 : 0 }); } p._wfT = t + (moving || p.fl ? 300 : 1300) * (low ? 2 : 1) * (.7 + Math.random() * .6); }
  for (let i = F.length - 1; i >= 0; i--) {
    const q = F[i], a = t - q.t, fall = (q.v || 0) ? 1700 : 2100, u = Math.min(1, a / fall); if (a > fall + 900) { F.splice(i, 1); continue; }
    const sw = Math.sin(a / 380 + q.s) * (1 - u * u), out = q.v ? q.v * (1 - (1 - u) ** 3) : 0, up = q.v ? Math.sin(Math.min(1, u * 1.6) * Math.PI) * .45 : 0;   // (a burst throws them out and up first)
    ctx.save(); ctx.globalAlpha *= Math.min(1, a / 200, (fall + 900 - a) / 700); ctx.translate((q.x + sw * .16 + out) * TS + X, (q.y + (q.g - q.y) * u - up) * TS + Y); ctx.rotate(sw * .8 + (q.k ? .3 : -.2)); if (q.k) ctx.scale(-1, 1);
    ctx.drawImage(WING_FX, q.k * 24, 312, 24, 12, -12 * k, -6 * k, 24 * k, 12 * k); ctx.restore();
  }
}
// just put on: they open with a burst of feathers and light
function wingOpen(p, t) {
  const F = p._wf ||= [], y = p.ry - .3; for (let i = 0; i < 12; i++) F.push({ x: p.rx + (i % 2 ? .5 : -.5), y, g: p.ry + .3 + Math.random() * .4, v: (i % 2 ? 1 : -1) * (.2 + Math.random() * 1.1), s: Math.random() * 6.3, t: t + i * 25, k: i % 2 });
  FX.ring(p.rx, p.ry - .4, '#ffe9a8', 800, 1.7); FX.ring(p.rx, p.ry - .4, '#e6c8ff', 1100, 2.2); FX.sparkle(p.rx, p.ry - .5, '#fff3c4', 12, 1.2); if (p.id === myId) FX.play('legend');
}
// <canvas data-wing="me">: you wearing them, alive (the gacha window, the win) · data-wing="pic": just the wings, once (a small prize picture)
function wingShow(c) {
  const g = c.getContext('2d'), W = c.width, H = c.height, pic = c.dataset.wing === 'pic', q = { ...(P.get(myId) || {}), id: 3, g: me.gender, lk: me.look || {}, wg: 1, fl: 0, veh: '', pose: '', hd: '', small: 0, _wf: [], _wfT: 0 }; let at = 0;
  const loop = t => {
    if (!c.isConnected) return; if (!wingsReady() || !chImg) return void setTimeout(() => requestAnimationFrame(loop), 200);
    if (!pic) { requestAnimationFrame(loop); if (t - at < 30) return; at = t; } else t = 0;
    const oc = ctx, ot = TS, up = !pic && t % 6400 < 3200; ctx = g; TS = pic ? W / 2.8 : Math.min(H * .5, W / 3.1);
    try {
      const h = TS * 1.55, py = pic ? H * .58 + h * .4 : H * .9 - (up ? TS * (.12 + Math.sin(t / 300) * .04) : 0), w = wingAt(q, W / 2, py, h, pic ? 'back' : 'front', 'down', up || pic, pic ? 210 : t);
      g.clearRect(0, 0, W, H); g.imageSmoothingEnabled = false; wingGlow(q, w, pic ? 900 : t); drawWings(q, w, pic ? 1500 : t);
      if (!pic) { drawCharTo(g, q, W / 2, py, h / CH_REF, 'front', 0); g.imageSmoothingEnabled = false; wingDust(q, w, true, 0, 0, t); }
    } finally { ctx = oc; TS = ot; }
  };
  requestAnimationFrame(loop);
}
