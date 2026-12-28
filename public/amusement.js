'use strict';
// 🎡 amusement park rides drawn in code
// (part of game.js, split out 12 Dec: the server puts this file back at its `//#part amusement.js` line, inside game.js's wrapper)
// ------------------------------------------------------------------ amusement park: rides drawn in code (until painted sprites
// ride_<key> exist in the atlas), and riders moving with them. Riders' real position is the ride's ticket spot; we only draw them on the ride.
const bump = { x: 0, y: 0, until: 0 };
const driving = () => { const m = P.get(myId); return !!m && m.pose === 'fun' && String(m.fn).startsWith('bumper:'); };
const swimming = () => { const m = P.get(myId); return !!m && m.pose === 'fun' && String(m.fn).startsWith('pool:'); };
const inPoolW = (x, y) => { const Q = G.pool; return !!Q?.x0 && x > Q.x0 + 1 && x < Q.x1 - 1 && y > Q.y0 + 1.05 && y < Q.y1 - .4; };   // (as server/pool.js: inside the painted rim)
const nearPoolW = (x, y) => { const Q = G.pool; return !!Q?.x0 && x > Q.x0 - .35 && x < Q.x1 + .35 && y > Q.y0 - .1 && y < Q.y1 + .45; };
const poolDeep = (x, y) => { const Q = G.pool; return Math.min(x - Q.x0 + .35, Q.x1 + .35 - x, y - Q.y0 + .1, Q.y1 + .45 - y); };   // how far inside the pool's edge: on the rim you may only step back out
const RIDE_SEATS = { carousel: 6, ferris: 8, coaster: 6, bumper: 4, pool: 10, shooting: 3 };
const RIDE_COL = ['#ff7aa8', '#7ac8ff', '#ffd45e', '#8be08b', '#c79bff', '#ff9f5e', '#5ee0d0', '#ffb3c7', '#9fb6ff', '#ffe28a'];
const rideBottom = s => s.cy + s.h / 2;
// ---- painted ride pieces (public/assets/rides.*): the moving parts are separate images, turned and moved in code
let RIMG = null, RJ = null;
let ridesAsked = false;   // the rides picture loads the first time something needs it (the park, or its gate in town), not at start
// Paint once in sheet coordinates so the trim moves with the wheel and never
// changes the traced rail, seat anchors or foreground masks.
function parkTrim(im, sheet) {
  const c = document.createElement('canvas');
  c.width = im.naturalWidth; c.height = im.naturalHeight;
  const g = c.getContext('2d');
  if (!g) return im;
  g.drawImage(im, 0, 0);
  g.globalCompositeOperation = 'source-atop';
  const colors = ['#df5042', '#f7bc46', '#209e9c', '#4275b6'];
  function stud(x, y, r, color) {
    g.fillStyle = color;
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    g.lineWidth = 1.5; g.strokeStyle = '#733c27'; g.stroke();
    g.fillStyle = '#fff6ce';
    g.beginPath(); g.arc(x - r * .22, y - r * .26, r * .35, 0, Math.PI * 2); g.fill();
  }
  for (const key of ['fer_wheel', 'car_base', 'coaster', 'pool', 'bumper']) {
    const [x, y, w, h] = sheet.s[key];
    g.save(); g.translate(x, y);
    g.beginPath(); g.rect(0, 0, w, h); g.clip();
    if (key === 'fer_wheel') {
      g.translate(w / 2, h / 2);
      for (let i = 0; i < 32; i++) {
        stud(0, -w * .47, 5, colors[i % 4]);
        g.rotate(Math.PI / 16);
      }
      stud(0, 0, 14, '#ecac38');
    } else if (key === 'car_base') {
      for (let i = -5; i <= 5; i++) {
        const a = i * .24;
        stud(w / 2 + 149 * Math.sin(a), 228 + 68 * Math.cos(a), 5, colors[(i + 5) % 4]);
      }
    } else if (key === 'coaster') {
      COASTER_PATH.forEach(([u, v], i) => stud(u * w, v * h + 15, 4, colors[i % 4]));
    } else if (key === 'pool') {
      g.strokeStyle = '#e4ffff80'; g.lineWidth = 2;
      for (let i = 0; i < 32; i++) {
        const u = 64 + i * 89 % 420, v = 49 + 53 * (i % 4) + 8 * Math.sin(i);
        g.beginPath(); g.moveTo(u, v); g.quadraticCurveTo(u + 6, v - 4, u + 13, v); g.stroke();
      }
    } else {
      g.translate(w / 2, h * .54);
      g.scale(1, .68);
      for (let i = 0; i < 24; i++) {
        g.fillStyle = i % 2 ? '#fff4ce70' : '#26456166';
        g.beginPath(); g.arc(0, 0, 87, 0, Math.PI / 12);
        g.arc(0, 0, 70, Math.PI / 12, 0, true); g.fill();
        g.rotate(Math.PI / 12);
      }
      for (const x of [-46, -12, 22]) {
        g.beginPath(); g.moveTo(x - 11, -24); g.lineTo(x + 7, -24); g.lineTo(x + 27, 0);
        g.lineTo(x + 7, 24); g.lineTo(x - 11, 24); g.lineTo(x + 9, 0); g.fill();
      }
    }
    g.restore();
  }
  return c;
}
function loadRides() { if (ridesAsked) return; ridesAsked = true; fetch('assets/rides.json?v=6').then(r => r.json()).then(j => { const im = new Image(); im.onload = () => { RJ = j; RIMG = parkTrim(im, j); }; im.src = 'assets/rides.webp?v=6'; }).catch(() => { ridesAsked = false; }); }
const RIDE_IMG = () => { if (!RIMG) loadRides(); return !!RIMG; };
// draw piece n with its anchor (ax, ay: 0..1 of the piece) at screen x, y, wT tiles wide; part: [y0, y1] slice (0..1) of the piece only
function rdraw(n, x, y, wT, ax = .5, ay = 1, flip = false, rot = 0, part = null, src = null) {
  const r = RJ?.s[n]; if (!r) return;
  const img = src || RIMG, sx = src ? 0 : r[0], sy = src ? 0 : r[1], w = wT * TS, h = w * r[3] / r[2];
  const p0 = part ? part[0] : 0, p1 = part ? part[1] : 1;
  ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot); if (flip) ctx.scale(-1, 1);
  ctx.drawImage(img, sx, sy + r[3] * p0, r[2], r[3] * (p1 - p0), -w * ax, -h * ay + h * p0, w, h * (p1 - p0));
  ctx.restore();
}
const rH = (n, wT) => { const r = RJ?.s[n]; return r ? wT * r[3] / r[2] : 0; };
// bumper cars come in colours: the white car multiplied by a colour (the black rubber stays black)
const TINT = new Map();
function tinted(n, col) {
  const key = n + col; let c = TINT.get(key); if (c) return c;
  const r = RJ.s[n]; c = document.createElement('canvas'); c.width = r[2]; c.height = r[3]; const g = c.getContext('2d');
  g.drawImage(RIMG, r[0], r[1], r[2], r[3], 0, 0, r[2], r[3]);
  g.globalCompositeOperation = 'multiply'; g.fillStyle = col; g.fillRect(0, 0, r[2], r[3]);
  g.globalCompositeOperation = 'destination-in'; g.drawImage(RIMG, r[0], r[1], r[2], r[3], 0, 0, r[2], r[3]);
  TINT.set(key, c); return c;
}
// sizes (tiles) and where things sit in the painted pieces
const RG = {
  car: { w: 6.6, surf: .65, rx: 2.25, ry: .84, horse: 1.75, saddle: .95, roofW: 7.2, back: .46 },   // back: above this line of the picture there is only its pole
  fer: { w: 7.7, hubX: 0, hubY: .146, R: 3.5, at: 3.35, gw: 1.45, seat: 1.75 },
  coa: { w: 11, car: 1.3, seat: .36, low: .56, gap: .086 },   // gap: from car to car along the rails (0..1 of them) · seat: the rider's place across the car, low: how far its foot is under theirs
  bump: { w: 1.4, seat: .625, low: .5 },
  bumper: { w: 10, front: .895 },   // front: the arena's near wall starts at this line of the picture, it stands before the cars
};
// the coaster's rails traced over its picture (0..1), evenly along their length: one big hill, the cars shuttle over it and back, nose up and nose down
const COASTER_PATH = [[.056, .723], [.138, .716], [.216, .672], [.280, .591], [.327, .486], [.365, .371], [.404, .258], [.449, .149], [.510, .065], [.589, .032], [.666, .072], [.719, .169], [.752, .287], [.779, .409], [.814, .525], [.868, .622], [.943, .675]];
function coasterImgPt(s, u, slot) {
  const P = COASTER_PATH, n = P.length, pp = ((u % 1) + 1) % 1 * 2, g = RG.coa.gap, e = g * 5 + (1 - g * 5) * (.5 - .5 * Math.cos(Math.PI * (pp > 1 ? 2 - pp : pp))) - slot * g;   // one train of 6 cars, there and back, slow at both ends
  const f = Math.max(0, e) * (n - 1), i = Math.min(n - 2, Math.floor(f)), t = f - i, at = k => P[Math.max(0, Math.min(n - 1, k))];
  const q = [at(i - 1), at(i), at(i + 1), at(i + 2)], W = RG.coa.w, H = rH('coaster', W), b = rideBottom(s);
  const cr = j => { const [a, b1, c, d] = q.map(v => v[j]), k1 = -a + c, k2 = 2 * a - 5 * b1 + 4 * c - d, k3 = -a + 3 * b1 - 3 * c + d; return [.5 * (2 * b1 + k1 * t + k2 * t * t + k3 * t * t * t), .5 * (k1 + 2 * k2 * t + 3 * k3 * t * t)]; };   // where, and which way it runs
  const [x, dx] = cr(0), [y, dy] = cr(1);
  return { x: s.cx - W / 2 + x * W, y: b - H + y * H, rot: clamp(Math.atan2(dy * H, Math.max(1e-4, dx * W)), -1.05, 1.05) };
}
// 🎡 by night: bulbs on the big wheel's rim, round the carousel's canopy and along the coaster's rails, floodlights over the football pitch (called by the street lights, traffic.js)
const PARK_BULB = ['255,236,170', '255,170,120', '150,215,225'];
function parkLights(dark, tn, still, X, Y) {
  const near = (x, y) => Math.abs(x * TS + X - VW / 2) < VW / 2 + TS * 8 && Math.abs(y * TS + Y - VH / 2) < VH / 2 + TS * 8;
  const bulbs = PARK_BULB.map(c => glowImg(c, TS * .26)), bulb = (x, y, i) => { const px = x * TS + X, py = y * TS + Y; if (px < -20 || py < -20 || px > VW + 20 || py > VH + 20) return;
    glowAt(bulbs[i % 3], px, py, dark * (still ? .85 : .75 + Math.sin(tn / 320 + i * 1.7) * .2)); ctx.fillStyle = `rgba(${PARK_BULB[i % 3]},${Math.min(1, dark * 1.2)})`; ctx.fillRect(px - 1.5, py - 1.5, 3, 3); };
  const wide = (rgb, rx, ry, x, y, a) => glowAt(glowImg(rgb, TS * rx, TS * ry), x * TS + X, y * TS + Y, dark * a);
  const F = STN('ride_ferris'), C = STN('ride_carousel'), K = STN('ride_coaster'), S = STN('ride_pool'), B = STN('ride_bumper'), P0 = G.football?.pitch;
  if (S && RIDE_IMG() && near(S.cx, S.cy)) for (const u of [-2.6, 2.6]) wide('120,215,235', 4.2, 2.5, S.cx + u, S.cy, .42);   // lamps under the water
  if (B && RIDE_IMG() && near(B.cx, B.cy)) { wide('255,222,170', 5.6, 3.4, B.cx, B.cy, .3); for (const u of [-1, 1]) for (const [v, i] of [[-6.45, 0], [-1.35, 1]]) { const x = B.cx + u * (B.w / 2 - .33), y = rideBottom(B) + v; wide('255,214,150', 1.3, 1.3, x, y, .7); bulb(x, y, 0); } }
  if (F && RIDE_IMG() && near(F.cx, F.cy)) { const q = RG.fer, hx = F.cx + q.hubX, hy = rideBottom(F) - rH('fer_stand', q.w) * (1 - q.hubY); wide('255,214,150', 3.8, 3.8, hx, hy, .3);
    for (let i = 0; i < 24; i++) { const a = tn / 1000 * .18 + i * Math.PI / 12; bulb(hx + Math.cos(a) * q.at, hy + Math.sin(a) * q.at, i); } }
  if (C && RIDE_IMG() && near(C.cx, C.cy)) { const b = rideBottom(C), y = b - rH('car_base', RG.car.w); wide('255,205,140', 3.4, 2.6, C.cx, b - 1.8, .5);
    for (let i = 0; i <= 12; i++) { const a = Math.PI * i / 12; bulb(C.cx + Math.cos(a) * RG.car.roofW * .47, y + .1 + Math.sin(a) * .55, i); } }
  if (K && RIDE_IMG() && near(K.cx, K.cy)) { const W = RG.coa.w, H = rH('coaster', W), b = rideBottom(K);
    COASTER_PATH.forEach(([x, y], i) => { const n = COASTER_PATH[i + 1], at = (u, v, j) => bulb(K.cx - W / 2 + u * W, b - H + v * H + .1, j); at(x, y, i * 2); if (n) at((x + n[0]) / 2, (y + n[1]) / 2, i * 2 + 1); }); }
  if (P0 && near(P0.x + P0.w / 2, P0.y + P0.h / 2)) { for (const d of G.football.deco) if (d[0] === 'light') wide('255,250,225', 1.7, 1.2, d[1], d[2] - 4.2, 1);
    for (const u of [.24, .76]) for (const v of [.26, .74]) wide('236,244,214', 5.4, 3.4, P0.x + P0.w * u, P0.y + P0.h * v, .42); }
}
function coasterPt(s, u) {
  const b = rideBottom(s), a = u * Math.PI * 2;
  return { x: s.cx + Math.cos(a) * (s.w / 2 - 1.1), y: b - 1.9 + Math.sin(a) * 1.05 - 1.5 * Math.max(0, Math.sin(a * 2)), a };
}
// where a rider (or the empty seat) of a ride is now, in world tiles; sit / swim says how to draw them
function seatPos(s, slot, T) {
  const b = rideBottom(s);
  if (RIDE_IMG()) switch (s.k) {             // painted rides: seats follow the pictures
    case 'carousel': { const G2 = RG.car, a = T * .6 + slot * Math.PI * 2 / 6, H = rH('car_base', G2.w), cy = b - H * (1 - G2.surf), bob = Math.sin(T * 2.4 + slot) * .18;
      return { x: s.cx + Math.cos(a) * G2.rx, y: cy + Math.sin(a) * G2.ry, lift: G2.saddle + bob, bob, sit: 1, a, flip: Math.sin(a) > 0 }; }
    case 'ferris': { const F = RG.fer, a = T * .18 + slot * Math.PI * 2 / 8, hx = s.cx + F.hubX, hy = b - rH('fer_stand', F.w) * (1 - F.hubY);
      return { x: hx + Math.cos(a) * F.at, y: hy + Math.sin(a) * F.at + F.seat, lift: 0, sit: 1, high: 1, ax: hx + Math.cos(a) * F.at, ay: hy + Math.sin(a) * F.at }; }
    case 'coaster': { const p = coasterImgPt(s, T * .045, slot); return { x: p.x, y: p.y + .22 - RG.coa.low, lift: 0, sit: 1, high: 1, rot: p.rot }; }
  }
  switch (s.k) {
    case 'carousel': { const a = T * .6 + slot * Math.PI * 2 / 6; return { x: s.cx + Math.cos(a) * (s.w / 2 - 1.4), y: b - 1.15 + Math.sin(a) * .85, lift: .3 + Math.sin(T * 2.4 + slot) * .14, sit: 1, a }; }
    case 'ferris': { const a = T * .22 + slot * Math.PI * 2 / 8, R = 3.1; return { x: s.cx + Math.cos(a) * R, y: b - 4.5 + Math.sin(a) * R + .6, lift: 0, sit: 1, high: 1 }; }
    case 'coaster': { const p = coasterPt(s, (T * .16 + slot * .04) % 1); return { x: p.x, y: p.y + .25, lift: 0, sit: 1, high: 1 }; }
    case 'pool': return { x: s.cx + Math.sin(T * .45 + slot * 1.9) * (s.w / 2 - 1.6), y: s.cy + Math.sin(T * .31 + slot * 2.7) * (s.h / 2 - 1.4) + .5, lift: 0, swim: 1 };
    case 'bumper': return { x: s.cx + Math.sin(T * .8 + slot * 2.1) * (s.w / 2 - 1.4), y: s.cy + .3 + Math.cos(T * .63 + slot * 1.3) * (s.h / 2 - 1.2), lift: .1, sit: 1, car: RIDE_COL[slot % RIDE_COL.length] };
    case 'shooting': return { x: s.cx - s.w / 2 + 1.7 + slot * 2.3, y: s.y + .1, lift: 0 };
  }
  return { x: s.x, y: s.y, lift: 0 };
}
function funPos(p) {
  const [k, sl] = String(p.fn || '').split(':'), s = STN('ride_' + k); if (!s) return null;
  if (k === 'bumper') return { x: p.rx + (p.ox || 0), y: p.ry + (p.oy || 0) + .32, lift: .1, sit: 1, car: RIDE_COL[(+sl || 0) % RIDE_COL.length], s, drive: 1 };
  if (k === 'pool') return { x: p.rx + (p.ox || 0), y: p.ry + (p.oy || 0) + .32, lift: 0, swim: 1, s, drive: 1 };   // you swim it yourself: drawn where you really are   // you drive it: drawn where you really are
  return { ...seatPos(s, +sl || 0, performance.now() / 1000), s };
}
// townsfolk riding along on the empty seats, so the park never looks dead (drawn only, they are not players)
const RIDE_NPC = {};
function rideNpc(k, i) {
  const key = k + i; let n = RIDE_NPC[key];
  if (!n) { const h = [...key].reduce((a, c) => a * 31 + c.charCodeAt(0) >>> 0, 11); n = RIDE_NPC[key] = { id: 'rn' + key, npc: 1, name: '', g: h % 2 ? 'f' : 'm', lk: { hair: ['brown', 'black', 'blonde', 'ginger'][h % 4], shirt: SHIRT_IDS[(h >> 3) % 4], pants: 'gray' }, f: 6, dz: [] }; }
  return n;
}
const RIDE_NPC_ON = { carousel: [1, 3, 4], ferris: [0, 2, 5, 7], coaster: [1, 2, 4], pool: [2, 6, 8] };
function drawRideNpc(s, i, X, Y, t) {
  const q = seatPos(s, i, t / 1000), n = rideNpc(s.k, i), k = TS * 1.55 / CH_REF, H = CH_REF * k;
  const px = q.x * TS + X, py = (q.y - q.lift) * TS + Y;
  if (s.k !== 'pool') drawSeatProp(s.k, px, py + (s.k === 'carousel' ? 0 : TS * .1), s.k === 'coaster' ? '#ffd45e' : RIDE_COL[i % RIDE_COL.length], q);
  ctx.save(); rideTilt(q, px, py);
  if (q.swim) { ctx.beginPath(); ctx.rect(px - TS, py - H * 1.2, TS * 2, H * .78); ctx.clip(); drawCharTo(ctx, n, px, py + Math.sin(t / 380 + i) * TS * .05, k, 'front', 0); }
  else drawCharTo(ctx, n, px, py, k, 'front', 0, false, true);
  ctx.restore();
  if (q.swim) { ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(px, py - H * .42, TS * .45 + Math.sin(t / 300 + i) * 2, TS * .13, 0, 0, 7); ctx.stroke(); swimFx(n.id, q.x, q.y - .42 * H / TS, t); }
  else drawSeatFront(s.k, px, py + (s.k === 'carousel' ? 0 : TS * .1), s.k === 'coaster' ? '#ffd45e' : RIDE_COL[i % RIDE_COL.length], q);
}
const rideTilt = (q, x, y) => { if (q?.rot) { const d = TS * (RG.coa.low - .1); ctx.translate(x, y + d); ctx.rotate(q.rot); ctx.translate(-x, -y - d); } };   // a rider leans with the coaster car (between ctx.save and restore)
// swimmers leave ripples and the odd splash
const SWIM_T = {};
function swimFx(id, x, y, t) {
  if ((SWIM_T[id] || 0) > t) return; SWIM_T[id] = t + 650 + Math.random() * 500;
  FX.ring(x, y, '#ffffff', 900, .7); if (Math.random() < .35) FX.burst(x, y - .1, '#d8f2ff', 5);
}
const ridersOf = k => { const used = new Set(); for (const p of P.values()) if (p.pose === 'fun' && String(p.fn).startsWith(k + ':')) used.add(+String(p.fn).split(':')[1]); return used; };
// the painted seat of a ride: all of it, or (f '_f') only what is in front of the rider
function seatPic(k, x, y, col, q, f = '') {
  const u = TS, y0 = y - u * .1;
  if (k === 'carousel') rdraw('car_horse', x, y + RG.car.saddle * u, RG.car.horse / rH('car_horse', 1), .46, 1, !!q?.flip);
  else if (k === 'ferris') rdraw('fer_gondola' + f, x, y0 - RG.fer.seat * u, RG.fer.gw, .5, 0);
  else if (k === 'coaster') rdraw('coaster_car' + f, x, y0 + RG.coa.low * u, RG.coa.car, RG.coa.seat, 1, !!q?.flip, q?.rot);
  else if (k === 'bumper') rdraw('bump_car' + f, x, y0 + RG.bump.low * u, RG.bump.w, RG.bump.seat, 1, false, 0, null, tinted('bump_car' + f, col));
}
// what a rider sits in: a horse, a gondola, a coaster car, a bumper car
function drawSeatProp(k, x, y, col, q) {
  const u = TS;
  if (RIDE_IMG() && k !== 'pool') { seatPic(k, x, y, col, q); return; }
  ctx.save(); ctx.translate(x, y);
  if (k === 'carousel') {             // a white horse on a golden pole
    ctx.fillStyle = '#e8c45a'; ctx.fillRect(-u * .04, -u * 1.6, u * .08, u * 1.6);
    ctx.fillStyle = '#fff7f0'; ctx.strokeStyle = '#7a5a46'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.ellipse(0, -u * .35, u * .38, u * .2, 0, 0, 7); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(u * .36, -u * .62, u * .13, u * .22, -.5, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = col; ctx.fillRect(-u * .14, -u * .55, u * .28, u * .1);
  } else if (k === 'ferris') {        // a hanging gondola
    ctx.strokeStyle = '#5b5f73'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, -u * 1.1); ctx.lineTo(0, -u * .75); ctx.stroke();
    ctx.fillStyle = col; ctx.strokeStyle = '#3a3448'; ctx.beginPath(); ctx.roundRect(-u * .42, -u * .78, u * .84, u * .7, u * .16); ctx.fill(); ctx.stroke();
  } else if (k === 'coaster' || k === 'bumper') {   // a little car
    ctx.fillStyle = col; ctx.strokeStyle = '#2d2a38'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(-u * .48, -u * .42, u * .96, u * .5, u * .18); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(-u * .36, -u * .38, u * .5, u * .08);
    if (k === 'bumper') { ctx.strokeStyle = '#555'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-u * .3, -u * .42); ctx.lineTo(-u * .3, -u * 1.5); ctx.stroke(); }
  }
  ctx.restore();
}
// the part of the seat in front of the rider (gondola front, car body) so they look like they sit inside
function drawSeatFront(k, x, y, col, q) {
  const u = TS; if (k !== 'ferris' && k !== 'coaster' && k !== 'bumper') return;
  if (RIDE_IMG()) { seatPic(k, x, y, col, q, '_f'); return; }
  ctx.save(); ctx.translate(x, y); ctx.fillStyle = col; ctx.strokeStyle = '#2d2a38'; ctx.lineWidth = 2;
  if (k === 'ferris') { ctx.beginPath(); ctx.roundRect(-u * .42, -u * .36, u * .84, u * .32, u * .1); ctx.fill(); ctx.stroke(); }
  else { ctx.beginPath(); ctx.roundRect(-u * .5, -u * .24, u * 1, u * .3, u * .12); ctx.fill(); ctx.stroke(); }
  ctx.restore();
}
function arenaFront(s, X, Y) { if (RIDE_IMG()) rdraw('bumper', s.cx * TS + X, rideBottom(s) * TS + Y, s.w, .5, 1, false, 0, [RG.bumper.front, 1]); }
// the painted version of a ride (true when drawn); moving seats of empty slots are drawn here, riders' seats with the riders
function drawRideImg(s, X, Y, t, used, npcs) {
  const T = t / 1000, P2 = (x, y) => [x * TS + X, y * TS + Y], b = rideBottom(s);
  const seats = n => { const out = []; for (let i = 0; i < n; i++) if (!used.has(i)) out.push([i, seatPos(s, i, T)]); return out; };
  if (s.k === 'carousel') {
    const [x, y] = P2(s.cx, b), K = RG.car, mid = b - rH('car_base', K.w) * (1 - K.surf); let pole = 0; rdraw('car_base', x, y, K.w);
    const all = [...seats(6), ...npcs.map(i => [i, seatPos(s, i, T), 1])].sort((a, c) => a[1].y - c[1].y); all.push(0);   // horses and townsfolk behind the pole, the pole, those in front of it
    for (const o of all) {
      if (!pole && (!o || o[1].y > mid)) { pole = 1; rdraw('car_base', x, y, K.w, .5, 1, false, 0, [0, K.back]); }
      if (!o) break; if (o[2]) { if (chImg) drawRideNpc(s, o[0], X, Y, t); continue; }
      const q = o[1], [hx, hy] = P2(q.x, q.y - q.lift); drawSeatProp('carousel', hx, hy, RIDE_COL[o[0]], q);
    }
    return true;
  }
  if (s.k === 'ferris') {
    const F = RG.fer, [x, y] = P2(s.cx, b); rdraw('fer_stand', x, y, F.w);
    const [hx, hy] = P2(s.cx + F.hubX, b - rH('fer_stand', F.w) * (1 - F.hubY)); rdraw('fer_wheel', hx, hy, F.R * 2, .5, .5, false, T * .18);
    for (const [i, q] of seats(8)) { const [gx, gy] = P2(q.x, q.y); drawSeatProp('ferris', gx, gy + TS * .1, RIDE_COL[i], q); drawSeatFront('ferris', gx, gy + TS * .1, RIDE_COL[i], q); }
    return true;
  }
  if (s.k === 'coaster') {
    const [x, y] = P2(s.cx, b); rdraw('coaster', x, y, RG.coa.w);
    for (const [i, q] of seats(6)) { const [cx, cy] = P2(q.x, q.y); drawSeatProp('coaster', cx, cy + TS * .1, '#ffd45e', q); }
    return true;
  }
  if (s.k === 'pool') {   // the painted pool, light playing on its water; the swimmers are drawn by drawRideThing
    const x0 = s.cx - s.w / 2, y0 = s.cy - s.h / 2, [px, py] = P2(s.cx, b); rdraw('pool', px, py, s.w);
    if (!FX_LOW) for (let i = 0; i < 14; i++) { const a = Math.sin(T * .9 + i * 2.4); if (a <= 0) continue;
      const [gx, gy] = P2(x0 + 1.2 + (i * 3.71 % 8.2) + Math.sin(T * .35 + i) * .25, y0 + 1.5 + (i * 1.93 % 3.6)), w = TS * (.22 + (i % 3) * .1); ctx.fillStyle = `rgba(255,255,255,${(a * .5).toFixed(2)})`; ctx.fillRect(Math.round(gx), Math.round(gy), Math.round(w), Math.max(1, Math.round(TS / 20))); ctx.fillRect(Math.round(gx + w * .35), Math.round(gy + TS / 14), Math.round(w * .45), Math.max(1, Math.round(TS / 24))); }
    { const [rx, ry] = P2(x0 + s.w - 1.4, y0 + s.h + .95); rdraw('pool_ring', rx, ry, .8, .5, 1); }
    { const [ux, uy] = P2(x0 + s.w + 1.3, y0 + 2.2); rdraw('pool_umbrella', ux, uy, 1.9, .5, 1); }   // (one: the café table by the pool has its own)
    return true;
  }
  if (s.k === 'bumper') {   // steel floor inside a padded wall; the wall's near side goes over the cars: arenaFront
    const [px, py] = P2(s.cx, b); rdraw('bumper', px, py, s.w);
    for (const [i, q] of seats(4)) { const [cx, cy] = P2(q.x, q.y); drawSeatProp('bumper', cx, cy + TS * .1, q.car, q); drawSeatFront('bumper', cx, cy + TS * .1, q.car, q); }
    return true;
  }
  return false;
}
