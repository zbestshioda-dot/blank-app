// วาดหมา แผงโซลาร์ และประกายไฟบนน้ำ (view.js เรียก) · กติกาอยู่ใน dog.js solar.js swim.js
(() => {
const TAU = Math.PI * 2, C = { b: '#b9834a', d: '#8a5a2e', k: '#4a3322', w: '#e6d2b0', n: '#1d1512' };
// หมาไทยหลังอาน มองจากข้างบน หัวชี้ไปทางขวา · go กำลังวิ่ง · lie นอนเฝ้า · wag กระดิกหาง · up หูตั้ง ขู่
function dog(c, now, { go, lie, wag, up }) {
  const O = (k, x, y, r, q = r, a = 0) => { c.fillStyle = k; c.beginPath(); c.ellipse(x, y, r, q, a, 0, TAU); c.fill(); }, L = (k, w, ...p) => { c.strokeStyle = k; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.stroke(); c.lineCap = 'butt'; };
  const s = go ? Math.sin(now * 17) * .1 : 0, t = Math.sin(now * (wag ? 15 : 2)) * (wag ? .16 : .04), hd = lie ? .02 : Math.sin(now * 1.3) * .03; c.save();
  O('rgba(0,0,0,.34)', .03, .08, .5, .22);
  // ขา
  if (lie) for (const q of [-1, 1]) { L(C.d, .1, .2, q * .13, .44, q * .14); L(C.d, .11, -.24, q * .16, -.06, q * .24); } else for (const q of [-1, 1]) { L(C.d, .085, .2, q * .12, .27 + s * q, q * .17); L(C.w, .075, .27 + s * q, q * .17, .31 + s * q, q * .17); L(C.d, .095, -.24, q * .13, -.24 - s * q, q * .18); L(C.w, .075, -.22 - s * q, q * .18, -.18 - s * q, q * .18); }
  // หางม้วนขึ้น
  c.strokeStyle = C.d; c.lineWidth = .085; c.lineCap = 'round'; c.beginPath(); c.moveTo(-.38, 0); c.quadraticCurveTo(-.58, t * .4, -.54, t + .1); c.quadraticCurveTo(-.48, t + .18, -.42, t + .1); c.stroke(); c.strokeStyle = C.w; c.lineWidth = .04; c.beginPath(); c.moveTo(-.47, t + .15); c.lineTo(-.42, t + .1); c.stroke(); c.lineCap = 'butt';
  // ลำตัว อกกว้าง เอวคอด แนวอานบนหลัง
  c.fillStyle = C.d; c.beginPath(); c.moveTo(-.4, -.1); c.quadraticCurveTo(-.28, -.2, -.1, -.13); c.quadraticCurveTo(.1, -.22, .27, -.15); c.quadraticCurveTo(.34, 0, .27, .15); c.quadraticCurveTo(.1, .22, -.1, .13); c.quadraticCurveTo(-.28, .2, -.4, .1); c.closePath(); c.fill();
  c.fillStyle = C.b; c.beginPath(); c.moveTo(-.37, -.08); c.quadraticCurveTo(-.27, -.16, -.1, -.1); c.quadraticCurveTo(.1, -.18, .25, -.12); c.quadraticCurveTo(.31, 0, .25, .12); c.quadraticCurveTo(.1, .18, -.1, .1); c.quadraticCurveTo(-.27, .16, -.37, .08); c.closePath(); c.fill(); L(C.k, .055, -.3, 0, .2, 0); O('rgba(255,236,196,.2)', .1, -.07, .13, .05);
  // หัว
  c.translate(.34, 0); c.rotate(hd); O(C.d, .06, 0, .155, .14); O(C.b, .07, 0, .135, .12); O(C.w, .2, 0, .09, .066); O(C.n, .275, 0, .032, .036); for (const q of [-1, 1]) { O(C.k, up ? .02 : -.02, q * .12, .075, .045, q * (up ? -.9 : .5)); O(C.n, .13, q * .062, .018); } if (up) { c.strokeStyle = 'rgba(240,168,74,.75)'; c.lineWidth = .03; for (let i = 0; i < 2; i++) { const f = (now * 1.8 + i / 2) % 1; c.globalAlpha = 1 - f; c.beginPath(); c.arc(.24, 0, .16 + f * .3, -.7, .7); c.stroke(); } c.globalAlpha = 1; }
  c.restore();
}
// แผงโซลาร์บนขาเหล็ก เอียงรับแดด สายลากเข้าอาคาร · ไฟดวงเล็ก: เขียว = จ่ายอยู่ เหลือง = กำลังชาร์จ เทา = ปิด
function sun(R, O, c, t, x, y, now, g) {
  const b = g.m.builds[t.b]; if (b) { const X = Math.max(b.x, Math.min(b.x + b.w, x)), Y = Math.max(b.y, Math.min(b.y + b.h, y)); if (X !== x || Y !== y) { c.strokeStyle = '#14181a'; c.lineWidth = .05; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo((x + X) / 2 + .3, (y + Y) / 2 + .4, X, Y); c.stroke(); } }
  R('rgba(0,0,0,.36)', x - .6, y - .3, 1.3, .84); R('#59605a', x - .5, y + .3, .07, .2); R('#59605a', x + .43, y + .3, .07, .2); R('#aab3ae', x - .66, y - .44, 1.32, .82); R('#1b3350', x - .61, y - .39, 1.22, .72); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) R((i + j) % 2 ? '#254a72' : '#2c5684', x - .59 + i * .305, y - .37 + j * .235, .275, .205); c.fillStyle = `rgba(214,232,244,${.1 + .22 * g.lit * (g.rain > .5 ? .2 : 1)})`; c.beginPath(); c.moveTo(x - .3, y - .39); c.lineTo(x - .02, y - .39); c.lineTo(x - .36, y + .33); c.lineTo(x - .61, y + .33); c.lineTo(x - .61, y + .26); c.closePath(); c.fill();
  R('#26302e', x + .2, y + .36, .42, .2); if (t.cl) { R('#33403c', x + .23, y + .39, .22, .14); R('#c0394a', x + .25, y + .37, .05, .04); R('#a9b3b0', x + .38, y + .37, .05, .04); } O(!t.cl || t.b < 0 || !t.on ? '#59605a' : t.dn ? '#e0b04e' : '#7fd08a', x + .54, y + .46, .045);
}
// น้ำที่มีไฟรั่ว: ประกายวิ่งบนผิวน้ำ เห็นได้จากหน้าประตู
function sparks(g, c, x0, y0, w, h, now) {
  if (!(g.m.lv > 0)) return; const T = Math.floor(now * 9); for (const b of g.m.builds) { if (b.x > x0 + w || b.x + b.w < x0 || b.y > y0 + h || b.y + b.h < y0 || !SWIM.leak(g, b.x + b.w / 2, b.y + b.h / 2)) continue;
    for (let i = 0; i < 9; i++) { const a = ART.hash(T + i * 7, b.id, 91), X = b.x + 1 + ART.hash(T, i, b.id + 3) * (b.w - 2), Y = b.y + 1 + ART.hash(i, T, b.id + 9) * (b.h - 2); if (a > .45 || g.m.solid[Math.floor(Y) * g.m.W + Math.floor(X)]) continue; c.globalAlpha = .55 + a; c.strokeStyle = i % 3 ? '#bfe6ff' : '#fff6cf'; c.lineWidth = .04; c.beginPath(); c.moveTo(X, Y); for (let k = 1; k < 4; k++) c.lineTo(X + k * .16, Y + (ART.hash(T + k, i, b.id) - .5) * .34); c.stroke(); c.globalAlpha = .16; c.fillStyle = '#bfe6ff'; c.beginPath(); c.arc(X + .2, Y, .34, 0, TAU); c.fill(); } } c.globalAlpha = 1;
}
// คนว่ายน้ำ: เห็นแค่หัวกับไหล่ แขนวาดน้ำ
function swim(c, p, now) {
  c.save(); c.translate(p.x, p.y); c.rotate(p.a); const go = p.mv !== 'still', s = Math.sin(now * (go ? 5 : 2)); c.fillStyle = 'rgba(38,78,78,.86)'; c.beginPath(); c.ellipse(-.16, 0, .5, .42, 0, 0, TAU); c.arc(.03, 0, .21, 0, TAU); c.fill('evenodd'); c.strokeStyle = '#cfe0d3'; c.lineWidth = .045; for (const q of [-1, 1]) { c.globalAlpha = .55; c.beginPath(); c.moveTo(-.1, q * .3); c.quadraticCurveTo(-.5, q * (.4 + .1 * s), -.95, q * .62); c.stroke(); c.globalAlpha = go && s * q > .3 ? .8 : .25; c.beginPath(); c.arc(.32, q * .34, .13, 0, TAU); c.stroke(); } c.restore(); c.globalAlpha = 1;
}
window.PETS = { dog, sun, sparks, swim };
})();
