'use strict';
// ⛏️ the dig animation, for anyone the server says just swung the hoe ('ftool' k 0): wind-up → impact + hit-stop → recovery.
// (part of game.js: the server puts it back at its `//#part digfx.js` line, inside game.js's wrapper)
// Body: arms raised (sheet rows 8–15) on the wind-up, arms down on the impact; squash/stretch from the feet (bottom-centre).
// 🔧 Every timing, scale and hoe position is here. New hoe art: replace public/assets/ftools.webp (64×64 cells, hoe = cell 0,
//    handle bottom-left) or point DIG_CFG.hoe.img at your own PNG; until it loads a plain drawn hoe is used.
const DIG_CFG = {
  wind: 180, impact: 120, stop: 45, rec: 180,                     // ms: wind-up, impact, hit-stop (freeze), recovery
  pose: { wind: [.94, 1.06, -2], impact: [1.08, .92, 2] },          // [scaleX, scaleY, offsetY px]; recovery eases back to [1, 1, 0]
  shake: 2, shakeMs: 110,                                         // screen shake (px, ms): my own digs only
  dirt: ['#7a5230', '#5c3b20', '#a07a4a'], dirtN: 10,
  hoe: { img: null, cell: 0, size: .62,                           // fallback hoe (no farmtool art): FTOOL_IMG (assets/ftools.webp), size in tiles
    hand: { down: [.2, -.34], up: [.16, -.4], left: [-.24, -.38], right: [.24, -.38] },   // grip from the feet, in tiles
    ang: { rest: .35, wind: -1.35, impact: .7 } },                // radians: resting, raised over the shoulder, chopped into the ground
  // 🪓 the hoe art: assets/farmtool/hoe_<dir>.png (cut by tools/cut_farmtools.py, 32 px a tile). Swap the PNGs to change it.
  //    grip = where the hands hold it (sprite px) · hand = grip spot from the feet (tiles) · wind/hit = turn (radians) on the
  //    wind-up / impact · push = how far the blade reaches forward on the impact (tiles) · k = size against a 32 px tile
  art: { dir: 'assets/farmtool/', v: 2, k: 1.15,
    down: { grip: [6.5, 3], hand: [.12, -.5], wind: 2.7, hit: 0, push: [0, .25] },
    up: { grip: [6.5, 26], hand: [.12, -.55], wind: 0, hit: 0, push: [0, -.3], lift: .3 },
    left: { grip: [27, 2.5], hand: [-.15, -.5], wind: 1.4, hit: -.25, push: [-.15, .1] },
    right: { grip: [3, 2.5], hand: [.15, -.5], wind: -1.4, hit: .25, push: [.15, .1] } },
  // 🚿 the watering can art: can_<dir>.png in the hand, can_pour_0..3 (drawn facing right, flipped for left) while watering
  //    at = can bottom-centre from the feet (tiles; x is mirrored for left) · k = size against a 32 px tile
  can: { k: 1, at: { down: [.3, -.12], up: [.3, -.16], left: [-.34, -.14], right: [.34, -.14] }, pourAt: [.42, -.3],
    pour: [[.15, 0], [.3, 1], [.8, 2], [.92, 3], [1, 0]] },        // [until u, frame] over the 1.1 s watering
  vfx: { frame: 70, k: 1.6, crack: 220 },                         // splash: ms a frame (4 frames), size; cracked grass shown this long
};
// 🌱 ground states the farm art covers (tile_<state>.png): ready for seeding / growing to use (soil itself is drawn by the
//    existing auto-joining soil art, assets/soil.webp: dry + wet)
const TILL_STATES = ['grass', 'grass_cracked', 'tilled_dry', 'tilled_wet', 'seed_hole', 'seeded', 'sprout_1', 'sprout_2'];
const FARMT = {}, ftImg = n => FARMT[n] || (FARMT[n] = Object.assign(new Image(), { src: DIG_CFG.art.dir + n + '.png?v=' + DIG_CFG.art.v }));
const ftOk = n => { const i = ftImg(n); return i.complete && i.naturalWidth > 0 ? i : null; };
const digFx = [];   // splashes playing: { x, y (tile centre), t0, k: 'grass' | 'dirt' }
const DIG_MS = DIG_CFG.wind + DIG_CFG.impact + DIG_CFG.stop + DIG_CFG.rec;
const DIG_DIR = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
let digShakeT = 0; const digHit = new Set();   // FTOOL start times whose impact already burst (so it fires once)
// where in the swing this player is: { ph, u } or null (null = done: walking, normal frames, no hoe)
function digPhase(p) {
  const f = FTOOL.get(p.id); if (!f || f[0] !== 0) return null;
  const C = DIG_CFG, t = performance.now() - f[1]; if (t < 0 || t >= DIG_MS) return null;
  if (t < C.wind) return { ph: 'wind', u: t / C.wind, f };
  if (t < C.wind + C.impact + C.stop) return { ph: 'impact', u: Math.min(1, (t - C.wind) / C.impact), f };
  return { ph: 'rec', u: (t - C.wind - C.impact - C.stop) / C.rec, f };
}
const digBusy = () => !!(typeof P !== 'undefined' && P.get(myId) && digPhase(P.get(myId)));   // my walking waits for the swing (≤ 0.53 s)
// squash/stretch for the body: [sx, sy, oy] or null
function digPose(p) {
  const d = digPhase(p); if (!d) return null; const C = DIG_CFG.pose;
  if (d.ph === 'wind') return C.wind; if (d.ph === 'impact') return C.impact;
  const k = 1 - d.u; return [1 + (C.impact[0] - 1) * k, 1 + (C.impact[1] - 1) * k, C.impact[2] * k];
}
// before the body: arms up on the wind-up; facing up the hoe goes behind; the impact bursts dirt (+ shakes my screen) once
function digPre(p, px, py, H, dir) {
  const d = digPhase(p); if (!d) return;
  if (d.ph === 'wind') p.armsUp = true;
  if (d.ph !== 'wind' && !digHit.has(d.f[1])) {
    digHit.add(d.f[1]); if (digHit.size > 40) digHit.clear();
    const v = DIG_DIR[dir] || [0, 1], x = p.x + v[0] * .9, y = p.y + v[1] * .9 - .35;
    const cx = Math.floor(p.x) + v[0], cy = Math.floor(p.y) + v[1];
    digFx.push({ x: cx + .5, y: cy + 1, t0: performance.now(), k: tileAt(cx, cy) === '.' ? 'grass' : 'dirt' }); if (digFx.length > 12) digFx.shift();
    for (const c of DIG_CFG.dirt) FX.burst(x, y, c, Math.ceil(DIG_CFG.dirtN / DIG_CFG.dirt.length / 2));
    if (p.id === myId) { digShakeT = performance.now(); if (navigator.vibrate) navigator.vibrate(25); }
  }
  if (dir === 'up') digHoe(p, px, py, H, dir, d);
}
// the screen shake (px): small, quick, only after my own impact
function digShake() {
  const u = (performance.now() - digShakeT) / DIG_CFG.shakeMs; if (u < 0 || u >= 1) return { x: 0, y: 0 };
  const a = DIG_CFG.shake * (1 - u); return { x: Math.round(Math.sin(u * 40) * a), y: Math.round(Math.cos(u * 33) * a) };
}
// the hoe in the hands (called from drawFTool for down / left / right, from digPre when facing up)
function digHoe(p, px, py, H, dir, d = digPhase(p)) {
  if (!d || (d.ph === 'rec' && d.u > .7)) return;                 // put away just before walking again
  const R = DIG_CFG.art[dir] || DIG_CFG.art.down, im = ftOk('hoe_' + (DIG_CFG.art[dir] ? dir : 'down'));
  if (im) {                                                        // 🪓 the directional hoe art
    const e = d.ph === 'wind' ? d.u : 0, hitU = d.ph === 'impact' ? Math.min(1, d.u * 1.6) : d.ph === 'rec' ? 1 - d.u / .7 : 0;
    const ang = d.ph === 'wind' ? R.wind * e : d.ph === 'impact' ? R.wind + (R.hit - R.wind) * hitU : R.hit * (1 - d.u);
    const fx = R.push[0] * hitU * TS, fy = R.push[1] * hitU * TS - (R.lift || 0) * TS * (d.ph === 'wind' ? e : 0), k = TS / 32 * DIG_CFG.art.k;
    ctx.save(); ctx.translate(Math.round(px + R.hand[0] * TS + fx), Math.round(py + R.hand[1] * TS + fy)); ctx.rotate(ang);
    const sm = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false;
    ctx.drawImage(im, Math.round(-R.grip[0] * k), Math.round(-R.grip[1] * k), Math.round(im.width * k), Math.round(im.height * k));
    ctx.imageSmoothingEnabled = sm; ctx.restore(); return;
  }
  const C = DIG_CFG.hoe, A = C.ang, h = C.hand[dir] || C.hand.down, s = dir === 'left' ? -1 : 1, sz = Math.round(TS * C.size);
  const a = d.ph === 'wind' ? A.rest + (A.wind - A.rest) * d.u : d.ph === 'impact' ? A.wind + (A.impact - A.wind) * Math.min(1, d.u * 1.6) : A.impact;
  const lift = d.ph === 'wind' ? -TS * .18 * d.u : 0, img = C.img || FTOOL_IMG;
  ctx.save(); ctx.translate(Math.round(px + h[0] * TS), Math.round(py + h[1] * TS + lift)); ctx.scale(s, 1); ctx.rotate(a);
  if (img?.complete && img.naturalWidth) { const sm = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false; ctx.drawImage(img, C.cell * 64, 0, 64, 64, Math.round(-sz * .15), Math.round(-sz * .85), sz, sz); ctx.imageSmoothingEnabled = sm; }
  else { ctx.fillStyle = '#7a4e2a'; ctx.fillRect(-1, -sz * .8, 3, sz * .8); ctx.fillStyle = '#9aa3ab'; ctx.fillRect(-1, -sz * .85, sz * .35, Math.max(3, sz * .12)); }   // placeholder: stick + blade
  ctx.restore();
}
// 💥 the splash on the hit cell: cracked grass for a moment, then 4 frames of flying dirt (grass + dirt, or plain dirt)
function digFxDraw(X, Y) {
  const now0 = performance.now(), V = DIG_CFG.vfx, sm = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false;
  for (let i = digFx.length - 1; i >= 0; i--) {
    const e = digFx[i], t = now0 - e.t0, f = Math.floor(t / V.frame); if (f > 3) { digFx.splice(i, 1); continue; }
    const bx = Math.round(e.x * TS + X), by = Math.round(e.y * TS + Y);
    const cr = e.k === 'grass' && t < V.crack && ftOk('tile_grass_cracked'); if (cr) ctx.drawImage(cr, Math.round(bx - TS / 2), Math.round(by - TS), Math.round(TS), Math.round(TS));
    const im = ftOk((e.k === 'grass' ? 'vfx_grass_dirt_' : 'vfx_dirt_') + f); if (!im) continue;   // (no art yet: the FX.burst specks still fly)
    const k = TS / 32 * V.k, w = Math.round(im.width * k), h = Math.round(im.height * k);
    ctx.drawImage(im, Math.round(bx - w / 2), Math.round(by - h - TS * .1), w, h);
  }
  ctx.imageSmoothingEnabled = sm;
}
// 🚿 the watering can (u = watering progress 0..1, or null = just carried): true when the art drew
function canDraw(px, py, dir, u) {
  const C = DIG_CFG.can, side = dir === 'left' || dir === 'right', s = dir === 'left' ? -1 : 1;
  let im, at = C.at[dir] || C.at.down, flip = false, rot = 0;
  if (u == null) im = ftOk('can_' + (C.at[dir] ? dir : 'down'));
  else if (side) { im = ftOk('can_pour_' + C.pour.find(q => u <= q[0])[1]); at = [C.pourAt[0] * s, C.pourAt[1]]; flip = s < 0; }
  else { im = ftOk('can_' + dir); rot = Math.sin(Math.min(1, u * 1.25) * Math.PI) * .5; }   // facing up / down: a tip forward
  if (!im) return false;
  const k = TS / 32 * C.k, w = Math.round(im.width * k), h = Math.round(im.height * k), sm = ctx.imageSmoothingEnabled;
  ctx.save(); ctx.imageSmoothingEnabled = false; ctx.translate(Math.round(px + at[0] * TS), Math.round(py + at[1] * TS)); if (flip) ctx.scale(-1, 1); if (rot) ctx.rotate(rot);
  ctx.drawImage(im, Math.round(-w / 2), -h, w, h); ctx.imageSmoothingEnabled = sm; ctx.restore(); return true;
}
// 🪓 the hoe just carried: standing at the side, handle up
function hoeRest(px, py, H, dir) {
  const im = ftOk('hoe_down'); if (!im) return false;
  const s = dir === 'left' ? -1 : 1, k = TS / 32 * DIG_CFG.art.k, sm = ctx.imageSmoothingEnabled;
  ctx.save(); ctx.imageSmoothingEnabled = false; ctx.translate(Math.round(px + s * TS * .3), Math.round(py - H * .32)); ctx.rotate(s * .18 + Math.sin(performance.now() / 380) * .03);
  ctx.drawImage(im, Math.round(-6.5 * k), Math.round(-8 * k), Math.round(im.width * k), Math.round(im.height * k)); ctx.imageSmoothingEnabled = sm; ctx.restore(); return true;
}
// 🎁 loot hook (digging gives no items yet): call onDigLoot(itemId) to hold the find over the head for ~1.3 s (same show as a caught fish)
const onDigLoot = id => { fishUp = { t0: performance.now(), id }; };
