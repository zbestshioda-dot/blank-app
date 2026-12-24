'use strict';
// ☠️ The poisoned forest's plan (22 Dec, the user's new pictures: great dead trees, ruined arch, giant toadstools, thorns, barrels, bones, log).
// One trail in from the gate, a fork to each of the four clearings, a slime pool beside it; the big things stand round the edges so the
// clearings stay open. The rocks, ore and choppable trees are rolled for each player on the free ground (server/toxic.js).
const { kit } = require('./plankit');
const AREA = [114, 54, 161, 91], POOLS = [[136, 70], [154, 68], [130, 86]];
const LANES = [[115, 72, 149, 73], [125, 66, 126, 71], [143, 65, 144, 71], [123, 74, 124, 78], [148, 74, 149, 76]];   // the trail and its forks
const RITE = [126, 63, 7, 5], inRite = (x, y) => ((x - RITE[0]) / (RITE[2] + .5)) ** 2 + ((y - RITE[1]) / (RITE[3] + .5)) ** 2 <= 1;   // 🔮 the ritual ground (user 25 Dec: asleep, it will unlock something one day)
const onTrail = (x, y) => inRite(x, y) || LANES.some(([a, b, c, d]) => x >= a && x <= c && y >= b && y <= d);   // no rock or tree is rolled here: the way stays clear

function apply(ctx) {
  const K = kit(ctx, AREA), { set, lay, P, clear } = K, { TREES } = ctx, [X0, Y0, X1, Y1] = AREA;
  clear();
  const oval = (cx, cy, rx, ry, c, more = 0) => { for (let y = cy - Math.ceil(ry); y <= cy + ry; y++) for (let x = cx - Math.ceil(rx); x <= cx + rx; x++) if (((x - cx) / (rx + more)) ** 2 + ((y - cy) / (ry + more)) ** 2 <= 1) set(x, y, c); };
  const belt = (x, y) => { set(x, y, 'g'); if ((x + y) % 2 === 0) TREES.push([x, y, ['pine', 'pine2', 'tx_tree', 'pine'][(x * 7 + y * 3) % 4]]); };
  for (let x = X0; x <= X1; x++) { belt(x, Y0); belt(x, Y1); } for (let y = Y0 + 1; y < Y1; y++) { belt(X0, y); belt(X1, y); }
  // the clearings, the trail and its forks, the pools
  for (const [x, y, rx, ry] of [RITE, [148, 80, 6, 4], [144, 62, 4, 3], [124, 82, 5, 3]]) oval(x, y, rx, ry, 'm', .4);   // (.4: no lone square at its four ends)
  for (const [a, b, c, d] of LANES) lay(a, b, c, d, 'm');
  for (const [x, y] of POOLS) { oval(x, y, 1.8, 1.2, 'w'); P('tx_puddle', x, y + 1, { w: 0 }); }

  const big = (s, x, y) => { P(s, x, y, { w: 2 }); for (const i of [-1, 0]) set(Math.round(x) + i, Math.floor(y - 1.5), 'g'); };   // two squares deep: nothing gets rolled behind it
  for (const [x, y] of [[116.6, 63.6], [135, 62], [153, 61.6], [138, 81], [118, 88.6], [156, 88.8]]) big('tx_big', x, y);
  for (const [x, y] of [[132, 70.9], [134, 87.4], [158, 69.8]]) big('tx_shroom', x, y);
  P('tx_arch', 126, 70.6, { w: 0 }); set(124, 70, 'g'); set(127, 70, 'g');
  P('tx_barrel', 151, 71.8, { w: 2 }); P('tx_sign', 122, 71.8, { w: 1 }); P('tx_cart', 129.6, 75.3, { w: 1 });
  P('tx_bones', 121.6, 84.2, { w: 2 }); P('tx_bones', 151.4, 83.6, { w: 2 }); P('tx_log', 140, 76, { w: 2 }); P('tx_log', 118.4, 78.4, { w: 2 });
  for (const [x, y] of [[136, 64.4], [157, 76.6], [143, 88.4], [119, 68.8]]) P('tx_thorn', x, y, { w: 2 });
  for (const [x, y] of [[146.4, 61.6], [120.6, 63.4]]) P('tx_skull', x, y, { w: 0 });
  // the stone circle: the altar in the middle, bowls of fire at its corners, a rune stone behind, the things of the rite around it (at night some of it glows: RITE_GLOW in public/townart.js)
  P('rt_altar0', 126, 65.6, { w: 0, sc: .95, sy: 64.6 }); lay(124, 62, 127, 63, 'o'); lay(123, 63, 128, 63, 'o'); lay(124, 64, 127, 64, 'o');
  P('rt_rune0', 126, 60.2, { w: 2 }); P('rt_fire0', 121.5, 61.4, { w: 1 }); P('rt_broken', 131, 61.4, { w: 2 }); P('rt_fire0', 121.5, 66.8, { w: 1 }); P('rt_fire0', 130.5, 66.8, { w: 1 });
  P('rt_candle0', 123.4, 66.7, { w: 1, sc: .8 }); P('rt_candle0', 128.6, 66.7, { w: 1, sc: .8 }); P('rt_stand0', 123.5, 60, { w: 1, sc: .9 }); P('rt_bell', 132, 64.6, { w: 2 }); P('rt_chest', 128.8, 59.8, { w: 2, sc: .8 });
  K.rows(ctx.UND);
}
module.exports = { apply, onTrail, AREA };
