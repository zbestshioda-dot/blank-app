'use strict';
// 🛕 The temple plan (22 Dec, the user's new pictures: wall, gate, naga, little chedis, bodhi tree, alms bowls): one long view from the
// gate in the south wall over the lotus pond to the hall. West of it the bodhi tree, below that the old haunted house; east the golden
// chedi with the wedding lawn before it, below that the shop and the bell tower on the path to the cemetery. Everything mirrored about x = 206.
// server/data.js builds the old grounds first (its stations keep their ids); this has the last word. The Loy Krathong fair (FAIR in
// server/data.js) was laid out for the old grounds: lay it out again before the next one.
const { kit } = require('./plankit');
const AREA = [184, 52, 243, 83], CX = 206, WEST = 191, EAST = 221, GRAVES = 236, WALL = 81.95;   // the axes, and the foot of the south wall

function apply(ctx) {
  const { STATIONS, GATES, UND, HAUNT, LK } = ctx, K = kit(ctx, AREA), { set, st, go, lay, P, row, fence } = K, mir = xs => [...xs, ...xs.map(x => 2 * CX - x)];
  K.clear();
  // ---------------------------------------------------------------- ground: brick on the long view, slabs in the courts and on the paths, a dirt track to the haunted house
  lay(197, 64, 214, 67, 'k'); lay(199, 68, 212, 78, 'k'); lay(201, 70, 210, 76, 'w'); lay(203, 79, 208, 80, 'k'); lay(204, 81, 207, 83, 'k');
  lay(187, 60, 194, 65, ','); lay(195, 64, 196, 65, ','); lay(217, 57, 224, 65, ','); lay(215, 64, 216, 65, ',');
  lay(213, 76, 226, 76, ','); lay(213, 77, 234, 78, ','); lay(220, 70, 221, 75, ','); lay(235, 57, 236, 79, ','); lay(186, 76, 198, 78, 'm');

  // ---------------------------------------------------------------- the wall: white with a red roof, posts at the corners and between, the gate on the axis
  const post = (x, y) => P('wt_post', x, y, { w: 0 }), side = (x, y, six, two) => { for (let i = 0; i < six; i++) P('wt_side', x, y += 6, { w: 0 }); for (let i = 0; i < two; i++) P('wt_side2', x, y += 2, { w: 0 }); };
  lay(184, 82, 203, 83, 'g'); lay(208, 82, 243, 83, 'g'); fence('wt_wall', 184, 244, 52.95); fence('wt_wall', 184, 203.5, WALL); fence('wt_wall', 208.5, 244, WALL);
  for (const x of [184, 243]) { lay(x, 53, x, 80, 'g'); side(x + .5, 52.8, 4, 2); } lay(227, 53, 227, 76, 'g'); lay(227, 79, 227, 80, 'g'); side(227.5, 51.8, 4, 0);   // the way through to the cemetery is left open
  for (const x of [184.5, 195.25, 206, 216.75, 227.5, 235.5, 243.5]) { post(x, 53); if (Math.abs(x - CX) > 1) post(x, WALL + .05); } post(227.5, 77); post(227.5, 80.6);
  P('wt_gate', CX, WALL + .02, { w: 0 }); set(204, 81, 'o'); set(207, 81, 'o'); go('gate_town_t', CX, 82.4); Object.assign(GATES.temple_in, { x: CX, y: 79.7 });

  // ---------------------------------------------------------------- the buildings (the client paints them: drawWat in public/watbells.js)
  const wat = (k, cx, front, w, h) => { lay(cx - w / 2, front - h, cx + w / 2 - 1, front - 1, 'o'); Object.assign(st('wat_' + k), { cx, cy: front - h / 2, w, h }); };
  wat('bot', CX, 64, 10, 6); wat('chedi', EAST, 62, 6, 5); wat('shop', 216, 76, 6, 3); wat('bell', 224.5, 76, 3, 3); go('tshop', 216, 76.7); go('wat_ring', 224.5, 76.7);
  // Open pavilion north of the bodhi court. Keep every tile walkable.
  STATIONS.push({ ...st('wat_bot'), id: 'wat_sala', k: 'sala', label: 'ศาลาวัด', cx: 194, cy: 58.5, w: 5, h: 3 });

  // the hall: naga either side of the steps, a little chedi and a frangipani at each corner; the abbot and the fortune sticks in front, alms bowls to one side
  P('wt_naga_l', 203.2, 64.95, { w: 2 }); P('wt_naga', 208.8, 64.95, { w: 2 }); for (const x of mir([198.6])) { P('wt_chedi', x, 62.8, { w: 2 }); P('tree_white', x, 58.6); }
  P('wt_bowls', 199.4, 65.7, { w: 2 }); P('d_candles', 212.6, 65.7, { w: 2 }); go('wat_pray', CX, 65.2); go('staff_monk', 203.4, 66.2); go('wat_siamsi', 212.6, 66.5); go('lk_sky', CX, 67.2);

  // west: the bodhi tree in its court, a stone bench each side
  P('wt_bodhi', WEST, 64, { w: 4 }); lay(189, 62, 192, 62, 'o');
  for (const [i, x] of [[1, 188], [2, 194]]) { P('o_stonebench', x, 62.9, { w: 0 }); STATIONS.push({ ...st('seat_tp200_71.9'), id: 'seat_bodhi' + i, label: 'นั่งใต้ต้นโพธิ์', icon: '🌳', x, y: 62.65, face: 'down' }); }
  // east: the golden chedi with a little one at each front corner, the wedding arch on the lawn before it, an aisle up to it from the path
  for (const x of [217.9, 224.1]) P('wt_chedi', x, 64.9, { w: 2 }); P('o_wedarch', EAST, 69.3, { w: 0 }); go('wedding', EAST, 70.2);
  for (const x of [219.2, 222.8]) P('l_petals', x, 72.2, { w: 0 }); row('tree_pink', [216.4, 225.6], 68.6);

  // the pond: two stone benches facing it, krathongs from the north side, fish set free from the south
  for (const [i, x] of [[0, 202.9], [1, 209.1]]) { P('o_stonebench', x, 69.3, { w: 0 }); ['seat_tp200_', 'seat_tp210_'].forEach((s, j) => go(s + ['71.9', '79.9'][i], x + j * .9 - .45, 69.05, { face: 'down' })); }
  go('lk_float_t', CX, 69.5, { fy: 70.7 }); go('merit_t', CX, 77.6); LK.ponds.temple = [202, 70.6, 209, 71.4];
  LK.decoT = [...mir([200]).flatMap(x => [['lanna', x, 69.4, 1.4], ['lanna', x, 77.6, 1.4]]), ['lights', CX, 68.9, 2]];

  // the haunted stilt house and its funeral tent among banana trees
  P('hh_house', 189, 75.9, { w: 0 }); lay(186, 72, 191, 75, 'o'); Object.assign(HAUNT.entry, { x: 189, y: 76.6 }); go('haunt', 189, 76.6);
  P('hy_tent', 195.4, 75.9, { w: 0 }); P('hy_chairs', 195.4, 76, { w: 0 }); for (const x of [186.3, 191.7]) P('hy_wreath', x, 76.9, { w: 0 }); P('hy_lantern', 187.3, 77.3, { w: 0 });
  P('hb_fruit', 193, 72.4, { w: 1 }); P('hb_clump', 197.2, 72.6, { w: 1 }); P('hb_dry', 186, 80.6, { w: 1 }); P('hb_young', 189.4, 80.5, { w: 0 }); P('hb_clump', 193.4, 80.8, { w: 1 }); P('hb_leaves', 191.4, 79.8, { w: 0 });

  // the cemetery: the ash chedis in rows either side of its walk, a taller one at the head of it
  const graves = STATIONS.filter(s => s.type === 'cemst'); if (!st('cemst_5_21')) { const s = { ...graves[0], id: 'cemst_5_21' }; graves.push(s); STATIONS.push(s); }
  for (const s of graves) { const [, dx, dy] = s.id.split('_').map(Number), x = 228 + (dx > 8 ? dx - 1 : dx); Object.assign(s, { cx: x + .5, cy: 52.5 + dy }); set(x, 52 + dy, 'g'); }
  P('wt_chedi', GRAVES, 56.9, { w: 2 }); row('tree_oak', [230.4, 241.6], 55.4); row('tree_white', [230.2, 241.8], 80.6); for (const y of [61, 71]) row('o_lantern', [234.3, 237.7], y);

  // shade trees along the wall, stone lanterns at the corners of the walks
  row('tree_oak', mir([187]), 56.2); row('tree_pink', [186.4, 195.6], 68.6); row('tree_white', [213.4, 223.8], 80.8);
  row('o_lantern', mir([198.3]), 68.9); row('o_lantern', mir([202.3]), 80.4);
  K.rows(UND);
}
module.exports = { apply, AREA, CX, WALL };
