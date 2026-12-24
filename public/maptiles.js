'use strict';
// 🗺️ map readability, atlas + tiles (AV stays in game.js) (part of game.js, split out 12 Dec: the server puts it back in place, see server/static.js)
// ------------------------------------------------------------------ map readability
const nightLevel = () => clamp((0.2 - Math.cos((hourNow() / 24 - 0.5) * Math.PI * 2)) / 1.2, 0, 0.55);
function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = n >> 8 & 255, b = n & 255;
  const t = f < 0 ? 0 : 255, p = Math.abs(f);
  return `rgb(${Math.round((t - r) * p + r)},${Math.round((t - g) * p + g)},${Math.round((t - b) * p + b)})`;
}
const signCache = new Map();
try { document.fonts?.ready?.then(() => { signCache.clear(); textWCache.clear(); TBOX.clear(); }); document.fonts?.addEventListener?.("loadingdone", () => { signCache.clear(); textWCache.clear(); TBOX.clear(); }); } catch { }   // Safari draws blank text while a web font loads: redraw the tags once fonts arrive
// 💳 VIP level card in the name tag: a little bank card coloured by level, the number in the middle
const VIP_CARD = [null, ['#e7a35f', '#9c5a1f'], ['#eef2f7', '#98a3b3'], ['#ffe066', '#d99a00'], ['#7ff0e0', '#1ea89a'], ['#ff8be0', '#8b5cff']];
function vipCard(g, x, y, w, fs, lv, glow) {   // glow = ✨ topped up this month (server/vip.js MONTH)
  const [c1, c2] = VIP_CARD[Math.min(5, Math.max(1, lv | 0))], h = fs * 1.02, t = y - h / 2 + fs * .04;
  const gr = g.createLinearGradient(x, t, x + w, t + h); gr.addColorStop(0, c1); gr.addColorStop(1, c2);
  g.save(); if (glow) { g.shadowColor = '#fff6b0'; g.shadowBlur = fs * .7; }
  g.fillStyle = gr; g.beginPath(); g.roundRect(x, t, w, h, h * .18); g.fill(); g.shadowBlur = 0;
  if (glow) { const sh = g.createLinearGradient(x, t, x + w, t + h); sh.addColorStop(.35, 'rgba(255,255,255,0)'); sh.addColorStop(.5, 'rgba(255,255,255,.75)'); sh.addColorStop(.65, 'rgba(255,255,255,0)'); g.fillStyle = sh; g.fill(); }
  g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 1; g.stroke();
  g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(x + 1, t + h * .14, w - 2, h * .14);   // magnetic stripe
  g.font = `900 ${Math.round(fs * .82)}px 'Kodchasan','Noto Sans Thai',sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineJoin = 'round'; g.lineWidth = Math.max(2, fs * .2); g.strokeStyle = 'rgba(40,24,8,.85)'; g.strokeText(String(lv), x + w / 2, t + h * .6); g.fillStyle = '#fff'; g.fillText(String(lv), x + w / 2, t + h * .6);
  if (glow) { g.font = `${Math.round(fs * .6)}px sans-serif`; g.fillText('✨', x + w - fs * .05, t + fs * .05); }
  g.restore();
}
// 📏 where a text really lands, from the pixels: drawn once, centred, on a scratch canvas. The browser's own width can be
// off for Thai + emoji (iPad Safari by a lot, some Android a little), so tags sized from it spilled out of their pill.
// -> { dx: nudge to add to a centred x, w: drawn width } (CSS px, cached per font + text)
const TBOX = new Map();
function textBox(t, font = ctx.font) {
  const k = font + '|' + t; let b = TBOX.get(k); if (b) return b;
  const c = textBox.c || (textBox.c = document.createElement('canvas')), g = c.getContext('2d', { willReadFrequently: true });
  g.font = font; const est = g.measureText(t).width, fs = +(/([\d.]+)px/.exec(font)?.[1] || 16);
  const W = Math.ceil(est * 2 + fs * 6), H = Math.ceil(fs * 3); c.width = W; c.height = H;   // resizing resets the font
  g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#000'; g.fillText(t, W / 2, H / 2);
  const d = g.getImageData(0, 0, W, H).data; let x0 = -1, x1 = -1;
  for (let x = 0; x < W; x++) for (let y = 0; y < H; y++) if (d[(y * W + x) * 4 + 3] > 8) { if (x0 < 0) x0 = x; x1 = x; break; }
  b = x0 < 0 ? { dx: 0, w: est } : { dx: W / 2 - (x0 + x1 + 1) / 2, w: x1 - x0 + 1 };
  if (TBOX.size > 2000) TBOX.clear(); TBOX.set(k, b); return b;
}
const SIGNB = Object.assign(new Image(), { src: 'assets/ui/signboard.webp?v=1' });   // 🪵 building name board (user art 17 Dec): ends kept, middle stretched to the name
SIGNB.onload = () => signCache.clear();
// 🖼️ icons on the canvas: the page's own pixel icons (assets/icons.webp, game.js PXI) in place of the phone's emoji, on name boards and place markers
const PXC = Object.assign(new Image(), { src: 'assets/icons.webp?v=5' });
const PXA = { '📖': '📚', '💺': '🪑', '🏟': '🪑', '🏃': '👟', '🚴': '🏋', '🧘': '🙏', '⛲': '🪙', '🕵': '🔍' };   // place markers without a picture of their own: the nearest one
const pxAt = ic => { if (!PXI.map || !PXC.naturalWidth) return; const e = ic.replace(/\uFE0F/g, ''); return PXI.map[e] ?? PXI.map[PXA[e]]; };
const pxDraw = (g, i, x, y, s) => g.drawImage(PXC, i % PXI.cols * 64, Math.floor(i / PXI.cols) * 64, 64, 64, x - s / 2, y - s / 2, s, s);
function sign(text, x, y, o = {}) {
  text = tr(text);   // 🌐 the whole sign at once: icon and words are drawn apart below
  const fs = Math.max(10, Math.round(o.size || TS * .36)), h = o.h || fs * (o.hang ? 2.25 : 1.55), capW = o.hang ? h * .55 : 0;
  const key = `${text}|${fs}|${h}|${o.bg || ''}|${o.border || ''}|${o.color || ''}|${o.vl || ''}${o.vg ? '*' : ''}|${o.hang ? 'H' + (SIGNB.naturalWidth ? 'i' : '') : ''}|${PXI.map && PXC.naturalWidth ? 'p' : ''}|${DPR}`;
  let c = signCache.get(key);
  if (!c) {
    const font = `700 ${fs}px 'Kodchasan','Noto Sans Thai',sans-serif`, em = /^(\p{Extended_Pictographic}\uFE0F?) (.+)$/su.exec(text), pi = em ? pxAt(em[1]) : undefined, IW = pi === undefined ? 0 : fs * 1.5, parts = (IW ? em[2] : text).split('\u0001'), CW = fs * 1.5, pad = 2;   // \u0001 = 💳 VIP card
    const bx = parts.map(t => textBox(t, font)), w = bx.reduce((s, b) => s + b.w, 0) + (parts.length - 1) * (CW + 4) + fs * .9 + capW * .9 + IW;
    c = document.createElement('canvas'); c.width = Math.ceil((w + pad * 2) * DPR); c.height = Math.ceil((h + pad * 2) * DPR); c.w = w + pad * 2; c.h = h + pad * 2;
    const g = c.getContext('2d'); g.scale(DPR, DPR); g.translate(pad + w / 2, pad + h / 2);
    g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle';
    if (o.hang && SIGNB.naturalWidth) {   // 🪵 the painted board, 3 slices: left end · stretched middle · right end
      const iw = SIGNB.naturalWidth, ih = SIGNB.naturalHeight, ic = ih * .55, cw = Math.min(capW, w / 2);
      g.drawImage(SIGNB, 0, 0, ic, ih, -w / 2, -h / 2, cw, h); g.drawImage(SIGNB, ic, 0, iw - ic * 2, ih, -w / 2 + cw, -h / 2, w - cw * 2, h); g.drawImage(SIGNB, iw - ic, 0, ic, ih, w / 2 - cw, -h / 2, cw, h);
      if (o.bg) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = o.bg; g.globalAlpha = .45; g.fillRect(-w / 2, -h / 2, w, h); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
    } else if (o.hang) {   // 🪵 wooden board like a shop sign: notched corners, wood grain, brass-tan rim, no chains (user ref 17 Dec)
      const W2 = w / 2, H2 = h / 2, n = h * .2, path = (i) => { const x0 = -W2 + i, x1 = W2 - i, y0 = -H2 + i, y1 = H2 - i, m = Math.max(1, n - i * .6);
        g.beginPath(); g.moveTo(x0 + m, y0); g.lineTo(x1 - m, y0); g.arc(x1, y0, m, Math.PI, Math.PI / 2, true); g.lineTo(x1, y1 - m); g.arc(x1, y1, m, -Math.PI / 2, Math.PI, true);
        g.lineTo(x0 + m, y1); g.arc(x0, y1, m, 0, -Math.PI / 2, true); g.lineTo(x0, y0 + m); g.arc(x0, y0, m, Math.PI / 2, 0, true); g.closePath(); };
      path(0); g.fillStyle = '#3a2414'; g.fill();
      path(1.2); g.fillStyle = '#C9A15A'; g.fill();
      path(2.6); g.fillStyle = '#4E3629'; g.fill();
      path(3.4); const wg = g.createLinearGradient(0, -H2, 0, H2); wg.addColorStop(0, o.bg ? o.bg : '#8a5a36'); wg.addColorStop(1, o.bg ? o.bg : '#6a4128'); g.fillStyle = wg; g.fill();
      g.save(); g.clip(); g.strokeStyle = 'rgba(40,22,10,.28)'; g.lineWidth = .8;
      for (let k = 1; k < 4; k++) { const yy = -H2 + h * k / 4; g.beginPath(); g.moveTo(-W2, yy); g.bezierCurveTo(-W2 / 2, yy - 1.5, W2 / 2, yy + 1.5, W2, yy); g.stroke(); }
      g.fillStyle = 'rgba(255,230,190,.12)'; g.fillRect(-W2, -H2, w, h * .28); g.restore();
    } else {
      g.fillStyle = o.bg || 'rgba(38,27,20,.85)'; g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, h / 2); g.fill();
      if (o.border) { g.strokeStyle = o.border; g.lineWidth = 2; g.stroke(); }
    }
    g.fillStyle = o.color || '#FAF3E6';
    if (o.hang) { g.shadowColor = 'rgba(30,15,5,.85)'; g.shadowOffsetY = 1.2; g.shadowBlur = 1.5; }
    let x = -w / 2 + fs * .45 + capW * .45;   // each part centred in its own measured slot
    if (IW) { g.imageSmoothingQuality = 'high'; pxDraw(g, pi, x + fs * .6, 0, fs * 1.25); x += IW; }
    parts.forEach((t, i) => { g.fillStyle = o.color || '#FAF3E6'; g.fillText(t, x + bx[i].w / 2 + bx[i].dx, fs * .04); x += bx[i].w; if (i < parts.length - 1) { vipCard(g, x + 2, 0, CW, fs, o.vl, o.vg); x += CW + 4; } });
    if (signCache.size > 400) signCache.delete(signCache.keys().next().value);
    signCache.set(key, c);
  }
  ctx.drawImage(c, Math.round((x - c.w / 2) * DPR) / DPR, Math.round((y - c.h / 2) * DPR) / DPR, c.w, c.h);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';   // callers draw text after a sign with these (setting the font every time is slow)
}
const PAX = new Map();
let STN_M = null;   // id -> station (a find over ~1,000 stations was run several times a frame)
const STN = id => { if (id === 'water') return waterNear; if (STN_M?.src !== G.stations) { STN_M = new Map(G.stations.map(s => [s.id, s])); STN_M.src = G.stations; } return STN_M.get(id); };
let atlas = null, atlasImg = null;
let PET_AT = null, petImg = null;
// 🐾 the sheet is 6976 px tall: past a phone GPU's 4096 px limit every pet draw took the slow path (≈40% CPU near the market reindeer).
// It is cut into pieces of PET_RW rows once loaded; petDraw picks the piece (rows never cross a cut)
let PET_RW = 48;
function petDraw(g, sx, sy, sw, sh, dx, dy, dw, dh) { const H = PET_RW * PET_AT.cell, i = Math.floor(sy / H); g.drawImage(petImg[i], sx, sy - i * H, sw, sh, dx, dy, dw, dh); }
fetch('assets/pets.json?v=6').then(r => r.json()).then(j => { PET_AT = j; }).catch(() => { });
// 🐾 pets.webp is big (≈21 MB once decoded): fetched the first time a pet is actually drawn, not for everyone at login.
// Unpacked from the file itself (off the main thread): cut straight from an <img>, every piece decoded the whole sheet again and froze the game (2 s on a slow phone, right at the end of loading)
const unpack = async url => createImageBitmap(await (await fetch(url)).blob());
let petAsked = false; const petGet = () => {
  if (petImg || petAsked) return petImg; petAsked = true; const url = 'assets/pets.webp?v=9', cut = s => { const H = PET_RW * (PET_AT?.cell || 64); return Promise.all([...Array(Math.ceil(s.height / H))].map((_, i) => createImageBitmap(s, 0, i * H, s.width, Math.min(H, s.height - i * H)))); };
  unpack(url).then(b => cut(b).then(c => { petImg = c; b.close(); })).catch(() => { const im = new Image(); im.onload = () => { PET_RW = 1e9; petImg = [im]; }; im.onerror = () => { petAsked = false; }; im.src = url; });
  return petImg;
};
// 📱 phones get the half-size atlas (~25 MB decoded instead of ~100 MB: iPhones were reloading to a white screen, and it draws faster);
// halving every sprite rectangle and the tile size keeps every draw call the same
const HALF_ATLAS = TOUCH_UI || IOS || LITE;
fetch(`assets/atlas.json?v=${AV}f`).then(r => r.json()).then(j => {
  if (HALF_ATLAS) { j.tile /= 2; for (const k in j.sprites) j.sprites[k] = j.sprites[k].map(v => v / 2); }
  HDN = new Set(j.hd); atlas = j; const url = 'assets/' + (SNOW ? 'atlas_snow' : 'atlas') + (HALF_ATLAS ? '_half' : '') + '.webp?v=' + AV, plain = () => { const im = new Image(); im.onload = () => { atlasImg = im; }; im.src = url; };
  if (HALF_ATLAS) plain(); else unpack(url).then(b => { atlasImg = b; }).catch(plain);   // PC: decoded once and kept (a plain image of this size was re-decoded on first use / after the browser dropped it: 100+ ms freezes)
});
// 📱 phones: buildings, trees, props and cars are drawn from their own full-size file (assets/bld/), loaded when near and dropped when far,
// so they stay sharp (the half atlas made shops blurry) without the memory of the full atlas; until one arrives the half atlas stands in
// 🪑🌳 furniture, trees, fences and garden pieces have 2.5x pictures of its own (tools/sharp_furniture.py; names in atlas.json `hd`), like the ridden vehicles below: every screen draws those
let HDN = new Set(); const isHD = name => HDN.has(name) || RIDEN.test(name);
const SHARP_OK = (name, s) => HDN.has(name) || s[2] * s[3] >= 250 && !name.startsWith('g_') && !name.startsWith('fl_');   // half-atlas size; tools/build_half_atlas.py exports the same set (1000+ px full size)
const BLDI = new Map(), BLDQ = []; let bldBusy = 0, bldT = 0;   // name -> { img, ok, used } · waiting names · loads in flight · seconds tick
// 🚗 what players ride has 3x pictures of its own (tools/sharp_vehicles.py), the fish statues too (tools/cut_fish_statues.py): used on every screen, computers too. Bump VEH_V after a new cut
const VEH_V = 's2', RIDEN = /^(w_[a-z0-9]+_[sfb]|st_[a-z]{4,})$/;
const sharpImg = (name, s) => (HALF_ATLAS || isHD(name)) && SHARP_OK(name, s) ? bldImg(name) : null;
setInterval(() => bldT++, 1000);
function bldPump() {
  while (bldBusy < 4 && BLDQ.length) {
    const e = BLDI.get(BLDQ.shift()); if (!e || e.img.src) continue;
    // A fast ride can leave a backlog of sprites no longer in view.
    if (bldT - e.used > 1) { BLDI.delete(e.n); continue; }
    bldBusy++;
    const done = ok => {
      e.img.onload = e.img.onerror = null;   // eviction clears src and can fire another error
      bldBusy--;
      if (ok) e.ok = true; else e.bad = true;
      bldPump();
    };
    e.img.onload = () => (e.img.decode ? e.img.decode() : Promise.resolve()).then(() => done(1), () => done(1));   // decode before the first draw: no hitch mid-frame
    e.img.onerror = () => done(0); const veh = RIDEN.test(e.n); e.img.src = `assets/bld/${e.n}${SNOW && !isHD(e.n) ? '_s' : ''}.webp?v=${veh ? VEH_V : AV}`;
  }
}
function bldImg(name) {
  let e = BLDI.get(name);
  if (!e) { e = { n: name, img: new Image(), ok: false, used: bldT }; BLDI.set(name, e); BLDQ.push(name); bldPump(); }
  e.used = bldT; if (!e.ok) return null;
  if (!e.shown) { const n = performance.now(); if (n - bldShowT < 90) return null; bldShowT = n; e.shown = true; }   // first draw uploads the big picture to the GPU: one new one per ~90 ms (riding fast brought several in one frame: 400 ms hitches on old phones), the half atlas stands in meanwhile
  return e.img;
}
let bldShowT = 0;
setInterval(() => { for (const [k, e] of BLDI) if (!e.keep && bldT - e.used > 30 && (e.ok || e.bad)) { e.img.src = ''; BLDI.delete(k); } }, 10e3);   // not drawn for 30 s = far away: let it go
// draw atlas sprite `name` (rect s) at dx,dy,dw,dh: the sharp single file on phones once it is in, else the atlas
function aDraw(name, s, dx, dy, dw, dh) {
  const bi = sharpImg(name, s); ctx.imageSmoothingEnabled = true;   // (some pixel-art drawers leave it off: cars came out blocky)
  if (bi) { const q = bi.naturalWidth > dw * DPR * 1.7; if (q) ctx.imageSmoothingQuality = 'medium'; ctx.drawImage(bi, dx, dy, dw, dh); if (q) ctx.imageSmoothingQuality = 'low'; } else ctx.drawImage(atlasImg, s[0], s[1], s[2], s[3], dx, dy, dw, dh);
}
let TEXA = null;   // the ground/floor textures come from a small full-size sheet (sharp on phones; on every screen since 20 Dec, so new ground art only touches atlas_tex.webp: tools/ground_tex.py)
fetch(`assets/atlas_tex.json?v=${AV}`).then(r => r.json()).then(j => { const im = new Image(); im.onload = () => { TEXA = { ...j, img: im }; clearGroundCache(); }; im.src = 'assets/' + (SNOW ? 'atlas_snow' : 'atlas') + '_tex.webp?v=' + AV + 'g3'; /* g1: ground art 20 Dec, bump after tools/ground_tex.py (the big atlas keeps AV) */ }).catch(() => { });   // ❄️ the snowy atlas is baked ahead (tools/build_snow_atlas.js): building it on the phone ran iPhones out of memory
// ❄️ winter: the lawns are snow and trees / bushes carry snow on top. Done once on a copy of the atlas when it loads,
// so every place that draws grass or a tree (ground chunks, the map edge, shop thumbnails) gets the snowy look for free.
// Not run in the game any more: tools/build_snow_atlas.js runs it once and saves assets/atlas_snow.webp
const SNOW = false && [12, 1, 2].includes(new Date(Date.now() + 7 * 3600e3).getUTCMonth() + 1);   // off (user 12 Dec: show the painted grass); was the Thai cool season   // real Thai cool season (Dec–Feb, Bangkok time)
function snowAtlas(im, j) {
  try {
    const c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
    const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0);
    const GROUND = /^(g_grass|g_grass3|g_grass_dots|g_grass_flowers|o_grass)$/, PLANT = /^(tree|tree\d|tree_\w+|pine\d?|bush\d?|hedge|hedge_flower|palm|palm_small|x_tree|o_topiary|o_hedgering|o_hedgecube|o_pottree)$/;
    for (const [name, r] of Object.entries(j.sprites)) {
      const ground = GROUND.test(name); if (!ground && !PLANT.test(name)) continue;
      const [x, y, w, h] = r, im2 = g.getImageData(x, y, w, h), d = im2.data;
      if (ground) {                       // lawn -> snow: keep the texture's light and shade, cool white-blue
        for (let i = 0; i < d.length; i += 4) { const l = d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11, v = Math.max(200, Math.min(246, 226 + (l - 110) * .45)); d[i] = v - 8; d[i + 1] = v - 2; d[i + 2] = Math.min(255, v + 8); }
      } else {                            // leaves facing up get a snow cap (2-3 px thick), plus a few flakes caught inside
        const op = (px, py) => px >= 0 && py >= 0 && px < w && py < h && d[(py * w + px) * 4 + 3] > 40;
        const leaf = i => { const r0 = d[i], g0 = d[i + 1], b0 = d[i + 2]; return g0 >= r0 - 6 && g0 + 30 > b0; };   // green-ish (not the brown trunk)
        const cap = new Uint8Array(w * h), th = Math.max(3, Math.round(h / 13));
        const air = new Uint8Array(w * h), st = [];   // transparent pixels connected to the sprite's border = open sky (holes inside the crown are not)
        for (let px = 0; px < w; px++) st.push(px, (h - 1) * w + px); for (let py = 0; py < h; py++) st.push(py * w, py * w + w - 1);
        while (st.length) { const q = st.pop(); if (air[q] || d[q * 4 + 3] > 40) continue; air[q] = 1; const qx = q % w; if (qx > 0) st.push(q - 1); if (qx < w - 1) st.push(q + 1); if (q >= w) st.push(q - w); if (q < w * (h - 1)) st.push(q + w); }
        for (let py = 0; py < h; py++) for (let px = 0; px < w; px++) {
          const i = (py * w + px) * 4; if (d[i + 3] < 200 || (d[i] > d[i + 1] + 10 && d[i + 1] >= d[i + 2])) continue;   // not the brown trunk; soft ground shadows stay as they are
          let top = py < th; for (let k = 1; k <= th && !top; k++) if (py - k >= 0 && air[(py - k) * w + px]) top = true;   // open sky just above
          // the top of each leaf clump inside the crown: a darker shadow line just above it
          const lum = q => d[q] * .3 + d[q + 1] * .59 + d[q + 2] * .11;
          let clump = false; if (py > 2 && py < h * .75) for (let k = 1; k <= 2; k++) { const q = ((py - k) * w + px) * 4; if (d[q + 3] > 200 && leaf(i) && lum(q) < lum(i) - 28) { clump = true; break; } }
          const hsh = (px * 73856093 ^ py * 19349663) >>> 0;
          if (top || clump || hsh % 97 === 0) cap[py * w + px] = 1;
        }
        for (let p = 0; p < cap.length; p++) if (cap[p]) { const i = p * 4, sh = (d[i] + d[i + 1] + d[i + 2]) / 3 < 70 ? 222 : 246; d[i] = sh - 6; d[i + 1] = sh; d[i + 2] = 255; }
      }
      g.putImageData(im2, x, y);
    }
    return c;
  } catch { return im; }
}
function spr(name, cx, by, X, Y, scale = 1) {
  if (name[0] === 'b' && name[1] === 'n' && name[2] === '_') return benchSpr(name, cx, by, X, Y);
  const s = atlas && atlasImg && atlas.sprites[name]; if (!s) return false;
  const w = s[2] / atlas.tile * TS * scale, h = s[3] / atlas.tile * TS * scale;
  aDraw(name, s, Math.round(cx * TS + X - w / 2), Math.round(by * TS + Y - h), Math.round(w), Math.round(h));
  return true;
}
// 🪑 the benches (assets/benches.webp): wood / stone, seen from the front, the back and both sides
let BNJ = null, BNIMG = null, bnAsked = false;
function benchSpr(name, cx, by, X, Y) {
  if (!bnAsked) { bnAsked = true; fetch('assets/benches.json?v=1').then(r => r.json()).then(j => { const im = new Image(); im.onload = () => { BNJ = j; BNIMG = im; }; im.src = 'assets/benches.webp?v=4'; }).catch(() => { }); }
  const s = BNJ?.s[name]; if (!s) return false;
  const w = s[2] / BNJ.tile * TS, h = s[3] / BNJ.tile * TS;
  ctx.drawImage(BNIMG, s[0], s[1], s[2], s[3], Math.round(cx * TS + X - w / 2), Math.round(by * TS + Y - h), Math.round(w), Math.round(h));
  return true;
}
// which way someone on a bench faces: the seat station under them says (worked out once per spot)
const SEATF = new Map();
function seatFace(p) {
  const key = Math.round(p.x * 20) + ':' + Math.round(p.y * 20);
  if (!SEATF.has(key)) { const st = G?.stations?.find(q => q.type === 'seat' && q.face && Math.abs(q.x - p.x) < .2 && Math.abs(q.y - p.y) < .2); SEATF.set(key, st?.face || ''); }
  return SEATF.get(key);
}
function sprF(name, cx, by, X, Y, flip) {   // a sprite, mirrored left-right when flip is set (turned furniture)
  if (!flip) return spr(name, cx, by, X, Y);
  const px = Math.round(cx * TS + X); ctx.save(); ctx.translate(px, 0); ctx.scale(-1, 1); const r = spr(name, 0, by, 0, Y); ctx.restore(); return r;
}
function tex(name, tx, ty, px, py) {
  const T = TEXA?.sprites[name], s = T || atlas && atlasImg && atlas.sprites[name]; if (!s) return false;
  const q = T ? TEXA.tile : atlas.tile, img = T ? TEXA.img : atlasImg;
  // sample 1px inside each quarter: the lossy atlas bleeds a little at sprite edges, which showed as lines between tiles
  // (only the outer rim of the 2x2 block is skipped, so the pattern runs on unbroken across the middle of the block: no grid on cobbles)
  const ix = tx & 1, iy = ty & 1;
  ctx.drawImage(img, s[0] + (ix ? q : 1), s[1] + (iy ? q : 1), q - 1, q - 1, Math.floor(px), Math.floor(py), Math.ceil(TS) + 1, Math.ceil(TS) + 1);
  return true;
}
// your own house: the floor / wallpaper picked for this storey (wd.houses[i][14] = { storey: [floor, wall] })
// shop / home-menu preview of a floor (the real floor texture) or a wallpaper (its colour and pattern)
// 🎨 gang HQ floor / wallpaper: the house styles, bought with the gang bank (server/gstyle.js: boss buys, boss/vice switch)
function gStyleBox(g) {
  const sec = (fl, defs, mine, cur) => Object.entries(defs).map(([id, d]) => { const has = !d.price || mine.includes(id), on = cur === id || !cur && !d.price, pr = d.price * (g.stMul || 2);
    return `<div class="look fcard ${on ? 'on' : ''}">${styleThumb(fl, id)}<small>${esc(d.name)}</small>${on ? '<em>✅ ใช้อยู่</em>' : has ? B('ใช้ลายนี้', { fn: 'gang', op: 'gdstyle', w: fl ? 'fl' : 'wl', id }, '', g.role === 'mem') : B(money(pr), { fn: 'gang', op: 'gdstyle', w: fl ? 'fl' : 'wl', id }, 'good', g.role !== 'boss' || g.bank < pr)}</div>`; }).join('');
  return `<div class="sub">เปลี่ยนพื้นและผนังในฐานแก๊ง · ซื้อด้วยเงินคลังแก๊ง (หัวหน้าซื้อ · หัวหน้า/รองสลับลายได้) · ซื้อครั้งเดียวใช้ได้ตลอด · คลัง ${money(g.bank)}</div>
    <div class="secT">🟫 พื้น</div><div class="looks rshop">${sec(true, G.shop.hfloors, g.gfl || [], g.gst?.[0])}</div><div class="secT">🎨 ผนัง</div><div class="looks rshop">${sec(false, G.shop.hwalls, g.gwl || [], g.gst?.[1])}</div>`;
}
function styleThumb(isFloor, id) {
  if (isFloor) return `<canvas class="fspr" data-spr="${id}" width="96" height="80"></canvas>`;
  const w = G.shop.hwalls[id]; return `<div class="wallSw ${w.pat || ''}" style="--c:${w.c};--d:${shade(w.c, -.3)};--e:${shade(w.c, -.18)}"></div>`;
}
const ghqSt = (rm, i) => HQS.find(h => h.sl === rm.gs)?.st?.[i];   // 🎨 the gang's chosen floor (0) / wallpaper (1) for its HQ room
const houseStyle = rm => wd?.houses?.[rm.house]?.[14]?.[rm.floor || 1] || ['fl_wood', 'cream'];
function wallPat(w, px, py, S, tx) {          // brick / wood plank / damask texture over the wallpaper (upper band + wall, above the wainscot)
  const top = py - TS, h = TS * 1.58; ctx.save(); ctx.beginPath(); ctx.rect(px, top + TS * .1, S, h - TS * .1); ctx.clip();
  if (w.pat === 'brick') { const bh = TS / 5; ctx.fillStyle = shade(w.c, -.3);
    for (let r = 0; r * bh < h; r++) { const y = top + r * bh; ctx.fillRect(px, y, S, Math.max(1, TS * .03)); const off = (r % 2) * TS / 4 + (tx % 2) * TS / 2; for (let x = -off; x < S; x += TS / 2) ctx.fillRect(px + x, y, Math.max(1, TS * .03), bh); } }
  else if (w.pat === 'plank') { ctx.fillStyle = shade(w.c, -.28); for (let i = 0; i <= 4; i++) ctx.fillRect(px + i * TS / 4, top, Math.max(1, TS * .03), h); ctx.fillStyle = 'rgba(255,255,255,.08)'; ctx.fillRect(px + TS * .06, top, TS * .05, h); }
  else if (w.pat === 'damask') { ctx.fillStyle = shade(w.c, .25); for (let r = 0; r < 4; r++) for (let c = 0; c < 2; c++) { const cx = px + (c + .5 + (r % 2) * .5) * TS / 2, cy = top + (r + .5) * TS * .4; ctx.beginPath(); ctx.moveTo(cx, cy - TS * .1); ctx.lineTo(cx + TS * .07, cy); ctx.lineTo(cx, cy + TS * .1); ctx.lineTo(cx - TS * .07, cy); ctx.fill(); } }
  ctx.restore();
}
const FLOOR = { mayorhome: 'fl_mhmarble', condo: 'fl_marble', condounit: 'fl_wood', fashion: 'fl_marble', police: 'fl_walnut', office: 'fl_herring', market: 'fl_beige', warehouse: 'fl_concrete', rider: 'fl_stone', dealer: 'fl_oak', toolshop: 'fl_concrete',
  restaurant: 'fl_checker', kitchen: 'fl_terracotta', hospital: 'fl_beige', school: 'fl_tatami', bank: 'fl_marble', house: 'fl_wood', cstore: 'fl_beige', petshop: 'fl_yellow',
  bar: 'fl_walnut', casino: 'fl_casino', arcade: 'fl_neon', adminroom: 'fl_neon', inn: 'fl_herring', bakery: 'fl_pinkcheck', barber: 'fl_diamond', furnshop: 'fl_oak', plantshop: 'fl_terracotta', gym: 'fl_gym', jail: 'fl_slate', garage: 'fl_concrete' };
const WALL = { mayorhome: '#f3ead6', condo: '#e4e9ec', condounit: '#efe7dc', fashion: '#f6d6e4', police: '#c7d3e6', office: '#c9d3dc', market: '#f1e3c4', warehouse: '#8d7a5e', rider: '#3f6b63', dealer: '#dfe6ec', toolshop: '#b9a17f',
  restaurant: '#e9cfa4', kitchen: '#f3f3f3', hospital: '#e6f1f6', school: '#cfe0c4', bank: '#efe2bb', house: '#ecd2b2', cstore: '#e4efe9', petshop: '#f6e6c8',
  furnshop: '#d9c2a0', barber: '#d7ebef', plantshop: '#cfe3bf', casino: '#6a2233', arcade: '#2f2a5c', adminroom: '#2f2a5c', inn: '#e8d4b0', bar: '#7a4630', bakery: '#fbe1dc', gym: '#a3acb4', jail: '#8c9096' };
// ☕ indoor theme (user 17 Dec): every shop wall is pulled toward the town's parchment / weathered wood, its own hue kept as a hint
const warmWall = (() => { const C = {}, P = [231, 216, 190], D = [78, 54, 41]; return c => C[c] || (C[c] = (() => { const n = parseInt(c.slice(1), 16), r = n >> 16, g = n >> 8 & 255, b = n & 255, to = (r * .3 + g * .59 + b * .11) < 120 ? D : P, k = .5;
  return '#' + [r, g, b].map((v, i) => Math.round(v + (to[i] - v) * k).toString(16).padStart(2, '0')).join(''); })()); })();
// every shop its own wall texture too (they all looked like the same plain grey wall)
const WALL_PAT = { furnshop: 'plank', plantshop: 'plank', inn: 'plank', toolshop: 'plank', bar: 'brick', gym: 'brick', jail: 'brick', warehouse: 'brick', restaurant: 'brick', casino: 'damask', bank: 'damask', fashion: 'damask', barber: 'damask', condo: 'damask' };
function under(tx, ty) {
  for (const [dx, dy] of [[-1, 0], [1, 0], [0, 1], [0, -1]]) { const c = tileAt(tx + dx, ty + dy); if (',=kmspc'.includes(c)) return c; }
  return '.';
}
const depthCache = new Map(); let drawArea = null;
// 🌊 water: one pixel per tile (colour by depth), stretched with smoothing = shallow-to-deep blends smoothly instead of
// square steps. Built once per area; land pixels hold the shallow colour so the shore side is the lightest.
const inTXA = (tx, ty) => { if (TXA === undefined) TXA = G.areas?.find(a => a.id === 'toxic') || null; return !!TXA && tx >= TXA.x && ty >= TXA.y && tx < TXA.x + TXA.w && ty < TXA.y + TXA.h; };
let WCV = null; const WP = 24;   // WP: how many tiles of open sea the picture carries on past every edge of the map, deeper and deeper
function waterCv(A) {
  if (WCV?.id === A.id) return WCV.c;
  const c = document.createElement('canvas'); const W = c.width = A.w + 2 * WP, H = c.height = A.h + 2 * WP;
  const g = c.getContext('2d'), d = g.createImageData(W, H), P = [[96, 190, 232], [74, 166, 222], [60, 146, 212], [50, 128, 198], [42, 112, 184]];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const X = x - WP, Y = y - WP, x1 = clamp(X, 0, A.w - 1), y1 = clamp(Y, 0, A.h - 1), tx = x1 + A.x, ty = y1 + A.y, off = Math.max(Math.abs(X - x1), Math.abs(Y - y1)), col = G.map.tiles[ty]?.[tx] === 'w' || G.map.tiles[ty]?.[tx] === 'p' && projWalk(tx, ty) ? P[Math.min(4, waterDepth(tx, ty) + off)] : [128, 208, 238], i = (y * W + x) * 4; d.data[i] = col[0]; d.data[i + 1] = col[1]; d.data[i + 2] = col[2]; d.data[i + 3] = 255; }
  g.putImageData(d, 0, 0); WCV = { id: A.id, c }; return c;
}
// paint the smooth water for tiles [tx0..tx1) x [ty0..ty1) at (px, py) (one tile of margin so the blend has no seams)
function waterPaint(A, tx0, ty0, tx1, ty1, px, py) {
  const ax = Math.max(A.x, tx0 - 1), ay = Math.max(A.y, ty0 - 1), bx = Math.min(A.x + A.w, tx1 + 1), by = Math.min(A.y + A.h, ty1 + 1); if (bx <= ax || by <= ay) return;
  const sm = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = true;
  ctx.drawImage(waterCv(A), ax - A.x + WP, ay - A.y + WP, bx - ax, by - ay, px + (ax - tx0) * TS, py + (ay - ty0) * TS, (bx - ax) * TS, (by - ay) * TS);
  ctx.imageSmoothingEnabled = sm;
}
// the open sea past the map's edge (its land comes with the ground pieces, laid over this)
function waterPast(A, x0, y0, x1, y1, X, Y) {
  if (x0 >= A.x && y0 >= A.y && x1 <= A.x + A.w && y1 <= A.y + A.h) return;
  const ax = Math.max(A.x - WP, x0), ay = Math.max(A.y - WP, y0), bx = Math.min(A.x + A.w + WP, x1), by = Math.min(A.y + A.h + WP, y1); ctx.imageSmoothingEnabled = true;
  if (bx > ax && by > ay) ctx.drawImage(waterCv(A), ax - A.x + WP, ay - A.y + WP, bx - ax, by - ay, ax * TS + X, ay * TS + Y, (bx - ax) * TS, (by - ay) * TS);
}
function waterLayer(A, x0, y0, x1, y1, X, Y, tm) {
  let any = false; for (let ty = y0; ty <= y1 && !any; ty++) for (let tx = x0; tx <= x1; tx++) if (G.map.tiles[ty][tx] === 'w') { any = true; break; }
  if (!any || NOFX || ECO && FX_LOW) return;   // (NOFX: no water sparkles)
  // ✨ sparkles that come and go, soft drifting ripple lines (a few per screen; deep water sparkles more)
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
    if (G.map.tiles[ty][tx] !== 'w') continue;
    const px = tx * TS + X, py = ty * TS + Y, dep = waterDepth(tx, ty), hv = hash(tx, ty), ph = Math.sin(tm * 1.5 + tx * .9 + ty * 1.7);
    if (hv < .5) { ctx.fillStyle = `rgba(255,255,255,${.12 + .08 * ph})`; ctx.beginPath(); ctx.ellipse(px + TS * (.45 + ph * .12), py + TS * (.35 + hv * .4), TS * .2, Math.max(1, TS / 30), 0, 0, 7); ctx.fill(); }
    if (dep >= 1 && hv > .72) { const sp = (tm * .9 + hash(ty, tx) * 7) % 5; if (sp < 1) { const a = Math.sin(sp * Math.PI), sx = px + TS * hash(tx + 7, ty), sy = py + TS * hash(tx, ty + 7), r = TS * .09 * a;
      ctx.fillStyle = `rgba(255,255,240,${.85 * a})`; ctx.fillRect(sx - r, sy - .6, r * 2, 1.2); ctx.fillRect(sx - .6, sy - r, 1.2, r * 2); } }   // a twinkle: a little 4-point star
  }
}
function waterDepth(tx, ty) {
  const k = ty * 4096 + tx; let d = depthCache.get(k); if (d !== undefined) return d;
  d = 4; const A = drawArea; if (!A || tx < A.x || ty < A.y || tx >= A.x + A.w || ty >= A.y + A.h) return 4;   // open sea past the map edge
  for (let r = 1; r <= 4 && d === 4; r++) for (let j = -r; j <= r && d === 4; j++) for (let i = -r; i <= r; i++) {
    const x = tx + i, y = ty + j; if (A && (x < A.x || y < A.y || x >= A.x + A.w || y >= A.y + A.h)) continue;   // the map's own edge is open sea
    const c = tileAt(x, y); if (c !== 'w' && c !== ' ') { d = r - 1; break; }
  }
  depthCache.set(k, d); return d;
}
// text widths are measured once per font+text (labels and name tags are redrawn every frame)
const textWCache = new Map();
function textW(text) {
  const k = ctx.font + '|' + text; let w = textWCache.get(k);
  if (w === undefined) { w = ctx.measureText(text).width; if (textWCache.size > 3000) textWCache.clear(); textWCache.set(k, w); }
  return w;
}
// the ground outdoors never changes: bake it into 8x8-tile chunks once and blit those (water stays live for its ripples)
const GCH = 8; const gCache = new Map(); let gKey = '';
// 🌤️ cast shadows of buildings, trees and props are painted into the ground pieces once per game hour (~1 min real time; the sun
// moves slowly), so they cost nothing per frame and phones get them too. People and cars keep live shadows (computers).
// After a sun step the old pieces stay on screen and are redrawn one at a time, at most one every 150 ms, so it never stutters.
// (Tried 12 Dec: shadows as separate pictures laid over the ground each frame: cost 3-6 ms every frame, worse.)
let gSun = '', gBuilt = 0, gRebakeT = 0; const gLast = new Map();
let gNeed = 0;   // pieces on screen + the row/column baked ahead: the cache must keep them all, or it bakes them again and again
const gAhead = { x: 0, y: 0, dx: 0, dy: 0 };
function groundAhead(A, cx0, cy0, cx1, cy1) {   // at most one piece per frame, and only on a frame that baked nothing else
  const g = gAhead, mx = cx0 + cx1 - g.x, my = cy0 + cy1 - g.y; g.x = cx0 + cx1; g.y = cy0 + cy1;
  if (mx || my) { g.dx = Math.sign(mx); g.dy = Math.sign(my); }   // which way the view last moved (in pieces)
  gNeed = (cx1 - cx0 + 2) * (cy1 - cy0 + 2) + 2;
  trimGroundCache();   // retire one extra piece per frame after the viewport shrinks
  if (gBuilt || (!g.dx && !g.dy)) return;
  const tryAt = (cx, cy) => {   // (pieces past the map's edge too: they carry its land on)
   
    if (gCache.has(A.id + ':' + cx + ',' + cy + '|' + gSun)) return false; groundChunk(A, cx, cy); return true; };
  const ax = g.dx > 0 ? cx1 + 1 : cx0 - 1, ay = g.dy > 0 ? cy1 + 1 : cy0 - 1;
  if (g.dx) for (let cy = cy0 - (g.dy < 0); cy <= cy1 + (g.dy > 0); cy++) if (tryAt(ax, cy)) return;
  if (g.dy) for (let cx = cx0; cx <= cx1; cx++) if (tryAt(cx, ay)) return;
}
const nightAt = h => clamp((0.2 - Math.cos((h / 24 - 0.5) * Math.PI * 2)) / 1.2, 0, 0.55);
function sunKey(A) { if (NOFX || HALF_ATLAS) return '';   // 📱 phones (16 Dec): no baked sun shadows either: every game hour each piece on screen was baked again (stutter every minute)
    // 🚫 no baked sun shadows: the ground was redrawn every game hour (lag)
  const h = Math.round(hourNow()); return A.kind === 'room' || 1 - nightAt(h) / 0.55 < 0.05 ? '' : String(h); }
// 📱 a piece baked before a picture's sharp file was in shows it blurred: it is baked once more when they have all come (groundChunk)
const SOFTN = new Set(), SOFT = new Map();   // names missing in the piece being baked (decoSpr in ground.js) · piece -> the names it waits for
const gFree = o => { if (o.close) o.close(); else o.width = o.height = 0; };
function clearGroundCache() {
  for (const image of gCache.values()) gFree(image);
  gCache.clear();
  gLast.clear(); SOFT.clear();
}
function trimGroundCache() {
  if (gCache.size <= Math.max(IOS ? 24 : 28, gNeed)) return;
  const key = gCache.keys().next().value;
  gFree(gCache.get(key));
  gCache.delete(key); SOFT.delete(key);
  gLast.delete(key.slice(0, key.lastIndexOf('|')));
}
function groundChunk(A, cx, cy) {
  const cell = A.id + ':' + cx + ',' + cy, key = cell + '|' + gSun; let c = gCache.get(key);
  if (c && !(gBuilt < 1 && SOFT.get(key)?.filter(n => !bldImg(n)).length === 0)) { gCache.delete(key); gCache.set(key, c); return c; }
  const old = gLast.get(cell), oc = old && gCache.get(old);
  if (oc && (gBuilt >= 1 || performance.now() - gRebakeT < 150)) return oc;   // the sun moved: keep the last piece a moment, one is redrawn per frame (phones hitched redrawing two)
  gBuilt++; if (oc) gRebakeT = performance.now();
  const GD = DPR_LOW ? Math.min(DPR, 1) : DPR;   // 🐢 slow phone: the ground is baked at 1x (characters keep the full-sharp screen)
  c = document.createElement('canvas'); c.width = c.height = Math.ceil(GCH * TS * GD);
  const g = c.getContext('2d'); g.setTransform(GD, 0, 0, GD, 0, 0); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high"; SOFTN.clear();
  const tx0 = cx * GCH, ty0 = cy * GCH, tx1 = Math.min(tx0 + GCH, A.x + A.w), ty1 = Math.min(ty0 + GCH, A.y + A.h);
  ctx = g;
  try {
    if (A.kind !== 'room' && (tx0 < A.x || ty0 < A.y || tx0 + GCH > A.x + A.w || ty0 + GCH > A.y + A.h))   // past the map's edge: the edge's land carries on (its sea stays live, drawn under the piece)
      for (let ty = ty0; ty < ty0 + GCH; ty++) for (let tx = tx0; tx < tx0 + GCH; tx++) {
        if (tx >= A.x && tx < A.x + A.w && ty >= A.y && (ty < A.y + A.h || A.gateS)) continue;
        if (WOOD[A.id]) { tex(A.toxic ? 'tx_g1' : 'g_grass', tx, ty, (tx - tx0) * TS, (ty - ty0) * TS); continue; }   // (woods stand on it)
        let ch = G.map.tiles[clamp(ty, A.y, A.y + A.h - 1)][clamp(tx, A.x, A.x + A.w - 1)] === 'w' ? 'w' : G.map.tiles[clamp(ty, A.y + 1, A.y + A.h - 2)][clamp(tx, A.x + 1, A.x + A.w - 2)];
        if (ch === 's' && A.id !== 'town') ch = '.';   // (only the town has a beach at its edge)
        if (ch !== 'w' && !(ch !== 's' && A.kind === 'map' && !A.yard && !A.gyard && tex('g_cliff', tx, ty, (tx - tx0) * TS, (ty - ty0) * TS))) drawTile(ch === 's' ? 's' : '.', tx, ty, (tx - tx0) * TS, (ty - ty0) * TS, 0);   // 🪨 past the map's edge: rock cliffs (12 Dec)
      }
    let wet = false; for (let ty = Math.max(ty0, A.y); ty < ty1 && !wet; ty++) for (let tx = Math.max(tx0, A.x); tx < tx1; tx++) if (G.map.tiles[ty][tx] === 'w') { wet = true; break; }
    if (wet) waterPaint(A, tx0, ty0, tx0 + GCH, ty0 + GCH, 0, 0);
    for (let ty = Math.max(ty0, A.y); ty < ty1; ty++) for (let tx = Math.max(tx0, A.x); tx < tx1; tx++) { const ch = G.map.tiles[ty][tx]; if (ch !== 'w' && !(ch === 'p' && projWalk(tx, ty)) || inTXA(tx, ty)) drawTile(ch, tx, ty, (tx - tx0) * TS, (ty - ty0) * TS, 0); }   // 🔋 battery saver: still water baked in, not redrawn every frame
    if (A.gateS) for (const f of [drawTile, drawEdges]) for (let ty = Math.max(ty0, A.y + A.h); ty < ty0 + GCH; ty++) for (let tx = Math.max(tx0, A.x); tx < tx1; tx++) { const sy = A.y + A.h - 2 + (ty - A.y) % 2, px = (tx - tx0) * TS, py = (ty - ty0) * TS; f === drawTile ? f(G.map.tiles[sy][tx], tx, sy, px, py, 0) : f(tx, sy, px, py); }   // a map you enter from the south: its road and lawn carry on past the gate
    for (let ty = Math.max(ty0, A.y); ty < ty1; ty++) for (let tx = Math.max(tx0, A.x); tx < tx1; tx++) groundDeco(tx, ty, (tx - tx0) * TS, (ty - ty0) * TS);
    for (let ty = Math.max(ty0, A.y); ty < ty1; ty++) for (let tx = Math.max(tx0, A.x); tx < tx1; tx++) drawEdges(tx, ty, (tx - tx0) * TS, (ty - ty0) * TS);
    if (A.kind !== 'room') fallen(A, tx0, ty0);
    if (A.kind !== 'room') for (let ty = Math.max(ty0, A.y) - 1; ty <= ty1; ty++) for (let tx = Math.max(tx0, A.x) - 1; tx <= tx1; tx++) bigDeco(tx, ty, (tx - tx0) * TS, (ty - ty0) * TS);   // 🪵 (ground.js) one square past the piece: an item cut by its edge carries on
    woods(A, tx0, ty0);
  } finally { ctx = mainCtx; }   // no curved blending round ponds, beaches and paths (user-set 17 Dec): sandPass/coastPass in ground.js stay unused
  if (gSun) bakeShadows(g, c.width, A, tx0, ty0, +gSun);
  if (oc) { gCache.delete(old); gFree(oc); }
  gLast.set(cell, key); if (SOFTN.size) SOFT.set(key, [...SOFTN]); else SOFT.delete(key);
  gCache.set(key, c); trimGroundCache();
  // ⚡ hand the finished piece to the GPU once (ImageBitmap): a phone kept many canvases in slow memory and re-sent them every frame (ground 19 ms, 13 Dec)
  if (window.createImageBitmap) createImageBitmap(c).then(b => { if (gCache.get(key) === c) { gCache.set(key, b); c.width = c.height = 0; } else b.close(); }).catch(() => { });
  return c;
}
let bakeBuf = null;
function bakeShadows(g, W, A, tx0, ty0, h) {
  if (!atlasImg) return;
  const off = clamp((h - 12) / 6, -1.2, 1.2), k = 0.45 - off * 0.75, d = 0.32 + Math.abs(off) * 0.28, day = 1 - nightAt(h) / 0.55;   // same sun as the live shadows had
  // 🌫️ soft edges (user 12 Dec: hard-edged shadows read as dark squares on the lawn): the shadows are drawn small, then stretched back
  // smoothed. Drawing them small is also ~5x cheaper (a sun step redraws every piece). A tile of margin so pieces meet without a seam.
  const M = Math.ceil(TS * DPR), WB = W + 2 * M, F = Math.max(3, Math.round(TS * DPR / 7)), sw = Math.ceil(WB / F), z = DPR / F;
  if (!bakeBuf) bakeBuf = document.createElement('canvas');
  if (bakeBuf.width !== sw) bakeBuf.width = bakeBuf.height = sw;
  const b = bakeBuf.getContext('2d'); b.setTransform(1, 0, 0, 1, 0, 0); b.clearRect(0, 0, sw, sw); b.imageSmoothingEnabled = true; b.imageSmoothingQuality = 'medium';
  const inA = (x, y) => x >= A.x && x <= A.x + A.w && y >= A.y && y <= A.y + A.h + .5;
  const near = (x, y) => x > tx0 - 16 && x < tx0 + GCH + 16 && y > ty0 - 12 && y < ty0 + GCH + 1;   // a shadow falls down from its foot (~12 tiles sideways, up to ~10 down): things above this piece reach into it
  let n = 0;
  const one = (name, cx, by, sc = 1) => {
    if (!near(cx, by) || !inA(cx, by)) return;
    const s = atlas.sprites[name]; if (!s || FLAT.test(name)) return;
    const w = s[2] / atlas.tile * TS * sc, hh = s[3] / atlas.tile * TS * sc; if (hh < TS * .7) return;
    b.setTransform(z, 0, -k * z, -d * z, ((cx - tx0) * TS * DPR + M) / F, ((by - ty0) * TS * DPR + M) / F);
    const sa = silOf(s); if (sa) b.drawImage(sa, -w / 2, -hh, w, hh); n++;
  };
  for (const e of G.map.buildings) one(homeSprite(e), e.x + e.w / 2, e.y + e.h + .02, e.sc);
  for (const p of G.props) if (!p.z && !p.until && !p.open && !p.rg && !GROUND_PROP.test(p.s)) one(p.s, p.x, p.y, p.sc);   // props that come and go keep no shadow
  for (const tr of G.trees) one(tr[2], tr[0] + .5, tr[1] + 1.05);
  if (!n) return;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.globalAlpha = 0.3 * day; g.drawImage(bakeBuf, 0, 0, sw, sw, -M, -M, sw * F, sw * F); g.restore();
}
let TXA;   // the toxic forest's rect (found once)
// the ground a tile shows: a post / tree / building square takes the ground around it (drawTile and the edge/curve passes agree on it)
// (in town the server knows it: G.map.und, the ground of server/townplan.js under everything; elsewhere it is guessed from the neighbours)
function groundCh(ch, tx, ty) {
  const u = 'ogBT.'.includes(ch) && G.map.und?.[ty]?.[tx]; if (u && u !== ' ') return u;
  if (ch === 'o' && !roomGrid[ty * G.map.w + tx]) { const n = [tileAt(tx - 1, ty), tileAt(tx + 1, ty), tileAt(tx, ty + 1), tileAt(tx, ty - 1)]; ch = [...',kcp'].find(c => n[0] === c && n[1] === c || n[2] === c && n[3] === c) || (n.some(c => ',kcp'.includes(c)) && (() => { const g = n.filter(c => 'ms.f'.includes(c)), k = c => g.filter(x => x === c).length; return g.sort((x, y) => k(y) - k(x))[0]; })()) || [...',kcp'].find(c => n.includes(c)) || (n.filter(c => c === '.').length >= 2 ? '.' : under(tx, ty)); }   // (a lamp on the grass by a road: grass, not a road square) a post inside a pavement keeps it (not the road beside it); a post at its edge stands on the ground (no stone square under temple lamps)
  if (ch === 'B' || ch === 'T') ch = under(tx, ty);
  if (ch === 'o') ch = 'i';
  if (ch === 'g') ch = '.';
  if (ch === 'p' && projWalk(tx, ty)) ch = 'w';   // 🌉 under the Soi 13 bridge: water (the bridge art is the deck)
  if (ch === 's' && pondRim(tx, ty)) ch = '.';
  if (ch === 'c' && lakeWalk(tx, ty)) ch = '.';   // 🌊 the stone walk round the lake / ponds: lawn now (user 20 Dec)   // 🌊 thin sand ring round a pond: lawn, the grassy bank (edges.webp) hangs over the water (user 20 Dec)
  return ch;
}
const wetBy = (x, y) => { for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (tileAt(x + a, y + b) === 'w') return true; return false; };
// 🌉 piers (user 20 Dec): each run of plank tiles over water is drawn as one wooden pier from tools/cut_pier.py pieces
const PIER_IMG = new Image(), PIER_C = new Map(); let PIER_M = null;
fetch('assets/pier.json?v=2').then(r => r.json()).then(m => { PIER_M = m; PIER_IMG.onload = () => { PIER_IMG.ok = 1; PIER_C.clear(); clearGroundCache(); PCACHE.clear(); };   /* phones keep shore tiles in PCACHE too: a pier baked before its art arrived stayed blank (user 21 Dec) */ PIER_IMG.src = 'assets/pier.webp?v=5'; }).catch(() => {});
// a built town project's walkway (the Soi 13 bridge) is drawn by its own art: piers see water there
function projWalk(x, y) { for (const d of PROJ?.done || []) for (const r of G.projPlace?.[d.id]?.walk || []) if (x >= r[0] && x <= r[2] && y >= r[1] && y <= r[3]) return true; return false; }
const pT = (x, y) => { const c = tileAt(x, y); return c === 'p' && projWalk(x, y) ? 'w' : c === 'o' && G.map.und?.[y]?.[x] === 'p' ? 'p' : c; };   // (planks under something solid, such as the lighthouse, are still the pier)
function pierRect(tx, ty) {
  let x0 = tx, x1 = tx, y0 = ty, y1 = ty;
  while (pT(x0 - 1, ty) === 'p') x0--; while (pT(x1 + 1, ty) === 'p') x1++;
  while (pT(tx, y0 - 1) === 'p') y0--; while (pT(tx, y1 + 1) === 'p') y1++;
  return { x0, y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}
const PU = 64;   // pier canvas: 64 px a tile, one tile of margin round it (shadow, piles in the water)
function pierCanvas(R) {
  const k = G.map.w + ':' + R.x0 + ',' + R.y0; if (PIER_C.has(k)) return PIER_C.get(k);
  let wet = false; for (let y = R.y0 - 1; y <= R.y0 + R.h && !wet; y++) for (let x = R.x0 - 1; x <= R.x0 + R.w; x++) if (pT(x, y) === 'w') { wet = true; break; }
  let c = null;
  if (wet) {
    const U = PU, W = R.w * U, H = R.h * U, c2 = document.createElement('canvas'); c2.width = W + 2 * U; c2.height = H + 2 * U;
    const g = c2.getContext('2d'), M = PIER_M, pc = (n, x, y, w, h) => g.drawImage(PIER_IMG, M[n][0], M[n][1], M[n][2], M[n][3], x, y, w, h);
    const pile = (x, y, h) => {   // a pile standing in the water: wood down to the water line, rings round its foot
      const w = U * .42; pc('pile', x - w / 2, y, w, h);
      g.globalAlpha = .75; pc('ripple', x - U * .42, y + h - U * .2, U * .84, U * .43); g.globalAlpha = 1;
    };
    const shade = (x, y, w, h) => { g.save(); g.filter = 'blur(6px)'; g.fillStyle = 'rgba(8,28,48,.32)'; g.fillRect(x, y, w, h); g.restore(); };
    g.translate(U, U);
    if (R.h >= R.w) {   // runs up-down: head with posts on the land end, deck, the far end on legs over the water
      const top = pT(R.x0, R.y0 - 1) !== 'w', sc = W / 128;
      if (!top) { g.translate(0, H); g.scale(1, -1); }
      let wy = R.h; for (let r = 0; r < R.h; r++) { const yy = top ? R.y0 + r : R.y0 + R.h - 1 - r; if (pT(R.x0 - 1, yy) === 'w' || pT(R.x0 + R.w, yy) === 'w') { wy = r; break; } }
      const y0 = wy * U, hEnd = M.end[3] * sc;
      shade(U * .18, Math.max(y0, U * 1.1), W + U * .12, H - Math.max(y0, U * 1.1) + U * .55);   // no shadow on the head (it rests on the land)
      for (let y = y0 + U * .35; y < H - U * .9; y += U * 1.5) { pile(U * .06, y, U * .85); pile(W - U * .06, y, U * .85); }   // piles along both sides
      const yEnd = H - hEnd * .8;   // the far end's deck stops at the last plank tile, its legs stand in the water below
      g.globalAlpha = .8; for (const fx of [.16, .87]) pc('ripple', W * fx - U * .45, yEnd + hEnd * .9, U * .9, U * .46); g.globalAlpha = 1;
      g.save(); g.beginPath(); g.rect(-U, -U, W + 2 * U, yEnd + hEnd * .5 + U); g.clip();
      for (let y = M.head[3] * sc * .85, i = 0; y < yEnd + hEnd * .5; i++) { const n = i % 3 === 1 ? 'post' : 'deck', h = M[n][3] * sc; pc(n, 0, y, W, h); y += h * .92; }
      g.restore(); pc('end', 0, yEnd, W, hEnd); pc('head', 0, 0, W, M.head[3] * sc);
    } else {   // runs left-right: planks across, piles along the front edge
      const sc = H / M.hdeck[3], w = M.hdeck[2] * sc;
      shade(0, H * .4, W + U * .1, H * .6 + U * .5);
      for (let x = U * .5; x < W; x += U * 1.5) if (pT(R.x0 + Math.floor(x / U), R.y0 + R.h) === 'w') pile(x, H - U * .45, U * .9);
      for (let x = 0; x < W; x += w - 2) pc('hdeck', x, 0, w, H);
    }
    c = c2;
  }
  PIER_C.set(k, c); return c;
}
let PIER_L = null, PIER_LM = null;
function pierRects() {   // every pier on this map (a short list), found once
  if (PIER_LM === G.map) return PIER_L; PIER_LM = G.map; PIER_L = []; const seen = new Set();
  for (let y = 0; y < G.map.h; y++) for (let x = 0; x < G.map.w; x++) if (pT(x, y) === 'p' && !seen.has(x + y * 4096)) {
    const R = pierRect(x, y); for (let b = 0; b < R.h; b++) for (let a = 0; a < R.w; a++) seen.add(R.x0 + a + (R.y0 + b) * 4096); PIER_L.push(R);
  }
  return PIER_L;
}
function pierTile(tx, ty, px, py, tm) {
  if (!PIER_M || !PIER_IMG.ok) return false;
  const R = pierRect(tx, ty), c = pierCanvas(R); if (!c) return false;
  const v = R.h >= R.w, land = v && pT(R.x0, R.y0 - 1) !== 'w' ? pT(tx, R.y0 - 1) : v && pT(R.x0, R.y0 + R.h) !== 'w' ? pT(tx, R.y0 + R.h) : '';
  const head = v && land && (ty === R.y0 && pT(R.x0, R.y0 - 1) !== 'w' || ty === R.y0 + R.h - 1 && pT(R.x0, R.y0 + R.h) !== 'w');
  let un = head ? (pT(R.x0 - 1, ty) === '.' && pT(R.x0 + R.w, ty) === '.' ? '.' : land) : v ? pT(R.x0 - 1, ty) : pT(tx, R.y0 - 1);   // under the pier: the land it starts from at the head, else what lies beside it (water or the shore)
  if (un === '.') tex('g_grass', tx, ty, px, py); else drawTile(!un || un === 'p' || groundCh(un, tx, ty) === 'p' ? 'w' : un, tx, ty, px, py, tm);   /* a plaza tile next to planks reads as planks: never loop back here */
  const S = Math.ceil(TS) + 1; ctx.drawImage(c, (tx - R.x0 + 1) * PU, (ty - R.y0 + 1) * PU, PU, PU, px, py, S, S); return true;
}
function pierWater(tx, ty, px, py) {   // a water tile beside a pier: its shadow and piles
  if (!PIER_M || !PIER_IMG.ok) return;
  for (const R of pierRects()) {
    if (tx < R.x0 - 1 || ty < R.y0 - 1 || tx > R.x0 + R.w || ty > R.y0 + R.h) continue;
    const c = pierCanvas(R); if (!c) continue;
    const x0 = Math.round(px), y0 = Math.round(py);   // edge to edge, no overlap: the see-through shadow would double up on a seam
    ctx.drawImage(c, (tx - R.x0 + 1) * PU, (ty - R.y0 + 1) * PU, PU, PU, x0, y0, Math.round(px + TS) - x0, Math.round(py + TS) - y0);
  }
}
function lakeWalk(tx, ty) {   // cobbles within 2 tiles of a pond, with a lawn near (not a plaza in the sand)
  let w = 0, gr = 0;
  for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) { const c = tileAt(tx + a, ty + b); if (c === 'w') w = 1; else if (c !== 's' && MAT(c) === 'grass') gr = 1; }
  return w && gr;
}
function pondRim(tx, ty) {   // sand one tile wide between a lawn (or the walk beside it) and a pond (not a beach: no sand behind the water side)
  let w = 0, gr = 0;
  for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) { const c = tileAt(tx + a, ty + b); if (c === 'w' && Math.abs(a) < 2 && Math.abs(b) < 2) w = 1; else if (c !== 's' && MAT(c) === 'grass') gr = 1; }   // a lawn within 2 tiles (the lake's stone walk lies between)
  if (!w || !gr) return false;
  for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (tileAt(tx + a, ty + b) === 'w' && tileAt(tx - a, ty - b) === 's' && !wetBy(tx - a, ty - b)) return false;
  return true;
}
function drawTile(ch, tx, ty, px, py, tm) {
  ch = groundCh(ch, tx, ty);
  if (TXA === undefined) TXA = G.areas?.find(a => a.id === 'toxic') || null;
  if (TXA && tx >= TXA.x && ty >= TXA.y && tx < TXA.x + TXA.w && ty < TXA.y + TXA.h && tex(ch === 'm' || ch === 'c' ? 'tx_g2' : 'tx_g1', tx, ty, px, py)) return;   // ☠️ poisoned ground (the slime pools are props with their own rim: tx_puddle)
  const S = Math.ceil(TS) + 1;
  const hk = ch === 'i' || ch === '#' ? hTile(roomGrid[ty * G.map.w + tx], tx, ty) : '';   // 🏡 a home's ground floor not open yet
  if (hk === 'void') { ctx.fillStyle = '#1d1a22'; ctx.fillRect(px, py, S, S); return; }
  if (hk) ch = '#';
  switch (ch) {
    case 'm': if (tex('g_dirt', tx, ty, px, py)) return;   // 🟫 dirt: the winding park paths + the ranch's pig yard (falls back to the lawn until the atlas has it)
    case '.': {   // one lawn under everything; clover / dots / flowers sit on it as soft patches (no tile squares)
      tex('g_grass', tx, ty, px, py); const v = hash(tx, ty);
      const o = ch === 'm' ? (v < .7 ? 'g_grass3' : v < .85 ? 'g_grass_dots' : '') : v < .1 ? 'g_grass_dots' : v < .16 ? 'g_grass_flowers' : v < .3 ? 'g_grass3' : '';
      if (o) blendTex(o, 'blob', tx, ty, px, py); return;
    }
    case 's': tex('g_sand', tx, ty, px, py); return;
    case 'k': tex('g_terracotta', tx, ty, px, py); return;
    case 'c': tex('g_cobble', tx, ty, px, py); return;
    case 'p': if (!pierTile(tx, ty, px, py, tm)) tex('g_planks', tx, ty, px, py); return;
    case ',': {
      tex('g_sidewalk', tx, ty, px, py);
      const hz = tileAt(tx - 1, ty) === '=' && tileAt(tx + 1, ty) === '=', vt = tileAt(tx, ty - 1) === '=' && tileAt(tx, ty + 1) === '=';
      if (hz || vt) { if (!tex('g_asphalt', tx, ty, px, py)) { ctx.fillStyle = '#41464e'; ctx.fillRect(px, py, S, S); } }   // a pavement square between two roads is plain road: no zebra stripes (user 17 Dec)
      return;
    }
    case '=': {
      if (!tex('g_asphalt', tx, ty, px, py)) { ctx.fillStyle = '#41464e'; ctx.fillRect(px, py, S, S); }
      const v = hash(tx, ty); ctx.fillStyle = 'rgba(255,255,255,.05)'; ctx.fillRect(px + v * TS * .7, py + (1 - v) * TS * .7, 3, 3);
      const zc = zebraAt(tx, ty);
      if (zc) { ctx.fillStyle = 'rgba(240,242,244,.92)'; for (let i = 0; i < 3; i++) zc === 'v' ? ctx.fillRect(px + (i + .2) * TS / 3, py + 1, TS / 6, TS - 2) : ctx.fillRect(px + 1, py + (i + .2) * TS / 3, TS - 2, TS / 6); return; }
      return;   // no yellow lane lines (user-set 17 Dec)
    }
    case 'w': {
      // deeper (darker) the further from land
      const dep = waterDepth(tx, ty);
      if (tex('g_water', tx, ty, px, py)) { if (dep) { ctx.fillStyle = `rgba(20,60,110,${dep * .07})`; ctx.fillRect(px, py, S, S); } }   // 🎨 painted water (tools/add_ground_cozy2.py), darker further out
      else { ctx.fillStyle = ['#5cb3e3', '#4aa2da', '#3d8fd1', '#3480c4', '#2c72b6'][dep]; ctx.fillRect(px, py, S, S); }
      const ph = Math.sin(tm * 1.5 + tx * .9 + ty * 1.7);
      if (dep >= 3 && hash(tx, ty) < .12) { const sp = (tm * .8 + hash(ty, tx) * 6) % 6; if (sp < 1) { ctx.fillStyle = `rgba(255,255,255,${.5 * (1 - sp)})`; ctx.fillRect(px + TS * .3, py + TS * .4, TS * .4 * (1 - sp * .5), Math.max(2, TS / 14)); } }
      ctx.fillStyle = 'rgba(255,255,255,.22)'; ctx.fillRect(px + TS * (.2 + ph * .1), py + TS * .3, TS * .35, Math.max(2, TS / 16));
      ctx.fillStyle = 'rgba(20,60,120,.18)'; ctx.fillRect(px + TS * .5, py + TS * (.7 + ph * .05), TS * .3, Math.max(2, TS / 16));
      if (',.sk'.includes(tileAt(tx, ty - 1))) { ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.fillRect(px, py, S, Math.max(2, TS / 12)); }
      return;
    }
    case 'i': { const rm = roomGrid[ty * G.map.w + tx]; if (rm?.rk === 'haunt' && HG_FLOOR.naturalWidth) { ctx.imageSmoothingEnabled = false; ctx.drawImage(HG_FLOOR, (tx % 2) * 48, (ty % 2) * 48, 48, 48, px, py, S, S); return; }
      if (!tex((rm?.rk === 'house' && houseStyle(rm)[0]) || (rm?.rk === 'ghq' && ghqSt(rm, 0)) || FLOOR[rm?.rk] || 'fl_wood', tx, ty, px, py)) { ctx.fillStyle = '#b89a78'; ctx.fillRect(px, py, S, S); }
      if (!(rm?.rk === 'house' && houseStyle(rm)[0]) && !(rm?.rk === 'ghq' && ghqSt(rm, 0))) { ctx.fillStyle = 'rgba(112,80,59,.22)'; ctx.fillRect(px, py, S, S); }   // ☕ warm wash over shop floors (players' own floors stay as chosen)
      return; }
    case 'D': { tex('fl_wood', tx, ty, px, py); ctx.fillStyle = 'rgba(160,40,40,.55)'; ctx.fillRect(px + 2, py + TS * .2, TS - 4, TS * .6); return; }
    case '#': {
      const rm = roomGrid[ty * G.map.w + tx];
      if (rm && (hk === 'back' || !hk && ty === rm.y && tx > rm.x && tx < rm.x + rm.w - 1 || rm.rk === 'ghq' && ghqSt(rm, 1) && tileAt(tx, ty + 1) === 'i')) {   // 🎨 a gang HQ's wall sits inside its slot: the row above the floor
        // back wall: wallpaper with a faint pattern, a chair rail, a darker wainscot and a skirting board
        if (rm.rk === 'haunt' && HG_WALL.naturalWidth) { ctx.imageSmoothingEnabled = false; ctx.drawImage(HG_WALL, (tx % 4) * 24, 0, 24, 96, px, py - TS, S, TS * 2); ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.fillRect(px, py + TS * .9, S, TS * .1); return; }   // 🏚️ painted teak planks
        const hw = rm.rk === 'house' ? G.shop.hwalls?.[houseStyle(rm)[1]] : rm.rk === 'ghq' && ghqSt(rm, 1) ? G.shop.hwalls?.[ghqSt(rm, 1)] : rm.rk === 'haunt' ? { c: '#5b3f2c', pat: 'plank' } : null, c = hw?.c || warmWall(WALL[rm.rk] || '#dddddd');   // 🏚️ the haunted house: old dark teak planks
        // the back wall stands taller than one tile: an upper band (with a cornice) above the room
        ctx.fillStyle = shade(c, .05); ctx.fillRect(px, py - TS, S, S);
        ctx.fillStyle = 'rgba(255,255,255,.10)'; for (let i = 0; i < 4; i++) ctx.fillRect(px + i * TS / 4 + TS / 8 - 1, py - TS + TS * .2, 2, TS * .8);
        ctx.fillStyle = shade(c, -.5); ctx.fillRect(px, py - TS, S, TS * .1);
        ctx.fillStyle = c; ctx.fillRect(px, py, S, S);
        ctx.fillStyle = 'rgba(255,255,255,.10)'; for (let i = 0; i < 4; i++) ctx.fillRect(px + i * TS / 4 + TS / 8 - 1, py + 3, 2, TS * .5);
        ctx.fillStyle = shade(c, -.18); ctx.fillRect(px, py + TS * .6, S, TS * .3);
        ctx.fillStyle = shade(c, .12); ctx.fillRect(px, py + TS * .58, S, Math.max(2, TS * .05));
        ctx.fillStyle = shade(c, -.45); ctx.fillRect(px, py + TS * .88, S, TS * .12);
        ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.fillRect(px, py, S, Math.max(2, TS * .06));
        if (hw?.pat) wallPat(hw, px, py, S, tx); else if (!hw && WALL_PAT[rm.rk]) wallPat({ c, pat: WALL_PAT[rm.rk] }, px, py, S, tx);
      } else if (rm) {
        // side and front walls: one solid wall with a wooden trim where it meets the floor
        ctx.fillStyle = '#2F2119'; ctx.fillRect(px, py, S, S);
        const fl = (dx, dy) => 'ioD'.includes(tileAt(tx + dx, ty + dy));
        ctx.fillStyle = '#70503B';
        if (fl(1, 0)) ctx.fillRect(px + TS - TS * .14, py, TS * .14 + 1, S);
        if (fl(-1, 0)) ctx.fillRect(px, py, TS * .14, S);
        if (fl(0, -1)) ctx.fillRect(px, py, S, TS * .14);
      } else { ctx.fillStyle = '#2a2730'; ctx.fillRect(px, py, S, S); ctx.fillStyle = '#3a3542'; ctx.fillRect(px + 2, py + 2, TS - 4, TS - 4); }
      return;
    }
    case ' ': ctx.fillStyle = '#07090c'; ctx.fillRect(px, py, S, S); return;
    default: ctx.fillStyle = '#5e9b57'; ctx.fillRect(px, py, S, S);
  }
}
function houseInfo(b) {
  const h = wd?.houses?.[b.house]; if (!h) return { label: '🏠' };
  const [owner, cf] = h, mine = me && me.house === b.house;
  if (!owner) return { label: '🌱 ที่ว่าง' };
  return { label: `🏠 บ้าน${owner}`, stars: cf, mine };
}
// village homes take the look of their level; an empty plot is roped-off ground with a little sign
function homeSprite(b) {
  const i = b.house ?? b.yhouse; if (i === undefined) return b.sprite;
  const h = wd?.houses?.[i]; if (!h || !h[0]) return b.house !== undefined ? 'v_plot' : b.sprite;
  return G.homeLv?.[(h[11] || 1) - 1]?.spr || b.sprite;
}
// the words on a building's blank sign board: [name, small line, board's height above the foot in the picture's own tiles]
const BWORD = { b_police2_f: ['สถานีตำรวจ', 'POLICE', 2.24] };
function drawBuildingSprite(b, X, Y) {
  drawHome(b, X, Y);
  const w = BWORD[b.sprite]; if (w) { const cx = (b.x + b.w / 2) * TS + X, cy = (b.y + b.h - w[2] * (b.sc || 1)) * TS + Y, k = TS * (b.sc || 1); ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#6b2233';
    ctx.font = `700 ${Math.round(k * .32)}px 'Kodchasan','Noto Sans Thai',sans-serif`; ctx.fillText(w[0], cx, cy - k * .06); ctx.fillStyle = '#4a3a2c'; ctx.font = `700 ${Math.round(k * .15)}px 'Kodchasan',sans-serif`; ctx.fillText(w[1], cx, cy + k * .22); ctx.restore(); }
  if (b.house !== undefined && wd?.houses?.[b.house]?.[0]) spr('o_mailbox', b.x + b.w / 2 + 2.9, b.y + b.h + .3, X, Y);   // 📮 a letterbox where somebody lives
}
function drawHome(b, X, Y) {
  const sp = homeSprite(b), plot = sp === 'v_plot';
  const s = atlas && atlasImg && atlas.sprites[sp], cx = (b.x + b.w / 2) * TS + X, by = (b.y + b.h + .02) * TS + Y;
  if (s && !plot && !drawArea?.kind?.startsWith?.('room')) softShadow(cx, by - TS * .1, b.w * TS * .56, TS * .45, .3);   // the building's foot on the ground
  const k = b.sc && sp === b.sprite ? b.sc : 1;   // 📏 the new pictures grown to the characters' size (server/data.js BSC)
  if (plot && spr(sp, b.x + b.w / 2, b.y + b.h, X, Y)) return ctx.save(), ctx.font = `bold ${Math.round(TS * .32)}px sans-serif`, ctx.textAlign = 'center', ctx.textBaseline = 'middle', ctx.fillStyle = '#4a2a12', ctx.fillText('ที่ว่าง', cx, by - TS * 3), ctx.restore();   // written on its board
  if (s && !FX_LOW && spr(sp, b.x + b.w / 2, b.y + b.h + .02, X, Y, k)) { const w = s[2] / atlas.tile * TS * k, h = s[3] / atlas.tile * TS * k; bldShade(s, Math.round(cx - w / 2), Math.round(by - h), Math.round(w), Math.round(h)); return; }
  if (!spr(sp, b.x + b.w / 2, b.y + b.h + .02, X, Y, k)) { ctx.fillStyle = '#8a7a6a'; ctx.fillRect(b.x * TS + X, b.y * TS + Y, b.w * TS, b.h * TS); }
}
function drawBuildingSign(b, X, Y) {
  const sn = homeSprite(b), s = atlas?.sprites[sn]; const hTiles = s ? s[3] / atlas.tile * (b.sc && sn === b.sprite ? b.sc : 1) : b.h;
  const cx = (b.x + b.w / 2) * TS + X, top = (b.y + b.h - hTiles) * TS + Y;
  if (sn === 'v_plot') return;
  if (b.house !== undefined) {
    const h = houseInfo(b);
    sign(h.label + (h.stars ? ` ⭐${h.stars}` : ''), cx, top - TS * .1, { size: TS * .26, bg: h.mine ? 'rgba(255,201,77,.95)' : h.forSale ? 'rgba(40,120,70,.95)' : undefined, color: h.mine ? '#2F2119' : undefined, hang: !h.mine && !h.forSale });
    return;
  }
  if (b.deco && !b.label) return;
  if (b.renov) { sign(`🚧 ${b.label} · ปิดปรับปรุง`, cx, top - TS * .15, { size: TS * .32, bg: 'rgba(150,90,10,.92)', border: '#ffc94d88' }); return; }
  if (b.deco) { ctx.globalAlpha = .75; sign(`${b.icon} ${b.label}`, cx, top - TS * .1, { size: TS * .26, hang: 1 }); ctx.globalAlpha = 1; return; }
  const open = isOpen(b.id);
  sign(`${b.icon} ${b.label}${open ? '' : ' · ปิด'}`, cx, top - TS * .15, { size: TS * .34, bg: open ? undefined : 'rgba(110,40,32,.9)', hang: 1 });
  const o = G.hours[b.id]; if (o && o[1] - o[0] < 24) sign(`${hhmm(o[0])}–${hhmm(o[1])}`, cx, top + TS * .32, { size: TS * .22, bg: 'rgba(38,27,20,.7)' });
}
