// วาดกล่องยังชีพ ร่ม ควันสี และเครื่องที่บินผ่าน (view.js เรียก) · กติกาอยู่ใน relief.js
(() => {
const TAU = Math.PI * 2, V = 9, kit = c => ({ R: (k, x, y, w, h) => { c.fillStyle = k; c.fillRect(x, y, w, h); }, O: (k, x, y, r, q = r) => { c.fillStyle = k; c.beginPath(); c.ellipse(x, y, r, q, 0, 0, TAU); c.fill(); } });
// กล่องไม้รัดสาย ร่มพับกองอยู่ข้างๆ
function box(c, x, y) {
  const { R, O } = kit(c); O('rgba(0,0,0,.3)', x + .1, y + .34, .78, .34); c.fillStyle = '#d8d2bd'; c.beginPath(); c.moveTo(x + .3, y - .3); c.quadraticCurveTo(x + .9, y - .75, x + 1.25, y - .2); c.quadraticCurveTo(x + 1.5, y + .3, x + 1, y + .42); c.quadraticCurveTo(x + .6, y + .5, x + .3, y + .2); c.fill(); c.fillStyle = '#c0482e'; c.beginPath(); c.moveTo(x + .5, y - .42); c.quadraticCurveTo(x + .95, y - .3, x + 1.05, y + .41); c.lineTo(x + .78, y + .44); c.quadraticCurveTo(x + .75, y - .1, x + .4, y - .34); c.fill(); c.strokeStyle = '#a9a48f'; c.lineWidth = .035; for (const k of [-.18, .06, .3]) { c.beginPath(); c.moveTo(x + .3, y); c.quadraticCurveTo(x + .5, y + k, x + 1.1, y + k * 1.1); c.stroke(); }
  R('#4d3a24', x - .55, y - .42, 1, .92); R('#8f7047', x - .5, y - .38, .9, .62); for (let i = 1; i < 4; i++) R('#765a36', x - .5, y - .38 + i * .155, .9, .025); R('#6a5030', x - .5, y + .26, .9, .2); R('#c9a83f', x - .3, y - .38, .09, .84); R('#c9a83f', x + .12, y - .38, .09, .84); R('#e9e4d0', x - .17, y - .2, .25, .25); R('#b8402e', x - .075, y - .18, .06, .21); R('#b8402e', x - .15, y - .105, .21, .06);
}
function smoke(c, x, y, now) { const { O } = kit(c); for (let i = 0; i < 11; i++) { const f = (now * .16 + i / 11) % 1; c.globalAlpha = .5 * (1 - f) * Math.min(1, f * 6); O(i % 3 ? '#e08a3c' : '#f0b070', x - .7 + f * 3.2 + Math.sin(i * 5 + now) * .2, y - .1 - f * 3.6, .18 + f * .85); } c.globalAlpha = 1; }
const under = (g, c, now, see) => { for (const q of g.piles) if (q.sup && see(q.x, q.y)) box(c, q.x, q.y); };
// เครื่องบินสูง เงาวิ่งบนพื้นก่อนตัวเครื่อง · ร่มลงช่วงแปดวินาทีท้าย
function over(g, c, now) {
  const s = g.sup; if (!s) return; if (s.sm > 0 && g.piles.some(q => q.sup && Math.abs(q.x - s.x) + Math.abs(q.y - s.y) < 2)) smoke(c, s.x, s.y, now); if (!(s.fl > 0)) return; const { O } = kit(c), T = RELIEF.FLY - s.fl - (RELIEF.FLY - RELIEF.DROP), X = s.x + Math.cos(s.a) * T * V, Y = s.y - 5 + Math.sin(s.a) * T * V;
  c.save(); c.globalAlpha = .22; c.translate(X + 3, Y + 11); c.rotate(s.a); O('#000', 0, 0, 3, 1.3); O('#000', -3.4, 0, 2.6, .3); O('#000', 0, 0, 5); c.restore(); c.globalAlpha = 1;
  if (T > 0) { const f = Math.min(1, T / RELIEF.DROP), h = (1 - f) * 9, x = s.x + Math.sin(now * 1.6) * .5 * (1 - f), y = s.y - h, z = 1 + (1 - f) * .5; c.globalAlpha = .15 + f * .2; O('#000', s.x + h * .3, s.y + .3, 1.5, 1); c.globalAlpha = 1; c.save(); c.translate(x, y); c.scale(z, z); c.rotate(Math.sin(now * 1.6) * .12); const r = 1.5; for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#e9e4d0' : '#c0482e'; c.beginPath(); c.moveTo(0, -.5); c.arc(0, -.5, r, i * TAU / 8, (i + 1) * TAU / 8); c.fill(); } O('rgba(255,255,255,.2)', -.4, -.95, .7, .45); O('#8a8368', 0, -.5, .16); c.restore(); }
  c.save(); c.translate(X, Y); c.scale(1.5, 1.5); c.rotate(s.a); HELI.body(c, now, 22, 0); c.restore();
}
window.PARCEL = { under, over, box };
})();
