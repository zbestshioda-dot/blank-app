'use strict';
// 🏘️ The village plan (22 Dec, the user's new pictures: ten homes, gate, plot, fence, sales booth): laid out like a real estate.
// The way in from the town is a gate in the south wall; an avenue of blossom trees runs up from it to the corner store. Three streets
// of homes, a park either side of the way in (fountain court and playground west, pond east), everything mirrored about x = 184.
// server/data.js builds the old village first (rooms and gardens are laid out in that order, so nothing there may go); this has the last word.
// Size rule: a person is ~1.55 tiles tall, a home's picture grows with its level up to 8.5 wide and 9.3 tall: lots are 9 wide, streets 12 apart.
const { kit } = require('./plankit');
const AREA = [114, 0, 253, 49], CX = 184;
// house number -> [centre x, first walkable row in front of it]: 14 homes on the north street, 6 either side of the store, 6 either side of the avenue
const lot = i => i > 23 ? [125.5 + (i - 24) * 9, 10] : [(i < 12 ? 193 : 130) + i % 6 * 9, i % 12 < 6 ? 22 : 34];
const ROWS = [[121, 247, 10], [125.5, 179.5, 22], [188.5, 242.5, 22], [125.5, 179.5, 34], [188.5, 242.5, 34]];   // each block of gardens: from x, to x, front row
const STORE = [CX, 22], GATE = { x: CX, y: 47.95 };

function apply(ctx) {
  const { BUILDINGS, STATIONS, PROPS, TREES, ROOMS, GATES, UND } = ctx, K = kit(ctx, AREA), { set, st, go, lay, pool, P, row, col, fence } = K;
  const both = (x0, y0, x1, y1, c) => { lay(x0, y0, x1, y1, c); lay(2 * CX - 1 - x1, y0, 2 * CX - 1 - x0, y1, c); }, mir = xs => [...xs, ...xs.map(x => 2 * CX - x)];
  K.clear();
  // the belts of trees that close the map: one kind a side, every other tile
  const belt = (x, y, s) => { set(x, y, 'g'); if ((x + y) % 2 === 0) TREES.push([x, y, s]); };
  for (let x = 114; x <= 253; x++) belt(x, 0, 'pine'); for (let y = 1; y <= 46; y++) { belt(114, y, 'tree'); belt(253, y, 'tree'); }

  // ---------------------------------------------------------------- streets (2 wide, a pavement each side), the avenue out through the gate
  for (const y of [10, 22, 34]) lay(120, y, 247, y + 3, ','); both(120, 10, 123, 37, ','); lay(182, 25, 185, 49, ',');
  for (const y of [11, 23, 35]) lay(121, y, 246, y + 1, '='); both(121, 11, 122, 36, '='); lay(183, 24, 184, 49, '=');

  // ---------------------------------------------------------------- homes: closed gardens (tall homes would hide whoever walked behind them), a white picket fence round each block
  for (const [x0, x1, front] of ROWS) lay(Math.floor(x0), front === 10 ? 1 : front - 7, Math.ceil(x1) - 1, front - 1, 'g'); lay(179, 15, 188, 21, 'g');
  const place = (b, [cx, front], w, h, door) => {
    Object.assign(b, { x: cx - w / 2, y: front - h, w, h }); lay(b.x, b.y, b.x + w - 1, front - 1, 'B'); go('door_' + b.id, cx, front + .6);
    if (door) { const r = ROOMS.find(q => q.id === 'r_' + b.id); Object.assign(r.outside, { x: cx, y: front + 1.2 }); Object.assign(r.doorPt, { x: cx, y: front + .32 }); }
  };
  for (const b of BUILDINGS) if (b.house !== undefined) { const at = lot(b.house); place(b, at, at[0] % 1 ? 5 : 4, 3); Object.assign(GATES['yardout' + b.house], { x: at[0], y: at[1] + 1.2 }); }
  for (const r of ROOMS) if (r.house !== undefined && r.floor) r.outside = ROOMS.find(q => q.house === r.house && !q.floor).outside;   // upstairs: out of the same door
  place(BUILDINGS.find(b => b.id === 'cstore4'), STORE, 8, 5, true);
  for (const [x0, x1, front] of ROWS) {
    fence('fence_white', x0, x1, front - 6.6); for (const x of [x0 + .1, x1 - .1]) P('v_side', x, front - .1, { w: 0 });
    for (let x = x0 + .94; x < x1; x += 9) { P('v_fence', x, front - .3); P('v_fence', x + 7.12, front - .3); }   // a piece either side of each home: an empty plot stays open to the street
    // between two homes: a tree a little back from the fence, washing out to dry at every fourth
    for (let x = x0 + 9, i = 1; x < x1; x += 9, i++) if (i % 4 === 2) P('v_clothes', x, front - 2.3); else P('tree_twin', x, front - 2.3, { sc: 1.05 });
  }
  fence('fence_white', 179.5, 188.5, 15.4);

  // ---------------------------------------------------------------- the streets' trees and lamps in turn along the south verge; the avenue's blossom trees
  for (const [y, k] of [[14.9, 'tree_oak'], [26.9, 'tree_pink']]) { row(k, mir([130, 139, 148, 157, 166, 175]), y, 1.05); row('o_lamp', mir([134.5, 143.5, 152.5, 161.5, 170.5]), y); }
  for (const x of [180.7, 187.3]) { col('tree_pink', x, [30.6], 1.1); col('o_lamp', x, [27.4, 33.8]); }
  for (const x of [117.4, 250.6]) col('tree', x, [7, 13, 19, 25, 31, 37, 43], 1.1);

  // ---------------------------------------------------------------- the way in: the wall, the gate, the sales booth and the motorbike stand across from each other
  lay(115, 48, 181, 49, 'g'); lay(186, 48, 252, 49, 'g'); fence('wall_stone', 115, 180.9, 47.95); fence('wall_stone', 187.1, 253, 47.95);
  P('v_gate', GATE.x, GATE.y, { w: 0, txt: 'หมู่บ้านจัดสรร', ty: 4.76 }); for (const x of [180, 181, 186, 187]) set(x, 47, 'g');
  for (const x of [AREA[0], AREA[2]]) { for (const y of [47, 48, 49]) set(x, y, 'g'); ctx.TREES.push([x, 48, 'tree']); }   // a tree hides either end of the south wall
  both(172, 43, 181, 45, ','); P('v_booth', 176.5, 42.9, { txt: 'สำนักงานขาย', ty: 3.06 }); go('estate', 176.5, 43.6); go('win_village', 191.5, 43.6);
  row('tree_pink', mir([172.4, 180.4]), 41.9, 1.05); go('gate_town_h', GATE.x, 48.3); Object.assign(GATES.housing_in, { x: CX, y: 45.7 });

  // ---------------------------------------------------------------- the park: seats are the old ones moved, one more beside each
  const bench = (v, x, by, id, face) => {
    P(`bn_wood_${v}`, x, by, { w: 0 });
    for (const [i, dx] of [[0, -.55], [1, .55]]) { const at = { x: +(x + dx).toFixed(2), y: +(by - (v === 'f' ? .25 : 1.25)).toFixed(2), r: .9, face }; if (i) STATIONS.push({ ...st(id), id: id + 'b', ...at }); else go(id, at.x, at.y, at); }
  };
  // west: the fountain court, open to the street · the playground, its trees behind it
  lay(150, 38, 165, 46, ','); lay(151, 39, 164, 45, 'k'); P('o_fountain', 158, 43.8, { sc: 1.25, w: 4 }); lay(156, 42, 159, 42, 'o');
  row('o_lampball', [151.5, 164.5], 39.9); row('o_lampball', [151.5, 164.5], 45.9); bench('b', 154.6, 46.8, 'seat_hw143', 'up'); bench('b', 161.4, 46.8, 'seat_hw155', 'up');
  col('tree_white', 148.4, [41.4, 45.6], 1.1); col('tree_white', 167.6, [41.4, 45.6], 1.1);
  lay(128, 41, 143, 45, 's'); row('tree_twin', [129.5, 133.8, 138, 142.2], 39.9, 1.05); P('d_swing', 131, 44.4); P('d_slide', 136, 44.6); P('d_seesaw', 140.8, 44.3); P('tree_oak', 124.5, 42.6, { sc: 1.2 });
  // east: a pond in the lawn, a path down to its little pier, blossom trees and lamps along the street, benches on the far bank facing the water
  pool(205, 41, 230, 44, 3); lay(217, 38, 218, 40, ','); lay(217, 41, 218, 42, 'p'); row('tree_pink', [207, 213, 222, 228], 39.4, 1.05); row('o_lampball', [210, 225], 39.4);
  bench('b', 211.5, 46.9, 'seat_h199', 'up'); bench('b', 223.5, 46.9, 'seat_h239', 'up'); P('w_lotus', 207.4, 43.6, { w: 0 }); P('w_lotus2', 228.6, 42.9, { w: 0 }); P('d_swan', 222.6, 43.4, { w: 0 }); P('l_pebbles', 204, 44.6, { w: 0 }); P('l_pebbles', 232, 42.6, { w: 0 });
  col('tree_white', 200.4, [41.4, 45.6], 1.1); P('tree_oak', 243.5, 42.6, { sc: 1.2 }); P('tree_oak', 237, 45.4, { sc: 1.2 });
  // stepping stones from the booth to the fountain court, and across from them to the pond
  for (const x of mir([167.6, 170.4])) P('l_steps', x, 44.4, { w: 0 });
  K.rows(UND);
}

module.exports = { apply, lot, AREA, STORE, GATE };
