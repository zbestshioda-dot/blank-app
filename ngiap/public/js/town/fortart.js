// วาดรั้วสังกะสี นาฬิกาปลุก ไซดักปลา เตาถ่าน และแผ่นเหล็กบนประตู (view.js เรียก) · กติกาอยู่ใน fort.js
(() => {
const TAU = Math.PI * 2;
// แผ่นลอนมองจากข้างบน: สันสว่างสลับร่องมืด · bad 0–1 ยิ่งบุบยิ่งเป็นสนิมและเบี้ยว
function fence(c, t, g) {
  const X = Math.floor(t.x), Y = Math.floor(t.y), at = (x, y) => FORT.at(g, x, y) || g.block(x, y), v = !(at(X - 1, Y) || at(X + 1, Y)) && (at(X, Y - 1) || at(X, Y + 1)), bad = 1 - t.hp / t.max, R = (k, x, y, w, h) => { c.fillStyle = k; c.fillRect(x, y, w, h); };
  c.save(); c.translate(t.x, t.y); if (v) c.rotate(Math.PI / 2); R('rgba(0,0,0,.36)', -.5, -.04, 1.06, .42); c.rotate(bad * .07 * (X + Y & 1 ? 1 : -1));
  R('#4c5653', -.52, -.24, 1.04, .46); for (let i = 0; i < 8; i++) { const x = -.5 + i * .125; R('#9aa8a4', x, -.22, .07, .42); R('#c3cfca', x + .015, -.22, .025, .42); R('#6f7d79', x + .07, -.22, .055, .42); }
  R('#7a5638', -.52, -.05, 1.04, .1); R('#a57e50', -.52, -.05, 1.04, .05); for (const x of [-.38, 0, .38]) { c.fillStyle = '#dfe4e0'; c.beginPath(); c.arc(x, 0, .025, 0, TAU); c.fill(); }
  c.fillStyle = `rgba(142,74,40,${.3 + bad * .5})`; for (const [x, y, r] of [[-.34, .13, .07], [.2, -.15, .06], [.4, .1, .08], [-.08, .16, .05]]) { c.beginPath(); c.ellipse(x, y, r * (1 + bad), r * .6, 0, 0, TAU); c.fill(); }
  if (bad > .35) { c.strokeStyle = '#26302e'; c.lineWidth = .035; c.beginPath(); c.moveTo(-.2, -.2); c.lineTo(-.1, -.06); c.lineTo(-.17, .08); if (bad > .65) { c.moveTo(.3, .19); c.lineTo(.22, .04); c.lineTo(.31, -.1); } c.stroke(); } c.restore();
}
function thing(R, O, c, t, x, y, now, g) {
  if (t.k === 'fence') return fence(c, t, g);
  if (t.k === 'clock') { const r = t.on && t.n >= FORT.WAIT, s = r ? Math.sin(now * 60) * .035 : 0; O('rgba(0,0,0,.35)', x + .05, y + .08, .22, .16); O('#8a3428', x - .11 + s, y - .16, .08); O('#8a3428', x + .11 + s, y - .16, .08); O('#b8402e', x + s, y, .19); O('#f0ead8', x + s, y, .14); c.strokeStyle = '#26302e'; c.lineWidth = .025; const a = (t.on ? t.n / FORT.WAIT : 0) * TAU - Math.PI / 2; c.beginPath(); c.moveTo(x + s, y - .07); c.lineTo(x + s, y); c.lineTo(x + s + Math.cos(a) * .11, y + Math.sin(a) * .11); c.stroke(); if (r) { const f = now * 2 % 1; c.strokeStyle = `rgba(255,230,170,${.6 * (1 - f)})`; c.beginPath(); c.arc(x, y, .25 + f * .7, 0, TAU); c.stroke(); } }
  if (t.k === 'ftrap') {
    const b = Math.sin(now * 1.4 + x) * .03; c.save(); c.translate(x, y + b); O('rgba(10,24,26,.4)', .06, .1, .5, .22); c.fillStyle = '#7a5a34'; c.beginPath(); c.moveTo(-.46, -.17); c.quadraticCurveTo(.1, -.27, .46, -.05); c.lineTo(.46, .05); c.quadraticCurveTo(.1, .27, -.46, .17); c.fill();
    c.strokeStyle = '#c9a56a'; c.lineWidth = .025; for (const q of [-.14, -.07, 0, .07, .14]) { c.beginPath(); c.moveTo(-.46, q); c.quadraticCurveTo(.1, q * 1.5, .46, q * .3); c.stroke(); } c.lineWidth = .035; for (const [q, h] of [[-.44, .17], [-.18, .21], [.08, .2], [.3, .13]]) { c.beginPath(); c.moveTo(q, -h); c.lineTo(q, h); c.stroke(); }
    if (t.n >= 1) { O('#8fa9b3', -.05 + Math.sin(now * 5) * .03, .02, .14, .055); O('#dfe8ea', 0, 0, .06, .02); } c.restore(); O('#d8dcd6', x + .5, y - .1 + b, .05);
  }
  if (t.k === 'brazier') { O('rgba(0,0,0,.35)', x + .06, y + .1, .34, .26); O('#5d3a2a', x, y, .31); O('#a5663f', x, y - .02, .28); O('#2a1d18', x, y - .02, .2); if (t.n >= 1) { for (let i = 0; i < 5; i++) O(i % 2 ? '#e0602a' : '#ffb04a', x + Math.cos(i * 1.3) * .1, y - .02 + Math.sin(i * 1.3) * .09, .05 + Math.sin(now * 6 + i * 2) * .012); O('rgba(255,150,70,.2)', x, y, .42 + Math.sin(now * 5) * .02); } else for (let i = 0; i < 4; i++) O('#6d6a66', x + Math.cos(i * 1.6) * .09, y - .02 + Math.sin(i * 1.6) * .08, .045); for (const a of [.5, 2.6, 4.7]) O('#c98a5a', x + Math.cos(a) * .25, y + Math.sin(a) * .23 - .02, .045); }
}
// แผ่นเหล็กบนบานประตู วาดในกรอบช่องประตู (0–1)
function plate(R, O) { R('#3f4947', .03, .3, .94, .4); for (let i = 0; i < 6; i++) { R('#93a19d', .06 + i * .15, .32, .085, .36); R('#bcc8c3', .075 + i * .15, .32, .025, .36); } R('#59605a', .03, .46, .94, .07); for (const x of [.1, .5, .9]) O('#e4e9e5', x, .495, .03); }
// ของที่ตอกติดประตูหน้าต่าง: แผ่นเหล็ก ไม้ค้ำ ไม้กระดาน · วาดทับบาน
function nailed(c, d) {
  const R = (k, x, y, w, h) => { c.fillStyle = k; c.fillRect(x, y, w, h); }, O = (k, x, y, r) => { c.fillStyle = k; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }; if (d.pl && !d.open) plate(R, O);
  if (d.br && !d.open) { c.save(); c.translate(.5, .52); c.rotate(-.5); R('#4a3220', -.5, -.07, 1, .15); R('#b98d5a', -.48, -.07, .96, .1); c.restore(); }
  for (let i = 0; i < d.bd; i++) { c.save(); c.translate(.5, .3 + i * .15); c.rotate([.08, -.1, .05, -.06][i]); R('#4a3220', -.56, -.08, 1.12, .17); R('#a57e50', -.54, -.08, 1.08, .13); O('#d8dcd6', -.44, -.02, .03); O('#d8dcd6', .44, -.02, .03); c.restore(); }
}
window.FORTA = { thing, nailed };
})();
