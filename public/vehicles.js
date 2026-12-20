'use strict';
// 🚗 vehicle sprites and drawing (part of game.js, split out 12 Dec: the server puts it back in place, see server/static.js)
// ---- vehicles: atlas sprites w_<key>_s (side, faces left) / _f (front) / _b (back)
const vehSpr = (key, view) => atlas?.sprites?.[`w_${key}_${view === 'side' ? 's' : view === 'front' ? 'f' : 'b'}`];
const VEH_SCALE = { tuktuk: 1.3, golf: 1.3, msaucer: 1.5 };   // 🛺 roofed rides drawn bigger so the driver's head fits under the roof
const vehH = (key, view) => { const s = vehSpr(key, view); return s ? s[3] / atlas.tile * TS * (VEH_SCALE[key] || 1) : TS; };
const VEH_FACE_R = new Set([]);   // side sprites drawn facing right (the rest face left)
// some top views only have one picture for both directions: flip it so the nose points the way you drive
const VEH_FLIP_B = new Set([]), VEH_FLIP_F = new Set([]);   // _B: the picture has the nose down; _F: nose up
let VEH_HUE = 0;   // 🎨 the paint (hue degrees) of the ride being drawn now
function hueRot(g, deg) {   // rotate every pixel's hue (greys stay grey), like CSS hue-rotate; works on every phone
  const c = g.canvas, d = g.getImageData(0, 0, c.width, c.height), px = d.data, r = deg * Math.PI / 180, cs = Math.cos(r), sn = Math.sin(r);
  const m = [.213 + cs * .787 - sn * .213, .715 - cs * .715 - sn * .715, .072 - cs * .072 + sn * .928, .213 - cs * .213 + sn * .143, .715 + cs * .285 + sn * .14, .072 - cs * .072 - sn * .283, .213 - cs * .213 - sn * .787, .715 - cs * .715 + sn * .715, .072 + cs * .928 + sn * .072];
  for (let i = 0; i < px.length; i += 4) { if (!px[i + 3]) continue; const R = px[i], G2 = px[i + 1], B2 = px[i + 2];
    px[i] = m[0] * R + m[1] * G2 + m[2] * B2; px[i + 1] = m[3] * R + m[4] * G2 + m[5] * B2; px[i + 2] = m[6] * R + m[7] * G2 + m[8] * B2; }
  g.putImageData(d, 0, 0);
}
function drawVeh(key, view, faceLeft, px, py, glow) {
  const flipY = view === 'back' && VEH_FLIP_B.has(key) || view === 'front' && VEH_FLIP_F.has(key);
  const s = flipY || view === 'back' && VEH_FLIP_F.has(key) ? vehSpr(key, 'front') : vehSpr(key, view); if (!s || !atlasImg) return;
  const sc = VEH_SCALE[key] || 1, w = Math.round(s[2] / atlas.tile * TS * sc), h = Math.round(s[3] / atlas.tile * TS * sc);
  ctx.save(); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'medium'; ctx.translate(px, py + TS * .06); if (view === 'side' && !faceLeft !== VEH_FACE_R.has(key)) ctx.scale(-1, 1);
  if (flipY) { ctx.translate(0, -h); ctx.scale(1, -1); }
  if (VEH_HUE) {   // 🎨 painted: recoloured once, cached (glow drawn after so it keeps its own colour)
    const vk = `w_${key}_${s === vehSpr(key, 'side') ? 's' : s === vehSpr(key, 'front') ? 'f' : 'b'}`, pad = glow ? Math.ceil(TS * .6) : 0;
    const bi = HALF_ATLAS && SHARP_OK(vk, s) && bldImg(vk), c = glowGet(`vpaint|${vk}|${VEH_HUE}|${glow || ''}|${bi ? 1 : 0}`, w, h, pad, g => {
      const t = document.createElement('canvas'); t.width = Math.ceil(w * DPR); t.height = Math.ceil(h * DPR); const tg = t.getContext('2d'); tg.imageSmoothingQuality = 'high';
      bi ? tg.drawImage(bi, 0, 0, t.width, t.height) : tg.drawImage(atlasImg, s[0], s[1], s[2], s[3], 0, 0, t.width, t.height); hueRot(tg, VEH_HUE);   // the sharp picture when it is in
      if (glow) { g.shadowColor = glow; g.shadowBlur = TS * .4; g.drawImage(t, 0, 0, w, h); } g.drawImage(t, 0, 0, w, h);
    });
    ctx.drawImage(c, -w / 2 - pad, -h - pad, w + pad * 2, h + pad * 2);
  } else if (glow) {   // the sprite with its coloured glow, painted once (two blurred passes, like before) and reused
    const vk = `w_${key}_${s === vehSpr(key, 'side') ? 's' : s === vehSpr(key, 'front') ? 'f' : 'b'}`, bi = HALF_ATLAS && SHARP_OK(vk, s) && bldImg(vk);
    const pad = Math.ceil(TS * .6), c = glowGet(`veh|${key}|${s[0]},${s[1]}|${glow}|${bi ? 1 : 0}`, w, h, pad, g => {   // redrawn once the sharp picture is in
      g.shadowColor = glow; g.shadowBlur = TS * .4; for (let i = 0; i < 2; i++) bi ? g.drawImage(bi, 0, 0, w, h) : g.drawImage(atlasImg, s[0], s[1], s[2], s[3], 0, 0, w, h);
    });
    ctx.drawImage(c, -w / 2 - pad, -h - pad, w + pad * 2, h + pad * 2);
  } else aDraw(`w_${key}_${s === vehSpr(key, 'side') ? 's' : s === vehSpr(key, 'front') ? 'f' : 'b'}`, s, Math.round(-w / 2), Math.round(-h), w, h);
  ctx.restore();
}
const petOnBike = p => { const v = p.pt && p.veh && G.shop?.vehicles?.[p.veh]; return !!(v && v.kind === 'moto' && !v.mount && p.veh !== 'escoot' && p.veh !== 'sleigh' && !p.pose && !roomOf(p.x, p.y)) && ![...P.values()].some(o => o.ps === p.id); };
function drawPetSeat(q, x, y, view, faceLeft) {   // a pet sitting on the bike's back seat (first frame of its walk sheet)
  const meta = PET_AT?.pets[q.id]; if (!meta || !petGet()) return;
  const C = PET_AT.cell, size = TS * .82 * meta.sz, g = view === 'back' ? 1 : view === 'side' ? 2 : 0, bob = Math.sin(performance.now() / 160) * TS * .015;
  ctx.save(); ctx.translate(Math.round(x), Math.round(y + bob)); if (view === 'side' && faceLeft !== PET_FACE_L.has(q.id)) ctx.scale(-1, 1);
  petDraw(ctx, g * 4 * C, meta.row * C, C, C, -size / 2, -size, size, size); ctx.restore();
}
// 🛸 the pilot sits in the UFO's glass dome: the upper body shows through the glass (clipped to the dome), a soft glass sheen on top
function ufoPilot(p, px, py, k, view, faceLeft) {
  const sp = vehSpr('ufo', view); if (!sp) return;
  const w = sp[2] / atlas.tile * TS, h = sp[3] / atlas.tile * TS, top = py + TS * .06 - h, cy = top + h * .2, rx = w * .17, ry = h * .17;
  ctx.save(); ctx.beginPath(); ctx.ellipse(px, cy, rx, ry, 0, 0, 7); ctx.clip();
  if (view === 'back') {   // flying up: the pilot's seat back hides them, only the seat shows
    const sw = rx * 1.3, sh = ry * 1.1, sx = px - sw / 2, sy = cy - ry * .2, rr = sw * .32;
    const sg = ctx.createLinearGradient(sx, 0, sx + sw, 0); sg.addColorStop(0, '#3a2f5c'); sg.addColorStop(.5, '#6b5aa6'); sg.addColorStop(1, '#3a2f5c');
    ctx.fillStyle = sg; ctx.beginPath(); ctx.roundRect(sx, sy, sw, sh, [rr, rr, 2, 2]); ctx.fill();
    ctx.strokeStyle = 'rgba(20,14,40,.8)'; ctx.lineWidth = Math.max(1, TS * .025); ctx.stroke();
    ctx.strokeStyle = 'rgba(200,190,255,.45)'; ctx.lineWidth = Math.max(1, TS * .015); ctx.beginPath(); ctx.moveTo(px, sy + sh * .18); ctx.lineTo(px, sy + sh); ctx.stroke();
  } else drawCharTo(ctx, p, px, top + h * .42, k * .8, view === 'side' ? 'side' : view, 0, faceLeft);
  ctx.restore();
  ctx.save(); const g = ctx.createLinearGradient(px - rx, cy - ry, px + rx, cy + ry); g.addColorStop(0, 'rgba(225,240,255,.38)'); g.addColorStop(.5, 'rgba(190,215,255,.12)'); g.addColorStop(1, 'rgba(170,150,255,.22)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(px, cy, rx, ry, 0, 0, 7); ctx.fill(); ctx.restore();
}
// 🛺 open vehicles (tools/add_veh_set4.py): the driver sits inside. Per view [x toward the nose (× width), seat height (× height), how much of the vehicle's bottom covers the legs (× height)]
const SEAT_IN = {
  tuktuk: { side: [.2, .1, .36], front: [0, .12, .4], back: [0, .14, .48] },
  samlor: { side: [.12, .34, .3], front: [0, .3, .35], back: [0, .3, .5] },
  golf:   { side: [.08, .1, .4], front: [0, .12, .4], back: [0, .16, .48] },
  etaen:  { side: [.1, .26, .45], front: [0, .26, .45], back: [0, .3, .55] },
  // 🪄 fancy mounts (tools/add_mounts.py): stand on / sit in them; glass = the dome redrawn see-through over the rider (× its alpha)
  msword:  { side: [.1, .5, 0], front: [0, .45, 0], back: [0, .3, 0] },
  mstaff:  { side: [0, .55, 0], front: [0, .5, 0], back: [0, .5, 0] },
  mcloud:  { side: [0, .5, .3], front: [0, .45, .32], back: [0, .45, .32] },
  mcarpet: { side: [0, .55, 0], front: [0, .62, 0], back: [0, .62, 0] },   // stand in the middle of the carpet, not on its front fringe
  mbroom:  { side: [0, .3, .55], front: [0, .08, .5], back: [0, .3, .5] },
  mlotus:  { side: [0, .26, .55], front: [0, .26, .55], back: [0, .26, .5], cut: [[0, .5], [.2, .45], [.3, .39], [.4, .52], [.5, .41], [.6, .52], [.7, .39], [.8, .45], [1, .5]] },   // cut: the front petals' tips (x, y from the top) instead of a straight line
  mhover:  { side: [0, .48, 0], front: [0, .3, .55], back: [0, .3, .3], cut: { front: [[0, .35], [.25, .35], [.3, .5], [.7, .5], [.75, .35], [1, .35]] } },
  msaucer: { side: [0, .24, .5], front: [0, .24, .5], back: [0, .24, .5], glass: .45 },
  mduck:   { side: [-.06, .25, .5], front: [0, .4, .62], back: [0, .22, .5], cut: { side: [[0, .55], [.4, .55], [.5, .5], [.55, .47], [.65, .45], [.8, .47], [.85, .5], [1, .45]], front: [[0, .62], [.12, .6], [.18, .5], [.2, .35], [.25, .22], [.35, .15], [.5, .13], [.65, .15], [.75, .22], [.8, .35], [.82, .5], [.88, .6], [1, .62]], back: [[0, .6], [.15, .55], [.3, .5], [.5, .48], [.7, .5], [.85, .55], [1, .6]] } },
};
function drawSeated(p, so, px, py, k, view, faceLeft) {
  const c = so[view] || so.side, h = vehH(p.veh, view), w = (vehSpr(p.veh, view)?.[2] || 48) / atlas.tile * TS * (VEH_SCALE[p.veh] || 1);
  drawVeh(p.veh, view, faceLeft, px, py, G.shop?.vehicles?.[p.veh]?.aura);
  drawCharTo(ctx, p, px + (view === 'side' ? (faceLeft ? -1 : 1) * c[0] * w : 0), py - c[1] * h, k, view, 0, faceLeft);
  if (so.glass) { ctx.save(); ctx.globalAlpha = so.glass; ctx.beginPath(); ctx.rect(px - w, py - h * 1.2, w * 2, h * (1.2 - c[2])); ctx.clip(); drawVeh(p.veh, view, faceLeft, px, py); ctx.restore(); }   // 🛸 the glass dome over the pilot
  ctx.save(); ctx.beginPath();
  const cut = Array.isArray(so.cut) ? so.cut : so.cut?.[view], fl = view === 'side' && !faceLeft;   // the side picture is flipped when facing right
  if (cut) { const x0 = px - w / 2, y0 = py + TS * .06 - h; const X = u => x0 + (fl ? 1 - u : u) * w; cut.forEach(([u, v], i) => ctx[i ? 'lineTo' : 'moveTo'](X(u), y0 + v * h)); ctx.lineTo(X(cut[cut.length - 1][0]), py + TS * .4); ctx.lineTo(X(cut[0][0]), py + TS * .4); ctx.closePath(); }   // 🪷 follow the petals
  else ctx.rect(px - w, py - c[2] * h, w * 2, c[2] * h + TS * .3);
  ctx.clip(); drawVeh(p.veh, view, faceLeft, px, py); ctx.restore();   // the vehicle's lower part over the legs
}
function drawRide(p, v, px, py, k, view, dir) {
  const faceLeft = dir === 'left', t = performance.now();
  if (v.kind === 'heli') py -= TS * (1.2 + Math.sin(t / 420) * .12);           // hovering above its shadow
  if (v.mount) py -= TS * (.14 + Math.sin(t / 480) * .05);                       // 🪄 fancy mounts float a little
  if (v.aura) {                                                                  // 💎 specials glow around their outline + sparkles
    if (v.kind !== 'moto' || view !== 'side' && p.veh === 'sleigh') drawVeh(p.veh, view, faceLeft, px, py, v.aura);   // a bike glows later, tilted with the wheelie
    const h = vehH(p.veh, view), w = (vehSpr(p.veh, view)?.[2] || 48) / atlas.tile * TS;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 7; i++) { const ph = (t / 1400 + i / 7) % 1, x = px + Math.sin(i * 2.4 + t / 900) * w * .48, y = py - h * (.1 + ph * .9);
      ctx.fillStyle = v.aura; ctx.globalAlpha = .9 * (1 - ph); ctx.beginPath(); ctx.arc(x, y, Math.max(1.2, TS * .06 * (1 - ph * .5)), 0, 7); ctx.fill(); }
    ctx.restore();
    if (p.veh === 'ufo') ufoPilot(p, px, py, k, view, faceLeft);
    if (v.kind !== 'moto') return;
  }
  if (SEAT_IN[p.veh]) return drawSeated(p, SEAT_IN[p.veh], px, py, k, view, faceLeft);   // 🛺 open vehicles: the driver shows
  if (v.kind !== 'moto') return drawVeh(p.veh, view, faceLeft, px, py);          // in a car you only see the car
  if (p.veh === 'sleigh' && view !== 'side') {                                   // 🛷 front / back: the sleigh behind, the rider sitting in it, its lower half (panel / sack) over the legs
    const h = vehH('sleigh', view), w = (vehSpr('sleigh', view)?.[2] || 48) / atlas.tile * TS;
    drawVeh('sleigh', view, faceLeft, px, py); drawCharTo(ctx, p, px, py - h * .32, k, view, 0, faceLeft);
    ctx.save(); ctx.beginPath(); ctx.rect(px - w, py - h * .5, w * 2, h * .6); ctx.clip(); drawVeh('sleigh', view, faceLeft, px, py); ctx.restore();
    return;
  }
  const lift = p.veh === 'escoot' ? TS * .12 : p.veh === 'sleigh' ? TS * .55 : TS * .32;   // 🛷 sit up in the sleigh                          // sit on the seat / stand on the deck
  const pil = [...P.values()].find(o => o.ps === p.id), back = faceLeft ? 1 : -1; // someone riding pillion sits behind
  const wl = p.whlT && t < p.whlT ? Math.sin((1 - (p.whlT - t) / 1400) * Math.PI) : 0;   // a wheelie: the front wheel up for a moment
  ctx.save();
  if (wl) { if (view === 'side') { const rx = px + back * TS * .55; ctx.translate(rx, py); ctx.rotate(back * wl * .5); ctx.translate(-rx, -py); } else ctx.translate(0, -wl * TS * .25); }
  const pq = !pil && petOnBike(p) && PETST.get(p.id);   // 🐶 an empty back seat: your pet rides along
  const sw = p.veh === 'saleng' && view !== 'side' ? (vehSpr(p.veh, view)?.[2] || 48) / atlas.tile * TS : 0;   // 🛵 saleng front/back: rider on the bike (right), passenger in the sidecar (left)
  const pilAt = () => pil ? drawCharTo(ctx, pil, px + (view === 'side' ? back * TS * .44 : -sw * .14), py - lift - TS * (view === 'side' ? .04 : .12), k, view, 0, faceLeft) : pq && drawPetSeat(pq, px + (view === 'side' ? back * TS * .62 : 0), py - lift - TS * (view === 'side' ? .06 : .1), view, faceLeft);
  if (view !== 'back' && !(pq && view === 'side')) pilAt();
  drawCharTo(ctx, p, px + (view === 'side' ? (faceLeft ? TS * .12 : -TS * .12) : sw * .26), py - lift, k, view, 0, faceLeft);
  if (view === 'back' || pq && view === 'side') pilAt();   // a pet on the rack shows behind the rider's back
  drawVeh(p.veh, view, faceLeft, px, py, v.aura);                                 // the bike in front hides the legs (💎 specials with their glow)
  ctx.restore();
}
const SEAT_LEGS = .45;
// re-dye a sprite frame: the rider's green turned orange (the rival riders); cached per frame
let DYE = new WeakMap();   // per frame canvas: a frame dropped from the cache takes its dyed copy with it (a Map kept both forever → iPhones ran out of canvas memory: black screen)
function dyeFrame(fr, dye) {
  let m = DYE.get(fr); if (m) return m;
  const c = document.createElement('canvas'); c.width = fr.width; c.height = fr.height; const g = c.getContext('2d'); g.drawImage(fr, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height), a = d.data;
  for (let i = 0; i < a.length; i += 4) {
    if (!a[i + 3]) continue;
    const r = a[i], gg = a[i + 1], b = a[i + 2], mx = Math.max(r, gg, b), mn = Math.min(r, gg, b);
    if (gg !== mx || mx - mn < 45) continue;                 // only clearly green pixels
    const v = mx / 255, sat = (mx - mn) / mx;
    a[i] = Math.round(255 * v); a[i + 1] = Math.round(255 * v * (1 - sat * .55)); a[i + 2] = Math.round(255 * v * (1 - sat * .95));
  }
  g.putImageData(d, 0, 0); DYE.set(fr, c); return c;
}
const NW_K = 1.15;   // the new body is drawn 1.15× (about the feet): shoulders as wide as the old body's, head bigger
const nwMonk = () => !!CH_ATLAS?.nwS?.has('monk');   // 🙏 new-body monk sheet (own face + skin, no hair); old monk.webp only before it
const MONK_LOOK = { shirt: '#f0a03a', pants: '#e08a26', hair: '#d9a77c' };
// most outfit / uniform sheets have the hair painted into the sprite (no hair mask layer), so a dyed colour never showed.
// Recolour it: inside the base sprite's hair area, pixels that look like the painted brown hair (warm, darkish) are re-tinted
const HAIR_MASKED = {}, HAIR_MASK = {};
function sheetHasHair(sheet) {
  if (sheet in HAIR_MASKED) return HAIR_MASKED[sheet];
  const { w, h } = CH_ATLAS, S = chSrc(sheet + 'down0'); if (!S) return false;   // (sheet still loading: ask again later)
  const c = document.createElement('canvas'); c.width = w; c.height = h; const t = c.getContext('2d', { willReadFrequently: true });
  t.drawImage(S.img, 3 * w, S.y, w, h, 0, 0, w, h); const d = t.getImageData(0, 0, w, h).data;
  let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) n++;
  return HAIR_MASKED[sheet] = n > 50;
}
const HAIR_HAT = { scrubs: 1, detective: 1, farmer: 1, fisher: 1, cowboy: 1, scout: 1, beggar: 1, magician: 1, police: 1, chef: 1, rider: 1, pilot: 1, santa: 1 }, HAIR_NONE = { admin: 1, thief: 1, panda: 1, bear: 1, catsuit: 1, cathood: 1, chicken: 1 };   // hats: dye only the hair below the brim · hood / mask: none shows
function hairFix(fr, outfit, step, gender, lk) {
  const sh = outfit.slice(0, -1).replace(/^f(?=[a-z]{3})/, m => CH_ATLAS.rows[outfit.slice(1) + 'down0'] !== undefined ? '' : m);
  if (!lk.hair || lk.hair === 'brown' || HAIR_NONE[sh]) return fr;
  const own = sheetHasHair(outfit);   // the sheet has its own hair layer (already dyed): only fix painted hair sticking out of it
  const y0 = HAIR_HAT[sh] ? FEM_HAT : 0;
  const key = `H|${outfit}|${step}|${gender}|${lk.hair}|${lk.shirt}|${lk.pants}`; let c = chGet(key); if (c) return c;
  const { w, h, rows } = CH_ATLAS, base = (gender === 'f' && rows['f:' + step] !== undefined ? 'f:' : '') + step;
  const mk = own ? outfit + step : base, m = HAIR_MASK[mk] || (HAIR_MASK[mk] = charLayer(mk, 3, 'hair', { hair: '#ffffff' }).getContext('2d').getImageData(0, 0, w, h).data);
  c = document.createElement('canvas'); c.width = w; c.height = h; const t = c.getContext('2d', { willReadFrequently: true }); t.drawImage(fr, 0, 0);
  const im = t.getImageData(0, 0, w, h), d = im.data, hx = lookColor('hair', lk.hair), C = [1, 3, 5].map(i => parseInt(hx.slice(i, i + 2), 16));
  const isHair = i => { const r = d[i], gg = d[i + 1], b = d[i + 2]; return d[i + 3] && !(Math.max(r, gg, b) > 135 || r + 8 < gg || gg + 8 < b || r - b > 120); };   // not hair: hats, halos, skin, coloured caps
  // the sheet's own hairdo can reach past the base hair area (buns, ponytails, wavy hair): grow the area along connected
  // hair-coloured pixels (a few px at most), so one head never ends up with two colours
  const sel = new Uint8Array(w * h), q = [];
  for (let p = y0 * w; p < w * h; p++) if (m[p * 4 + 3] && (own || isHair(p * 4))) { sel[p] = own ? 2 : 1; q.push(p, 0); }   // 2 = dyed already, leave as is
  for (let k = 0; k < q.length; k += 2) {
    const p = q[k], dep = q[k + 1]; if (dep >= 10) continue;
    const x = p % w, y = (p / w) | 0;
    for (const n of [x > 0 ? p - 1 : -1, x < w - 1 ? p + 1 : -1, y > y0 ? p - w : -1, y < FEM_NECK ? p + w : -1]) if (n >= 0 && !sel[n] && isHair(n * 4)) { sel[n] = 1; q.push(n, dep + 1); }
  }
  for (let i = y0 * w * 4; i < d.length; i += 4) {
    if (sel[i >> 2] !== 1) continue;
    const r = d[i], gg = d[i + 1], b = d[i + 2];
    const v = Math.min(255, Math.round((r * 2 + gg * 3 + b * 4) / 9 * 255 / 70));
    d[i] = v * C[0] / 255 | 0; d[i + 1] = v * C[1] / 255 | 0; d[i + 2] = v * C[2] / 255 | 0;
  }
  t.putImageData(im, 0, 0); return chPut(key, c);
}
// skin tone: sprites are drawn with one warm skin; other tones recolour the skin pixels (keeping their shading) per frame
// 🎨 dyed shop outfits: only the cloth pixels marked in the atlas 'dye' column (tools/dye_masks.py) take the new hue,
// so skin, hair, eyes and outlines never change; white cloth gets a soft tint on outfits marked wt
const OF_DYE = new WeakMap(), OF_MASK = new Map();
function dyeMask(frame) {
  let m = OF_MASK.get(frame); if (m) return m;
  const { w, h } = CH_ATLAS, L = CH_ATLAS.layers.length, S = chSrc(frame); if (!S || L < 5) return null;
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(S.img, 4 * w, S.y, w, h, 0, 0, w, h);
  m = g.getImageData(0, 0, w, h).data; OF_MASK.set(frame, m); return m;
}
function outfitDye(fr, frame, hue, wt, cut) {
  let m = OF_DYE.get(fr); if (!m) OF_DYE.set(fr, m = {}); const key = hue + '|' + cut; if (m[key]) return m[key];
  const mk = dyeMask(frame); if (!mk) return fr;
  const c = document.createElement('canvas'); c.width = fr.width; c.height = fr.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(fr, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height), a = d.data, H = hue / 60, k6 = Math.floor(H) % 6, f = H - Math.floor(H);
  for (let i = cut * c.width * 4; i < a.length; i += 4) {
    if (a[i + 3] < 40 || mk[i + 3] < 128) continue;
    const r = a[i], gg = a[i + 1], b = a[i + 2], mx = Math.max(r, gg, b), mn = Math.min(r, gg, b), v = mx / 255;
    let s = mx ? (mx - mn) / mx : 0;
    if (s <= .2 && !(wt && v > .55)) continue;
    if (s < .15) s = .3;
    const p = v * (1 - s), q = v * (1 - s * f), t = v * (1 - s * (1 - f));
    const [R, G2, B2] = [[v, t, p], [q, v, p], [p, v, t], [p, q, v], [t, p, v], [v, p, q]][k6];
    a[i] = R * 255; a[i + 1] = G2 * 255; a[i + 2] = B2 * 255;
  }
  g.putImageData(d, 0, 0); return (m[key] = c);
}
// 👤 your own character's thin outline (#211824), built once per frame picture
const RIM = new WeakMap();
function rimOf(fr) {
  let c = RIM.get(fr); if (c) return c;
  c = document.createElement('canvas'); c.width = fr.width + 4; c.height = fr.height + 4; const g = c.getContext('2d');
  for (const [dx, dy] of [[0, 2], [4, 2], [2, 0], [2, 4], [1, 1], [3, 1], [1, 3], [3, 3]]) g.drawImage(fr, dx, dy);
  g.globalCompositeOperation = 'source-in'; g.fillStyle = '#211824'; g.fillRect(0, 0, c.width, c.height);
  g.globalCompositeOperation = 'destination-out'; g.drawImage(fr, 2, 2);
  RIM.set(fr, c); return c;
}
const SKIN_REF = [239, 150, 94], SKIN_COL = { fair: [247, 205, 176], light: [242, 185, 141], brown: [185, 112, 63], dark: [127, 74, 43] };
const skinMemo = new WeakMap();
function isSkin(r, g, b) {
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b); if (mx < 150 || r !== mx) return false;
  const s = (mx - mn) / mx; if (s < .45 || s > .76) return false;
  const h = 60 * (g - b) / (mx - mn); return h >= 12 && h <= 32;     // the sprites' orange-tan skin (some job sheets, e.g. fisher, paint it up to 30°: ≤28 left their faces patchy); hair, shoes, khaki and straw fall outside
}
const SKIN_NEW = [248, 208, 176];
function isSkinNew(r, g, b) { const mx = Math.max(r, g, b), mn = Math.min(r, g, b); if (mx < 150 || r !== mx) return false; const s = (mx - mn) / mx; if (s < .19 || s > .45) return false; const h = 60 * (g - b) / (mx - mn); return h > 10 && h < 36; }   // (s ≥ .19: cream aprons, lace and chef whites are not skin)
function skinFix(fr, tone, nw, frame) {
  const T = SKIN_COL[tone]; if (!T || !fr) return fr;
  let m = skinMemo.get(fr); if (!m) skinMemo.set(fr, m = {}); if (m[tone]) return m[tone];
  const REF = nw ? SKIN_NEW : SKIN_REF, ok = nw ? isSkinNew : isSkin;   // the new body (tools/build_newchar.py) has its own paler skin
  const c = document.createElement('canvas'); c.width = fr.width; c.height = fr.height;
  const t = c.getContext('2d', { willReadFrequently: true }); t.drawImage(fr, 0, 0);
  const im = t.getImageData(0, 0, c.width, c.height), d = im.data, L0 = REF[0] * .3 + REF[1] * .55 + REF[2] * .15;
  const W = c.width, n = d.length / 4, sk = new Uint8Array(n), cl = nw && frame && c.width === CH_ATLAS.w ? dyeMask(frame) : null;   // new body: the sheet's cloth mask (col 4) is never skin (cream coats, gold badges)
  for (let j = 0; j < n; j++) { const i = j * 4; if (cl && cl[i + 3] >= 128) { sk[j] = 3; continue; } if (d[i + 3] >= 40 && ok(d[i], d[i + 1], d[i + 2])) sk[j] = 1; }
  if (nw) for (let j = 0; j < n; j++) {   // new body: the soft edge pixels next to skin (eyes, brows, blush, fringe line) are part skin: recolour them too, or they stay pale on dark tones
    if (sk[j] === 1) continue; const i = j * 4; if (d[i + 3] < 40) continue;   // (cloth-mask pixels too: hair and collar edges blended into the skin)
    if (!(sk[j - 1] === 1 || sk[j + 1] === 1 || sk[j - W] === 1 || sk[j + W] === 1)) continue;
    const r = d[i], g = d[i + 1], b = d[i + 2], mx = Math.max(r, g, b), mn = Math.min(r, g, b); if (mx < 80 || r !== mx) continue;
    const s = (mx - mn) / mx, h = mx === mn ? 0 : 60 * (g - b) / (mx - mn); if (s < .06 || s > .56 || h < -12 || h > 36) continue;
    if (sk[j] === 3 && r * .3 + g * .55 + b * .15 > L0 * .92) continue;   // cloth next to a hand (cream coat) is not a skin edge: only darker blends
    sk[j] = 2;
  }
  for (let j = 0; j < n; j++) {
    if (sk[j] !== 1 && sk[j] !== 2) continue; const i = j * 4;
    const k = (d[i] * .3 + d[i + 1] * .55 + d[i + 2] * .15) / L0;
    d[i] = Math.min(255, T[0] * k); d[i + 1] = Math.min(255, T[1] * k); d[i + 2] = Math.min(255, T[2] * k);
  }
  t.putImageData(im, 0, 0); return (m[tone] = c);
}
// 😊 facial expressions (assets/faces.webp, tools/build_faces.py): on a front-view frame the old eyes, brows and mouth are found
// (the two dark eye blobs either side of the face's middle), painted over with the face's own skin, and the expression's
// features are drawn on, lined up on the eyes. Cached per frame canvas and expression.
let EXPR = null;
{ const im = new Image(); fetch('assets/faces.json?v=2').then(r => r.json()).then(j => { im.onload = () => { EXPR = { ...j, im }; }; im.src = 'assets/faces.webp?v=2'; }).catch(() => { }); }
const EMO_FACE = { '😊': 'happy', '😜': 'wink', '😘': 'love', '☺️': 'happy', '😢': 'cry', '😵': 'surprised', '😠': 'angry', '😴': 'sleepy', '🤩': 'laugh', '💡': 'happy', '😅': 'happy', '✌️': 'happy', '🫰': 'love', '👏': 'laugh', '😀': 'happy', '😂': 'laugh', '😍': 'love', '❤️': 'love', '😎': 'wink', '😭': 'cry', '😡': 'angry', '😱': 'surprised', '💤': 'sleepy', '🎉': 'laugh', '👍': 'happy', '👋': 'happy', '🙏': 'happy', '🔥': 'angry', '🤔': 'shy' };
function exprOf(p) {
  if (!p || p.zb || p.hg) return '';
  if (p.face && performance.now() < (p.faceT || 0)) return p.face;
  if (p.emo && performance.now() < p.emoT && EMO_FACE[p.emo]) return EMO_FACE[p.emo];
  const pose = p.pose;
  if (pose === 'bed' || pose === 'hosp' || pose === 'veg') return 'sleepy';
  if ((p.dz || []).length) return 'sick';
  if (pose === 'fun') return 'laugh';
  if (pose === 'seat' || pose === 'rest') return 'happy';
  if (p.id != null && p.id === myId && me) { if (me.health < 25) return 'sick'; if (me.energy < 12) return 'sleepy'; if (me.happy < 20) return 'cry'; if (me.happy < 40 || me.hunger < 15) return 'sad'; }
  return '';
}
const faceMemo = new WeakMap();
function faceFind(fr) {   // where the eyes are on this frame (null: none found, e.g. a mask or a helmet)
  const X0 = 44, Y0 = 50, w = 40, h = 28, c = fr.getContext ? fr.getContext('2d', { willReadFrequently: true }) : null; if (!c) return null;
  const d = c.getImageData(X0, Y0, w, h).data, px = (x, y) => (y * w + x) * 4;
  // the skin: the commonest warm colour on the face
  const cnt = new Map(); let skin = null, best = 0;
  for (let y = 6; y < h; y++) for (let x = 6; x < w - 6; x++) { const i = px(x, y); if (d[i + 3] < 220) continue; const r = d[i], g2 = d[i + 1], b = d[i + 2]; if (r < 120 || r < g2 || g2 < b) continue; const key = (r >> 3) << 10 | (g2 >> 3) << 5 | b >> 3, n = (cnt.get(key) || 0) + 1; cnt.set(key, n); if (n > best) { best = n; skin = [r, g2, b]; } }
  if (!skin || best < 25) return null;
  // the dark blobs on the face, by 4-neighbour flood fill
  const dark = (x, y) => { const i = px(x, y); return d[i + 3] > 200 && d[i] + d[i + 1] + d[i + 2] < 240; }, seen = new Uint8Array(w * h), blobs = [];
  for (let y = 8; y < h - 4; y++) for (let x = 3; x < w - 3; x++) {
    if (seen[y * w + x] || !dark(x, y)) continue;
    const st = [[x, y]]; seen[y * w + x] = 1; let n = 0, sx = 0, sy = 0, x0 = x, x1 = x, y0 = y, y1 = y;
    while (st.length) { const [a, b] = st.pop(); n++; sx += a; sy += b; x0 = Math.min(x0, a); x1 = Math.max(x1, a); y0 = Math.min(y0, b); y1 = Math.max(y1, b);
      for (const [q, r] of [[a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]]) if (q >= 3 && q < w - 3 && r >= 8 && r < h - 4 && !seen[r * w + q] && dark(q, r)) { seen[r * w + q] = 1; st.push([q, r]); } }
    if (n >= 10 && y1 - y0 >= 3 && x1 - x0 <= 9) blobs.push({ n, cx: sx / n, cy: sy / n, x0, x1, y0, y1 });
  }
  const mid = w / 2 - .5, L = blobs.filter(b => b.cx < mid && b.cx > mid - 16).sort((a, b) => b.n - a.n)[0], R = blobs.filter(b => b.cx > mid && b.cx < mid + 16).sort((a, b) => b.n - a.n)[0];
  if (!L || !R || Math.abs(L.cy - R.cy) > 2.5 || R.cx - L.cx < 14 || R.cx - L.cx > 26) return null;
  return { X0, Y0, w, h, skin, eyes: [[L.x0, L.x1], [R.x0, R.x1]], lx: L.cx, rx: R.cx, ey: (L.cy + R.cy) / 2, top: Math.min(L.y0, R.y0), bot: Math.max(L.y1, R.y1), ex0: L.x0, ex1: R.x1 };
}
function faceFrame(fr, ex) {
  if (!ex || ex === 'neutral') return fr;
  let m = faceMemo.get(fr); if (!m) { m = { info: faceFind(fr) }; faceMemo.set(fr, m); }
  if (!m.info) return fr;
  if (m[ex]) return m[ex];
  const k = EXPR.names.indexOf(ex); if (k < 0) return fr;
  const I = m.info, c = document.createElement('canvas'); c.width = fr.width; c.height = fr.height;
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(fr, 0, 0);
  const W = c.width, H = c.height, im = g.getImageData(0, 0, W, H), d = im.data, o = new Uint8ClampedArray(d), [sr, sg, sb] = I.skin;
  const at = (x, y) => (y * W + x) * 4, gr0 = sg / sr, br0 = sb / sr;
  // skin and its shading (same hue, a little darker or lighter); not the outline, the eyes, the mouth or a blond fringe
  const skinish = i => o[i + 3] >= 200 && o[i] > 60 && Math.abs(o[i] - sr) + Math.abs(o[i + 1] - sg) + Math.abs(o[i + 2] - sb) <= 90 && Math.abs(o[i + 1] / o[i] - gr0) < .12 && Math.abs(o[i + 2] / o[i] - br0) < .12;
  // the area we work in: around the eyes, down to the mouth
  const rx0 = I.X0 + I.ex0 - 5, rx1 = I.X0 + I.ex1 + 5, ry0 = I.Y0 + I.top - 7, ry1 = Math.min(H - 1, I.Y0 + I.bot + 10);
  const inR = (x, y) => x >= rx0 && x <= rx1 && y >= ry0 && y <= ry1;
  // 1) erase the old features: both eye blobs (their boxes, 1px wider), the brows just above each eye (dark pixels only, so a
  //    fringe of hair is left alone) and the mouth under the middle of the face (anything not skin)
  const E = new Uint8Array(W * H), paint = (x, y) => { const i = at(x, y); if (o[i + 3] < 200) return; d[i] = sr; d[i + 1] = sg; d[i + 2] = sb; E[y * W + x] = 1; };
  const luma = i => o[i] * .3 + o[i + 1] * .59 + o[i + 2] * .11;
  for (const [a0, a1] of I.eyes) {
    for (let y = I.Y0 + I.top - 1; y <= I.Y0 + I.bot + 1; y++) for (let x = I.X0 + a0 - 1; x <= I.X0 + a1 + 1; x++) if (!skinish(at(x, y))) paint(x, y);
    for (let y = I.Y0 + I.top - 5; y < I.Y0 + I.top - 1; y++) for (let x = I.X0 + a0 - 1; x <= I.X0 + a1 + 2; x++) { const i = at(x, y); if (o[i + 3] >= 200 && luma(i) < 120) paint(x, y); }
  }
  const mxc = Math.round(I.X0 + (I.lx + I.rx) / 2);
  for (let y = I.Y0 + I.bot + 2; y <= I.Y0 + I.bot + 4; y++) for (let x = mxc - 3; x <= mxc + 3; x++) { const i = at(x, y); if (o[i + 3] >= 200 && !skinish(i) && luma(i) > 70) paint(x, y); }
  // 2) where the new face may be drawn: the face's skin (and what was just erased), flooded from between the eyes
  const F = new Uint8Array(W * H), st = [[mxc, Math.round(I.Y0 + I.ey)]];
  while (st.length) { const [x, y] = st.pop(); if (!inR(x, y)) continue; const kk = y * W + x; if (F[kk] || !(E[kk] || skinish(at(x, y)))) continue; F[kk] = 1; st.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]); }
  // 3) the new features, only on the face: if the mouth would reach the chin, lift it (up to 3 rows)
  const t = document.createElement('canvas'); t.width = EXPR.w; t.height = EXPR.h; const tg = t.getContext('2d', { willReadFrequently: true });
  tg.drawImage(EXPR.im, k * EXPR.w, 0, EXPR.w, EXPR.h, 0, 0, EXPR.w, EXPR.h); const td = tg.getImageData(0, 0, EXPR.w, EXPR.h).data;
  const ox = Math.round(I.X0 + (I.lx + I.rx) / 2 + .5 - EXPR.ax), oy = Math.round(I.Y0 + I.ey + .5 - EXPR.ay), cut = Math.round(EXPR.ay) + 4;
  const mx = Math.round(I.X0 + (I.lx + I.rx) / 2); let chin = Math.round(I.Y0 + I.ey); while (chin + 1 < H && F[(chin + 1) * W + mx]) chin++;
  let low = -1; for (let y = EXPR.h - 1; y >= cut && low < 0; y--) for (let x = 0; x < EXPR.w; x++) if (td[(y * EXPR.w + x) * 4 + 3] >= 128) { low = y; break; }
  const lift = low < 0 ? 0 : Math.max(0, Math.min(3, oy + low - (chin - 1)));
  for (let y = 0; y < EXPR.h; y++) for (let x = 0; x < EXPR.w; x++) {
    const s0 = (y * EXPR.w + x) * 4; if (td[s0 + 3] < 128) continue;
    const X = ox + x, Y = oy + y - (y >= cut ? lift : 0); if (X < 0 || Y < 0 || X >= W || Y >= H || !F[Y * W + X]) continue;
    const i = at(X, Y); d[i] = td[s0]; d[i + 1] = td[s0 + 1]; d[i + 2] = td[s0 + 2];
  }
  g.putImageData(im, 0, 0);
  return (m[ex] = c);
}
// 🏋️ a player working out, drawn on the machine (ctx is saved by the caller): each machine has its own motion
function drawGym(p, gk, px, py, k, H, t) {
  const ph = t / 1000 + ((+p.id || 0) % 13);
  if (gk === 'tread') {                    // running in place on the belt, belt stripes rushing back under the feet
    const by = py - TS * .3;
    ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 1.5;
    for (let i = 0; i < 3; i++) { const x = px - TS * .55 + ((t / 4 + i * TS * .4) % (TS * 1.2)); ctx.beginPath(); ctx.moveTo(x, by + 2); ctx.lineTo(x + TS * .14, by + 2); ctx.stroke(); }
    drawCharTo(ctx, p, px, by - Math.abs(Math.sin(ph * 9)) * TS * .05, k, 'side', Math.floor(t / 85) % 4, true);
  } else if (gk === 'bike') {              // pedalling: seated, the body rocks with each push and the crank spins
    const cx = px + TS * .05, cy = py - TS * .42, a = ph * 7;
    ctx.strokeStyle = '#ddd'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx - Math.cos(a) * TS * .13, cy - Math.sin(a) * TS * .13); ctx.lineTo(cx + Math.cos(a) * TS * .13, cy + Math.sin(a) * TS * .13); ctx.stroke();
    drawCharTo(ctx, p, px - TS * .2, py - TS * .5 + Math.sin(a * 2) * TS * .025, k, 'side', 0, false, true);
  } else if (gk === 'bench') {             // bench press: lying on the bench, the bar goes up and down over the chest
    const lift = (1 - Math.cos(ph * 2.4)) / 2;
    ctx.save(); ctx.translate(px, py - TS * .55); ctx.rotate(-Math.PI / 2); drawCharTo(ctx, p, H * .45, TS * .25, k, 'front', 0, false, false, false); ctx.restore();
    const bx = px - H * .1, cy = py - TS * .82, bY = cy - TS * .35 - lift * TS * .4;   // the barbell seen end-on: arms push the plate up from the chest
    ctx.strokeStyle = '#e8b48a'; ctx.lineWidth = TS * .09; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(bx, cy); ctx.lineTo(bx, bY); ctx.stroke();
    ctx.fillStyle = '#2b2f36'; ctx.beginPath(); ctx.arc(bx, bY, TS * .2, 0, 7); ctx.fill(); ctx.fillStyle = '#8b939c'; ctx.beginPath(); ctx.arc(bx, bY, TS * .07, 0, 7); ctx.fill();
  } else {                                 // yoga: a slow flow of stretches (reach up, lean left, lean right, low squat)
    const st = Math.floor(ph / 2.5) % 4, e = Math.min(1, (ph % 2.5) / .6), y0 = py - TS * .1;
    ctx.translate(px, y0);
    if (st === 0) ctx.scale(1 - .06 * e, 1 + .08 * e); else if (st === 3) ctx.scale(1 + .08 * e, 1 - .14 * e); else ctx.rotate((st === 1 ? -1 : 1) * .2 * e);
    ctx.translate(-px, -y0); drawCharTo(ctx, p, px, y0, k, 'front', 0, false);
  }
  if (gk !== 'yoga') { ctx.globalAlpha = .8; ctx.fillStyle = '#8fd3ff'; const d = (ph * 1.3) % 1; ctx.beginPath(); ctx.ellipse(px + TS * .22, py - H * (gk === 'bench' ? .35 : .95) + d * TS * .5, 2, 3, 0, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }   // a sweat drop
}
function drawCharTo(g, p, fx, fy, k, view, step, faceLeft, seated, asleep) {
  // outfits (job clothes, reward outfits) are whole sheets; only the hair colour is applied on top
  const ofd = G?.outfitDefs?.[p.of], sheet0 = OUTFIT_SHEET[ofd?.base || p.of], sheet = sheet0 && (p.og || p.g) === 'f' && CH_ATLAS.rows[`f${sheet0}:down0`] !== undefined ? 'f' + sheet0 : sheet0,   // women's uniform when there is one
    outfit = sheet && CH_ATLAS.rows[`${sheet}:down0`] !== undefined ? sheet + ':' : p.g === 'f' && CH_ATLAS.rows['f:down0'] !== undefined ? 'f:' : '';   // women have their own base sprite
  const sitF = seated && outfit && CH_ATLAS.rows[`${outfit}sit${view}`] !== undefined ? `sit${view}` : '';   // outfits with real sitting frames (pose_<id>.jpg)
  const slF = asleep && outfit && CH_ATLAS.rows[`${outfit}sleep`] !== undefined ? 'sleep' : '';   // outfits with a real sleeping frame (4th cell of pose_<id>.jpg)
  const WF0 = slF || sitF || WALK[view][step % 4], WF = !slF && !sitF && !seated && (p.hh && p.hd || p.armsUp) && CH_ATLAS.rows[`${outfit}r${WF0}`] !== undefined ? 'r' + WF0 : WF0, seat0 = seated; if (sitF) seated = false;   // 🙌 carrying on the head: arms raised
  const lk = p.of === 'monk' ? (nwMonk() ? { ...DEFAULT_LOOK, ...(p.lk || {}), hs: 'bald' } : MONK_LOOK) : { ...DEFAULT_LOOK, ...(p.lk || {}) }, [ax, ay] = CH_ATLAS.feet;   // 🙏 monks: saffron robe, shaved head
  if (outfit && !chSrc(outfit + WF)) return drawCharTo(g, { ...p, of: '', dye: 0 }, fx, fy, k, view, step, faceLeft, seat0);   // outfit sheet still loading: plain clothes for a moment
  const fem = p.g === 'f' && sheet && outfit === sheet + ':' && sheet === sheet0 && FEM_HEAD[sheet] && CH_ATLAS.rows['f:down0'] !== undefined;
  const fr0 = fem && !slF ? femOutfitFrame(sheet, WF, lk) : charFrame(outfit + WF, lk);
  const nw = !!CH_ATLAS.nwS?.has(outfit ? outfit.slice(0, -1) : '_base');   // the new body: own grey hair layer, own skin and face
  const fr1 = !fem && !nw && outfit && outfit !== 'f:' ? hairFix(fr0, outfit, WF, p.g, lk) : fr0;   // outfit sheets with the hair painted in: dye it
  const fm = p.of === 'monk' && !slF && !nwMonk() && monkFrame(WF), frS = lk.skin && lk.skin !== 'warm' && !(nw && chSrc(outfit + WF)?.img?.width >= CH_ATLAS.w * 7) ? skinFix(fr1, lk.skin, nw, outfit + WF) : fr1, fr = fm || (p.dye ? dyeFrame(frS, p.dye) : ofd?.hue !== undefined ? outfitDye(frS, outfit + WF, ofd.hue, ofd.wt, fem && FEM_HEAD[sheet] === 'head' ? FEM_NECK : 0) : frS);
  const frx = view === 'front' && EXPR && !sitF && !slF && !nw ? faceFrame(fr, exprOf(p)) : fr;   // 😊 the face's expression (front view only)
  const snap = g === ctx ? v => Math.round(v * DPR) / DPR : v => v;   // whole device pixels: no half-pixel blur or shimmer while walking
  g.save(); g.translate(snap(fx), snap(fy)); if (nw) g.scale(NW_K, NW_K); if (view === 'side' && !faceLeft) g.scale(-1, 1);
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high";
  if (p.id === myId && g === ctx && ME_RIM > 0 && !seated && g.globalCompositeOperation === 'source-over') { const r = rimOf(frx), ga = g.globalAlpha; g.globalAlpha = ga * ME_RIM; g.drawImage(r, -(ax + 2) * k, -(ay + 2) * k, (CH_ATLAS.w + 4) * k, (CH_ATLAS.h + 4) * k); g.globalAlpha = ga; }   // 👤 thin dark outline: only you
  if (seated) {
    // sitting, seen from the front: the body as is, the legs (hips to feet) folded to under half their height (knees towards you)
    const hip = Math.round(ay - (ay - 4) * .34), legH = (CH_ATLAS.h - hip) * k * SEAT_LEGS, sh = CH_ATLAS.h - hip;
    g.drawImage(frx, 0, 0, CH_ATLAS.w, hip, -ax * k, -(ay - hip) * k * SEAT_LEGS - hip * k, CH_ATLAS.w * k, hip * k);
    g.drawImage(frx, 0, hip, CH_ATLAS.w, sh, -ax * k, -(ay - hip) * k * SEAT_LEGS, CH_ATLAS.w * k, legH);
  } else g.drawImage(frx, -ax * k, -ay * k, CH_ATLAS.w * k, CH_ATLAS.h * k);
  g.restore();
}
paintSw();
if (creds) { $('#inName').value = creds.name || ''; $('#inPin').value = creds.pin || ''; }
// share the game with friends (login screen + settings)
async function shareGame() {
  const url = 'https://lifetown.asia/?utm_source=share', text = 'มาเล่น "Lifetown ชีวิตนี้เลือกได้" ด้วยกัน! เกมใช้ชีวิตออนไลน์ หางาน หาเงิน ซื้อบ้าน ตกปลา เล่นบนมือถือได้เลย';
  try { if (navigator.share) { await navigator.share({ title: 'Lifetown ชีวิตนี้เลือกได้', text, url }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(`${text}\n${url}`); toast('คัดลอกลิงก์แล้ว ส่งให้เพื่อนได้เลย!', '📋'); }
  catch { prompt('คัดลอกลิงก์นี้ส่งให้เพื่อน:', url); }
}
document.querySelectorAll('.shareBtn').forEach(b => b.onclick = shareGame);
// install as an app (phone home screen / computer): the browser's own prompt when it offers one, otherwise how-to steps
let installEvt = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; });
addEventListener('appinstalled', () => { installEvt = null; document.querySelectorAll('.instBtn').forEach(b => b.classList.add('hidden')); });
if (matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || navigator.standalone) document.querySelectorAll('.instBtn').forEach(b => b.classList.add('hidden'));
try { if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => { }); } catch { }
function howTo(html) {
  document.querySelector('.howTo')?.remove();
  const d = document.createElement('div'); const lg = document.getElementById('login'), inLg = lg && !lg.classList.contains('hidden'); d.className = 'howTo' + (inLg ? ' lgHow' : ''); d.innerHTML = `<div class="howCard${inLg ? ' box' : ''}">${html}<button type="button" class="primary">เข้าใจแล้ว</button></div>`;
  d.onclick = e => { if (e.target === d || e.target.tagName === 'BUTTON' && !e.target.dataset.keep) d.remove(); }; (inLg ? lg : document.body).appendChild(d);
}
document.querySelectorAll('.instBtn').forEach(b => b.onclick = async () => {
  if (installEvt) { const e = installEvt; installEvt = null; try { await e.prompt(); await e.userChoice; } catch { } return; }
  const ua = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1), inApp = /FBAN|FBAV|Line\/|Instagram|TikTok|Bytedance/i.test(ua);
  if (b.dataset.inst === 'm') howTo(ios
    ? `<h3>ติดตั้งบน iPhone / iPad</h3>${inApp ? '<div style="background:#fff3cd;border:1.5px solid #e0a800;border-radius:10px;padding:8px 10px;margin-bottom:8px;font-size:13px;color:#5a3b00"><b>ตอนนี้เปิดผ่านแอป Facebook / LINE อยู่</b> จึงยังไม่เห็นปุ่มแชร์สำหรับติดตั้งครับ</div>' : ''}<ol><li>${inApp ? 'แตะปุ่ม <b>⋯</b> (มุมขวาล่างหรือขวาบน) แล้วเลือก <b>"เปิดใน Safari"</b> ก่อน (หรือกดคัดลอกลิงก์ด้านล่างไปวางใน Safari)' : 'เปิดเกมใน <b>Safari</b> (ถ้าเข้าจากลิงก์ใน Facebook / LINE ให้แตะ <b>⋯ → เปิดใน Safari</b> ก่อน)'}</li><li>แตะปุ่ม <b>แชร์</b> (สี่เหลี่ยมมีลูกศรขึ้นด้านล่าง · ถ้าแถบซ่อนอยู่ให้แตะขอบล่างหรือปุ่ม <b>⋯</b> ก่อน)</li><li>เลื่อนลงเลือก <b>"เพิ่มไปยังหน้าจอโฮม"</b> แล้วกด <b>เพิ่ม</b></li></ol><button type="button" class="primary cpyLnk" data-keep="1" style="width:100%;margin:6px 0 8px" onclick="navigator.clipboard?.writeText(location.href).then(()=>this.textContent='คัดลอกลิงก์แล้ว เอาไปวางใน Safari ได้เลย').catch(()=>{prompt('คัดลอกลิงก์นี้ไปเปิดใน Safari:',location.href)})">คัดลอกลิงก์ไปเปิดใน Safari</button><small>จะมีไอคอนเกมบนหน้าจอ เปิดแล้วเต็มจอเหมือนแอป</small>`
    : '<h3>ติดตั้งบนมือถือ Android</h3><ol><li>เปิดเกมใน <b>Chrome</b></li><li>แตะเมนู <b>⋮</b> มุมขวาบน</li><li>เลือก <b>"ติดตั้งแอป"</b> หรือ <b>"เพิ่มลงในหน้าจอหลัก"</b></li></ol><small>จะมีไอคอนเกมบนหน้าจอ เปิดแล้วเต็มจอเหมือนแอป</small>');
  else howTo('<h3>ติดตั้งในคอม</h3><ol><li>เปิดเกมใน <b>Chrome</b> หรือ <b>Edge</b></li><li>กดไอคอน <b>ติดตั้ง ⊕</b> ทางขวาของช่องที่อยู่เว็บ<br><small>(หรือเมนู ⋮ → บันทึกและแชร์ → ติดตั้งหน้าเป็นแอป)</small></li><li>กด <b>ติดตั้ง</b></li></ol><small>จะมีไอคอนเกมบนเดสก์ท็อปและเมนูเริ่ม เปิดเป็นหน้าต่างแยก</small>');
});
const nameErr = v => /[^\x20-\x7e]/.test(v) ? 'ชื่อตัวละครใช้ได้เฉพาะภาษาอังกฤษและตัวเลขเท่านั้น' : /\s/.test(v) ? 'ชื่อห้ามมีเว้นวรรค' : '';
$('#inName').addEventListener('input', e => { $('#loginErr').textContent = nameErr(e.target.value) ? nameErr(e.target.value).replace('ชื่อตัวละคร', 'ID') + ' (บัญชีเก่าที่เป็นภาษาไทยยังเข้าได้)' : ''; });
$('#createBack').onclick = () => { $('#createBox').classList.add('hidden'); $('#loginForm').classList.remove('hidden'); };
$('#createOk').onclick = () => {
  const cname = $('#inCname').value.trim();
  if (cname.length < 2) { $('#createErr').textContent = 'ตั้งชื่อตัวละครก่อน (2-16 ตัว)'; return; }
  $('#createErr').textContent = ''; creds = { ...creds, create: 1, cname, gender, shirt: SHIRT_IDS[avatar], face: 'f' + faceSel, skin: skinSel, ...(hsSel ? { hs: hsSel } : {}) }; loginBusy(true); wantLogin = true; connect();
};
// 🎬 newcomers: the bus-crash cutscene, then waking up in hospital where พี่ฟ้า asks your name (the character creator)
let introSeen = false;
function introDone() { $('#introOv')?.remove(); $('#createBox').classList.remove('hidden'); paintSw(); setTimeout(() => $('#inCname').focus(), 50); }
function introPlay() {
  if (introSeen) return introDone(); introSeen = true;
  const ov = document.createElement('div'); ov.id = 'introOv';
  document.body.appendChild(ov); introWake(ov);   // 🎬 the bus-crash video was removed (16 Dec): straight to waking up in hospital
}
function introWake(ov) {
  const L = [['🏥', '...ติ๊ด ...ติ๊ด', 'เสียงเครื่องวัดชีพจรดังแผ่วๆ เพดานสีขาว กลิ่นยาฉุนจมูก<br>ลืมตาขึ้นมา... ที่นี่คือ<b>โรงพยาบาล</b>'],
    ['office_f', 'พี่ฟ้า', '"อ๊ะ! ฟื้นแล้ว! ดีใจจังเลย~<br>พี่ชื่อ<b>ฟ้า</b> คอยดูแลคนมาใหม่ของเมืองนี้จ้า"'],
    ['office_f', 'พี่ฟ้า', '"รถเมล์ที่น้องนั่งมาเสียหลักข้างทางหน้าเมือง<br>โชคดีมากที่ปลอดภัย หมอบอกแค่ฟกช้ำนิดหน่อย"'],
    ['office_f', 'พี่ฟ้า', '"ว่าแต่...น้องชื่ออะไรเหรอจ๊ะ?<br>ส่องกระจกดูหน้าตาตัวเองหน่อยไหม?"']];
  let i = 0; ov.classList.add('wake');
  const show = () => {
    if (i >= L.length) return introDone();
    const [f, t, b] = L[i], fs = /^[a-z]/.test(f) && FACES ? faceStyle(f, 88) : '';
    ov.innerHTML = `<div class="ioTalk"><div class="storyPic">${picOf(t) ? dlgFace('pic:' + picOf(t), null, 88) : fs ? `<i class="qface" style="${fs}"></i>` : `<span>${/^[a-z]/.test(f) ? '👩' : f}</span>`}</div><h2>${t}</h2><p>${b}</p><button type="button" class="primary">${i === L.length - 1 ? '✏️ บอกชื่อพี่ฟ้า' : 'ต่อ →'}</button></div>`;
    ov.querySelector('button').onclick = () => { FX.play('click'); i++; show(); };
  }; show();
}
const HUDV = {};
function hudDelta(k, v, el, min) {
  const p = HUDV[k]; HUDV[k] = v; if (p == null || v == null || !el) return;
  const d = Math.round(v - p); if (Math.abs(d) < min) return;
  const b = document.createElement('b'); b.className = 'hudD ' + (d > 0 ? 'up' : 'dn'); b.textContent = (d > 0 ? '+' : '') + d.toLocaleString('en-US');
  el.appendChild(b); setTimeout(() => b.remove(), 1300);
}
let busyT = 0;
