'use strict';
// 🛕 the temple: painted sprites, monks, lotus, incense, park passers-by
// (part of game.js, split out 12 Dec: the server puts this file back at its `//#part temple.js` line, inside game.js's wrapper)
// ------------------------------------------------------------------ 🛕 the temple: painted sprites (assets/temple.webp), shapes as a fallback
let WJ = null, WIMG = null;
let watAsked = false;   // loaded the first time the temple (or its front in town) comes into view
function loadWat() { if (watAsked) return; watAsked = true; fetch('assets/temple.json?v=7').then(r => r.json()).then(j => { const im = new Image(); im.onload = () => { WJ = j; WIMG = im; }; im.src = 'assets/temple.webp?v=8'; }).catch(() => { watAsked = false; }); }
function wdraw(n, cx, by, wT, alpha = 1) { const r = WJ?.s[n]; if (!r) return false; const w = wT * TS, h = w * r[3] / r[2]; ctx.globalAlpha = alpha; ctx.drawImage(WIMG, r[0], r[1], r[2], r[3], cx - w / 2, by - h, w, h); ctx.globalAlpha = 1; return true; }
const monkFr = {};
const MONK_N = ['down0', 'down1', 'down2', 'up0', 'up1', 'left0', 'left1', 'left2'];   // frames in assets/monk.webp (cut from temple.webp so a monk in town doesn't load the whole 23 MB temple sheet)
let MONK_IMG = null;
function monkFrame(name) {   // the monk's own walk frames (same cell and feet point as the player sprites)
  if (!MONK_IMG) { MONK_IMG = new Image(); MONK_IMG.src = 'assets/monk.webp?v=1'; }
  if (!MONK_IMG.complete || !MONK_IMG.naturalWidth) return null; let c = monkFr[name]; if (c) return c;
  const i = MONK_N.indexOf(name); if (i < 0) return null;
  c = document.createElement('canvas'); c.width = 126; c.height = CH_ATLAS.h; c.getContext('2d').drawImage(MONK_IMG, i * 126, 0, 126, 96, 0, CH_ATLAS.h - 96, 126, 96);   // (old 96-high frame, feet at the bottom of the taller cell)
  return monkFr[name] = c;
}
const WAT_SPR = { bot: [10.4, .15], chedi: [5.6, .3], sala: [11.6, 1.1], shop: [5.6, .3], bell: [3.3, .3] };   // 🛕 chedi / shop / bell: the new front-view art (chedi2 …)   // drawn width (tiles), bottom below the footprint
// life in the temple: monks walking their rounds, lotus on the pond, incense smoke before the hall, bodhi leaves drifting down
const WATM = [];
function watMonks(A, dt) {
  if (!WATM.length) {
    const X = A.x, Y = A.y, mk = (i, name, path) => ({ id: 'watm' + i, staff: 1, career: 'monk', c: 'monk', of: 'monk', g: 'm', lk: {}, name, short: name, x: path[0][0], y: path[0][1], rx: path[0][0], ry: path[0][1], f: 6, dz: [], path, i: 1, wait: 0 });
    WATM.push(mk(1, 'พระมหาสมชาย', [[X + 16, Y + 16.4], [X + 28, Y + 16.4], [X + 28, Y + 26], [X + 16, Y + 26]]),
      mk(2, 'พระใบฎีกาเอก', [[X + 5, Y + 13.3], [X + 12, Y + 13], [X + 15.5, Y + 14.8], [X + 28.5, Y + 14.8], [X + 32, Y + 13], [X + 39, Y + 13.6], [X + 32, Y + 13], [X + 28.5, Y + 14.8], [X + 15.5, Y + 14.8], [X + 12, Y + 13]]),
      mk(3, 'สามเณรน้อย', [[X + 3.6, Y + 9.4], [X + 3.6, Y + 13.4], [X + 10.4, Y + 13.4], [X + 10.4, Y + 9.4], [X + 10.4, Y + 13.4], [X + 3.6, Y + 13.4]]));
  }
  for (const m of WATM) {
    if (m.wait > 0) m.wait -= dt;
    else { const [tx, ty] = m.path[m.i], dx = tx - m.x, dy = ty - m.y, d = Math.hypot(dx, dy);
      if (d < .05) { m.i = (m.i + 1) % m.path.length; if (Math.random() < .35) m.wait = 2 + Math.random() * 5; }
      else { const st = Math.min(d, (m.id === 'watm3' ? .8 : 1.1) * dt); m.x += dx / d * st; m.y += dy / d * st; m.f = Math.round((Math.atan2(dy, dx) + Math.PI) / (Math.PI / 4)) % 8; } }
    m.rx += (m.x - m.rx) * .3; m.ry += (m.y - m.ry) * .3;
  }
}
function drawWatFx(e, X, Y, t) {
  const u = TS, A = AREA.temple, T = t / 1000;
  // Allow a full tile for rotated sprites and flowers. Smoke rises up to four tiles.
  const outside = (x, y, rise = u) => x < -u || x > VW + u || y < -u || y > VH + rise;
  if (e.fx === 'koi') {            // koi gliding round under the surface
    for (let i = 0; i < 5; i++) { const a = T * (.25 + i * .04) + i * 1.3, x = A.x + 22 + Math.cos(a) * (3 + i * .3), y = A.y + 21.6 + Math.sin(a) * (1.8 + (i % 2) * .6), dir = a + Math.PI / 2;
      if (outside(x * u + X, y * u + Y)) continue;
      ctx.save(); ctx.translate(x * u + X, y * u + Y); ctx.rotate(dir); ctx.globalAlpha = .75; ctx.fillStyle = i % 2 ? '#ff8a3a' : '#fff4ea';
      ctx.beginPath(); ctx.ellipse(0, 0, u * .26, u * .09, 0, 0, 7); ctx.fill(); ctx.beginPath(); ctx.moveTo(-u * .22, 0); ctx.lineTo(-u * .38, -u * .08 * Math.sin(T * 6 + i)); ctx.lineTo(-u * .38, u * .08); ctx.fill();
      if (i % 2 === 0) { ctx.fillStyle = '#ff6a2a'; ctx.beginPath(); ctx.arc(u * .06, 0, u * .05, 0, 7); ctx.fill(); } ctx.restore(); }
    ctx.globalAlpha = 1; return;
  }
  if (e.fx === 'lotus') {          // pads and flowers on the pond, bobbing a little
    for (let i = 0; i < 22; i++) {
      const x = A.x + 17.6 + ((i * 37) % 83) / 83 * 8.9, y = A.y + 18.7 + ((i * 53) % 61) / 61 * 5.9, bob = Math.sin(T * 1.3 + i) * u * .03;
      const px = x * u + X, py = y * u + Y + bob, r = u * (.28 + (i % 3) * .06);
      if (outside(px, py)) continue;
      ctx.fillStyle = i % 4 ? '#3f8f4a' : '#4ea65a'; ctx.beginPath(); ctx.ellipse(px, py, r, r * .55, 0, .35, Math.PI * 2 - .05); ctx.lineTo(px, py); ctx.fill();
      ctx.strokeStyle = 'rgba(20,60,25,.35)'; ctx.lineWidth = 1; ctx.stroke();
      if (i % 3 === 0) { const fy = py - u * .12; for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + (k - 2) * .45; ctx.fillStyle = k % 2 ? '#f6b6cf' : '#ee8fb4'; ctx.beginPath(); ctx.ellipse(px + Math.cos(a) * u * .1, fy + Math.sin(a) * u * .1, u * .07, u * .15, a + Math.PI / 2, 0, 7); ctx.fill(); } ctx.fillStyle = '#ffe07a'; ctx.beginPath(); ctx.arc(px, fy, u * .045, 0, 7); ctx.fill(); }
    }
  } else if (e.fx === 'incense') { // a golden urn with incense sticks, smoke curling up
    const px = e.x * u + X, py = e.y * u + Y;
    if (outside(px, py, 4 * u)) return;
    ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.ellipse(px, py, u * .45, u * .14, 0, 0, 7); ctx.fill();
    ctx.fillStyle = WAT.gold2; ctx.fillRect(px - u * .1, py - u * .3, u * .2, u * .3);
    ctx.fillStyle = WAT.gold; ctx.beginPath(); ctx.moveTo(px - u * .42, py - u * .62); ctx.quadraticCurveTo(px - u * .4, py - u * .25, px, py - u * .22); ctx.quadraticCurveTo(px + u * .4, py - u * .25, px + u * .42, py - u * .62); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#c8962a'; ctx.beginPath(); ctx.ellipse(px, py - u * .62, u * .42, u * .1, 0, 0, 7); ctx.fill();
    for (let k = -2; k <= 2; k++) { ctx.fillStyle = '#b8322a'; ctx.fillRect(px + k * u * .08 - 1, py - u * 1.05, 2, u * .45); ctx.fillStyle = '#ffb347'; ctx.fillRect(px + k * u * .08 - 1.5, py - u * 1.08, 3, 3); }
    for (let k = 0; k < 7; k++) { const ph = ((T * .35 + k / 7) % 1), sx = px + Math.sin(T * 1.7 + k * 1.9) * u * .25 * ph, sy = py - u * 1.1 - ph * u * 2.4;
      ctx.fillStyle = `rgba(235,235,240,${.38 * (1 - ph)})`; ctx.beginPath(); ctx.arc(sx, sy, u * (.08 + ph * .28), 0, 7); ctx.fill(); }
  } else if (e.fx === 'leaves') {  // bodhi leaves drifting down
    for (let k = 0; k < 6; k++) { const ph = (T * .12 + k / 6) % 1, x = A.x + 7 + Math.sin(k * 2.3) * 2.2 + Math.sin(T * .9 + k) * .6 + ph * 1.2, y = A.y + 6 + ph * 5.5;
      if (outside(x * u + X, y * u + Y)) continue;
      ctx.save(); ctx.translate(x * u + X, y * u + Y); ctx.rotate(Math.sin(T * 2 + k) * 1.2); ctx.globalAlpha = Math.min(1, (1 - ph) * 3);
      ctx.fillStyle = k % 2 ? '#7fb24a' : '#c9a33e'; ctx.beginPath(); ctx.moveTo(0, -u * .12); ctx.quadraticCurveTo(u * .1, 0, 0, u * .12); ctx.quadraticCurveTo(-u * .1, 0, 0, -u * .12); ctx.fill(); ctx.restore(); }
  }
}
// ---- passers-by: families wandering the park, visitors at the temple (drawn on every phone the same way, no server needed)
const CROWD = {}, LOOKC = { shirt: ['white', 'blue', 'green', 'red', 'yellow', 'pink', 'purple', 'black'], pants: ['gray', 'blue', 'black', 'brown'], hair: ['brown', 'black'] };
const BALLOON = ['#ff5a6e', '#ffd23a', '#4fb3ff', '#7ee07a', '#c88cff', '#ff9a3c'];
function crowdMake(A) {
  const X = A.x, Y = A.y; let seed = A.id === 'park' ? 7331 : 9127; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647, pk = a => a[Math.floor(r() * a.length)];
  const L = [], person = (i, route, o = {}) => {
    const lk = { hair: pk(LOOKC.hair), shirt: pk(LOOKC.shirt), pants: pk(LOOKC.pants) }, j = Math.floor(r() * route.length), lane = (r() - .5) * .7;
    const pts = route.map(([x, y]) => [x + lane, y + lane * .4]);
    L.push({ id: 'crowd' + A.id + i, crowd: 1, npc: 1, staff: 1, c: '', of: '', g: r() < .5 ? 'f' : 'm', lk, name: '', dz: [], x: pts[j][0], y: pts[j][1], rx: pts[j][0], ry: pts[j][1], f: 6, path: pts, i: (j + 1) % pts.length, wait: r() * 3, sp: .8 + r() * .5, ...o });
  };
  if (A.id === 'park') {
    const P0 = (c, y) => [X + c, Y + y - 52];   // park walks: columns from the park's left edge, rows as map rows of the park's first home (top at row 52)
    const R = [   // the compact park: promenade (row ~63.5), two walks (cols 16 / 28) and the shopping street (row ~75)
      [P0(3, 63.5), P0(38, 63.5), P0(16, 63.5), P0(16, 75), P0(36, 75), P0(28, 75), P0(28, 63.5)],
      [P0(6, 62.8), P0(7, 62.8), P0(7, 61), P0(7, 62.8), P0(18, 62.8), P0(18, 61.8), P0(18, 62.8), P0(32, 62.8), P0(32, 61), P0(32, 62.8)],
      [P0(16, 64.2), P0(22, 64.2), P0(22, 65.6), P0(22, 64.2), P0(33, 64.2), P0(33, 65.6), P0(33, 64.2), P0(28, 64.2), P0(28, 75.2), P0(5, 75.2), P0(5, 75.6), P0(16, 75.2), P0(16, 64.2)],
      [P0(2, 63.2), P0(9, 63.2), P0(9, 65.6), P0(9, 63.2), P0(38, 63.2), P0(2, 63.2)]];
    for (let i = 0; i < 14; i++) { const kid = i % 3 === 1; person(i, R[i % R.length], kid ? { small: .72, balloon: pk(BALLOON) } : r() < .2 ? { balloon: pk(BALLOON) } : {}); }
    L.push({ id: 'crowd_seller', crowd: 1, npc: 1, staff: 1, c: '', of: '', g: 'm', lk: { hair: 'black', shirt: 'red', pants: 'black' }, name: '', dz: [], x: X + 12.5, y: Y + 12.7, rx: X + 12.5, ry: Y + 12.7, f: 6, path: null, seller: 1 });
  } else if (A.id === 'town') {
    // pavements run beside every main road: people stroll along them and stop to look around
    const seg = (x0, x1, y) => [[x0, y], [x1, y]], walks = [
      seg(14, 88, 13.5), seg(14, 88, 16.5), seg(4, 40, 30.5), seg(60, 93, 30.5), seg(3, 46, 33.5), seg(54, 94, 33.5), seg(5, 47, 47.4), seg(5, 47, 50.5), seg(16, 46, 62.4), seg(16, 46, 77.5), seg(5, 94, 92.5), seg(53, 93, 47.4),
      [[42.4, 24.6], [57.6, 24.6], [57.6, 37.5], [42.4, 37.5]]];
    for (let i = 0; i < 22; i++) { const w = walks[i % walks.length], rt = w.length === 2 ? [w[0], w[1]] : w; person(i, i % 2 && w.length === 2 ? rt.slice().reverse() : rt, i % 5 === 3 ? { small: .72 } : {}); }
    L.forEach((m, i) => { m.n = i; if (m.path) { m.sp *= 1.15; } });
    TWNB.length = 0; for (let i = 0; i < 8; i++) TWNB.push({ hx: 44 + r() * 13, hy: 33.2 + r() * 3.4, x: 0, y: 0, z: 0, fly: 0, ph: r() * 7 });
    for (const b of TWNB) { b.x = b.hx; b.y = b.hy; }
    TWNC.length = 0; [['🐈', 20, 33.6], ['🐕', 70, 16.6], ['🐈', 32, 46.6], ['🐩', 80, 30.6], ['🐈', 52, 13.6]].forEach(([e, x, y], i) => TWNC.push({ e, x, y, tx: x, ty: y, wait: r() * 3, dir: 1, ph: r() * 6, home: y }));
  } else {
    const P0 = (c, rw) => [X + c, Y + rw];
    const R = [[P0(2, 16.9), P0(21.4, 16.9), P0(21.4, 13.8), P0(21.4, 16.9), P0(30.6, 16.9), P0(30.6, 11), P0(30.6, 16.9), P0(2, 16.9)],
      [P0(15.5, 18.5), P0(27.5, 18.5), P0(27.5, 28.5), P0(15.5, 28.5)],
      [P0(2, 17.2), P0(9, 17.2), P0(9, 19.6), P0(9, 17.2), P0(32, 17.2), P0(32, 19.5), P0(35, 25.6), P0(32, 19.5), P0(32, 17.2)]];
    for (let i = 0; i < 7; i++) person(i, R[i % R.length], i === 3 ? { small: .72 } : {});
    WATB.length = 0; for (let i = 0; i < 9; i++) WATB.push({ hx: X + 17 + r() * 11, hy: Y + 13.6 + r() * 2, x: 0, y: 0, z: 0, fly: 0, ph: r() * 7 });
    for (const b of WATB) { b.x = b.hx; b.y = b.hy; }
  }
  return CROWD[A.id] = L;
}
const WATB = [], TWNB = [], TWNC = [];
