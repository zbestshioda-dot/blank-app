'use strict';
// ⛏️ the dig animation, for anyone the server says just swung the hoe ('ftool' k 0): wind-up → impact + hit-stop → recovery.
// (part of game.js: the server puts it back at its `//#part digfx.js` line, inside game.js's wrapper)
// 🔧 Every timing is here; how the tools are held (hands, elbows, turn of the tool) is in toolgrip.js.
const DIG_CFG = {
  hand: 380,                                          // ms: sowing a seed / picking a plant holds you this long
  wind: 230, impact: 70, stop: 230, rec: 70,                      // ms: hoe up over the shoulder and held, the strike, blade left in the ground, back (24 Dec: a held wind-up, then a snap)
  pose: { wind: [.94, 1.06, -2], impact: [1.08, .92, 2] },          // [scaleX, scaleY, offsetY px]; recovery eases back to [1, 1, 0]
  arc: 130,                                                       // the white sweep behind the blade (ms)
  shake: 2, shakeMs: 110,                                         // screen shake (px, ms): my own digs only
  dirt: ['#7a5230', '#5c3b20', '#a07a4a'], dirtN: 10,
  art: { dir: 'assets/farmtool/', v: 2 },   // the tool pictures: hoe_<dir>, can_<dir>, can_pour_0..3 (cut by tools/cut_farmtools.py, 32 px a tile)
  // 🚿 the watering can art: can_<dir>.png in the hand, can_pour_0..3 (drawn facing right, flipped for left) while watering
  can: {
    pour: [[.16, 0], [.24, 1], [.66, 2], [.74, 3], [1, 0]],        // [until u, frame] over the 1.1 s watering
    drop: .46, hit: .62, busy: 720 },                            // the water leaves the spout, lands (u); how long I stand still (ms)
  vfx: { frame: 70, k: 1.6 },                         // splash: ms a frame (4 frames), size
};
// 🌱 ground states the farm art covers (tile_<state>.png): ready for seeding / growing to use (soil itself is drawn by the
//    existing auto-joining soil art, assets/soil.webp: dry + wet)
// my own dig: the server's soil often comes before the blade is down; it stays hidden until then
const digSoon = (x, y) => { const f = FTOOL.get(myId); return !!f && f[0] === 0 && !!f[2] && !f[2].fill && f[2].x === x && f[2].y === y && performance.now() - f[1] < DIG_CFG.wind + 30; };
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
const digBusy = () => { const f = FTOOL.get(myId); if (!f) return false; const t = performance.now() - f[1]; return f[0] === 0 ? t < DIG_MS : f[0] === 1 ? !!f[2] && t < DIG_CFG.can.busy : t < DIG_CFG.hand; };   // my walking waits for the swing (0.6 s) / the pour (0.72 s, only with the can in the hand)
// my own swing starts at the press, not when the server answers; its echo is then skipped (network.js). at = the cell being watered
const toolGo = (k, at) => FTOOL.set(myId, [k, performance.now(), at || null]);
const toolEcho = m => { const f = m.id === myId && FTOOL.get(myId); return !!f && f[0] === m.k && performance.now() - f[1] < 1500; };
const digStep = p => (p.view === 'left' || p.view === 'right') && digPhase(p)?.ph === 'impact' ? 1 : 0;   // a step into the strike
// squash/stretch for the body: [sx, sy, oy] or null
function digPose(p) {
  const d = digPhase(p); if (!d) return null; const C = DIG_CFG.pose;
  if (d.ph === 'wind') return C.wind; if (d.ph === 'impact') return C.impact;
  const k = 1 - d.u; return [1 + (C.impact[0] - 1) * k, 1 + (C.impact[1] - 1) * k, C.impact[2] * k];
}
// before the body: arms up on the wind-up; facing up the hoe goes behind; the impact bursts dirt (+ shakes my screen) once
function digPre(p, px, py, H, dir) {
  p._tp = tgPose(p, dir); p._tb = null; if (dir === 'up') { canSplash(p, px, py, dir); tgDraw(p, px, py, H); }   // ✊ which way the tool is held (toolgrip.js)
  const d = digPhase(p); if (!d) return;
  if (d.ph !== 'wind' && !digHit.has(d.f[1])) {
    digHit.add(d.f[1]); if (digHit.size > 40) digHit.clear();
    const v = DIG_DIR[dir] || [0, 1], x = p.x + v[0] * .9, y = p.y + v[1] * .9 - .35;
    const cx = Math.floor(p.x) + v[0], cy = Math.floor(p.y) + v[1];
    digFx.push({ x: cx + .5, y: cy + 1, t0: performance.now(), k: tileAt(cx, cy) === '.' ? 'grass' : 'dirt' }); if (digFx.length > 12) digFx.shift();
    for (const c of DIG_CFG.dirt) FX.burst(x, y, c, Math.ceil(DIG_CFG.dirtN / DIG_CFG.dirt.length / 2));
    if (p.id === myId) { FX.play('chop'); digShakeT = performance.now(); if (navigator.vibrate) navigator.vibrate(25); }
  }
}
// the screen shake (px): small, quick, only after my own impact
function digShake() {
  const u = (performance.now() - digShakeT) / DIG_CFG.shakeMs; if (u < 0 || u >= 1) return { x: 0, y: 0 };
  const a = DIG_CFG.shake * (1 - u); return { x: Math.round(Math.sin(u * 40) * a), y: Math.round(Math.cos(u * 33) * a) };
}
// ⚪ the sweep of the blade: a thin white crescent of square dots, gone in a blink
function digArc(px, py, dir, t) {
  const n = DIG_CFG.arc; if (t < 0 || t >= n) return; const v = t / n, s = dir === 'left' ? -1 : 1, z = Math.max(2, Math.round(TS / 20)), side = dir === 'left' || dir === 'right';
  ctx.save();
  for (let i = 0; i < 12; i++) { const q = i / 11; if (q < v * .8) continue; ctx.globalAlpha = (1 - v) * (.25 + q * .7); const w = Math.max(1, Math.round(z * (.5 + Math.sin(q * Math.PI))));
    const a = -1.9 + q * 2.1, x = side ? Math.cos(a) * TS * .95 * s : (q - .5) * TS * .5, y = side ? Math.sin(a) * TS * .95 : (dir === 'up' ? -.9 : -.75 + q * .7) * TS;
    ctx.fillStyle = '#5f7f9c'; ctx.fillRect(Math.round(px + x) - 1, Math.round(py - TS * .45 + y) + 1, w + 1, w + 1); ctx.fillStyle = '#fff'; ctx.fillRect(Math.round(px + x), Math.round(py - TS * .45 + y), w, w); }   // (a shade under it: it must show on snow too)
  ctx.restore();
}
// 💧 the water: one drop falls from the spout onto the cell, bursts, and the spray flies apart in a ring
function canSplash(p, px, py, dir) {
  const f = FTOOL.get(p.id), C = DIG_CFG.can; if (!f || f[0] !== 1) return; const u = (performance.now() - f[1]) / 1100; if (u < C.drop || u >= 1.15) return;
  const v = DIG_DIR[dir] || DIG_DIR.down, at = f[2] || { x: Math.floor(p.x) + v[0], y: Math.floor(p.y) + v[1] }, z = Math.max(2, Math.round(TS / 16));
  const x = px + (at.x + .5 - p.rx) * TS, side = !!v[0], y = py + (at.y + (dir === 'up' ? .2 : side ? .8 : .55) - p.ry) * TS, sx = side ? px + v[0] * TS * .76 : x, sy = side ? Math.min(y - TS * .12, py - TS * .36) : y - TS * .75, dot = (a, b, c, w = z) => { ctx.fillStyle = c; ctx.fillRect(Math.round(a - w / 2), Math.round(b - w / 2), w, w); };
  ctx.save();
  if (u < C.hit) { const q = (u - C.drop) / (C.hit - C.drop); for (let i = 0; i < 3; i++) { const e = Math.max(0, q - i * .12); dot(sx + (x - sx) * e, sy + (y - sy) * e * e, i ? '#8fd8ff' : '#e6f9ff', i ? z : z * 1.5 | 0); } }   // (from the spout)
  else { const q = (u - C.hit) / (1.15 - C.hit), e = 1 - (1 - q) ** 2; if (!f[3]) { f[3] = 1; if (p.id === myId) FX.play('plop'); }
    ctx.globalAlpha = q < .55 ? 1 : 1 - (q - .55) / .45;
    for (let r = 0; r < 2; r++) for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + r * .31, d = TS * (r ? .27 : .46) * e; dot(x + Math.cos(a) * d, y + Math.sin(a) * d * .72 - Math.sin(q * Math.PI) * TS * .1, (i + r) % 3 ? '#7fd0ff' : '#e6f9ff', q < .3 ? z * 1.5 | 0 : z); }
    if (q < .3) for (let i = 0; i < 5; i++) dot(x + (i - 2) * z, y - (2 - Math.abs(i - 2)) * z * .6, '#f2fcff', z * 1.6 | 0); }
  ctx.restore();
}
// 💥 the splash on the hit cell: 4 frames of flying dirt (grass + dirt, or plain dirt)
function digFxDraw(X, Y) {
  const now0 = performance.now(), V = DIG_CFG.vfx, sm = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false;
  for (let i = digFx.length - 1; i >= 0; i--) {
    const e = digFx[i], t = now0 - e.t0, f = Math.floor(t / V.frame); if (f > 3) { digFx.splice(i, 1); continue; }
    const bx = Math.round(e.x * TS + X), by = Math.round(e.y * TS + Y);
    const im = ftOk((e.k === 'grass' ? 'vfx_grass_dirt_' : 'vfx_dirt_') + f); if (!im) continue;   // (no art yet: the FX.burst specks still fly)
    const k = TS / 32 * V.k, w = Math.round(im.width * k), h = Math.round(im.height * k);
    ctx.drawImage(im, Math.round(bx - w / 2), Math.round(by - h - TS * .1), w, h);
  }
  ctx.imageSmoothingEnabled = sm;
}
// 🎁 loot hook (digging gives no items yet): call onDigLoot(itemId) to hold the find over the head for ~1.3 s (same show as a caught fish)
const onDigLoot = id => { fishUp = { t0: performance.now(), id }; };
