// วาดเมืองล่าง: รถพยาบาล ของบนดาดฟ้า ลานจอด ไฟ และเครื่องกู้ภัย (view.js เรียก) · กติกาอยู่ใน ward.js
(() => {
const TAU = Math.PI * 2, WD = WARD;
Object.assign(ART.more, {
  ambu: (p, { RR, R, L, c }) => { const { x, y, w, h } = p; c.globalAlpha = .45; RR('#000', x, y + .15, w, h, .35); c.globalAlpha = 1; RR('#d9dcd2', x + .05, y + .1, w - .1, h - .2, .28); RR('#eef0e8', x + 1.35, y + .2, w - 1.6, h - .4, .12); RR('#26333a', x + .72, y + .28, .5, h - .56, .12); R('#b8402e', x + 1.35, y + .92, w - 1.6, .16); R('#b8402e', x + 2.75, y + .5, .32, 1); R('#b8402e', x + 2.41, y + .84, 1, .32); R('#7a2c22', x + 1.18, y + .42, .16, .42); R('#34608a', x + 1.18, y + 1.16, .16, .42); L('#8d938b', .05, x + w - .3, y + .3, x + w - .3, y + h - .3); },
  ac: (p, { R, O, RR }) => { const { x, y } = p; R('rgba(0,0,0,.35)', x + .16, y + .22, 1.8, 1.76); RR('#7f8780', x + .08, y + .06, 1.8, 1.76, .1); RR('#a9ada4', x + .14, y + .1, 1.68, 1.6, .08); O('#3a4240', x + .98, y + .9, .62); O('#59605a', x + .98, y + .9, .52); for (let i = 0; i < 5; i++) R('#2b3230', x + .44, y + .5 + i * .2, 1.08, .06); O('#8d938b', x + .98, y + .9, .14); },
  tank: (p, { O, L }) => { const x = p.x + 1.5, y = p.y + 1.5; O('rgba(0,0,0,.35)', x + .16, y + .24, 1.42); O('#4a6f86', x, y, 1.38); O('#6d93a8', x, y - .05, 1.22); O('#87abbd', x - .12, y - .16, .92); O('#4a6f86', x, y - .05, .4); O('#5f8498', x, y - .07, .3); L('#c9d2ce', .1, x + 1.2, y - .6, x + 1.5, y - .6, x + 1.5, y + 1.1); },
  mast: (p, { R, L, O }) => { const x = p.x + 1.5, y = p.y + 1.5; for (const [a, b] of [[-1.3, -1.2], [1.3, -1.2], [-1.3, 1.2], [1.3, 1.2]]) { L('#262d2b', .05, x, y, x + a, y + b); R('#59605a', x + a - .14, y + b - .14, .28, .28); } R('rgba(0,0,0,.35)', x - .42, y - .3, 1, .96); R('#b8402e', x - .46, y - .46, .92, .92); R('#d8d2bd', x - .32, y - .32, .64, .64); L('#b8402e', .09, x - .46, y - .46, x + .46, y + .46); L('#b8402e', .09, x + .46, y - .46, x - .46, y + .46); O('#e9e4d0', x + .62, y - .42, .34); O('#8d938b', x + .62, y - .42, .1); },
  txbox: (p, { R, O }) => { const { x, y } = p; R('rgba(0,0,0,.35)', x + .08, y + .14, 1.92, .86); R('#26302e', x + .04, y + .02, 1.92, .88); R('#59605a', x + .1, y + .08, 1.8, .7); R('#1b2222', x + .2, y + .16, .72, .34); O('#c9a83f', x + 1.16, y + .32, .1); O('#c9a83f', x + 1.44, y + .32, .1); O('#8a2c22', x + 1.72, y + .32, .07); for (let i = 0; i < 5; i++) R('#a9ada4', x + .24 + i * .3, y + .6, .16, .07); },
});
const kit = c => ({ R: (k, x, y, w, h) => { c.fillStyle = k; c.fillRect(x, y, w, h); }, O: (k, x, y, r, q = r) => { c.fillStyle = k; c.beginPath(); c.ellipse(x, y, r, q, 0, 0, TAU); c.fill(); }, L: (k, w, ...p) => { c.strokeStyle = k; c.lineWidth = w; c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.stroke(); } });
// ลานจอด ไฟขอบลาน สายวิทยุ (ใต้คน)
function pad(g, c, now) {
  const m = g.m, { x, y } = m.pad, { R, O, L } = kit(c), s = g.wd, on = g.hot(m.hosp) && !s.cut, blink = s.on ? .55 + .45 * Math.sin(now * 5) : 1;
  c.strokeStyle = 'rgba(214,190,96,.75)'; c.lineWidth = .22; c.beginPath(); c.arc(x, y, 4.6, 0, TAU); c.stroke(); c.lineWidth = .06; c.beginPath(); c.arc(x, y, 5.1, 0, TAU); c.stroke(); for (const a of [-1.15, 1.15]) R('rgba(222,216,196,.8)', x + a - .22, y - 1.7, .44, 3.4); R('rgba(222,216,196,.8)', x - 1.1, y - .22, 2.2, .44);
  for (let i = 0; i < 8; i++) { const a = i * TAU / 8, X = x + Math.cos(a) * 5.1, Y = y + Math.sin(a) * 5.1; O('#26302e', X, Y, .16); O(on ? '#ffd88a' : '#6d6f68', X, Y, .1); if (on) { c.globalAlpha = .28 * blink; O('#ffd88a', X, Y, .42); c.globalAlpha = 1; } }
  for (const [a, b] of [[-6, -5], [6, -5], [-6, 5], [6, 5]]) { L('#33403c', .12, x + a, y + b + .3, x + a, y + b - .1); R('#26302e', x + a - .26, y + b - .3, .52, .32); R(on ? '#fff0c0' : '#8a8f86', x + a - .2, y + b - .24, .4, .2); }
  const t = m.tx; if (!s.fx) { L('#1b1f1e', .05, t.x + .7, t.y - .8, t.x + 1.3, t.y - .3, t.x + 1.15, t.y + .3); O('#f0a84a', t.x + 1.15, t.y + .32, .06); } else L('#1b1f1e', .06, t.x + .8, t.y - 1, t.x + 1.7, t.y - 1.1, t.x + 2.4, t.y - .6); O(s.fx && on ? '#7fd08a' : '#8a2c22', t.x + .72, t.y - 1.28, .07);
  if (s.cut) { c.strokeStyle = `rgba(240,168,74,${.5 + Math.sin(now * 6) * .4})`; c.lineWidth = .09; c.beginPath(); c.arc(t.x, t.y - .9, 1.2, 0, TAU); c.stroke(); }
  if (s.on && s.left < 60) { c.strokeStyle = '#d8d2bd'; c.lineWidth = .05; const k = 1 - s.left / 60; for (let i = 0; i < 14; i++) { const f = (now * .9 + i / 14) % 1, a = i * 2.4; c.globalAlpha = k * .5 * (1 - f); c.beginPath(); c.arc(x, y, 1.5 + f * 5, a, a + .5); c.stroke(); } c.globalAlpha = 1; }
}
// ตัวเครื่องหันไปทางขวา (parcel.js ใช้ด้วย)
function body(c, now, idle, rd, al = 1) {
  const { R, O, L } = kit(c);
  for (const b of [-1.25, 1.25]) { L('#26302e', .14, -1.7, b, 1.7, b); for (const a of [-.9, .9]) L('#59605a', .1, a, b, a, b * .5); }
  c.fillStyle = '#a83a26'; c.beginPath(); c.moveTo(-1.4, -.42); c.lineTo(-5, -.14); c.lineTo(-5, .14); c.lineTo(-1.4, .42); c.fill(); R('#d9dcd2', -5.2, -.7, .4, 1.4); R('#a83a26', -5.12, -.7, .14, 1.4);
  O('#8a2c1e', -.06, .06, 2.32, 1.12); O('#c0482e', 0, 0, 2.24, 1.04); O('#d9dcd2', -.2, 0, 1.5, .5); R('#b8402e', -.42, -.36, .22, .72); R('#b8402e', -.67, -.11, .72, .22); c.fillStyle = '#22343c'; c.beginPath(); c.ellipse(1.42, 0, .74, .78, 0, -1.35, 1.35); c.fill(); c.fillStyle = 'rgba(200,226,226,.4)'; c.beginPath(); c.ellipse(1.62, -.26, .3, .16, .5, 0, TAU); c.fill(); if (rd) { R('#1b2222', -.5, .86, 1.1, .2); O('#ffd88a', .05, .98, .12); }
  c.save(); c.rotate(now * idle); c.globalAlpha *= .8; for (let i = 0; i < 4; i++) { c.rotate(TAU / 4); R('#1f2726', 0, -.12, 4.4, .24); R('#d9b23f', 3.9, -.12, .5, .24); } c.restore(); c.globalAlpha *= .16; O('#e4e8dc', 0, 0, 4.4); c.globalAlpha = al; O('#59605a', 0, 0, .3); c.save(); c.translate(-5.05, 0); c.rotate(now * 30); R('#1f2726', -.6, -.05, 1.2, .1); c.restore();
  if (Math.sin(now * 7) > .4) { c.globalAlpha = .9; O('#ff5a3c', -4.9, 0, .13); O('#7fd08a', .2, -1.05, .1); }
}
// เครื่องกู้ภัย: เงามาก่อน แล้วลดระดับลงช่วงสิบวินาทีสุดท้าย · จอดอยู่จนเช้า
let gone = 0; function craft(g, c, now) {
  const s = g.wd, { x, y } = g.m.pad, live = s.rd || s.on && s.left < 14; if (s.rd) gone = now; const out = !live && gone && now - gone < 5 ? (now - gone) / 5 : 0; if (!live && !out) return; const { R, O, L } = kit(c), up = s.rd ? 0 : out || Math.min(1, s.left / 14), X = x + (s.rd ? 0 : up * (out ? 26 : -14)), Y = y - up * 9, z = 1 + up * .55, idle = s.rd ? 6 : 22;
  c.save(); c.globalAlpha = .3 * (1 - up * .6); c.translate(X + .5 + up * 3, Y + .7 + up * 9); c.scale(z, z); c.rotate(-.12); O('#000', 0, 0, 2.6, 1.15); O('#000', 0, 0, 4.4); c.restore();
  c.save(); c.globalAlpha = out ? 1 - out : 1; c.translate(X, Y); c.scale(z, z); c.rotate(-.12);
  body(c, now, idle, s.rd, out ? 1 - out : 1); c.restore(); c.globalAlpha = 1;
}
const near = (g, x0, y0, w, h) => { const r = g.m.roof; return y0 + h > r.y - 2 && x0 < r.x + r.w && x0 + w > r.x; };
const under = (g, c, x0, y0, w, h, now) => { if (near(g, x0, y0, w, h)) pad(g, c, now); }, over = (g, c, x0, y0, w, h, now) => { if (near(g, x0, y0, w, h)) craft(g, c, now); };
const lamp = g => WD.lights(g).map(l => ({ ...l, st: 1 })).concat(g.wd.rd ? [{ x: g.m.pad.x + 1, y: g.m.pad.y + 1, r: 5, warm: 1 }] : []);
window.HELI = { under, over, lamp, body };
})();
