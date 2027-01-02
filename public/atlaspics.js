// 🖼️ icons on the canvas: the page's own pixel icons (assets/icons.webp, game.js PXI) in place of the phone's emoji, on name boards and place markers
const PXC = keepBm(lateImg(new Image(), 'assets/icons.webp?v=12'));
const PXA = { '📖': '📚', '💺': '🪑', '🏟': '🪑', '🏃': '👟', '🚴': '🏋', '🧘': '🙏', '⛲': '🪙', '🕵': '🔍' };   // place markers without a picture of their own: the nearest one
const pxAt = ic => { if (!PXI.map || !PXC.naturalWidth) return; const e = ic.replace(/\uFE0F/g, ''); return PXI.map[e] ?? PXI.map[PXA[e]]; };
const pxDraw = (g, i, x, y, s) => g.drawImage(PXC.bm || PXC, i % PXI.cols * 64, Math.floor(i / PXI.cols) * 64, 64, 64, x - s / 2, y - s / 2, s, s);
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
fetch('assets/pets.json?v=12').then(r => r.json()).then(j => { PET_AT = j; }).catch(() => { });
// 🐾 pets.webp is big (≈21 MB once decoded): fetched the first time a pet is actually drawn, not for everyone at login.
// Unpacked from the file itself (off the main thread): cut straight from an <img>, every piece decoded the whole sheet again and froze the game (2 s on a slow phone, right at the end of loading)
const unpack = async url => createImageBitmap(await (await fetch(url)).blob());
// 🧊 a big picture that is drawn all the time is kept unpacked: of an <img> the browser throws the unpacked copy away when room is short and unpacks it again in the middle of a picture
// (a phone stood still 250-280 ms, owner's second video 1 Jan). the town sheet takes 260 ms to unpack even on a computer. Not on iPhones and phones with 2 GB or less: their room for pictures is small.
const keepPix = (url, put) => { if (!IOS && (navigator.deviceMemory || 4) > 2 && window.createImageBitmap) unpack(url).then(put).catch(() => { }); };
function keepBm(im) { im.addEventListener('load', () => keepPix(im.src, b => { im.bm?.close(); im.bm = b; })); return im; }   // im.bm = its unpacked copy: draw `im.bm || im`
let petAsked = false; const petGet = () => {
  if (petImg || petAsked) return petImg; petAsked = true; const url = 'assets/pets.webp?v=16', cut = s => { const H = PET_RW * (PET_AT?.cell || 64); return Promise.all([...Array(Math.ceil(s.height / H))].map((_, i) => createImageBitmap(s, 0, i * H, s.width, Math.min(H, s.height - i * H)))); };
  unpack(url).then(b => cut(b).then(c => { petImg = c; b.close(); })).catch(() => { const im = new Image(); im.onload = () => { PET_RW = 1e9; petImg = [im]; }; im.onerror = () => { petAsked = false; }; im.src = url; });
  return petImg;
};
// 📱 phones get the half-size atlas (~25 MB decoded instead of ~100 MB: iPhones were reloading to a white screen, and it draws faster);
// halving every sprite rectangle and the tile size keeps every draw call the same
const HALF_ATLAS = TOUCH_UI || IOS || LITE;
getJson(`assets/atlas.json?v=${AV}l`).then(j => {
  if (HALF_ATLAS) { j.tile /= 2; for (const k in j.sprites) j.sprites[k] = j.sprites[k].map(v => v / 2); }
  for (const k in j.veh) 'sfb'.split('').forEach((v, i) => { const n = `w_${k}_${v}`, s = j.sprites[n]; j.sprites[n] = [s[0], s[1], ...j.veh[k][i].map(x => HALF_ATLAS ? x / 2 : x)]; GARDEN_NEW.add(n); });   // 🚗 the rides redrawn (2 Jan): their own size, only from their own files
  for (const n in j.furn) { const s = j.sprites[n] || [0, 0]; j.sprites[n] = [s[0], s[1], ...j.furn[n].map(x => HALF_ATLAS ? x / 2 : x)]; GARDEN_NEW.add(n); FURN_NEW.add(n); }   // 🪑 the furniture redrawn (2 Jan, tools/cut_furniture.py), the same way
  HDN = new Set([...(j.hd || []), ...FURN_NEW, ...'b_gym2_f busstop foodtruck icecream tx_gate hu_1 hu_2 hu_3 hu_4 hu_5 hu_6 hu_7 hu_8 hu_9 hu_10 b_market h_cottage1_f h_cottage2_f h_cottage3_f h_cottage4_f h_gable_blue_f h_gable_red_f yg_house yg_mill tx_arch v_gate v_booth rb_coop rb_sty rb_barn postbox kiosk w_lotus w_lotus2 w_reeds w_turtle s_buoy s_rocks s_island s_sail s_boat s_raft tx_puddle tx_big tx_arch tx_bones tx_skull v_clothes v_booth v_gate i_bin_yellow i_bin_blue tuft signpost i_gift1 i_gift2 i_ball w_sleigh_s w_krathong w_lantern manhole l_pebbles l_steps l_petals v_fence b_cs1_f v_side'.split(' ')]); atlas = j;
  const base = 'assets/' + (SNOW ? 'atlas_snow' : 'atlas');
  const url = base + (HALF_ATLAS ? '_half' : '') + '.webp?v=' + AV;
  const plain = () => {
    if (!HALF_ATLAS) return bootImg(url).then(im => { atlasImg = im; });
    // An image request can stall without firing onerror. Keep the original
    // running and use the small sheet until the sharper image arrives.
    const im = new Image();
    let started = false;
    const rescue = () => {
      if (started || atlasImg) return;
      started = true;
      bootImg(base + '_lite.webp?v=' + AV, 15000).then(small => {
        if (atlasImg) return;
        const c = document.createElement('canvas');
        c.width = j.size[0] / 2; c.height = j.size[1] / 2;
        const put = m => c.getContext('2d').drawImage(m, 0, 0, c.width, c.height); put(small);
        atlasImg = c; KEPT.push(() => { if (atlasImg === c) bootImg(base + '_lite.webp?v=' + AV, 15000).then(put); });
      });
    };
    // First visit: the small sheet (0.65 MB) opens the town, the sharper one (2.6 MB) comes quietly once the player is in it (2 Jan: everybody waited for it behind the loading bar).
    // Whoever has it already takes it from the phone. Not on iPhones: both at once is too much memory for them.
    const seen = put => { try { return put ? localStorage.setItem('lt_atl', url) : localStorage.getItem('lt_atl') === url; } catch { return true; } };
    if (!IOS && !seen()) {
      rescue(); const t0 = performance.now(), go = setInterval(() => {
        if (!(atlasImg && me && !LD.on) && !(performance.now() - t0 > 6500 && !atlasImg)) return; clearInterval(go);
        im.onload = () => { seen(1); const was = atlasImg; atlasImg = im; if (was?.getContext) was.width = was.height = 0; keepPix(url, b => { atlasImg = b; }); };
        im.onerror = () => { }; im.fetchPriority = 'low'; im.src = url;
      }, 1500);
      return;
    }
    const timer = setTimeout(rescue, 6500);
    im.onload = () => { clearTimeout(timer); seen(1); atlasImg = im; keepPix(url, b => { atlasImg = b; }); };
    im.onerror = () => { clearTimeout(timer); rescue(); };
    im.fetchPriority = 'high';
    im.src = url;
  };
  late(() => { if (HALF_ATLAS) plain(); else unpack(url).then(b => { atlasImg = b; }).catch(plain); });   // PC: decoded once and kept (a plain image of this size was re-decoded on first use / after the browser dropped it: 100+ ms freezes)
});
// 📱 phones: buildings, trees, props and cars are drawn from their own full-size file (assets/bld/), loaded when near and dropped when far,
// so they stay sharp (the half atlas made shops blurry) without the memory of the full atlas; until one arrives the half atlas stands in
// 🪑🌳 furniture, trees, fences and garden pieces have 2.5x pictures of its own (tools/sharp_furniture.py; names in atlas.json `hd`), like the ridden vehicles below: every screen draws those
// (a name with a small stand-in in town_previews.webp always loads its own file: with the battery saver off, computers kept the 62-px stand-in for ever and the buildings were a blur, user 28 Dec)
let HDN = new Set(); const isHD = name => HDN.has(name) || RIDEN.test(name) || townPreviewIndex.has(name);
const SHARP_OK = (name, s) => HDN.has(name) || townPreviewIndex.has(name) || s[2] * s[3] >= 250 && !name.startsWith('g_') && !name.startsWith('fl_');   // half-atlas size; tools/build_half_atlas.py exports the same set (1000+ px full size)
// Current art while individual HD files decode. Rebuild with tools/town_previews.js.
const townPreviewIndex = new Map();
getJson('assets/props/town_previews.json?v=' + AV).then(names => {
  names.forEach((name, i) => townPreviewIndex.set(name, i));
}).catch(() => {}); // the standard atlas remains available offline
const townPreview = keepBm(new Image());
townPreview.src = 'assets/props/town_previews.webp?v=' + AV;
const BLDI = new Map(), BLDQ = []; let bldBusy = 0, bldT = 0;   // name -> { img, ok, used } · waiting names · loads in flight · seconds tick
// 🌿 the plant shop's old pieces, redrawn (tools/cut_garden.py, 1 Jan): their files are new, the atlas still has the old small pictures, so nothing is shown until the file is in
const GARDEN_V = '-g2', GARDEN_NEW = new Set('o_hedgecube o_topiary o_hedgering o_grass stump hay o_planter o_lplanter o_roses o_potflower x_fern x_bonsai x_tree x_plant x_vases x_flowers o_potpalm o_pottree o_fountain2 o_fountain3 pond o_birdstatue o_catstatue o_tap o_bowlpot o_cactus o_slide o_gate fence_bamboo fence_iron o_bench o_woodtable o_rosearch o_pergola o_mailbox y_sprk1 y_sprk2 xj_lantern xh_hmal xh_hmal_s xh_hmal_b xh_hlmp xh_hlmp_s xh_hlmp_b xh_hbar xh_hbar_s xh_hbar_b xh_gpln xh_gpln_s xh_gpln_b'.split(' '));
const FURN_V = '-f3', FURN_NEW = new Set();   // filled from atlas.json `furn`. Bump FURN_V after a new cut
const bldTag = n => FURN_NEW.has(n) ? FURN_V : GARDEN_NEW.has(n) ? GARDEN_V : n.startsWith('sv_') ? '-s3' : n.startsWith('pg_') || n.startsWith('d_ferry') ? '-s1' : '';   // pg_ -s1: the giant toys redrawn sharp 1 Jan (tools/plush_sharp.py)
let gardenRects = null; const gardenPic = s => { if (!gardenRects) gardenRects = new Map([...GARDEN_NEW].map(n => [atlas.sprites[n], n])); const n = gardenRects.get(s); return n ? bldImg(n) : null; };   // the new picture for an atlas place (shadows)
// 🚗 what players ride has 3x pictures of its own (tools/sharp_vehicles.py), the fish statues too (tools/cut_fish_statues.py): used on every screen, computers too. Bump VEH_V after a new cut
const VEH_V = 's2', RIDEN = /^(w_[a-z0-9]+_[sfb]|st_[a-z]{4,})$/;
const sharpImg = (name, s) => seaHas(SEA.k, name) ? bldImg(name) : (HALF_ATLAS || isHD(name)) && SHARP_OK(name, s) ? bldImg(name) : null;
setInterval(() => bldT++, 1000);
const BLDBAD = {};
function bldPump() {
  while (bldBusy < (performance.now() < roomRush ? 12 : 4) && BLDQ.length) {
    const e = BLDI.get(BLDQ.shift()); if (!e || e.img.src) continue;
    // A fast ride can leave a backlog of sprites no longer in view.
    if (bldT - e.used > 1) { BLDI.delete(e.n); continue; }
    bldBusy++;
    const done = ok => {
      e.img.onload = e.img.onerror = null;   // eviction clears src and can fire another error
      bldBusy--;
      if (ok) e.ok = true; else { e.bad = true; const n = BLDBAD[e.n] = (BLDBAD[e.n] || 0) + 1; if (n < 6) setTimeout(() => BLDI.get(e.n) === e && BLDI.delete(e.n), 3000 * n); }   // a dropped line: asked again while it is in view
      bldPump();
    };
    e.img.onload = () => (e.img.decode ? e.img.decode() : Promise.resolve()).then(() => done(1), () => done(1));   // decode before the first draw: no hitch mid-frame
    e.img.onerror = () => done(0); const veh = RIDEN.test(e.n); e.img.src = e.n.startsWith('indoor/') ? 'assets/' + e.n + '.webp?v=3' : seaSrc(e.n) || `assets/bld/${e.n}${SNOW && !isHD(e.n) ? '_s' : ''}.webp?v=${veh ? VEH_V : AV}${bldTag(e.n)}`;
  }
}
function bldImg(name) {
  let e = BLDI.get(name);
  if (!e) { e = { n: name, img: new Image(), ok: false, used: bldT }; BLDI.set(name, e); BLDQ.push(name); bldPump(); }
  e.used = bldT; if (!e.ok) return null;
  if (!e.shown && !name.startsWith('indoor/')) { const n = performance.now(); if (n - bldShowT < 90) return null; bldShowT = n; e.shown = true; }   // first draw uploads the big picture to the GPU: one new one per ~90 ms (riding fast brought several in one frame: 400 ms hitches on old phones), the half atlas stands in meanwhile
  return e.img;
}
let bldShowT = 0;
// 🏪 a shop's own pictures (assets/indoor/) are ready before the room is seen (user 27 Dec: the old furniture showed first and changed piece by piece):
// they start loading when you stand by its door, the black moment of walking in waits for them (1.5 s at most), a piece that is later still stays away until it is here
let roomRush = 0; const roomAsk = new Map();   // roomRush: until when twelve load at a time · room id -> names of its pictures
const roomNames = r => { let L = roomAsk.get(r.id); if (!L) roomAsk.set(r.id, L = r.kind !== 'room' || /^(house|condounit|ghq)$/.test(r.rk) ? [] : [...new Set(['plaques', 'textiles', ...(r.furniture || []).map(f => f[0]).filter(k => !k.startsWith('w_') && !floorTextiles.test(k))])].map(k => 'indoor/' + k)); return L; };
// 🪑 a home: what stands in it now (its redrawn pieces have no old picture to stand in)
const homeNames = r => r.rk === 'house' ? [...new Set(roomFurniture.filter(f => FURN_NEW.has(f[0]) && f[1] >= r.x && f[1] < r.x + r.w && f[2] >= r.y && f[2] <= r.y + r.h).map(f => f[0]))].slice(0, 60) : [];
function roomReady(r) { let ok = true; for (const n of [...roomNames(r), ...homeNames(r)]) { if (!BLDI.has(n)) roomRush = performance.now() + 3000; bldImg(n); const e = BLDI.get(n); if (!e.ok && !e.bad) ok = false; else if (e.ok) e.shown = true;   /* all at once, not one after another */ } return ok; }
setInterval(() => { for (const [k, e] of BLDI) if (!e.keep && bldT - e.used > 30 && (e.ok || e.bad)) { e.img.src = ''; BLDI.delete(k); } }, 10e3);   // not drawn for 30 s = far away: let it go
setInterval(() => {
  const m = typeof P !== 'undefined' && P.get(myId); if (!m || !atlas) return; const r = roomOf(m.x, m.y); if (r) return void roomReady(r);   // (a piece out of sight is kept too)
  if (m.veh) return;   // riding past a row of shops loads nothing extra
  let d = 4, to = ''; for (const s of G.stations) if (s.type === 'door' && s.house === undefined) { const q = Math.hypot(s.x - m.x, s.y - m.y); if (q < d) { d = q; to = s.to; } }
  const n = to && G.areas.find(a => a.id === to); if (n) roomReady(n);
}, 500);
// 🔍 a thing in town at the size it has on the screen, kept (like chBig for the figures, pchar.js): copying 1:1 costs about a quarter of stretching it every picture (fountain, shabu pot, 2 Jan).
// Made the second time in a row the same size is asked for, two a picture at most; not the whole houses (too big to keep), and only so many pixels in all.
const picBigs = new Set(), PIC_ONE = 3e5, PIC_ALL = IOS ? 1.5e6 : 4e6; let picPx = 0, picN = 0, picAt = 0;
const picDrop = im => { const c = im._big?.im; picBigs.delete(im); im._big = null; if (c) { picPx -= c.width * c.height; c.width = c.height = 0; } };
function picDraw(im, dx, dy, dw, dh) {
  const q = im.naturalWidth > dw * DPR * 1.7, w = Math.round(dw * DPR), h = Math.round(dh * DPR);
  if (ctx === mainCtx && w * h <= PIC_ONE && w && h) {
    let b = im._big; if (b && (b.w !== w || b.h !== h)) { picDrop(im); b = null; }
    if (!b) im._big = { w, h, im: null };
    else if (!b.im) {
      const t = performance.now(); if (t - picAt > 30) { picAt = t; picN = 0; }
      if (picN++ < 2) {
        const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = w; c.height = h; g.imageSmoothingEnabled = true; g.imageSmoothingQuality = q ? 'medium' : 'low'; g.drawImage(im, 0, 0, w, h);
        b.im = c; picPx += w * h; picBigs.add(im); while (picPx > PIC_ALL) picDrop(picBigs.values().next().value);
      }
    }
    if (b?.im) { picBigs.delete(im); picBigs.add(im); return void ctx.drawImage(b.im, dx, dy, dw, dh); }
  }
  if (q) ctx.imageSmoothingQuality = 'medium'; ctx.drawImage(im, dx, dy, dw, dh); if (q) ctx.imageSmoothingQuality = 'low';
}
// draw atlas sprite `name` (rect s) at dx,dy,dw,dh: the sharp single file on phones once it is in, else the atlas
function aDraw(name, s, dx, dy, dw, dh, indoor = false) {
  const bi = indoor ? bldImg('indoor/' + name) : sharpImg(name, s); ctx.imageSmoothingEnabled = true;   // (some pixel-art drawers leave it off: cars came out blocky)
  if (!bi && !indoor && townPreviewIndex.has(name) && !FURN_NEW.has(name)) {
    if (townPreview.naturalWidth) {
      const i = (SEA.k === 'w' ? townPreviewIndex.get('w/' + name) : undefined) ?? townPreviewIndex.get(name);
      ctx.drawImage(townPreview.bm || townPreview, i % 16 * 64 + 1, Math.floor(i / 16) * 64 + 1, 62, 62, dx, dy, dw, dh);
      return;
    }
    if (!townPreview.complete) return;
  }
  // Indoor art uses 96 pixels per tile even on HALF_ATLAS, anchored on its bottom centre.
  if (bi && indoor) {
    const k = indoor === true ? 1 : indoor, w = Math.round(bi.naturalWidth * TS / 96 * k), h = Math.round(bi.naturalHeight * TS / 96 * k);   // (indoor = its size, 📏 data_sizes.js)
    dx += Math.round((dw - w) / 2); dy += dh - h; dw = w; dh = h;
  }
  if (!bi && !indoor && GARDEN_NEW.has(name) && (name.startsWith('w_') || FURN_NEW.has(name) || !BLDI.get(name)?.bad)) return;
  if (!bi && indoor && !BLDI.get('indoor/' + name)?.bad) return;   // on its way: nothing, never last month's picture
  if (bi) picDraw(bi, dx, dy, dw, dh); else ctx.drawImage(atlasImg, s[0], s[1], s[2], s[3], dx, dy, dw, dh);
}
let TEXA = null;   // the ground/floor textures come from a small full-size sheet (sharp on phones; on every screen since 20 Dec, so new ground art only touches atlas_tex.webp: tools/ground_tex.py)
getJson(`assets/atlas_tex.json?v=${AV}`).then(j => { const im = new Image(); im.onload = () => { TEXA = { ...j, img: im }; seaGround(); clearGroundCache(); }; lateImg(im, 'assets/' + (SNOW ? 'atlas_snow' : 'atlas') + '_tex.webp?v=' + AV + 'g3'); /* g1: ground art 20 Dec, bump after tools/ground_tex.py (the big atlas keeps AV) */ }).catch(() => { });   // ❄️ the snowy atlas is baked ahead (tools/build_snow_atlas.js): building it on the phone ran iPhones out of memory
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
function spr(name, cx, by, X, Y, scale = 1, indoor = false) {
  if (name[0] === 'b' && name[1] === 'n' && name[2] === '_') return benchSpr(name, cx, by, X, Y, scale);
  if (!indoor && SEA.k === 'h' && SEA_ALT[name]) { const al = seaAlt(name, cx, by); if (al && seaPut(al, cx, by, X, Y, scale)) return true; }   // 🌸 in flower (season.js)
  const s = atlas && atlasImg && atlas.sprites[name]; if (!s) return false;
  const w = s[2] / atlas.tile * TS * scale, h = s[3] / atlas.tile * TS * scale;
  aDraw(name, s, Math.round(cx * TS + X - w / 2), Math.round(by * TS + Y - h), Math.round(w), Math.round(h), indoor && scale);
  return true;
}
// 🪑 the benches (assets/benches.webp): wood / stone, seen from the front, the back and both sides
let BNJ = null, BNIMG = null, bnAsked = false;
function benchSpr(name, cx, by, X, Y, scale = 1) {
  if (!bnAsked) { bnAsked = true; artSheet('assets/benches.json?v=1', seaFile('benches'), (im, j) => { BNJ = j; BNIMG = im; }); }
  const s = BNJ?.s[name]; if (!s) return false;
  const w = s[2] / BNJ.tile * TS * scale, h = s[3] / BNJ.tile * TS * scale;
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
function sprF(name, cx, by, X, Y, flip, indoor = false, scale = 1) {   // a sprite, mirrored left-right when flip is set (turned furniture)
  if (!flip) return spr(name, cx, by, X, Y, scale, indoor);
  const px = Math.round(cx * TS + X); ctx.save(); ctx.translate(px, 0); ctx.scale(-1, 1); const r = spr(name, 0, by, 0, Y, scale, indoor); ctx.restore(); return r;
}
// Small outcrops on the outer cliffs and mineral seams in the poisoned woods.
function rockDetail(name, tx, ty, px, py) {
  const cliff = name === 'g_cliff', trail = name === 'tx_g2';
  const t = hash(tx - 12, ty + 8) * 2;
  if (!cliff && t > (trail ? .48 : .72)) return;
  ctx.save();
  ctx.translate(px + TS * (.38 + .48 * hash(tx, ty + 9)), py + TS * (.38 + .48 * hash(tx + 7, ty)));
  ctx.scale(TS / 48, TS / 48);
  if (cliff) {
    ctx.scale(t > .5 ? -1 : 1, .7 + .5 * t);
    ctx.fillStyle = '#56444294';
    ctx.beginPath();
    ctx.moveTo(-14, -2);
    ctx.lineTo(-7, -8);
    ctx.lineTo(9, -6);
    ctx.lineTo(14, 2);
    ctx.lineTo(6, 10);
    ctx.lineTo(-10, 6);
    ctx.fill();
    ctx.fillStyle = SEA.k === 'w' ? '#e0edf5' : '#d8b991';
    ctx.beginPath();
    ctx.moveTo(-14, -2);
    ctx.lineTo(-7, -8);
    ctx.lineTo(9, -6);
    ctx.lineTo(4, 0);
    ctx.fill();
    ctx.strokeStyle = '#f3dbbb99';
    ctx.beginPath();
    ctx.moveTo(4, 0);
    ctx.lineTo(6, 8);
    ctx.stroke();
  } else {
    ctx.strokeStyle = '#342c43ab';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-10, 4);
    ctx.lineTo(-2, 1);
    ctx.lineTo(-4, -3);
    ctx.lineTo(7, -6);
    ctx.stroke();
    ctx.strokeStyle = trail ? '#ccb784' : '#bcdc52';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = trail ? '#97795f' : '#c1e969';
    ctx.beginPath();
    ctx.ellipse(5, 3, 2 + t, 1.6, 0, 0, 7);
    ctx.fill();
  }
  ctx.restore();
}
function tex(name, tx, ty, px, py) {
  const T = TEXA?.sprites[name], s = T || atlas && atlasImg && atlas.sprites[name]; if (!s) return false;
  const q = T ? TEXA.tile : atlas.tile, img = T ? TEXA.img : atlasImg;
  // sample 1px inside each quarter: the lossy atlas bleeds a little at sprite edges, which showed as lines between tiles
  // (only the outer rim of the 2x2 block is skipped, so the pattern runs on unbroken across the middle of the block: no grid on cobbles)
  const ix = tx & 1, iy = ty & 1;
  ctx.drawImage(img, s[0] + (ix ? q : 1), s[1] + (iy ? q : 1), q - 1, q - 1, Math.floor(px), Math.floor(py), Math.ceil(TS) + 1, Math.ceil(TS) + 1);
  if (name === 'g_cliff' || name === 'tx_g1' || name === 'tx_g2') rockDetail(name, tx, ty, px, py);
  return true;
}
// your own house: the floor / wallpaper picked for this storey (wd.houses[i][14] = { storey: [floor, wall] })
// shop / home-menu preview of a floor (the real floor texture) or a wallpaper (its colour and pattern)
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