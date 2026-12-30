// ภาพทั้งหมดวาดด้วยโค้ด (ขั้น A) · bake = ฉากนิ่งวาดครั้งเดียว · person = คนและผู้ติดเชื้อ หน่วยเป็นช่อง
(() => {
const TAU = Math.PI * 2, hash = (x, y, s = 0) => { let n = Math.imul(x * 374761393 + y * 668265263 + s * 974711, 1274126177); n ^= n >>> 15; return ((Math.imul(n, 2246822519) ^ n >>> 13) >>> 0) / 4294967296; };
const FLOOR = { water: '#33524f', grass: '#5c6b45', dirt: '#7a6d55', yard: '#8b8877', walk: '#9b9685', road: '#5f6466', alley: '#7c7b70', tileG: '#7f9a86', tileR: '#a87359', tileW: '#b3b5a8' };

// r = [x0,y0,x1,y1] อบเฉพาะส่วน (แมพใหญ่ของย่านแรก) · ART.more / ART.deco = ของเพิ่มจาก town/art.js
function bake(m, S, r) {
  const { W, H } = m, cv = document.createElement('canvas'); [bx0, by0, bx1, by1] = r || [0, 0, W, H]; cv.width = (bx1 - bx0) * S; cv.height = (by1 - by0) * S; const c = cv.getContext('2d'); c.scale(S, S); c.translate(-bx0, -by0); const X0 = Math.max(0, bx0 - 1), Y0 = Math.max(0, by0 - 1), X1 = Math.min(W, bx1 + 1), Y1 = Math.min(H, by1 + 1); c.lineWidth = .04;
  const R = (col, x, y, w, h) => { c.fillStyle = col; c.fillRect(x, y, w, h); }, L = (col, w, ...p) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.stroke(); };
  const O = (col, x, y, r, ry = r) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, r, ry, 0, 0, TAU); c.fill(); }, RR = (col, x, y, w, h, r) => { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
  const txt = (t, x, y, s, col, a = 'center') => { c.save(); c.translate(x, y); c.scale(.02, .02); c.font = `700 ${s * 50}px "Chakra Petch",sans-serif`; c.textAlign = a; c.textBaseline = 'middle'; c.fillStyle = col; c.fillText(t, 0, 0); c.restore(); };
  // พื้น
  for (let y = Y0; y < Y1; y++) for (let x = X0; x < X1; x++) {
    const k = m.floor[y * W + x], h = hash(x, y);
    if (m.builds && k === "water" && ART.river) { ART.river(c, x, y); continue; }
    if (m.builds && ART.street?.floor(c, k, x, y)) continue;
    if (m.builds && k[0] === 't' && window.ROOMART && ROOMART.floor(c, R, m, x, y)) continue;
    R(FLOOR[k], x, y, 1.02, 1.02); c.globalAlpha = (k[0] === 't' ? .1 : .035) * h; R(h > .5 ? '#fff' : '#000', x, y, 1, 1); c.globalAlpha = 1;
    if (k[0] === 't') { const n = k === 'tileW' ? 2 : 1; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { if ((x * n + i + y * n + j) % 2) { c.globalAlpha = .13; R('#2b2a22', x + i / n, y + j / n, 1 / n, 1 / n); c.globalAlpha = 1; } } L('rgba(30,30,24,.22)', .03, x, y, x + 1, y, x + 1, y + 1); }
    else if (k === 'water') { c.globalAlpha = .28; for (let i = 0; i < 2; i++) { const a = hash(x, y, i + 3), b = hash(x, y, i + 7); L('#a9c4b2', .03, x + a * .5, y + b, x + a * .5 + .4, y + b); } if (h > .9) O('#6f8b4c', x + .5, y + .5, .22, .15); c.globalAlpha = 1; }
    else if (k !== 'void') { for (let i = 0; i < (k === 'grass' ? 7 : 4); i++) { const a = hash(x, y, i + 1), b = hash(x, y, i + 11); c.globalAlpha = .3; if (k === 'grass') L(b > .5 ? '#8f9f5f' : '#3b472e', .035, x + a, y + b, x + a + .06, y + b - .16); else O(b > .5 ? '#d8d2bd' : '#2c2d28', x + a, y + b, .02 + b * .02); c.globalAlpha = 1; }
      if (k === 'walk') L('rgba(40,38,30,.35)', .035, x, y, x + 1, y, x + 1, y + 1); if (k === 'yard' && x % 4 === 0) L('rgba(40,38,30,.2)', .04, x, y, x, y + 1);
      if ((k === 'yard' || k === 'alley' || k === 'road') && h > .86) { c.globalAlpha = .4; L('#2f2f2a', .03, x + .1, y + .2, x + .4, y + .45, x + .5, y + .8, x + .95, y + .9); c.globalAlpha = 1; }
    }
  }
  for (let y = Math.max(1, Y0); y < Math.min(H - 1, Y1); y++) for (let x = Math.max(1, X0); x < Math.min(W - 1, X1); x++) { const h = hash(x, y), k = m.floor[y * W + x]; if (h < .06 && 'yard road alley dirt'.includes(k)) { c.globalAlpha = .2; O('#1d2827', x + .5, y + .5, .5 + h * 8, .3 + h * 5); O('#1d2827', x + 1, y + .7, .4, .25); c.globalAlpha = 1; } }
  const K = { R, L, O, RR, txt, c, hash, m }; if (m.builds) ART.deco(K, m, X0, Y0, X1, Y1, 0); else {
  for (let x = 1; x < 59; x += 3) R('#c9b064', x, 33, 1.7, .12); R('#b8b19b', 1, 28.86, 58, .18); R('#b8b19b', 1, 38, 58, .18); for (let i = 0; i < 9; i++) R('rgba(214,208,188,.6)', 49.4 + i * .55, 29.3, .3, 8.4);
  R('#4a4b43', 1, 53.05, 58, .35); for (let x = 1; x < 59; x += 1) L('#2c2d28', .06, x + .5, 53.05, x + .5, 53.4);
  }
  if (m.builds && window.ROOMART) ROOMART.under(K, m, X0, Y0, X1, Y1);
  // กำแพงและตึก
  for (let y = Y0; y < Y1; y++) for (let x = X0; x < X1; x++) { const v = m.solid[y * W + x]; if (v !== 1 && v !== 2) continue; const h = hash(x, y, 2), dn = y + 1 < H && m.solid[(y + 1) * W + x] !== 1;
    if (v === 1) { R('#59605a', x, y, 1.01, 1.01);
      if (m.builds && ART.rooms) ART.rooms(c, m.tint[y * W + x] === 7 ? 15 : 14, x, y, 1, 1);
      if (m.builds && window.ROOMART) ROOMART.cap(R, m, x, y);
      c.globalAlpha = .12 * h; R('#000', x, y, 1, 1); c.globalAlpha = 1; if (dn) { if (!(m.builds && window.ROOMART && ROOMART.wall(R, m, x, y))) R(m.tint && ART.face[m.tint[y * W + x]] || '#a49a80', x, y + .5, 1.01, .5); R('rgba(56,64,50,.55)', x, y + .86, 1.01, .14); if (h > .55) { c.globalAlpha = .35; R('#5b5d49', x + h * .6, y + .5, .16, .3 + h * .15); c.globalAlpha = 1; } R('#c3bca4', x, y + .48, 1.01, .05); } if (y && m.solid[(y - 1) * W + x] !== 1) R('#757c73', x, y, 1.01, .08); }
    else if (m.floor[y * W + x] !== 'alley') { R('#6f7670', x, y + .3, 1.01, .4); R('#b9d3cf', x, y + .43, 1.01, .14); L('#4d534e', .05, x + .5, y + .3, x + .5, y + .7); } }
  if (!m.builds) for (const r of m.roofs) { R('#6d675b', r.x, r.y, r.w, r.h - .5); for (let i = 0; i < r.w * 3; i++) R(i % 2 ? 'rgba(0,0,0,.13)' : 'rgba(255,255,255,.05)', r.x + i / 3, r.y, .17, r.h - .5); R('#8b3f33', r.x + 1.5 + r.i % 3, r.y + 3 + r.i, 2.2, 1.4); c.globalAlpha = .5; R('#8a5a3c', r.x + r.i * 1.1, r.y + 7, 1.2, 3); c.globalAlpha = 1; O('#3a3f3c', r.x + 6.5, r.y + 8, .8); O('#8f9a98', r.x + 6.5, r.y + 7.9, .68); O('#a9b3b0', r.x + 6.4, r.y + 7.8, .4); R('#a49a80', r.x, r.y + r.h - .5, r.w, .5); R('rgba(56,64,50,.55)', r.x, r.y + r.h - .14, r.w, .14); R('#4f7a6c', r.x + 1, r.y - .55, r.w - 2, .6); for (let i = 0; i < (r.w - 2) * 2; i += 2) R('#c9c1a4', r.x + 1 + i / 2, r.y - .55, .5, .6); }

  const P = {
    shutter: p => { R('#8d9490', p.x, p.y + .2, p.w, .65); for (let i = 0; i < p.w * 6; i++) R('#626a66', p.x + i / 6, p.y + .2, .05, .65); },
    sofa: p => { RR('#4d6b5d', p.x + .05, p.y, .9, p.h, .15); RR('#6a8b79', p.x + ((p.fx ?? p.x > 25) ? .1 : .3), p.y + .2, .6, p.h / 2 - .25, .1); RR('#6a8b79', p.x + ((p.fx ?? p.x > 25) ? .1 : .3), p.y + p.h / 2 + .05, .6, p.h / 2 - .25, .1); },
    table: p => { RR('#3b2c20', p.x + .06, p.y + .1, p.w - .1, p.h - .05, .06); RR('#8a6440', p.x + .04, p.y + .04, p.w - .1, p.h - .14, .06); O('#d9d3bd', p.x + .5, p.y + .45, .18); O('#a9b8a5', p.x + .5, p.y + .45, .11); if (p.w > 1) R('#c8bfa2', p.x + 1.2, p.y + .3, .4, .28); },
    cab: p => { RR('#33251b', p.x + .04, p.y, .94, p.h, .05); R('#6f4d32', p.x + .1, p.y + .05, .8, p.h - .15); L('#33251b', .05, p.x + .1, p.y + p.h / 2, p.x + .9, p.y + p.h / 2); O('#d2b36a', p.x + .2, p.y + p.h / 2 - .15, .05); O('#d2b36a', p.x + .2, p.y + p.h / 2 + .15, .05); },
    stairs: p => { R('#4a3524', p.x, p.y, p.w, p.h); for (let i = 0; i < 6; i++) R(`hsl(28 34% ${24 + i * 6}%)`, p.x + .12, p.y + p.h - (i + 1) * .5, p.w - .24, .42); L('#2f2118', .08, p.x + p.w, p.y, p.x + p.w, p.y + p.h - 1); },
    sink: p => { R('#5a625d', p.x, p.y, 1, p.h); R('#a7b0aa', p.x + .06, p.y + .05, .9, p.h - .15); RR('#6f7a75', p.x + .2, p.y + .25, .6, .6, .08); R('#3a3f3c', p.x + .15, p.y + 1.2, .7, .55); O('#c65a35', p.x + .35, p.y + 1.47, .13); O('#22262a', p.x + .68, p.y + 1.47, .13); },
    fridge: p => { RR('#4c5755', p.x + .03, p.y, .94, p.h, .08); RR('#c4d0cb', p.x + .1, p.y + .05, .8, p.h - .16, .08); R('#6d7b77', p.x + .2, p.y + .1, .06, p.h - .3); },
    altar: p => { R('#5c1f18', p.x + .1, p.y, p.w - .2, .6); R('#a83a26', p.x + .16, p.y + .05, p.w - .32, .42); O('#e0b04e', p.x + 1, p.y + .25, .16); O('#e0b04e', p.x + .6, p.y + .3, .08); O('#e0b04e', p.x + 1.4, p.y + .3, .08); },
    bin: p => { O('#1f2b25', p.x + .5, p.y + .55, .45); O('#3f6b52', p.x + .5, p.y + .48, .42); O('#2f523e', p.x + .5, p.y + .45, .3); },
    pots: p => { for (let i = 0; i < 3; i++) { const x = p.x + .35 + i * .65; O('#7a4630', x, p.y + .6, .28); O('#5a7a40', x, p.y + .45, .34); O('#7d9a52', x - .08, p.y + .36, .18); } },
    crate: p => { R('#38291c', p.x + .03, p.y + .03, p.w - .06, p.h - .03); for (let j = 0; j < p.h; j++) for (let i = 0; i < p.w; i++) { R('#8f7047', p.x + i + .08, p.y + j + .05, .84, .8); L('#5d4529', .05, p.x + i + .08, p.y + j + .3, p.x + i + .92, p.y + j + .3); L('#5d4529', .05, p.x + i + .08, p.y + j + .57, p.x + i + .92, p.y + j + .57); } },
    wash: p => { L('#8a8f86', .06, p.x, p.y + .5, p.x + p.w, p.y + .5); ['#c9c3ae', '#7b5a78', '#5d7f8a', '#b06a4a'].forEach((k, i) => RR(k, p.x + .15 + i * .72, p.y + .3, .5, .55, .05)); },
    bike: p => { const y = p.y + .5; c.globalAlpha = .4; RR('#000', p.x + .1, y - .16, 1.8, .5, .2); c.globalAlpha = 1; O('#1d1f20', p.x + .28, y, .28, .11); O('#1d1f20', p.x + 1.72, y, .28, .11); RR(p.x % 2 ? '#a8402e' : '#34608a', p.x + .45, y - .16, .9, .32, .14); RR('#26231f', p.x + .5, y - .13, .55, .26, .1); L('#a7aca6', .06, p.x + 1.42, y - .36, p.x + 1.5, y, p.x + 1.42, y + .36); },
    ctrl: p => { R('#33403c', p.x + .1, p.y + .05, .8, .75); R('#5f7d74', p.x + .16, p.y + .1, .68, .5); O('#d98a2f', p.x + .35, p.y + .35, .09); O('#8a2c22', p.x + .62, p.y + .35, .09); R('#c9c1a4', p.x + .2, p.y + .64, .6, .1); },
    fence: p => { for (let y = 0; y < p.h; y++) { L('#8d938b', .03, p.x + .3, p.y + y, p.x + .7, p.y + y + .5, p.x + .3, p.y + y + 1); L('#8d938b', .03, p.x + .7, p.y + y, p.x + .3, p.y + y + .5, p.x + .7, p.y + y + 1); if (y % 3 === 0) O('#5d635c', p.x + .5, p.y + y, .12); } },
    car: p => { const { x, y, w, h } = p; c.globalAlpha = .45; RR('#000', x, y + .15, w, h, .5); c.globalAlpha = 1; RR(p.c, x + .05, y + .1, w - .1, h - .2, .45); RR('rgba(0,0,0,.2)', x + .9, y + .2, w - 1.9, h - .4, .3); RR('#26333a', x + .85, y + .3, .55, h - .6, .15); RR('#26333a', x + w - 1.35, y + .3, .45, h - .6, .15); RR(p.c, x + 1.35, y + .32, w - 2.7, h - .64, .12); O('#e6dfc0', x + .18, y + .42, .1, .16); O('#e6dfc0', x + .18, y + h - .42, .1, .16); R('#9a2f25', x + w - .16, y + .32, .08, .3); R('#9a2f25', x + w - .16, y + h - .62, .08, .3); },
    pickup: p => { const { x, y, w, h } = p; c.globalAlpha = .45; RR('#000', x, y + .15, w, h, .4); c.globalAlpha = 1; RR(p.c, x + .05, y + .1, w - .1, h - .2, .35); RR('#26333a', x + 1, y + .3, .6, h - .6, .12); RR('#5a2a22', x + 1.55, y + .28, .8, h - .56, .1); R('#3a2620', x + 2.55, y + .3, w - 2.85, h - .6); for (let i = 0; i < 6; i++) R('#4d352c', x + 2.65 + i * .37, y + .34, .2, h - .68); O('#5f8a3e', x + 3.3, y + .8, .3); O('#5f8a3e', x + 3.8, y + 1.2, .32); O('#6f9a48', x + 3.4, y + 1.35, .25); },
    tuk: p => { const { x, y } = p; c.globalAlpha = .45; RR('#000', x, y + .2, 3, 1.8, .4); c.globalAlpha = 1; RR('#2f5f8f', x + .7, y + .2, 2.2, 1.6, .25); RR('#2f5f8f', x + .1, y + .65, .9, .7, .3); RR('#c9a83f', x + .8, y + .3, 1.7, 1.4, .2); RR('#a7892f', x + .95, y + .42, 1.4, 1.15, .15); O('#e6dfc0', x + .16, y + 1, .1); },
    cone: p => { R('#6b2f1c', p.x + .22, p.y + .3, .5, .5); O('#d9662e', p.x + .47, p.y + .52, .2); O('#e9dfc6', p.x + .47, p.y + .5, .12); O('#d9662e', p.x + .47, p.y + .48, .06); },
    stall: p => { const col = [['#a8402e', '#d8cdb0'], ['#34708a', '#d8cdb0'], ['#5f7f3c', '#d8cdb0'], ['#b8792c', '#d8cdb0'], ['#6b4a7a', '#d8cdb0']][p.i]; c.globalAlpha = .4; R('#000', p.x - .1, p.y + .2, p.w + .2, 1); c.globalAlpha = 1; R('#6a4c30', p.x, p.y + .1, p.w, .85); for (let i = 0; i < 9; i++) O(['#c65a35', '#c9a83f', '#5f8a3e', '#7b3a56'][Math.floor(hash(p.x, p.y, i) * 4)], p.x + .25 + i % 9 * .31, p.y + .72 + (i % 2) * .1, .11); for (let i = 0; i < p.w * 2; i++) R(col[i % 2], p.x - .1 + i * .53, p.y - .15, .54, .68); R('rgba(0,0,0,.25)', p.x - .1, p.y + .46, p.w + .2, .07); },
    shelf: p => { R('#2f3431', p.x, p.y, p.w, .95); R('#7f8780', p.x + .04, p.y + .05, p.w - .08, .8); for (let i = 0; i < p.w * 4; i++) { const q = hash(p.x + i, p.y, 4); if (q > .28) RR(['#b5472f', '#d0a53a', '#4e7f8f', '#d8d0b6', '#5f8a4e'][Math.floor(q * 40) % 5], p.x + .08 + i * .245, p.y + (i % 2 ? .1 : .48), .19, .28, .03); } },
    counter: p => { R('#33251b', p.x, p.y, p.w, .98); R('#94714a', p.x + .05, p.y + .05, p.w - .1, .75); R('#2b2f30', p.x + .4, p.y + .15, .6, .45); R('#7fae9a', p.x + .48, p.y + .2, .44, .15); O('#c9a83f', p.x + 1.7, p.y + .4, .16); },
    rack: p => { R('#33403c', p.x, p.y, 1, p.h); for (let i = 0; i < p.h * 2; i++) { R('#6d7a72', p.x + .06, p.y + i * .5 + .04, .88, .4); RR(['#a98455', '#8d6c43', '#c4b48c'][i % 3], p.x + .15, p.y + i * .5 + .08, .4, .3, .03); RR(['#4e7f8f', '#a98455'][i % 2], p.x + .6, p.y + i * .5 + .08, .25, .3, .03); } },
    tree: p => { const x = p.x + .5, y = p.y + .5; c.globalAlpha = .35; O('#000', x + .25, y + .4, 1.7, 1.5); c.globalAlpha = 1; for (let i = 0; i < 11; i++) { const a = i * 2.4, r = i ? .75 : 0; O(['#364d2d', '#435f37', '#4f6f3f'][i % 3], x + Math.cos(a) * r, y + Math.sin(a) * r, .7); } for (let i = 0; i < 14; i++) O('#6e8d50', x + (hash(p.x, i) - .6) * 2, y + (hash(p.y, i, 3) - .65) * 2, .12); },
    pole: p => { O('#33342f', p.x + .55, p.y + .55, .22); O('#a8a493', p.x + .5, p.y + .5, .2); R('#6b5a44', p.x - .3, p.y + .42, 1.6, .14); },
    speaker: p => { const x = p.x + .5, y = p.y + .5; O('#33342f', x + .05, y + .05, .24); O('#a8a493', x, y, .2); for (const a of [.7, 2.44, 3.84, 5.58]) { c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = '#5f7d74'; c.beginPath(); c.moveTo(.12, -.09); c.lineTo(.62, -.3); c.lineTo(.62, .3); c.lineTo(.12, .09); c.fill(); O('#c9c1a4', .62, 0, .08, .3); c.restore(); } },
  };
  for (const p of m.props) if (!p.gone && p.x < bx1 + 3 && p.x + p.w > bx0 - 3 && p.y < by1 + 3 && p.y + p.h > by0 - 3) ART.more[p.k] ? ART.more[p.k](p, K) : P[p.k](p);
  if (m.builds) { if (window.ROOMART) ROOMART.over(K, m, X0, Y0, X1, Y1); ART.deco(K, m, X0, Y0, X1, Y1, 1); return cv; }
  // ป้าย และสายไฟ
  R('#7a2c22', 36, 27.5, 11, 1.02); for (let i = 0; i < 22; i++) R(i % 2 ? '#c9c1a4' : '#8f3427', 36 + i * .5, 28.35, .5, .35); txt('ร้านชำ ป้าแดง', 41.5, 28.02, .74, '#f0dfb0');
  R('#33403c', 50.4, 44.6, 4.4, .75); txt('เสียงตามสาย', 52.6, 44.97, .46, '#e0b04e');
  R('#2f4a43', 10.6, 13.3, 5.8, .8); txt('ตลาดเช้าท่าน้ำ', 13.5, 13.7, .5, '#e9dfc6');
  txt('ช้าลง', 6.5, 35.2, .9, 'rgba(214,208,188,.5)');
  return cv;
}
// สายไฟอยู่เหนือหัว วาดทับทุกอย่าง
const wires = [[6.5, 39.5, 22.5, 39.5], [22.5, 39.5, 42.5, 39.5], [42.5, 39.5, 56.5, 39.5], [22.5, 39.5, 34.6, 27.4]];

const LOOK = [ // เสื้อ กางเกง ผม ของเด่น
  { s: '#c9c6b4', p: '#2f4763', h: '#1f1c1a', x: 'school' }, { s: '#d0752c', p: '#4b4a42', h: '#22201e', x: 'vest' }, { s: '#8a4a5e', p: '#5d4636', h: '#55504a', x: 'apron' },
  { s: '#3f6b8a', p: '#26282a', h: '#1d1b1a', x: 'num' }, { s: '#9aa27a', p: '#4a4436', h: '#8a8880' }, { s: '#b7a98a', p: '#6b5136', h: '#262220', x: 'check' },
  { s: '#d9d4c4', p: '#39424c', h: '#1b1715', x: 'cut', k: '#bf9c80', d: '#97755e' }, { s: '#e3e6de', p: '#cdd2c8', h: '#d9b23f', x: 'suit', k: '#cfd4ca', d: '#aeb5aa' } ];
const ell = (c, col, x, y, rx, ry, a = 0) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, a, 0, TAU); c.fill(); };
const limb = (c, col, w, ...p) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.stroke(); };
// c อยู่ที่ตำแหน่งตัวแล้ว หันไปทาง +x
function legs(c, col, walk, amp) { const s = Math.sin(walk * 3.4) * amp; ell(c, col, s * .3, -.15, .2, .11); ell(c, col, -s * .3, .15, .2, .11); ell(c, '#1d1a18', s * .3 + .14, -.15, .09, .08); ell(c, '#1d1a18', -s * .3 + .14, .15, .09, .08); }
function zombie(c, z, blood) {
  const l = LOOK[z.look], sk = l.k || '#8f9b7e', dk = l.d || '#66705a', chase = z.st === 'chase' || z.st === 'grab', sway = Math.sin(z.walk * 3.4 + z.id) * .1;
  if (ART.infected && l) return ART.infected(c, z, blood, l);
  if (z.st === 'dead' || z.down > 0) { c.rotate(z.id); limb(c, l.p, .15, -.1, -.1, -.6, -.2); limb(c, l.p, .15, -.1, .1, -.62, .14); limb(c, sk, .1, .25, -.2, .1, -.55); limb(c, sk, .1, .25, .2, .6, .5); ell(c, l.s, .15, 0, .34, .27); ell(c, dk, .58, .03, .16, .15); ell(c, l.h, .63, .03, .14, .14); return; }
  c.rotate(sway * .5); legs(c, l.p, z.walk, 1); const rc = chase ? .55 : .2, d = sway * .8;
  limb(c, l.s, .15, 0, -.27, .18 + rc * .2, -.27 + d * .3); limb(c, l.s, .15, 0, .27, .18 + rc * .2, .27 + d * .3); limb(c, sk, .1, .2 + rc * .2, -.27, .3 + rc, -.2 + d); limb(c, sk, .1, .2 + rc * .2, .27, .26 + rc, .2 + d); ell(c, sk, .33 + rc, -.2 + d, .07, .07); ell(c, sk, .29 + rc, .2 + d, .07, .07);
  ell(c, 'rgba(0,0,0,.35)', -.02, 0, .24, .36); ell(c, l.s, 0, 0, .21, .33);
  if (l.x === 'vest') { c.fillStyle = '#e9dfc6'; c.fillRect(-.17, -.04, .3, .08); } if (l.x === 'apron') ell(c, '#c9b48a', .1, 0, .1, .2); if (l.x === 'num') { c.fillStyle = '#e9dfc6'; c.fillRect(-.14, -.09, .05, .18); c.fillRect(-.05, -.09, .05, .18); } if (l.x === 'check') { c.fillStyle = 'rgba(90,40,30,.45)'; c.fillRect(-.12, -.3, .05, .6); c.fillRect(.04, -.3, .05, .6); } if (l.x === 'cut') { ell(c, '#6d2119', .05, .2, .1, .07); limb(c, '#e9dfc6', .06, -.06, -.3, .1, -.22); } if (l.x === 'suit') { c.fillStyle = '#e0852f'; c.fillRect(-.16, -.31, .06, .62); c.fillStyle = '#3f474a'; c.fillRect(-.27, -.12, .12, .24); } if (l.x === 'school') { c.fillStyle = '#2f4763'; c.fillRect(-.3, -.17, .17, .34); }
  if (blood) { ell(c, '#5d211b', .12, .14, .08, .07); ell(c, '#5d211b', .33 + rc, -.2 + d, .05, .04); }
  ell(c, dk, .09, d * .3, .17, .16); ell(c, l.h, .03, d * .3, .17, .165); if (l.x === 'suit') { ell(c, '#f1d57a', .0, d * .3 - .05, .09, .05); ell(c, '#26343a', .19, d * .3, .06, .12); ell(c, '#7fa5ab', .21, d * .3 - .04, .025, .04); } else ell(c, sk, .2, d * .3, .07, .1); if (z.hit > 0) { c.globalAlpha = .55; ell(c, '#fff', .02, 0, .3, .38); c.globalAlpha = 1; }
}
const HELD = { bat: c => { limb(c, '#5d4126', .07, 0, 0, .3, 0); limb(c, '#b58a55', .11, .3, 0, .85, 0); }, broom: c => { limb(c, '#b08c4a', .06, -.3, 0, .95, 0); limb(c, '#8a7a3c', .2, .98, 0, 1.2, 0); }, cleaver: c => { limb(c, '#4a3220', .08, 0, 0, .16, 0); c.fillStyle = '#c9d2ce'; c.fillRect(.18, -.05, .36, .19); c.fillStyle = '#eef2ec'; c.fillRect(.18, .11, .36, .035); }, fist() { } };
function player(c, p, w) {
  const run = p.mv === 'run' ? 1.3 : p.mv === 'sneak' ? .6 : 1, sk = '#c99a72', sh = p.col || '#3f7a6c', cr = p.sneak ? .93 : 1; c.scale(cr, cr);
  let sw = p.swing > 0 ? 1 - p.swing / .22 : -1, ang = sw >= 0 ? -1.25 + sw * 2.4 : p.charge >= 0 ? -.35 - p.charge * 1.1 : .25, hx = .4, hy = .2;
  if (ART.survivor) return ART.survivor(c, p, w, run, ang);
  legs(c, '#3a3a44', p.mv === 'still' ? 0 : p.walk, run);
  if (p.pushT > .15) { limb(c, sh, .15, .02, -.24, .3, -.17); limb(c, sh, .15, .02, .24, .3, .17); limb(c, sk, .1, .3, -.17, .62, -.13); limb(c, sk, .1, .3, .17, .62, .13); }
  else { hx = Math.cos(ang * .7) * .46; hy = Math.sin(ang * .7) * .46 + .12; limb(c, sh, .15, .02, .24, hx * .6, hy * .6 + .1); limb(c, sk, .1, hx * .6, hy * .6 + .1, hx, hy); c.save(); c.translate(hx, hy); c.rotate(ang); HELD[w](c); c.restore(); ell(c, sk, hx, hy, .075, .075); limb(c, sh, .15, .02, -.24, .24, -.24); if (p.light) { limb(c, '#26282a', .1, .3, -.2, .5, -.18); ell(c, '#fff3c9', .52, -.18, .05, .07); } limb(c, sk, .1, .24, -.24, .34, -.2); }
  ell(c, 'rgba(0,0,0,.35)', -.03, 0, .27, .35); ell(c, '#c07a35', -.18, 0, .16, .22); ell(c, '#96592a', -.2, 0, .1, .15); ell(c, sh, .01, 0, .17, .31); if (p.radio) { c.fillStyle = '#2b2f30'; c.fillRect(-.3, -.14, .16, .28); limb(c, '#c9d2ce', .025, -.24, -.12, -.5, -.3); }
  ell(c, sk, .1, 0, .15, .15); ell(c, '#241d1a', .04, 0, .165, .165); ell(c, '#3a2f2a', .02, -.04, .08, .06); if (p.bit) ell(c, '#8a2c22', .02, .27, .06, .05);
}
window.ART = { bake, zombie, player, wires, hash, FLOOR, HELD, limb, more: {}, deco: null, face: [] };
})();
