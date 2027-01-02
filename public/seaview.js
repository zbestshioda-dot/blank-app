'use strict';
/* 🛖 the village on the water (server/seaplan.js): its decks. Every deck there meets another one, so they are drawn tile by tile (the piers of the
   town are one long picture each: pierTile in drawtile.js). Painted into the ground pieces. Below them the scene: SEAV_SCENE, by step of the repair (seafix.js, server/seavillage.js). (part of game.js: `//#part seaview.js`) */
let SEA_A;
const inSeaV = (x, y) => { if (SEA_A === undefined) SEA_A = G.areas?.find(a => a.id === 'sea') || null; return !!SEA_A && x >= SEA_A.x && y >= SEA_A.y && x < SEA_A.x + SEA_A.w && y < SEA_A.y + SEA_A.h; };
const DK = { w: ['#a96d43', '#b57648', '#bf8050', '#b87a4c'], gap: '#5f3b2c', hi: '#d79a63', nail: '#6d4430', rim: '#8a5536', rimHi: '#e0a66c', post: '#70452f', postHi: '#a86f47', postDk: '#472b20' };
// one tile = 48 art pixels, like everything else in the town
function dkPen(px, py) { const k = Math.ceil(TS) / 48, x0 = Math.round(px), y0 = Math.round(py); return (c, x, y, w, h) => { ctx.fillStyle = c; const a = Math.round(x * k), b = Math.round(y * k); ctx.fillRect(x0 + a, y0 + b, Math.max(1, Math.round((x + w) * k) - a), Math.max(1, Math.round((y + h) * k) - b)); }; }
function deckTile(tx, ty, px, py) {
  const B = dkPen(px, py), on = (a, b) => pT(tx + a, ty + b) === 'p', N = on(0, -1), E = on(1, 0), S = on(0, 1), W = on(-1, 0);
  for (let i = 0; i < 4; i++) {   // four planks a tile, each three tiles long, their ends stepped
    const row = ty * 4 + i, off = (row * 5) % 12, u = tx * 4 + off, id = Math.floor(u / 12), y = i * 12, cut = (12 - u % 12) % 12;   // cut: quarter tiles until the next joint
    const paint = (from, to, k) => { B(DK.w[Math.floor(hash(k, row) * 4)], from, y, to - from, 12); B(DK.hi, from, y, to - from, 1); if (hash(row, k) > .55) B('#83503455', from + 5, y + 5, Math.min(22, to - from - 8), 1); };
    if (cut > 0 && cut < 4) { paint(0, cut * 12, id); paint(cut * 12, 48, id + 1); } else paint(0, 48, id);
    B(DK.gap, 0, y + 11, 48, 1);
    if (cut < 4) { const x = cut * 12; B(DK.gap, x, y, 1, 12); B(DK.nail, x + 3, y + 5, 2, 2); if (x > 4) B(DK.nail, x - 4, y + 5, 2, 2); }
  }
  // a beam along every open side
  if (!W) { B(DK.rim, 0, 0, 5, 48); B(DK.rimHi, 1, 0, 1, 48); B(DK.gap, 5, 0, 1, 48); }
  if (!E) { B(DK.rim, 43, 0, 5, 48); B(DK.gap, 42, 0, 1, 48); B(DK.gap, 47, 0, 1, 48); }
  if (!N) { B(DK.gap, 0, 0, 48, 1); B(DK.rim, 0, 1, 48, 4); B(DK.rimHi, 0, 1, 48, 1); B(DK.gap, 0, 5, 48, 1); }
  if (!S) { B(DK.gap, 0, 41, 48, 1); B(DK.rim, 0, 42, 48, 6); B(DK.rimHi, 0, 42, 48, 1); }
  for (const [open, x, y] of [[!N && !W, 0, 0], [!N && !E, 38, 0], [!S && !W, 0, 38], [!S && !E, 38, 38]]) if (open) {   // a round post head at every corner, tied with rope
    B(DK.postDk, x, y, 10, 10); B(DK.postHi, x + 1, y + 1, 8, 7); B('#c98e5c', x + 2, y + 2, 5, 3); B(DK.post, x + 1, y + 8, 8, 1);
  }
}
function deckWater(tx, ty, px, py) {   // the sea beside a deck: its front with the posts it stands on, its shade
  const on = (a, b) => pT(tx + a, ty + b) === 'p', B = dkPen(px, py);
  if (on(-1, 0)) { B('#0a2a441f', 0, 0, 12, 48); B('#0a2a441f', 0, 0, 6, 48); }
  if (svGap(tx, ty)) return deckGone(tx, ty, B);
  if (!on(0, -1)) return;
  B('#0a2a4459', 0, 0, 48, 20); B('#0a2a442e', 0, 20, 48, 8);
  B(DK.postDk, 0, 0, 48, 8); B(DK.post, 0, 1, 48, 5); B(DK.postHi, 0, 1, 48, 1);
  const leg = x => { B('#d9f4f033', x - 5, 30, 18, 3); B(DK.postDk, x - 1, 6, 10, 26); B(DK.post, x, 6, 8, 25); B(DK.postHi, x + 1, 6, 2, 24); B('#2f5a5c', x, 27, 8, 4); B('#e9fbf6b0', x - 4, 31, 16, 1); B('#e9fbf670', x - 7, 33, 9, 1); B('#e9fbf670', x + 6, 33, 9, 1); };
  if (!on(-1, -1)) leg(1); if (!on(1, -1)) leg(39); if ((tx & 1) === 0) leg(20);
}

// ---- what is broken: the posts that are left of a deck, and its planks in the water
const svStep = () => SVV?.step ?? G.sea?.step ?? 0;
function svGap(tx, ty) { const L = G.sea?.decks; if (!L || !SEA_A) return 0; const x = tx - SEA_A.x, y = ty - SEA_A.y; for (let i = svStep(); i < L.length; i++) if (L[i].some(r => x >= r[0] && x <= r[2] && y >= r[1] && y <= r[3])) return i + 1; return 0; }
function deckGone(tx, ty, B) {
  const near = [[-1, 0], [1, 0], [0, -1], [0, 1]].some(([a, b]) => pT(tx + a, ty + b) === 'p'), r = hash(tx + 31, ty + 17) * 2, q = hash(ty + 11, tx + 5) * 2;   // (hash gives 0 to .5)
  if (pT(tx, ty - 1) === 'p') { B('#0a2a4459', 0, 0, 48, 20); B(DK.postDk, 0, 0, 48, 8); B(DK.post, 0, 1, 48, 5); B(DK.postHi, 0, 1, 48, 1); }
  const post = (x, y, h) => { B('#0a2a4440', x - 4, y + 2, 21, 6); B(DK.postDk, x - 1, y - h - 1, 13, h + 4); B(DK.post, x, y - h, 11, h + 2); B(DK.postHi, x + 1, y - h, 3, h); B('#c98e5c', x, y - h, 4, 3); B('#8a5536', x + 6, y - h + 3, 5, 2); B('#2f5a5c', x, y - 2, 11, 4); B('#e9fbf6b0', x - 5, y + 2, 21, 1); B('#e9fbf670', x - 9, y + 4, 12, 1); B('#e9fbf670', x + 9, y + 4, 12, 1); };
  if (near ? r > .3 : r > .62) post(4 + Math.floor(q * 26), 34, 11 + Math.floor(r * 17));
  if (q > .66) for (let i = 0; i < (q > .85 ? 2 : 1); i++) { const x = 1 + Math.floor(r * 12) + i * 5, y = 5 + Math.floor(hash(tx, ty + 3) * 40) + i * 11; B('#0a2a4438', x + 1, y + 7, 32, 3); B(DK.postDk, x - 1, y - 1, 34, 9); B(DK.w[i + 1], x, y, 32, 7); B(DK.hi, x, y, 32, 1); B(DK.nail, x + 2, y + 3, 2, 2); B(DK.postDk, x + 28, y - 1, 5, 3); B('#e9fbf690', x - 3, y + 9, 36, 1); }
}
// ---- the pictures (tools/sea_art.py): name, its foot x, y inside the map, from which finished step, until which (not in), look (bob = it floats, sc = size)
let SVJ = null, SVI = null, svAsked = false;
function svLoad() { if (svAsked) return; svAsked = true; artSheet('assets/sea.json?v=2', seaFile('sea'), (im, j) => { SVJ = j; SVI = im; }); }
const SEAV_SCENE = [
  ['home1_0', 5, 20.1, 0, 1], ['home1', 5, 20.1, 1], ['home2_0', 5, 30.1, 0, 3], ['home2', 5, 30.1, 3], ['home3_0', 12.8, 30.1, 0, 3], ['home3', 12.8, 30.1, 3], ['shut', 39.5, 6.1],
  ['tower_0', 24.5, 8.1, 0, 5], ['tower', 24.5, 8.1, 5], ['phaiboat', 20.1, 30.9, 0, 9, { bob: 1 }],
  ['boat1', 35.1, 20.05, 2, 9, { bob: 1 }], ['boat2', 39.6, 20, 2, 9, { bob: 1 }], ['boat3', 35.1, 26.3, 2, 9, { bob: 1 }], ['boat4', 39.6, 26.35, 2, 9, { bob: 1 }],
  ['board', 28.5, 24.9], ['pot', 19.9, 22.25], ['rack', 31.9, 17.95], ['lamp', 22.4, 16.95], ['lamp', 26.7, 16.95], ['lamp', 22.4, 26.8], ['lamp', 26.9, 26.8], ['pole', 16.4, 16.7], ['pole', 32.6, 16.7], ['pole', 16.4, 26.9], ['pole', 32.6, 26.9],
  ['pole', 23.05, 28.7], ['pole', 25.95, 28.7], ['lamp', 22.9, 35.3], ['lamp', 20.5, 9.7], ['lamp', 28.6, 9.7], ['lamp', 11.3, 20.3, 1], ['lamp', 2.5, 22.8, 1], ['wash', 5.4, 22.9, 1], ['lamp', 10, 29.8, 3], ['lamp', 2.4, 31.8, 3], ['bench', 3.1, 31.85, 3],
  ['lamp', 33.3, 22.9, 2], ['lamp', 42.4, 24.8, 2], ['lamp', 45.6, 18.9, 2], ['rack', 43.9, 18.95, 2], ['traps', 45.3, 20.8, 2], ['lamp', 30.2, 7.3, 5], ['lamp', 42.7, 8.7, 5], ['lamp', 4.5, 35.8, 4], ['lamp', 14.5, 35.8, 4], ['basket', 31.1, 26, 0], ['traps', 31.9, 25.85],
];
// pieces of the town's own atlas that dress it: [name, x, y, from step, size]
const SV_TOWN = [['hy_jar2', 16.6, 17.8], ['hy_jar', 17.6, 17.7], ['d_nets', 31.6, 26.9], ['o_potpalm', 29.8, 17.3, 0, .8], ['gg03', 29.3, 21.9, 0, .8], ['barrel', 20.4, 7], ['crate', 28.5, 7.1], ['d_coconut', 30.6, 25.9], ['firewood', 18, 20.9, 0, .8], ['s_island', 9.5, 9.5, 0, .9], ['d_ringpost', 25.8, 31.4], ['d_shells', 23.3, 30.9], ['d_shells', 15.4, 31.7, 3], ['barrel', 42.5, 18.9, 2]];
// strings of lanterns: [x, y] of one post and the next, how high (tiles)
const SV_LINES = [[16.4, 16.7, 22.4, 16.9], [26.7, 16.9, 32.6, 16.7], [16.4, 26.9, 22.4, 26.8], [26.9, 26.8, 32.6, 26.9], [22.4, 16.9, 26.7, 16.9], [23.05, 28.7, 25.95, 28.7]];
function svPic(n, x, y, X, Y, o) {
  const s = SVJ?.s[n]; if (!s || !SVI?.naturalWidth) return; const k = TS / 48 / SVJ.k * (o?.sc || 1), w = s[2] * k, h = s[3] * k, px = x * TS + X - w / 2, py = y * TS + Y - h + s[4] * k;
  if (px > VW || py > VH || px + w < 0 || py + h < 0) return; const q = v => Math.round(v * DPR) / DPR; ctx.imageSmoothingEnabled = true; ctx.drawImage(SVI, s[0], s[1], s[2], s[3], q(px), q(py), q(w), q(h));
}
const svNight = () => { const h = hourNow(); return h >= 18.5 || h < 5.5 ? 1 : h >= 17.5 ? h - 17.5 : h < 6.5 ? 6.5 - h : 0; };
const svLine = (L, t) => { const [x0, y0, x1, y1, up = 1.95] = L, n = Math.max(3, Math.round(Math.abs(x1 - x0) * 1.05)), P = []; for (let i = 0; i <= n * 2; i++) { const u = i / n / 2; P.push([x0 + (x1 - x0) * u, y0 + (y1 - y0) * u - up + 4 * .42 * u * (1 - u), i % 2, Math.sin(t / 900 + i * .7 + x0) * .05]); } return P; };
function svEnts(ents, vis) {
  svLoad(); const A = SEA_A || (inSeaV(0, 0), SEA_A); if (!A) return; const S = svStep(), now = performance.now(), X0 = A.x, Y0 = A.y;
  ents.push([-1e8, 41, { draw(X, Y) { svFrame(X, Y); svNets(X, Y, now); if (vis(X0 + 24.5, Y0 + 21, 4)) svPic('rug', X0 + 24.5, Y0 + 23.1, X, Y); } }]);
  for (const [n, x, y, from = 0, to = 9, o] of SEAV_SCENE) if (S >= from && S < to && vis(X0 + x, Y0 + y, 9)) ents.push([Y0 + y, 41, { draw(X, Y) { svPic(n, X0 + x, Y0 + y + (o?.bob ? Math.sin(now / 1100 + x) * .035 : 0), X, Y, o); } }]);
  for (const [n, x, y, from = 0, sc = 1] of SV_TOWN) if (S >= from && vis(X0 + x, Y0 + y, 5)) ents.push([Y0 + y, 41, { draw(X, Y) { spr(n, X0 + x, Y0 + y, X, Y, sc); } }]);
  for (const L of SV_LINES) if (vis(X0 + L[0], Y0 + L[1], 9) || vis(X0 + L[2], Y0 + L[3], 9)) ents.push([Y0 + Math.max(L[1], L[3]) + .01, 41, { draw(X, Y) {
    const P = svLine(L, now); ctx.lineWidth = Math.max(1.5, TS * .035); ctx.strokeStyle = '#4a2c1e'; ctx.beginPath(); P.forEach(([x, y], i) => ctx[i ? 'lineTo' : 'moveTo']((X0 + x) * TS + X, (Y0 + y) * TS + Y)); ctx.stroke();
    P.forEach(([x, y, l, w], i) => l && svPic('lan' + ((i >> 1) % 3), X0 + x + w, Y0 + y + .5, X, Y));
  } }]);
  if (!FX_LOW && vis(X0 + 19.9, Y0 + 21, 3)) ents.push([Y0 + 22.3, 41, { draw(X, Y) { for (let i = 0; i < 4; i++) { const u = (now / 2600 + i / 4) % 1; ctx.fillStyle = `rgba(255,250,240,${(.34 * (1 - u) * Math.min(1, u * 6)).toFixed(3)})`; ctx.beginPath(); ctx.arc((X0 + 19.9 + Math.sin(now / 700 + i * 2) * .1 + (i % 2 ? .12 : -.12)) * TS + X, (Y0 + 20.85 - u * 1.2) * TS + Y, TS * (.07 + u * .13), 0, 7); ctx.fill(); } } }]);
  const q = G.stations.find(s => s.type === 'seafix' && s.fix === S); if (q && vis(q.x, q.y, 5)) svSite(q, ents);
}
// the spot that is being mended: what has been brought lies there, more of it the nearer the step is to done
const SV_PILE = [[-.2, -2.1], [.9, -2.2], [-.55, -.6], [.5, -.4], [-.3, -1.5]];
function svSite(q, ents) {
  const p = SV_PILE[q.fix] || [0, 0], k = SVV?.pct || 0, x = q.x + p[0], y = q.y + p[1];
  for (const [n, dx, dy, from, sc] of [['firewood', 0, 0, 0, .8], ['crate', .8, .05, 15, .75], ['firewood', -.45, .25, 35, .7], ['crate', .55, .35, 60, .75]]) if (k >= from) ents.push([y + dy, 41, { draw(X, Y) { spr(n, x + dx, y + dy, X, Y, sc); } }]);
}
// 🔨 the frame of the deck that is being built grows over the water with every piece that is brought
function svFrame(X, Y) {
  const i = svStep(), L = G.sea?.decks?.[i], q = G.stations.find(s => s.type === 'seafix' && s.fix === i), k = (SVV?.pct || 0) / 100; if (!L || !q || !k) return;
  const A = SEA_A, T = L.flatMap(([a, b, c, d]) => { const o = []; for (let y = b; y <= d; y++) for (let x = a; x <= c; x++) o.push([A.x + x, A.y + y]); return o; }).sort((a, b) => Math.hypot(a[0] + .5 - q.x, a[1] + .5 - q.y) - Math.hypot(b[0] + .5 - q.x, b[1] + .5 - q.y));
  for (const [x, y] of T.slice(0, Math.ceil(T.length * k))) { const px = x * TS + X, py = y * TS + Y; if (px < -TS || py < -TS || px > VW || py > VH) continue; const B = dkPen(px, py); B(DK.postDk, 0, 2, 48, 7); B(DK.w[1], 0, 3, 48, 5); B(DK.hi, 0, 3, 48, 1); B(DK.postDk, 2, 0, 7, 48); B(DK.w[0], 3, 0, 5, 48); B(DK.hi, 3, 0, 1, 48); if ((x + y) % 3 === 0) { B(DK.postDk, 9, 20, 39, 11); B(DK.w[2], 9, 21, 39, 9); B(DK.hi, 9, 21, 39, 1); } }
}
// 🐟 the pens (step 4): a net on floats, and what swims in it
const SV_PENS = [[5, 32, 4, 3], [10, 32, 4, 3]];
function svNets(X, Y, t) {
  if (svStep() < 4) return; const u = TS / 48;
  SV_PENS.forEach(([x, y, w, h], i) => { const px = (SEA_A.x + x) * TS + X, py = (SEA_A.y + y) * TS + Y, pw = w * TS, ph = h * TS; if (px > VW || py > VH || px + pw < 0 || py + ph < 0) return;
    ctx.fillStyle = 'rgba(8,38,60,.34)'; ctx.fillRect(px, py, pw, ph);
    for (let k = 0; k < 7; k++) { const a = t / (2600 + k * 420) * (k % 2 ? 1 : -1) + k * 1.9, cx = px + pw * (.5 + .34 * Math.cos(a) * (1 - k * .06)), cy = py + ph * (.5 + .3 * Math.sin(a) * (1 - k * .05)), d = Math.atan2(Math.cos(a) * ph * .3, -Math.sin(a) * pw * .34) + (k % 2 ? 0 : Math.PI), c = ['#f3a25d', '#9fd6d0', '#f0c86a', '#7fb4c9'][(k + i) % 4];
      ctx.save(); ctx.globalAlpha = .85; ctx.translate(cx, cy); ctx.rotate(d); ctx.fillStyle = 'rgba(6,28,44,.5)'; ctx.beginPath(); ctx.ellipse(0, 5 * u, 10 * u, 3 * u, 0, 0, 7); ctx.fill(); ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(0, 0, 10 * u, 4 * u, 0, 0, 7); ctx.fill(); const s = Math.sin(t / 90 + k) * 2 * u; ctx.beginPath(); ctx.moveTo(-8 * u, 0); ctx.lineTo(-15 * u, -4 * u + s); ctx.lineTo(-15 * u, 4 * u + s); ctx.fill(); ctx.restore(); }
    ctx.strokeStyle = 'rgba(226,240,232,.3)'; ctx.lineWidth = Math.max(1, u); ctx.beginPath(); for (let a = -ph; a < pw; a += 16 * u) { const x0 = Math.max(0, a), x1 = Math.min(pw, a + ph); ctx.moveTo(px + x0, py + x0 - a); ctx.lineTo(px + x1, py + x1 - a); ctx.moveTo(px + x0, py + ph - (x0 - a)); ctx.lineTo(px + x1, py + ph - (x1 - a)); } ctx.stroke();
    for (let k = 0; k <= w * 2; k++) for (const e of [0, 1]) { const fx = px + pw * k / (w * 2), fy = py + (e ? ph - 5 * u : 5 * u) + Math.sin(t / 600 + k) * u; ctx.fillStyle = k % 2 ? '#e8604c' : '#f6efd9'; ctx.beginPath(); ctx.arc(fx, fy, 4.5 * u, 0, 7); ctx.fill(); ctx.strokeStyle = '#3b2416'; ctx.lineWidth = Math.max(1, u); ctx.stroke(); }
  });
}
// 🌙 after dark: lanterns, windows, the lamp on the tower (soft light only, no beam)
const SV_LIT = [['home1', -2.38, -3, 1.3], ['home1', 2.38, -3, 1.3], ['home1', 0, -2.3, 1.2], ['home2', -2.23, -3, 1.3], ['home2', 2.23, -3, 1.3], ['home2', 0, -2.3, 1.2], ['home3', -1.96, -2.6, 1.2], ['home3', 1.96, -2.6, 1.2], ['home3', 0, -2.1, 1], ['home3', 0, -3.9, .9], ['tower', 0, -5.9, 3.6, .8], ['boat1', 0, -2, 2], ['boat2', 0, -2, 2], ['boat3', 0, -2, 2], ['boat4', 0, -2, 2], ['lamp', .28, -1.35, 2, .62], ['shut', -1.4, -2.9, .7, .22], ['pot', 0, -.3, 2.3, .7]];
function svGlow(X, Y, t) {
  const n = svNight(); if (!n || drawArea?.id !== 'sea' || !SEA_A) return; const S = svStep(), X0 = SEA_A.x, Y0 = SEA_A.y; ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const g = (x, y, r, a) => { const px = (X0 + x) * TS + X, py = (Y0 + y) * TS + Y, R = r * TS; if (px > -R && py > -R && px < VW + R && py < VH + R) glowAt(glowImg('255,190,104', R, R, [[0, 1], [.25, .62], [.55, .2], [.8, .05], [1, 0]]), px, py, a * n * (.94 + Math.sin(t / 620 + x * 3) * .06)); };
  for (const [nm, x, y, from = 0, to = 9] of SEAV_SCENE) if (S >= from && S < to) for (const [k, dx, dy, r, a = .42] of SV_LIT) if (k === nm) g(x + dx, y + dy, r, a);
  if (!FX_LOW) for (const L of SV_LINES) for (const [x, y, l] of svLine(L, t)) if (l) g(x, y + .28, .62, .4);
  ctx.restore();
}
