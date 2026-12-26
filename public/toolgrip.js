'use strict';
// ✊ the farm tools really held: the arms of the outfit you wear are taken off the body, bent, and both fists close round the handle
// (part of game.js: the server puts it back at its `//#part toolgrip.js` line). Timing = DIG_CFG in digfx.js; every pose is here.
// Numbers = pixels of the character cell (126 × 120, feet at 63, 119), drawn facing left (right = mirrored).
//   a = the hand nearer to you, b = the other one, ea / eb = elbows (else half way) · g = the spot of the tool picture lying in hand a · r = turn of the tool · l = lean of the body
const TG_SH = { side: [[66, 91], [61, 92]], front: [[74, 92], [52, 92]], back: [[74, 92], [52, 92]] };   // shoulders of a, b
const TG = {
  hoe: { k: 1.94,
    side: { im: 'hoe_left', rest: { a: [61, 104], b: [60, 104], g: [16, 2.5], r: -.12, l: 0 }, act: { a: [70, 74], b: [65, 87], g: [20, 2.5], r: 1.93, l: .07 }, hit: { a: [47, 93], b: [57, 95], g: [22, 2.5], r: .12, l: -.1 } },
    front: { im: 'hoe_down', rest: { a: [81, 99], b: [45, 103], g: [6.5, 8], r: -.18, l: 0 }, act: { a: [85, 81], b: [74, 91], g: [6.5, 10], r: -2.29, l: 0 }, hit: { a: [64, 103], b: [62, 95], g: [6.5, 7], r: 0, l: 0 } },
    back: { im: 'hoe_down', rest: { a: [81, 99], b: [45, 103], g: [6.5, 8], r: -.18, l: 0 }, act: { a: [85, 81], b: [74, 91], g: [6.5, 10], r: -2.29, l: 0 }, hit: { a: [78, 86], b: [66, 95], ea: [81, 94], eb: [46, 98], g: [6.5, 9], r: -2.36, l: 0 } } },
  can: { k: 1.43,
    side: { im: 'can_pour_0', flip: 1, rest: { a: [53, 95], b: [60, 104], g: [8.5, 1], r: 0, l: 0 }, act: { a: [47, 83], b: [41, 85], g: [6, 1], r: 0, l: -.05 } },
    front: { im: 'can_down', rest: { a: [81, 98], b: [45, 103], g: [6.5, 2], r: 0, l: 0 }, act: { a: [69, 101], b: [57, 101], g: [10.5, 3.5], r: 0, l: 0 } },
    back: { im: 'can_up', rest: { a: [81, 98], b: [45, 103], g: [6.5, 7], r: 0, l: 0 }, act: { a: [86, 92], b: [45, 103], g: [6.5, 7], r: .22, l: 0 } } },
};
const tgMix = (A, B, u) => { const m = (x, y) => Array.isArray(x) ? x.map((v, i) => v + (y[i] - v) * u) : x + (y - x) * u, o = {}, half = (h, s) => [(h[0] + s[0]) / 2, (h[1] + s[1]) / 2];
  for (const k of ['a', 'b', 'g', 'r', 'l']) o[k] = m(A[k], B[k]); for (const [e, h] of [['ea', 'a'], ['eb', 'b']]) if (A[e] || B[e]) o[e] = m(A[e] || half(A[h], o[h]), B[e] || half(B[h], o[h])); return o; };
// which pose this player is in now: { t: tool, v: view, id, ps: pose, im, sq: squash } or null. In-between pictures are few and fixed, so each is built once.
function tgPose(p, dir) {
  const v = dir === 'up' ? 'back' : dir === 'down' ? 'front' : 'side', f = FTOOL.get(p.id), now = performance.now(), d = digPhase(p), C = DIG_CFG; let t, from = 'rest', to = 'rest', u = 0, im, sq = null;
  if (d) { t = 'hoe'; const ms = now - d.f[1]; sq = digPose(p);
    if (d.ph === 'wind') { to = 'act'; u = ms < 40 ? .4 : ms < 80 ? .8 : 1; } else if (d.ph === 'impact') { from = 'act'; to = 'hit'; u = ms - C.wind < 25 ? .5 : 1; } else { from = 'hit'; u = d.u < .5 ? .35 : .7; } }
  else if (f && f[0] === 1 && now - f[1] < C.can.busy) { t = 'can'; to = 'act'; const q = (now - f[1]) / 1100, e = C.can.busy / 1100; u = q < .04 || q > e - .04 ? .35 : q < .08 || q > e - .08 ? .7 : 1; if (v === 'side') im = 'can_pour_' + C.can.pour.find(z => q / e <= z[0])[1]; }
  else t = !p.hh && !(f && f[0] === 2 && now - f[1] < 1100) ? { hoe: 'hoe', wcan: 'can' }[p.id === myId ? heldTool : p.hd] : null;   // ✋ just carried
  if (!t) return null; const S = TG[t][v], id = t + v + from + to + u, ps = tgMix(S[from], S[to], u); const kit = p.id === myId ? me?.farmKit : p.farmKit;
  const base = farmSpriteBase(t === 'hoe' ? 'hoe' : 'wcan', kit || {});
  return { t, v, id, ps, im: base + (im || S.im).slice(4), flip: S.flip, k: TG[t].k, sq, left: dir === 'left' || v !== 'side' };
}
// the finished pictures: [body with its arms bent, the fists alone (they go over the handle)]
let TG_GRAB = null, tgN = 0;
const tgFrame = (p, view, step, up) => { TG_GRAB = {}; try { drawCharTo(ctx, { ...p, _tp: null, armsUp: up, hh: 0 }, 0, 0, 1, view, step, true); return TG_GRAB.fr; } finally { TG_GRAB = null; } };
function tgLimb(g, src, S, E, H, only) {   // the sleeve and hand of the side picture (61–69 × 88–106), laid along shoulder → elbow → hand
  const seg = (A, B, y0, y1, over) => { const L = Math.hypot(B[0] - A[0], B[1] - A[1]) + over; g.save(); g.translate(A[0], A[1]); g.rotate(Math.atan2(B[1] - A[1], B[0] - A[0]) - Math.PI / 2); g.drawImage(src, 61, y0, 8, y1 - y0, -4, 0, 8, L); g.restore(); };
  if (!only) { seg(S, E, 89, 97.5, 1); seg(E, H, 96.5, 101.5, -2); }
  g.save(); g.translate(H[0], H[1]); g.rotate(Math.atan2(H[1] - E[1], H[0] - E[0]) - Math.PI / 2); g.drawImage(src, 61, 100, 8, 6.5, -4, -3.5, 8, 7); g.restore();
}
// the hair below the cut: what is gone when the same frame is drawn bald; เจ๊หงส์ and อาจารย์แดง have theirs painted in, so by its colour. null = short hair
function tgLong(p, fr, view, step, cut) {
  const { w, h } = CH_ATLAS, H = 24, own = p.of === 'jhong' || p.of === 'ajdang', grey = p.of === 'ajdang', bald = own ? null : tgFrame({ ...p, lk: { ...(p.lk || {}), hs: 'bald' } }, view, step, 0); if (!own && (!bald || bald === fr)) return null;
  const px = im => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); return [c, g, g.getImageData(0, cut, w, H)]; }, [c, g, I] = px(fr), d = I.data, q = own ? null : px(bald)[2].data; let n = 0;
  for (let i = 0; i < d.length; i += 4) { const y = i / 4 / w | 0, x = i / 4 % w, on = d[i + 3] > 60 && (grey ? y < 8 && d[i] > 75 && d[i + 2] >= d[i] - 12 && Math.max(d[i], d[i + 1], d[i + 2]) - Math.min(d[i], d[i + 1], d[i + 2]) < 40 : own ? d[i] - d[i + 1] > 13 && d[i] - d[i + 2] > 5 && d[i] < 140 && y < 20 && (y < 10 || x < 48 || x > 78) : Math.abs(d[i] - q[i]) + Math.abs(d[i + 1] - q[i + 1]) + Math.abs(d[i + 2] - q[i + 2]) + Math.abs(d[i + 3] - q[i + 3]) > 40); if (on) n++; else d[i + 3] = 0; }
  if (n < 12) return null; g.clearRect(0, 0, w, h); g.putImageData(I, 0, cut); return c;
}
function tgBody(p, fr, view, step) {
  const T = p._tp; if (!T || T.v !== view || P.get(p.id) !== p || p.hh && p.hd) return null;
  const key = `grip|${fr._gid || (fr._gid = ++tgN)}|${T.id}`; let c = chGet(key); if (c) return c;
  const up = tgFrame(p, view, step, 1), side = tgFrame(p, 'side', 0, 0), { w, h } = CH_ATLAS; if (!up || !side || up === fr || side.width !== w) return null;
  const mk = () => { const o = document.createElement('canvas'); o.width = w; o.height = h; return [o, o.getContext('2d', { willReadFrequently: true })]; }, [sh, sg] = TG_SH[view], q = T.ps, mid = (s, e, H) => e || [(s[0] + H[0]) / 2, (s[1] + H[1]) / 2], ea = mid(sh, q.ea, q.a), eb = mid(sg, q.eb, q.b);
  const [body, b] = mk(), cut = 87; b.drawImage(fr, 0, 0, w, cut, 0, 0, w, cut);   // head from the walking picture, trunk + legs from the one with its arms up: no arm hangs down in either
  if (view === 'side') b.drawImage(up, 0, cut, w, h - cut, 0, cut, w, h - cut); else { b.drawImage(up, 50, cut, 26, 9, 50, cut, 26, 9); b.drawImage(up, 0, cut + 9, w, h - cut - 9, 0, cut + 9, w, h - cut - 9); }
  if (view !== 'side') { const lh = tgLong(p, fr, view, step, cut); if (lh) b.drawImage(lh, 0, 0); }   // 💇 long hair hangs on over the shoulders
  const [o, g] = mk(), A = z => tgLimb(z, side, sh, ea, q.a), B = z => tgLimb(z, side, sg, eb, q.b);
  if (view === 'back') { A(g); B(g); g.drawImage(body, 0, 0); } else if (view === 'side') { B(g); g.drawImage(body, 0, 0); A(g); } else { g.drawImage(body, 0, 0); B(g); A(g); }
  outline1(g, w, h);
  if (view !== 'back') { const [f, z] = mk(); if (view === 'front' || T.ps.b[0] < 53) tgLimb(z, side, sg, eb, q.b, 1); tgLimb(z, side, sh, ea, q.a, 1); outline1(z, w, h); o.fists = f; }
  return chPut(key, o);
}
// squash + lean from the feet, the same for the body and the tool, so the hands never slip off. true = the caller must not add its own breathing
function tgXf(p, px, py) {
  const T = p._tp; if (!T) return false; const s = T.left ? 1 : -1, q = T.sq || [1, 1, 0];
  ctx.translate(px, py + q[2]); ctx.rotate(T.ps.l * s); ctx.scale(q[0], q[1]); ctx.translate(-px, -py); return true;
}
// the tool itself + the fists closed over it. Facing up it is drawn before the body (it is on the far side), else after
function tgDraw(p, px, py, H) {
  const T = p._tp, im = T && ftOk(T.im); if (!im) return; const c = H / CH_REF * NW_K, [ax, ay] = CH_ATLAS.feet, q = T.ps, sm = ctx.imageSmoothingEnabled, wob = T.t === 'can' && T.v !== 'side' && T.id.endsWith('act1') ? Math.sin(performance.now() / 45) * .05 : 0;
  ctx.save(); tgXf(p, px, py); ctx.translate(px, py); ctx.scale(T.left ? c : -c, c); ctx.translate(-ax, -ay);
  ctx.save(); ctx.translate(q.a[0], q.a[1]); ctx.rotate(q.r + wob); ctx.scale(T.flip ? -T.k : T.k, T.k); ctx.imageSmoothingEnabled = false; ctx.drawImage(im, -q.g[0], -q.g[1]); ctx.restore();
  const F = p._tb?.fists; if (F && F.width) { ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(F, 0, 0); }
  ctx.imageSmoothingEnabled = sm; ctx.restore();
}
// 🧪 tools/play.js: every pose of both tools × left / down / up for some outfits, on one canvas
function tgSheet(list, T = 64) {
  const me0 = P.get(myId), keep = { of: me0.of, _tp: me0._tp, _tb: me0._tb }, c = document.createElement('canvas'), oc = ctx, ot = TS, cols = [];
  for (const [t, ps] of [['hoe', ['rest', 'act', 'hit']], ['can', ['rest', 'act']]]) for (const v of ['side', 'front', 'back']) for (const k of ps) cols.push([t, v, k]);
  const cw = T * 2.3, ch = T * 2.7; c.width = cw * cols.length; c.height = ch * list.length; ctx = c.getContext('2d'); TS = T; ctx.fillStyle = '#a9c98f'; ctx.fillRect(0, 0, c.width, c.height);
  try { list.forEach((of, r) => { me0.of = of; cols.forEach(([t, v, k], i) => { const S = TG[t][v], px = cw * (i + .5), py = ch * r + T * 2, H = T * 1.55;
    me0._tp = { t, v, id: t + v + k, ps: tgMix(S[k], S[k], 0), im: t === 'can' && v === 'side' && k === 'act' ? 'can_pour_2' : S.im, flip: S.flip, k: TG[t].k, left: true }; me0._tb = null;
    if (v === 'back') tgDraw(me0, px, py, H); ctx.save(); tgXf(me0, px, py); drawCharTo(ctx, me0, px, py, H / CH_REF, v, 0, true); ctx.restore(); if (v !== 'back') tgDraw(me0, px, py, H); }); }); }
  finally { ctx = oc; TS = ot; Object.assign(me0, keep); }
  return c.toDataURL('image/png');
}
