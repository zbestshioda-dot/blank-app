'use strict';
// 🏊 the park pool (split out of index.js, 22 Dec): swimmers stay inside the water; everyone else (on foot or in a vehicle) stays out of it.
// P = D.POOL: the pool's rectangle, its tiled rim included. The page checks the same lines (public/amusement.js inPoolW, nearPoolW, poolDeep).
const inWater = (P, x, y) => x > P.x0 + 1 && x < P.x1 - 1 && y > P.y0 + 1.05 && y < P.y1 - .4;   // (the rim is .55-.7 wide, half a swimmer .35; y = their feet, .33 under the waterline)
const near = (P, x, y) => x > P.x0 - .35 && x < P.x1 + .35 && y > P.y0 - .1 && y < P.y1 + .45;
const deep = (P, x, y) => Math.min(x - P.x0 + .35, P.x1 + .35 - x, y - P.y0 + .1, P.y1 + .45 - y);
// where swimmer number `slot` (0-9) goes in: two rows of five
const seat = (P, slot) => ({ x: (P.x0 + P.x1) / 2 - 4 + slot % 5 * 2, y: (P.y0 + P.y1) / 2 - .6 + Math.floor(slot / 5) * 2.4 });
module.exports = { inWater, near, deep, seat };
