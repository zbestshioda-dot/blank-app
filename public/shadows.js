'use strict';
// 🌑 cast shadows (part of game.js, split out 12 Dec: the server puts it back in place, see server/static.js)
// cast shadows: every standing sprite is drawn once as a black silhouette, sheared along the sun direction
// (one small silhouette per sprite, made when first needed: a black copy of the whole atlas was +47 MB on phones, +188 MB on PC)
let silMap = new WeakMap(), shadowBuf = null;
function silOf(s) {
  let c = silMap.get(s); if (c || !atlasImg) return c || null;
  c = document.createElement('canvas'); c.width = Math.max(1, Math.round(s[2])); c.height = Math.max(1, Math.round(s[3]));
  const g = c.getContext('2d'), gp = gardenPic(s); if (gp) g.drawImage(gp, 0, 0, c.width, c.height); else g.drawImage(atlasImg, s[0], s[1], s[2], s[3], 0, 0, c.width, c.height); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#1e1650'; g.fillRect(0, 0, c.width, c.height);   // cool deep indigo, not black
  if (gp || !gardenRects?.has(s)) silMap.set(s, c); return c;   // (its new picture is still on the way: asked again next time)
}
// back from another app: phones may have thrown away the canvases (black screen) or left a dead connection; rebuild both
function gfxRecover() {
  PCACHE.clear();   // (ground.js pass tiles: the phone may have dropped their pixels too)
  HQ_TINT.clear(); TINT.clear(); chCache.clear(); glowCache.clear(); signCache.clear(); TXT.clear(); if (G?.areas) buildMini(); DYE = new WeakMap(); clearGroundCache(); silMap = new WeakMap(); shadeMap = new WeakMap(); WCV = null; shadowBuf = null; bakeBuf = null; skyCv = null; skyKey = ''; lightImgs.clear();
  // pictures painted once and copied from ever after: the lawn in the season's colours (28 Dec: black lawns after folding the phone), grass edges, piers, soil + crops, silhouettes, signs
  seaGround(); bmTS = edgeTS = 0; bmTmp = null; PIER_C.clear(); for (const again of KEPT) again();
  for (const m of [anCache, npcPlCache, TURF_ART, DG_ART, FM.tint, AQT.bg, MK_SIL]) m.clear();
  for (const o of [monkFr, zSilC, _auC, fwMemo]) for (const k in o) delete o[k];
  statueArt = new WeakMap(); stSignK = wgKey = ''; nySign = MK_CV = null;
  cv.width = 0; resize();
}
let hiddenAt = 0;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { hiddenAt = Date.now(); return; }
  if (Date.now() - hiddenAt > 1500) gfxRecover();
  if (ws && ws.readyState === 1 && Date.now() - lastMsgT > 6000) { try { ws.close(); } catch { } }   // a socket that went quiet in the background: reconnect
  else if (wantLogin && (!ws || ws.readyState !== 1)) connect();   // closed, or stuck dialling while the phone slept
});
addEventListener('pagehide', () => { try { ws?.close(); } catch { } });   // tab / app closed: leave the map right away
addEventListener('pageshow', e => { if (e.persisted) { gfxRecover(); if (wantLogin && (!ws || ws.readyState > 1)) connect(); } });
cv.addEventListener('contextrestored', gfxRecover);
const FLAT = /^(f_rug|flowerbed|fl_|g_|pond|grass_tuft|manhole|puddle|tuft|v_plot|s_)/;
const GROUND_PROP = /^(manhole|puddle|tuft|grass_tuft|rp_mud|w_lotus2?|w_krathong|w_lantern|w_turtle|w_reeds|d_(shells|swan|rowboat|longtail|coconut)|l_\w+)$/;
function drawCastShadows(ents, X, Y, night) {
  if (!atlasImg) return;
  const day = 1 - night / 0.55; if (day < 0.05) return;
  const h = hourNow(), off = clamp((h - 12) / 6, -1.2, 1.2);
  const k = 0.45 - off * 0.75, d = 0.32 + Math.abs(off) * 0.28;      // morning: long shadows to the right; evening: to the left
  const W = Math.ceil(VW * DPR), H = Math.ceil(VH * DPR);
  if (!shadowBuf) shadowBuf = document.createElement('canvas');
  if (shadowBuf.width !== W || shadowBuf.height !== H) { shadowBuf.width = W; shadowBuf.height = H; }
  const g = shadowBuf.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); g.imageSmoothingEnabled = false;
  const one = (name, cx, by, scale = 1) => {
    const s = atlas.sprites[name]; if (!s || FLAT.test(name)) return;
    const w = s[2] / atlas.tile * TS * scale, hh = s[3] / atlas.tile * TS * scale;
    if (hh < TS * .7) return;
    const ox = (cx * TS + X) * DPR, oy = (by * TS + Y) * DPR;
    g.setTransform(DPR, 0, -k * DPR, -d * DPR, ox, oy);
    { const sa = silOf(s); if (sa) g.drawImage(sa, -w / 2, -hh, w, hh); }   // the sprite's top is sheared down and sideways, away from its base
  };
  for (const [, kind, e] of ents) {   // buildings, trees and props are baked into the ground (groundChunk)
    if (kind === 5) { const [n, sc] = carSprite(e); one(n, e.x, e.y + halfY(e), sc); }
    else if (kind === 4 && e.rx != null && e.pose !== 'seat' && e.pose !== 'bed') {          // people: a body-shaped blob
      g.setTransform(DPR, 0, -k * DPR, -d * DPR, ((e.rx) * TS + X) * DPR, ((e.ry + .32) * TS + Y) * DPR);
      g.fillStyle = '#000'; g.beginPath(); g.ellipse(0, -TS * .55, TS * .2, TS * .55, 0, 0, 7); g.fill();
    }
  }
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 0.26 * day; ctx.drawImage(shadowBuf, 0, 0); ctx.restore();
}
// 🌅 the sky over the town as ONE picture: warm sunlight from the top-left (golden at dawn/dusk), the soft vignette, the
// dusk/dawn glow, the moonlit night vignette and the night darkness. These were 4-5 screen-size gradients redrawn every
// frame (the slowest thing on phones); now they are painted together at screen size and copied 1:1 (stretching a small
// picture was slow on weak phones), and only painted again when what they show changes by a visible step (~2.5%).
// Layering them first gives the same colours.
let skyCv = null, skyKey = '';
function skyLayer(night, dark, rain) {
  const h = hourNow(), W = Math.ceil(VW * DPR), H = Math.ceil(VH * DPR), q = v => Math.round(v * 40);
  const day = 1 - night / 0.55, gold = clamp(Math.abs(h - 12) / 6, 0, 1);
  const dusk = clamp(1 - Math.abs(h - 18) / 1.6, 0, 1), dawn = clamp(1 - Math.abs(h - 6.2) / 1.3, 0, 1);
  const gold2 = rain || FX_LOW ? 0 : clamp(1 - Math.abs(h - 16.9) / 1.5, 0, 1);   // 🌇 golden hour (15.4-18.4)
  // 🌫️ low fog late at night / before dawn / in rain (drawn once into this cached picture, not every frame)
  const fog = FX_LOW ? 0 : rain ? .7 : 0;   // (the late-night fog made the town look hazy/washed out: rain only now, 10 Dec)
  const key = [W, H, rain ? 1 : 0, q(day), q(gold), q(dusk), q(dawn), q(night), q(dark), q(fog), q(gold2), h < 12 ? 1 : 0].join();
  if (key === skyKey && skyCv) return skyCv;
  skyKey = key; if (!skyCv) skyCv = document.createElement('canvas');
  if (skyCv.width !== W || skyCv.height !== H) { skyCv.width = W; skyCv.height = H; }
  const g = skyCv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); g.setTransform(DPR, 0, 0, DPR, 0, 0);
  if (day >= 0.05) {
    const warm = g.createLinearGradient(0, 0, VW, VH);
    warm.addColorStop(0, `rgba(255,${226 - gold * 40},${150 - gold * 60},${(.16 + gold * .14) * day})`);
    warm.addColorStop(.55, 'rgba(255,220,150,0)');
    warm.addColorStop(1, `rgba(60,30,80,${.12 * day})`);
    g.fillStyle = warm; g.fillRect(0, 0, VW, VH);
    const v = g.createRadialGradient(VW / 2, VH / 2, Math.min(VW, VH) * .35, VW / 2, VH / 2, Math.hypot(VW, VH) * .62);
    v.addColorStop(0, 'rgba(38,22,12,0)'); v.addColorStop(1, `rgba(38,22,12,${.28 * day + .1})`);   // 🍫 warm chocolate vignette, never pure black
    g.fillStyle = v; g.fillRect(0, 0, VW, VH);
  }
  // dusk (16.5-19.5) glows orange-pink along the horizon; dawn (5-7.5) is peach and cool
  if ((dusk > .02 || dawn > .02) && !rain) {
    const gr = g.createLinearGradient(0, 0, 0, VH), a = Math.max(dusk, dawn);
    if (dusk >= dawn) { gr.addColorStop(0, `rgba(120,60,150,${.28 * a})`); gr.addColorStop(.55, `rgba(255,120,80,${.20 * a})`); gr.addColorStop(1, `rgba(255,170,90,${.36 * a})`); }
    else { gr.addColorStop(0, `rgba(255,170,150,${.14 * a})`); gr.addColorStop(.6, `rgba(255,214,170,${.10 * a})`); gr.addColorStop(1, `rgba(120,150,210,${.16 * a})`); }
    g.fillStyle = gr; g.fillRect(0, 0, VW, VH);
  }
  // deep night: cool moonlight vignette so the middle of the screen stays readable
  if (night > .25) { const k = (night - .25) / .3, v = g.createRadialGradient(VW / 2, VH * .55, Math.min(VW, VH) * .25, VW / 2, VH * .55, Math.hypot(VW, VH) * .6); v.addColorStop(0, 'rgba(60,90,180,0)'); v.addColorStop(1, `rgba(4,8,30,${.32 * k})`); g.fillStyle = v; g.fillRect(0, 0, VW, VH); }
  if (dark > 0.01) { g.fillStyle = `rgba(8,12,48,${dark})`; g.fillRect(0, 0, VW, VH); }
  // 🎨 one palette for the whole town: warm light from above, cool shade below, laid over everything (buildings drawn in
  // different colours sit together). Part of this cached picture: free per frame (a soft-light pass cost ~25% more drawing)
  if (!FX_LOW && day > .05) { const gr = g.createLinearGradient(0, 0, 0, VH); gr.addColorStop(0, `rgba(255,190,130,${.09 * day})`); gr.addColorStop(.55, 'rgba(210,170,200,0)'); gr.addColorStop(1, `rgba(110,120,210,${.1 * day})`); g.fillStyle = gr; g.fillRect(0, 0, VW, VH); }
  // ☀️ sun glow: a warm light leak from the sun's side of the sky (same side as the shadows' lean: morning left, afternoon right)
  if (!rain && !FX_LOW && day > .3) { const sx = h < 12 ? 0 : VW, r = Math.hypot(VW, VH) * .7, gr = g.createRadialGradient(sx, 0, 0, sx, 0, r); gr.addColorStop(0, `rgba(255,236,190,${.28 * day})`); gr.addColorStop(.35, `rgba(255,214,150,${.1 * day})`); gr.addColorStop(1, 'rgba(255,214,150,0)'); g.globalCompositeOperation = 'screen'; g.fillStyle = gr; g.fillRect(0, 0, VW, VH); g.globalCompositeOperation = 'source-over'; }
  // 🌇 golden hour: low warm light pouring in from the sun's side (right, the afternoon side), honey tint over the town
  if (gold2 > .02) { const gr = g.createLinearGradient(VW, VH * .2, 0, VH * .8); gr.addColorStop(0, `rgba(255,190,90,${.34 * gold2})`); gr.addColorStop(.5, `rgba(255,160,80,${.1 * gold2})`); gr.addColorStop(1, 'rgba(255,150,80,0)'); g.globalCompositeOperation = 'screen'; g.fillStyle = gr; g.fillRect(0, 0, VW, VH); g.globalCompositeOperation = 'source-over'; g.fillStyle = `rgba(255,165,60,${.08 * gold2})`; g.fillRect(0, 0, VW, VH); }
  // 🌧️ rain grade: cool teal over everything, a bit greyer at the top (wet sky), cleaner at the bottom
  if (rain && !FX_LOW) { const gr = g.createLinearGradient(0, 0, 0, VH); gr.addColorStop(0, 'rgba(70,110,130,.22)'); gr.addColorStop(1, 'rgba(20,90,110,.12)'); g.fillStyle = gr; g.fillRect(0, 0, VW, VH); }
  if (fog > .02) { const gr = g.createLinearGradient(0, VH * .45, 0, VH); gr.addColorStop(0, 'rgba(200,210,225,0)'); gr.addColorStop(.6, `rgba(190,200,220,${.05 * fog})`); gr.addColorStop(1, `rgba(195,205,225,${.13 * fog})`); g.fillStyle = gr; g.fillRect(0, VH * .45, VW, VH * .55); }
  return skyCv;
}
function drawSky(night, dark, rain) {
  const c = skyLayer(night, dark, rain);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(c, 0, 0);
  ctx.restore();
}
// slow light shafts in the daytime (a few thin shapes, drawn live: they drift)
function drawShafts(t, night) {
  const day = 1 - night / 0.55; if (day < 0.05 || FX_LOW) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const ph = t / 9000;
  for (let i = 0; i < 4; i++) {
    const x = ((i * .31 + ph * .05) % 1.2 - .1) * VW * 1.3, w = VW * (.06 + .04 * Math.sin(ph + i * 2));
    const a = (.035 + .02 * Math.sin(ph * 2 + i)) * day;
    ctx.globalAlpha = Math.max(0, a); ctx.fillStyle = '#ffe2a8';
    ctx.beginPath(); ctx.moveTo(x, -10); ctx.lineTo(x + w, -10); ctx.lineTo(x + w + VH * .9, VH + 10); ctx.lineTo(x + VH * .9, VH + 10); ctx.fill();
  }
  ctx.restore();
}
// 💡 soft glows painted once per colour and size (in screen pixels) and copied 1:1: a lamp, a lit window or a firefly is
// one plain copy instead of a new gradient every frame. Stops are [position, alpha (brightest = 1), colour if not the main one].
const lightImgs = new Map();
function glowImg(rgb, rx, ry = rx, stops = [[0, 1], [1, 0]]) {
  const w = Math.max(2, Math.round(rx * 2 * DPR)), h = Math.max(2, Math.round(ry * 2 * DPR)), key = rgb + w + 'x' + h + JSON.stringify(stops);
  let c = lightImgs.get(key); if (c) return c;
  if (lightImgs.size > 80) lightImgs.clear();   // sizes change with the zoom
  c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); g.scale(w / 2, h / 2); const gr = g.createRadialGradient(1, 1, 0, 1, 1, 1);
  for (const [p, a, col] of stops) gr.addColorStop(p, `rgba(${col || rgb},${a})`);
  g.fillStyle = gr; g.fillRect(0, 0, 2, 2); lightImgs.set(key, c); return c;
}
// draw a glow centred on (px, py) in screen units (placed in whole device pixels; callers wrap it in save/restore)
const glowAt = (img, px, py, a) => { if (a <= 0.003) return; ctx.globalAlpha = Math.min(1, a); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(img, Math.round(px * DPR - img.width / 2), Math.round(py * DPR - img.height / 2)); };
const SHI = new Map();   // the shadow pictures: own cache (sharing the lights' one pushed lamps out = redrawn every frame)
function shImg(rx, ry) {
  const k = rx + 'x' + ry + '|' + DPR; let c = SHI.get(k); if (c) return c; if (SHI.size > 150) SHI.clear();
  c = document.createElement('canvas'); c.width = Math.max(2, Math.round(rx * 2 * DPR)); c.height = Math.max(2, Math.round(ry * 2 * DPR));
  const g = c.getContext('2d'); g.scale(c.width / 2, c.height / 2); const gr = g.createRadialGradient(1, 1, 0, 1, 1, 1); gr.addColorStop(0, 'rgba(28,20,72,1)'); gr.addColorStop(.45, 'rgba(32,24,82,.75)'); gr.addColorStop(1, 'rgba(40,30,96,0)');   // hue-shifted: shadows lean blue-purple, not grey
  g.fillStyle = gr; g.fillRect(0, 0, 2, 2); SHI.set(k, c); return c;
}
// 🏠 chimney smoke: soft puffs rising from homes someone lives in, drifting with the wind (one cached puff picture, scaled)
function drawSmoke(X, Y, t) {
  if (FX_LOW || !atlas || wd?.ev?.id === 'rain') return;
  const im = glowImg('238,238,244', 16, 16, [[0, .9], [.6, .45], [1, 0]]), T = t / 1000, gu = gust();
  for (const b of G.map.buildings) {
    if (b.house === undefined || !wd?.houses?.[b.house]?.[0]) continue;
    const s = atlas.sprites[homeSprite(b)]; if (!s) continue;
    const w = s[2] / atlas.tile * TS, h = s[3] / atlas.tile * TS, cx = (b.x + b.w / 2) * TS + X + w * (hash(b.x, b.y + 1) < .5 ? -.22 : .22), top = (b.y + b.h + .02) * TS + Y - h * .9;
    if (cx < -TS * 3 || cx > VW + TS * 3 || top < -TS * 3 || top > VH + TS * 2) continue;
    for (let i = 0; i < 5; i++) {
      const p = (T * .22 + i / 5 + hash(b.x, b.y)) % 1, r = TS * (.14 + p * .38);
      const x = cx + Math.sin(T * 1.3 + i * 2 + p * 4) * TS * .12 + p * TS * (.4 + gu * 1.6), y = top - p * TS * 1.9;
      ctx.globalAlpha = .45 * Math.sin(p * Math.PI) * (1 - p * .4); ctx.drawImage(im, x - r, y - r, r * 2, r * 2);
    }
  }
  ctx.globalAlpha = 1;
}
// 🌤️ the sun as the cast shadows see it (same numbers as bakeShadows): k = sideways lean, d = length down, day = strength
let SUNV = { t: -1e9 };
function sunVec() {
  const n = performance.now(); if (n - SUNV.t < 1000) return SUNV;
  const h = hourNow(), off = clamp((h - 12) / 6, -1.2, 1.2), day = clamp(1 - nightAt(h) / .55, 0, 1);
  return SUNV = { t: n, k: .45 - off * .75, d: .32 + Math.abs(off) * .28, day, gold: clamp(1 - Math.abs(h - 16.9) / 1.5, 0, 1) };
}
// a person's long shadow on the ground, leaning away from the sun like the trees' and buildings' (a stretched soft blob)
function sunShadow(px, py, H, w) {
  if (FX_LOW || drawArea?.kind === 'room') return;
  const v = sunVec(); if (v.day < .05) return;
  const L = H * Math.hypot(v.k, v.d) * (1 + v.gold * .7), a = Math.atan2(v.d, v.k);
  ctx.save(); ctx.translate(px, py); ctx.rotate(a); softShadow(L * .45, 0, L * .55, Math.max(w, TS * .2) * .9, .26 * v.day); ctx.restore();
}
// 🏛️ the elected mayor: a gold ring on the floor (sparks running round it) and gold flames licking up around them (or their car: car = its half-width in tiles)
function drawMayorFx(px, py, H, t, car, front, w = 3) {   // w: the places it has (fxplace.js): 1 the ring, 2 the flames
  const rx = TS * (car || .5), ry = rx * (car ? .28 : .34), lo = FX_LOW || ECO, pul = .8 + Math.sin(t / 420) * .2;
  ctx.save();
  if (!front && w & 1) {
  ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = .5 * pul; ctx.drawImage(glowImg('255,170,40', 24), px - rx * 1.4, py - ry * 1.7, rx * 2.8, ry * 3.4);
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  ctx.lineWidth = Math.max(3, TS * .085); ctx.strokeStyle = 'rgba(120,70,8,.85)'; ctx.beginPath(); ctx.ellipse(px, py, rx, ry, 0, 0, 7); ctx.stroke();   // a dark rim so it reads on snow too
  ctx.lineWidth = Math.max(2, TS * .05); ctx.strokeStyle = `rgb(255,${200 + pul * 30 | 0},70)`; ctx.stroke();
  ctx.lineWidth = Math.max(1, TS * .018); ctx.strokeStyle = 'rgba(255,248,210,.9)'; ctx.beginPath(); ctx.ellipse(px, py - ry * .06, rx * .97, ry * .9, 0, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
  const sp = glowImg('255,236,160', 8); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < (lo ? 3 : 6); i++) { const a = t / 600 + i * Math.PI * 2 / (lo ? 3 : 6), s = TS * .1; ctx.drawImage(sp, px + Math.cos(a) * rx - s, py + Math.sin(a) * ry - s, s * 2, s * 2); }
  }
  if (!(w & 2)) return ctx.restore();
  // flames: gold-orange tongues rising from the ring, shrinking and fading as they climb (drawn solid so they show on light ground)
  ctx.globalCompositeOperation = 'source-over';
  const fl = glowImg('255,150,20', 16, 16, [[0, 1, '255,240,150'], [.35, .9, '255,196,50'], [.7, .45], [1, 0]]), n = lo ? 10 : 22, Hh = car ? TS * 1.1 : H * .85;
  for (let i = 0; i < n; i++) {
    const ph = (t / (800 + (i % 4) * 90) + i * .618) % 1, a = i * 2.39996; if (!car && (Math.sin(a) > 0) !== !!front) continue;   // front half after the body, back half behind it
    const x = px + Math.cos(a) * rx * 1.02 + Math.sin(t / 260 + i) * TS * .05, y = py + Math.sin(a) * ry - ph * Hh * (.7 + (i % 3) * .15);
    const w = TS * .13 * (1 - ph * .55), h = w * 2.8; ctx.globalAlpha = (1 - ph) * (front ? .6 : .95); ctx.drawImage(fl, x - w, y - h, w * 2, h * 2);
  }
  ctx.restore();
}
// ☁️ cloud shadows: 3 big soft blue shadows drifting slowly across the town in the daytime (same picture as the contact shadows)
function drawClouds(X, Y, night) {
  const day = 1 - night / .55; if (FX_LOW || day < .3 || wd?.ev?.id === 'rain') return;
  const t = (Date.now() + clockOff) / 1000, Wm = G.map.w * TS, Hm = G.map.h * TS;
  for (let i = 0; i < 3; i++) {
    const rx = TS * (5 + i * 1.5), ry = rx * .55, span = Wm + rx * 4;
    const wx = ((t * TS * .12 * (1 + i * .25) + i * span / 3) % span) - rx * 2, wy = ((hash(i, 99) * Hm + t * TS * .03) % Hm);
    const px = wx + X, py = wy + Y; if (px < -rx * 2 || px > VW + rx * 2 || py < -ry * 2 || py > VH + ry * 2) continue;
    softShadow(px, py, rx, ry, .1 * day); softShadow(px + rx * .45, py - ry * .2, rx * .7, ry * .7, .07 * day);
  }
}
// 🌑 soft contact shadow (dark in the middle, fading out): things sit ON the ground instead of floating. Cached pictures
const softShadow = (px, py, rx, ry, a) => { rx = Math.max(2, Math.round(rx / 2) * 2); ry = Math.max(2, Math.round(ry / 2) * 2); const im = shImg(rx, ry), ga = ctx.globalAlpha; ctx.globalAlpha = ga * a; ctx.drawImage(im, px - rx, py - ry, rx * 2, ry * 2); ctx.globalAlpha = ga; };
// 🏢 walls: the side turned away from the sun is darker and the foot of the wall darker still (a shaded copy of the sprite, made once per side)
let shadeMap = new WeakMap();
function bldShade(s, x, y, w, h) {
  const hr = hourNow(), day = 1 - nightLevel() / .55; if (day < .05) return;
  const k = .45 - clamp((hr - 12) / 6, -1.2, 1.2) * .75, side = k >= 0 ? 1 : 0;   // the shadows' lean (bakeShadows): that side is the dark one
  let m = shadeMap.get(s); if (!m) shadeMap.set(s, m = []);
  let c = m[side];
  if (!c) {
    c = m[side] = document.createElement('canvas'); c.width = Math.max(1, Math.round(s[2])); c.height = Math.max(1, Math.round(s[3]));
    const g = c.getContext('2d'); g.drawImage(atlasImg, s[0], s[1], s[2], s[3], 0, 0, c.width, c.height); g.globalCompositeOperation = 'source-in';
    const gx = g.createLinearGradient(0, 0, c.width, 0); gx.addColorStop(side, 'rgba(36,26,104,.75)'); gx.addColorStop(side ? .45 : .55, 'rgba(10,14,40,0)'); gx.addColorStop(1 - side, 'rgba(255,232,180,.4)');
    g.fillStyle = gx; g.fillRect(0, 0, c.width, c.height);
    g.globalCompositeOperation = 'source-atop'; const gy = g.createLinearGradient(0, c.height * .82, 0, c.height); gy.addColorStop(0, 'rgba(30,22,84,0)'); gy.addColorStop(1, 'rgba(26,18,70,.55)'); g.fillStyle = gy; g.fillRect(0, c.height * .82, c.width, c.height * .18);
  }
  const ga = ctx.globalAlpha; ctx.globalAlpha = ga * day * clamp(.38 + Math.abs(k) * .35, 0, .65); ctx.drawImage(c, x, y, w, h); ctx.globalAlpha = ga;
}
