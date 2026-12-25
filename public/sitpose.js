'use strict';
/* 🪑 sitting and lying that look like it (24 Dec, user ask): on a bench the thighs go forward and the shins hang down, on the ground the legs lie open in front,
   in a hospital bed the head is on the pillow and the blanket over the body. Made from the standing frame, so every outfit has it (a robe or a long skirt folds as one piece).
   Called by drawPlayer (werewolf.js) and drawCharTo (vehicles.js). (part of game.js: `//#part sitpose.js`) */
const SIT = { hip: 102, knee: 108, foot: 119, mid: 63 };   // rows and middle of the cell (126 x 120): hips, knees, soles
const sitSplit = new WeakMap();   // frame → are there two legs (a gap or a dark line between them, row by row), or one skirt / robe
function sitLegs(fr) {
  let v = sitSplit.get(fr); if (v !== undefined) return v;
  try { const d = fr.getContext('2d').getImageData(SIT.mid - 2, SIT.knee + 1, 4, 8).data; let n = 0; for (let y = 0; y < 8; y++) for (let x = 0; x < 4; x++) { const i = (y * 4 + x) * 4; if (d[i + 3] < 60 || d[i] + d[i + 1] + d[i + 2] < 190) { n++; break; } } v = n >= 6; } catch { v = false; }
  sitSplit.set(fr, v); return v;
}
// the figure on g, whose origin is where they sit (mode: 'bench' = something high, 'floor' = the ground); the side frame looks left
function sitDraw(g, fr, k, ax, view, mode) {
  const { hip, knee, foot, mid } = SIT, W = CH_ATLAS.w, cut = (sx, sy, sw, sh, dx, dy, dw = sw, dh = sh) => g.drawImage(fr, sx, sy, sw, sh, dx * k, dy * k, dw * k, dh * k);
  if (view === 'side') {
    const L = 10, x = -7 - L;
    cut(50, knee, 24, foot - knee + 1, x - 7, -5, 19);                                                        // the shin, down from the edge of the seat
    cut(0, 0, W, hip + 2, -ax, -hip - 1);
    g.save(); g.translate(-3 * k, -5.5 * k); g.rotate(Math.PI / 2); cut(52, hip, 20, 13, -5.5, 0, 11, L + 7); g.restore();   // the thigh, over the seat
    const arm = 14; cut(ax + 1, hip - arm, 10, arm + 3, 1, -arm - 1);                                          // the arm over it
    return;
  }
  if (view === 'back') { cut(0, 0, W, hip + 6, -ax, -hip - 6); return; }
  const two = sitLegs(fr);
  if (mode === 'floor') {
    cut(0, hip, W, foot - hip + 1, -ax, -8, W, 8); cut(0, 0, W, hip, -ax, -hip - 7.5);
    if (two) for (const s of [-1, 1]) { g.save(); g.translate(s * 5.5 * k, -8.5 * k); g.rotate(-s * 1.02); cut(s < 0 ? mid - 13 : mid, hip + 1, 13, foot - hip, -6.5, -2); g.restore(); }
    return;
  }
  if (!two) { cut(0, hip, W, foot - hip + 1, -ax, -1, W, 13); cut(0, 0, W, hip, -ax, -hip - .5); return; }
  for (const s of [-1, 1]) { const x0 = s < 0 ? mid - 14 : mid; cut(x0, knee, 14, foot - knee + 1, s < 0 ? -16 : 2, 2.5); cut(x0, hip, 14, knee - hip, s < 0 ? -16.5 : 1.5, -3, 15, 7); }   // knees apart, towards you
  cut(0, 0, W, hip, -ax, -hip - 1.5);
}
// 😴 closed eyes: the eyes of any face are wiped off its cell and two lids drawn (pchar.js drawFace)
function shutEyes(cell) {
  const c = cell.getContext('2d'), side = cell.width < 50, y = side ? 25 : 30; c.clearRect(0, side ? 18 : 23, cell.width, side ? 14 : 14); c.fillStyle = '#4a2130';
  for (const x of side ? [11] : [15, 37]) for (let i = -5; i <= 5; i++) c.fillRect(x + i, y + (Math.abs(i) > 4 ? -1 : Math.abs(i) > 2 ? 0 : 1), 1, Math.abs(i) > 4 ? 1 : 2);
}
// z z z going up from the head
function drawZzz(x, y, t, id) {
  ctx.save(); ctx.textAlign = 'center'; ctx.lineJoin = 'round';
  for (let i = 0; i < 3; i++) { const a = (t / 2600 + i / 3 + id * .37) % 1; ctx.globalAlpha = Math.min(1, a * 5, (1 - a) * 2.6); ctx.font = `800 ${Math.round(TS * (.2 + a * .2))}px sans-serif`; const X = x + (a * .5 + Math.sin(a * 7) * .06) * TS, Y = y - a * TS * .75; ctx.strokeStyle = '#2b3f6b'; ctx.lineWidth = TS * .07; ctx.strokeText('z', X, Y); ctx.fillStyle = '#e4f0ff'; ctx.fillText('z', X, Y); }
  ctx.restore();
}
// 🛏️ the bed under someone lying down: only the hospital's (their picture lies the way the sleeper does)
const BEDAT = new Map();
function bedUnder(p) {
  if (p.pose !== 'bed') return null; const key = Math.round(p.x * 20) + ':' + Math.round(p.y * 20);
  if (!BEDAT.has(key)) { if (!G?.stations) return null; BEDAT.set(key, G.stations.find(q => q.type === 'bed' && Math.abs(q.x - p.x) < .25 && Math.abs(q.y - p.y) < .25) || null); }
  return BEDAT.get(key);
}
// head on the pillow, the blanket (that part of the bed's own picture) drawn again over the body, a little higher where the body is; it breathes. bx, by = the bed's bottom middle on screen
const BED_DY = -.2, BED_W = 88 / 48, BED_H = 54 / 48;
function drawInBed(p, bx, by, k, t) {
  const w = BED_W * TS, h = BED_H * TS, x0 = bx - w / 2, y0 = by - h, br = Math.sin(t / 900 + ((+p.id || 0) % 7)) * .012 * TS;
  ctx.save(); ctx.translate(x0 + w * .84, y0 + h * .46); ctx.rotate(-Math.PI / 2); drawCharTo(ctx, p, 0, 0, k * .9, 'front', 0, false, false, true); ctx.restore();
  const X = f => x0 + w * f, Y = f => y0 + h * f, top = Y(.2) - br;
  const q = new Path2D(); q.moveTo(X(.45), Y(.71)); q.bezierCurveTo(X(.41), Y(.6), X(.41), Y(.34), X(.46), top); q.quadraticCurveTo(X(.62), top - h * .03, X(.78), Y(.27)); q.quadraticCurveTo(X(.87), Y(.29), X(.865), Y(.4)); q.lineTo(X(.865), Y(.71)); q.closePath();
  const g = ctx.createLinearGradient(0, top, 0, Y(.71)); g.addColorStop(0, '#fffaf0'); g.addColorStop(.45, '#f1e8cf'); g.addColorStop(1, '#d3c39c');
  ctx.save(); ctx.fillStyle = g; ctx.fill(q); ctx.save(); ctx.clip(q); ctx.strokeStyle = '#cdbd95'; ctx.lineWidth = Math.max(1, TS * .025);
  ctx.beginPath(); ctx.moveTo(X(.62), Y(.3)); ctx.quadraticCurveTo(X(.65), Y(.45), X(.62), Y(.66)); ctx.moveTo(X(.76), Y(.36)); ctx.quadraticCurveTo(X(.74), Y(.5), X(.77), Y(.62)); ctx.stroke();   // two soft folds
  ctx.fillStyle = '#fffdf6'; ctx.beginPath(); ctx.ellipse(X(.44), Y(.45), w * .075, h * .36, .08, 0, 7); ctx.fill(); ctx.stroke(); ctx.restore();   // the turned-down edge
  ctx.strokeStyle = '#2f2018'; ctx.lineWidth = Math.max(1.5, TS * .035); ctx.stroke(q); ctx.restore();
}
// 🔍 all the poses of some outfits on one picture (a PNG data URL): __lt.sit(['mnew'], 3); call it twice, the sheets load first
function sitSheet(l, k = 3) {
  const c = document.createElement('canvas'), S = 110 * k; c.width = S * 7; c.height = S * l.length; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.fillStyle = '#a9c98c'; g.fillRect(0, 0, c.width, c.height);
  l.forEach((of, r) => [['front', 'bench'], ['side', 'bench'], ['back', 'bench'], ['front', 'floor'], ['side', 'floor', 1], ['front', 'floor', 1]].forEach(([v, m, sh], i) => drawCharTo(g, { id: 1, g: 'm', of, lk: {}, shut: !!sh }, S * (i + .5), S * (r + .82), k, v, 0, false, m)));
  l.forEach((of, r) => { g.save(); g.translate(S * 6.9, S * (r + .55)); g.rotate(-Math.PI / 2); drawCharTo(g, { id: 1, g: 'm', of, lk: {} }, 0, 0, k, 'front', 0, false, false, true); g.restore(); });
  return c.toDataURL('image/png');
}
