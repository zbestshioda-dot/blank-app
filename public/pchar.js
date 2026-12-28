'use strict';
// 🧍 pixel characters (CH_V stays in game.js) (part of game.js, split out 12 Dec: the server puts it back in place, see server/static.js)
// ---- pixel character (public/assets/pchar.webp, built by tools/build_pixel_chars.py)
// every frame has 4 layers: base (outline, skin, shoes) + shirt / pants / hair stored as grey shading and tinted per player
const CH_REF = 96;   // characters are scaled by this cell height (the cell itself grew to 120 for the new body's taller hats: tools/build_newchar.py)
let CH_ATLAS = null, chImg = null; const chWait = [], chCache = new Map();
// recoloured character frames: an LRU cache (a hit moves the frame to the back) big enough for a busy square, so frames are not rebuilt every frame
const IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || /Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1;
const CH_MAX = IOS ? 350 : 600;   // (~30 MB of small canvases; 1400 was too much for iPhones, which also cap all canvases together)
const chGet = k => { const c = chCache.get(k); if (c) { chCache.delete(k); chCache.set(k, c); } return c; };
const chPut = (k, c) => { chCache.set(k, c); while (chCache.size > CH_MAX) { const k0 = chCache.keys().next().value, o = chCache.get(k0); chCache.delete(k0); if (o && o !== c) o.width = o.height = 0; } return c; };   // (shrinking frees the pixels now: iPhones cap all canvases together)
const whenChars = fn => { if (chImg) fn(); else chWait.push(fn); };
// one small image per outfit sheet (public/assets/pchar/, tools/split_pchar.py), loaded the first time someone wears it:
// the old single atlas decoded to ~135 MB and iPhones reloaded the page
function chSheet(g) {
  let e = chSheets[g]; if (e) return e.ok ? e.im : null;
  e = chSheets[g] = { im: new Image(), ok: false }; e.im.onload = () => { e.ok = true; if (g === '_base' || g === 'f') chBoot(); }; e.im.onerror = () => setTimeout(() => { delete chSheets[g]; if (!chImg && (g === '_base' || g === 'f')) chSheet(g); }, chImg ? 5000 : 2000);   // (the first two are what the loading screen waits for: asked again at once)
 
  e.im.src = `assets/pchar/${g}.webp?v=${CH_V}`; return null;
}
// where a frame lives: { img, y } once its sheet is loaded, else null (and the sheet starts loading)
// 🖼️ people in windows (shop, wardrobe, Life Book, contacts) only stand and look at you: while chStill(…) paints, an outfit nobody near you wears comes from its
// one-picture sheet pchar/s/ (11 KB, 1/16 of the memory; tools/cut_book.py) instead of the whole walking sheet
let CH_STILL = 0; const chStill = fn => { CH_STILL++; try { return fn(); } finally { CH_STILL--; } };
function chSrc(frame) { const a = CH_ATLAS?.at[frame]; if (!a) return null;
  if (CH_STILL && frame.endsWith(':down0') && a[0] !== 'f' && !chSheets[a[0]]?.ok && CH_ATLAS.nwS.has(a[0])) { const im = chSheet('s/' + a[0]); return im ? { img: im, y: 0 } : null; }
  const im = chSheet(a[0]); return im ? { img: im, y: a[1] * CH_ATLAS.h } : null; }
function chBoot() { if (chImg || !chSheets._base?.ok || !chSheets.f?.ok) return; chImg = chSheets._base.im; chWait.splice(0).forEach(f => f()); }
const CH_FR = ['down0','down1','down2','up0','up1','left0','left1','left2']; CH_FR.push(...CH_FR.map(f => 'r' + f));   // 🙌 r… = arms raised (carrying on the head)
getJson(`assets/pchar/index.json?v=${CH_V}`).then(j => { ['barista','sharkhood','cyber317','vampire','sakurasam','dragonemp','skater','denim','bball','kstreet','rockstar','harajuku','elf','viking','witch','starmage','windgod','darkknight','mchef','fireman','flightatt','captain','idol','astronaut','duckhood','froghood','capyhood','penghood','foxhood','unihood','hanbok','autumnkim','pirate','pharaoh','gala','royalking'].forEach(id => ['', 'f'].forEach(pf => CH_FR.forEach((fn, ri) => { j.at[`${pf}${id}:${fn}`] = [pf + id, ri]; }))); for (const [k, v] of Object.entries(j.at)) if (v[0] === 'ssummer') j.at[k.replace('ssummer', 'klun')] = ['klun', v[1]]; if (j.fp) j.fp.klun = j.fp.ssummer; if (j.nw) j.nw.push('klun');   /* 🌊 พี่คลื่น's own clothes (tools/klun_outfit.py): the summer shirt's frames */ CH_ATLAS = { ...j, rows: j.at, canvas: [j.w, j.h], nwS: new Set(j.nw || []) }; late(() => { chSheet('_base'); chSheet('f'); }); });
const DEFAULT_LOOK = { hair: 'brown', shirt: 'white', pants: 'gray' };
// starter colours are known before login (the creator screen); everything else comes from the server
const STARTER_COLORS = { shirt: { white: '#ffffff', blue: '#5aa0e0', green: '#7cc06a', red: '#e0645a' }, hair: { brown: '#6e4528' }, pants: { gray: '#bdbdbd' } };
const lookColor = (cat, id) => typeof id === 'string' && id[0] === '#' ? id : G?.looks?.[cat]?.[id]?.color || STARTER_COLORS[cat][id] || STARTER_COLORS[cat][Object.keys(STARTER_COLORS[cat])[0]];
// 😴 whole characters with a face of their own (server/yeargift.js): their eyes shut too. [skin row to copy from, boxes to wipe [x, y, w, h], lids [x, y]] in cell pixels; ajdang wears dark glasses
const OWN_SHUT = { 'mnew:down0': [71, [[46, 65, 8, 1], [46, 66, 12, 5], [73, 65, 8, 1], [69, 66, 12, 5]], [[51, 68], [75, 68]]], 'mnew:left0': [71, [[42, 65, 13, 5]], [[48, 68]]], 'jhong:down0': [63, [[46, 64, 12, 6], [69, 64, 12, 6]], [[51, 67], [75, 67]]], 'jhong:left0': [63, [[43, 64, 12, 6]], [[49, 67]]] };
function ownShut(g, c, frame) {
  const o = OWN_SHUT[frame.replace(/^f(?=mnew|jhong)/, '')]; if (!o) return; g.imageSmoothingEnabled = false; for (const [x, y, w, h] of o[1]) g.drawImage(c, x, o[0], w, 1, x, y, w, h);
  g.fillStyle = '#3a1c22'; for (const [x, y] of o[2]) for (let i = -5; i <= 5; i++) g.fillRect(x + i, y + (Math.abs(i) > 4 ? -1 : Math.abs(i) > 2 ? 0 : 1), 1, Math.abs(i) > 4 ? 1 : 2);
}
// one tinted frame, cached per (frame, colours)
function charFrame(frame, lk) {
  const key = `${frame}|${lk.shirt}|${lk.pants}|${lk.hair}|${lk.face || ''}|${lk.skin || ''}|${lk.hs || ''}|${lk.shut || ''}`; let c = chGet(key); if (c) return c;
  const { w, h } = CH_ATLAS, real = chSrc(frame), S = real || chSrc(frame.split(':').pop()); if (!S) return null;
  const sy = S.y, src = S.img, bx = 0;
  c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  g.drawImage(src, bx, sy, w, h, 0, 0, w, h);
  const fa = CH_ATLAS.at[frame] || CH_ATLAS.at[frame.split(':').pop()], fp = fa && CH_ATLAS.fp?.[fa[0]]?.[fa[1]];
  const sk = fa && CH_ATLAS.nwS?.has(fa[0]) && src.width >= w * 7;   // new body with its skin mask (col 6): skin, blush and hair shadow are done here, in layer order
  if (sk) skinRamp(g, src, sy, lk.skin);
  const hl = hairLayer(src, sy, fa, lk.hs); let faceOk = !!hl;   // 💇 the sheet's own hair (col 3) or the style the player picked
  if (fp) faceOk = drawFace(g, src, sy, fp, fa[1], lk.face, sk ? lk.skin || 'warm' : null, hl, lk.shut) && faceOk;   // 😊 under the clothes and hair: a fringe falls over the eyes
  const tmp = document.createElement('canvas'); tmp.width = w; tmp.height = h; const t = tmp.getContext('2d');
  [['shirt', 1], ['pants', 2], ['hair', 3]].forEach(([cat, col]) => {
    const L = col === 3 && hl ? [hl, 0, 0] : [src, bx + col * w, sy];
    t.globalCompositeOperation = 'source-over'; t.clearRect(0, 0, w, h);
    t.drawImage(L[0], L[1], L[2], w, h, 0, 0, w, h);
    t.globalCompositeOperation = 'multiply'; t.fillStyle = lookColor(cat, lk[cat]); t.fillRect(0, 0, w, h);
    t.globalCompositeOperation = 'destination-in'; t.drawImage(L[0], L[1], L[2], w, h, 0, 0, w, h);
    g.drawImage(tmp, 0, 0);
  });
  if (lk.shut) ownShut(g, c, frame);
  if (sk) { dropSpecks(g, w, h, 5); outline1(g, w, h); }   // (a hair strand cut off by a mask leaves a loose dot: gone before the outline)   // ✏️ new body: a full 1-px dark outline round the finished figure (hair style, hat and all; user 20 Dec)
  if (real && faceOk) chPut(key, c);   // (a stand-in while the outfit sheet loads is not kept; chSrc makes a new object each call, so compare by 'was it found')
  return c;
}
// 😊 face styles (tools/build_faces.py): one 48px cell per face, front + side; drawn at the frame's face box, minus the
// sheet's 6th column (fringe, hat brim, glasses that sit over the face)
const FACE_IMG = {}, FACE_N = 25, FACE_CELL = [[52, 48], [41, 39]], FACE_FIT = [[0.25, 3.5, 1.0, 1.15], [-3.662, 6.028, 0.928, 0.928]];   // (public/assets/newchar/fit.json face front/side)
function faceImg(v) { let e = FACE_IMG[v]; if (!e) { e = FACE_IMG[v] = { im: new Image(), ok: false }; e.im.onload = () => { e.ok = true; }; e.im.src = `assets/newchar/faces_${v}.webp?v=${CH_V}`; } return e.ok ? e.im : null; }
const faceIdx = id => { const n = parseInt(String(id || '').replace(/\D/g, ''), 10); return n >= 0 && n < FACE_N ? n : 0; };
// 🎨 skin tones on the new body: the skin mask (col 6) says how much of each pixel is skin; its light → a 3-step warm ramp (shadow, mid, light)
const SKIN_RAMP = { fair: [[205, 140, 120], [247, 205, 176], [255, 230, 210]], light: [[196, 124, 92], [242, 185, 141], [253, 212, 176]], brown: [[122, 62, 40], [185, 112, 63], [216, 150, 100]], dark: [[72, 36, 32], [127, 74, 43], [164, 108, 72]] };
const BLUSH_COL = { warm: '#f39a8e', fair: '#f4a0a0', light: '#ec8f7c', brown: '#c8604a', dark: '#a8425a' };   // terracotta / berry on dark skin: pink would glow
function skinRamp(g, src, sy, tone) {
  const R = SKIN_RAMP[tone]; if (!R) return;
  const { w, h } = CH_ATLAS, m = document.createElement('canvas'); m.width = w; m.height = h; const mc = m.getContext('2d', { willReadFrequently: true });
  mc.drawImage(src, 6 * w, sy, w, h, 0, 0, w, h); const md = mc.getImageData(0, 0, w, h).data;
  const im = g.getImageData(0, 0, w, h), d = im.data, L0 = SKIN_NEW[0] * .3 + SKIN_NEW[1] * .55 + SKIN_NEW[2] * .15;
  for (let i = 0; i < d.length; i += 4) {
    const a = md[i + 3] / 255; if (!a || !d[i + 3]) continue;
    const l = (d[i] * .3 + d[i + 1] * .55 + d[i + 2] * .15) / L0, A = l < 1 ? R[0] : R[2], B = R[1], t = l < 1 ? Math.max(0, Math.min(1, (l - .55) / .45)) : Math.max(0, 1 - (l - 1) / .1);
    for (let c = 0; c < 3; c++) { const v = A[c] + (B[c] - A[c]) * t, n = l < .55 ? v * l / .55 : v; d[i + c] = d[i + c] + (n - d[i + c]) * a; }
  }
  g.putImageData(im, 0, 0);
}
// 💇 hair styles (tools/build_hairs.py → assets/pchar/hairs.webp: one column per style, 8 frames, drawn on the plain body)
let HAIRS = null; const hairsImg = new Image();
getJson(`assets/pchar/hairs.json?v=${CH_V}`).then(j => { hairsImg.onload = () => { HAIRS = j; }; lateImg(hairsImg, `assets/pchar/hairs.webp?v=${CH_V}`); }).catch(() => { });
// 🙌 arms up: the sheets cut the hair away under the arms and under the neck between them, so long hair lost a piece of the back (player report, 28 Dec):
// between the shoulders (from behind) and below the shoulder (from the side) the hair is let through as in the same frame with the arms down. [x, y, w, h] in cell pixels
const HAIR_UP = r => r > 10 && r < 13 ? [49, 0, 29, 120] : r > 12 && r < 16 ? [0, 87, 126, 33] : null;
function hairCol(g, src, sy, r, col) {   // one column of the sheet for this frame, its hole filled from the arms-down frame
  const { w, h } = CH_ATLAS, u = HAIR_UP(r); g.drawImage(src, col * w, sy, w, h, 0, 0, w, h);
  if (u) { const y0 = sy - 8 * h; g.clearRect(...u); g.drawImage(src, col * w + u[0], y0 + u[1], u[2], u[3], ...u); }
}
function hairLayer(src, sy, fa, hs) {   // a canvas with this frame's grey hair, or null while the styles are loading
  const { w, h } = CH_ATLAS, own = fa && CH_ATLAS.hs?.[fa[0]], r = own ? fa[1] : 0;
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  if (hs === 'bald' && src.width >= w * 8) return c;   // 🛍️ shop previews: the outfit on a bald head
  if (!hs || !own || hs === own || src.width < w * 8) { hairCol(g, src, sy, r, 3); return c; }   // (old sheets have no col 7: their own hair)
  if (!HAIRS) return null; const i = HAIRS.styles.indexOf(hs); if (i < 0) { hairCol(g, src, sy, r, 3); return c; }
  const ref = r % 8 === 3 || r % 8 === 4 ? r - 3 : r, a = CH_ATLAS.fp?.[fa[0]]?.[ref], b = HAIRS.fp[hs]?.[ref];   // (back frames have no face box: the front's)
  const dx = a && b ? Math.round(a[0] - b[0]) : 0, dy = a && b ? Math.round(a[1] - b[1]) : 0;
  g.drawImage(hairsImg, i * w, r * h, w, h, dx, dy, w, h);
  const m = document.createElement('canvas'); m.width = w; m.height = h; hairCol(m.getContext('2d'), src, sy, r, 7);
  g.globalCompositeOperation = 'destination-in'; g.drawImage(m, 0, 0);   // only where hair may show (not under a hat, hood, glasses)
  return c;
}
function dropSpecks(g, w, h, max) {   // clear loose solid bits under max pixels (8 neighbours; faint pixels don't join them)
  const im = g.getImageData(0, 0, w, h), d = im.data, seen = new Uint8Array(w * h), st = [], part = [];
  for (let i = 0; i < w * h; i++) { if (seen[i] || d[i * 4 + 3] < 100) continue; seen[i] = 1; st.push(i); part.length = 0;
    while (st.length) { const j = st.pop(); part.push(j); const x = j % w, y = (j / w) | 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue; const q = yy * w + xx; if (!seen[q] && d[q * 4 + 3] >= 100) { seen[q] = 1; st.push(q); } } }
    if (part.length < max) for (const j of part) d[j * 4 + 3] = 0; }
  g.putImageData(im, 0, 0);
}
function outline1(g, w, h) {   // every see-through pixel touching the figure (8 neighbours) turns dark brown
  const im = g.getImageData(0, 0, w, h), d = im.data, op = new Uint8Array(w * h);
  for (let j = 0; j < w * h; j++) op[j] = d[j * 4 + 3] > 100 ? 1 : 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const j = y * w + x; if (op[j]) continue; let n = 0;
    for (let dy = -1; dy <= 1 && !n; dy++) { const yy = y + dy; if (yy < 0 || yy >= h) continue; for (let dx = -1; dx <= 1; dx++) { const xx = x + dx; if (xx >= 0 && xx < w && op[yy * w + xx]) { n = 1; break; } } }
    if (n) { const i = j * 4; d[i] = 42; d[i + 1] = 28; d[i + 2] = 30; d[i + 3] = 255; }
  }
  g.putImageData(im, 0, 0);
}
function drawFace(g, src, sy, fp, row, id, tone, hl, shut) {
  const im = faceImg(row % 8 >= 5 ? 'side' : 'front'); if (!im) return false;
  const [x, y, w, h] = fp, W = CH_ATLAS.w, H = CH_ATLAS.h, t = document.createElement('canvas'); t.width = W; t.height = H; const c = t.getContext('2d');
  c.imageSmoothingEnabled = false;
  const [dx, dy, kx, ky] = FACE_FIT[row % 8 >= 5 ? 1 : 0], hw = w / kx, hh = h / ky;   // round clip = the head (the face box is a bit bigger): nothing past the chin or forehead
  c.beginPath(); c.ellipse(x + w / 2 - dx * hw / 48, y + h / 2 - dy * hh / 48 + hh * .03, hw * .45, hh * .5, 0, 0, 7); c.clip();
  const [cw, ch] = FACE_CELL[row % 8 >= 5 ? 1 : 0];   // 1:1 at whole pixels (cells are made at the face box's size): as crisp as the body
  const fx = Math.round(x + (w - cw) / 2), fy = Math.round(y + (h - ch) / 2), fi = faceIdx(id) * cw;
  if (tone && im.height >= ch * 2) {   // layer order: blush (row 2, tinted, see-through) → hair shadow → eyes, brows, mouth
    const b = document.createElement('canvas'); b.width = cw; b.height = ch; const bc = b.getContext('2d');
    bc.drawImage(im, fi, ch, cw, ch, 0, 0, cw, ch); bc.globalCompositeOperation = 'source-in'; bc.fillStyle = BLUSH_COL[tone] || BLUSH_COL.warm; bc.fillRect(0, 0, cw, ch);
    c.globalAlpha = .35; c.drawImage(b, fx, fy); c.globalAlpha = 1;
    const s = document.createElement('canvas'); s.width = W; s.height = H; const sc = s.getContext('2d');   // hair shadow: the hair moved down a little, dark purple, only on skin, never on the hair itself
    sc.drawImage(hl || src, hl ? 0 : 3 * W, hl ? 0 : sy, W, H, 0, 2, W, H); sc.globalCompositeOperation = 'source-in'; sc.fillStyle = '#3c2440'; sc.fillRect(0, 0, W, H);
    sc.globalCompositeOperation = 'destination-in'; sc.drawImage(src, 6 * W, sy, W, H, 0, 0, W, H);
    sc.globalCompositeOperation = 'destination-out'; sc.drawImage(hl || src, hl ? 0 : 3 * W, hl ? 0 : sy, W, H, 0, 0, W, H);
    c.globalAlpha = .2; c.drawImage(s, 0, 0); c.globalAlpha = 1;
  }
  if (shut) { const e = document.createElement('canvas'); e.width = cw; e.height = ch; e.getContext('2d').drawImage(im, fi, 0, cw, ch, 0, 0, cw, ch); shutEyes(e); c.drawImage(e, fx, fy); }   // 😴 sitpose.js
  else c.drawImage(im, fi, 0, cw, ch, fx, fy, cw, ch);
  c.globalCompositeOperation = 'destination-out'; c.drawImage(src, 5 * W, sy, W, H, 0, 0, W, H);
  g.drawImage(t, 0, 0); return true;
}
faceImg('front'); faceImg('side');
// one recoloured layer (hair) of a frame on its own canvas
function charLayer(frame, col, cat, lk) {
  const { w, h } = CH_ATLAS, S = chSrc(frame) || chSrc(frame.split(':').pop());
  const c = document.createElement('canvas'); c.width = w; c.height = h; const t = c.getContext('2d'); if (!S) return c;
  t.drawImage(S.img, col * w, S.y, w, h, 0, 0, w, h);
  t.globalCompositeOperation = 'multiply'; t.fillStyle = lookColor(cat, lk[cat]); t.fillRect(0, 0, w, h);
  t.globalCompositeOperation = 'destination-in'; t.drawImage(S.img, col * w, S.y, w, h, 0, 0, w, h);
  return c;
}
// women wearing an outfit that only exists as a men's sheet: her own head on the outfit's body ('head'), or her hair showing
// under the outfit's hat ('hair'); hoods, masks and helmets that cover everything keep the outfit as drawn
const FEM_HEAD = { coat: 'head', office: 'head', merchant: 'head', thai: 'head', tuxedo: 'head', hoodie: 'head', pajama: 'head', tracksuit: 'head',
  chef: 'hair', farmer: 'hair', fisher: 'hair', rider: 'hair', cowboy: 'hair', magician: 'hair', beggar: 'hair', pilot: 'hair', devil: 'hair' };
const FEM_NECK = 76, FEM_HAT = 54;   // atlas rows: where her head ends / where her hair may show below a hat
function femOutfitFrame(sheet, step, lk) {
  const key = `F|${sheet}|${step}|${lk.shirt}|${lk.pants}|${lk.hair}`; let c = chGet(key); if (c) return c;
  const { w, h } = CH_ATLAS, body = charFrame(sheet + ':' + step, lk), mode = FEM_HEAD[sheet];
  c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  if (mode === 'head') {
    g.drawImage(body, 0, FEM_NECK, w, h - FEM_NECK, 0, FEM_NECK, w, h - FEM_NECK);
    g.drawImage(charFrame('f:' + step, lk), 0, 0, w, FEM_NECK, 0, 0, w, FEM_NECK);
    g.drawImage(charLayer('f:' + step, 3, 'hair', lk), 0, FEM_NECK, w, h - FEM_NECK, 0, FEM_NECK, w, h - FEM_NECK);
  } else {
    g.drawImage(body, 0, 0);
    g.drawImage(charLayer('f:' + step, 3, 'hair', lk), 0, FEM_HAT, w, h - FEM_HAT, 0, FEM_HAT, w, h - FEM_HAT);
  }
  return chPut(key, c);
}
// draw one character with its feet at (fx, fy), k = scale per sprite pixel; view = front | side | back; step = walk step 0-3; faceLeft for the side view
const OUTFIT_SHEET = { rancher: 'farmer', bartender: 'tuxedo', templeboy: 'scout', teacher: 'scout', undertaker: 'tuxedo', mechanic: 'tracksuit', thug: 'hoodie', photographer: 'student', detective: 'detective', courier: 'rider', cashier: 'merchant', doctor: 'doctor', police: 'police', farmer: 'farmer', chef: 'chef', merchant: 'merchant', office: 'office', fisher: 'fisher', fishing: 'fisher', rider: 'rider', beggar: 'beggar', monk: 'monk', lotto: 'lotto', bus99: 'bus99', brahmin: 'brahmin', hooded: 'hooded', shamanb: 'shamanb', thief: 'thief',
  pajama: 'pajama', tracksuit: 'tracksuit', hoodie: 'hoodie', cowboy: 'cowboy', devil: 'devil', pilot: 'pilot', magician: 'magician', thai: 'thai', tuxedo: 'tuxedo', admin: 'admin',
  student: 'student', scout: 'scout', songkran: 'songkran', lanna: 'lanna', phasin: 'phasin', muaythai: 'muaythai', bunny: 'bunny', chinese: 'chinese', lukthung: 'lukthung', chakri: 'chakri', angel: 'angel', santa: 'santa', mnew: 'mnew', ajdang: 'ajdang', jhong: 'jhong',
  ssummer: 'ssummer', klun: 'klun', frograin: 'frograin', sautumn: 'sautumn', swinter: 'swinter', kidstripe: 'kidstripe', kinder: 'kinder',
  tigerpj: 'tigerpj', pigpj: 'pigpj', alien: 'alien', alien2: 'alien2', reaper: 'reaper', smilemask: 'smilemask', bearkid: 'bearkid', redcoat: 'redcoat', sailor: 'sailor', mintkid: 'mintkid', photog: 'photog', scrubs: 'scrubs', raincoat: 'raincoat', explorer: 'explorer', catsuit: 'catsuit', chicken: 'chicken', surf: 'surf', hiphop: 'hiphop', thairoyal: 'thairoyal', martial: 'martial', knight: 'knight', fortune: 'fortune', dino: 'dino', tanktop: 'tanktop', bear: 'bear', panda: 'panda', cathood: 'cathood', kitsune: 'kitsune', barista: 'barista', sharkhood: 'sharkhood', cyber317: 'cyber317', vampire: 'vampire', sakurasam: 'sakurasam', dragonemp: 'dragonemp', skater: 'skater', denim: 'denim', bball: 'bball', kstreet: 'kstreet', rockstar: 'rockstar', harajuku: 'harajuku', elf: 'elf', viking: 'viking', witch: 'witch', starmage: 'starmage', windgod: 'windgod', darkknight: 'darkknight', mchef: 'mchef', fireman: 'fireman', flightatt: 'flightatt', captain: 'captain', idol: 'idol', astronaut: 'astronaut', duckhood: 'duckhood', froghood: 'froghood', capyhood: 'capyhood', penghood: 'penghood', foxhood: 'foxhood', unihood: 'unihood', hanbok: 'hanbok', autumnkim: 'autumnkim', pirate: 'pirate', pharaoh: 'pharaoh', gala: 'gala', royalking: 'royalking', swim: 'swim', maid: 'maid', coat: 'coat', racer: 'racer', winter: 'winter', loykrathong: 'loykrathong', wedding: 'wedding', passdec: 'passdec' };   // women's versions are the 'f' + name sheets
const ofName = o => o ? (me?.gender === 'f' && o.nf ? o.nf : o.name) : '';
// 🎨 furniture grade by comfort ⭐ (same 5 colours as pet/fish rarity)
const FGRADE = ['', 'ธรรมดา', 'ดี', 'ดีมาก', 'หรู', 'หรูหรา'];
// 👗 outfit rarity by price (💎 outfits are epic/legendary)
const ofGrade = o => o.rar ? o.rar : !o.price && !o.gems ? 3 : o.gems ? (o.gems >= 250 ? 5 : 4) : o.price >= 250000 ? 5 : o.price >= 150000 ? 4 : o.price >= 100000 ? 3 : o.price >= 50000 ? 2 : 1;
const furnGrade = f => { const c = f.comfort || 0; return c >= 6 ? 5 : c >= 4 ? 4 : c >= 2 ? 3 : c >= 1 ? 2 : 1; };
const WALK = { front: ['down0', 'down1', 'down0', 'down2'], back: ['up0', 'up1', 'up0', 'up1'], side: ['left0', 'left1', 'left0', 'left2'] };
// admin cloak aura: a pulsing dark-violet glow behind the body, sparks orbiting around it (front half drawn over the sprite)
// 👽 the aliens fire light out of their eyes for a moment every few seconds: down at the camera from the front, ahead from the side
function eyeBeams(px, py, H, t, sx, hue) {
  const c = t % 4200; if (c > 1500) return; const a = Math.sin(c / 1500 * Math.PI), ey = py - H * .63, L = TS * 3.2;
  const eyes = sx ? [[px + sx * H * .17, ey]] : [[px - H * .16, ey], [px + H * .15, ey]];
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const [x, y] of eyes) {
    const x2 = x + sx * L, y2 = y + (sx ? TS * .25 : L), g = ctx.createLinearGradient(x, y, x2, y2);
    g.addColorStop(0, `hsla(${hue},100%,85%,${.95 * a})`); g.addColorStop(.4, `hsla(${hue},100%,60%,${.55 * a})`); g.addColorStop(1, `hsla(${hue},100%,50%,0)`);
    const w = H * .05, nx = sx ? 0 : 1, ny = sx ? 1 : 0;   // the beam widens as it goes
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - nx * w * .4, y - ny * w * .4); ctx.lineTo(x2 - nx * w * 3, y2 - ny * w * 3); ctx.lineTo(x2 + nx * w * 3, y2 + ny * w * 3); ctx.lineTo(x + nx * w * .4, y + ny * w * .4); ctx.fill();
    const r = ctx.createRadialGradient(x, y, 0, x, y, H * .12); r.addColorStop(0, `hsla(${hue},100%,92%,${a})`); r.addColorStop(1, `hsla(${hue},100%,60%,0)`);
    ctx.fillStyle = r; ctx.beginPath(); ctx.arc(x, y, H * .12, 0, 7); ctx.fill();
  }
  ctx.restore();
}
// ❄️ a few flakes drifting down around the player (no state: worked out from the clock)
function winterSnow(px, py, H, t, seed) {
  ctx.save(); ctx.fillStyle = '#fff';
  for (let i = 0; i < 12; i++) { const ph = (t / 2400 + i * .113 + (seed % 7) * .07) % 1, a = Math.sin(ph * Math.PI);
    const x = px + Math.sin(i * 12.9 + seed) * TS * .6 + Math.sin(t / 650 + i * 2.1) * TS * .07, y = py - H * 1.2 + ph * H * 1.15, r = TS * (.035 + (i % 3) * .015);
    ctx.globalAlpha = a * .9; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); }
  ctx.restore();
}
// the light an outfit gives off = drawAura's colour (undefined: none). admin cloak: violet · golden Thai outfit: gold · angel / fairy outfit: white-gold / pink
const OF_AURA = { admin: false, cyber317: false, darkknight: false, astronaut: false, thai: true, dragonemp: true, pharaoh: true, royalking: true, angel: 'angel', windgod: 'angel', kitsune: 'fox', sakurasam: 'fox', idol: 'fox', unihood: 'fox', reaper: 'reaper', alien: 'alien', alien2: 'alien2' };
const auraOf = p => { const a = OF_AURA[p.of]; return a === 'angel' && p.g === 'f' ? 'fairy' : a; };
function drawAura(px, py, H, t, front, gold, w = 3) {   // w: the places it has (fxplace.js): 1 the ring at the feet, 2 round the body
  const fox = gold === 'fox', reap = gold === 'reaper', al = gold === 'alien' ? 112 : gold === 'alien2' ? 282 : null; if (fox || reap || al != null) gold = false;   // 👽 aliens glow in their own colour (al = hue)   // 💀 reaper: a blood-red glow, red embers and dark red smoke   // 🦊 nine-tail fox: a pink glow, pink sparks and pink smoke puffs
  const cy = py - H * .45, angel = gold === 'angel', fairy = gold === 'fairy', soft = angel || fairy;   // 😇 angel: white-gold light, halo and falling feathers · 🧚 fairy: pink-lilac glitter
  ctx.save();
  if (!front) {
    const pul = 1 + Math.sin(t / 380) * .08, r = H * .62 * pul, g = ctx.createRadialGradient(px, cy, H * .08, px, cy, r);
    if (angel) { g.addColorStop(0, 'rgba(255,252,230,.7)'); g.addColorStop(.55, 'rgba(255,236,170,.34)'); g.addColorStop(1, 'rgba(255,220,120,0)'); }
    else if (fairy) { g.addColorStop(0, 'rgba(255,214,242,.7)'); g.addColorStop(.55, 'rgba(238,160,255,.34)'); g.addColorStop(1, 'rgba(200,100,255,0)'); }
    else if (gold) { g.addColorStop(0, 'rgba(255,236,150,.7)'); g.addColorStop(.55, 'rgba(255,190,50,.38)'); g.addColorStop(1, 'rgba(200,120,0,0)'); }
    else if (al != null) { g.addColorStop(0, `hsla(${al},100%,72%,.7)`); g.addColorStop(.55, `hsla(${al},95%,55%,.38)`); g.addColorStop(1, `hsla(${al},90%,40%,0)`); }
    else if (reap) { g.addColorStop(0, 'rgba(255,90,70,.75)'); g.addColorStop(.55, 'rgba(220,20,30,.45)'); g.addColorStop(1, 'rgba(120,0,0,0)'); }
    else if (fox) { g.addColorStop(0, 'rgba(255,190,232,.6)'); g.addColorStop(.55, 'rgba(255,120,200,.32)'); g.addColorStop(1, 'rgba(255,90,180,0)'); }
    else { g.addColorStop(0, 'rgba(200,130,255,.75)'); g.addColorStop(.55, 'rgba(130,50,235,.42)'); g.addColorStop(1, 'rgba(60,0,120,0)'); }
    if (w & 2) { ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(px, cy, r * .78, r, 0, 0, 7); ctx.fill(); }
    ctx.strokeStyle = angel ? `rgba(255,248,200,${.45 + Math.sin(t / 300) * .2})` : fairy ? `rgba(255,190,240,${.45 + Math.sin(t / 300) * .2})` : gold ? `rgba(255,220,120,${.4 + Math.sin(t / 300) * .2})` : reap ? `rgba(255,60,50,${.5 + Math.sin(t / 300) * .2})` : al != null ? `hsla(${al},100%,65%,${.5 + Math.sin(t / 300) * .2})` : fox ? `rgba(255,170,225,${.4 + Math.sin(t / 300) * .2})` : `rgba(214,170,255,${.35 + Math.sin(t / 300) * .2})`; ctx.lineWidth = 2;
    if (w & 1) { ctx.beginPath(); ctx.ellipse(px, py - 2, H * .36 * pul, H * .11 * pul, 0, 0, 7); ctx.stroke(); }
  }
  if (!(w & 2)) return ctx.restore();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 9; i++) {
    const a = t / 900 + i * Math.PI * 2 / 9, z = Math.sin(a);
    if ((z > 0) !== front) continue;
    const rise = ((t / 1600 + i * .37) % 1), x = px + Math.cos(a) * H * .38, y = py - H * (.08 + rise * .85), s = (1.6 + z * .8) * (1 - rise * .5) * H / 60;
    ctx.fillStyle = `hsla(${angel ? 46 + i * 3 : fairy ? 300 + i * 8 : gold ? 42 + i * 2 : reap ? (i * 4) % 20 : al != null ? al + i * 3 : fox ? 320 + i * 4 : 270 + i * 9},100%,${(soft ? 82 : 70) + z * 8}%,${.85 * (1 - rise)})`;
    ctx.beginPath(); ctx.arc(x, y, Math.max(1.5, s * 2.2), 0, 7); ctx.fill();
  }
  if (front && angel) {                                                          // a glowing halo over the head and a few feathers drifting down
    const hy = py - H * 1.02 + Math.sin(t / 700) * H * .02;
    const hw = Math.round(H * .4), hh = Math.round(H * .12), pad = Math.ceil(H * .3);
    const hc = glowGet('halo', hw, hh, pad, g => { g.strokeStyle = 'rgb(255,240,170)'; g.lineWidth = Math.max(2, H * .05); g.shadowColor = '#ffe9a0'; g.shadowBlur = H * .25; g.beginPath(); g.ellipse(hw / 2, hh / 2, hw / 2, hh / 2, 0, 0, 7); g.stroke(); });
    ctx.globalAlpha = .8 + Math.sin(t / 250) * .15; ctx.drawImage(hc, px - hw / 2 - pad, hy - hh / 2 - pad, hw + pad * 2, hh + pad * 2); ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(255,255,255,.9)';
    for (let i = 0; i < 5; i++) { const f = (t / 3200 + i * .21) % 1, fx = px + Math.sin(t / 900 + i * 2) * H * .4 + (i - 2) * H * .1, fy = py - H * (.95 - f * .9);
      ctx.save(); ctx.translate(fx, fy); ctx.rotate(Math.sin(t / 500 + i) * .8); ctx.globalAlpha = .85 * (1 - f); ctx.beginPath(); ctx.ellipse(0, 0, Math.max(1, H * .025), Math.max(2, H * .06), 0, 0, 7); ctx.fill(); ctx.restore(); }
  }
  if (fox || reap) {                                                             // 🦊 pink smoke (💀 dark red for the reaper): soft puffs curling up from the feet, swelling and fading
    ctx.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 8; i++) {
      const u = (t / 2600 + i / 8) % 1, side = i % 2 ? 1 : -1; if ((i % 4 < 2) !== front) continue;   // half behind the body, half in front
      const x = px + side * H * (.18 + u * .22) + Math.sin(t / 700 + i * 1.7) * H * .06, y = py - H * (.02 + u * .8), r = H * (.07 + u * .16);
      ctx.fillStyle = reap ? `rgba(${150 + (i * 13) % 60},10,20,${(front ? .3 : .45) * Math.sin(u * Math.PI)})` : `rgba(255,${150 + (i * 13) % 60},${215 + (i * 7) % 30},${(front ? .3 : .42) * Math.sin(u * Math.PI)})`;
      ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.arc(x + r * .6, y - r * .3, r * .7, 0, 7); ctx.arc(x - r * .55, y - r * .2, r * .6, 0, 7); ctx.fill();
    }
  }
  if (front && fairy) {                                                          // twinkling stars around her
    for (let i = 0; i < 6; i++) { const a = t / 1100 + i * 1.05, tw = .5 + .5 * Math.sin(t / 220 + i * 2), x = px + Math.cos(a) * H * .45, y = py - H * (.25 + (i % 3) * .28) + Math.sin(a * 1.3) * H * .06, r = Math.max(1.5, H * .04) * (.6 + tw * .8);
      ctx.fillStyle = `rgba(255,${i % 2 ? 235 : 200},255,${.5 + tw * .5})`; ctx.fillRect(x - r * .3, y - r, r * .6, r * 2); ctx.fillRect(x - r, y - r * .3, r * 2, r * .6); }
  }
  ctx.restore();
}
