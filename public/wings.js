'use strict';
// 🕊️ angel wings (part of game.js, see server/static.js): the admin's for now, p.wg from the server (server/fly.js). They beat while flying, rest folded on the ground
// the sheet: tools/cut_wings.py, rows front / back / side (facing left), frames up / level / down, 152 x 86 a frame, the shoulder point at 76, 50
const WING_PX = 56; let WING_IMG = null;   // that many pixels of the picture make a tile
function drawWings(p, px, py, H, view, dir, moving, t) {
  if (!WING_IMG) { WING_IMG = new Image(); WING_IMG.src = 'assets/wings.webp?v=1'; }
  if (!WING_IMG.naturalWidth) return;
  const beat = p.fl ? t / 130 : moving ? t / 300 : 0, calm = (t / 1000 + (+p.id || 0) % 7) % 6, f = p.fl ? [0, 1, 2, 1][Math.floor(beat) % 4] : moving ? 2 - Math.floor(beat) % 2 : calm < .9 ? [1, 0, 1][Math.floor(calm / .3)] : 2;
  const k = TS / WING_PX * (p.small || 1), row = view === 'front' ? 0 : view === 'back' ? 1 : 2;
  ctx.save(); ctx.translate(Math.round(px + (row < 2 ? 0 : TS * .13 * (dir === 'left' ? 1 : -1))), Math.round(py - H * .4)); if (row === 2 && dir !== 'left') ctx.scale(-1, 1);
  ctx.drawImage(WING_IMG, f * 152, row * 86, 152, 86, Math.round(-76 * k), Math.round(-50 * k), Math.round(152 * k), Math.round(86 * k)); ctx.restore();
}
