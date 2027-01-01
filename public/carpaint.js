'use strict';
/* 🎨 the paint of a car, put on its own picture. Under 1000 = the old paints: the factory colour turned round by that many degrees. From 1001 = a real colour (COLS in server/vpaint.js):
   finds what the body is painted with (its strongest colour, or the greys of a white / silver / black car) and lays the new colour on, light and shade kept; glass, tyres and lamps stay.
   (part of game.js: the server puts this file back at its `//#part carpaint.js` line) Test tools/carpaint.test.js */
function hueRot(g, deg, spr) {   // spr: the car's picture, w_<key>_<side>   // rotate every pixel's hue (greys stay grey), like CSS hue-rotate; works on every phone
  if (deg >= 1000) return paintBody(g, deg, spr);
  const c = g.canvas, M = vpPix(spr, c.width, c.height), d = g.getImageData(0, 0, c.width, c.height), px = d.data, r = deg * Math.PI / 180, cs = Math.cos(r), sn = Math.sin(r);
  const m = [.213 + cs * .787 - sn * .213, .715 - cs * .715 - sn * .715, .072 - cs * .072 + sn * .928, .213 - cs * .213 + sn * .143, .715 + cs * .285 + sn * .14, .072 - cs * .072 - sn * .283, .213 - cs * .213 - sn * .787, .715 - cs * .715 + sn * .715, .072 + cs * .928 + sn * .072];
  for (let i = 0; i < px.length; i += 4) { if (!px[i + 3] || M && M[i + 3] < 128) continue; const R = px[i], G2 = px[i + 1], B2 = px[i + 2];
    px[i] = m[0] * R + m[1] * G2 + m[2] * B2; px[i + 1] = m[3] * R + m[4] * G2 + m[5] * B2; px[i + 2] = m[6] * R + m[7] * G2 + m[8] * B2; }
  g.putImageData(d, 0, 0);
}
// where the paint is, drawn with the picture itself (assets/bld/<name>_p.webp, tools/cut_new_art.py vehicles): red = body, green = its second colour. undefined = this ride has none, null = not in yet
const VP_NONE = /^w_m(?!ini|limo|claren)|^w_ufo/;
const vpMask = spr => { if (!/^w_\w+_[sfb]$/.test(spr || '') || VP_NONE.test(spr)) return; const src = `assets/bld/${spr}_p.webp?v=${VEH_V}`, im = svImg(src); return im || (SV_IMG.get(src).complete ? undefined : null); };
function vpPix(spr, w, h) { const im = vpMask(spr); if (!im) return null; const t = document.createElement('canvas'), q = t.getContext('2d'); t.width = w; t.height = h; q.imageSmoothingQuality = 'high'; q.drawImage(im, 0, 0, w, h); const d = q.getImageData(0, 0, w, h).data; t.width = 0; return d; }
const cpHex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
// what the body is painted with, where the picture alone would mislead: dark all over ('car': four wheels), or a small patch of strong colour on a dark bike
const CP_MODE = { escoot: 'dark', cub: 'dark', cafe: 'dark', cruiser: 'dark', suv: 'car', phantom: 'car', jag: 'car', limo: 'car', mlimo: 'car', sport: 'hue', dirt: 'hue', saleng: 'hue', etaen: 'hue' };
function paintBody(g, id, spr) {
  const q = G.vpaint?.cols?.find(c => c[0] === id); if (!q) return; const c = g.canvas, im = g.getImageData(0, 0, c.width, c.height); paintPx(im.data, cpHex(q[2]), c.width, CP_MODE[String(spr || '').slice(2, -2)], vpPix(spr, c.width, c.height)); g.putImageData(im, 0, 0);
}
const cpHue = (r, g, b, mx, d) => (mx === r ? (g - b) / d + 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60 % 360;
function paintPx(px, C, w0, mode, M) {   // M: the mask's pixels
  const H = new Float64Array(36), L = new Float64Array(26); let n = 0, x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1;
  for (let i = 0; i < px.length; i += 4) { if (px[i + 3] < 128) continue; const r = px[i], g = px[i + 1], b = px[i + 2], mx = Math.max(r, g, b), d = mx - Math.min(r, g, b), l = .3 * r + .59 * g + .11 * b, x = i / 4 % w0, y = i / 4 / w0 | 0; n++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    if (d > 45 && mx > 50) H[cpHue(r, g, b, mx, d) / 10 | 0]++; else if (d <= 45) L[l / 10 | 0]++; }
  let top = 0, bh = 0; for (let i = 0; i < 36; i++) { const s = H[i] + H[(i + 1) % 36] + H[(i + 35) % 36]; if (s > top) { top = s; bh = i * 10 + 5; } }
  const light = L.slice(13).reduce((a, b) => a + b, 0), hue = mode ? mode === 'hue' : top > n * .2 && top > light * .6, pale = !mode && !hue && light > n * .16;
  if (!n) return; const h0 = y1 - y0 + 1, sh = (x1 - x0 + 1) / h0, low = sh > 2 ? .68 : sh > 1.35 ? .56 : sh > .9 ? .76 : .6;   // a black car or bike: its tyres are as dark as the body, so the paint stops above them (car from the side, bike from the side, car's nose, bike's nose)
  // 🛞 a dark car (user ask 30 Dec: the sill stayed black): the paint goes right down, only round the wheels it stops. From the side: a disc over every spot that touches the road; from the front: the two lower corners
  const DC = mode === 'car', R = h0 * .25, at = []; if (DC && sh > 1.9) { let a = -1; for (let x = x0; x <= x1 + 1; x++) { let on = 0; for (let y = y1 - Math.max(1, h0 * .035 | 0); y <= y1; y++) on = on || x <= x1 && px[(y * w0 + x) * 4 + 3] > 128; if (on && a < 0) a = x; else if (!on && a >= 0) { if (x - a > h0 * .06) at.push((a + x - 1) / 2); a = -1; } } }
  const road = (x, y) => { if (!DC) return Math.max(0, Math.min(1, (low - (y - y0) / h0) / .07)); if (sh > 1.9) { let v = 1; for (const c of at) v = Math.min(v, Math.max(0, Math.hypot(x - c, y - (y1 - R * .9)) - R) / 1.5); return v; }
    const e = Math.abs((x - x0) / (x1 - x0) - .5); return Math.max(0, Math.min(1, ((e > .27 ? low : .93) - (y - y0) / h0) / .05)); };
  const W = new Float32Array(px.length / 4), ls = []; let lo = 0;   // how much of every pixel is body
  for (let i = 0, k = 0; i < px.length; i += 4, k++) { if (!px[i + 3]) continue; const r = px[i], g = px[i + 1], b = px[i + 2], mx = Math.max(r, g, b), d = mx - Math.min(r, g, b), l = .3 * r + .59 * g + .11 * b;
    if (M) W[k] = M[i + 3] * M[i] / 65025;
    else if (hue) { if (d < 18) continue; let a = Math.abs(cpHue(r, g, b, mx, d) - bh); if (a > 180) a = 360 - a; W[k] = Math.min(1, (d - 18) / 22) * Math.max(0, Math.min(1, (48 - a) / 16)); }
    else if (pale) W[k] = Math.max(0, Math.min(1, (l - 78) / 34)) * Math.max(0, Math.min(1, (62 - d) / 20));
    else W[k] = road(k % w0, k / w0 | 0) * Math.max(0, Math.min(1, (l - 20) / 16)) * Math.max(0, Math.min(1, (125 - l) / 25)) * Math.max(0, Math.min(1, (60 - d) / 20));
    if (W[k] > .6 && px[i + 3] > 128) ls.push(l); }
  if (!ls.length) return; ls.sort((a, b) => a - b); lo = ls[ls.length * (pale ? .6 : .62) | 0];
  for (let i = 0, k = 0; i < px.length; i += 4, k++) { const w = W[k]; if (!w) continue; const t = (.3 * px[i] + .59 * px[i + 1] + .11 * px[i + 2]) / lo;
    for (let j = 0; j < 3; j++) { const v = t <= 1 ? C[j] * (.22 + .78 * t) * (t < .5 ? .6 + .8 * t : 1) : C[j] + (255 - C[j]) * Math.min(.6, (t - 1) * .55); px[i + j] += (v - px[i + j]) * w; } }
}
