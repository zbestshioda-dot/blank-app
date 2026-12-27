// ภาพทั้งเกมวาดด้วยโค้ดแบบหนังใหญ่: แผ่นหนังฉลุ มีไฟส่องจากด้านหลัง
// ART.man / ART.beast วาดที่จุดเท้า (0,0) หันขวา สูงราว 100 หน่วย
(root => {
const INK = '#1c0b07', HOLE = '#ffdf9a', SKIN = '#a4552a', SKIN2 = '#b8683a';
const P = Math.PI, ART = {};
const path = (c, d) => { c.beginPath(); for (let i = 0; i < d.length;) { const k = d[i++]; if (k === 'M') c.moveTo(d[i++], d[i++]); else if (k === 'L') c.lineTo(d[i++], d[i++]); else if (k === 'Q') c.quadraticCurveTo(d[i++], d[i++], d[i++], d[i++]); else if (k === 'C') c.bezierCurveTo(d[i++], d[i++], d[i++], d[i++], d[i++], d[i++]); else c.closePath(); } };
const pane = (c, d, col, w = 1.8) => { path(c, d); c.fillStyle = col; c.fill(); c.strokeStyle = INK; c.lineWidth = w; c.lineJoin = 'round'; c.stroke(); };
const holes = (c, a, r = 1.1, col = HOLE) => { c.fillStyle = col; for (let i = 0; i < a.length; i += 2) { c.beginPath(); c.arc(a[i], a[i + 1], r, 0, 7); c.fill(); } };
const line = (c, d, w, col = INK) => { path(c, d); c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke(); };
const limb = (c, x1, y1, x2, y2, w1, w2, col) => { const a = Math.atan2(y2 - y1, x2 - x1), s = Math.sin(a), k = Math.cos(a); c.beginPath(); c.arc(x1, y1, w1, a + P / 2, a - P / 2); c.lineTo(x2 + s * w2, y2 - k * w2); c.arc(x2, y2, w2, a - P / 2, a + P / 2); c.closePath(); c.fillStyle = col; c.fill(); c.strokeStyle = INK; c.lineWidth = 1.7; c.stroke(); };
const lite = (hex, k) => { const n = parseInt(hex.slice(1), 16), f = v => Math.max(0, Math.min(255, Math.round(v + (k > 0 ? 255 - v : v) * k))); return `rgb(${f(n >> 16)},${f(n >> 8 & 255)},${f(n & 255)})`; };

// ---------- อาวุธ: แกน +x = ปลายอาวุธ จุด 0 = มือ ----------
function weapon(c, w, back) {
  const STEEL = '#f3e2bd';
  if (w === 'sword' || w === 'twin') { pane(c, ['M', 5, -2, 'Q', 24, -4, 42, -12, 'Q', 34, 2, 5, 3, 'Z'], STEEL, 1.5); line(c, ['M', -8, 1, 'L', 5, 0], 4.5); line(c, ['M', 5, -5, 'L', 5, 6], 2.4); holes(c, [-5, .8, -1, .5], .8); }
  else if (w === 'sickle') { line(c, ['M', -7, 0, 'L', 9, 0], 4); pane(c, ['M', 9, 1, 'C', 34, 4, 34, -20, 14, -24, 'C', 27, -16, 26, -4, 9, -3, 'Z'], STEEL, 1.5); }
  else if (w === 'axe') { line(c, ['M', -14, 0, 'L', 36, 0], 4.2); pane(c, ['M', 24, -2, 'Q', 21, -15, 15, -19, 'Q', 32, -24, 43, -16, 'Q', 36, -10, 36, -2, 'Z'], STEEL, 1.6); holes(c, [30, -9], 1.3, INK); }
  else if (w === 'club') { pane(c, ['M', -9, -2, 'L', 22, -4, 'Q', 40, -8, 41, 0, 'Q', 40, 8, 22, 4, 'L', -9, 2, 'Z'], '#6d3a1c', 1.6); holes(c, [27, 0, 33, -2.5, 33, 2.5], 1.1); }
  else if (w === 'spear' || w === 'halberd') { line(c, ['M', -34, 0, 'L', 44, 0], 3.2); if (w === 'spear') pane(c, ['M', 42, -4, 'Q', 50, -6, 62, 0, 'Q', 50, 6, 42, 4, 'Z'], STEEL, 1.5); else pane(c, ['M', 40, 3, 'Q', 58, 5, 68, -13, 'Q', 54, -8, 40, -5, 'Z'], STEEL, 1.5); pane(c, ['M', 36, -3, 'L', 42, 0, 'L', 36, 3, 'L', 31, 7, 'L', 32, 0, 'Z'], '#c8322b', 1); }
  else if (w === 'gun') { pane(c, ['M', -22, 1, 'Q', -14, -4, -2, -3, 'L', 46, -3.4, 'L', 46, 0, 'L', 4, 2, 'Q', -8, 3, -20, 10, 'Z'], '#6d3a1c', 1.5); line(c, ['M', 0, -3.6, 'L', 50, -3.6], 2.6); line(c, ['M', 0, 2, 'Q', 3, 7, 7, 2], 1.3); }
  else if (w === 'bow') { c.save(); c.rotate(P / 2); path(c, ['M', -29, 4, 'Q', -20, -8, 0, -9, 'Q', 20, -8, 29, 4]); c.strokeStyle = INK; c.lineWidth = 4.2; c.stroke(); c.strokeStyle = '#b8683a'; c.lineWidth = 1.4; c.stroke(); line(c, ['M', -29, 4, 'L', 0, back ? 18 : 6, 'L', 29, 4], .9); c.restore(); if (back) { line(c, ['M', -18, 0, 'L', 16, 0], 1.6); pane(c, ['M', 14, -3, 'L', 22, 0, 'L', 14, 3, 'Z'], STEEL, 1); } }
  else if (w === 'staff') { line(c, ['M', -44, 0, 'L', 34, 0], 3.6); c.beginPath(); c.arc(37, 0, 5, 0, 7); c.fillStyle = '#e3a92c'; c.fill(); c.strokeStyle = INK; c.lineWidth = 1.8; c.stroke(); }
  else if (w === 'pot') { c.save(); c.rotate(P / 2 - .25); pane(c, ['M', 4, -7, 'Q', -3, -14, 4, -13, 'L', 14, -13, 'Q', 27, -12, 27, 0, 'Q', 27, 12, 14, 13, 'L', 4, 13, 'Q', -3, 14, 4, 7, 'Z'], '#7a3a20', 1.6); c.restore(); }
}

// ---------- ศีรษะ: จุด 0 = ฐานคอ ----------
function head(c, L) {
  const f = L.f, hair = L.h === 'old' ? '#d9c39a' : INK, sk = L.skin || SKIN2;
  if (f && L.h === 'bob') pane(c, ['M', 2, -21, 'Q', -13, -20, -11, -4, 'L', -9, 2, 'L', -1, 0, 'Z'], hair);
  pane(c, ['M', -5, 2, 'L', -7, -7, 'Q', -10, -19, 1, -20, 'Q', 8, -20, 8.5, -14, 'L', 9, -11.5, 'L', 12, -8, 'L', 9, -7, 'L', 9.8, -5, 'L', 8.4, -3.8, 'L', 8.6, -1.6, 'Q', 6, 1.6, 2, 0, 'L', 3, 3, 'Z'], sk);
  if (L.h === 'crop' || L.h === 'top') { pane(c, ['M', 8, -15, 'Q', 5, -18.5, -1, -17, 'Q', -5, -15, -5, -11, 'L', -8, -11, 'Q', -12, -23, 0, -25, 'Q', 9, -25, 8, -15, 'Z'], hair, 1); if (L.h === 'top') pane(c, ['M', -4, -23, 'Q', -9, -31, -2, -33, 'Q', 4, -31, 1, -24, 'Z'], hair, 1); }
  else if (L.h === 'wild') pane(c, ['M', 8, -15, 'Q', 3, -18, -2, -15, 'L', -5, -8, 'L', -9, 0, 'L', -11, -6, 'L', -15, -7, 'L', -12, -13, 'L', -16, -18, 'L', -10, -20, 'L', -10, -26, 'L', -3, -24, 'L', 2, -29, 'L', 5, -23, 'L', 11, -23, 'Z'], hair, 1);
  else if (L.h === 'old') pane(c, ['M', 7, -17, 'Q', 0, -19, -4, -13, 'L', -5, -6, 'L', -9, -5, 'Q', -13, -22, 0, -23, 'Q', 6, -23, 7, -17, 'Z'], hair, 1.5);
  else if (L.h === 'bun' || L.h === 'bob') { pane(c, ['M', 8, -14, 'Q', 4, -19, -2, -15, 'Q', -4, -10, -5, -5, 'L', -9, -5, 'Q', -13, -24, 0, -24, 'Q', 9, -24, 8, -14, 'Z'], hair, 1); if (L.h === 'bun') { c.beginPath(); c.arc(-12, -17, 6, 0, 7); c.fillStyle = hair; c.fill(); holes(c, [-12, -17, -14, -20], 1.2, '#e3a92c'); } }
  else if (L.h === 'ava' || L.h === 'avalord') { pane(c, ['M', -3, -24, 'Q', -6, -33, 1, -34, 'Q', 7, -32, 4, -24, 'Z'], INK, 1); pane(c, ['M', 9, -14, 'Q', -2, -13, -9, -9, 'Q', -13, -20, -3, -24, 'Q', 9, -26, 9, -14, 'Z'], L.h === 'avalord' ? '#e3a92c' : '#f0dcb0', 1.5); line(c, ['M', 8, -18, 'Q', -3, -18, -10, -14], 1); if (L.h === 'avalord') { pane(c, ['M', 0, -25, 'L', 2, -44, 'L', 6, -25, 'Z'], '#e3a92c', 1.4); pane(c, ['M', -9, -12, 'L', -19, -18, 'L', -15, -6, 'Z'], '#e3a92c', 1.3); holes(c, [3, -21, -3, -20, -7, -16], 1.2, '#c8322b'); } }
  if (L.band) { pane(c, ['M', 8.6, -17, 'Q', 0, -18, -9.5, -13.5, 'L', -9, -10, 'Q', 0, -14, 9, -13, 'Z'], L.band, 1.2); pane(c, ['M', -9, -12, 'L', -18, -15, 'L', -15, -10, 'L', -19, -5, 'Z'], L.band, 1.2); }
  if (L.hat) pane(c, ['M', -20, -15, 'Q', -3, -20, 0, -33, 'Q', 5, -20, 21, -14, 'Q', 0, -10, -20, -15, 'Z'], '#d8a85a', 1.6);
  // ตาฉลุแบบหนังใหญ่
  c.fillStyle = HOLE; path(c, ['M', 2.4, -10.5, 'Q', 5.5, -13.6, 8, -10.6, 'Q', 5.4, -9, 2.4, -10.5, 'Z']); c.fill(); holes(c, [6, -10.9], 1.1, INK); line(c, ['M', 2, -13.4, 'Q', 5.4, -15, 8, -12.8], 1.2);
  if (f) { line(c, ['M', 7, -4.8, 'L', 9.6, -4.9], 1.6, '#c8322b'); holes(c, [-5, -4], 1.4, '#e3a92c'); }
  if (L.b === 'thin') line(c, ['M', 5.5, -6, 'Q', 9, -6.6, 11, -4.6], 1.8);
  if (L.b === 'horn') { line(c, ['M', 4, -5.6, 'Q', 11, -8, 15, -3, 'Q', 17.5, 0, 20.5, -5], 2.6); line(c, ['M', 4, -5.4, 'Q', 5, 0, 1, 2], 2); }
  if (L.b === 'full') pane(c, ['M', 9.4, -6, 'Q', 5, -7, 1, -5, 'L', -4, -6, 'Q', -2, 5, 6, 6, 'Q', 11, 3, 9.4, -6, 'Z'], INK, 1);
  if (L.b === 'long') pane(c, ['M', 9.6, -5, 'Q', 5, -6, 3, -3, 'Q', 4, 8, 8, 14, 'Q', 12, 4, 9.6, -5, 'Z'], '#d9c39a', 1.3);
}

// pose: atk 0..1 กำลังฟัน, sw แกว่งตัว, cast 0..1 ยกมือ, ride นั่งพาหนะ
ART.man = (c, L, o = {}) => {
  const atk = o.atk || 0, sw = o.sw || 0, sk = L.skin || SKIN, w = L.w, aim = w === 'gun' || w === 'bow', cloth = L.c;
  if (L.m && !o.noMount) { ART.beast(c, L.m, { ...o, st: L.m === 'horse' ? 2 : 2, tack: L.shirt ? 1 : 2 }); c.save(); const y = { buffalo: -46, horse: -50, elephant: -82 }[L.m] || -50; c.translate(L.m === 'elephant' ? -4 : -6, y + 34); ART.man(c, L, { ...o, noMount: 1, ride: 1 }); c.restore(); return; }
  c.save(); if (L.big) c.scale(1.13, 1.1); if (L.f) c.scale(.94, .96);
  const lean = (atk > 0 ? Math.sin(atk * P) * .16 : 0) + sw * .02; const hip = -44;
  if (L.monk) return monk(c, L), c.restore();
  if (!o.ride) { limb(c, -4, hip, -15, -24, 6.5, 4.6, sk); limb(c, -15, -24, -17, -5, 4.4, 3, sk); pane(c, ['M', -21, -5, 'L', -14, -6, 'L', -5, -1.5, 'L', -5, 0, 'L', -21, 0, 'Z'], sk); }
  // แขนหลัง
  const sx = -8, sy = -72; c.save(); c.translate(0, hip); c.rotate(lean); c.translate(0, -hip);
  if (aim) { limb(c, sx, sy, 2, -60, 4.6, 3.8, sk); } else if (w === 'twin') { const a = -.5 + atk * 1.4; limb(c, sx, sy, -17, -58, 4.6, 3.8, sk); const hx = -17 + Math.cos(a - .5) * 14, hy = -58 + Math.sin(a - .5) * 14; limb(c, -17, -58, hx, hy, 3.8, 3, sk); c.save(); c.translate(hx, hy); c.rotate(-2.1 + atk * 1.9); weapon(c, w); c.restore(); }
  else { limb(c, sx, sy, -17, -58, 4.6, 3.8, sk); limb(c, -17, -58, -8, -47, 3.8, 3, sk); }
  c.restore();
  // โจงกระเบน
  if (o.ride) { pane(c, ['M', -10, -50, 'L', 9, -50, 'Q', 20, -42, 18, -26, 'L', 8, -24, 'Q', 3, -34, -10, -34, 'Z'], cloth); limb(c, 13, -27, 9, -13, 4, 3, sk); pane(c, ['M', 5, -13, 'L', 12, -13, 'L', 19, -9, 'L', 6, -8, 'Z'], sk); }
  else { limb(c, 5, hip, 17, -25, 6.5, 4.8, sk); limb(c, 17, -25, 14, -5, 4.6, 3, sk); pane(c, ['M', 10, -5, 'L', 17, -6, 'L', 27, -1.5, 'L', 27, 0, 'L', 10, 0, 'Z'], sk);
    pane(c, ['M', -10, -51, 'L', 10, -51, 'Q', 21, -42, 24, -27, 'Q', 17, -22, 10, -25, 'Q', 4, -34, 0, -34, 'Q', -6, -31, -10, -23, 'Q', -18, -21, -22, -27, 'Q', -18, -42, -10, -51, 'Z'], cloth); pane(c, ['M', -9, -50, 'Q', -20, -46, -23, -34, 'Q', -17, -38, -11, -40, 'Z'], lite(cloth, -.25), 1.4); }
  holes(c, o.ride ? [-3, -40, 4, -41, 10, -36, 14, -31] : [-13, -31, -8, -36, -14, -40, -4, -42, 4, -42, 11, -38, 15, -31, 19, -28, 8, -32], 1.15, lite(cloth, .72));
  c.translate(0, hip); c.rotate(lean); c.translate(0, -hip);
  // ลำตัว
  const T = ['M', -9, -49, 'Q', -9, -60, -13, -72, 'Q', -8, -79, 0, -78, 'Q', 11, -79, 13, -71, 'Q', 10, -60, 9.5, -49, 'Z'];
  pane(c, T, L.shirt || sk);
  if (L.shirt) { line(c, ['M', 3, -77, 'Q', 6, -62, 3, -50], 1.2); holes(c, [6.5, -70, 6.8, -64, 6.4, -58, -6, -70, -5, -63, -4, -56], 1.1, lite(L.shirt, .7)); }
  else if (!L.f) { line(c, ['M', 1, -69, 'Q', 6, -66, 10, -68], 1); line(c, ['M', 5, -65, 'L', 5, -54], .9); holes(c, [-6, -70, -3.4, -67, -6, -64, -3.6, -61], .8); }
  if (L.f) { pane(c, ['M', -11.4, -66, 'Q', 0, -63, 11.6, -68, 'L', 10, -56, 'Q', 0, -54, -9.6, -56, 'Z'], L.sash || cloth); holes(c, [-6, -61, 0, -60, 6, -61.6], 1.1, lite(L.sash || cloth, .7)); }
  else if (L.sash) { pane(c, ['M', -13, -73, 'L', -5, -78, 'L', 9.6, -55, 'L', 9.4, -48, 'Z'], L.sash, 1.4); holes(c, [-7, -72, -2, -66, 3, -60], 1, lite(L.sash, .7)); }
  pane(c, ['M', -10, -52, 'L', 10, -52, 'L', 10.5, -47, 'L', -10.5, -47, 'Z'], lite(cloth, .3), 1.3); 
  c.save(); c.translate(1, -78); c.rotate(-lean * .7 + (o.nod || 0)); head(c, L); c.restore();
  // แขนหน้า + อาวุธ
  const X = 9, Y = -72, wind = atk > 0 && atk < .35 ? atk / .35 : atk ? Math.max(0, 1 - (atk - .35) / .3) : 0, hitp = atk >= .35 ? Math.sin(Math.min(1, (atk - .35) / .65) * P) : 0;
  let a1 = .95 + sw * .05, a2 = -.55 + sw * .06, wa = -1.15 + sw * .05;
  if (w === 'spear' || w === 'halberd' || w === 'staff') { a1 = 1.1; a2 = -.2; wa = -1.35 + sw * .03; }
  if (atk) { a1 += -2.3 * wind - .8 * hitp; a2 += -1.2 * wind + .5 * hitp; wa += -1.2 * wind + 1.5 * hitp; }
  if (aim) { a1 = .25; a2 = -.18; wa = w === 'gun' ? -.02 - hitp * .25 : -.05; }
  if (w === 'pot') { wa = -.1; a1 = 1; a2 = -.3 - (atk ? Math.sin(atk * P) * .9 : 0); }
  if (o.cast) { a1 = -.9; a2 = -1.2; wa = -1.5; }
  const ex = X + Math.cos(a1) * 15, ey = Y + Math.sin(a1) * 15, hx = ex + Math.cos(a2) * 14, hy = ey + Math.sin(a2) * 14, col = L.shirt ? lite(L.shirt, -.12) : sk;
  if (aim) { c.save(); c.translate(hx, hy); c.rotate(wa); weapon(c, w, atk > 0 && atk < .5); c.restore(); }
  limb(c, X, Y, ex, ey, 5, 3.9, col); limb(c, ex, ey, hx, hy, 3.9, 2.9, sk);
  if (L.band && !L.shirt) line(c, ['M', (X + ex) / 2 - 3.5, (Y + ey) / 2 + 2.6, 'L', (X + ex) / 2 + 3.5, (Y + ey) / 2 - 2.6], 3.4, L.band);
  if (!aim) { c.save(); c.translate(hx, hy); c.rotate(wa); weapon(c, w); c.restore(); } c.beginPath(); c.arc(hx, hy, 3.5, 0, 7); c.fillStyle = sk; c.fill(); c.strokeStyle = INK; c.lineWidth = 1.5; c.stroke();
  c.restore();
};
function monk(c) { const R = '#e08a1e'; pane(c, ['M', -14, 0, 'Q', -16, -40, -13, -72, 'Q', -6, -80, 2, -78, 'Q', 13, -78, 14, -68, 'Q', 15, -30, 17, 0, 'Z'], R); line(c, ['M', -9, -74, 'Q', -2, -40, -8, 0], 1.4); line(c, ['M', 5, -76, 'Q', 8, -40, 5, 0], 1.4); line(c, ['M', -13, -58, 'Q', 2, -50, 14, -60], 1.4); pane(c, ['M', 2, -78, 'Q', 13, -78, 14, -68, 'L', 13, -58, 'Q', 6, -64, 2, -78, 'Z'], SKIN); holes(c, [-11, -8, -5, -8, 1, -8, 7, -8, 12, -8, -11, -14, -5, -14, 1, -14, 7, -14, 12, -14], 1.2, '#ffe9b8');
  limb(c, 9, -68, 20, -56, 4.6, 3.6, SKIN); limb(c, 20, -56, 24, -68, 3.4, 2.6, SKIN); c.save(); c.translate(1, -78); head(c, { h: '', skin: SKIN2 }); c.restore(); }

// ---------- สัตว์ · st 0 ลูก → 3 คู่ศึก ----------
ART.beast = (c, k, o = {}) => {
  const st = o.st == null ? 2 : o.st, t = o.step || 0, S = [.52, .72, .92, 1.04][st], young = [1.35, 1.18, 1.03, 1][st], g = o.trait, trim = { pow: '#c8322b', spd: '#2f6da3', hrt: '#4d8a3c' }[g] || '#e3a92c';
  c.save(); if (!o.fix) c.scale(S, S); const lg = i => Math.sin(t + i * 1.7) * 3;
  const leg = (x, y, h, w, col, i, hoof) => { limb(c, x, y, x + lg(i) * .4, y + h * .5, w, w * .68, col); limb(c, x + lg(i) * .4, y + h * .5, x + lg(i), -3, w * .68, w * .5, col); pane(c, ['M', x + lg(i) - w * .6, -5, 'L', x + lg(i) + w * .7, -5, 'L', x + lg(i) + w, 0, 'L', x + lg(i) - w * .8, 0, 'Z'], hoof || INK, 1); };
  const saddle = (d, dots) => { if (st < 2 && !o.tack) return; pane(c, d, o.tack === 1 ? '#7a3048' : st === 3 || o.tack ? '#c8322b' : trim); holes(c, dots, 1.3, '#ffe2a0'); };
  if (k === 'buffalo') { const B = '#b98a78', B2 = '#a07263'; leg(-24, -26, 24, 6.5, B2, 0); leg(14, -26, 24, 6.5, B2, 2); line(c, ['M', -39, -44, 'Q', -47, -30, -43, -16], 2.6); 
    pane(c, ['M', -38, -44, 'Q', -34, -57, -14, -54, 'Q', 6, -62, 22, -58, 'Q', 34, -50, 30, -36, 'Q', 22, -22, 4, -20, 'Q', -18, -18, -32, -23, 'Q', -41, -30, -38, -44, 'Z'], B); saddle(['M', -18, -55, 'Q', -4, -58, 8, -59, 'L', 12, -34, 'Q', -4, -30, -18, -33, 'Z'], [-13, -38, -6, -37, 1, -37, 7, -39]); leg(-32, -28, 26, 7, B, 1); leg(22, -28, 26, 7, B, 3);
    c.save(); c.translate(29, -48); c.scale(young, young); c.rotate(.12); pane(c, ['M', -7, -9, 'Q', 4, -14, 12, -6, 'L', 24, 9, 'Q', 27, 16, 20, 18, 'Q', 13, 18, 8, 11, 'Q', -4, 10, -7, -9, 'Z'], B); const hl = [.35, .65, 1, 1.15][st]; c.save(); c.translate(3, -9); c.scale(hl, hl); pane(c, ['M', -3, 2, 'Q', -24, -2, -26, -26, 'Q', -16, -10, 4, -5, 'Z'], INK, 1); pane(c, ['M', 1, 1, 'Q', 18, -8, 12, -30, 'Q', 27, -12, 7, 5, 'Z'], INK, 1); holes(c, [-14, -8, -19, -14], 1.1); c.restore(); pane(c, ['M', -4, -4, 'Q', -14, -4, -16, 2, 'Q', -8, 5, -3, 1, 'Z'], B2, 1.4); holes(c, [9, -1], 1.9); holes(c, [9.5, -1], 1, INK); holes(c, [21, 13], 1.1, INK); c.restore();
    if (st > 0 || o.tack) { line(c, ['M', 22, -56, 'Q', 32, -42, 26, -30], 2.6, trim); holes(c, [28, -34], 2.8, '#e3a92c'); } }
  else if (k === 'horse') { const B = '#8a4526', B2 = '#6f341b'; leg(-22, -32, 30, 5, B2, 0); leg(12, -32, 30, 4.6, B2, 2); pane(c, ['M', -33, -52, 'Q', -48, -50, -46, -20, 'Q', -40, -32, -32, -40, 'Z'], INK, 1);
    pane(c, ['M', -34, -48, 'Q', -30, -60, -14, -55, 'Q', 2, -54, 12, -58, 'L', 26, -80, 'L', 34, -74, 'Q', 34, -58, 26, -44, 'Q', 20, -32, 2, -32, 'Q', -18, -30, -28, -34, 'Q', -36, -40, -34, -48, 'Z'], B); saddle(['M', -16, -56, 'L', 6, -56, 'L', 8, -36, 'Q', -4, -33, -16, -35, 'Z'], [-12, -39, -5, -38, 2, -39]); leg(-28, -36, 34, 5.4, B, 1); leg(19, -38, 36, 5, B, 3);
    c.save(); c.translate(28, -76); c.scale(young, young); pane(c, ['M', -5, 5, 'Q', -4, -10, 6, -10, 'L', 25, 5, 'Q', 27, 11, 21, 12, 'L', 8, 8, 'Q', 2, 12, -5, 5, 'Z'], B); pane(c, ['M', -1, -8, 'L', 0, -18, 'L', 6, -9, 'Z'], B, 1.4); pane(c, ['M', 4, -11, 'Q', -8, -14, -12, 2, 'L', -17, 18, 'L', -8, 14, 'Q', -4, 2, 1, -5, 'Z'], INK, 1); holes(c, [9, -3], 1.7); holes(c, [9.6, -3], .9, INK); if (st > 1 || o.tack) { line(c, ['M', 15, -3, 'L', 12, 9], 2, trim); line(c, ['M', 13, 5, 'Q', 0, 14, -14, 24], 1.4, trim); } c.restore(); }
  else if (k === 'elephant') { const B = '#7d5f58', B2 = '#66493f', q = 1.18; c.scale(q, q); leg(-26, -34, 32, 9, B2, 0, B2); leg(8, -34, 32, 9, B2, 2, B2); line(c, ['M', -42, -60, 'Q', -49, -44, -45, -28], 2.4);
    pane(c, ['M', -42, -56, 'Q', -40, -82, -10, -80, 'Q', 14, -82, 22, -66, 'Q', 28, -44, 18, -32, 'Q', -8, -24, -32, -32, 'Q', -44, -40, -42, -56, 'Z'], B); saddle(['M', -26, -79, 'Q', -8, -83, 8, -79, 'L', 11, -46, 'Q', -8, -40, -26, -46, 'Z'], [-21, -52, -14, -50, -7, -49, 0, -50, 6, -52, -8, -62, -16, -64, 0, -64]); leg(-34, -36, 34, 9.6, B, 1, B); leg(16, -36, 34, 9.4, B, 3, B);
    c.save(); c.translate(22, -68); c.scale(young, young); pane(c, ['M', -10, -10, 'Q', 0, -25, 14, -16, 'Q', 24, -8, 24, 8, 'Q', 25, 28, 30, 38, 'Q', 34, 44, 40, 38, 'L', 42, 43, 'Q', 34, 53, 25, 45, 'Q', 15, 32, 13, 18, 'Q', 0, 20, -10, 8, 'Z'], B); if (st > 0) { c.save(); c.translate(13, 12); const v = [0, .5, 1, 1.25][st]; c.scale(v, v); pane(c, ['M', -2, -2, 'Q', 14, 12, 28, 0, 'Q', 16, 20, -4, 5, 'Z'], '#fff0cf', 1.6); c.restore(); } pane(c, ['M', -4, -12, 'Q', -24, -16, -24, 4, 'Q', -20, 20, -10, 20, 'Q', 4, 10, 2, -6, 'Z'], B2); line(c, ['M', -14, -4, 'Q', -18, 6, -12, 12], 1.1); holes(c, [12, -4], 1.9); holes(c, [12.6, -4], 1, INK); if (st > 1 || o.tack) { pane(c, ['M', -4, -18, 'Q', 6, -25, 16, -15, 'L', 12, -9, 'Q', 6, -14, 0, -10, 'Z'], trim, 1.3); holes(c, [4, -16, 9, -14], 1.2); } c.restore(); }
  else if (k === 'dog') { const B = '#e6cfa3', B2 = '#5c3018'; c.scale(.86, .86); leg(-18, -20, 18, 4.4, B, 0); leg(12, -20, 18, 4.2, B, 2); pane(c, ['M', -26, -36, 'Q', -48, -48, -34, -64, 'Q', -30, -52, -18, -44, 'Z'], B); pane(c, ['M', -28, -34, 'Q', -24, -46, -4, -42, 'Q', 14, -48, 22, -42, 'Q', 28, -30, 18, -20, 'Q', -4, -14, -22, -18, 'Q', -30, -24, -28, -34, 'Z'], B); pane(c, ['M', -18, -43, 'Q', -4, -44, 4, -42, 'Q', 4, -30, -8, -30, 'Q', -18, -32, -18, -43, 'Z'], B2, 1); leg(-24, -23, 21, 5, B, 1); leg(18, -24, 22, 4.6, B, 3);
    pane(c, ['M', 10, -46, 'L', 6, -34, 'L', 13, -34, 'L', 14, -26, 'L', 22, -30, 'L', 28, -24, 'L', 30, -36, 'Z'], B, 1.4); c.save(); c.translate(22, -46); c.scale(young, young); pane(c, ['M', -9, 2, 'Q', -9, -14, 5, -14, 'Q', 12, -12, 14, -6, 'L', 25, -2, 'Q', 27, 3, 22, 5, 'L', 9, 8, 'Q', -4, 11, -9, 2, 'Z'], B); pane(c, ['M', -8, -8, 'L', -7, -23, 'L', 2, -14, 'Z'], B2, 1.4); pane(c, ['M', 1, -13, 'L', 8, -22, 'L', 9, -11, 'Z'], B2, 1.4); holes(c, [9, -5], 1.6, INK); holes(c, [24, -.5], 2, INK); line(c, ['M', 13, 4, 'L', 22, 3], 1); c.restore(); if (st > 0) { line(c, ['M', 14, -37, 'Q', 22, -33, 30, -36], 3.2, trim); holes(c, [23, -32], 2.2, '#e3a92c'); } }
  else if (k === 'rooster') { c.scale(.95, .95); const F = st ? ['#1c0b07', '#2f6da3', '#e3a92c', '#c8322b'] : ['#e3a92c'], n = [1, 3, 5, 6][st]; for (let i = n - 1; i >= 0; i--) { const a = i / Math.max(1, n - 1), y = -56 - a * 28 * (st / 3), x = -34 - (1 - Math.abs(a - .4)) * 14 * (st + 1) / 3; pane(c, ['M', -14, -36, 'Q', -24, y - 10, x, y, 'Q', x - 12, y + 10, x - 8, y + 24, 'Q', -26, y + 16, -14, -28, 'Z'], F[i % F.length], 1.3); }
    line(c, ['M', -2, -20, 'L', -4 + lg(0) * .5, -9, 'L', -3, 0, 'L', 7, 0], 3, '#c98a22'); line(c, ['M', 5, -20, 'L', 7 + lg(1) * .5, -9, 'L', 6, 0, 'L', 16, 0], 3.2, '#e3a92c'); line(c, ['M', -4, -7, 'L', -10, -9], 2);
    pane(c, ['M', -20, -36, 'Q', -14, -44, 0, -40, 'Q', 8, -52, 12, -62, 'L', 22, -60, 'Q', 24, -38, 14, -26, 'Q', 4, -14, -8, -19, 'Q', -20, -26, -20, -36, 'Z'], st ? '#8f2f1c' : '#f0c659'); pane(c, ['M', 8, -58, 'Q', 4, -44, -2, -38, 'L', 6, -34, 'L', 10, -39, 'L', 15, -32, 'L', 19, -39, 'L', 23, -38, 'Q', 25, -50, 22, -60, 'Z'], '#e3a92c', 1.3); pane(c, ['M', -16, -36, 'Q', -4, -40, 4, -32, 'Q', -2, -22, -16, -26, 'Z'], st ? '#2f6b4c' : '#e3a92c', 1.4); holes(c, [-10, -31, -4, -31], 1.2);
    c.save(); c.translate(17, -64); c.scale(young, young); pane(c, ['M', -7, 5, 'Q', -8, -8, 2, -8, 'Q', 9, -7, 9, 0, 'Q', 6, 8, -7, 5, 'Z'], st ? '#c8322b' : '#f0c659'); pane(c, ['M', 8, -3, 'L', 17, 1, 'L', 8, 3, 'Z'], '#e3a92c', 1.2); if (st) { pane(c, ['M', -6, -6, 'L', -7, -14, 'L', -2, -10, 'L', 1, -17, 'L', 4, -10, 'L', 9, -13, 'L', 7, -5, 'Z'], '#c8322b', 1.2); pane(c, ['M', 5, 3, 'Q', 10, 10, 5, 12, 'Q', 1, 9, 3, 4, 'Z'], '#c8322b', 1.1); } holes(c, [3, -2], 1.8); holes(c, [3.4, -2], .9, INK); c.restore(); if (st > 2) line(c, ['M', 5, -44, 'Q', 13, -38, 23, -44], 3, trim); }
  c.restore();
};

// ---------- ฉาก ----------
const SKY = { dusk: ['#ffc65a', '#e8702a', '#7d2716'], dawn: ['#ffe3a0', '#eb9a5c', '#8c3d3c'], noon: ['#fff0b8', '#efb344', '#97591f'], night: ['#f2b765', '#8d4a45', '#1f1b38'] };
const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const palm = (c, x, y, h, col) => { c.fillStyle = col; c.strokeStyle = col; c.lineCap = 'round'; path(c, ['M', x, y, 'Q', x + h * .06, y - h * .5, x, y - h]); c.lineWidth = h * .035; c.stroke(); for (let i = 0; i < 11; i++) { const a = -P * 1.12 + i * P * 1.24 / 10, r = h * .2; path(c, ['M', x, y - h, 'L', x + Math.cos(a - .12) * r, y - h + Math.sin(a - .12) * r, 'L', x + Math.cos(a) * r * 1.2, y - h + Math.sin(a) * r * 1.2, 'L', x + Math.cos(a + .12) * r, y - h + Math.sin(a + .12) * r, 'Z']); c.fill(); } };
const hut = (c, x, y, s, col, glow) => { c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = col; for (const p of [-22, -8, 8, 22]) c.fillRect(p - 1.5, -18, 3, 18); path(c, ['M', -28, -18, 'L', -25, -40, 'L', 25, -40, 'L', 28, -18, 'Z']); c.fill(); path(c, ['M', -36, -36, 'Q', -20, -52, -17, -68, 'L', -21, -74, 'L', -14, -70, 'L', 14, -70, 'L', 21, -74, 'L', 17, -68, 'Q', 20, -52, 36, -36, 'Z']); c.fill(); if (glow) { c.fillStyle = glow; c.fillRect(-14, -34, 9, 11); c.fillRect(5, -34, 9, 11); c.fillStyle = col; c.fillRect(-10.4, -34, 1.6, 11); c.fillRect(8.6, -34, 1.6, 11); holes(c, [-12, -56, -6, -58, 0, -56, 6, -58, 12, -56, -18, -46, -9, -47, 0, -46, 9, -47, 18, -46], 1.3, glow); } c.restore(); };
const fence = (c, x0, x1, y, h, col, tip) => { c.fillStyle = col; let i = 0; for (let x = x0; x < x1; x += h * .17, i++) { const k = h * (.92 + (i * 7 % 5) * .035); path(c, ['M', x, y, 'L', x, y - k, 'L', x + h * .07, y - k - h * .14, 'L', x + h * .14, y - k, 'L', x + h * .14, y, 'Z']); c.fill(); } c.fillRect(x0, y - h * .72, x1 - x0, h * .06); c.fillRect(x0, y - h * .34, x1 - x0, h * .06); if (tip) { const a = []; for (let x = x0 + h * .07; x < x1; x += h * .17) a.push(x, y - h * .53); holes(c, a, h * .025, tip); } };
const chedi = (c, x, y, s, col, glow) => { c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = col; path(c, ['M', -34, 0, 'L', -34, -8, 'L', -28, -8, 'L', -28, -16, 'L', -22, -16, 'Q', -22, -44, -8, -52, 'L', -8, -60, 'L', -4, -62, 'L', 0, -112, 'L', 4, -62, 'L', 8, -60, 'L', 8, -52, 'Q', 22, -44, 22, -16, 'L', 28, -16, 'L', 28, -8, 'L', 34, -8, 'L', 34, 0, 'Z']); c.fill(); holes(c, [-20, -12, -10, -12, 0, -12, 10, -12, 20, -12, -12, -26, -4, -24, 4, -24, 12, -26, 0, -36], 1.7, glow); c.restore(); };
const kanok = (c, w, y, h, flip) => { c.fillStyle = '#8f1f1b'; c.fillRect(0, flip ? y - h : y, w, h); const s = h * 1.15; for (let x = -s / 2; x < w + s; x += s) { const d = flip ? -1 : 1, q = y; c.fillStyle = '#e3a92c'; path(c, ['M', x, q, 'Q', x + s * .1, q + d * h * .45, x + s * .5, q + d * h * .86, 'Q', x + s * .9, q + d * h * .45, x + s, q, 'Z']); c.fill(); c.fillStyle = '#8f1f1b'; path(c, ['M', x + s * .2, q, 'Q', x + s * .28, q + d * h * .36, x + s * .5, q + d * h * .62, 'Q', x + s * .72, q + d * h * .36, x + s * .8, q, 'Z']); c.fill(); holes(c, [x + s * .5, q + d * h * .26], h * .1, '#ffe2a0'); } c.fillStyle = INK; c.fillRect(0, flip ? y - h : y + h - 1.5, w, 1.5); };

// ฉากนิ่งวาดครั้งเดียวเก็บไว้ · หน่วย: สูง 200
ART.scene = (W, kind, sky, o = {}) => (c) => {
  const [a, b, d] = SKY[sky] || SKY.dusk, r = rng((o.seed || 3) * 7919 + 11), H = 200, G = 172;
  const g = c.createRadialGradient(W / 2, 128, 8, W / 2, 118, Math.max(150, W * .62)); g.addColorStop(0, a); g.addColorStop(.42, b); g.addColorStop(1, d); c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.globalAlpha = .07; c.fillStyle = INK; for (let x = 60; x < W; x += 92) c.fillRect(x, 0, 1.4, H); c.fillRect(0, 74, W, 1.2); c.globalAlpha = 1; // ตะเข็บผ้าจอ
  if (sky === 'night') holes(c, Array.from({ length: 40 }, (_, i) => i % 2 ? 16 + r() * 60 : r() * W), .8, '#ffe9b8');
  const far = lite(d.startsWith('#') ? d : '#7d2716', .12), mid = lite(d, -.35);
  c.globalAlpha = .38; c.fillStyle = far; path(c, ['M', 0, G, 'L', 0, 122]); for (let x = 0; x <= W + 60; x += 60) c.quadraticCurveTo(x + 30, 96 + r() * 26, x + 60, 122 + r() * 8); c.lineTo(W + 60, G); c.fill();
  c.globalAlpha = .55; const n = Math.ceil(W / 120); for (let i = 0; i <= n; i++) palm(c, i * 120 + r() * 80 - 20, G - 6, 62 + r() * 44, mid);
  if (kind === 'temple') { chedi(c, W * .24, G - 2, 1.05, mid, a); chedi(c, W * .8, G - 2, .72, mid, a); }
  c.globalAlpha = .82;
  if (kind === 'village') { const k = Math.max(2, Math.round(W / 130)); for (let i = 0; i < k; i++) hut(c, (i + .5) * W / k + (r() - .5) * 20, G + 2, .8 + r() * .3, mid, a); }
  if (kind === 'camp') { const lv = o.lv || 1, k = Math.min(Math.round(W / 74), 1 + Math.ceil(lv / 2)); for (let i = 0; i < k; i++) { const s = i % 2 ? 1 : -1, x = W / 2 + s * (34 + Math.ceil((i + .5) / 2) * 62); hut(c, x, G + 1, .66 + r() * .24, mid, a); } fence(c, 0, W, G + 3, 17 + Math.min(26, (o.wall || 1) * 1.5), mid, a); }
  if (kind === 'field') { if (o.enemy) { for (let i = 0; i < 3; i++) { const x = W * (.7 + i * .13); c.fillStyle = mid; path(c, ['M', x - 26, G, 'L', x, G - 36, 'L', x + 26, G, 'Z']); c.fill(); c.fillRect(x - .8, G - 52, 1.6, 20); path(c, ['M', x, G - 52, 'L', x + 16, G - 47, 'L', x, G - 42, 'Z']); c.fill(); } } if (o.def) fence(c, 0, W * .3, G + 2, 40, mid, a); }
  if (kind === 'forge') { c.fillStyle = mid; c.fillRect(0, 0, W, 0); path(c, ['M', W / 2 - 130, 60, 'L', W / 2, 26, 'L', W / 2 + 130, 60, 'L', W / 2 + 122, 66, 'L', W / 2, 40, 'L', W / 2 - 122, 66, 'Z']); c.fill(); c.fillRect(W / 2 - 112, 58, 6, G - 58); c.fillRect(W / 2 + 106, 58, 6, G - 58); for (let i = 0; i < 5; i++) { c.save(); c.translate(W / 2 - 60 + i * 30, 52 + Math.abs(i - 2) * 6); c.rotate(P / 2); c.globalAlpha = .9; weapon(c, ['sword', 'axe', 'spear', 'sickle', 'sword'][i]); c.restore(); } c.globalAlpha = .82; }
  if (kind === 'stable') { fence(c, 0, W * .32, G + 2, 34, mid); fence(c, W * .72, W, G + 2, 34, mid); c.fillStyle = mid; path(c, ['M', W * .5 - 118, 70, 'Q', W * .5, 24, W * .5 + 118, 70, 'L', W * .5 + 108, 76, 'Q', W * .5, 42, W * .5 - 108, 76, 'Z']); c.fill(); c.fillRect(W * .5 - 98, 66, 5, G - 66); c.fillRect(W * .5 + 93, 66, 5, G - 66); }
  if (kind === 'drum') { c.fillStyle = mid; c.fillRect(W / 2 - 100, 46, 5, G - 46); c.fillRect(W / 2 + 95, 46, 5, G - 46); path(c, ['M', W / 2 - 118, 52, 'Q', W / 2 - 60, 40, W / 2, 12, 'Q', W / 2 + 60, 40, W / 2 + 118, 52, 'L', W / 2, 40, 'Z']); c.fill(); }
  c.globalAlpha = 1; c.fillStyle = INK; path(c, ['M', 0, H, 'L', 0, G + 2]); for (let x = 0; x < W + 40; x += 40) c.quadraticCurveTo(x + 20, G - 3 + r() * 5, x + 40, G + 2); c.lineTo(W + 40, H); c.fill();
  for (let x = 0; x < W; x += 5 + r() * 9) { const h = 4 + r() * 6; path(c, ['M', x - 1.4, G + 3, 'Q', x, G - h * .6, x + (r() - .5) * 6, G - h, 'Q', x + 1, G - h * .4, x + 1.4, G + 3, 'Z']); c.fill(); }
  for (let x = 8; x < W; x += 14) holes(c, [x, G + 9, x + 7, G + 14], .9, '#a5552a');
  const e = c.createRadialGradient(W / 2, 110, W * .3, W / 2, 110, Math.max(170, W * .72)); e.addColorStop(0, 'rgba(28,11,7,0)'); e.addColorStop(1, 'rgba(28,11,7,.5)'); c.fillStyle = e; c.fillRect(0, 0, W, H); kanok(c, W, 0, 9); kanok(c, W, H, 11, 1);
};
ART.drum = (c, k) => { c.save(); c.scale(1 + k * .05, 1 + k * .05); pane(c, ['M', -30, -34, 'Q', 0, -44, 30, -34, 'Q', 42, 0, 30, 34, 'Q', 0, 44, -30, 34, 'Q', -42, 0, -30, -34, 'Z'], '#8f1f1b', 2.4); c.beginPath(); c.arc(0, 0, 31, 0, 7); c.fillStyle = '#f0d6a0'; c.fill(); c.strokeStyle = INK; c.lineWidth = 2.4; c.stroke(); c.beginPath(); c.arc(0, 0, 11, 0, 7); c.fillStyle = INK; c.fill(); const a = []; for (let i = 0; i < 22; i++) a.push(Math.cos(i * P / 11) * 35, Math.sin(i * P / 11) * 35.5); holes(c, a, 1.7, '#e3a92c'); c.restore(); };
ART.anvil = (c, heat, id) => { pane(c, ['M', -30, 0, 'L', -22, -10, 'L', -12, -16, 'L', -14, -24, 'L', -40, -30, 'L', -36, -38, 'L', 34, -38, 'L', 34, -28, 'L', 14, -24, 'L', 12, -16, 'L', 22, -10, 'L', 30, 0, 'Z'], '#4a2a20', 2); holes(c, [-8, -8, 0, -8, 8, -8], 1.6); c.save(); c.translate(-20, -42); if (id === 'arm') pane(c, ['M', 0, 3, 'L', 4, -12, 'L', 14, -8, 'L', 26, -8, 'L', 36, -12, 'L', 40, 3, 'Z'], heat, 1.6); else if (id === 'amu') pane(c, ['M', 4, 3, 'L', 4, -5, 'L', 36, -5, 'L', 36, 3, 'Z'], heat, 1.6); else pane(c, ['M', -4, 2, 'L', -4, -4, 'Q', 30, -5, 50, -14, 'Q', 42, 3, -4, 3, 'Z'], heat, 1.6); c.restore(); };
ART.weapon = weapon; ART.kanok = kanok; ART.INK = INK;
ART.MONK = { monk: 1 };

// ---------- ไอคอน 24×24 ----------
const I = {
  rice: '<path d="M12 22c0-7 0-10-1-15" fill="none" stroke="currentColor" stroke-width="2"/><path d="M11 7C8 6 8 3 10 1c2 2 3 4 1 6zM11 12c-4 0-5-3-5-5 3 0 5 2 5 5zM12 11c0-4 2-6 5-6 0 3-1 6-5 6zM12 17c-4 0-6-2-6-5 4 0 6 2 6 5zM12 16c0-4 3-6 6-6 0 4-2 6-6 6z"/>',
  wood: '<path fill-rule="evenodd" d="M2 9l13-5 7 5v6L9 21l-7-5zm5 4a3 3 0 1 0 0 .1zM11 10l8-3"/>', iron: '<path d="M6 8h12l4 10H2zM8 3h8l1 4H7z"/>', herb: '<path d="M11 22c0-6 0-8-1-11C4 11 2 7 2 3c6 0 9 3 9 7 1-5 5-7 11-7 0 7-4 11-9 11v8z"/>',
  coin: '<path fill-rule="evenodd" d="M12 2c6 0 9 4 9 9 0 6-4 11-9 11S3 17 3 11c0-5 3-9 9-9zm-1 5c-2 3-2 7 0 11h2c2-4 2-8 0-11z"/>', honor: '<path d="M4 2h2v20H4zM7 3h14l-4 5 4 5H7z"/>',
  scrap: '<path d="M3 21l3-7 5 4zM8 12l5-9 3 8-4 5zM15 15l6-3-2 8-5 1z"/>', cloth: '<path d="M3 3h18l-2 6 2 6-3 6-4-3-3 3-3-3-4 3 1-6-2-6z"/>', powder: '<path d="M9 2h6v4l4 6c2 5-1 10-7 10S3 17 5 12l4-6z"/>', nampi: '<path d="M12 1l8 8-8 14L4 9zM12 5L8 9l4 8 4-8z" fill-rule="evenodd"/>',
  camp: '<path d="M1 12L4 9l2-6h12l2 6 3 3h-3v9h-5v-6H9v6H4v-9z"/>', team: '<path d="M8 11a4 4 0 1 1 .1 0zM1 21c0-6 3-9 7-9s7 3 7 9zM17 11a3 3 0 1 1 .1 0zM17 21c0-3-1-6-2-8 5-1 8 2 8 8z"/>', war: '<path d="M2 2c8 2 13 7 16 13l3-1-2 3 3 4-2 1-4-3-3 2 1-3C8 14 4 9 2 2zM22 2c-1 5-3 9-6 12l-2-2c3-3 5-6 8-10zM9 17l-5 5-2-2 5-5z"/>', call: '<path fill-rule="evenodd" d="M4 5c5-3 11-3 16 0 3 5 3 9 0 14-5 3-11 3-16 0-3-5-3-9 0-14zm8 1a6 6 0 1 0 .1 0zm0 4a2 2 0 1 1-.1 0z"/>', craft: '<path d="M2 6l8-4 8 3v5h-5l-2-2-1 14H6L7 8z"/>', pet: '<path d="M2 3c1 5 4 6 7 6h6c3 0 6-1 7-6 2 7-2 10-5 10l-2 7-3 2-3-2-2-7C4 13 0 10 2 3z"/>',
  hall: '<path d="M1 11l5-3 6-6 6 6 5 3v2H1zM4 14h3v7H4zM10 14h4v7h-4zM17 14h3v7h-3zM2 21h20v2H2z"/>', wall: '<path d="M2 22V7l2-4 2 4v2h3V7l2-4 2 4v2h3V7l2-4 2 4v15h-4v-9h-3v9H9v-9H6v9z"/>', store: '<path fill-rule="evenodd" d="M2 9l10-7 10 7-2 1v10h2v2H2v-2h2V10zm6 4v7h8v-7z"/>',
  lock: '<path d="M6 10V8a6 6 0 0 1 12 0v2h2v12H4V10zm3 0h6V8a3 3 0 0 0-6 0z" fill-rule="evenodd"/>', hp: '<path d="M12 22C4 16 1 12 1 8c0-6 8-8 11-2 3-6 11-4 11 2 0 4-3 8-11 14z"/>', atk: '<path d="M22 1c-1 8-6 13-12 16l2 3-2 2-3-4-4 4-2-2 4-4-3-3 2-2 3 2C10 8 15 3 22 1z"/>', def: '<path d="M12 1l9 3c0 9-2 15-9 19C5 19 3 13 3 4z"/>', star: '<path d="M12 1c1 6 4 9 11 11-7 2-10 5-11 11-1-6-4-9-11-11 7-2 10-5 11-11z"/>',
  potion: '<path d="M8 1h8v3h-1v4c5 2 6 5 6 8 0 4-4 7-9 7s-9-3-9-7c0-3 1-6 6-8V4H8z"/>', bomb: '<path d="M14 6c5 1 8 5 8 9 0 5-4 8-9 8s-9-3-9-8c0-4 3-8 7-9V4h3zM15 4c1-3 4-4 7-2-2 0-4 1-5 4z"/>', treat: '<path d="M2 12h20c0 6-4 10-10 10S2 18 2 12zM4 10c1-6 5-3 6-6 2 4 7-1 10 6z"/>',
  feed: '<path d="M2 12h20c0 6-4 10-10 10S2 18 2 12zM4 10c1-6 5-3 6-6 2 4 7-1 10 6z"/>', wash: '<path d="M12 1c5 7 8 10 8 14a8 8 0 0 1-16 0c0-4 3-7 8-14z"/>', play: '<path fill-rule="evenodd" d="M12 2a10 10 0 1 0 .1 0zm0 3l4 3-1.500 5h-5L8 8z"/>', pow: '<path d="M3 9h3V6h4v4h4V6h4v3h3v6h-3v3h-4v-4h-4v4H6v-3H3z"/>', spd: '<path d="M14 1L4 14h6l-2 9 12-14h-7z"/>', hrt: '<path d="M12 22C4 16 1 12 1 8c0-6 8-8 11-2 3-6 11-4 11 2 0 4-3 8-11 14z"/>',
  cheer: '<path d="M2 9h4l10-6v18L6 15H2zM18 8c3 2 3 6 0 8zM8 16l2 6H7l-2-6z"/>', gear: '<path fill-rule="evenodd" d="M10 1h4l1 3 3 1 3-1 2 3-2 3v2l2 3-2 3-3-1-3 2-1 3h-4l-1-3-3-2-3 1-2-3 2-3v-2L1 7l2-3 3 1 3-1zm2 7a4 4 0 1 0 .1 0z"/>', book: '<path d="M2 3c4-1 7 0 9 2v17c-2-2-5-3-9-2zM22 3c-4-1-7 0-9 2v17c2-2 5-3 9-2z"/>', list: '<path d="M2 4h4v4H2zM9 4h13v4H9zM2 10h4v4H2zM9 10h13v4H9zM2 16h4v4H2zM9 16h13v4H9z"/>',
};
I.field = I.rice; I.yard = I.wood; I.mine = I.iron; I.garden = I.herb; I.forge = I.craft; I.wep = I.atk; I.arm = I.def; I.amu = I.cloth;
ART.ic = k => `<svg class="ic i-${k}" viewBox="0 0 24 24" aria-hidden="true">${I[k] || ''}</svg>`;
root.ART = ART;
})(window);
