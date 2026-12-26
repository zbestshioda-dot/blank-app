'use strict';
// 🚶 pavements, lakeside, round after round of dressing up. A part of server/data.js: runs once, at its place in the list there (the order matters: maps are laid out on top of each other).
module.exports = ({ B, BUILDINGS, HOUSING, NORTH_FRONT, PARK, PROPS, STATIONS, TREES, TREE_KINDS, VX, fenceRow, get, prop, rect, set }) => {
// ================================================================= town streets, round 1: pavements along every road that had none
// (the avenue, the coast road, the west road, the south road), lamps and street trees on the verge behind them, and the odd tree
// scattered across the south-east lawn moved into neat rows. Only plain grass becomes pavement; nothing standing there moves.
{
  const occupied = (x, y) => PROPS.some(q => Math.floor(q.x) === x && Math.floor(q.y - .5) === y) || STATIONS.some(q => q.area === 'town' && Math.floor(q.x) === x && Math.floor(q.y) === y);
  const paved = new Set(), pave = (x, y) => { if (get(x, y) === '.') { set(x, y, ','); paved.add(y * 1000 + x); } };
  for (let y = 17; y <= 87; y++) { pave(48, y); pave(51, y); }        // both sides of the central avenue
  for (let y = 17; y <= 29; y++) { pave(1, y); pave(4, y); }          // the west road up to the farm turn
  for (let y = 17; y <= 77; y++) { pave(93, y); pave(96, y); }        // the coast road
  for (let x = 51; x <= 93; x++) { pave(x, 75); pave(x, 78); }        // the south road
  for (let i = PROPS.length - 1; i >= 0; i--) { const q = PROPS[i]; if (/bush|hedge|flowerbed|flowerbox|tuft|o_grass/.test(q.s) && paved.has(Math.floor(q.y - .5) * 1000 + Math.floor(q.x))) PROPS.splice(i, 1); }   // no shrubs left growing out of the new paving
  // the south-east lawn: scattered trees out, rows of shade trees along the new pavements in
  for (let i = TREES.length - 1; i >= 0; i--) { const [x, y] = TREES[i]; if (((x >= 52 && x <= 62) || (x >= 84 && x <= 92)) && y >= 62 && y <= 74) { set(x, y, '.'); TREES.splice(i, 1); } }
  const tree = (x, y, k) => { if (get(x, y) === '.' && !occupied(x, y)) { set(x, y, 'T'); TREES.push([x, y, k]); } };
  for (let y = 52; y <= 72; y += 5) { tree(52, y, 'tree3'); tree(92, y, 'tree2'); }
  for (let y = 49; y <= 74; y += 5) { prop('o_lampball', 47.5, y + .95, 'grass'); }
  for (let y = 20; y <= 85; y += 8) if (get(97, y) !== ',') prop('o_lampball', 96.5, y + .95, false);
  for (let x = 55; x <= 91; x += 6) if (x < 63 || x > 84) { if (get(x, 79) === '.' && !occupied(x, 79)) prop(x % 12 === 7 ? 'o_lampball' : 'tree2', x + .5, 79.95, 'grass'); }
}
// ================================================================= town centre, round 2: the east park reads as a city park (flower
// borders along the street, lamps by its paths, a kiosk), bus stops on the main road either side of the square
{
  const free = (x, y) => get(Math.floor(x), Math.floor(y - .5)) === '.' && !PROPS.some(q => Math.hypot(q.x - x, q.y - y) < 1.3) && !STATIONS.some(q => q.area === 'town' && Math.hypot(q.x - x, q.y - y) < 1.5);
  const put = (s, x, y, solid = true) => { if (free(x, y)) prop(s, x, y, solid); };

  for (let x = 57; x <= 92; x += 3.5) put('o_flowerbed', x, 36.0, false);
  for (const [x, y] of [[66.6, 41.9], [70.6, 41.9], [71.4, 45.9], [76.6, 45.9], [83.4, 42.9], [87.4, 38.9], [90.4, 41.9]]) put('o_lampball', x, y, 'grass');
  for (const [x, y] of [[68.6, 41.6], [74.6, 45.6], [86.5, 40.0]]) put('bench', x, y, false);
  put('kiosk', 81.5, 38.95); put('o_bin_green', 83.4, 39.95);
}
// ================================================================= lakeside, round 3: a stone promenade all the way round the town lake,
// lamps and benches along it, a ring of shade trees outside it (the stray trees on the lawns go), a path down to the homes,
// a pavilion and a picnic spot on the west shore
{
  const near = (x, y) => { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if ('sw'.includes(get(x + dx, y + dy))) return true; return false; };
  const taken = (x, y) => PROPS.some(q => Math.floor(q.x) === x && Math.floor(q.y - .5) === y) || STATIONS.some(q => q.area === 'town' && Math.floor(q.x) === x && Math.floor(q.y) === y);
  for (let i = TREES.length - 1; i >= 0; i--) { const [x, y] = TREES[i]; if (x >= 2 && x <= 46 && y >= 56 && y <= 79) { set(x, y, '.'); TREES.splice(i, 1); } }
  for (let i = PROPS.length - 1; i >= 0; i--) { const q = PROPS[i]; if (q.s === 'tuft' && q.x < 47 && q.y > 56 && q.y < 80) PROPS.splice(i, 1); }
  const walk = [];
  for (let y = 57; y <= 79; y++) for (let x = 7; x <= 44; x++) if (get(x, y) === '.' && near(x, y) && !taken(x, y)) { set(x, y, 'c'); walk.push([x, y]); }
  rect(25, 79, 2, 6, 'c');                                                   // down to the lane past the homes
  // shade trees two steps outside the promenade, every few steps round the lake
  const out = (x, y) => { let n = 0; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (get(x + dx, y + dy) === 'c') n++; return n; };
  const kinds = ['tree_oak', 'tree_pink', 'tree3', 'tree_white', 'tree2', 'tree_pink2'];
  let k = 0;
  for (let y = 56; y <= 80; y++) for (let x = 4; x <= 46; x++) {
    if (get(x, y) !== '.' || taken(x, y) || near(x, y) || out(x, y) === 0) continue;
    let adj = false; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (get(x + dx, y + dy) === 'c') adj = true;
    if (adj) continue;                                                       // keep the verge right by the path clear
    if (!TREES.some(t => Math.abs(t[0] - x) < 3 && Math.abs(t[1] - y) < 3) && (y > 62 || x < 12 || x > 38)) { set(x, y, 'T'); TREES.push([x, y, kinds[k++ % kinds.length]]); }
  }
  // lamps and benches on the lake side of the walk
  walk.forEach(([x, y], i) => {
    if (y < 60) return;                                                      // the fishing club's own shore stays as it is
    if (i % 9 === 0) prop('o_lampball', x + .5, y + .95, false);
    else if (i % 9 === 4 && (y > 74 || x < 12 || x > 38)) prop('bench', x + .5, y + .9, false);
  });
  const free = (x, y) => get(Math.floor(x), Math.floor(y - .5)) === '.' && !PROPS.some(q => Math.hypot(q.x - x, q.y - y) < 1.5) && !TREES.some(t => Math.hypot(t[0] + .5 - x, t[1] + .5 - y) < 1.6);
  if (free(5, 68)) prop('b_pavilion', 5, 68);
  for (const [s1, x, y, sol] of [['o_woodtable', 5, 73.9, true], ['o_woodtable', 42.5, 76.9, true]]) if (free(x, y)) { prop(s1, x, y, sol); prop(x > 20 ? 'o_parasol2' : 'o_parasol', x, y + .4, false); }
}
// ================================================================= the homes, round 4: three more cottages along the south-east lane so it
// reads as a street of homes, a mailbox and a shade tree by every front door, trees in the back gardens
{
  const HS2 = ['h_cottage4', 'h_gable_blue', 'h_cottage1'];
  [[54, 85], [62, 85], [88, 85]].forEach(([x, f], i) => {
    const b = B('vh' + (12 + i), HS2[i], x, f, { label: '', icon: '🏡', deco: true });
    for (let y = b.y; y < b.y + b.h; y++) for (let xx = b.x; xx < b.x + b.w; xx++) { const t = TREES.findIndex(q => q[0] === xx && q[1] === y); if (t >= 0) TREES.splice(t, 1); set(xx, y, 'B'); }
  });
  const free = (x, y) => get(Math.floor(x), Math.floor(y - .5)) === '.' && !PROPS.some(q => Math.hypot(q.x - x, q.y - y) < 1.2) && !TREES.some(t => Math.hypot(t[0] + .5 - x, t[1] + .5 - y) < 1.5);
  const homes = BUILDINGS.filter(b => /^vh\d+$/.test(b.id) && b.y + b.h === 85);
  for (const b of homes) {
    if (free(b.x + b.w + .4, 84.95)) prop('o_mailbox', b.x + b.w + .4, 84.95, false);
    const tx = b.x - 2; if (get(tx, 83) === '.' && free(tx + .5, 83.5)) { set(tx, 83, 'T'); TREES.push([tx, 83, ['tree_pink', 'tree_oak', 'tree_white', 'tree3'][b.x % 4]]); }
    for (const dx of [.6, b.w - .6]) if (free(b.x + dx, 81.4)) prop('fence_white', b.x + dx, 81.4, false);   // a low picket fence round each back garden
  }
  for (let x = 9; x <= 91; x += 7) if ((x < 38 || x > 52) && get(x, 80) === '.' && free(x + .5, 80.5)) { set(x, 80, 'T'); TREES.push([x, 80, ['tree2', 'tree_pink2', 'tree4'][x % 3]]); }
}
// ================================================================= the park, dressed up: a food court on the south lawn, café tables,
// flowerbeds along the main walk and more blossom trees (added after everything else, so nothing older moves)
{
  const X = PARK.x, Y = PARK.y, free = (x, y) => get(Math.floor(x), Math.floor(y - .5)) === '.' && !PROPS.some(q => Math.hypot(q.x - x, q.y - y) < 1.3) && !STATIONS.some(q => q.area === 'park' && Math.hypot((q.cx ?? q.x) - x, (q.cy ?? q.y) - y) < (q.w ? q.w / 2 + 1.5 : 1.5));
  const put = (sp, x, y, solid = true) => { if (free(x, y)) prop(sp, x, y, solid); };
  for (const c of [30.5, 37.2]) put('x_cafeset', X + c, Y + 15.4);                     // café tables on the lawn by the shooting gallery
  for (const c of [32.2, 35.5]) put('o_parasol', X + c, Y + 15.2, false);
  for (let c = 2; c < 38; c += 3) { if (Math.abs(c - 7) < 2 || Math.abs(c - 18) < 2 || Math.abs(c - 32) < 2) continue; put(c % 6 === 2 ? 'o_tulips' : 'o_flowerbed', X + c + .5, Y + 9.9, false); }
  for (const [sp, c, r] of [['tree_pink', 12.5, 2], ['tree_white', 24, 2], ['tree_pink2', 24, 6.5], ['tree_pink', 38, 9], ['tree_pink2', 38, 20.5]]) put(sp, X + c, Y + r);
  for (const [sp, c, r] of [['o_potflower', 14.4, 13.6], ['o_potflower', 29, 13.6], ['bush', 20, 21], ['bush', 24, 21], ['o_flowerbed', 1.6, 15], ['o_tulips', 1.6, 18]]) put(sp, X + c, Y + r, false);
}
// 🏘️ the village west wing: ground, roads joining the first wing, the 12 houses, hedges, fences, lamps and a small square
{
  const X = HOUSING.x, X0 = VX, Hh = HOUSING.h;
  rect(X0, 0, X - X0, Hh, '.');
  for (let y = 1; y < Hh - 1; y++) for (const x of [X, X + 1]) if (get(x, y) === 'T') set(x, y, '.');   // open the old west edge
  for (let k = TREES.length - 1; k >= 0; k--) { const t = TREES[k]; if ((t[0] === X || t[0] === X + 1) && t[1] > 0 && t[1] < Hh - 1) TREES.splice(k, 1); }
  for (let x = X0; x < X; x++) { set(x, 0, 'T'); set(x, Hh - 1, 'T'); TREES.push([x, 0, TREE_KINDS[(x * 7) % TREE_KINDS.length]], [x, Hh - 1, TREE_KINDS[(x * 7 + 3) % TREE_KINDS.length]]); }
  for (let y = 1; y < Hh - 1; y++) { set(X0, y, 'T'); TREES.push([X0, y, TREE_KINDS[(y * 13) % TREE_KINDS.length]]); }
  rect(X0 + 2, 21, X - X0, 2, '='); rect(X0 + 2, 20, X - X0, 1, ',');                 // the north street, joined to the first wing's
  rect(X0 + 6, 38, X - X0, 2, '='); rect(X0 + 6, 37, X - X0, 1, ',');                 // the south street
  rect(X0 + 6, 23, 2, 15, '=');                                                     // the west cross street
  for (const b of BUILDINGS.filter(q => q.vx)) {
    for (let j = b.y; j < b.y + b.h; j++) for (let i = b.x; i < b.x + b.w; i++) if (get(i, j) === '.') set(i, j, 'B');
    const k = b.house - 12; prop(k % 2 ? 'hedge_flower' : 'hedge', b.x - 1, b.y + b.h - .1, false);
    if (k % 3 === 0) prop('postbox', b.x + 5.3, b.y + b.h + .05);
  }
  fenceRow('fence_white', X0 + 8, X0 + 62, 16.95); fenceRow('fence_white', X0 + 9, X0 + 62, 33.95);   // back gardens
  // the wing's square: a fountain lawn with benches, flowers and lamps between the streets
  const cx = X0 + 35;
  rect(cx - 2, 29, 4, 2, 'o'); prop('o_fountain2', cx, 30.6);
  for (const [sp, dx, y, so] of [['o_bench', -6, 27, false], ['o_bench', 6, 27, false], ['o_tulips', -3.4, 26.9, true], ['o_tulips', 3.4, 26.9, true], ['o_lampball', -8, 26.9, true], ['o_lampball', 8, 26.9, true],
    ['o_flowerbed', -12, 30.5, false], ['o_flowerbed', 12, 30.5, false], ['tree_pink', -16, 29.5, true], ['tree_pink2', 16, 29.5, true], ['o_roses', -4, 32.6, true], ['o_roses', 4, 32.6, true]]) prop(sp, cx + dx, y, so);
  for (let x = X0 + 12; x < X - 2; x += 9) { prop('o_lampball', x + 4.5, 23.9, true); prop('o_lampball', x + 4.5, 40.9, true); }
  for (const [x, y] of [[cx - 6, 27], [cx + 6, 27]]) STATIONS.push({ id: 'seat_hw' + x, type: 'seat', label: 'ม้านั่งในสวน', icon: '🪑', x, y: y - .25, r: 1.1, area: 'housing' });
  for (const [x, y] of [[X0 + 20, 44], [X0 + 50, 44], [X0 + 30, 46], [X0 + 40, 46]]) TREES.push([x, y, TREE_KINDS[(x * 3 + y) % TREE_KINDS.length]]), set(x, y, 'T');
  for (let k = 0; k < 9; k++) for (const [dx, y] of [[4, 5], [7.5, 10]]) { const x = Math.floor(X0 + dx + k * 7.3), y0 = y + (k % 2); if (x < X - 2 && get(x, y0) === '.') { set(x, y0, 'T'); TREES.push([x, y0, TREE_KINDS[(x * 5 + y0 * 3) % TREE_KINDS.length]]); } }   // a grove behind the back gardens
  HOUSING.x = X0; HOUSING.w = X + 70 - X0;   // the area now spans both wings
}
// 🏘️ the north row: clear the old grove behind the back gardens, lay a street and its pavement, link it to the village streets at both ends
{
  const x0 = HOUSING.x + 1, x1 = HOUSING.x + HOUSING.w - 2, y0 = 2, y1 = 15;
  const inN = (x, y) => x >= x0 && x <= x1 && y >= y0 && y <= y1;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (get(x, y) !== 'B') set(x, y, '.');
  for (let k = TREES.length - 1; k >= 0; k--) if (inN(TREES[k][0], TREES[k][1])) TREES.splice(k, 1);
  for (let k = PROPS.length - 1; k >= 0; k--) if (inN(PROPS[k].x, PROPS[k].y - .5)) PROPS.splice(k, 1);
  const fy = NORTH_FRONT, L = HOUSING.x + 2, R = HOUSING.x + HOUSING.w - 4;
  rect(L, fy + 1, R - L + 2, 2, '='); rect(L, fy, R - L + 2, 1, ',');                 // the north street and its pavement
  rect(L, fy + 3, 2, 23 - fy - 3, '='); rect(R, fy + 3, 2, 23 - fy - 3, '=');           // side streets down to the village's north street
  for (const b of BUILDINGS.filter(q => q.vn)) {
    for (let j = b.y; j < b.y + b.h; j++) for (let i = b.x; i < b.x + b.w; i++) if (get(i, j) === '.') set(i, j, 'B');
    const k = b.house - 24; prop(k % 2 ? 'hedge_flower' : 'hedge', b.x - 1, b.y + b.h - .1, false);
    if (k % 3 === 1) prop('postbox', b.x + 5.3, b.y + b.h + .05);
    prop('o_lampball', b.x + 6.5, fy + 3.9, true);
  }
  for (let x = L + 3; x < R - 1; x += 6) { const t = x % 4 ? 'tree_pink' : 'bush'; if (get(x, 14) === '.') prop(t, x + .5, 14.9, false); }   // a row of trees and bushes along the back fences
  for (let x = x0 + 1; x < x1; x += 3) if (get(x, 2) === '.') { set(x, 2, 'T'); TREES.push([x, 2, TREE_KINDS[(x * 5) % TREE_KINDS.length]]); }   // the wood behind the new homes
}

return {};
};
