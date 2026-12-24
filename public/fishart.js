'use strict';
// 🎣 fishing art: the rod in the hands (4 facings × 3 bends), float, ripple, splash, "!" over the head, the catch held up.
// (part of game.js: the server puts it back at its `//#part fishart.js` line, inside game.js's wrapper)
// Picture: public/assets/fishing/fishing.webp, cut from tools/art_src/fishing_rods.jpg by tools/cut_fishart.py (it prints FA_R).
// 🔁 New rod art: replace the jpg and re-run the cutter, or drop in any webp/png with the same layout and paste FA_R.
//    FA_R rods: [x, y, w, h, handX, handY, tipX, tipY] (hand = where the grip sits in the hands, tip = where the line leaves).
// While the picture is missing or loading, simple drawn placeholders are used: the game never breaks over it.
const FA_R = {"down0":[0,0,13,48,7,0,7,47],"down1":[14,0,14,46,6,0,5,45],"down2":[29,0,18,45,2,0,5,44],"up0":[48,0,13,48,3,47,3,0],"up1":[62,0,13,46,1,45,7,0],"up2":[76,0,16,46,9,45,11,0],"left0":[93,0,48,14,47,2,0,2],"left1":[142,0,48,15,47,7,0,4],"left2":[191,0,47,21,46,16,0,11],"right0":[0,49,48,14,0,2,47,1],"right1":[49,49,47,16,0,6,46,4],"right2":[97,49,47,21,0,16,46,11],"float":[145,49,13,12],"fsplash":[159,49,14,12],"ripple":[174,49,18,10],"splash":[193,49,16,13],"bang":[210,49,7,17],"fish":[218,49,15,10],"hook":[234,49,11,17]};
const FA_HAND = { down: [.16, -.55], up: [.14, -.62], left: [-.2, -.58], right: [.2, -.58] };   // grip point from the feet, in tiles
const FA_PX = 1 / 27;      // tiles per art pixel (a 46 px rod ≈ 1.7 tiles)
const FA_UP_MS = 1300;     // the catch is held up over the head this long
const FA_IMG = new Image(); FA_IMG.src = '/assets/fishing/fishing.webp?v=2';
const faOk = () => FA_IMG.complete && FA_IMG.naturalWidth > 0;
// 🐟 ONE fish shown large (share card, catch pop-up): its own sharp picture, loaded when asked for (tools/cut_fishbig.py). The atlas holds it 64 px wide, 32 on phones
const fishBig = id => G.items[id]?.spr?.startsWith('fish_') ? `assets/fish/${G.items[id].spr.slice(5)}.webp?v=1` : '';
// 🐟 a fish as small as a hand, for drawing in town: its place on the sheet, or its own little file (the 54 of 23 Dec are not on the sheet): [picture, x, y, w, h] once it is here
const fishPic = id => { const it = G?.items?.[id], f = it && atlas?.sprites?.[it.spr]; if (f) return atlasImg && [atlasImg, ...f]; const im = it?.img && heldPic(id).im; return im?.naturalWidth ? [im, 0, 0, im.naturalWidth, im.naturalHeight] : null; };
let fishUp = null;         // { t0, id } — the fish I just landed, shown over my head
// draw one cut piece with its own point (ax, ay in art pixels) at screen x, y; pixel-snapped, no smoothing
function faPiece(n, x, y, ax, ay, s, alpha = 1) {
  const r = FA_R[n]; if (!r || !faOk()) return false;
  const dx = Math.round(x - ax * s), dy = Math.round(y - ay * s), w = Math.round(r[2] * s), h = Math.round(r[3] * s);
  const sm = ctx.imageSmoothingEnabled, a0 = ctx.globalAlpha; ctx.imageSmoothingEnabled = false; ctx.globalAlpha = a0 * alpha;
  ctx.drawImage(FA_IMG, r[0], r[1], r[2], r[3], dx, dy, w, h); ctx.imageSmoothingEnabled = sm; ctx.globalAlpha = a0; return true;
}
// who is fishing and how: { dir, lvl, wait/bite/fight } from my own cast or the roster (s.fc 1 wait · 2 bite · 3 fight, s.fcB = float)
function faCast(p) {
  const mine = p.id === myId, b = mine ? (me?.cast && bobber) : p.fc && p.fcB; if (!b) return null;
  const dx = b.x - p.rx, dy = b.y - p.ry, V = { left: -dx, right: dx, up: -dy, down: dy };
  const dir = V[p.view] > .3 ? p.view : Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down';   // the way the body faces, if the float is that way
  const st = mine ? me.cast.state : ['', 'wait', 'bite', 'fight'][p.fc] || 'wait', ten = mine && FG ? FG.ten : st === 'fight' ? .6 : st === 'bite' ? .4 : 0;
  return { dir, st, lvl: ten > .55 ? 2 : ten > .25 ? 1 : 0 };
}
// before the body: works out the rod (drawn now when it is behind, facing up) and raises the arms for a catch
function faPre(p, px, py, H) {
  p.armsUp = p.fUp = p.id === myId && !!fishUp && performance.now() - fishUp.t0 < FA_UP_MS;   // (fUp = holding a catch up; a hoe on its way up only sets armsUp)
  const c = p.fUp ? null : faCast(p); p._tip = null; if (!c) return null;
  const r = { c, px, py, H }; if (c.dir === 'up') faRod(p, r); return r;
}
// after the body: the rod in front (down / left / right), the "!" on a bite, the catch held up
function faPost(p, r, px, py, H) {
  if (r && r.c.dir !== 'up') faRod(p, r);
  const now0 = performance.now(), top = py - H * .97;
  if (r?.c.st === 'bite') {                                   // ❗ a bite: pops up and bounces
    const u = (now0 - (p.id === myId ? fishBiteT : 0)) / 160, k = p.id === myId ? Math.min(1, Math.max(.3, u)) : 1, s = TS * FA_PX * 1.4 * k, y = top - TS * (.42 + Math.abs(Math.sin(now0 / 140)) * .08);
    if (!faPiece('bang', px, y, 3.5, 16, s)) { ctx.fillStyle = '#ff4a3a'; ctx.font = `bold ${Math.round(TS * .5 * k)}px sans-serif`; ctx.textAlign = 'center'; ctx.fillText('!', Math.round(px), Math.round(y)); }
  }
  if (p.fUp) {                                                // 🐟 held up high, then it fades away
    const u = (now0 - fishUp.t0) / FA_UP_MS, y = top + TS * (.08 - Math.min(1, u * 5) * .1), a = u > .8 ? (1 - u) / .2 : 1;
    const [im, ...sp] = fishUp.id && fishPic(fishUp.id) || [];
    if (im) { const s = TS * .9 / Math.max(sp[2], sp[3]), sm = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = im !== atlasImg; ctx.globalAlpha = a; ctx.drawImage(im, sp[0], sp[1], sp[2], sp[3], Math.round(px - sp[2] * s / 2), Math.round(y - sp[3] * s), Math.round(sp[2] * s), Math.round(sp[3] * s)); ctx.globalAlpha = 1; ctx.imageSmoothingEnabled = sm; }
    else if (!faPiece('fish', px, y, 7.5, 9, TS * FA_PX * 2.2, a)) { ctx.globalAlpha = a; ctx.fillStyle = '#c7d4dc'; ctx.beginPath(); ctx.ellipse(px, y - TS * .12, TS * .25, TS * .1, 0, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
  }
}
// the rod: grip in the hands, tip out over the water; p._tip = where the line starts (used by drawBobber / drawOtherCasts)
function faRod(p, r) {
  const { c, px, py } = r, h = FA_HAND[c.dir], hx = px + h[0] * TS, hy = py + h[1] * TS, n = c.dir + c.lvl, q = FA_R[n], s = TS * FA_PX;
  if (faPiece(n, hx, hy, q[4], q[5], s)) { p._tip = { x: Math.round(hx + (q[6] - q[4] + .5) * s), y: Math.round(hy + (q[7] - q[5] + .5) * s) }; return; }
  // placeholder: a plain two-tone stick bending toward the water
  const L = TS * 1.3, ux = c.dir === 'left' ? -1 : c.dir === 'right' ? 1 : 0, uy = c.dir === 'up' ? -1 : c.dir === 'down' ? 1 : 0, bend = TS * .15 * c.lvl;
  const tx = Math.round(hx + ux * L), ty = Math.round(hy + uy * L - (ux ? TS * .3 : 0) + bend);
  ctx.lineCap = 'round'; ctx.strokeStyle = '#4a2e16'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(hx, hy); ctx.quadraticCurveTo((hx + tx) / 2, (hy + ty) / 2 - bend, tx, ty); ctx.stroke();
  ctx.strokeStyle = '#c9a26a'; ctx.lineWidth = 1; ctx.stroke(); p._tip = { x: tx, y: ty };
}
// Prefer the current facing. Turn in place if the shore is behind us.
const FA_DIRS = { down: [[0, 1], [.7, .7], [-.7, .7]], up: [[0, -1], [.7, -.7], [-.7, -.7]], left: [[-1, 0], [-.7, .7], [-.7, -.7]], right: [[1, 0], [.7, .7], [.7, -.7]] };
function faceFishingWater() {
  const s = P.get(myId);
  if (!s) return false;
  if (FA_DIRS[s.view] && findWater(s.x, s.y, FA_DIRS[s.view])) return true;
  const target = findWater(s.x, s.y);
  if (!target) return false;
  const dx = target.x - s.x, dy = target.y - s.y;
  s.f = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 0 : 4) : (dy < 0 ? 2 : 6);
  return true;
}
