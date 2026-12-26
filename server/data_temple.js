'use strict';
// 🛕 the temple grounds. A part of server/data.js: runs once, at its place in the list there (the order matters: maps are laid out on top of each other).
module.exports = ({ GATES, PROPS, STATIONS, TEMPLE, TREES, get, prop, rect, set }) => {
// ================================================================= THE TEMPLE: a walled ground of sand and lawns - the ordination
// hall (โบสถ์) with a stone courtyard, a golden chedi, an open sala by a bodhi tree, a lotus pond, the temple shop and the bell tower.
// Buildings are solid footprints ('o'); the client paints them (station type 'wat', k = which building).
{
  const X = TEMPLE.x, Y = TEMPLE.y, T = { ...TEMPLE, w: 44 };
  const tree = (x, y, k) => { set(x, y, 'T'); TREES.push([x, y, k]); };
  rect(T.x, T.y, T.w, T.h, 's');
  rect(X + 1, Y + 1, 12, 13, '.'); rect(X + 29, Y + 1, 14, 11, '.'); rect(X + 1, Y + 27, 13, 4, '.'); rect(X + 36, Y + 20, 7, 11, '.');   // lawns in the corners
  for (let x = T.x; x < T.x + T.w; x++) { set(x, T.y, 'o'); set(x, T.y + T.h - 1, 'o'); }   // the white temple wall
  for (let y = T.y; y < T.y + T.h; y++) { set(T.x, y, 'o'); set(T.x + T.w - 1, y, 'o'); }
  set(T.x, Y + 16, 's'); set(T.x, Y + 17, 's');                                                   // the way in (west)
  rect(X + 1, Y + 16, 35, 2, 'c');                                                                // the main walk, gate -> bell tower
  rect(X + 14, Y + 12, 16, 4, 'c');                                                               // the courtyard before the hall
  rect(X + 30, Y + 10, 2, 6, 'c'); rect(X + 32, Y + 10, 3, 1, 'c');                              // up to the chedi
  rect(X + 8, Y + 18, 2, 2, 'c'); rect(X + 31, Y + 18, 2, 6, 'c'); rect(X + 29, Y + 24, 6, 2, 'c'); // down to the sala and the shop
  rect(X + 15, Y + 18, 13, 1, 'c'); rect(X + 15, Y + 19, 1, 9, 'c'); rect(X + 27, Y + 19, 1, 9, 'c'); rect(X + 15, Y + 28, 13, 1, 'c');   // a walk round the pond
  rect(X + 17, Y + 20, 9, 7, 'w');                                                                // the lotus pond
  const wat = (k, label, icon, x0, y0, w, h, solid = true, extra = {}) => {
    if (solid) rect(x0, y0, w, h, 'o');
    STATIONS.push({ id: 'wat_' + k, type: 'wat', k, label, icon, x: -99, y: -99, r: 0, area: 'temple', cx: x0 + w / 2, cy: y0 + h / 2, w, h, deco: 1, ...extra });
  };
  wat('bot', 'โบสถ์', '🛕', X + 18, Y + 5, 8, 7);
  wat('chedi', 'เจดีย์', '🛕', X + 32, Y + 4, 6, 6);
  wat('bell', 'หอระฆัง', '🔔', X + 36, Y + 14, 3, 3);
  wat('shop', 'ร้านของวัด', '🪔', X + 29, Y + 21, 6, 3);
  // (the open sala stood here: taken down for the haunted house, see HAUNT below)
  rect(X + 3, Y + 20, 10, 6, '.');
  // things to do
  STATIONS.push({ id: 'wat_pray', type: 'wpray', label: 'ไหว้พระขอพร', icon: '🙏', x: X + 22, y: Y + 13.1, r: 1.5, area: 'temple' });
  STATIONS.push({ id: 'wat_siamsi', type: 'siamsi', label: 'เสี่ยงเซียมซี', icon: '🎋', x: X + 26.5, y: Y + 13.1, r: 1.3, area: 'temple' });
  STATIONS.push({ id: 'wat_ring', type: 'wbell', label: 'ตีระฆัง', icon: '🔔', x: X + 37.5, y: Y + 17.7, r: 1.4, area: 'temple' });
  STATIONS.push({ id: 'tshop', type: 'tshop', label: 'ร้านของวัด', icon: '🪔', x: X + 32, y: Y + 24.7, r: 1.6, area: 'temple' });   // the counter faces south
  for (const [x, y] of [[X + 16, Y + 19.9], [X + 26, Y + 19.9], [X + 16, Y + 27.9], [X + 26, Y + 27.9]]) STATIONS.push({ id: `seat_tp${x}_${y}`, type: 'seat', label: 'นั่งชมบ่อบัว', icon: '🪷', x, y, r: .9, area: 'temple' });
  // the bodhi tree with a stone bench ring, shade trees along the wall, lanterns along the walks, flowers before the hall
  tree(X + 7, Y + 8, 'tree_twin'); prop('o_hedgering', X + 7.5, Y + 10.9, false);
  for (const [x, y] of [[X + 5, Y + 11.9], [X + 10, Y + 11.9]]) prop('o_stonebench', x, y);
  for (const [x, y, k] of [[X + 2, Y + 2, 'tree_oak'], [X + 11, Y + 2, 'tree_white'], [X + 2, Y + 6, 'tree_pink'], [X + 2, Y + 12, 'tree_oak'], [X + 41, Y + 2, 'tree_oak'], [X + 41, Y + 7, 'tree_white'], [X + 30, Y + 2, 'tree_pink'],
    [X + 41, Y + 22, 'tree_oak'], [X + 41, Y + 28, 'tree_pink'], [X + 37, Y + 28, 'tree_white'], [X + 14, Y + 2, 'pine2'], [X + 28, Y + 2, 'pine2']]) tree(x, y, k);
  for (const x of [X + 4, X + 12, X + 33]) prop('o_lantern', x, Y + 15.9); for (const x of [X + 4, X + 12]) prop('o_lantern', x, Y + 18.95);
  for (const [x, y] of [[X + 14, Y + 18.9], [X + 28.6, Y + 18.9], [X + 14, Y + 28.9], [X + 28.6, Y + 28.9]]) prop('o_lantern', x, y);
  for (const x of [X + 15, X + 28.5]) prop('o_potflower', x, Y + 12.9);
  for (const [x, y, k] of [[X + 16, Y + 6, 'tree_white'], [X + 27, Y + 6, 'tree_white']]) tree(x, y, k);
  for (const [x, y] of [[X + 16.5, Y + 10.9], [X + 27.5, Y + 10.9]]) prop('bush2', x, y);
  for (const x of [X + 17.5, X + 26.5]) prop('flowerbed', x, Y + 12.4, false);
  for (const [x, y] of [[X + 31, Y + 9.9], [X + 38.6, Y + 9.9]]) prop('x_bonsai', x, y);
  for (const [x, y] of [[X + 36, Y + 13.4], [X + 40, Y + 13.4], [X + 6, Y + 2.9], [X + 9, Y + 2.9], [X + 37, Y + 25], [X + 39, Y + 25]]) prop('bush', x, y);
  for (const [x, y] of [[X + 3, Y + 14.9], [X + 11, Y + 14.9], [X + 21, Y + 29.9], [X + 38, Y + 19.9]]) prop('o_flowerbed', x, y, false);
  for (const [x, y] of [[X + 30, Y + 26.9], [X + 34, Y + 26.9]]) prop('x_orchids', x, y);
  // ⚱️ the cemetery (ลานสุสาน): a quiet walled lawn east of the temple, through a gap in the east wall. Little white ash
  // chedis in rows, a wooden picket fence inside the wall, big old trees; the client paints the chedis + fence (station 'cemst').
  { const C = X + 44, W = 16;
    rect(C, Y, W, T.h, '.');
    for (let x = C; x < C + W; x++) { set(x, Y, 'o'); set(x, Y + T.h - 1, 'o'); } for (let y = Y; y < Y + T.h; y++) set(C + W - 1, y, 'o');
    set(X + 43, Y + 26, '.'); set(X + 43, Y + 27, '.');                                          // the gap in the temple's east wall
    rect(C, Y + 26, 8, 2, 'c'); rect(C + 7, Y + 3, 2, 26, 'c');                                    // stone walks: gate -> middle, north-south
    for (const [dx, dy] of [[3, 6], [5, 6], [11, 6], [13, 6], [3, 11], [5, 11], [11, 11], [13, 11], [3, 16], [5, 16], [11, 16], [13, 16], [3, 21], [11, 21], [13, 21]]) {
      set(C + dx, Y + dy, 'o'); STATIONS.push({ id: `cemst_${dx}_${dy}`, type: 'cemst', label: 'เจดีย์อัฐิ', icon: '⚱️', x: -99, y: -99, r: 0, area: 'temple', cx: C + dx + .5, cy: Y + dy + .5, deco: 1 });
    }
    for (const [dx, dy, k] of [[2, 2, 'tree_twin'], [13, 2, 'tree_oak'], [2, 29, 'tree_oak'], [13, 28, 'tree_white']]) tree(C + dx, Y + dy, k);
    STATIONS.push({ id: 'cemetery', type: 'cem', label: 'ลานสุสาน', icon: '⚱️', x: C + 8, y: Y + 24.5, r: 2.2, area: 'temple' });
  }
  STATIONS.push({ id: 'gate_town_t', type: 'gate', to: 'town_from_temple', label: 'กลับเข้าเมือง', icon: '🏙️', x: X + 1.6, y: Y + 17, r: 1.6, area: 'temple' });
  // the way in from town: the temple front (painted head-on, like the town's buildings), moved (by the owner) to the lawn
  // between the fountain square and the log cabin; drawn at half size so it fits. Its old spot under the town pond is the ranch now.
  // The old grounds are cleared here (the ranch is built on them further down)
  for (let y = 56; y <= 75; y++) for (let x = 62; x <= 86; x++) { const c = get(x, y); if (c === 'T' || c === 'o' || (y >= 72 && c === 'c' && x > 64 && x < 83)) set(x, y, '.'); }
  for (let i = PROPS.length - 1; i >= 0; i--) { const q = PROPS[i]; if (q.x >= 62 && q.x < 87 && q.y >= 56.5 && q.y < 76.5 && q.s !== 'pond' && !(q.x < 66 || q.x > 82)) PROPS.splice(i, 1); }
  for (let i = TREES.length - 1; i >= 0; i--) { const q = TREES[i]; if (q[0] >= 62 && q[0] <= 86 && q[1] >= 56 && q[1] <= 75) TREES.splice(i, 1); }
  const F = { cx: 57.4, bv: 70.2, hw: 4.8, lv: 0, x0: 52.6, by: 70.2, w: 9.6 };
  for (let y = 63; y <= 70; y++) for (let x = 52; x <= 62; x++) { const c = get(x, y); if (c === 'T' || c === 'o') set(x, y, '.'); }
  for (let i = TREES.length - 1; i >= 0; i--) { const q = TREES[i]; if (q[0] >= 52 && q[0] <= 62 && q[1] >= 63 && q[1] <= 70) TREES.splice(i, 1); }
  set(52, 67, 'o');   // keeps the later row of shade trees (x 52) off the temple's left corner
  for (let i = PROPS.length - 1; i >= 0; i--) { const q = PROPS[i]; if (q.x >= 52 && q.x < 64.5 && q.y >= 63 && q.y < 72) PROPS.splice(i, 1); }   // the camping tent and its campfire
  rect(53, 66, 9, 4, 'o'); rect(57, 64, 2, 2, 'o');                              // the halls and the chedi
  rect(53, 70, 9, 1, 'c');                                                       // the stone terrace along the front
  for (const x of [53.3, 61.5]) prop('o_lantern', x, 70.95, false);
  STATIONS.push({ id: 'gate_temple', type: 'gate', to: 'temple_in', label: 'เข้าวัด', icon: '🛕', x: F.cx, y: 70.8, r: 1.9, area: 'town', facade: F });
  GATES.temple_in = { x: X + 3.5, y: Y + 17 }; GATES.town_from_temple = { x: 57.4, y: 71.7 };
}

return {};
};
