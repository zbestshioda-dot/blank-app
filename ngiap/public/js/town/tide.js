// วาดน้ำหลาก เสาวัดน้ำ เรือใหญ่ และลุงเสริฐ (view.js เรียก) · กติกาอยู่ใน flood.js กับ serit.js
(() => {
const TAU = Math.PI * 2, FL = FLOOD, SR = SERIT;
let cv = null, was = -1, of = null, ln = 0;
// แผ่นน้ำ 1 จุดต่อ 1 ช่อง ขยายแบบนุ่ม ขอบน้ำจึงไม่เป็นเหลี่ยม · ทำใหม่เมื่อน้ำขึ้นลงพอเห็น
function sheet(m) {
  const q = Math.round(m.lv * 25); if (cv && q === was && of === m && ln === m.liftN) return cv; was = q; of = m; ln = m.liftN; cv = cv || Object.assign(document.createElement('canvas'), { width: m.W, height: m.H }); const c = cv.getContext('2d'), im = c.createImageData(m.W, m.H), H = FL.hgt(m);
  for (let i = 0; i < m.W * m.H; i++) { const d = m.floor[i] === 'water' || m.solid[i] === 1 ? 0 : m.lv - H[i] - (m.lift && m.lift.has(i) ? 2 : 0), k = d <= FL.KNEE ? 0 : Math.min(1, .5 + d * .4); im.data[i * 4] = 74 - 20 * k; im.data[i * 4 + 1] = 98 - 14 * k; im.data[i * 4 + 2] = 90 - 10 * k; im.data[i * 4 + 3] = 235 * k; } c.putImageData(im, 0, 0); return cv;
}
function ground(g, c, x0, y0, w, h) {
  const m = g.m; if (!(m.lv > 0)) return; const x = Math.max(0, x0), y = Math.max(0, y0), W = Math.min(m.W - x, w), H = Math.min(m.H - y, h), now = performance.now() / 1000; c.imageSmoothingEnabled = true; c.drawImage(sheet(m), x, y, W, H, x, y, W, H);
  // แสงสะท้อนเป็นริ้ว ลอยช้าๆ ตามน้ำ
  c.strokeStyle = '#b9d0c0'; c.lineWidth = .035; for (let j = Math.floor(y0 / 2); j <= (y0 + h) / 2; j++) for (let i = Math.floor(x0 / 2); i <= (x0 + w) / 2; i++) { const a = ART.hash(i, j, 71); if (a > .75) continue; const X = i * 2 + ART.hash(i, j, 72) * 1.4 + Math.sin(now * .4 + a * 40) * .25, Y = j * 2 + ART.hash(i, j, 73) * 1.6, d = FL.deep(g, X, Y); if (!d) continue; c.globalAlpha = (.22 + .3 * Math.max(0, Math.sin(now * .9 + a * 60))) * Math.min(1, d + .3); c.beginPath(); c.moveTo(X, Y); c.quadraticCurveTo(X + .3, Y - .07, X + .62, Y); c.stroke(); } c.globalAlpha = 1;
}
// คนในน้ำ: วงน้ำกระเพื่อม ตัวที่แช่อยู่นิ่งๆ เห็นแค่เงา
function wake(g, c, x0, y0, w, h, ui) {
  if (!(g.m.lv > 0)) return; const now = performance.now() / 1000, one = (o, a, k) => { if (o.x < x0 - 1 || o.x > x0 + w + 1 || o.y < y0 - 1 || o.y > y0 + h + 1) return; const d = FL.deep(g, o.x, o.y); if (!d) return; c.globalAlpha = a * (d < 1 ? .22 : .42) * k; c.fillStyle = '#3d5650'; c.beginPath(); c.arc(o.x, o.y, .52, 0, TAU); c.fill(); c.strokeStyle = '#cfe0d3'; c.lineWidth = .04; for (let i = 0; i < 2; i++) { const f = (now * .7 + i / 2 + (o.id || 0) * .37) % 1; c.globalAlpha = a * .5 * (1 - f); c.beginPath(); c.ellipse(o.x, o.y, .4 + f * .5, .36 + f * .42, 0, 0, TAU); c.stroke(); } };
  for (const z of g.z) if (z.st !== 'dead' && !z.sub && z.va > .04) one(z, z.va, z.st === 'idle' ? 1.9 : 1); if (!ui.show) for (const p of g.ps) if (!p.away && !(p.bike && g.motor(p)) && p.st !== 'dead') one(p, 1, 1); c.globalAlpha = 1;
}
// ---------- เสาวัดน้ำ ----------
function pole(g, c) {
  const { x, y } = FL.POLE, l = g.m.lv || 0; c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(x + .1, y + .2, .3, .14, 0, 0, TAU); c.fill(); c.fillStyle = '#e4dcc4'; c.fillRect(x - .13, y - 1.35, .26, 1.5); c.fillStyle = '#26302e'; for (let i = 0; i < 6; i++) c.fillRect(i % 2 ? x - .13 : x, y - 1.3 + i * .24, .13, .1); c.fillStyle = '#c8553a'; c.fillRect(x - .16, y - 1.38, .32, .07);
  const d = FL.day(g), k = Math.max(l / 3, d >= FL.WARN && d < FL.UP ? (d - 14) * .03 : 0); if (k > 0) { c.fillStyle = 'rgba(62,92,88,.85)'; c.fillRect(x - .16, y + .15 - 1.3 * k, .32, 1.3 * k); c.fillStyle = '#cfe0d3'; c.fillRect(x - .18, y + .13 - 1.3 * k, .36, .04); }
}
// ---------- เรือข้าวลำใหญ่ หัวเรือชี้ไปทางขวา ----------
function ship(g, c, now) {
  const o = SR.pose(g); if (!o) return; const s = g.sr, { l, w } = SR.SHIP, L = l / 2, B = w / 2, R = (k, x, y, a, b, r = .06) => { c.fillStyle = k; c.beginPath(); c.roundRect(x, y, a, b, r); c.fill(); }, O = (k, x, y, r, q = r) => { c.fillStyle = k; c.beginPath(); c.ellipse(x, y, r, q, 0, 0, TAU); c.fill(); };
  const hull = (k, d) => { c.fillStyle = k; c.beginPath(); c.moveTo(-L - d, -B * .62); c.quadraticCurveTo(-L + 1, -B - d, -L + 3, -B - d); c.lineTo(L - 3.6, -B - d); c.quadraticCurveTo(L - .8, -B * .8, L + d, 0); c.quadraticCurveTo(L - .8, B * .8, L - 3.6, B + d); c.lineTo(-L + 3, B + d); c.quadraticCurveTo(-L + 1, B + d, -L - d, B * .62); c.quadraticCurveTo(-L - d - .3, 0, -L - d, -B * .62); c.fill(); };
  c.save(); c.globalAlpha = o.a; c.translate(o.x, SR.SHIP.y + Math.sin(now * .8) * .04); if (o.go || s.on) { c.strokeStyle = '#dbe8e2'; c.lineWidth = .09; for (let i = 0; i < 6; i++) { const f = (now * 1.1 + i / 6) % 1; c.globalAlpha = .4 * (1 - f) * o.a; c.beginPath(); c.arc(-L - .2 - f * 2.6, (i % 2 ? .5 : -.5) * (1 + f), .3 + f * .7, 0, TAU); c.stroke(); } c.globalAlpha = o.a; }
  c.save(); c.translate(.12, .2); hull('rgba(0,0,0,.34)', .1); c.restore(); hull('#2b1d14', .08); hull('#7a4f30', -.06); hull('#4c3322', -.34); for (let x = -L + 1.2; x < L - 2; x += .8) R('rgba(0,0,0,.18)', x, -B + .4, .05, w - .8, 0);
  // ประทุนโค้งกลางลำ
  R('#3a2a1c', -3.5, -B + .32, 7, w - .64, .3); for (let i = 0; i < 9; i++) { const y = -B + .42 + i * (w - .84) / 9, k = 1 - Math.abs(i - 3.6) / 7; R(`rgb(${Math.round(150 * k + 30)},${Math.round(124 * k + 26)},${Math.round(80 * k + 22)})`, -3.4, y, 6.8, (w - .84) / 9 + .02, 0); } for (const x of [-2.6, -.9, .8, 2.5]) R('rgba(40,26,14,.5)', x, -B + .42, .09, w - .84, 0);
  // หัวเรือ: กระสอบข้าว ผ้าสามสี · ท้ายเรือ: เครื่อง พวงมาลัย ลุง ตะเกียง
  for (const [x, y] of [[4, -.7], [4, .15], [4.75, -.3], [4.7, .5]]) { R('rgba(0,0,0,.3)', x + .05, y + .06, .66, .5, .14); R('#c9b98c', x, y, .66, .5, .14); R('#9a8a5e', x + .28, y + .05, .05, .4, 0); } ['#c0394a', '#e9dfc6', '#d9b23f'].forEach((k, i) => R(k, L - 1.15 + i * .14, -.42 + i * .04, .11, .84 - i * .08, .03));
  R('#26302e', -L + .7, -.75, 1.25, 1.1, .1); R(s.fx ? '#7f9a86' : '#6b4a3a', -L + .82, -.62, 1, .84, .06); R('#1b1f1e', -L + 1.05, -.5, .16, .6); R('#1b1f1e', -L + 1.4, -.5, .16, .6); if (!s.fx) { c.strokeStyle = '#d9b23f'; c.lineWidth = .05; c.beginPath(); c.moveTo(-L + 1.8, .1); c.quadraticCurveTo(-L + 2.2, .5, -L + 1.9, .8); c.stroke(); }
  const sm = s.on || s.rd || o.go; if (sm) for (let i = 0; i < 5; i++) { const f = (now * .7 + i / 5) % 1; O(`rgba(150,156,150,${.34 * (1 - f)})`, -L + .9 - f * .5, -.9 - f * 1.5, .12 + f * .42); }
  { const x = -L + 2.85, y = .75 + Math.sin(now * 1.3) * .03; O('rgba(0,0,0,.35)', x + .06, y + .1, .42, .36); O('#4f6a74', x, y, .4, .3); O('#c49a72', x + .2, y + .3, .1); O('#c49a72', x - .22, y + .28, .1); O('#c7a868', x, y - .02, .33); O('#a98a4e', x, y - .02, .2); O('#e2c98a', x - .02, y - .04, .1); }
  O('#4a3220', -L + 2.1, 1.25, .16); O('#ffd88a', -L + 2.1, 1.25, .1); c.restore();
  if (!o.go) { const x = SR.SPOT.x; c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(x - .42, 15.4, 1, 2.1); c.fillStyle = '#8a6440'; c.fillRect(x - .5, 15.35, 1, 2.05); c.fillStyle = '#6b4a2e'; for (let i = 0; i < 5; i++) c.fillRect(x - .5, 15.5 + i * .4, 1, .06);
    if (s.cut) { const a = .5 + Math.sin(now * 6) * .4; c.strokeStyle = `rgba(240,168,74,${a})`; c.lineWidth = .09; c.beginPath(); c.arc(x, 17.2, .55, 0, TAU); c.stroke(); c.strokeStyle = '#c9b98c'; c.lineWidth = .08; c.beginPath(); c.moveTo(x - 7.4, 14.4); c.bezierCurveTo(x - 5, 16.8, x - 3, 15.8, x - .1, 17.2); c.stroke(); } }
}
const lamp = g => { const o = SR.pose(g); return o && !o.go ? [{ x: SR.SHIP.x - 5.4, y: SR.SHIP.y + 1.2, r: 7, warm: 1 }, { x: SR.SPOT.x, y: 16.2, r: 4, warm: 1 }] : []; };
window.TIDE = { ground, wake, pole, ship, lamp };
})();
