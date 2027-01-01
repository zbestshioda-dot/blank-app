'use strict';
// 🗺️ place signs (part of game.js: the server puts it back in place, see server/static.js)
// placeSign()  the place you walk into: a small picture of it + its name, at the top of the screen, gone in 2 seconds.
//              Small and out of the way on purpose (user-set 23 Dec: "อย่าให้บังจนน่ารำคาญ"): never near the player, not again for a minute
// turfPaint()  a district a gang holds: its tag sprayed on the road in the gang's colour, UNDER people, lamps and buildings; fades away
const EMB_V = 1, EMB = ['bank', 'square', 'market', 'lake', 'fun', 'temple', 'housing', 'toxic'];   // assets/emblems.webp, cut by tools/cut_emblems.py
const PB = { id: null, t: 0, seen: {} }, SIGN_GAP = 60e3, TURF_GAP = 150e3;   // the same district again: not before this
let DIST = [];   // gang districts (server/district.js): { id, n, at: { map: [[x0, y0, x1, y1], …] or 1 = all of it }, g: holder gang | null }
const distAt = (area, x, y) => DIST.find(d => d.at?.[area] === 1 || d.at?.[area]?.some?.(r => x >= r[0] && x < r[2] && y >= r[1] && y < r[3]));
const DIST_AT = { bank: [25, 17.5], square: [24, 32], market: [78, 32], lake: [31, 69.5], temple: [84, 77], fun: [19, 91] };   // where the name fits on the big map of the town: on a road or the water, clear of the pins
const distEdges = R => {   // the outline of a district made of several boxes: [x0, y0, x1, y1] lines, none between two of its own boxes
  const own = (x, y) => R.some(r => x > r[0] && x < r[2] && y > r[1] && y < r[3]), out = [];
  for (const r of R) for (const [x, y, n, dx, dy, ox, oy] of [[r[0], r[1], r[2] - r[0], 1, 0, 0, -.5], [r[0], r[3], r[2] - r[0], 1, 0, 0, .5], [r[0], r[1], r[3] - r[1], 0, 1, -.5, 0], [r[2], r[1], r[3] - r[1], 0, 1, .5, 0]]) {
    let s = -1; for (let i = 0; i <= n; i++) { const e = i < n && !own(x + dx * (i + .5) + ox, y + dy * (i + .5) + oy); if (e && s < 0) s = i; if (!e && s >= 0) { out.push([x + dx * s, y + dy * s, x + dx * i, y + dy * i]); s = -1; } }
  }
  return out;
};
function placeSign(n, { pre = '', e = '', ic = '', sea = '' } = {}) {
  const i = EMB.indexOf(e), p = i < 0 && ic ? pxAt(ic) : undefined, d = document.createElement('div'), t = esc(n); d.className = 'kBan place';
  d.style.setProperty('--n', Math.max(4, (window.tr ? window.tr(n) : n).replace(/[\u0E31\u0E34-\u0E3A\u0E47-\u0E4E]/g, '').length));   // letters that take room: a long name gets smaller ones, always one line
  d.innerHTML = (sea ? `<i class="plE sea" style="background-position-x:${SEA_IC.indexOf(sea) / 3 * 100}%"></i>` : i >= 0 ? `<i class="plE" style="background-image:url(assets/emblems.webp?v=${EMB_V});background-position-x:${i / (EMB.length - 1) * 100}%"></i>` : p !== undefined ? `<i class="plE ic" style="background-position:${p % PXI.cols / (PXI.cols - 1) * 100}% ${Math.floor(p / PXI.cols) / (PXI.rows - 1) * 100}%"></i>` : '')
    + `<span>${pre ? `<small>${esc(pre)}</small>` : ''}<b><u aria-hidden="true">${t}</u><em>${t}</em></b></span>`;
  stage(d, 2200, { top: true, brief: true, high: true });
}
function placeBan(now) {   // walked or warped into another place -> its name for a moment (silent the first time after login)
  if (now - PB.t < 300 || !G || !me) return; PB.t = now;
  const s = P.get(myId); if (!s) return;
  const A = G.areas.find(r => r.in && s.x >= r.x && s.x < r.x + r.w && s.y >= r.y && s.y < r.y + r.h) || areaOf(s.x, s.y);
  const own = A?.yard && wd?.houses?.[A.house]?.[0]; if (A?.yard && !own && now - (PB.y ||= now) < 3000) return; PB.y = 0;   // the owner's name comes a moment after you
  const ds = A && distAt(A.id, s.x, s.y), key = A && A.id + (ds ? '|' + ds.id : '');
  if (!A || key === PB.id) return; const first = !PB.id; PB.id = key; if (first || !A.name) return;
  const k = ds ? ds.id : key, old = PB.seen[k] || -1e9; if (now - old < SIGN_GAP) return;   // back and forth over a border: quiet
  PB.seen[k] = now;
  if (ds) { const full = 'ย่าน' + ds.n, en = window.tr ? window.tr(full) : full; placeSign(en === full ? ds.n : en, { pre: en === full ? 'ย่าน' : '', e: ds.id }); if (ds.g && now - (PB.seen['g' + k] || -1e9) > TURF_GAP) { PB.seen['g' + k] = now; turfPaint(ds.g); } return; }
  placeSign(own ? A.house === me.house ? 'บ้านของฉัน' : `บ้านของ ${own}` : A.name, { e: A.yard ? 'housing' : A.id });
}
// ---- 🎨 the gang's tag on the road
const TURF = { c: null }, TURF_ART = new Map(), TURF_MS = 5200, TURF_U = 48;   // TURF_U: art pixels a tile, like the rest of the town
const turfKey = g => `${g.name}|${g.color}|${g.icon}|${window.tr?.('ย่าน')}`;
const turfFont = n => document.fonts.load('40px "LT Spray"', n + 'กA').catch(() => { });
function turfReady() {   // the tags are made ahead of time, one at a time while nothing else is going on: none is made while you walk
  const L = DIST.filter(d => d.g && !TURF_ART.has(turfKey(d.g))).map(d => d.g); if (!L.length) return;
  const idle = window.requestIdleCallback || (f => setTimeout(f, 300));
  turfFont(L.map(g => g.name).join('')).then(() => { const go = () => { const g = L.shift(); if (!g) return; try { turfArt(g); } catch { } idle(go); }; setTimeout(() => idle(go), 2500); });
}
function turfArt(g) {
  const key = turfKey(g); if (TURF_ART.has(key)) return TURF_ART.get(key);
  const F = '"LT Spray",Kodchasan,"Noto Sans Thai",sans-serif', INK = '#2a1620', PAPER = '#fff4dc', top = 'ถิ่นแก๊ง';
  const mix = (a, b, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
  let col = /^#[0-9a-f]{6}$/i.test(g.color) ? g.color : '#e0584a'; { const [r, v, b] = [1, 3, 5].map(i => parseInt(col.slice(i, i + 2), 16) / 255), lum = r * .3 + v * .59 + b * .11; if (lum < .46) col = mix(col, '#ffffff', (.46 - lum) * 1.1); }   // a dark colour is made lighter: it is read on a dark road
  let sd = 7; for (const ch of g.name) sd = (sd * 31 + ch.charCodeAt(0)) >>> 0; const rnd = () => (sd = (sd * 1664525 + 1013904223) >>> 0) / 4294967296;   // the same spots every time
  const c = document.createElement('canvas'), q = c.getContext('2d', { willReadFrequently: true }), SQ = .8;   // SQ: it lies on the ground
  q.font = `100px ${F}`; const w1 = Math.max(40, q.measureText(g.name).width), fs = clamp(224 / w1 * 100, 24, 62), nw = w1 * fs / 100, ts = clamp(fs * .42, 18, 23), M = 18;
  q.font = `600 ${ts}px Kodchasan,"Noto Sans Thai",sans-serif`; const tw = q.measureText(top).width + ts * 1.55, bw = Math.max(nw, tw + 8);
  const W = c.width = Math.ceil(bw + M * 2 + 8), H = c.height = Math.ceil((fs * 1.42 + ts * 1.35 + 28) * SQ + bw * .05 + 16), bx = M + (bw - nw) / 2, by = ts * 1.35 + fs * 1.02 + 10;
  q.lineJoin = q.lineCap = 'round'; q.textBaseline = 'alphabetic'; q.setTransform(1, -.05, 0, SQ, 0, bw * .05 + 4);
  const txt = (s, x, y, fill, stroke, lw) => { if (stroke) { q.strokeStyle = stroke; q.lineWidth = lw; q.strokeText(s, x, y); } if (fill) { q.fillStyle = fill; q.fillText(s, x, y); } };
  q.font = `${fs}px ${F}`;
  q.save(); q.shadowColor = col; q.shadowBlur = 12; q.globalAlpha = .55; txt(g.name, bx, by, null, col, fs * .2); q.restore();   // haze of the spray can
  q.fillStyle = mix(col, INK, .25); q.beginPath(); q.moveTo(bx - 6, by + fs * .36); q.quadraticCurveTo(bx + nw * .5, by + fs * .18, bx + nw + 12, by + fs * .24); q.quadraticCurveTo(bx + nw * .55, by + fs * .34, bx - 6, by + fs * .36); q.fill();   // a quick stroke under the name
  txt(g.name, bx + 2, by + 3, null, PAPER, fs * .28 + 2);
  for (let i = 5; i > 0; i--) txt(g.name, bx + i * .7, by + i, INK, INK, fs * .12);   // block letters: a dark side down to the right
  txt(g.name, bx, by, null, INK, fs * .13);
  const gr = q.createLinearGradient(0, by - fs * .85, 0, by + fs * .2); gr.addColorStop(0, mix(col, '#ffffff', .68)); gr.addColorStop(.44, mix(col, '#ffffff', .2)); gr.addColorStop(.5, col); gr.addColorStop(1, mix(col, '#2a1020', .22));
  txt(g.name, bx, by, gr);
  // on top: the gang's badge (white rim, dark rim) + "turf of"
  const tx = bx + 2, ty = ts * 1.35, z = Math.ceil(ts * 1.25), box = () => { const e = document.createElement('canvas'); e.width = e.height = z + 12; return e; }, e = box(), k = e.getContext('2d');
  k.textAlign = 'center'; k.textBaseline = 'middle'; k.font = `${z * .84}px "Noto Color Emoji","Apple Color Emoji","Segoe UI Emoji",sans-serif`; k.fillText(g.icon, e.width / 2, e.height / 2 + z * .06);
  const ring = (cl, r) => { const s = box(), u = s.getContext('2d'); u.drawImage(e, 0, 0); u.globalCompositeOperation = 'source-in'; u.fillStyle = cl; u.fillRect(0, 0, s.width, s.height); for (let a = 0; a < 6.28; a += .52) q.drawImage(s, tx - 10 + Math.cos(a) * r, ty - z * .95 - 4 + Math.sin(a) * r); };
  ring(PAPER, 4.5); ring(INK, 2.4); q.drawImage(e, tx - 10, ty - z * .95 - 4);
  q.font = `600 ${ts}px Kodchasan,"Noto Sans Thai",sans-serif`; txt(top, tx + ts * 1.35, ty, PAPER, INK, ts * .3);
  // paint that ran, spots around, little gaps where the road shows through
  const px = q.getImageData(0, 0, W, H).data, low = x => { for (let y = H - 1; y > H * .4; y--) if (px[(y * W + x) * 4 + 3] > 240) return y; return 0; }, dot = (x, y, r) => { q.beginPath(); q.arc(x, y, r, 0, 7); q.fill(); };
  q.setTransform(1, 0, 0, 1, 0, 0); q.strokeStyle = q.fillStyle = PAPER; q.lineWidth = 2.4;
  for (let i = 0; i < 5; i++) { const x = Math.round(bx + 8 + (nw - 16) * (i + .2 + rnd() * .6) / 5), y = low(x), l = Math.min(H - y - 5, 4 + rnd() * 11); if (!y || l < 3) continue; q.beginPath(); q.moveTo(x, y - 2); q.lineTo(x, y + l); q.stroke(); dot(x, y + l, 2); }
  for (let i = 0; i < 22; i++) { const a = rnd() * 6.28; q.globalAlpha = .55 + rnd() * .4; q.fillStyle = rnd() < .6 ? col : PAPER; dot(W / 2 + Math.cos(a) * (bw * .5 + rnd() * 12), H * .52 + Math.sin(a) * H * (.34 + rnd() * .12), .8 + rnd() * rnd() * 2.6); }
  q.globalCompositeOperation = 'destination-out'; for (let i = 0; i < W * H / 150; i++) { q.globalAlpha = .25 + rnd() * .4; dot(rnd() * W, rnd() * H, .5 + rnd() * .8); }
  TURF_ART.set(key, c); return c;
}
// where on the ground (tiles): the most open place near you, a little ahead of where you are going, with no tree, building, button or sign over it
function turfSpot(w, h) {
  const m = P.get(myId), A = areaOf(m.x, m.y), c = camera(), a = m.f * Math.PI / 4 - Math.PI, vw = VW / TS, vh = VH / TS, cx = c.x / TS, cy = c.y / TS, go = meMoving ? Math.min(2.6, vh * .24) : 0;
  const ix = m.x + Math.cos(a) * go, iy = m.y + Math.sin(a) * go + (go ? 0 : 1.6), near = (l, t, r, b) => l < m.x + 11 && r > m.x - 11 && t < m.y + 10 && b > m.y - 10, C = [];   // C: what will be drawn over it
  for (const b of G.map.buildings) if (near(b.x, b.y, b.x + b.w, b.y + b.h)) C.push([b.x, b.y, b.x + b.w, b.y + b.h, 5]);
  for (const p of G.props || []) { const s = atlas.sprites[p.s]; if (!s || GROUND_PROP.test(p.s) || FLAT.test(p.s)) continue; const pw = s[2] / 96, ph = s[3] / 48; if (near(p.x - pw, p.y - ph, p.x + pw, p.y)) C.push([p.x - pw, p.y - ph, p.x + pw, p.y, 7]); }
  for (const r of popRects(POP_HUD + ',.kBan')) C.push([r.left / TS + cx, r.top / TS + cy, r.right / TS + cx, r.bottom / TS + cy, 6]);
  const soft = (x, y) => { const k = tileAt(Math.floor(x), Math.floor(y)); return k === 'w' || k === '~' || G.solid.includes(k) ? 3 : k === '.' || k === 'g' ? .35 : 0; }; let best = null, bs = 1e9;
  for (let y = m.y - 6; y <= m.y + 6; y += .5) for (let x = m.x - 4; x <= m.x + 4; x += .5) {
    const l = x - w / 2, r = x + w / 2, t = y - h / 2, b = y + h / 2; let s = Math.hypot((x - ix) * .8, y - iy) * .3;
    if (l < A.x || r > A.x + A.w || t < A.y || b > A.y + A.h || l < cx || r > cx + vw || t < cy || b > cy + vh) continue;
    let n = 0, q = 0; for (let j = t + .4; j < b; j += .8) for (let i = l + .4; i < r; i += .8) { n++; q += soft(i, j); } s += q / n * 3;
    for (const o of C) { const dx = Math.min(r, o[2]) - Math.max(l, o[0]), dy = Math.min(b, o[3]) - Math.max(t, o[1]); if (dx > 0 && dy > 0) s += dx * dy / (w * h) * o[4]; }
    if (m.x > l && m.x < r && m.y - 1.2 < b && m.y > t) s += .8;   // not under your own feet from the start
    if (s < bs) { bs = s; best = [x, y]; }
  }
  return bs < 5 ? best : null;   // no room for it: better none than half of one
}
function turfPaint(g) {
  if (stgBlocked()) return;
  turfFont(g.name).then(() => { const m = P.get(myId); if (!m || !G || roomOf(m.x, m.y)) return; const c = turfArt(g), at = turfSpot(c.width / TURF_U, c.height / TURF_U); if (at) Object.assign(TURF, { c, x: at[0], y: at[1], t0: performance.now() + 250 }); });
}
function drawTurf(X, Y) {   // called right after the ground: everything else in town is drawn over it
  const T = TURF, a = performance.now() - T.t0; if (a < 0) return; if (a > TURF_MS) { T.c = null; return; }
  const w = T.c.width / TURF_U * TS, h = T.c.height / TURF_U * TS, x = T.x * TS + X - w / 2, y = T.y * TS + Y - h / 2; if (x > VW || y > VH || x + w < 0 || y + h < 0) return;
  const calm = townMotion.matches, k = calm ? 1 : Math.min(1, a / 520), e = x + (w + h * .4) * k;
  ctx.save(); ctx.globalAlpha = .9 * Math.min(1, (TURF_MS - a) / 1700) * (calm ? Math.min(1, a / 300) : 1);
  if (k < 1) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(e, y); ctx.lineTo(e - h * .4, y + h); ctx.lineTo(x, y + h); ctx.clip(); }   // the can sweeps from left to right
  ctx.drawImage(T.c, x, y, w, h); ctx.restore();
}
