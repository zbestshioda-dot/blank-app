// วาดฝั่งตะวันออก: ป้ายหมู่บ้าน แผนที่ผนัง หลังคาที่ว่าการ กากบาทหน้าบ้านที่ถูกค้นแล้ว (art.js view.js เรียก) · กติกาอยู่ใน east.js
(() => {
const line = (c, k, w, ...p) => { c.strokeStyle = k; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.stroke(); c.lineCap = 'butt'; };
// ผังย่อ: ถนน คลอง บ้านเป็นจุด
const chart = (R, x, y, w, h, s) => { R('#e9dfc0', x, y, w, h); R('#7fa9ad', x, y + h * .08, w, h * .12); for (const i of [.2, .5, .78]) R('#b9a77c', x + w * i, y + h * .2, w * .035, h * .8); for (const j of [.42, .74]) R('#b9a77c', x, y + h * j, w, h * .07); for (let i = 0; i < w * 7; i++) R(ART.hash(i, s) < .3 ? '#a8532e' : '#6d7f5a', x + ART.hash(i, s, 2) * (w - .1), y + h * (.24 + ART.hash(i, s, 3) * .68), .08, .06); };
Object.assign(ART.more, {
  vboard: (p, { R }) => { const { x, y } = p; R('rgba(0,0,0,.3)', x + .12, y + .78, 1.9, .16); for (const i of [.14, 1.74]) { R('#3f2c1b', x + i, y - .5, .13, 1.4); R('#8a6440', x + i, y - .5, .05, 1.4); } R('#3f2c1b', x, y - .62, 2, 1.02); R('#2f5a4a', x + .05, y - .58, 1.9, .94); chart(R, x + .13, y - .5, 1.2, .78, p.x); for (let i = 0; i < 4; i++) R('#e9dfc6', x + 1.44, y - .46 + i * .19, .4 - (i % 2) * .12, .07); R('#5e4028', x - .1, y - .74, 2.2, .14); R('#a67a4c', x - .1, y - .74, 2.2, .05); },
  amap: (p, { R }) => { const { x, y, w } = p, Y = y - .62; R('#4a3220', x, Y, w, 1.06); R('#8a6440', x, Y, w, .06); chart(R, x + .1, Y + .1, w - .2, .86, 7); R('#c0342c', x + w * .42, Y + .42, .14, .14); },
});
// หลังคาปั้นหยากระเบื้องแดง สันครีม มุขกลางมีหน้าจั่ว
function roof(b, c) {
  const x0 = .5, y0 = .5, w = b.w - 1, h = b.h - 1, m = h / 2, R = (k, x, y, w, h) => { c.fillStyle = k; c.fillRect(x, y, w, h); }, poly = (k, ...p) => { c.fillStyle = k; c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); c.fill(); }, x1 = x0 + w, y1 = y0 + h;
  poly('#93452f', x0, y0, x1, y0, x1 - m, y0 + m, x0 + m, y0 + m); poly('#a95239', x0, y1, x1, y1, x1 - m, y0 + m, x0 + m, y0 + m); poly('#7f3a28', x0, y0, x0 + m, y0 + m, x0, y1); poly('#8a4030', x1, y0, x1 - m, y0 + m, x1, y1);
  c.save(); c.beginPath(); c.rect(x0, y0, w, h); c.clip(); for (let y = y0 + .5; y < y1; y += .5) R('rgba(0,0,0,.13)', x0, y, w, .07); for (let i = 0; i < 90; i++) R(i % 3 ? 'rgba(0,0,0,.12)' : 'rgba(255,220,180,.1)', x0 + ART.hash(i, 3) * w, y0 + Math.floor(ART.hash(i, 4) * h * 2) / 2, .5, .42); c.restore();
  line(c, '#d9c79a', .26, x0 + m, y0 + m, x1 - m, y0 + m); for (const p of [[x0, y0, x0 + m, y0 + m], [x0, y1, x0 + m, y0 + m], [x1, y0, x1 - m, y0 + m], [x1, y1, x1 - m, y0 + m]]) line(c, '#c9b486', .2, ...p);
  const cx = b.w / 2, t = y0 + m, k = 4.6; poly('#7f3a28', cx - k, y1, cx, t, cx, y1); poly('#b45a3f', cx + k, y1, cx, t, cx, y1); poly('#e6dcc0', cx - k + .9, y1, cx, y1 - 3.1, cx + k - .9, y1); poly('#cfc19c', cx - k + 1.8, y1, cx, y1 - 2.4, cx + k - 1.8, y1); line(c, '#d9c79a', .22, cx - k, y1, cx, t, cx + k, y1); c.fillStyle = '#b38a38'; c.beginPath(); c.arc(cx, y1 - 1.05, .52, 0, 7); c.fill(); c.fillStyle = '#7a2c26'; c.beginPath(); c.arc(cx, y1 - 1.05, .3, 0, 7); c.fill();
  c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = .1; c.strokeRect(x0, y0, w, h);
}
// กากบาทสเปรย์บนพื้นหน้าประตู: หลังนี้มีคนค้นไปแล้ว
let doors = null, of = null;
function under(g, c, x0, y0, w, h) {
  if (x0 + w < EAST.X0) return; if (of !== g.m) { of = g.m; doors = new Map(); for (const d of g.m.doors) if (d.front && !d.win && !doors.has(d.b)) { const B = g.m.builds[d.b]; doors.set(d.b, [d.x + .5, d.y === B.y ? d.y - .55 : d.y + 1.55]); } }
  for (const i of EAST.view(g).x) { const d = doors.get(i); if (!d || d[0] < x0 - 1 || d[0] > x0 + w + 1 || d[1] < y0 - 1 || d[1] > y0 + h + 1) continue; const [x, y] = d; c.save(); c.globalAlpha = .72; line(c, '#c0342c', .13, x - .36, y - .3, x + .34, y + .3); line(c, '#c0342c', .12, x + .36, y - .32, x - .3, y + .28); c.globalAlpha = .4; line(c, '#c0342c', .05, x + .34, y + .3, x + .36, y + .46); c.restore(); }
}
window.EASTART = { roof, under };
})();
