// วาดย่านแรก: พื้นอบเป็นแผ่น 16 x 16 ช่อง หลังคา แสงตามเวลา ของที่วาง · ต่อจาก ../view.js
(() => {
const N = 16, TAU = Math.PI * 2, mix = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k)), css = (a, o = 1) => `rgba(${a[0]},${a[1]},${a[2]},${o})`;
const KEYS = [[0, [27, 37, 54], [48, 63, 83], [70, 87, 99]], [.5, [70, 66, 72], [120, 104, 98], [80, 66, 52]], [1, [120, 128, 122], [196, 196, 182], [59, 59, 60]]]; // [แสง, มองไม่เห็น, เห็น, กรวยสายตา]
// คราบเลือดกับตัวเปียกติดอยู่บนตัวคนจนกว่าจะล้างหรือแห้ง
// เครื่องปั่นไฟ: สั่นและมีควันเมื่อเดิน สายลากไปขอบอาคารที่ต่อไว้
const gen = (R, O, c, t, x, y, now, g) => {
  const b = g.m.builds[t.b]; if (b) { const X = Math.max(b.x, Math.min(b.x + b.w, x)), Y = Math.max(b.y, Math.min(b.y + b.h, y)); if (X !== x || Y !== y) { c.strokeStyle = '#14181a'; c.lineWidth = .06; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo((x + X) / 2 + .4, (y + Y) / 2 + .5, X, Y); c.stroke(); } }
  if (t.on) { x += Math.sin(now * 70) * .012; y += Math.cos(now * 61) * .01; for (let i = 0; i < 3; i++) { const f = (now * .7 + i / 3) % 1; O(`rgba(150,156,150,${.3 * (1 - f)})`, x + .5 + f * .5, y - .2 - f * .5, .07 + f * .16); } }
  R('rgba(0,0,0,.35)', x - .42, y - .26, .94, .66); R('#26302e', x - .46, y - .32, .92, .64); R('#b8502e', x - .4, y - .27, .46, .32); R('#8a3a22', x - .4, y - .27, .46, .06); O('#26302e', x - .17, y - .11, .07); R('#59605a', x + .1, y - .27, .3, .54); for (let i = 0; i < 4; i++) R('#33403c', x + .13, y - .22 + i * .12, .24, .05); R('#c9c1a4', x - .4, y + .1, .46, .17); O(t.fl ? '#8a2c22' : t.on ? '#7fd08a' : '#59605a', x - .32, y + .18, .045); O('#26302e', x - .15, y + .18, .05); O('#26302e', x - .02, y + .18, .05);
  if (t.fl) { c.strokeStyle = '#d9b23f'; c.lineWidth = .04; c.beginPath(); c.moveTo(x + .3, y + .2); c.lineTo(x + .42, y + .34); c.lineTo(x + .5, y + .24); c.stroke(); }
};
// แปลงผัก: ดินเข้ม = ชื้น ต้นโตตามจริง จุดดำขยับ = แมลง
const plot = (R, O, c, t, x, y, now) => {
  R('rgba(0,0,0,.3)', x - .46, y - .38, 1, .94); R('#5d4026', x - .5, y - .46, 1, .94); R('#8a6440', x - .5, y - .46, 1, .1); R(t.wt >= 50 ? '#33241a' : t.wt > 0 ? '#5a4129' : '#8a6d4a', x - .4, y - .36, .8, .74); if (!t.cr) { for (let i = 0; i < 3; i++) R('rgba(0,0,0,.18)', x - .36, y - .22 + i * .22, .72, .05); return; }
  if (t.fz) for (let i = 0; i < 5; i++) O('#a58a5a', x - .3 + i * .15, y - .28 + (i % 2) * .56, .03); const s = .05 + t.g * .11, [a, b] = { veg: ['#4f7f35', '#7fb04e'], basil: ['#3d6b34', '#5f9447'], herb: ['#3f6f4a', '#7da86a'], yam: ['#4a6a38', '#8a9a4a'] }[t.cr], sw = Math.sin(now * 1.6 + x) * .012;
  for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) { const X = x - .26 + i * .26 + sw * (j + 1), Y = y - .22 + j * .23; O('rgba(0,0,0,.28)', X + .02, Y + .04, s); O(a, X, Y, s); O(b, X - s * .25, Y - s * .3, s * .6); if (t.g >= 1) { if (t.cr === 'yam') O('#a8506a', X + .05, Y + .09, .05, .035); else if (t.cr === 'herb') O('#efe9f4', X, Y - s * .3, .035); else if (t.cr === 'basil') O('#b48ac0', X, Y - s * .3, .035); else O('#c4e08a', X - s * .3, Y - s * .4, s * .35); } }
  if (t.bug) for (let i = 0; i < 5; i++) O('#1a1410', x + Math.sin(now * 1.3 + i * 2.1) * .3, y + Math.cos(now * 1.1 + i * 1.7) * .26, .035); if (t.g >= 1) { c.strokeStyle = 'rgba(255,216,138,.8)'; c.lineWidth = .04; c.strokeRect(x - .5, y - .46, 1, .94); }
};
// ไก่: มองจากข้างบน หัวชี้ไปทางขวา · go = กำลังวิ่ง · จิกพื้นเป็นพักๆ
const fowl = (c, k, now, go, s = 1) => { const O = (k, x, y, r, q = r) => { c.fillStyle = k; c.beginPath(); c.ellipse(x, y, r, q, 0, 0, TAU); c.fill(); }, m = k === 'cock', B = m ? '#a5482a' : '#c9995c', D = m ? '#5f2a1c' : '#8f6636', w = go ? Math.sin(now * 26) * .05 : 0, p = go ? 0 : Math.max(0, Math.sin(now * 1.9)) ** 6 * .09; c.save(); c.scale(s, s); O('rgba(0,0,0,.35)', .03, .06, .26, .17);
  c.strokeStyle = '#d9a03a'; c.lineWidth = .035; for (const q of [-1, 1]) { c.beginPath(); c.moveTo(0, q * .07); c.lineTo(.1 + w * q * 2, q * .11); c.stroke(); } if (m) for (let i = -2; i <= 2; i++) { c.strokeStyle = i % 2 ? '#2f4a44' : '#1c2a30'; c.lineWidth = .06; c.lineCap = 'round'; c.beginPath(); c.moveTo(-.16, i * .03); c.quadraticCurveTo(-.32, i * .06, -.42, i * .1); c.stroke(); c.lineCap = 'butt'; } else { c.fillStyle = D; c.beginPath(); c.moveTo(-.12, -.09); c.lineTo(-.33, -.07); c.lineTo(-.33, .07); c.lineTo(-.12, .09); c.fill(); }
  O(D, -.01, 0, .21, .145); O(B, .01, 0, .19, .12); O(D, -.04, -.075 - Math.abs(w), .13, .05); O(D, -.04, .075 + Math.abs(w), .13, .05); O(m ? '#d9862f' : B, .15 + p * .5, 0, .09, .08); O(m ? '#d9862f' : '#d9ad72', .22 + p, 0, .065, .058); c.fillStyle = '#e0a83a'; c.beginPath(); c.moveTo(.27 + p, -.028); c.lineTo(.35 + p, 0); c.lineTo(.27 + p, .028); c.fill(); c.fillStyle = '#c0392b'; c.fillRect(.15 + p, m ? -.024 : -.014, m ? .13 : .08, m ? .048 : .028); c.restore(); };
// เล้า: พื้นฟาง ตาข่าย หลังคาครึ่งหลัง เห็นไก่ รางอาหาร ขันน้ำ และไข่
const coop = (R, O, c, t, x, y, now) => {
  const X = x - .74, Y = y - .62; R('rgba(0,0,0,.35)', X + .06, Y + .1, 1.48, 1.22); R('#6b4a2e', X, Y, 1.48, 1.24); R('#b9a068', X + .06, Y + .06, 1.36, 1.12); for (let i = 0; i < 9; i++) R(i % 2 ? '#a08a54' : '#d0b87c', X + .1 + (i * 37 % 120) / 100, Y + .62 + (i * 23 % 48) / 100, .13, .025);
  R('#4a3220', X + .1, Y + 1.03, .5, .12); if (t.fd > 0) R('#e0c777', X + .12, Y + 1.05, .46 * Math.min(1, t.fd / 100), .08); O('#59605a', X + 1.26, Y + 1.03, .11, .09); O(t.wa > 0 ? '#7fb0b8' : '#2b3233', X + 1.26, Y + 1.03, .08, .06);
  for (let i = 0; i < Math.min(6, t.eg); i++) { O('#8f7a48', X + .76 + (i % 3) * .11, Y + .95 + (i > 2 ? .1 : 0), .058, .068); O('#f0dcc0', X + .76 + (i % 3) * .11, Y + .94 + (i > 2 ? .1 : 0), .046, .056); }
  const n = Math.min(4, t.h + t.c); for (let i = 0; i < n; i++) { const q = now * .11 + i * 1.7, s = Math.floor(q), f = Math.min(1, (q - s) * 5), P = j => [X + .24 + (Math.imul(j * 7 + i * 13, 31) >>> 0) % 100 / 100, Y + .62 + ((Math.imul(j * 5 + i * 11, 17) >>> 0) % 30) / 100], a = P(s), b = P(s + 1), u = a[0] + (b[0] - a[0]) * f, v = a[1] + (b[1] - a[1]) * f; c.save(); c.translate(u, v); c.rotate(Math.atan2(b[1] - a[1], b[0] - a[0])); fowl(c, i < t.c ? 'cock' : 'hen', now + i * 2, f < 1, .82); c.restore(); }
  for (let i = 0; i < t.ck; i++) { const u = X + .5 + i * .26 + Math.sin(now * .9 + i * 2) * .1, v = Y + .84 + Math.cos(now * 1.1 + i) * .07; O('#e8c84a', u, v, .055, .045); O('#e8c84a', u + .05, v, .032); O('#d98a2f', u + .085, v, .014); }
  c.strokeStyle = 'rgba(214,222,214,.34)'; c.lineWidth = .014; c.beginPath(); for (let i = 1; i < 13; i++) { c.moveTo(X + i * .114, Y + .54); c.lineTo(X + i * .114, Y + 1.2); } for (let i = 0; i < 6; i++) { c.moveTo(X + .04, Y + .6 + i * .114); c.lineTo(X + 1.44, Y + .6 + i * .114); } c.stroke();
  R('#8a5a3a', X - .06, Y - .1, 1.6, .64); for (let i = 0; i < 8; i++) { R(i % 2 ? '#a06a44' : '#94603c', X - .04 + i * .196, Y - .08, .18, .6); } R('rgba(255,255,255,.12)', X - .06, Y - .1, 1.6, .05); R('rgba(0,0,0,.28)', X - .06, Y + .48, 1.6, .07); R('#6b4a2e', X, Y + 1.18, 1.48, .06); R('#6b4a2e', X, Y + .54, .05, .68); R('#6b4a2e', X + 1.43, Y + .54, .05, .68);
  if (t.h + t.c && (t.fd <= 0 || t.wa <= 0)) { O('#1b2222', X + 1.3, Y - .16, .17); c.fillStyle = '#f0a84a'; c.font = '700 .24px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('!', X + 1.3, Y - .15); }
};
// รถเข็นสองล้อ: คนเข็นอยู่ทางซ้าย หัวรถทางขวา
const wagon = (c, q, now, go) => {
  const R = (k, x, y, w, h) => { c.fillStyle = k; c.fillRect(x, y, w, h); }, L = (k, w, a, b, d, e) => { c.strokeStyle = k; c.lineWidth = w; c.beginPath(); c.moveTo(a, b); c.lineTo(d, e); c.stroke(); }; R('rgba(0,0,0,.35)', -.4, -.3, 1.02, .76); for (const s of [-1, 1]) { L('#59605a', .06, -.38, s * .2, -.78, s * .17); R('#26282a', -.82, s * .17 - .05, .14, .1); R('#15181a', -.08, s * .41 - .06, .4, .12); const w = go ? now * 7 % .13 : 0; for (let i = 0; i < 3; i++) R('#59605a', -.06 + i * .13 + w * .9, s * .41 - .05, .025, .1); } if (q.fl & 1) R('#0d1012', -.16, .33, .56, .19);
  R('#4d6d5a', -.42, -.33, 1, .66); R('#2f4438', -.37, -.28, .9, .56); for (let i = 0; i < 4; i++) R('#3a5446', -.35 + i * .225, -.27, .18, .54); const n = Math.min(6, q.items.length); for (let i = 0; i < n; i++) { const x = -.34 + (i >> 1) * .29, y = i % 2 ? .02 : -.26; R('#4a3220', x, y, .27, .25); R(['#a57e50', '#7f9a86', '#b9a06a'][i % 3], x + .02, y + .02, .23, .21); L('rgba(0,0,0,.3)', .025, x + .03, y + .125, x + .24, y + .125); } for (const e of q.items) if (HEN.live(e.k)) { c.save(); c.translate(.32, 0); fowl(c, e.k, now, 0, .85); c.restore(); break; }
};
ART.fowl = fowl; ART.coop = coop; ART.wagon = wagon;
const riders = new WeakMap();
const oarStroke = (time,moving) => moving ? Math.sin(time*5)*.45 : 0;
const cycle = (c, fl, t = 0, load = 0) => {
  const L = (k, w, ...q) => { c.strokeStyle = k; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(q[0], q[1]); for (let i = 2; i < q.length; i += 2) c.lineTo(q[i], q[i + 1]); c.stroke(); c.lineCap = 'butt'; };
  L('rgba(0,0,0,.35)', .16, -.75, .1, .8, .1); L('#15181a', .13, -.92, 0, -.4, 0); L('#15181a', .13, .42, 0, .94, 0); L('#8d9490', .03, -.86, 0, -.46, 0); L('#8d9490', .03, .48, 0, .88, 0); L('#a8402e', .09, -.6, 0, .5, 0); const s = Math.sin(t) * .12; L('#8d9490', .06, s, -.17, -s, .17); L('#26231f', .17, -.34, 0, -.2, 0); L('#b9c2be', .06, .42, -.32, .52, -.1, .52, .1, .42, .32);
  c.fillStyle = '#6b4a2e'; c.fillRect(.56, -.2, .34, .4); c.fillStyle = load ? '#b9a06a' : '#2b2018'; c.fillRect(.6, -.16, .26, .32); if (fl & 2) L('#c9a83f', .04, -.5, .12, -.3, .24, -.1, .14); if (fl & 1) { c.fillStyle = '#15181a'; c.beginPath(); c.ellipse(-.66, .03, .26, .12, 0, 0, TAU); c.fill(); }
}; ART.cycle = cycle;
// มอเตอร์ไซค์กับกระบะ หันหน้าไปทางขวา · q = แถวใน g.piles
const PAINT = { 2: ['#a8402e', '#2f5f8a'], 3: ['#3f6f63', '#c4b48c'], 4: ['#7f5c3a', '#5d6f58'], 5: ['#8a5a32', '#3f6f74'] };
// เรือ หัวเรือชี้ไปทางขวา · go = กำลังไป
const hull = (c, k, a, z, w, bow) => { c.fillStyle = k; c.beginPath(); c.moveTo(a, -w * .72); c.quadraticCurveTo(a + (z - a) * .35, -w * 1.15, z - bow, -w * .72); c.quadraticCurveTo(z - bow * .3, -w * .3, z, 0); c.quadraticCurveTo(z - bow * .3, w * .3, z - bow, w * .72); c.quadraticCurveTo(a + (z - a) * .35, w * 1.15, a, w * .72); c.quadraticCurveTo(a - .12, 0, a, -w * .72); c.fill(); };
const vessel = (c, q, now, go) => {
  const R = (k, x, y, w, h, r = .04) => { c.fillStyle = k; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); }, L = (k, w, ...a) => { c.strokeStyle = k; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(a[0], a[1]); for (let i = 2; i < a.length; i += 2) c.lineTo(a[i], a[i + 1]); c.stroke(); c.lineCap = 'butt'; }, O = (k, x, y, r, s = r) => { c.fillStyle = k; c.beginPath(); c.ellipse(x, y, r, s, 0, 0, TAU); c.fill(); };
  const K = PAINT[q.bike][q.c] || '#7f5c3a', long = q.bike === 5, G = c.globalAlpha, a = long ? -1.5 : -1.35, z = long ? 3.15 : 1.5, w = long ? .46 : .54; c.translate(0, Math.sin(now * 1.7 + q.x) * .02);
  if (go) for (let i = 0; i < 5; i++) { const f = (now * (long ? 2 : 1) + i / 5) % 1, d = a - .2 - f * (long ? 3.4 : 1.4), s = .18 + f * (long ? 1.1 : .5); c.globalAlpha = .4 * (1 - f) * G; L('#dbe8e2', .07, d, -s, d + .35, -s * .7); L('#dbe8e2', .07, d, s, d + .35, s * .7); } c.globalAlpha = G;
  if (long) { const s = go ? Math.sin(now * 3) * .08 : 0; L('#8d9490', .06, a + .1, 0, a - 1.35, s); O('#59605a', a - 1.38, s, .1, .14); }
  hull(c, 'rgba(0,0,0,.32)', a + .06, z + .06, w + .1, long ? 1.5 : .9);
  if (ART.boats) {
    c.drawImage(ART.boats, q.c ? 320 : 0, long ? 80 : 0, 320, 80, a, -w, z - a, 2 * w);
  } else {
    hull(c, '#2f2016', a - .05, z + .04, w + .06, long ? 1.5 : .9); hull(c, K, a, z - .04, w, long ? 1.45 : .86); hull(c, q.fl & 8 ? '#2f4c50' : '#4a3524', a + .12, z - (long ? .75 : .3), w * .76, long ? 1 : .7);
    for (const x of long ? [-.35, .5, 1.05, 1.6, 2.1] : [-.72, .05, .78]) { R('rgba(0,0,0,.3)', x - .08, -w * .74, .24, w * 1.48); R('#a57e50', x - .11, -w * .74, .22, w * 1.48); }
  }
  const n = Math.min(5, q.items.length); for (let i = 0; i < n; i++) { const x = (long ? .12 : -.42) + (i >> 1) * (long ? .58 : .42), y = i % 2 ? .02 : -.28; R('#4a3220', x, y, .26, .26); R(i % 3 ? '#b9a06a' : '#7f9a86', x + .02, y + .02, .22, .22); }
  if (long && q.by>=0) {
    L('#191e20',.08,-1.17,0,-.68,.28,.30,.28);
    L('#9ea8a1',.035,-1.17,0,-.68,.28,.30,.28);
    L('#452e1b',.09,.16,.28,.37,.28);
  }
  if (long) { R('#26302e', a + .02, -.2, .5, .4, .06); R(q.fl & 4 ? '#6b4a3a' : '#7d8781', a + .1, -.14, .34, .28, .04); if (q.fl & 20) L('#d9b23f', .04, a + .2, .14, a + .32, .3, a + .46, .2); ['#c0394a', '#e9dfc6', '#d9b23f'].forEach((k, i) => L(k, .07, z - .62 + i * .09, -.13 + i * .02, z - .62 + i * .09, .13 - i * .02)); }
  else if (!(q.fl & 16)) { const b = q.by < 0 && !go, s = oarStroke(now,go); for (const v of [-1, 1]) { const x1 = .1 + s, y1 = v * (b ? .3 : 1.15); L('#6b4a2e', .055, b ? -.9 : .31-s*.42, v * (b ? .18 : .28), x1, y1); O('#8a6440', x1 + (b ? .12 : s * .1), y1 + (b ? 0 : v * .12), b ? .2 : .1, b ? .07 : .2); } }
  if (q.fl & 8) { O('rgba(120,170,170,.55)', .1, .05, .5, .18); L('#1b1410', .05, -.3, -.1, -.05, .06, .15, -.02); } else if (q.hp < 40) { O('rgba(120,170,170,.4)', -.1, 0, .35, .13); }
};
const rig = (c, q, now) => {
  const R = (k, x, y, w, h, r = .08) => { c.fillStyle = k; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); }, O = (k, x, y, r, s = r) => { c.fillStyle = k; c.beginPath(); c.ellipse(x, y, r, s, 0, 0, TAU); c.fill(); }, L = (k, w, ...a) => { c.strokeStyle = k; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(a[0], a[1]); for (let i = 2; i < a.length; i += 2) c.lineTo(a[i], a[i + 1]); c.stroke(); c.lineCap = 'butt'; };
  const K = (PAINT[q.bike] || PAINT[3])[q.c] || '#8a8f86', j = q.on ? Math.sin(now * 90) * .008 : 0; c.translate(0, j);
  if (q.bike === 2) {
    if (ART.fleet) ART.fleet(c, q.c ? 5 : 4, -.94, -.44, 1.88, .88);
    else {
      L('rgba(0,0,0,.35)', .3, -.62, .1, .66, .1); L('#15181a', .17, -.82, 0, -.46, 0); L('#15181a', .17, .5, 0, .86, 0); O('#59605a', -.2, .13, .16, .1); L('#a9b3b0', .06, -.1, .17, -.72, .17); L(K, .24, -.62, 0, -.3, 0); O(K, .2, 0, .26, .16); O('rgba(255,255,255,.25)', .24, -.05, .14, .04); L('#1d2224', .24, -.5, 0, -.08, 0); L('#c9d2ce', .055, .36, -.34, .46, -.1, .46, .1, .36, .34);
    }
    O(q.on ? '#fff0c0' : '#b9b6a6', .62, 0, .1, .12);
    R('#26302e', -.98, -.19, .34, .38, .05); R(q.items.length ? '#b9a06a' : '#3a4644', -.94, -.15, .26, .3, .04); O(q.on ? '#ff6a4a' : '#8a2c22', -1, 0, .03, .1); if (q.fl & 1) O('#0d1012', .68, .04, .26, .13); if (q.fl & 4) L('#d9b23f', .04, -.3, .2, -.18, .3, -.06, .2); return;
  }
  R('rgba(0,0,0,.4)', -1.7, -.72, 3.52, 1.66, .25); for (const [x, y] of [[-1.15, -.9], [-1.15, .68], [.85, -.9], [.85, .68]]) R('#15181a', x, y, .5, .22, .06); if (q.fl & 1) R('#0d1012', .72, .7, .78, .32, .14);
  if (ART.fleet) ART.fleet(c, q.c ? 3 : 2, -1.75, -.88, 3.5, 1.76);
  else {
    R(K, -1.75, -.82, 3.5, 1.64, .2); R('rgba(0,0,0,.16)', .82, -.74, .86, 1.48, .16); R(K, .86, -.7, .8, 1.4, .14); L('rgba(0,0,0,.25)', .03, .95, -.42, 1.55, -.36); L('rgba(0,0,0,.25)', .03, .95, .42, 1.55, .36);
    R('#1d282d', .42, -.66, .42, 1.32, .1); R('rgba(190,215,220,.22)', .5, -.6, .1, 1.2, .05); R(K, -.16, -.7, .64, 1.4, .1); R('rgba(255,255,255,.12)', -.1, -.62, .5, .3, .08); R('#1d282d', -.24, -.6, .12, 1.2, .05); R('#1d282d', .0, -.76, .4, .07, .02); R('#1d282d', .0, .69, .4, .07, .02);
    R('#2a2520', -1.64, -.7, 1.36, 1.4, .05); for (let i = 0; i < 6; i++) R('#3f372e', -1.62, -.65 + i * .225, 1.32, .17, .02);
  }
  const n = Math.min(6, q.items.length); for (let i = 0; i < n; i++) { const x = -1.56 + (i >> 1) * .42, y = i % 2 ? .06 : -.6; R('#4a3220', x, y, .38, .5, .03); R(i % 3 ? '#a57e50' : '#7f9a86', x + .03, y + .03, .32, .44, .03); L('rgba(0,0,0,.3)', .03, x + .05, y + .25, x + .33, y + .25); }
  for (const s of [-1, 1]) { O(q.on ? '#fff0c0' : '#d8d2bd', 1.68, s * .56, .07, .15); R(q.on ? '#ff6a4a' : '#8a2c22', -1.78, s * .6 - .1, .08, .2, .02); O(K, .62, s * .88, .1, .07); } if (q.fl & 4) { R('#26302e', .95, -.55, .6, 1.1, .05); R('#59605a', 1.05, -.35, .36, .4, .04); L('#d9b23f', .04, 1.1, .2, 1.25, .34, 1.4, .2); }
  if (q.hp < 60) { L('rgba(30,24,20,.6)', .035, 1.2, -.72, 1.5, -.5, 1.62, -.62); L('rgba(190,180,165,.55)', .03, -.9, .79, -.2, .78); } if (q.hp < 30) { L('rgba(30,24,20,.7)', .05, 1.66, .1, 1.4, .3, 1.55, .5); O('rgba(70,40,26,.6)', .1, .3, .22, .12); }
}; ART.rig = rig;
// ตัวที่แช่น้ำอยู่: เห็นแค่ฟองผุดเป็นพักๆ
const walker = ART.zombie; ART.zombie = (c, z, blood) => { if (!z.sub || z.st === 'dead' || z.down > 0) return walker(c, z, blood); const now = performance.now() / 1000; c.lineWidth = .03; for (let i = 0; i < 5; i++) { const f = (now * .55 + i / 5 + z.id * .37) % 1, a = z.id * 1.7 + i * 2.4, r = .06 + .22 * ART.hash(z.id, i, 81); c.strokeStyle = `rgba(228,240,234,${.95 * (1 - f)})`; c.fillStyle = `rgba(190,214,205,${.45 * (1 - f)})`; c.beginPath(); c.arc(Math.cos(a) * r, Math.sin(a) * r, .035 + f * .075, 0, TAU); c.fill(); c.stroke(); } };
// Keep the rendered escape facing the captor even after push() clears grabs.
// Visual state only. Health, revival and invulnerability remain simulation-owned.
// Only the rendered pose moves onto furniture. Collision stays at the interaction point.
const resting = new WeakMap(), hauling = new WeakMap();
function restFrame(p,g,dt) {
  const sleep = !!p.slp;
  const sit = p.sat || p.act?.k === 'sit';
  if ((!sleep && !sit) || p.st || p.grabs?.length || p.drag) {
    resting.delete(p);
    return;
  }
  let r = resting.get(p);
  if (!r || r.sleep !== sleep) {
    let o = !sleep && p.act?.o;
    let best = sleep ? 2 : 2.5;
    if (!o) {
      for (const b of sleep ? [...g.m.beds,...g.things.filter(t=>t.k==='bedroll')] : g.m.props) {
        if (!sleep && (b.gone || !['chair','sofa','pew','bed'].includes(b.k))) continue;
        const d = Math.hypot(b.x+(b.w||0)/2-p.x,b.y+(b.h||0)/2-p.y);
        if (d < best) { o=b; best=d; }
      }
    }
    const x = o ? o.x+(o.w||0)/2 : p.x, y = o ? o.y+(o.h||0)/2 : p.y;
    const bed = sleep && g.m.props.find(b=>b.k==='bed' && !b.gone &&
      Math.abs(b.x+b.w/2-x)<.1 && Math.abs(b.y+b.h/2-y)<.1);
    const angle = sleep ? (bed && ART.facing ? ART.furnitureAngle(bed,g.m)-Math.PI : -Math.PI/2) :
      o?.w && ART.facing && o.k!=='pew' ? ART.furnitureAngle(o,g.m) :
      (o ? Math.atan2(p.y-y,p.x-x) : p.a);
    r = {sleep,angle,x,y,time:0};
    resting.set(p,r);
  }
  r.time += dt;
  const u = Math.min(1,r.time/.42);
  r.ease = u*u*(3-2*u);
  r.dx = (r.x-p.x)*r.ease;
  r.dy = (r.y-p.y)*r.ease;
}
function dragFrame(g) {
  for (const p of g.ps) hauling.delete(p);
  for (const p of g.ps) {
    if (!p.drag || p.st || p.grabs?.length) continue;
    const q = g.ps.find(q=>q.id===p.drag && q.st==='down' && !q.away);
    if (!q) continue;
    const angle = Math.atan2(q.y-p.y,q.x-p.x);
    const distance = Math.hypot(q.x-p.x,q.y-p.y)/1.15;
    const sway = p.mv==='still' ? 0 : Math.sin(p.walk*3.4);
    const reach = Math.max(.28,Math.min(.64,distance*.55));
    hauling.set(p,{angle,reach,sway});
    hauling.set(q,{angle:angle+Math.PI,reach:Math.max(.21,Math.min(.65,distance-reach)),sway,passenger:true});
  }
}
const injuries = new WeakMap();
ART.fallPose = true;
function injuryFrame(p,dt) {
  const down = p.st === 'down' || p.st === 'dead';
  let state = injuries.get(p);
  if (!state && !down) return;
  if (!state) {
    state = {fall:0,hurt:0};
    injuries.set(p,state);
  }
  state.hurt = Math.max(0,state.hurt-dt);
  state.fall = down ? Math.min(1,state.fall+dt/.38) : Math.max(0,state.fall-dt/.48);
  if (!state.fall && !state.hurt && !down) injuries.delete(p);
}
const struggles = new WeakMap();
function strugglePose(p,g,dt) {
  const last = struggles.get(p);
  const count = p.grabs?.length || (p.held ? 1 : 0);
  if (p.st || p.rk || (!count && !(p.pushT > 0))) {
    struggles.delete(p);
    return;
  }
  if (count) {
    let z = p.grabs?.[0];
    // Network snapshots can carry only the grab timer.
    if (!Number.isFinite(z?.x)) {
      let near = 1.1;
      for (const q of g.z) if (q.st === 'grab') {
        const d = Math.hypot(q.x-p.x,q.y-p.y);
        if (d < near) { near = d; z = q; }
      }
    }
    const age = p.grabs?.[0]?.grab ?? ((last?.age || 0)+dt);
    const angle = Number.isFinite(z?.x) ? Math.atan2(z.y-p.y,z.x-p.x) : p.a;
    const gap = Number.isFinite(z?.x) ? Math.hypot(z.x-p.x,z.y-p.y)/1.15 : .7;
    const twist = Math.sin(age*(count>1 ? 26 : 18));
    struggles.set(p,{angle,age,twist,gap,held:true});
  } else {
    const t = Math.max(0,1-p.pushT/.4);
    const extend = t<.22 ? 1-(1-t/.22)**2 : Math.max(0,1-((t-.22)/.78)**2);
    struggles.set(p,{angle:last?.angle ?? p.a,extend,held:false});
  }
}
const windows = new WeakMap();
const pickups = new WeakMap(), searches = new WeakMap();
function faceObject(p,o) {
  return Math.atan2(o.y+(o.h||0)/2-p.y,o.x+(o.w||0)/2-p.x);
}
const person = ART.player;
ART.player = (c,p,k) => {
  const rest = resting.get(p), drag = hauling.get(p);
  if (drag || rest) {
    c.save();
    c.rotate(-p.a);
    if (rest) c.translate(rest.dx/1.15,rest.dy/1.15);
    c.rotate((drag || rest).angle);
    drawPerson(c,{...p,restPose:rest,dragPose:drag,mv:drag && !drag.passenger ? p.mv : 'still',
      collapse:drag?.passenger ? 1 : rest?.sleep ? rest.ease : undefined,pain:0},'fist');
    c.restore(); return;
  }
  const injury = injuries.get(p);
  const fall = injury?.fall || 0;
  const prone = p.st === 'down' || p.st === 'dead';
  const free = !p.act && !p.grabs?.length && !(p.pushT>0 || p.swing>0 || p.charge>=0 || p.rk || p.bike);
  if (prone || (free && injury)) {
    const collapse = fall*fall*(3-2*fall);
    const pain = Math.sin((injury?.hurt || 0)*Math.PI/.52)*(1-collapse);
    c.save();
    c.rotate(.78*collapse-.28*pain);
    c.translate(-.12*pain,0);
    drawPerson(c,{...p,collapse,pain,hurtArm:injury?.arm,act:null,mv:'still'},'fist');
    c.restore(); return;
  }
  if (p.act?.k === 'help' && p.act.o?.st === 'down') {
    c.save(); c.rotate(faceObject(p,p.act.o)-p.a);
    drawPerson(c,{...p,helping:p.act.t/p.act.d},'fist');
    c.restore(); return;
  }
  const fight = struggles.get(p);
  if (fight) {
    c.save();
    c.rotate(fight.angle-p.a+(fight.twist || 0)*.105);
    drawPerson(c,{...p,fight},'fist');
    c.restore(); return;
  }
  const move = windows.get(p);
  if (move && move.act === p.act && !p.st && !p.grabs?.length) {
    c.save(); c.rotate(move.angle-p.a);
    c.translate(move.advance,0);
    drawPerson(c,{...p,windowMove:move},k);
    c.restore(); return;
  }
  const work = !p.act && (pickups.get(p) || searches.get(p));
  const target = p.act?.k === 'pick' ? p.act.o : ART.buildTarget(p.act,p);
  if ((work || target) && !(p.swing>0 || p.charge>=0 || p.pushT>0 || p.st || p.grabs?.length)) {
    c.save();
    c.rotate((target ? faceObject(p,target) : work.angle) - p.a);
    const distance = target && Math.hypot(target.x-p.x,target.y-p.y);
    const workEdge = Math.max(.62,Math.min(.81,distance/1.15));
    drawPerson(c,{...p,handWork:work,workEdge},k);
    c.restore();
    return;
  }
  drawPerson(c,p,k);
};
function drawPerson(c,p,k) { if (SIM.WEAPON[k] && SIM.WEAPON[k].gun) p = { ...p, activeShot: ART.activeShot(p), charge: -1, swing: 0 }; const sit = p.act && p.act.k === 'sit' || p.sat; if (p.rk === .5) return person(c, { ...p, swing: 0, charge: -1, pushT: .4 }, 'fist');
  const riding = p.bike && !(p.pas > 1) && !p.st;
  if (riding) {
    const kind = p.rk || 1, moving = p.mv !== 'still';
    const frame = riders.get(p);
    const now = frame?.time ?? performance.now()/1000;
    const phase = moving ? now/.09 : 0;
    if (kind === 1) cycle(c,0,phase);
    const ride = {kind, pedal:Math.sin(phase), passenger:!!p.pas,
      stroke:oarStroke(now,moving),
      broken:!!(frame?.fl & 16)};
    person(c,{...p,ride,mv:'still',walk:0,swing:0},'fist');
  } else person(c,p,sit ? 'fist' : k);
  if (p.gore > 20 && ART.gore !== 0) { c.fillStyle = 'rgba(110,30,22,.85)'; for (let i = 0; i < Math.min(6, p.gore / 14); i++) { c.beginPath(); c.ellipse(.12 - (i % 3) * .1, -.24 + i * .1, .05 + (i % 2) * .02, .04, i, 0, TAU); c.fill(); } } if (p.wet > 10) {
    const wet = Math.min(1,(p.wet-10)/90);
    c.save(); c.globalAlpha *= wet;
    c.fillStyle = '#0d263c66'; c.beginPath(); c.ellipse(0,0,.20,.33,0,0,TAU); c.fill();
    for (let i=0;i<8;i++) {
      const x=.28*ART.hash(i,13)-.14, y=.53*ART.hash(i,21)-.265;
      ART.limb(c,'#b6e2ff99',.013,x,y,x+.018,y-.009);
    }
    c.restore();
  }
}
class TownView extends View {
  poseOffset(c,p) {
    const rest = resting.get(p);
    if (rest) c.translate(rest.dx,rest.dy);
    const move = windows.get(p);
    if (move && move.act === p.act && !p.st && !p.grabs?.length) {
      c.translate(1.15*move.advance*Math.cos(move.angle),1.15*move.advance*Math.sin(move.angle));
    }
  }
  event(e, g) {
    if (e.k === 'glass') {
      (this.shards ||= []).push({x:e.x,y:e.y,age:0});
      return;
    }
    super.event(e, g);
    if (e.k === 'bite' || e.k === 'scratch' || e.k === 'cutself') {
      const p = g.ps.find(q=>q.id===e.pid) || (!e.far && g.p);
      if (p && !p.st) injuries.set(p,{fall:0,hurt:.52,arm:e.where==='arm'});
    }
    if (e.k === 'get' && e.i) {
      const p = g.ps.find(q=>q.id===e.pid) || (!e.far && g.p);
      if (p) pickups.set(p,{key:e.i,t:0,angle:e.pickAngle ?? searches.get(p)?.angle ?? p.a});
    }
    if (e.k === 'hit' && e.melee) (this.impacts ||= []).push({ ...e, age: 0 });
    if (e.k === 'fire') { const W = SIM.WEAPON[e.w]; (this.shots = this.shots || []).push(ART.startShot(e, g.ps.find(p => p.id === e.pid) || (e.far ? {} : g.p))); if (!W.back) this.shake = Math.max(this.shake, (W.hits > 1 ? .3 : .16) * (e.far ? .3 : 1)); } if (e.k === 'far' && e.s === 'thunder') {
      this.flash = 1;
      this.stormAngle = Math.atan2(e.y-g.p.y,e.x-g.p.x);
    } if (e.k === 'flick') this.dim = performance.now() / 1000 + 2.6; }
  // ขับรถเร็ว: จอถอยออกและมองไปข้างหน้า
  resize() { super.resize(); this.Z0 = this.Z; }
  get lead() { return this.ahead || 0; } hides(q) { return q.rk === 3 && q.pas < 2 || q.rk > 3 && BOAT.deck(this.m, q.x, q.y); }
  draw(g, dt, ui = {}) {
    if (!ui.show && this.cam && Math.hypot(this.cam.x - g.p.x, this.cam.y - g.p.y) > 45) this.cam = null;   // ขึ้นลงบันได: กล้องไปถึงทันที
    this.rideTime = performance.now()/1000;
    dragFrame(g);
    for (const p of g.ps) {
      restFrame(p,g,dt);
      injuryFrame(p,dt);
      strugglePose(p,g,dt);
      const act = p.act;
      if (act?.o && (act.k === 'climb' || act.k === 'smash')) {
        const o = act.o, dx = o.x+.5-p.x, dy = o.y+.5-p.y;
        const t = Math.min(1,act.t/act.d);
        const distance = Math.hypot(dx,dy)/1.15;
        let angle = Math.atan2(dy,dx), advance = 0;
        if (act.k === 'climb') {
          const x = o.x+.5+(o.side ? Math.sign(dx)||1 : 0);
          const y = o.y+.5+(o.side ? 0 : Math.sign(dy)||1);
          const u = Math.max(0,(t-.15)/.85);
          if (g.free(x,y,.3)) {
            angle = Math.atan2(y-p.y,x-p.x);
            advance = Math.hypot(x-p.x,y-p.y)/1.15*u*u*(3-2*u);
          } else advance = .18*Math.sin(Math.PI*t);
        } else advance = Math.max(0,distance-.93)*t;
        windows.set(p,{act,t,angle,advance,edge:distance-advance});
      } else windows.delete(p);
      const pickup = pickups.get(p);
      if (pickup && (pickup.t += dt/.42) >= 1) pickups.delete(p);
      const box = p.open != null && g.bx(p.open);
      if (box?.items && box.n < box.items.length) {
        searches.set(p,{search:true,t:(p.srch||0)/TSIM.T.find,angle:faceObject(p,box)});
      } else searches.delete(p);
    }
    ART.gore = this.blood ? 1 : 0; this.g0 = g; let v = 0; for (const q of g.ps) { const m = g.motor(q); if (q.bike) riders.set(q,{time:this.rideTime,fl:m?.fl}); else riders.delete(q); q.rk = m ? m.bike : g.cart(q) ? .5 : 0; q.beam = m && !q.pas && m.on && g.lit < .6 ? 1 : 0; } { const m = !ui.show && g.motor(g.p); if (m && m.by >= 0) { const d = m.by === g.p.id ? g.p : g.ps.find(q => q.id === m.by), s = d === g.p ? d.vel || 0 : d && this.lx != null ? Math.min(12, Math.hypot(d.x - this.lx, d.y - this.ly) / Math.max(dt, .004)) : 0; v = this.sp = (this.sp || 0) + (s - (this.sp || 0)) * Math.min(1, dt * 4); if (d) { this.lx = d.x; this.ly = d.y; } } else { this.lx = null; this.sp = 0; } }
    const w = Math.min(1, v / 7); this.zk = (this.zk || 1) + (1 - .28 * w - (this.zk || 1)) * Math.min(1, dt * 2.2); this.Z = (this.Z0 || this.Z) * this.zk; this.ahead = (this.ahead || 0) + (w * 3.4 - (this.ahead || 0)) * Math.min(1, dt * 2.6); this.reducedMotion ??= matchMedia('(prefers-reduced-motion: reduce)');
    super.draw(g, dt, ui);
    if (this.flash>0) this.flash=Math.max(0,this.flash-dt*2.2);
  }
  flashlight(g,l,p,local) {
    const reach=14.5, width=p.beam ? .55 : .5;
    const dx=Math.cos(p.a), dy=Math.sin(p.a);
    // Keep the light on the near side when the hand is next to a wall.
    const side=p.beam || p.arm ? 0 : -.21;
    const offset=Math.min(.58,Math.max(0,g.ray(p.x,p.y,p.a,.7)-.12));
    let x=p.x+dx*offset-dy*side, y=p.y+dy*offset+dx*side;
    if (g.opaque(Math.floor(x),Math.floor(y))) { x=p.x; y=p.y; }
    const mask=this.poly(g,x,y,reach,p.a-width,p.a+width,local?110:54);
    l.save(); this.path(l,mask,[x,y]); l.clip();
    l.translate(x,y); l.rotate(p.a);
    const power=(local?1:.74)*(1-.14*g.rain);
    for (const [span,strength] of [[1,.22],[.86,.18],[.7,.22],[.51,.24],[.31,.19]]) {
      const r=reach-offset;
      const gr=l.createRadialGradient(0,0,0,0,0,r);
      gr.addColorStop(0,'#fff4dc'); gr.addColorStop(.4,'#ffe8b5');
      gr.addColorStop(.78,'#b79e74'); gr.addColorStop(1,'#876e4500');
      l.globalAlpha=power*strength;
      l.fillStyle=gr; l.beginPath(); l.moveTo(0,0);
      l.arc(0,0,r,-width*span,width*span); l.closePath(); l.fill();
    }
    l.restore();
  }
  weather(g,c,x0,y0,now,ui) {
    const rain = Math.min(1,g.rain);
    if (!(rain>.1 || this.flash>0)) return;
    const calm = ui.calm || this.reducedMotion?.matches;
    const w=this.w, h=this.h, Z=this.Z, m=g.m;
    const upper = LOFT.on(m,g.p);
    const outside = (x,y) => {
      if (upper && (x<upper.x || x>=upper.x+upper.w || y<upper.y || y>=upper.y+upper.h)) return false;
      if (x<0 || y<0 || x>=m.W || y>=m.H) return false;
      const i=Math.floor(y)*m.W+Math.floor(x);
      return m.solid[i]!==1 && g.inside(x,y)<0;
    };
    c.save(); c.setTransform(this.dpr,0,0,this.dpr,0,0);
    if (rain>.1) {
      const count=Math.min(215,Math.max(82,w*h/3800))*rain*(calm ? .32 : 1);
      for (let layer=0;layer<2;layer++) {
        const length=(layer?19:10)*(calm ? .55 : 1);
        const wind=(.14+.19*rain+.07*Math.sin(now*.8))*length;
        c.strokeStyle=layer?'#cce6f5':'#a3c6dc';
        c.globalAlpha=(layer ? .36 : .25)*rain;
        c.lineWidth=layer?1.2:.8; c.beginPath();
        for(let i=layer;i<count;i+=2) {
          const phase=now*(calm ? .55 : 1)*(1.1+layer*.55+ART.hash(i,7)*.4)+ART.hash(i,3);
          const f=phase%1;
          const y=f*(h+length)-length;
          const x=ART.hash(i,Math.floor(phase),11)*(w+h*.4)-f*h*wind/length;
          if(x<0 || x>w+wind || !outside(x0+x/Z,y0+y/Z) ||
             !outside(x0+(x-wind)/Z,y0+(y+length)/Z)) continue;
          c.moveTo(x,y); c.lineTo(x-wind,y+length);
        }
        c.stroke();
      }
    }
    if(this.flash>0 && !calm && !upper) {
      const a=this.stormAngle || 0;
      const radius=Math.min(w/Math.abs(Math.cos(a)),h/Math.abs(Math.sin(a)))/2;
      const x=w/2+radius*Math.cos(a), y=h/2+radius*Math.sin(a);
      const glow=c.createRadialGradient(x,y,0,x,y,Math.hypot(w,h));
      glow.addColorStop(0,'#edfaff'); glow.addColorStop(.42,'#99beec'); glow.addColorStop(1,'#6586bf00');
      c.globalAlpha=this.flash**2*(g.inside(g.p.x,g.p.y)<0 ? .62 : .13);
      c.fillStyle=glow; c.fillRect(0,0,w,h);
    }
    c.restore();
  }

  // นกพิราบกลางวัน บินหนีเมื่อเราเข้าใกล้ · ใบไม้กับเศษกระดาษปลิว
  over(g, c, x0, y0, w, h, dt, ui) {
    { const s = LOFT.on(g.m, g.p); if (s) { c.fillStyle = '#0b0f10'; c.fillRect(x0, y0, w, s.y - y0); c.fillRect(x0, s.y + s.h, w, y0 + h - s.y - s.h); c.fillRect(x0, y0, s.x - x0, h); } }   // ชั้นบนแต่ละแถว: รอบนอกมืดเสมอ
    if (ui.put && ui.put[1]) FORTA.ghost(c, g, ui.put[0], ui.put[1], performance.now() / 1000);
    PADDYART.over(g, c, x0, y0, w, h, performance.now() / 1000); TIDE.wake(g, c, x0, y0, w, h, ui); PETS.sparks(g, c, x0, y0, w, h, performance.now() / 1000); if (!ui.show) for (const q of g.ps) if (!q.away && !q.st && !q.bike && SWIM.sea(g.m, q.x, q.y)) PETS.swim(c, q, performance.now() / 1000);
    this.calm = ui.calm; COPART.over(g, c, performance.now() / 1000, ui.calm); ESART.over(g, c, performance.now() / 1000, ui.calm); FUELART.over(g, c, performance.now() / 1000); HELI.over(g, c, x0, y0, w, h, performance.now() / 1000); if (g.p.y < g.m.town) PARCEL.over(g, c, performance.now() / 1000);
    const m = g.m, p = g.p, now = performance.now() / 1000, F = this.flocks || (this.flocks = new Map()), W = this.wing || (this.wing = []), out = (x, y) => { const f = m.floor[Math.floor(y) * m.W + Math.floor(x)]; return f && f[0] !== 't' && f !== 'water' && !m.solid[Math.floor(y) * m.W + Math.floor(x)]; };
    const bird = (x, y, a, fly) => { c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = '#7c848a'; c.beginPath(); c.ellipse(0, 0, .15, .085, 0, 0, TAU); c.fill(); if (fly) { const s = Math.sin(now * 34 + x) * .16; c.fillStyle = '#a7aeb2'; c.beginPath(); c.ellipse(-.02, .12, .08, .06 + Math.abs(s), 0, 0, TAU); c.ellipse(-.02, -.12, .08, .06 + Math.abs(s), 0, 0, TAU); c.fill(); } c.fillStyle = '#4c575e'; c.beginPath(); c.arc(.14, 0, .055, 0, TAU); c.fill(); c.restore(); };
    if (g.lit > .6 && g.rain < .3) for (let j = Math.floor(y0 / 13); j <= (y0 + h) / 13; j++) for (let i = Math.floor(x0 / 13); i <= (x0 + w) / 13; i++) { if (ART.hash(i, j, 41) > .34) continue; const k = j * 100 + i, x = i * 13 + 2 + ART.hash(i, j, 42) * 9, y = j * 13 + 2 + ART.hash(i, j, 43) * 9; if (!out(x, y) || (F.get(k) || 0) > now) continue; const n = 3 + Math.floor(ART.hash(i, j, 44) * 4), d = Math.hypot(p.x - x, p.y - y), scare = !ui.show && !p.st && d < (p.mv === 'drive' ? 10 : p.mv === 'run' ? 7.5 : p.mv === 'walk' ? 4.2 : 1.8);
      if (scare) F.set(k, now + 100); for (let q = 0; q < n; q++) { const bx = x + (ART.hash(k, q) - .5) * 2, by = y + (ART.hash(k, q, 2) - .5) * 1.8, a = ART.hash(k, q, 3) * TAU + Math.floor(now * .5 + q) * 1.1; if (!out(bx, by)) continue; if (scare) { const f = Math.atan2(by - p.y, bx - p.x) + (q - n / 2) * .16; W.push({ x: bx, y: by, a: f, v: 5 + q * .6, t: 3 }); } else if (ui.show || this.sees(bx, by)) bird(bx, by + (Math.sin(now * 6 + q * 2) > .7 ? .03 : 0), a, 0); } if (scare && this.onBird) this.onBird(x, y); }
    for (const q of W) { q.t -= dt; q.x += Math.cos(q.a) * q.v * dt; q.y += Math.sin(q.a) * q.v * dt - dt; c.globalAlpha = Math.min(1, q.t); bird(q.x, q.y, q.a, 1); c.globalAlpha = 1; } if (W.length) this.wing = W.filter(q => q.t > 0);
    if (this.shards?.length) {
      this.shards = this.shards.filter(s => {
        s.age += dt;
        if (s.age >= .58) return false;
        if (this.sees(s.x,s.y)) ART.glassBurst(c,s);
        return true;
      });
    }
    if (this.impacts?.length) {
      this.impacts = this.impacts.filter(hit => {
        hit.age += dt;
        if (hit.age >= .22) return false;
        if (this.sees(hit.x, hit.y)) ART.meleeImpact(c, hit);
        return true;
      });
    }
    // ปืน: ประกายที่ปากกระบอกกับเส้นวิ่งของลูก
    if (this.shots?.length) {
      this.shots = this.shots.filter(s => {
        ART.drawShot(c,s);
        s.t += dt;
        return s.t < (s.w === 'xbow' ? .22 : .16);
      });
    }
    if (g.rain < .3) for (let i = 0; i < 9; i++) { const T = now * (.035 + ART.hash(i, 51) * .03) + ART.hash(i, 52), s = Math.floor(T), f = T - s, x = Math.floor(x0 / 40) * 40 + (ART.hash(i, s, 53) * 40 + f * 26) % 40, y = Math.floor(y0 / 30) * 30 + ART.hash(i, s, 54) * 30 + Math.sin(f * 21) * .5; if (!out(x, y)) continue; c.save(); c.translate(x, y); c.rotate(f * 26 + i); c.globalAlpha = .8 * Math.sin(f * Math.PI); c.fillStyle = i % 3 ? '#8d7a45' : '#d8d2bd'; c.fillRect(-.09, -.05, i % 3 ? .15 : .2, i % 3 ? .08 : .14); c.restore(); }
  }
  bake(m) { this.S = matchMedia('(pointer:coarse)').matches ? 40 : Math.min(innerWidth, innerHeight) / 13.2 * this.dpr < 52 ? 48 : 60; this.ch = new Map(); this.roofs = new Map(); this.m = m; this.nGone = 0; this.fade = new Map(); }
  chunk(i, j) {
    if (this.street !== ART.street || this.fleet !== ART.fleet || this.stall !== ART.more.stall || this.rooms !== ART.rooms || this.facing !== ART.facing || this.natureRevision !== ART.natureRevision) { this.ch.clear(); this.street = ART.street; this.fleet = ART.fleet; this.stall = ART.more.stall; this.rooms = ART.rooms; this.facing = ART.facing; this.natureRevision = ART.natureRevision; }
    const k = j * 100 + i; let e = this.ch.get(k); if (e) { this.ch.delete(k); this.ch.set(k, e); return e; } e = ART.bake(this.m, this.S, [i * N, j * N, i * N + N, j * N + N]); this.ch.set(k, e); if (this.ch.size > 36) { const o = this.ch.keys().next().value, d = this.ch.get(o); d.width = d.height = 0; this.ch.delete(o); } return e; }
  dirty(x, y) { for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) this.ch.delete((Math.floor(y / N) + j) * 100 + Math.floor(x / N) + i); }
  ground(c, m, x0, y0, w, h) {
    if (m !== this.m) this.bake(m);
    const a = Math.max(0, Math.floor(x0 / N)), b = Math.max(0, Math.floor(y0 / N)), a1 = Math.min(m.W / N - 1, Math.floor((x0 + w) / N)), b1 = Math.min(m.H / N - 1, Math.floor((y0 + h) / N)); for (let j = b; j <= b1; j++) for (let i = a; i <= a1; i++) c.drawImage(this.chunk(i, j), i * N, j * N, N + .02, N + .02); if (this.g0) TIDE.ground(this.g0, c, x0, y0, w, h);
    // อบแผ่นข้างหน้าไว้ก่อน ทีละแผ่นต่อเฟรม
    for (let j = b - 1; j <= b1 + 1; j++) for (let i = a - 1; i <= a1 + 1; i++) if (i >= 0 && j >= 0 && i < m.W / N && j < m.H / N && !this.ch.has(j * 100 + i)) { this.chunk(i, j); return; }
  }
  sees(x, y) { const v = this.vis; if (!v) return false; let r = false; for (let i = 0, j = v.length - 2; i < v.length; j = i, i += 2) if (v[i + 1] > y !== v[j + 1] > y && x < (v[j] - v[i]) * (y - v[i + 1]) / (v[j + 1] - v[i + 1]) + v[i]) r = !r; return r; }
  // ประตูในบ้านหลังอื่นอยู่ใต้หลังคา เห็นเฉพาะที่ส่องผ่านหน้าต่างได้
  nailed(c, d) { FORTA.nailed(c, d); }
  doors(m, x0, y0, w, h) { return m.doors.filter(d => !d.win && d.x > x0 - 2 && d.x < x0 + w + 1 && d.y > y0 - 2 && d.y < y0 + h + 1 && (d.out || (this.fade.get(d.b) ?? 1) < .5 || this.sees(d.x + .5, d.y + .5))); }
  // เรือลอดใต้สะพาน: ส่วนที่อยู่ใต้พื้นเห็นแค่เงาจางๆ
  boat(g, c, q, V, now) {
    const d = q.by >= 0 ? g.ps.find(p => p.id === q.by) : null, o = d || q; if (!V(o.x, o.y)) return; const D = g.m.decks.filter(e => Math.abs((e[0] + e[2]) / 2 - o.x) < 12 && Math.abs((e[1] + e[3]) / 2 - o.y) < 12), one = () => { c.save(); c.translate(o.x, o.y); c.rotate(o.a); vessel(c, q, this.rideTime ?? now, !!d && d.mv !== 'still'); c.restore(); }, box = e => c.rect(e[0], e[1], e[2] - e[0] + 1, e[3] - e[1] + 1);
    if (!D.length) return one(); c.save(); c.beginPath(); c.rect(o.x - 9, o.y - 9, 18, 18); D.forEach(box); c.clip('evenodd'); one(); c.restore(); c.save(); c.beginPath(); D.forEach(box); c.clip(); c.globalAlpha = .28; one(); for (const p of g.ps) if (p.bike === q.id && this.hides(p)) { c.save(); c.globalAlpha = .4; c.translate(p.x, p.y); c.rotate(p.a); ART.player(c, p, 'fist'); c.restore(); } c.restore();
  }
  under(g, c, x0, y0, w, h, now) {
    const m = g.m, R = (k, x, y, a, b) => { c.fillStyle = k; c.fillRect(x, y, a, b); }, O = (k, x, y, r, q = r) => { c.fillStyle = k; c.beginPath(); c.ellipse(x, y, r, q, 0, 0, TAU); c.fill(); }, V = (x, y) => x > x0 - 2 && x < x0 + w + 2 && y > y0 - 2 && y < y0 + h + 2;
    PADDYART.under(g, c, x0, y0, w, h); EASTART.under(g, c, x0, y0, w, h);
    for (const d of m.doors) { if (!V(d.x, d.y)) continue; c.save(); c.translate(d.x, d.y); if (d.side) { c.translate(.5, .5); c.rotate(Math.PI / 2); c.translate(-.5, -.5); }
      if (d.win) { R('#59605a', 0, .24, 1, .54); if (d.broken) { R('#a9b3a8', 0, .3, 1, .08); c.fillStyle = '#b9d3cf'; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(i * .27, .6); c.lineTo(i * .27 + .12, .42); c.lineTo(i * .27 + .2, .6); c.fill(); } } else if (ART.rooms) ART.rooms(c, 13, 0, .24, 1, .54); else { R('#c9c1a4', 0, .28, 1, .46); R('#a9cbc8', .07, .38, .4, .26); R('#a9cbc8', .53, .38, .4, .26); R('rgba(255,255,255,.4)', .12, .4, .1, .22); } if (d.cur) { for (let i = 0; i < 6; i++) R(i % 2 ? '#5a3d63' : '#6b4a75', i / 6, .3, .17, .4); } }
      if (d.win) FORTA.nailed(c, d); c.restore(); }
    for (const f of m.fish) if (f.deep && f.n > 0 && V(f.x, f.y)) for (let i = 0; i < 3; i++) { const s = (now * .35 + i / 3) % 1, a = now * .5 + i * 2.1; c.strokeStyle = `rgba(200,225,215,${.4 * (1 - s)})`; c.lineWidth = .04; c.beginPath(); c.arc(f.x + i * .5 - .5, f.y + (i % 2) * .5 - .2, .1 + s * .6, 0, TAU); c.stroke(); c.save(); c.translate(f.x + Math.cos(a) * .7, f.y + Math.sin(a) * .5); c.rotate(a + 1.6); O('rgba(20,38,40,.5)', 0, 0, .22, .08); c.fillStyle = 'rgba(20,38,40,.5)'; c.beginPath(); c.moveTo(-.18, 0); c.lineTo(-.32, -.09); c.lineTo(-.32, .09); c.fill(); c.restore(); }
    if (y0 < 24 && V(x0, FLOOD.POLE.y - 1)) { TIDE.ship(g, c, now); TIDE.pole(g, c); } HELI.under(g, c, x0, y0, w, h, now);
    for (const q of g.piles) if (q.bike > 3) this.boat(g, c, q, V, now); else if (q.bike > 1) { const d = q.by >= 0 ? g.ps.find(p => p.id === q.by) : q; if (d && V(d.x, d.y)) { c.save(); c.translate(d.x, d.y); c.rotate(d.a); rig(c, q, now); c.restore(); if (q.on || q.hp < 25) for (let i = 0; i < 4; i++) { const f = (now * .9 + i / 4) % 1, b = q.hp < 25 && i % 2 ? 1.4 : q.bike > 2 ? -1.85 : -.9; O(`rgba(${b > 0 ? '40,40,40' : '150,156,150'},${.3 * (1 - f)})`, d.x + Math.cos(d.a) * (b < 0 ? b - f * .5 : b) + f * .1, d.y + Math.sin(d.a) * (b < 0 ? b - f * .5 : b) - f * .4, .08 + f * .2); } } } else if (q.bike < 1) { if (V(q.x, q.y)) { const d = q.by >= 0 && g.ps.find(p => p.id === q.by); c.save(); c.translate(q.x, q.y); c.rotate(q.a); wagon(c, q, now, d && d.mv !== 'still'); c.restore(); } } else if (q.bike) { if (q.by < 0 && V(q.x, q.y)) { c.save(); c.translate(q.x, q.y); c.scale(1.15, 1.15); c.rotate(q.a); cycle(c, q.fl, 0, q.items.length); c.restore(); } } else if (V(q.x, q.y)) { O('rgba(0,0,0,.3)', q.x + .05, q.y + .1, .36, .26); if (q.ch) WORKART.T[q.ch](WORKART.kit(c), q.x, q.y, q, now); else if (q.sup) PARCEL.box(c, q.x, q.y); else if (q.mine) { O('#8a5a2c', q.x, q.y, .32, .26); O('#c07a35', q.x - .02, q.y - .04, .26, .2); R('#6b4320', q.x - .1, q.y - .06, .2, .08); } else { R('#8f7047', q.x - .22, q.y - .16, .3, .24); R('#b9b6a6', q.x + .02, q.y - .04, .2, .18); O('#7f9a86', q.x - .02, q.y + .1, .09); } }
    for (const t of g.things) if (t.k === 'floor' && V(t.x, t.y)) FORTA.thing(R, O, c, t, t.x, t.y, now, g); for (const t of g.things) if (t.k === 'rug' && V(t.x, t.y)) FORTA.thing(R, O, c, t, t.x, t.y, now, g);
    for (const t of g.things) { if (!V(t.x, t.y)) continue; const { x, y } = t; if (t.k === 'gen') gen(R, O, c, t, x, y, now, g); if (t.k === 'sun') PETS.sun(R, O, c, t, x, y, now, g); if (FORT.is(t.k) && t.k !== 'floor' || t.k === 'stool' || PLACE.DECO[t.k] && t.k !== 'rug' || t.k === 'irons') FORTA.thing(R, O, c, t, x, y, now, g); if (t.k === 'light') { const on = t.on && g.hot(g.inside(x, y)); R('#59605a', x - .2, y - .03, .4, .06); O(on ? '#fff0c0' : '#a9b3a8', x, y, .13); O(on ? '#ffd88a' : '#7d8781', x, y, .08); if (on) O('rgba(255,224,150,.28)', x, y, .42); } if (t.k === 'plot') plot(R, O, c, t, x, y, now); if (t.k === 'coop') coop(R, O, c, t, x, y, now); if (t.k === 'barrel') { O('rgba(0,0,0,.35)', x + .08, y + .12, .46); O('#33536b', x, y, .44); O('#4a7394', x, y - .03, .38); O('#1c2a30', x, y, .3); if (t.n >= 1) O('#7fb0b8', x, y, .3 * Math.min(1, .4 + t.n / 18)); } if (t.k === 'bedroll') { R('#4d5d6b', x - .5, y - .9, 1, 1.8); R('#7d8f9b', x - .44, y - .84, .88, 1.66); R('#d9d3bd', x - .34, y - .78, .68, .4); } if (t.k === 'lamp') { O('#4a3a22', x, y, .16); O(t.on ? '#ffd88a' : '#8a8f86', x, y, .1); if (t.on) O('rgba(255,210,120,.35)', x, y, .3 + Math.sin(now * 9) * .02); } if (t.k === 'line') { c.strokeStyle = '#c9c1a4'; c.lineWidth = .03; c.beginPath(); c.moveTo(x - .6, y); c.lineTo(x + .6, y); c.stroke(); for (let i = -1; i < 2; i++) R(i ? '#b9c2be' : '#c65a35', x + i * .36 - .07, y - .03, .14, .2); } if (t.k === 'spikes') { c.strokeStyle = '#6b4a2e'; c.lineWidth = .1; for (let i = -1; i < 2; i++) { c.beginPath(); c.moveTo(x + i * .3 - .15, y + .3); c.lineTo(x + i * .3 + .15, y - .34); c.stroke(); c.beginPath(); c.moveTo(x + i * .3 + .15, y + .3); c.lineTo(x + i * .3 - .15, y - .34); c.stroke(); } } if (t.k === 'rattle') { O('#7fae8a', x, y, .12 + Math.abs(Math.sin(now * 20)) * .05); } }
    { const d = g.dog; if (d && V(d.x, d.y)) { const go = d.v > 0 && Math.hypot(d.tx - d.x, d.ty - d.y) > .05, near = Math.hypot(g.p.x - d.x, g.p.y - d.y) < 3, up = g.t < (this.growl || 0); if (!go && up && this.gx != null) d.a = Math.atan2(this.gy - d.y, this.gx - d.x); else if (!go && near && !d.st) d.a = Math.atan2(g.p.y - d.y, g.p.x - d.x); c.save(); c.translate(d.x, d.y); c.rotate(d.a || 0); c.scale(1.12, 1.12); PETS.dog(c, now, { go, lie: d.st && !go && !up, wag: d.tr > 1 && near && !up, up }); c.restore(); } }
    PADDYART.cow(g, c, V, now);
    for (const b of g.birds) if (V(b.x, b.y)) { c.save(); c.translate(b.x, b.y); c.rotate(b.a || 0); fowl(c, b.k, now + b.id, b.v > 2 && Math.hypot(b.tx - b.x, b.ty - b.y) > .05, 1.25); c.restore(); }
    for (const r of LIFE.radios(m)) if (V(r.x, r.y) && !r.o.gone) { const on = LIFE.airing(g, r); R('rgba(0,0,0,.35)', r.x - .22, r.y - .1, .5, .3); R('#5a3a26', r.x - .25, r.y - .16, .5, .3); R('#caa877', r.x - .21, r.y - .12, .24, .22); R(on ? '#ffd070' : '#39423f', r.x + .06, r.y - .11, .15, .07); if (on) { c.strokeStyle = 'rgba(255,214,130,.5)'; c.lineWidth = .03; const f = now * .8 % 1; c.globalAlpha = 1 - f; c.beginPath(); c.arc(r.x, r.y, .3 + f * .5, 0, TAU); c.stroke(); c.globalAlpha = 1; } }
    for (const n of g.pins) if (V(n.x, n.y)) { c.save(); c.translate(n.x, n.y); c.rotate((n.id % 5 - 2) * .08); R('rgba(0,0,0,.3)', -.15, -.13, .36, .36); R(g.p.seen.includes(n.id) ? '#b9a558' : '#ffd970', -.18, -.18, .36, .36); for (let i = 0; i < 3; i++) R('#6b5a22', -.12, -.09 + i * .08, i === 2 ? .14 : .24, .022); R('#c0392b', -.03, -.2, .06, .06); c.restore(); }
    for (const o of VOICE.POST) if (V(o.x, o.y)) { const on = g.vo.f[o.i]; c.save(); c.translate(o.x, o.y); for (const a of [.7, 2.44, 3.84, 5.58]) { c.save(); c.rotate(a + (on ? 0 : a > 3 ? .5 : -.3)); c.fillStyle = on ? '#5f7d74' : '#5b5a4c'; c.beginPath(); c.moveTo(.12, -.09); c.lineTo(.62, -.3); c.lineTo(.62, .3); c.lineTo(.12, .09); c.fill(); O(on ? '#c9c1a4' : '#7d775f', .62, 0, .08, .3); c.restore(); } if (!on) { c.strokeStyle = '#1b1f1e'; c.lineWidth = .05; c.beginPath(); c.moveTo(.1, .1); c.quadraticCurveTo(.5, .7, .25, 1.05); c.stroke(); O('#f0a84a', .25, 1.07, .06); } c.restore(); }
    for (const n of g.notes) if (!g.read.includes(n.s) && V(n.x, n.y)) { c.save(); c.translate(n.x, n.y); c.rotate(-.2); R('rgba(0,0,0,.3)', -.18, -.2, .42, .5); R('#efe9d4', -.22, -.25, .42, .5); for (let i = 0; i < 4; i++) R('#8a8368', -.16, -.18 + i * .1, .28, .025); c.restore(); }
    if (g.base >= 0) { const d = m.doors.find(d => d.b === g.base && d.front && !d.win); if (d && V(d.x, d.y)) { const up = m.builds[g.base].y === d.y, y = up ? d.y - .5 : d.y + 1.05; R('#4a3220', d.x + 1.1, y, .9, .5); R('#e0b04e', d.x + 1.15, y + .05, .8, .4); c.fillStyle = '#4a3220'; c.beginPath(); c.moveTo(d.x + 1.55, y + .1); c.lineTo(d.x + 1.8, y + .26); c.lineTo(d.x + 1.3, y + .26); c.fill(); R('#4a3220', d.x + 1.38, y + .26, .34, .14); } }
    for (const b of g.rests) { const d = m.doors.find(d => d.b === b && d.front && !d.win); if (d && V(d.x, d.y)) { const y = m.builds[b].y === d.y ? d.y - .45 : d.y + 1.1; R('#4a3220', d.x + 1.15, y, .7, .42); R('#8fc3a0', d.x + 1.2, y + .05, .6, .32); R('#26382e', d.x + 1.27, y + .2, .46, .08); R('#26382e', d.x + 1.27, y + .1, .06, .22); R('#26382e', d.x + 1.36, y + .14, .12, .06); } }
    // หลังคาเฉพาะส่วนที่มองไม่เห็น: แอบดูทางหน้าต่างได้
    const p = g.p, inn = g.inside(p.x, p.y); c.save(); if (this.vis) { c.beginPath(); c.rect(x0 - 2, y0 - 2, w + 4, h + 4); const v = this.vis; for (let i = 0; i < v.length; i += 2) i ? c.lineTo(v[i], v[i + 1]) : c.moveTo(v[i], v[i + 1]); c.closePath(); c.clip('evenodd'); }
    if (this.roofTiles !== ART.roofTiles) { this.roofs.clear(); this.roofTiles = ART.roofTiles; }
    for (const b of m.roofs) { let f = this.fade.get(b.b) ?? 1; f += ((b.b === inn ? 0 : 1) - f) * .15; this.fade.set(b.b, f); if (f < .02 || b.x > x0 + w || b.y > y0 + h || b.x + b.w < x0 || b.y + b.h < y0) continue; let r = this.roofs.get(b.b); if (!r) { r = ART.roof(b, 32); this.roofs.set(b.b, r); if (this.roofs.size > 24) this.roofs.delete(this.roofs.keys().next().value); } c.globalAlpha = f; c.drawImage(r, b.x, b.y, b.w, b.h); } c.globalAlpha = 1; c.restore(); FUELART.canopy(g, c, x0, y0, w, h); FORTA.top(c, g, x0, y0, w, h);
  }
  tone(ui, g) { const l = g.litAt(g.p.x, g.p.y), i = l < .5 ? 0 : 1, k = (l - KEYS[i][0]) / .5, [, a, b, d] = KEYS[i], [, e, f, h] = KEYS[i + 1], rn = 1 - g.rain * .22 * l, q = v => v.map(x => Math.round(x * rn)), sl = g.p.slp ? .25 : 1; const s = v => v.map(x => Math.round(x * sl)), cone = q(mix(d, h, k)).map((x, i) => SKY.sun(g) ? Math.min(255, x + [22, 12, -12][i]) : x); return { off: css(s(q(mix(a, e, k)))), on: css(s(q(mix(b, f, k)))), c0: css(s(cone), .95), c1: css(s(cone), g.p.wake < 15 ? .1 : .5), lamp: l < .55 ? 1 - l / .55 : 0 }; }
  // บ้านบางหลังยังมีไฟลอดหน้าต่าง จนกว่าไฟจะดับทั้งเมือง
  glow(m) { return m.glow || (m.glow = m.doors.filter(d => d.win && d.b !== m.home && ART.hash(d.b, 61) < .38 && ART.hash(d.x, d.y, 62) < .6).map(d => { const o = [[0, 1], [0, -1], [1, 0], [-1, 0]].find(([a, b]) => { const i = (d.y + b) * m.W + d.x + a; return !m.solid[i] && (m.floor[i] || 't')[0] !== 't'; }); return o && { x: d.x + .5 + o[0] * .8, y: d.y + .5 + o[1] * .8, r: 3.4, warm: 1 }; }).filter(Boolean)); }
  lamps(g) { const now = performance.now() / 1000, L = g.on1 && !(this.dim > now && ART.hash(Math.floor(now * 13), 7) > .45) ? g.m.lamps.concat(this.glow(g.m)) : []; L.push(...FUEL.lights(g), ...TIDE.lamp(g), ...HELI.lamp(g), ...COPART.lamp(g, now, this.calm)); for (const t of g.things) if (t.k === 'lamp' && t.on) { t.r = 6; t.warm = 1; L.push(t); } else if (t.k === 'light' && t.on && g.hot(g.inside(t.x, t.y))) { t.r = 8; t.warm = 1; L.push(t); } for (const s of this.shots || []) if (s.t < .09 && !SIM.WEAPON[s.w].back) L.push(s); return L; }
  // จุดที่เพื่อนชี้: วงบนพื้นกับหมุด อยู่นอกจอเป็นลูกศรบอกทางกับระยะ · แดงเฉพาะระวัง
  top(g, c, cx, cy, hw, hh, now) {
    const f = SKY.at(g, g.p); if (f > .02) { const p = g.p, l = .35 + .65 * g.litAt(p.x, p.y), k = `${Math.round(196 * l)},${Math.round(205 * l)},${Math.round(203 * l)}`, r = c.createRadialGradient(p.x, p.y, 1.5, p.x, p.y, 8.3); r.addColorStop(0, `rgba(${k},${.05 * f})`); r.addColorStop(.45, `rgba(${k},${.38 * f})`); r.addColorStop(1, `rgba(${k},${.97 * f})`); c.fillStyle = r; c.fillRect(cx - hw - 1, cy - hh - 1, hw * 2 + 2, hh * 2 + 2); for (let i = 0; i < 6; i++) { const w = 5 + ART.hash(i, 91) * 5, x = cx - hw - w + (ART.hash(i, 92) * 60 + now * (.25 + ART.hash(i, 93) * .3)) % (hw * 2 + w * 2), y = cy - hh + ART.hash(i, 94) * hh * 2, q = c.createRadialGradient(0, 0, 0, 0, 0, w); q.addColorStop(0, `rgba(${k},${.16 * f})`); q.addColorStop(1, `rgba(${k},0)`); c.save(); c.translate(x, y); c.scale(1, .4); c.fillStyle = q; c.fillRect(-w, -w, w * 2, w * 2); c.restore(); } }
    const put = []; for (const q of g.pts || []) {
      const p = g.p, K = q.w === 2 ? '#ff5a3c' : q.w === 1 ? '#7fc4c0' : '#ece8d4', u = 1 / this.Z, dx = q.x - cx, dy = q.y - cy, e = Math.hypot(dx / (hw * .74), dy / (hh * .62)), off = e > 1 && (Math.abs(dx) > hw * .9 || Math.abs(dy) > hh * .8), x = off ? cx + dx / e : q.x, y0 = off ? cy + dy / e : q.y, y = off ? put.reduce((y, o) => Math.abs(o[0] - x) < 150 * u && Math.abs(o[1] - y) < 46 * u ? o[1] + 46 * u : y, y0) : y0, fresh = Math.max(0, q.t - 13.8) / 1.2, s = Math.max(.75, 34 * u), name = (q.id === p.id ? '' : g.nm(q.id) + ' ') + TNET.POINT[q.w]; if (off) put.push([x, y]);
      c.save(); c.globalAlpha = Math.min(1, q.t); c.translate(x, y);
      if (off) { c.save(); c.rotate(Math.atan2(dy, dx)); c.fillStyle = 'rgba(8,12,12,.8)'; c.beginPath(); c.moveTo(20 * u, 0); c.lineTo(-10 * u, 15 * u); c.lineTo(-10 * u, -15 * u); c.fill(); c.fillStyle = K; c.beginPath(); c.moveTo(15 * u, 0); c.lineTo(-7 * u, 10 * u); c.lineTo(-7 * u, -10 * u); c.fill(); c.restore(); }
      else {
        c.strokeStyle = K; c.lineWidth = .07; c.beginPath(); c.ellipse(0, 0, .5, .4, 0, 0, TAU); c.stroke(); if (fresh > 0) { c.globalAlpha = fresh; c.beginPath(); c.ellipse(0, 0, .5 + (1 - fresh) * 1.3, .4 + (1 - fresh) * 1.04, 0, 0, TAU); c.stroke(); c.globalAlpha = 1; }
        c.translate(0, -.12 - Math.abs(Math.sin(now * 3)) * .1); c.scale(s, s); c.fillStyle = K; c.strokeStyle = 'rgba(8,12,12,.8)'; c.lineWidth = .07; c.beginPath(); c.moveTo(0, 0); c.lineTo(-.3, -.42); c.arc(0, -.68, .4, Math.PI * .8, Math.PI * .2); c.closePath(); c.stroke(); c.fill(); c.fillStyle = c.strokeStyle = '#10181a';
        if (q.w === 2) { c.fillRect(-.06, -.93, .12, .3); c.fillRect(-.06, -.56, .12, .12); } else if (q.w === 1) { c.fillRect(-.22, -.84, .44, .1); c.fillRect(-.18, -.72, .36, .26); } else { c.lineWidth = .11; c.beginPath(); c.moveTo(-.18, -.76); c.lineTo(0, -.56); c.lineTo(.18, -.76); c.stroke(); }
      }
      c.restore(); c.save(); c.globalAlpha = Math.min(1, q.t); c.font = '700 15px "Chakra Petch",sans-serif'; const T = off ? `${name} ${Math.round(Math.hypot(q.x - p.x, q.y - p.y))} ก้าว` : name, m = hw - (c.measureText(T).width / 2 + 8) * u; c.translate(Math.max(cx - m, Math.min(cx + m, x)), off ? y + 32 * u : y + .5 + 16 * u); c.scale(u, u); c.textAlign = 'center'; c.lineWidth = 4; c.strokeStyle = 'rgba(8,12,12,.85)'; c.fillStyle = K; c.strokeText(T, 0, 0); c.fillText(T, 0, 0); c.restore();
    }
  }
  // สายตาสั้น: เห็นใกล้
  range(p) { const r = Math.min(TRAIT.has(p, 'near') ? TRAIT.ALL.near.v : 26, WOUND.sight(p)), f = this.g0 ? SKY.at(this.g0, p) : 0; return f ? r + (Math.min(r, 8.5) - r) * f : r; }
  // แนวเล็งของปืน: ยิ่งค้างยิ่งแคบ
  bead(g, c, p) { const W = SIM.WEAPON[g.weapon.k]; if (!W.gun) return 0; const a = GUN.wide(W) * (W.hits > 1 ? 1 : 1.6 - p.charge * 1.2); c.strokeStyle = p.charge > .95 ? '#fff3c9' : 'rgba(236,232,212,.6)'; c.lineWidth = .05; for (const s of [-1, 1]) { const A = p.a + a * s, d = Math.min(W.far, g.ray(p.x, p.y, A, W.far)); c.beginPath(); c.moveTo(p.x + Math.cos(A) * .9, p.y + Math.sin(A) * .9); c.lineTo(p.x + Math.cos(A) * d, p.y + Math.sin(A) * d); c.stroke(); } return 1; }
}
window.TownView = TownView;
})();
