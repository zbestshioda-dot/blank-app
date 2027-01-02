'use strict';
// 🗺️ The town plan (21 Dec, user: "clear things away → find places for the new buildings → make the ground a real place → place them,
// sized by how tall a person is → dress the whole map, pretty and real"). server/data.js still builds the old town first (the rooms are
// laid out in that order, so nothing there may go), then apply() has the last word on where everything in town stands:
//   1 clear the ground  2 roads, water, squares, gardens  3 every building on its lot  4 its door, counter, benches  5 decorations.
// Size rule: a person is ~1.55 tiles tall, so a shop door is ~1.35 (public places a little taller); the picture's size follows from that.
// Players' gang HQs (server/ghq.js): seven lots are kept for them (GHQ_LOTS); a gang that holds any district may build on a free one.

const { kit, each, inR, SOLID_CH } = require('./plankit');
// id: [centre x, first walkable row in front of it, scale of the picture]
const LOTS = {
  // north: school and the town's offices, one row from the housing gate
  school: [8.5, 12, 1.45], inn: [19.5, 12, 1.78], police: [30.5, 12, 1.6], fire: [41.5, 12, 1.62],
  bank: [62.5, 12, 1.68], office: [75.5, 12, 1.8], hospital: [88, 12, 1.38],
  // main street: fashion side west of the square, food side east of it
  fashion: [10, 29, 2], barber: [22.5, 29, 1.96], furnshop: [34.5, 29, 1.53],
  market: [66, 29, 1.6], restaurant: [76.5, 29, 1.79], kitchen: [87, 29, 2],
  // workshops west; the park front east (these face the pond)
  warehouse: [10, 46, 1.86], toolshop: [22.5, 46, 1.9], rider: [35, 46, 1.86],
  pet1: [58.5, 46, 1.62], gym1: [77.5, 46, 1.42], fishstall2: [88.5, 46, 2.1],
  // the lake front
  mayorhome: [10, 61, 1.45], bakery: [23.5, 61, 1.82], fishstall: [35.5, 61, 2.1], sweets: [44, 61, 1.25], flower: [9.5, 76, 1.9],
  fortune: [67, 57, 1.35],
  // south avenue: night street west, cars and the corner store east
  casino: [10, 89, 1.35], bar: [21.5, 89, 1.65], cstore3: [32, 89, 1.3], pet2: [42, 89, 1.5],
  dealer: [57.5, 89, 1.38], garage: [68, 89, 1.62], gas: [78.5, 89, 1.32], cstore: [88.5, 89, 1.48],
  // by the sea
  condo: [88.5, 104, 1.85],
};
// [x, y = top-left tile of the 6 x 3 base, where it is]: lawns where a house hides no road, no door and no shop front. More lots than districts, so one is always free
const GHQ_LOTS = [[66, 43, 'ข้างร้านสัตว์เลี้ยง'], [92, 110, 'สวนหน้าคอนโด'], [96, 8, 'ชายหาดข้างโรงพยาบาล'], [86, 72, 'หน้าฟาร์ม'], [64, 37, 'สนามหญ้าข้างยิม'], [90, 119, 'สวนริมทะเลใต้'], [83, 119, 'สนามหญ้าหลังสนามบอล']];
const WAT = { cx: 59.7, front: 71, w: 14.8 };   // 🛕 the temple front (public/assets/watgate.webp): centre, first walkable row, width in tiles
const CARS = { fire: 1, garage: 1, gas: 1, dealer: 1, warehouse: 1 };   // a driveway across the pavement, down to the road

const TW = 110, TH = 125;
// returns the ground of the whole town, row by row, as it lies under everything that stands on it (server/plankit.js)
function apply(ctx) {
  const { get, set: put, SPR, BUILDINGS, STATIONS, PROPS, TREES, ROOMS, GATES, RANCH, POSTBOOK } = ctx, K = kit(ctx, [0, 0, TW - 1, TH - 1], x => x > 96 ? 's' : '.');
  const { und: UND, set, st, go, lay, pool, P, row, col, fence } = K;
  const ZONES = [[1, 1, 96, 92], [83, 92, 96, 123]];   // what is re-laid: the town north of the park, and the strip by the sea
  const KEEP = [[RANCH.x0, RANCH.y0, RANCH.x1, RANCH.y1 + 1]];
  each(RANCH.x0, RANCH.y0, RANCH.x1, RANCH.y1, (x, y) => { if (get(x, y) === 'o' && !(y === RANCH.y1 && inR([RANCH.gate[0], y, RANCH.gate[1], y], x, y))) set(x, y, 'g'); });   // solid grass under its fence (the gate stays 'o': index.js opens and shuts it)
  const ours = (x, y) => ZONES.some(r => inR(r, x, y)) && !KEEP.some(r => inR(r, x, y));

  // ---------------------------------------------------------------- 1 clear
  const special = p => p.until || p.s === 'tx_way' || /^bn_/.test(p.s);
  for (let i = PROPS.length - 1; i >= 0; i--) if (ours(Math.floor(PROPS[i].x), Math.floor(PROPS[i].y - .5)) && !special(PROPS[i])) PROPS.splice(i, 1);
  for (let i = TREES.length - 1; i >= 0; i--) if (ours(TREES[i][0], TREES[i][1])) TREES.splice(i, 1);
  for (let i = BUILDINGS.length - 1; i >= 0; i--) if (/^vh\d+$/.test(BUILDINGS[i].id)) BUILDINGS.splice(i, 1);   // the scenery homes nobody lives in
  for (const r of ZONES) each(...r, (x, y) => { if (ours(x, y)) set(x, y, '.'); });
  // the belts of trees round the town, the park and the football ground: one kind a belt, every other tile (they stay closed: solid grass)
  for (let i = TREES.length - 1; i >= 0; i--) {
    const t = TREES[i], [x, y] = t; if (x >= 110 || y >= 125) continue;
    if (y === 89 && x > 96) { TREES.splice(i, 1); set(x, y, 's'); continue; }   // the row across the beach
    set(x, y, 'g'); if ((x + y) % 2) TREES.splice(i, 1); else t[2] = x === 0 || y === 0 ? 'tree' : y > 122 || x >= 44 && y > 90 ? 'pine' : y === 95 ? 'tree_oak' : 'tree_twin';
  }

  // ---------------------------------------------------------------- 2 roads (2 wide, a pavement each side), water, squares
  const HR = [[1, 96, 14], [1, 96, 31], [1, 51, 48], [50, 96, 76], [1, 96, 90]], VR = [[13, 92, 2], [38, 92, 49], [13, 92, 94]];   // [from, to, row] · [from, to, column]
  for (const [a, b, y] of HR) { lay(a, y - 1, b, y - 1, ','); lay(a, y + 2, b, y + 2, ','); }
  for (const [a, b, x] of VR) { lay(x - 1, a, x - 1, b, ','); lay(x + 2, a, x + 2, b, ','); }
  // the wide pavement in front of the shops: it starts one row under their fronts and runs straight from corner to corner (the shrubs between them stand behind it)
  for (const [x0, x1, y0, y1] of [[1, 47, 11, 12], [52, 96, 11, 12], [4, 41, 28, 29], [58, 93, 28, 29], [4, 47, 45, 46], [52, 93, 45, 47], [4, 47, 60, 63], [4, 47, 88, 88], [52, 93, 88, 88]]) lay(x0, y0, x1, y1, ',');
  for (const [a, b, y] of HR) lay(Math.max(2, a), y, Math.min(95, b === 51 ? 50 : b), y + 1, '=');
  for (const [a, b, x] of VR) lay(x, a + 1, x + 1, b - 1, '=');
  lay(48, 38, 51, 38, ',');
  // the boulevard from the housing gate down to the square; the square: bricks, a pale stone edge, a ring round the fountain
  lay(48, 1, 51, 23, 'k'); lay(48, 14, 51, 15, '='); lay(42, 24, 57, 37, ','); lay(43, 25, 56, 36, 'k'); lay(48, 24, 51, 24, 'k');
  lay(52, 27, 57, 27, 'o');   // the statues of the 3 richest stand here, behind the north-east bench (public/statues.js)
  // the lake: a promenade all round it, a lawn bank down to the water, two fishing piers · the south walk runs on to the flower shop
  lay(15, 64, 16, 75, ','); lay(46, 64, 46, 75, ','); lay(4, 76, 47, 77, ','); pool(18, 65, 44, 74, 3);
  lay(25, 64, 26, 67, 'p'); lay(36, 64, 37, 67, 'p');
  // the park: a fountain court, the fortune teller, the pond with its pier, and a walk from the avenue past them all to the cave
  lay(54, 50, 61, 56, 'k'); lay(57, 48, 58, 49, ','); lay(52, 57, 92, 58, ','); pool(73, 49, 87, 55, 3); lay(80, 48, 81, 52, 'p');
  // the temple, its forecourt open to the street · the way up to the ranch gate
  lay(52, 69, 67, 74, 'k'); lay(57, 60, 62, 62, 'g'); lay(53, 63, 66, 69, 'g'); lay(53, 70, 66, 70, 'o'); set(52, 69, 'o');   // (the picture's left pot; the right one ends at x 67, so the lane beside the ranch fence stays open)
  lay(RANCH.gate[0], 72, RANCH.gate[1], 74, ','); for (let x = RANCH.gate[0]; x <= RANCH.gate[1]; x++) UND[RANCH.y1][x] = ',';
  go('gate_temple', WAT.cx, WAT.front + .6, { facade: { cx: WAT.cx, x0: WAT.cx - WAT.w / 2, by: WAT.front - .05, w: WAT.w } });
  Object.assign(GATES.town_from_temple, { x: WAT.cx, y: WAT.front + 1.5 });
  // by the sea: a path down from the avenue to the condo's forecourt and on to the lots below
  lay(97, 7, 97, 12, 's');   // (the old hospital's corner: an invisible wall on the beach until 23 Dec)
  lay(95, 92, 96, 106, ','); lay(83, 104, 96, 106, 'k'); lay(88, 107, 91, 117, ','); lay(91, 114, 97, 115, ','); lay(GHQ_LOTS[1][0] + 2, 113, GHQ_LOTS[1][0] + 3, 113, ',');   // (up to the gang house's steps)
  // the gang lot beside the pet shop: its front row is pavement to the eye (a base stands in line with the shops), lawn to the rules (a base needs lawn)
  { const [x, y] = GHQ_LOTS[0]; each(x, y + 2, x + 5, y + 2, (a, b) => { put(a, b, '.'); }); }

  // ---------------------------------------------------------------- 3 buildings
  { const f = BUILDINGS.find(b => b.id === 'fishstall'); BUILDINGS.push({ ...f, id: 'fishstall2', label: 'ร้านขายปลา สาขา 2' }); }   // 🐟 a second fish shop by the pond (user 21 Dec)
  { const f = BUILDINGS.find(b => b.id === 'fishstall'); BUILDINGS.push({ ...f, id: 'sweets', label: 'ร้านขนมไทยป้าละมุน', icon: '🍡', sprite: 'b_sweet_f', st: 'sweets' }); }   // 🍡 Thai sweets by the lake (user 25 Dec: nobody found the ลูกชุบ)
  STATIONS.push({ id: 'sweets', type: 'sweets', label: 'ร้านขนมไทยป้าละมุน', icon: '🍡', x: 0, y: 0, r: 1.6, area: 'town' });
  STATIONS.push({ id: 'fishclub2', type: 'fishclub', label: 'ร้านขายปลา สาขา 2 (ริมบ่อ)', icon: '🎣', x: 0, y: 0, r: 1.6, area: 'town' });
  for (const [id, [cx, front, sc]] of Object.entries(LOTS)) {
    const b = BUILDINGS.find(q => q.id === id), sp = SPR(b.sprite), pw = sp.w * sc;
    if (b.dx) b.dx = +(b.dx * sc / (b.sc || 1)).toFixed(2);
    b.sc = sc; b.w = Math.round(cx * 2) % 2 ? 2 * Math.floor((pw - .7) / 2) + 1 : 2 * Math.floor((pw + .3) / 2); b.h = Math.max(4, Math.round(sp.h * sc) - 1);
    b.x = cx - b.w / 2; b.y = front - b.h;
    lay(b.x, b.y, b.x + b.w - 1, front - 1, 'B'); if (CARS[id]) for (let y = front; get(Math.floor(cx), y) !== '='; y++) lay(b.x + 1, y, b.x + b.w - 2, y, '=');
    // 4 its door / counter, the way out of its room
    const fx = b.x + b.w / 2 + (b.dx || 0), d = st('door_' + id), r = ROOMS.find(q => q.id === 'r_' + id);
    if (d) { d.x = fx; d.y = front + .6; }
    if (r) { Object.assign(r.outside, { x: fx, y: front + 1.2 }); if (r.doorPt) Object.assign(r.doorPt, { x: fx, y: front + .32 }); }
    const counter = { market: 'market', fortune: 'fortune', fishstall: 'fishclub', fishstall2: 'fishclub2', sweets: 'sweets' }[id]; if (counter) go(counter, fx, front + .45);
  }
  // everything people use that is not a door
  go('square', 47.2, 27.8); go('bboard', 43.8, 27.8); go('win_square', 44.9, 23.4); go('guide', 55.6, 30.5); go('xmas_show', 60.6, 34.8);
  go('proj_box', 46.4, 41); go('workshop', 45, 44.6); go('cave', 90.2, 57.6); go('note_housing', 52.8, 7.55); go('secret0', 71, 22.9);
  go('bus_housing', 54.3, 12.7); go('bus_market', 60, 29.7); go('bus_temple', 73.2, 74.7); go('win_lake', 17, 60.9);
  go('pier_l1', 26, 67.2); go('pier_l2', 37, 67.2); go('pier_p', 81, 52.2); go('lk_float', 31.5, 62.6, { fy: 65.4 });
  // benches keep their seats (the same station objects: sponsors and quests know them), only the place changes
  const bench = (ox, oy, x, y) => {
    const p = PROPS.find(q => /^bn_/.test(q.s) && Math.hypot(q.x - ox, q.y - oy) < .3); if (!p) return;
    for (const s of STATIONS) if (s.type === 'seat' && Math.abs(s.x - ox) < .8 && s.y < oy && s.y > oy - 2.5 && !s.mv) { s.x = +(s.x + x - ox).toFixed(2); s.y = +(s.y + y - oy).toFixed(2); s.mv = 1; }
    if (p.sy) p.sy += y - oy; p.x = x; p.y = y; return p;
  };
  // the square's two upper benches stand along the boulevard now, facing each other across it (user 22 Dec: the square open, easy to walk through)
  for (const [ox, x, f] of [[44.6, 47.3, 'right'], [55.4, 52.7, 'left']]) {
    const y = 9.1, L = STATIONS.filter(s => s.type === 'seat' && Math.abs(s.x - ox) < .8 && s.y < 30.1 && s.y > 27.6); Object.assign(bench(ox, 30.1, x, y), { s: 'bn_wood_' + f[0], sy: y - 3.6 });
    L.forEach((s, i) => Object.assign(s, { x: +(x + (f === 'right' ? .15 : -.15)).toFixed(2), y: +(y - 1.1 - i * 1.2).toFixed(2), face: f }));
  }
  bench(44.6, 36.3, 11, 35.9); bench(55.4, 36.3, 23, 35.9);   // the lower two stand on the verge of the main street, each midway between two trees (user 31 Dec: the square was a mess)
  for (const m of [[52.4, 61.9, 54.6, 54.9], [60.8, 61.9, 61.4, 54.9], [62.6, 44.4, 64.2, 46.7], [73.8, 49.5, 76.5, 48.9], [80.5, 41.4, 85, 48.9], [86, 59.6, 77, 56.9],
    [8.2, 69.2, 15.6, 71.5], [43.8, 69.6, 46.4, 71.5], [21.5, 80.4, 26, 78.8], [30.5, 80.4, 36, 78.8], [84.5, 105.6, 86, 110.2], [84.5, 101.6, 86, 114.4], [88.5, 81.15, 84, 56.9], [16, 104.6, 9, 119.9], [90.5, 21.15, 60.3, 21.8], [10, 116.6, 14, 119.9], [28, 108.6, 36, 119.9]]) bench(...m);
  for (const s of STATIONS) delete s.mv;
  for (const p of PROPS) if (/^bn_stone_/.test(p.s) && ours(Math.floor(p.x), Math.floor(p.y))) p.s = p.s.replace('stone', 'wood');   // one kind of bench in town (the stone ones are the temple's)

  // the Christmas corner (until 31 Dec) moves with its show: the verge right of the square (31 Dec; until 25 Dec it stood where the statues' sign hangs now)
  for (const p of PROPS) if (/^(i_gift|w_sleigh)/.test(p.s) && p.until) { p.x = +(p.x - .3).toFixed(2); p.y = +(p.y + .3).toFixed(2); }

  // ---------------------------------------------------------------- 5 decorations: evenly spaced, one kind of tree a street, nothing in a walkway
  // the wall and the gate to the housing estate
  fence('wall_stone', 1, 48, 2.95); fence('wall_stone', 52, 93, 2.95); P('gate_wood_l', 48.13, 2.95, { w: 0 }); P('gate_wood_r', 51.87, 2.95, { w: 0 });
  // north street: blossom trees and iron lamps along the south verge · main street: round shade trees
  const W6 = [8, 14, 20, 26, 32, 38];
  row('tree_pink', [...W6, 63, 69, 75, 81, 87], 18.6, 1.1); row('o_lamp', [5.5, 17, 29, 41, 60, 72, 84, 91], 17.8);
  row('tree_oak', [...W6, 62, 68, 74, 80, 86], 35.6, 1.15); row('o_lamp', [5.5, 17, 29, 71, 83], 34.8);
  // between every two buildings: a tree a little back, a round shrub at the pavement
  for (const [front, xs, bare = []] of [[12, [13.9, 25.1, 35.8, 68.4, 82.1]], [29, [16.3, 28.6], [71.1]], [46, [16.2, 28.7, 83]], [61, [29.4]], [89, [15.9, 27, 37, 62.7, 73.4, 83.4]]]) {
    row('tree_twin', [...xs, ...bare], front - 2.2, 1.1); row('bush', xs, front - 1.1);
  }
  // the boulevard and the square: nothing on its bricks but the fountain, a lamp at each corner (the string lights hang from them: public/traffic.js)
  col('o_lamp', 47.4, [5.6, 20.6]); col('o_lamp', 52.6, [5.6, 20.6]); row('tree_white', [42.6, 45.4, 54.6, 57.4], 19.8, 1.1);
  P('o_phonebooth', 41.6, 23.4); P('postbox', 40.2, 23.4); row('o_noticeboard', [43.8, 47.2], 27);
  P('o_fountain', 50, 33.6, { sc: 1.6, w: 4 }); lay(48, 32, 51, 32, 'o'); 
  for (const y of [24.95, 36.1]) row('o_lamp', [42.5, 57.5], y);
  // the workshop corner and the town's fund-raising box
  P('o_noticeboard', 46.4, 40.2); P('x_workbench', 45.4, 43.8); P('x_toolbox', 43.4, 43.9, { w: 1 }); P('tree_oak', 43.4, 41.8, { sc: 1.15 });
  // the avenue: trees and lamps in turn on both verges
  col('tree_twin', 47.5, [55, 66, 76, 83.4], 1.1); col('tree_twin', 52.5, [55.4, 82.5], 1.1); col('o_lamp', 47.5, [59.5, 70, 79.8]); col('o_lamp', 52.5, [50, 61, 86]);
  // the lake: globe lamps along the promenade, blossom trees on the south bank, lotus in its corners · the flower shop's beds and garden fence
  row('o_lampball', [20, 31.5, 45], 64.7); row('o_lampball', [20.5, 31, 41.5], 78.6); col('o_lampball', 17.5, [67.6, 73]); row('tree_pink', [18, 22.9, 39.1, 44], 79.4, 1.1);   // (44, 54.4 = the memorial's lawn, PROJ_PLACE in data.js: keep it free)
  for (const [s, x, y] of [['w_lotus', 19.4, 68], ['w_lotus2', 21, 66.4], ['w_lotus', 42, 66.8], ['w_lotus2', 43.6, 69.2], ['w_lotus2', 19.6, 74], ['w_lotus', 42.6, 74.4], ['w_lotus', 75.4, 54.8], ['w_lotus2', 85.4, 53.2]]) P(s, x, y, { w: 0 });
  row('o_flowerbed', [6.6, 9.6, 12.6], 78.9); row('o_tulips', [5.6, 13.4], 76.8);
  // the park: fountain court, pond, the cave's rocks · frangipani and lamps before the temple and the ranch
  P('o_fountain', 58, 54.4, { sc: 1.25 }); row('o_lampball', [54.5, 61.5], 50.9); row('o_lampball', [67, 73.4, 89.6], 48.8); row('o_lampball', [72.4, 80.5, 87.9], 56.9);
  row('tree_white', [63.4, 70.7], 50.8, 1.1); row('tree_pink', [63.2, 71.7], 54.3, 1.1); lay(89, 55, 91, 55, 'g'); P('o_cave', 90.2, 56.9);
  row('tree_white', [52.9, 66.6, 69.9, 87.3, 91], 74.7, 1.1); row('o_lampball', [54.9, 64.5], 74.7);
  row('o_lamp', [62.7, 73.4, 83.4], 79.9);
  // by the sea: palms all along the beach, a lamp between every two · the condo's corner
  for (let i = PROPS.length - 1; i >= 0; i--) { const q = PROPS[i]; if (!/^palm/.test(q.s) || q.x < 96 || q.x > 102) continue; PROPS.splice(i, 1); const x = Math.floor(q.x), y = Math.floor(q.y - .5); if ('og'.includes(get(x, y))) set(x, y, 's'); }
  for (const y of [10, 19, 28, 37, 46, 55.4, 67, 76, 85, 97, 106, 118]) P('palm', 98.6, y, { sc: 1.3, w: 0 }); for (const y of [14.5, 23.5, 32.5, 41.5, 50.5, 71.5, 80.5]) P('o_lampball', 97.5, y, { w: 0 });
  row('o_lampball', [83.5, 94.5], 106.9); 
  // the way round: traffic lights at the crossings, signs, the five little secret signs, bins beside the lamps (the beggars' rounds)
  for (const [x, y] of [[47.5, 11.9], [52.5, 17.9], [92.5, 28.9], [92.5, 34.9], [47.5, 51.9], [52.5, 45.9], [52.5, 79.9], [47.5, 88.9]]) P('trafficlight', x, y);
  P('o_signboard', 52.6, 40.3, { w: 1, txt: 'ทะเลสาบ ↙|วัด สวนสนุก ↓', ty: .93, tf: .2 }); P('o_signboard', 52.7, 88.9, { sc: .8, w: 1, txt: 'สวนสนุก|↓', ty: .95 });
  for (const s of STATIONS) if (/^(secret|note_housing)/.test(s.id) && ours(Math.floor(s.x), Math.floor(s.y))) PROPS.push({ s: 'signpost', x: s.x, y: +(s.y - .25).toFixed(2) });
  for (const [x, y] of [[50, 52], [50, 66], [30, 49.2], [70, 15], [25, 15]]) P('manhole', x, y, { w: 0 });
  for (const [x, y] of [[18.1, 17.8], [42.1, 17.8], [73.1, 17.8], [18.1, 34.8], [58.4, 34.8], [84.1, 34.8], [41.8, 45.9], [28.9, 60.9], [42.1, 78.7], [65.3, 74.7], [68.1, 48.8], [48.4, 87.9], [75.7, 74.7], [84.6, 106.8], [43.4, 36.6], [36.8, 35.8]]) P('o_bin', x, y);

  // ---------------------------------------------------------------- the fun park and the football ground
  const drop = (re, x0, y0, x1, y1) => { for (let i = PROPS.length - 1; i >= 0; i--) { const q = PROPS[i]; if (re.test(q.s) && inR([x0, y0, x1, y1], q.x, q.y)) PROPS.splice(i, 1); } };
  drop(/^bush$/, 5, 94, 80, 95); drop(/^(foodtruck|icecream|cartstall|b_cafe2_f|b_cs1_f|kiosk|x_cafeset|o_parasol|o_flowerbed|i_bin_yellow|i_bin_blue)$/, 5, 108, 54, 122); lay(5, 119, 42, 121, '.');   // user 21 Dec: no food trucks, carts or tiny restaurant
  for (let i = TREES.length - 1; i >= 0; i--) { const [x, y] = TREES[i]; if (x >= 43 && x < 82 && y >= 117 && y < 123 || x === 52 && y > 105 && y < 117) TREES.splice(i, 1); }   // none in front of the arcade, the ball house and the team benches
  each(43, 117, 81, 122, (x, y) => { if (get(x, y) === 'g') set(x, y, '.'); }); each(52, 103, 52, 116, (x, y) => { if (get(x, y) === 'g') set(x, y, '.'); });
  // one paved plaza from the rides down to the shops, the walk from the park's gate, straight bands along the pitch for the stands and the team benches
  for (const r of [[45, 93, 47, 107], [48, 101, 55, 103], [53, 103, 80, 103], [53, 114, 80, 114]]) each(...r, (x, y) => { if ('ck'.includes(UND[y][x])) UND[y][x] = '.'; if ('ck'.includes(get(x, y))) put(x, y, '.'); });
  each(5, 93, 43, 118, (x, y) => { if ('kc'.includes(UND[y][x])) UND[y][x] = '.'; if ('kc'.includes(get(x, y))) put(x, y, '.'); });
  { const b = BUILDINGS.find(q => q.id === 'photobooth'); lay(b.x, b.y, b.x + b.w - 1, b.y + b.h - 1, '.'); Object.assign(b, { x: 15, y: 100, w: 3, h: 3, sc: 1.4 }); lay(15, 100, 17, 102, 'B'); }   // the photo booth stood in the gate walk
  // user 25 Dec "easy to walk": the claw machine closed the way between the plaza and the shops together with the minimart and the arcade; it stands by the gate now, open 3-wide lanes run between everything
  { const b = BUILDINGS.find(q => q.id === 'clawbooth'); lay(b.x, b.y, b.x + b.w - 1, b.y + b.h - 1, '.'); Object.assign(b, { x: 49, y: 98, w: 3, h: 3 }); lay(49, 98, 51, 100, 'B'); go('clawst', 50.5, 101.45); }
  drop(/^signpost$/, 7, 104, 9, 105); drop(/^o_lampball$/, 33, 109, 34, 110);
  for (const x of [43, 44, 48, 49]) set(x, 94, 'g');   // the gate's pillars and ticket booths
  const pave = (x0, y0, x1, y1) => each(x0, y0, x1, y1, (x, y) => { const c = get(x, y); if (UND[y][x] !== 'w') UND[y][x] = 'k'; if (c === 'g') put(x, y, 'o'); else if (!SOLID_CH.includes(c) && c !== 'w') put(x, y, 'k'); });
  for (let i = TREES.length - 1; i >= 0; i--) { const [x, y] = TREES[i]; if (x === 43 && y > 102 && y < 110 || x === 52 && y === 104) { TREES.splice(i, 1); set(x, y, '.'); } else if (x === 43 && y === 95) TREES.splice(i, 1); }   // the two trees in the plaza's and the football walk's way, the one over the ticket booth
  pave(26, 93, 29, 102); pave(45, 93, 47, 102); pave(5, 103, 47, 107); pave(5, 108, 38, 108); pave(5, 109, 31, 116); pave(5, 117, 43, 118); pave(38, 108, 42, 116);
  pave(48, 101, 79, 102); pave(43, 115, 79, 116); pave(43, 117, 50, 118);
  for (const q of PROPS) if (/^(o_lampball|o_tulips)$/.test(q.s) && q.y === 104.9 && q.x < 48) { const c = Math.floor(q.x); put(c, 104, 'k'); q.y = 103.9; q.x = { 10: 7.6, 18.5: 14.2, 24.5: 31.2, 42: 43.4 }[q.x] || q.x; put(Math.floor(q.x), 103, 'o'); POSTBOOK?.one(q); }   // lamps and tulip pots along the plaza's top edge
  for (const q of PROPS) if (q.s === 'o_lampball' && q.y === 117.3 && q.x < 48) { const c = Math.floor(q.x); put(c, 116, 'k'); q.y = 119.9; if (q.x === 42) q.x = 39.4; set(Math.floor(q.x), 119, 'g'); POSTBOOK?.one(q); } else if (q.s === 'o_lampball' && q.y === 109.2 && q.x === 18.4) { put(18, 108, 'k'); q.x = 20.5; put(20, 108, 'o'); }
  // shops along the plaza, their fronts to it: a table under the bumper cars, the minimart by the claw machine
  P('x_cafeset', 23, 116.8); P('o_parasol', 23, 116.35, { w: 0 }); P('i_bin_yellow', 27.8, 116.9, { w: 0 }); P('i_bin_blue', 28.6, 116.9, { w: 0 });
  lay(30, 99, 32, 99, 'k'); P('kiosk', 31.4, 98.8); go('pshop', 31.4, 99.4);   // the snack kiosk beside the roller coaster, open to the gate walk (user-set 31 Dec; before: under the bumper cars)
  P('b_cs1_f', 36, 116.95, { sc: 1.36, w: 6 }); each(33, 109, 38, 116, (x, y) => { UND[y][x] = '.'; }); lay(33, 111, 38, 115, 'g'); go('pmart', 36, 117.6); go('balloon', 30.4, 117.6); P('i_bin_yellow', 50.5, 115.9, { w: 0 }); P('i_bin_blue', 51.3, 115.9, { w: 0 });

  // ---------------------------------------------------------------- the small scenes (user 22 Dec, pictures: tools/cut_town4.py): each where it belongs, in pairs, nothing in a walkway
  // the square: a street clock on its west edge just left of the two boards, its hands on the town's own time (public/drawing.js) · a flag on the lawn at the housing gate and by the hospital
  P('d_clock', 42.5, 27.9, { w: 1 }); for (const [x, y] of [[55.4, 9.2], [94.5, 11.2]]) P('d_flagpole', x, y, { w: 1 });
  // the temple: singha either side of the way in, the incense urn and the candle rack in the yard, bamboo behind its corners
  P('d_singha_r', 57.5, 74.7, { w: 1 }); P('d_singha_l', 61.9, 74.7, { w: 1 }); P('d_urn', 56.1, 73, { w: 1 }); P('d_candles', 63.2, 72.9, { w: 2 }); row('d_bamboo', [54.4, 65], 62.4);
  // the park: lotus jars where the walk comes into the fountain court, a clipped elephant by the pond · boats tied up at the piers, a lifebuoy on the bank
  P('d_jar', 56.3, 50.9, { w: 1 }); P('d_jar', 59.7, 50.9, { w: 1 }); P('d_topiary', 90.1, 52.4);
  for (const [s, x, y] of [['d_swan', 28.6, 67.5], ['d_rowboat', 34.4, 67.2], ['d_rowboat', 83.4, 52.8], ['d_longtail', 103.6, 59.5], ['d_shells', 100.7, 15.3], ['d_shells', 99.9, 69.2], ['d_shells', 100.6, 92.6]]) P(s, x, y, { w: 0 });
  row('d_ringpost', [24.3, 38.7], 64.7); P('d_ringpost', 100.9, 63.3, { w: 1 });
  // by the sea: the lighthouse at the pier's end, the lifeguard's tower, a sand castle, driftwood · the condo: a tree in a stone ring either side of its path, a clipped hedge round the benches
  // far out on the sea: an islet, a sailing boat, a squid boat, a raft house, rocks and buoys
  for (const [s, x, y] of [['s_rocks', 105.8, 10.6], ['s_island', 108.6, 28], ['s_buoy', 104.9, 43], ['s_sail', 108.2, 51], ['s_boat', 107.6, 78.4], ['s_rocks', 105.6, 90.4], ['s_raft', 107.8, 102], ['s_buoy', 105, 113]]) P(s, x, y, { w: 0 });
  P('d_lighthouse', 107.6, 61.9, { w: 3 }); lay(106, 60, 108, 60, 'o'); P('d_guard', 99.8, 49.6); P('d_sandcastle', 100, 33.3); P('d_driftwood', 100, 79.7); P('d_driftwood', 100.1, 111.4);
  // on the sand (22 Dec, tools/cut_town6.py): a net where the ball lies, surfboards by the guard's tower, a boat pulled up beside its fishing nets, grass along the pavement · reeds and a turtle where the ponds are quiet
  drop(/^rock$/, 100, 40, 102, 42); set(100, 40, 's'); P('d_volley', 99.8, 39.8, { w: 3 }); P('d_surf', 100.7, 52.2, { w: 2 }); P('d_beachboat', 99.9, 90.4, { w: 3 }); P('d_nets', 98.7, 92.1, { w: 1 });
  for (const [s, x, y] of [['d_coconut', 99.7, 28.5], ['d_coconut', 99.7, 106.5], ['d_dunegrass', 97.8, 12.2], ['d_dunegrass', 97.8, 26], ['d_dunegrass', 97.8, 57.4], ['d_dunegrass', 97.8, 82.9], ['d_dunegrass', 97.8, 101.8], ['d_dunegrass', 97.8, 114.8],
    ['w_reeds', 24.2, 74.9], ['w_reeds', 25.2, 75], ['w_reeds', 44.3, 72.2], ['w_reeds', 86.9, 55.7], ['w_turtle', 37.2, 73.6]]) P(s, x, y, { w: 0 });
  P('d_planter', 84.8, 113);   // (one ring tree on the lawn: two stood in the condo's forecourt and hedges shut its path in, user 25 Dec)
  // the playground: sand between the ball house and the pitch, a row of pines behind it
  { const b = BUILDINGS.find(q => q.id === 'playland'); lay(44, 117, 50, 121, '.'); lay(51, 118, 55, 121, 'B'); Object.assign(b, { x: 51, y: 118, w: 5, h: 4 }); }   // (its new picture is 5 tiles wide, not 7)
  for (let i = TREES.length - 1; i >= 0; i--) if (TREES[i][1] === 121 && TREES[i][0] > 51 && TREES[i][0] < 82) TREES.splice(i, 1);
  lay(56, 117, 76, 120, 's'); for (const [s, x, y] of [['d_sandbox', 79, 119.9], ['d_slide', 58, 119.8], ['d_swing', 62.5, 119.7], ['d_dome', 67, 119.8], ['d_seesaw', 71.1, 119.6], ['d_springer', 73.9, 119.3], ['d_springer', 75.4, 119.3]]) P(s, x, y);
  // from the pitch's south band straight on to the condo and the sea: no pines across it
  for (let i = TREES.length - 1; i >= 0; i--) if (inR([80, 114, 82, 117], TREES[i][0], TREES[i][1])) TREES.splice(i, 1);
  lay(80, 114, 82, 116, '.'); pave(80, 115, 87, 116);
  // ---------------------------------------------------------------- the west road's two ends (user 25 Dec, tools/cut_dec25.py): the way into the toxic forest · a tunnel shut by fallen stones, for later
  for (let i = TREES.length - 1; i >= 0; i--) if (TREES[i][0] === 0 && (TREES[i][1] > 27 && TREES[i][1] < 36 || TREES[i][1] > 44 && TREES[i][1] < 55)) TREES.splice(i, 1);
  lay(0, 31, 1, 32, '='); lay(0, 29, 1, 31, 'o'); lay(2, 30, 2, 31, 'o'); lay(0, 46, 1, 49, 'o'); lay(2, 47, 2, 49, 'o');
  P('o_tunnel', .9, 50.15, { sc: .8, sy: 47, w: 0 });
  // trees and bushes grown over the edges of both cave mouths, so the rock runs into the cliff (user 25 Dec); at the tunnel they also hide the barrier, the cone and the sign in its picture
  // (the 4th number = sorted behind the rock: its trunk is hidden, only the crown shows)
  for (const [k, x, y, sy] of [['tree', .4, 29.5], ['tree_oak', 1.8, 29.9], ['tree', .3, 30.7, 28.9], ['tree_oak', 1.6, 35.4], ['tree', .4, 35.5], ['bush', 1.6, 35.9],
    ['tree', .4, 46.5], ['tree_oak', 1.8, 46.9], ['tree', .3, 47.8, 46.9], ['bush', 2.65, 49.35], ['bush2', 2.1, 50.1], ['tree', .4, 51.6], ['tree_oak', 1.6, 52], ['bush', 2.3, 51.3], ['tree', .5, 54]]) P(k, x, y, sy ? { w: 0, sy } : { w: 0 });
  // the lighthouse pier: a ferry with its hooded boatman (user 25 Dec: the way to another island one day; he says nothing yet)
  P('d_ferry0', 104.7, 65.3, { w: 0 });
  STATIONS.push({ id: 'hoodboat', type: 'hoodboat', label: 'เรือของชายฮู้ด', icon: '🔨', x: 104.7, y: 61.7, r: 1.2, area: 'town' });   // ⛵ mended piece by piece (boat.js); hidden while the village is shut: hbHides
  // 🎬 ครัวดึกของป้าแดง (28 Dec, docs/design/town_week.md): the cart the town builds together stands on the square's south edge, right of the chest (31 Dec: beside the fountain it was in everybody's way); drawn by public/weekview.js (being built → lit at night)
  STATIONS.push({ id: 'latecart', type: 'week', label: 'ครัวดึกของป้าแดง', icon: '🏮', x: 56, y: 36.9, r: 2, area: 'town' }); lay(55, 35, 56, 35, 'o');
  // 🎬 ตู้เกมของต้นกล้า (29 Dec): the machine the town mends, against the front of the game centre (its foot is inside the building's own closed row); drawn by public/weekview.js once its week has begun
  STATIONS.push({ id: 'towncab', type: 'week', label: 'ตู้เกมของต้นกล้า', icon: '🕹️', x: 44.6, y: 115.7, r: 1.5, area: 'town' });
  // 📮 the time capsule (28 Dec, docs/design/capsule.md): a chest on the square's south edge, right of the avenue; drawn by public/capsuleview.js (open for letters → grown over → open again)
  STATIONS.push({ id: 'capsule', type: 'capsule', label: 'แคปซูลเวลา', icon: '📮', x: 53.4, y: 36.9, r: 2, area: 'town' }); lay(52, 35, 53, 35, 'o');
  // 🍲 the evening pot (20:30) (29 Dec, docs/design/neighbours.md): the square's south-west corner, room to stand all round it; drawn by public/neighview.js (lid on → cooking → ready)
  STATIONS.push({ id: 'nbpot', type: 'neigh', label: 'หม้อชาบูสองทุ่มครึ่ง', icon: '🍲', x: 45.7, y: 36.4, r: 2.2, area: 'town' }); lay(44, 35, 46, 35, 'o'); lay(45, 34, 46, 34, 'o');
  // a closed tile must show why: the row in front of the pines kept 'T' (a tree) after its trees were gone, an unseen wall (bug 25 Dec)
  { const has = new Set(TREES.map(t => t[0] + ',' + t[1])); each(0, 0, 109, 124, (x, y) => { if (get(x, y) === 'T' && !has.has(x + ',' + y)) set(x, y, '.'); }); }
  return K.rows();
}

module.exports = { apply, LOTS, GHQ_LOTS, WAT };
