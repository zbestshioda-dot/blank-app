'use strict';
// 👣 may this step be taken? Plain rules for move() in index.js (D = server/data.js).
const hair = D => D.RADIUS - .04, same = (D, x0, y0, x1, y1) => D.areaAt(x1, y1)?.id === D.areaAt(x0, y0)?.id;   // (a tiny radius slack absorbs the client's rounding to 2 decimals)
// helicopters fly over buildings and walls, but stay inside the map they are on (same margins as the client)
function flyClear(D, x0, y0, x1, y1) {
  const A = D.areaAt(x0, y0);
  return !!A && D.areaAt(x1, y1)?.id === A.id && x1 > A.x + .55 && y1 > A.y + .75 && x1 < A.x + A.w - .55 && y1 < A.y + A.h - .35;
}
// the step must not cross a wall (sampled)
function pathClear(D, x0, y0, x1, y1) {
  const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 0.2));
  // the client slides along walls one axis at a time; checking with a smaller radius keeps corner cuts legal
  for (let i = 1; i <= n; i++) if (D.blocked(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, i === n ? hair(D) : D.RADIUS - 0.12)) return false;
  return same(D, x0, y0, x1, y1);
}
// 🪑 standing on closed ground (a chair against the wall, a bench over the water's edge)? '' = no · 'out' = this step reaches open ground, let it ·
// 'beside' = it does not get out yet: put the player on the free ground beside it (such small steps used to be pulled back for ever, bug 22 Dec)
function offSeat(D, x0, y0, x1, y1) {
  if (Math.hypot(x1 - x0, y1 - y0) <= .01 || !D.blocked(x0, y0, hair(D))) return '';
  return !D.blocked(x1, y1, hair(D)) && same(D, x0, y0, x1, y1) ? 'out' : 'beside';
}
module.exports = { flyClear, pathClear, offSeat };
