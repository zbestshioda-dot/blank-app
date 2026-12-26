'use strict';
// 🌳 trees, gardens, fences. A part of server/data.js: runs once, at its place in the list there (the order matters: maps are laid out on top of each other).
module.exports = ({ ATLAS, B, BUILDINGS, H, HOUSING, PROPS, RX0, STATIONS, TOWN, fenceRow, get, grid, prop, rand, rect, rng, set, skip }) => {
// ================================================================= trees (scatter on free grass)
// scattered outdoor decor (placed before the random trees so trees keep clear of it)
function scatter(A, kinds, n, flat) {
  for (let i = 0, tries = 0; i < n && tries < n * 40; tries++) {
    const x = A.x + 2 + Math.floor(rand() * (A.w - 4)), y = A.y + 3 + Math.floor(rand() * (A.h - 5));
    let ok = true;
    for (let j = -2; j <= 1 && ok; j++) for (let k = -1; k <= 1; k++) if (!'.m'.includes(get(x + k, y + j) || '#')) { ok = false; break; }
    if (ok && BUILDINGS.some(b => x >= b.x - 1 && x <= b.x + b.w && y >= b.y - 1 && y <= b.y + b.h + 1)) ok = false;
    if (!ok || STATIONS.some(s => Math.hypot(s.x - x - .5, s.y - y - .5) < 3) || PROPS.some(p => Math.hypot(p.x - x - .5, p.y - y - .5) < 3)) continue;
    prop(kinds[i % kinds.length], x + .5, y + .95, !flat); i++;
  }
}
scatter(TOWN, ['tuft'], 10, true);                     // the town stays tidy: no junk lying around in the grass
skip(310);
scatter(HOUSING, ['gnome', 'o_potflower', 'flowerbox', 'o_birdstatue', 'o_roses', 'o_cactus', 'o_catstatue', 'gnome2', 'o_bowlpot', 'o_fountain3', 'o_topiary', 'hose'], 16);
scatter(HOUSING, ['tuft'], 8, true);
// manholes on the main roads, a news box and bollards by the square
for (const [x, y] of [[50, 52], [50, 66], [30, 47], [70, 15], [25, 15], [50, 10]]) if (get(Math.floor(x), Math.floor(y - .5)) === '=') prop('manhole', x, y, false);
prop('o_newsbox', 57.6, 35.9); prop('o_bollard', 47.6, 39.95); prop('o_bollard', 52.4, 39.95);
// A-frame signs by the doors of open shops, produce on the market stall, a lantern at the fishing club
for (const id of ['restaurant', 'fashion', 'toolshop', 'rider', 'kitchen']) { const b = BUILDINGS.find(x => x.id === id); if (b) prop('i_shopsign', b.x + b.w - .2, b.y + b.h + .05, false); }
// neon OPEN signs hung beside the doors (lit only while the shop is open), and a cake on show outside the restaurant
for (const id of ['restaurant', 'fashion', 'toolshop', 'rider', 'kitchen', 'bank']) { const b = BUILDINGS.find(x => x.id === id); if (b) PROPS.push({ s: 'i_open', x: b.x + .7, y: b.y + b.h + .02, z: 1.3, open: id }); }
{ const r = BUILDINGS.find(x => x.id === 'restaurant'); if (r) prop('i_cake', r.x + .5, r.y + r.h + .05, false); }
{ const m = BUILDINGS.find(x => x.id === 'market'); if (m) { prop('i_crate_apple', m.x - .4, m.y + m.h); prop('i_crate_carrot', m.x + m.w + .4, m.y + m.h); prop('i_pricestand', m.x + m.w + 1.6, m.y + m.h); } }
{ const f = BUILDINGS.find(x => x.id === 'fishhut'); if (f) prop('i_lantern', f.x - .3, f.y + f.h + .05, false); }
prop('i_bin_yellow', 58.6, 38.9);
const TREE_KINDS = ['tree', 'tree2', 'pine', 'tree_oak', 'tree_pink', 'tree3', 'bush', 'tree4', 'pine2', 'tree_cone', 'tree_twin', 'tree_pink2', 'bush2', 'tree_white'];
for (const a of [TOWN, HOUSING]) {
  if (a === HOUSING) skip(1418);
  for (let x = a.x; x < a.x + a.w; x++) { set(x, a.y, 'T'); set(x, a.y + a.h - 1, 'T'); }
  for (let y = a.y; y < a.y + a.h; y++) { if (get(a.x, y) !== 'w') set(a.x, y, 'T'); if (get(a.x + a.w - 1, y) !== 'w') set(a.x + a.w - 1, y, 'T'); }
  // trees grow in groves (parks and edges), not sprinkled everywhere, and keep two tiles clear of any road or path
  const groves = a === HOUSING ? [[192, 28, 4.5], [200, 30, 4], [250, 28, 4.5], [243, 30, 4], [196, 44, 5], [246, 44, 5], [212, 8, 6], [234, 8, 6]] : a === TOWN ? [[78, 44, 5], [88, 40, 4], [70, 56, 5], [86, 66, 6], [14, 20, 5], [32, 20, 5], [70, 20, 6], [12, 38, 4], [32, 38, 5], [60, 66, 5], [8, 60, 5], [44, 60, 5]] : [];
  for (let g = 0; g < (a === TOWN ? 22 : 6); g++) groves.push([a.x + 2 + rand() * (a.w - 4), a.y + 3 + rand() * (a.h - 5), 3.5 + rand() * 3.5]);
  const nearWay = (x, y) => { for (let j = -2; j <= 2; j++) for (let k = -2; k <= 2; k++) if ('=,ckp'.includes(get(x + k, y + j) || '.')) return true; return false; };
  const n = a.w * a.h / 5;
  for (let i = 0; i < n; i++) {
    const x = a.x + 1 + Math.floor(rand() * (a.w - 2)), y = a.y + 2 + Math.floor(rand() * (a.h - 3));
    if (get(x, y) !== '.') continue;
    if (!groves.some(([gx, gy, r]) => Math.hypot(gx - x, gy - y) < r) || nearWay(x, y)) continue;
    let ok = true;
    for (let j = -2; j <= 1 && ok; j++) for (let k = -1; k <= 1; k++) { const c = get(x + k, y + j); if (c && c !== '.' && c !== 'T') { ok = false; break; } }
    if (ok && BUILDINGS.some(b => x >= b.x - 1 && x < b.x + b.w + 1 && y >= b.y - 1 && y < b.y + b.h + 3)) ok = false;   // keep building fronts clear
    if (ok && !STATIONS.some(s => Math.hypot(s.x - x - .5, s.y - y - .5) < 3) && !PROPS.some(p => Math.hypot(p.x - x - .5, p.y - y - .5) < 2.5)) set(x, y, 'T');
  }
}
BUILDINGS.forEach(b => rect(b.x, b.y, b.w, b.h, 'B'));
for (let y = 0; y < H; y++) for (let x = 95; x < RX0; x++) if (grid[y][x] === 'T' && (grid[y - 1]?.[x] === 'w' || grid[y + 1]?.[x] === 'w')) set(x, y, 'w');   // 🌊 no border trees standing in the sea
const TREES = [];
for (let y = 0; y < H; y++) for (let x = 0; x < RX0; x++) if (grid[y][x] === 'T') TREES.push([x, y, TREE_KINDS[(x * 7 + y * 13) % TREE_KINDS.length]]);

// ================================================================= town dressing: fenced back gardens behind the shops and garden
// patches on the open grass, so no stretch of town is a bare lawn. Laid out after the trees with its own random numbers
// (the trees and everything older stay exactly where they were).
{
  const R = rng(20261114), pickR = a => a[Math.floor(R() * a.length)];
  const T = TOWN, dropTree = (x, y) => { if (get(x, y) === 'T') { set(x, y, '.'); const i = TREES.findIndex(t => t[0] === x && t[1] === y); if (i >= 0) TREES.splice(i, 1); } };
  const way = c => '=,ckpswD'.includes(c);
  const nearWay = (x, y, r) => { for (let j = -r; j <= r; j++) for (let k = -r; k <= r; k++) if (way(get(x + k, y + j) || '.')) return true; return false; };
  const propNear = (x, y, r) => PROPS.some(p => Math.hypot(p.x - x, p.y - y) < r) || STATIONS.some(s => s.area === 'town' && Math.hypot(s.x - x, s.y - y) < r + .5);
  // 0) new shops, all closed for renovation for now: two pet shops and two gyms (added here so nothing older moves)
  for (const [id, spr, x, front, label, icon, st] of [['pet1', 'b_pet1', 51, 13, 'ร้านสัตว์เลี้ยง', '🐾', 'petshop1'], ['gym1', 'b_gym1', 89, 13, 'ฟิตเนส โรงยิม', '🏋️', 'gym'],
    ['pet2', 'b_pet2', 5, 13, 'ร้านสัตว์เลี้ยง สาขา 2', '🐶', 'petshop2'], ['gym2', 'b_gym2', 60, 45, 'โรงยิมมวย', '🥊']]) {
    const b = B(id, spr, x, front, st === 'gym' ? { label, icon, st, rk: 'gym', layout: 'gym', late: 11 } : st ? { label, icon, st, stype: 'petshop', rk: 'petshop', layout: id === 'pet2' ? 'petshop2' : 'petshop', late: 2 } : { label, icon, deco: true, renov: true });   // pet shops are open (street counters); gyms stay closed
    for (let j = b.y; j < b.y + b.h; j++) for (let i = b.x; i < b.x + b.w; i++) { dropTree(i, j); if (get(i, j) === '.') set(i, j, 'B'); }
    for (let k = PROPS.length - 1; k >= 0; k--) { const q = PROPS[k]; if (q.x >= b.x && q.x < b.x + b.w && q.y - .5 >= b.y && q.y - .5 < b.y + b.h + 1) PROPS.splice(k, 1); }
    // a paved doorstep from the door down to the street
    const cx = Math.floor(b.x + b.w / 2); for (let y = b.y + b.h; y < front + 1; y++) for (const xx of [cx - 1, cx]) if ('.m'.includes(get(xx, y))) set(xx, y, 'c');
  }
  // 0b) 🔮 the fortune teller's tent: a street counter (no room), reads tarot for coins
  {
    const b = B('fortune', 'b_fortune', 43, 58, { label: 'เต็นท์แม่หมอพยากรณ์', icon: '🔮', st: 'fortune', stype: 'fortune', noSlot: true });
    for (let j = b.y; j < b.y + b.h; j++) for (let i = b.x; i < b.x + b.w; i++) { dropTree(i, j); if (get(i, j) === '.') set(i, j, 'B'); }
    for (let j = b.y + b.h; j < b.y + b.h + 5; j++) for (let i = b.x - 2; i < b.x + b.w + 2; i++) dropTree(i, j);   // keep the doorway clear of trees
    for (let k = PROPS.length - 1; k >= 0; k--) { const q = PROPS[k]; if (q.x >= b.x - 2 && q.x < b.x + b.w + 2 && q.y - .5 >= b.y && q.y - .5 < b.y + b.h + 5 && !/fence|hedge/.test(q.s || '')) PROPS.splice(k, 1); }
  }
  // 1) back gardens: every shop or service whose back faces open grass gets a 3-row garden behind it: a white picket
  //    fence along the far edge, a hedge against the back wall, bushes in the corners and a flower bed in the middle
  for (const b of BUILDINGS) {
    if (b.area && b.area !== 'town' || b.house !== undefined || /^vh/.test(b.id) || b.x < T.x || b.x >= T.x + T.w) continue;
    const x0 = b.x, x1 = b.x + b.w, y0 = b.y - 3;
    let ok = y0 > 2;
    for (let y = y0 - 1; y < b.y && ok; y++) for (let x = x0; x < x1 && ok; x++) if (!'.T'.includes(get(x, y))) ok = false;
    if (!ok || propNear(b.x + b.w / 2, b.y - 1.5, 1.6)) continue;
    for (let y = y0; y < b.y; y++) for (let x = x0; x < x1; x++) dropTree(x, y);
    fenceRow('fence_white', x0, x1, y0 + .95);
    fenceRow(b.w >= 6 ? 'hedge_flower' : 'hedge', x0 + .6, x1 - .6, b.y - .02);
    prop(pickR(['bush', 'bush2', 'o_topiary']), x0 + .55, b.y - 1.1, false); prop(pickR(['bush2', 'bush', 'o_hedgecube']), x1 - .55, b.y - 1.1, false);
    if (b.w >= 5) prop(pickR(['flowerbed', 'flowerbed2', 'o_flowerbed']), b.x + b.w / 2, b.y - 1.05, false);
    if (b.w >= 7) { prop('o_potflower', x0 + 1.6, b.y - .9, false); prop('o_potflower', x1 - 1.6, b.y - .9, false); }
  }
  // 2) garden patches on the open grass (not on roads, paths, building fronts or next to anything else)
  const KITS = [
    [['bush', 0, 0], ['bush2', 1.1, .3], ['o_roses', -.9, .35, 1], ['tuft', .5, .9, 1]],
    [['o_tulips', 0, 0, 1], ['o_tulips', .7, .15, 1], ['o_roses', 1.5, 0, 1], ['bush2', -1, .1]],
    [['rock', 0, 0, 1], ['bush2', .9, -.1], ['tuft', -.6, .4, 1], ['o_potflower', 1.6, .3, 1]],
    [['bench2', 0, 0, 1], ['bush', -1.5, -.1], ['bush2', 1.5, -.1], ['o_lampball', 2.4, -.2]],
    [['o_topiary', 0, 0], ['o_topiary', 1.4, 0], ['flowerbox', .7, .6, 1]],
    [['tuft', .8, .2, 1], ['bush2', -1, -.2], ['o_roses', 1.6, -.1, 1]],
    [['flowerbed2', 0, 0, 1], ['bush', -1.8, 0], ['bush', 1.8, 0]],
  ];
  let n = 0;
  for (let gy = T.y + 4; gy < T.y + T.h - 3; gy += 4) for (let gx = T.x + 3; gx < T.x + T.w - 4; gx += 5) {
    const x = gx + Math.floor(R() * 3), y = gy + Math.floor(R() * 2), kit = pickR(KITS);
    if (R() < .35) continue;
    let ok = true;
    for (let j = -2; j <= 1 && ok; j++) for (let k = -3; k <= 3 && ok; k++) if (get(x + k, y + j) !== '.') ok = false;
    if (!ok || nearWay(x, y, 2) || propNear(x + .5, y + .5, 3)) continue;
    if (BUILDINGS.some(b => x >= b.x - 3 && x <= b.x + b.w + 2 && y >= b.y - 1 && y <= b.y + b.h + 3)) continue;
    for (const [s, dx, dy, flat] of kit) prop(s, x + .5 + dx, y + .95 + dy, !flat);
    n++;
  }
  // 3) 🕹️ the amusement park's game centre (on its east lawn, door onto the park), a claw-machine booth and a photo booth in the park,
  //    and a soft-play house beside the game centre. Their ground is cleared at the end of the map (after the park is built).
  // 🧁 bakery: on the lawn across the road from the 3rd convenience store, facing the plaza (picked by the owner). Own picture b_bakery once tools/add_bakery.py has run
  B('bakery', ATLAS.sprites.b_bakery ? 'b_bakery' : 'b_cafe2', 53, 52, { label: 'ร้านเบเกอรี่หวานใจ', icon: '🧁', st: 'bakery', layout: 'bakery', late: 9, clr: 1, ...(ATLAS.sprites.b_bakery ? { dx: .8 } : {}) });
  // 🏢 Life Condo: a 6-storey tower facing the fountain square, where a sakura and a few pines stood (they moved to its sides).
  //    The lobby (counter, lifts) leads up to the rooms; the rooms are lent to renters while they are inside (server CONDO)
  if (ATLAS.sprites.b_condo) B('condo', 'b_condo', 63, 56, { label: 'คอนโด Life Condo', icon: '🏢', st: 'condo', rk: 'condo', layout: 'condo', late: 10, clr: 1 });
  B('arcade', 'b_arcade', 44, 115, { label: 'เกมเซ็นเตอร์', icon: '🕹️', st: 'arcade', layout: 'arcade', late: 5, clr: 1 });
  B('playland', 'b_playland', 44, 122, { label: 'บ้านบอลเด็กเล่น', icon: '🧒', deco: true, clr: 1 });
  B('clawbooth', 'b_clawbooth', 39, 111, { label: 'ตู้คีบตุ๊กตา', icon: '🧸', st: 'clawst', stype: 'claw', noSlot: true, clr: 1 });
  B('photobooth', 'b_photobooth', 26, 103, { label: 'ตู้ถ่ายรูป', icon: '📸', deco: true, clr: 1 });
  // 🍸 the night bar: east of the office tower on the east main road (door onto the sidewalk). Its footprint is fixed (the old cinema
  //    picture's size) so the lot never moves when its own painted picture (b_bar, tools/add_bar.py) arrives.
  { const b = B('bar', 'b_cinema', 87, 30, { label: 'บาร์ชิลล์ราตรี', icon: '🍸', st: 'bar', layout: 'bar', late: 8, clr: 1 }); if (ATLAS.sprites.b_bar) b.sprite = 'b_bar'; }
}

return { TREES, TREE_KINDS };
};
