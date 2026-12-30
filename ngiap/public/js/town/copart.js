// วาดโรงพัก: ลูกกรง ประตูห้องขัง ประตูคลัง รถสายตรวจ เสาธง เสื้อเกราะ และไฟไซเรน (view.js กับ art.js เรียก) · กติกาอยู่ใน cop.js
(() => {
const TAU = Math.PI * 2, box = c => (k, x, y, w, h) => { c.fillStyle = k; c.fillRect(x, y, w, h); };
// ลูกกรงแนวนอนยาว w ช่อง
const bars = (R, x, y, w) => { R('rgba(0,0,0,.3)', x, y + .4, w, .5); R('#23292b', x, y + .3, w, .42); for (let i = 0; i < w * 5; i++) { R('#59625f', x + .05 + i * .2, y + .2, .1, .62); R('#aeb8b3', x + .05 + i * .2, y + .2, .04, .62); } R('#39413f', x, y + .16, w, .13); R('#8d9793', x, y + .16, w, .05); R('#39413f', x, y + .72, w, .13); R('#8d9793', x, y + .72, w, .05); };
Object.assign(ART.more, {
  bars: (p, { R }) => bars(R, p.x, p.y, p.w),
  flag: (p, { R, O }) => { O('rgba(0,0,0,.3)', p.x + .6, p.y + .66, .42, .3); O('#8d918a', p.x + .5, p.y + .56, .4); O('#c9c6b6', p.x + .5, p.y + .52, .31); R('#59605a', p.x + .45, p.y - 1.5, .1, 2.05); R('#c9d2ce', p.x + .45, p.y - 1.5, .04, 2.05); O('#e0b04e', p.x + .5, p.y - 1.52, .09); const x = p.x + .55, y = p.y - 1.42; ['#a8302a', '#efe9d8', '#2c3a66', '#2c3a66', '#efe9d8', '#a8302a'].forEach((k, i) => R(k, x, y + i * .15, 1.35, .155)); R('rgba(0,0,0,.13)', x + .42, y, .2, .9); R('rgba(0,0,0,.13)', x + 1, y, .2, .9); },
  patrol: (p, K) => { const { R, c } = K, { x, y } = p; if (ART.fleet) ART.fleet(c, 2, x, y, 5, 2); else { R('#6b7f8c', x, y, 5, 2); }
    c.save(); c.globalAlpha = .88; R('#e4e0d2', x + 2.32, y + .32, .68, 1.34); c.globalAlpha = .5; K.RR('#efece0', x + 3.42, y + .32, 1.3, 1.34, .2); c.globalAlpha = .8; K.RR('#7a2c26', x + 3.42, y + .82, 1.3, .34, .05); c.restore(); R('rgba(0,0,0,.35)', x + 2.56, y + .4, .34, 1.26); R('#1d2325', x + 2.5, y + .34, .32, 1.3); R('#c0342c', x + 2.55, y + .39, .22, .52); R('#2f5fb8', x + 2.55, y + 1.07, .22, .52); R('#ff8d7c', x + 2.55, y + .39, .07, .52); R('#8ab4ff', x + 2.55, y + 1.07, .07, .52); R('#e9e4d0', x + 2.55, y + .94, .22, .1); },
  // โต๊ะทำงาน: แฟ้ม กระดาษ โทรศัพท์
  desk: (p, { R, O, hash }) => { const { x, y } = p, h = hash(x, y, 5); R('rgba(0,0,0,.32)', x + .06, y + .2, 1.94, .82); R('#4a3220', x + .04, y + .06, 1.92, .86); R('#7f5c3a', x + .08, y + .08, 1.84, .62); R('#94714a', x + .08, y + .08, 1.84, .07); for (const i of [.12, 1.36]) { R('#5d4129', x + i, y + .74, .52, .14); R('#c9a83f', x + i + .2, y + .79, .12, .04); } R('#e9dfc6', x + .3 + h * .2, y + .22, .34, .4); R('#8a8368', x + .35 + h * .2, y + .3, .22, .03); R('#8a8368', x + .35 + h * .2, y + .38, .16, .03); R(h > .5 ? '#34506b' : '#7a2c22', x + .86, y + .2, .4, .3); R('#e9dfc6', x + .9, y + .24, .14, .08); if (h > .3) { R('#1d2325', x + 1.46, y + .2, .32, .3); R('#4a5457', x + 1.42, y + .17, .4, .1); O('#8d9793', x + 1.62, y + .38, .07); } else O('#e9e4d0', x + 1.6, y + .36, .1); },
  // เคาน์เตอร์แจ้งความ
  cdesk: (p, { R, O }) => { const { x, y, w } = p; R('rgba(0,0,0,.35)', x + .05, y + .3, w, .82); R('#4a3220', x, y + .04, w, .94); R('#8a6440', x + .04, y + .06, w - .08, .5); R('#a57e50', x + .04, y + .06, w - .08, .07); for (let i = 0; i < w; i++) { R('#6b4a2e', x + i + .06, y + .62, .88, .3); R('#7f5c3a', x + i + .12, y + .66, .76, .2); } R('#e9dfc6', x + 1.1, y + .16, .5, .32); R('#8a8368', x + 1.18, y + .24, .32, .03); R('#8a8368', x + 1.18, y + .32, .24, .03); R('#34506b', x + 3, y + .15, 1.2, .3); R('#e9e4d0', x + 3.12, y + .24, .96, .1); R('#1d2325', x + 5.4, y + .16, .5, .32); O('#8d9793', x + 5.65, y + .32, .08); O('#b38a38', x + 6.9, y + .32, .13); O('#e2c06a', x + 6.88, y + .3, .07); },
});
// ประตูลูกกรงกับประตูเหล็ก (วาดในช่องของประตู 1 x 1)
function door(c, d) {
  const R = box(c), O = (k, x, y, r) => { c.fillStyle = k; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
  if (d.broken) { for (let i = 0; i < 4; i++) { c.save(); c.translate(.2 + i * .2, .5 + i % 2 * .3); c.rotate(i * 1.1); R(d.cell ? '#59625f' : '#4b5557', -.3, -.05, .6, .1); c.restore(); } return; }
  if (d.cell) { if (d.open) { R('rgba(0,0,0,.3)', .06, .5, .2, .95); R('#39413f', 0, .45, .16, .95); for (let i = 0; i < 4; i++) R('#aeb8b3', .03, .5 + i * .22, .1, .08); return; } bars(R, 0, 0, 1); R('#39413f', 0, .16, .08, .69); R('#39413f', .92, .16, .08, .69); R('#2b3234', .66, .36, .24, .28); R(d.lock ? '#d0a53a' : '#9aa5a0', .72, .43, .12, .14); return; }
  if (d.open) { R('rgba(0,0,0,.3)', .08, .5, .2, .95); R('#3b4446', 0, .45, .2, .95); R('#7d8a88', .03, .48, .06, .88); return; }
  R('rgba(0,0,0,.3)', 0, .4, 1, .5); R('#2b3234', 0, .16, 1, .68); R('#66726f', .04, .2, .92, .56); R('#84918d', .04, .2, .92, .1); for (const x of [.1, .9]) for (const y of [.36, .66]) O('#3b4446', x, y, .035); O('#2b3234', .5, .5, .17); O('#aeb8b3', .5, .5, .13); O('#4b5557', .5, .5, .07); for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + .4; O('#aeb8b3', .5 + Math.cos(a) * .17, .5 + Math.sin(a) * .17, .035); } R(d.lock ? '#d0a53a' : '#9aa5a0', .8, .43, .08, .14);
}
// เสื้อเกราะทับเสื้อ (หันหน้าไปทาง +x)
function vest(c) { const R = (k, x, y, w, h, r) => { c.fillStyle = k; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); }; R('#161c1f', -.19, -.25, .37, .5, .1); R('#2f3d45', -.165, -.225, .32, .45, .08); for (const y of [-.2, .12]) R('#46565e', -.165, y, .32, .08, .02); R('#1f292e', .06, -.1, .08, .2, .02); }
// ไฟไซเรน: แดงสลับน้ำเงิน · โหมดภาพนิ่งกะพริบช้าและจาง
const beam = { r: 11, rgb: '' };
const phase = (now, calm) => Math.floor(now * (calm ? 1 : 3)) % 2;
function lamp(g, now, calm) { if (!(g.cop && g.cop.t > 0)) return []; const o = g.m.cop.car; beam.x = o.x; beam.y = o.y; if (!g.free(beam.x, beam.y, .1)) beam.y = o.y + 1.6; beam.rgb = phase(now, calm) ? '96,150,255' : '255,86,70'; beam.f = calm ? .5 : 1; return [beam]; }
function over(g, c, now, calm) { if (!(g.cop && g.cop.t > 0)) return; const o = g.m.cop.car, i = phase(now, calm), x = o.x + .06, y = o.y + (i ? .35 : -.35), k = i ? '96,150,255' : '255,86,70', q = c.createRadialGradient(x, y, .05, x, y, 3.2); q.addColorStop(0, `rgba(${k},${calm ? .3 : .6})`); q.addColorStop(.25, `rgba(${k},${calm ? .12 : .25})`); q.addColorStop(1, `rgba(${k},0)`); c.fillStyle = q; c.beginPath(); c.arc(x, y, 3.2, 0, TAU); c.fill(); }
window.COPART = { door, vest, lamp, over };
})();
