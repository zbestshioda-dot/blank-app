'use strict';
// ⚽ the football ground and the south district. A part of server/data.js: runs once, at its place in the list there (the order matters: maps are laid out on top of each other).
module.exports = ({ ATLAS, BUILDINGS, FIELD, GATES, HOME_STYLES, PROPS, RANCH, SPR, STATIONS, TOWN, TREES, TREE_KINDS, get, prop, rect, set }) => {
// ================================================================= ⚽ THE FOOTBALL GROUND (in the farm's empty space): an 18 x 10 pitch with a goal at each
// end, stands (you can sit on them) and a scoreboard along the north, dugouts and a snack kiosk along the south. The ball is simulated by the server.
// deco: [sprite in football.webp, x, y of the bottom centre] (drawn by the client); solid footprints are 'o' tiles here.
const FBJ = require('../public/assets/football.json');
const FOOTBALL = { pitch: { x: FIELD.x + 6, y: FIELD.y + 8, w: 18, h: 10 }, goalH: 3, deco: [] };
{
  const X = FIELD.x, Y = FIELD.y, F = FIELD, P = FOOTBALL.pitch;
  rect(F.x, F.y, F.w, F.h, '.');
  const tree = (x, y) => { set(x, y, 'T'); TREES.push([x, y, TREE_KINDS[(x * 7 + y * 13) % TREE_KINDS.length]]); };
  for (let x = F.x; x < F.x + F.w; x++) { tree(x, F.y); tree(x, F.y + F.h - 1); }
  for (let y = F.y + 1; y < F.y + F.h - 1; y++) { tree(F.x, y); tree(F.x + F.w - 1, y); }
  rect(X + 1, Y + 5, 3, 2, 'c'); rect(X + 1, Y + 7, F.w - 2, 1, 'c'); rect(X + 1, Y + 18, F.w - 2, 1, 'c');   // the way in (north-west) and walks along both touchlines
  const deco = (s, x, y, w = 0, d = 0) => { FOOTBALL.deco.push([s, x, y]); if (w) rect(Math.round(x - w / 2), Math.ceil(y) - d, w, d, 'o'); };
  // the stands are open (walk up onto them): every seat is a place to sit and watch
  const sw = FBJ.sprites.stands, SW = sw[4], SH = SW * sw[3] / sw[2];
  for (const cx of [8, 22]) {
    const x0 = X + cx - SW / 2, by = Y + 6.9;
    deco('stands', X + cx, by);
    [[.34, .32], [.66, .32], [.5, .57], [.34, .82], [.66, .82]].forEach(([fx, fy], k) =>   // on its three green benches
      STATIONS.push({ id: `seat_fb${cx}_${k}`, type: 'seat', label: 'นั่งดูบอลบนอัฒจันทร์', icon: '🏟️', x: +(x0 + SW * fx).toFixed(2), y: +(by - SH + SH * fy + .15).toFixed(2), r: .6, area: 'field' }));
  }
  FOOTBALL.standTop = +(Y + 6.9 - SH + SH * .32).toFixed(2);   // the client draws the stands under anyone sitting on them
  deco('score', X + 15, Y + 6.9, 3, 1);
  for (const [cx, cy] of [[3.6, 7.9], [26.4, 7.9], [3.6, 19.6], [26.4, 19.6]]) deco('light', X + cx, Y + cy, 1, 1);
  for (const cx of [10, 20]) deco('dugout', X + cx, Y + 20.8, 4, 2);
  deco('kiosk', X + 26, Y + 21.3, 3, 2); deco('cooler', X + 15, Y + 20.2, 1, 1); deco('trophy', X + 2.4, Y + 10.5, 1, 1);
  deco('cones', X + 2.6, Y + 13.4);   // (clear of the floodlight in front)
  for (const [fx, fy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) deco('flag', P.x + fx * P.w + (fx ? .25 : -.25), P.y + fy * P.h + (fy ? .35 : -.05));
}
// ================================================================= 🏙️ THE SOUTH DISTRICT: the town carries on past its old southern tree line. A new avenue
// with pavements, street lamps and a bus stop; off it a cobbled walk leads under the amusement park's arch (the park opens on its
// east side, along its promenade) and on to the football ground's west gate. No more teleport gates: you just walk in.
const PARK_ARCH = { x: 46.5, y: 94.2 };   // over the middle of the walk; its pillars stand on y + .8
{
  const T = TOWN, y0 = 89, xe = 96; const TH = 125; T.h = TH;   // the town's south edge (the map itself is taller now)
  const keep = (arr, f) => { const k = arr.filter(f); arr.length = 0; arr.push(...k); };
  const clearTree = (x, y) => { keep(TREES, t => !(t[0] === x && t[1] === y)); };
  for (let x = 1; x <= xe; x++) if (get(x, y0) === 'T') { clearTree(x, y0); set(x, y0, '.'); }
  for (let y = y0; y < TH; y++) for (let x = 0; x <= xe; x++) if (get(x, y) === ' ') set(x, y, '.');
  const tree = (x, y) => { if (get(x, y) !== '.') return; set(x, y, 'T'); TREES.push([x, y, TREE_KINDS[(x * 7 + y * 13) % TREE_KINDS.length]]); };
  for (let y = y0; y < TH; y++) tree(0, y);
  for (let x = 0; x <= xe; x++) tree(x, TH - 1);
  rect(1, y0, xe, 1, ','); rect(1, 90, xe, 2, '='); rect(1, 92, xe, 1, ',');   // pavement, avenue, pavement
  rect(49, 76, 2, 14, '=');                                                      // the road down from the old town meets it
  rect(45, 93, 3, 15, 'c');                                                      // the cobbled walk south
  for (let y = 105; y <= 107; y++) { clearTree(43, y); set(43, y, 'k'); } rect(44, 105, 1, 3, 'k');   // into the park's promenade (east end)
  for (let y = 101; y <= 102; y++) { clearTree(52, y); set(52, y, 'c'); } rect(48, 101, 4, 2, 'c');   // to the football ground's west gate
  for (const x of [6, 14, 22, 30, 38, 56, 64, 72, 80, 90]) { prop('o_lamp', x + .5, 92.95); if (x !== 56) prop('o_lamp', x + 4.5, 89.95); }
  prop('signpost', 52.6, 89.9, false); prop('signpost', 48.6, 94.4, false);
  for (const x of [8, 18, 28, 38, 60, 70, 78]) prop('bush', x + .5, 94.4, false);
  for (const [x, y] of [[86, 98], [92, 99], [89, 103], [94, 106], [85, 109], [91, 112], [87, 116], [94, 119], [85, 121], [56, 121], [66, 120], [76, 121], [47, 115], [49, 120], [2, 94]]) tree(x, y);
  for (const [x, y] of [[84.5, 101.4], [84.5, 105.4]]) { prop('o_bench', x, y, false); STATIONS.push({ id: 'seat_sd' + y, type: 'seat', label: 'ม้านั่งริมสนามบอล', icon: '🪑', x, y: y + .2, r: .7, area: 'town' }); }
  // ⛲ the old park-arch lawn in mid-town (off the south road) becomes a small fountain square with benches and an ice-cream stall
  rect(51, 55, 12, 7, 'k');
  PROPS.push({ s: 'o_fountain', x: 56.5, y: 60.2 }); rect(55, 58, 4, 2, 'o');
  prop('cartstall', 62.2, 58.1); rect(61, 57, 3, 1, 'o');
  for (const [x, y] of [[57, 62], [57, 63], [59, 63]]) { keep(TREES, t => !(t[0] === x && t[1] === y)); set(x, y, '.'); }   // open the square's south side
  STATIONS.push({ id: 'pshop_sq', type: 'pshop', label: 'รถไอติม & ขนม ลานน้ำพุ', icon: '🍦', x: 62.2, y: 58.8, r: 1.6, area: 'town' });
  for (const [x, y] of [[52.6, 58.2], [52.6, 61.2]]) { prop('o_bench', x, y, false); STATIONS.push({ id: 'seat_fq' + y, type: 'seat', label: 'ม้านั่งลานน้ำพุ', icon: '🪑', x, y: y + .2, r: .7, area: 'town' }); }
  for (const [x, y] of [[51.4, 61.9], [62.6, 61.9]]) prop('o_lampball', x, y);
  for (const x of [55.2, 58.2]) prop('o_flowerbed', x, 61.95, false);
  GATES.park_in = { x: 46, y: 97 }; GATES.town_from_park = { x: 46, y: 93.6 };
  GATES.field_in = { x: 50, y: 101.6 }; GATES.town_from_field = { x: 46, y: 93.6 };
  // 🕹️ the game centre and booths (declared with the town): clear trees / props under them, then pave the game centre's doorstep
  // through a gap in the park's east hedge of trees onto the park's south lawn
  for (const b of BUILDINGS) if (b.clr) {
    for (let j = b.y; j < b.y + b.h; j++) for (let i = b.x; i < b.x + b.w; i++) { clearTree(i, j); set(i, j, 'B'); }
    keep(PROPS, q => !(q.x > b.x - .6 && q.x < b.x + b.w + .6 && q.y - .5 >= b.y - .5 && q.y - .5 < b.y + b.h + 1));
  }
  // 🧁 the bakery's front: a cobbled path from the door down to the plaza and across to the sidewalk, flower boxes by the door,
  //    two café tables on the lawn, a street lamp; the trees behind the shop stay as its garden
  { const bk = BUILDINGS.find(b => b.id === 'bakery'), dx = Math.round(bk.x + bk.w / 2 + (bk.dx || 0)), fy = bk.y + bk.h;
    for (let y = fy; y <= fy + 2; y++) for (const x of [dx - 1, dx]) { clearTree(x, y); set(x, y, 'c'); }
    for (let x = bk.x - 2; x < dx - 1; x++) { clearTree(x, fy); set(x, fy, 'c'); }
    for (let y = fy - 1; y <= fy + 2; y++) for (let x = bk.x - 2; x <= bk.x + bk.w + 1; x++) if (get(x, y) === 'T') { clearTree(x, y); set(x, y, '.'); }
    keep(PROPS, q => !(q.x > bk.x - 2.5 && q.x < bk.x + bk.w + 2 && q.y > fy - .2 && q.y < fy + 3) || q.s === 'manhole');
    prop('x_cafeset', bk.x - .3, fy + 2.2); prop('x_cafeset', bk.x + bk.w + .3, fy + 2.2);
    prop('o_lampball', bk.x - .6, fy - .05); prop('o_topiary', bk.x + bk.w + 1, fy + .4, false); }
  // 🏢 Life Condo's forecourt: brick paving like the square it opens onto, hedge cubes beside the entrance, lamps at the corners,
  //    flower planters at the front corners, a parked bicycle; the sakura and pines that stood here moved to either side of the tower
  { const c = BUILDINGS.find(b => b.id === 'condo');
    if (c) { const fy = c.y + c.h;
      for (let y = fy; y <= fy + 1; y++) for (let x = c.x - 1; x <= c.x + c.w; x++) { clearTree(x, y); if (get(x, y) !== 'o') set(x, y, 'k'); }
      for (const [x, y] of [[c.x + c.w, fy - 1], [c.x + c.w, fy - 2]]) if (get(x, y) === 'T') { clearTree(x, y); set(x, y, '.'); }
      keep(PROPS, q => !(q.x > c.x - .5 && q.x < c.x + c.w + 1.2 && q.y > fy - .2 && q.y < fy + 2.4));
      for (const [x, y, k] of [[c.x - 2, c.y + 2, 'pine'], [c.x - 2, c.y + 5, 'tree_pink2'], [c.x + c.w + 1, c.y + 4, 'tree_pink']]) if (get(x, y) === '.') { set(x, y, 'T'); TREES.push([x, y, k]); }
      prop('o_hedgecube', c.x - .5, fy - .05); prop('o_hedgecube', c.x + c.w + .5, fy - .05);
      prop('o_lampball', c.x - .4, fy + 1.6); prop('o_lampball', c.x + c.w + .4, fy + 1.6);
      prop('o_planter', c.x + .9, fy + 2.0, false); prop('o_planter', c.x + c.w - .9, fy + 2.0, false); prop('i_bike', c.x + c.w + .2, fy + .9, false); } }
  // 🐄 the ranch: fence, gate (starts closed; index.js opens/closes it), barns, hay, the pigs' muddy yard and its sign by the road
  { const R = RANCH, rx = x => +(x + R.x0 - 63).toFixed(2);   // rx: the pieces below were measured from a fence at x 63
    for (let y = R.y0; y <= R.y1; y++) for (let x = R.x0; x <= R.x1; x++) { clearTree(x, y); if (!'ws'.includes(get(x, y))) set(x, y, '.'); }
    keep(PROPS, q => !(q.x > R.x0 - .6 && q.x < R.x1 + 1.6 && q.y > R.y0 - .2 && q.y < R.y1 + 1.4));
    for (let y = 65; y <= 70; y++) for (let x = rx(72); x <= rx(78); x++) set(x, y, 'm');
    // the fence (tools/cut_town4.py): rf_h = a post and its rails, laid at even steps from post to post; rf_end closes a run; rf_post = the same fence going away
    const xL = R.x0 + .5, xR = R.x1 + .5, run = (a, b, y) => { const n = Math.ceil((b - a) / 1.47), d = (b - a) / n; for (let i = 0; i < n; i++) prop('rf_h', +(a + .615 + i * d).toFixed(3), y + .95, false); };
    run(xL, xR, R.y0); run(xL, R.gate[0] + .2, R.y1); run(R.gate[1] + .8, xR, R.y1); for (const y of [R.y0, R.y1]) prop('rf_end', xR, y + .95, false);
    for (let y = R.y0 + 1; y < R.y1; y++) for (const x of [xL, xR]) prop('rf_post', x, y + .95, false);
    for (let x = R.x0; x <= R.x1; x++) { set(x, R.y0, 'o'); set(x, R.y1, 'o'); }
    for (let y = R.y0; y <= R.y1; y++) { set(R.x0, y, 'o'); set(R.x1, y, 'o'); }
    PROPS.push({ s: 'rf_gate', x: R.gate[0] + 1.5, y: R.y1 + .95, rg: 3 }, { s: 'rf_open_l', x: R.gate[0] + .45, y: R.y1 + .95, rg: 4 }, { s: 'rf_open_r', x: R.gate[1] + .55, y: R.y1 + .95, rg: 4 });   // rg 3: shown closed, 4: shown open
    STATIONS.push({ id: 'rgate', type: 'rgate', label: 'ประตูฟาร์ม', icon: '🚪', x: R.gate[0] + 1.5, y: R.y1 + .5, r: 1.7, area: 'town' });
    const BARN = { chicken: ['rb_coop', 3], pig: ['rb_sty', 4], cow: ['rb_barn', 4] };   // picture, tiles across
    for (const b of R.barns) { const [s1, w] = BARN[b.k]; prop(s1, b.x, R.y0 + 4.6, false); rect(Math.floor(b.x - w / 2), R.y0 + 1, w, 4, 'o');
      STATIONS.push({ id: 'rbarn_' + b.k, type: 'rbarn', k: b.k, label: b.label, icon: b.icon, x: b.x, y: R.y0 + 5.35, r: 1.4, area: 'town' }); }
    for (const [s1, x, y] of [['rp_eggs', 74.4, 64.2], ['rp_trough', rx(64.9), 67.9], ['rp_bucket', 84.6, 64.8], ['rp_milkcan', 85.4, 64.5], ['rp_hay', R.x1 - 1, 65.4], ['rp_water', R.x1 - 1.1, 68.6], ['wheelbarrow', rx(64.9), 70.4]]) prop(s1, x, y);
    PROPS.push({ s: 'rp_mud', x: rx(75.4), y: 68.6 }); prop('rp_sign', rx(79.4), 73.1, false); Object.assign(PROPS[PROPS.length - 1], { txt: 'ฟาร์ม|ปศุสัตว์', ty: 1.04 });
    // between the barns the haystack and the wind pump; a cabbage and a corn bed behind the front fence
    for (const [s1, x, y, x0, w] of [['d_haystack', 84.3, 63.7, 83, 2], ['d_windpump', 76.3, 64.1, 75, 2], ['d_cabbage', 85.9, 70.85, 85, 2], ['d_corn', 88.8, 70.85, 88, 2]]) { prop(s1, x, y, false); rect(x0, Math.floor(y - .5), w, 1, 'o'); }
    STATIONS.push({ id: 'ranch', type: 'ranch', label: 'สำนักงานฟาร์ม', icon: '🐄', x: rx(70.6), y: 69.9, r: 1.3, area: 'town' }); prop('signpost', rx(70.6), 69.4);
    prop('o_lampball', rx(71.4), 72.6); prop('o_lampball', rx(77.6), 72.6); }
  for (let y = 115; y <= 116; y++) for (let x = 41; x <= 49; x++) { clearTree(x, y); set(x, y, 'k'); }
  for (let y = 107; y <= 114; y++) if (get(43, y) === 'T') { clearTree(43, y); set(43, y, '.'); }   // the park's hedge of trees would hide the game centre's sign
  keep(PROPS, q => !(q.x > 40.5 && q.x < 50 && q.y > 114.6 && q.y < 117.2));
  // 🏬 redrawn straight-front pictures ('<sprite>_f', tools/redo_buildings.py) for the buildings that were drawn at an angle:
  //    only the picture changes; the footprint, door and room were all laid out from the old one above
  for (const b of BUILDINGS) if (ATLAS.sprites[b.sprite + '_f']) b.sprite += '_f';
  for (const st of HOME_STYLES) if (ATLAS.sprites[st[0] + '_f']) st[0] += '_f';   // the home looks players pick from match the houses
  // 📏 the new flat-roof pictures (21 Dec) were drawn at the old sprite's width: their doors came out a third of a player's
  //    height (user 21 Dec: "size them to the characters"). Each grows by b.sc (as far as roads / other buildings allow,
  //    tools/space check), drawn bigger from the centre of its door row; the solid base widens with it and trees / props
  //    standing on the new base go. Door, room and NPC spots stay where they were.
  const BSC = { b_toolshop: 1.8, b_school2: 1.6, b_hospital2: 1.6, b_flower2: 1.8, b_police2: 1.7, b_fire2: 1.65, b_furnshop: 1.65, b_salon: 1.8, b_library: 1.45,
    b_factory: 1.7, b_cafe2: 1.8, b_kitchen: 1.8, b_rider2: 1.7, b_fishstall: 1.8, b_mayorhome: 1.6, b_boutique: 1.4, b_gym1: 1.6, b_pet2: 1.7, b_bakery: 1.45,
    b_showroom: 1.08, b_casino: 1.07,
    b_market2: 1.6, b_tower: 1.5, b_cs1: 1.6, b_cs2: 1.6, b_cs4: 1.6, b_garage: 1.6, b_gas: 1.5, b_condo: 1.5, b_arcade: 1.5, b_photobooth: 1.3, b_fortune: 1.5 };
  const grow = BUILDINGS.filter(b => b.sprite.endsWith('_f') && b.house === undefined && BSC[b.sprite.slice(0, -2)]).map(b => {
    const sp = SPR(b.sprite), k = BSC[b.sprite.slice(0, -2)], front = b.y + b.h, cx = b.x + b.w / 2, H = Math.max(b.h, Math.ceil(sp.h * k * .55));
    let W = b.w + 2 * Math.max(0, Math.ceil((sp.w * k - b.w) / 2 - .25));
    const free = W2 => { for (let y = front - H; y < front; y++) for (let x = cx - W2 / 2; x < cx + W2 / 2; x++) { if (x >= b.x && x < b.x + b.w && y >= b.y) continue; if ('=,wB#'.includes(get(x, y))) return false; } return true; };
    while (W > b.w && !free(W)) W -= 2;
    return { b, sp, k, front, cx, H, W };
  });
  const hit = (p, q) => p.cx - p.W / 2 < q.cx + q.W / 2 && q.cx - q.W / 2 < p.cx + p.W / 2 && p.front - p.H < q.front && q.front - q.H < p.front;
  for (let again = true; again;) { again = false; for (const p of grow) for (const q of grow) if (p !== q && hit(p, q)) { const r = p.W - p.b.w >= q.W - q.b.w ? p : q; if (r.W > r.b.w) { r.W -= 2; again = true; } } }
  for (const { b, sp, k, front, cx, H, W } of grow) {   // two new neighbours share the gap between them
    b.sc = Math.max(1, Math.min(k, (W + .4) / sp.w)); b.x = cx - W / 2; b.w = W; b.y = front - H; b.h = H;
    for (let y = b.y; y < front; y++) for (let x = b.x; x < b.x + W; x++) { keep(TREES, t => !(t[0] === x && t[1] === y)); set(x, y, 'B'); }
    keep(PROPS, q => !(q.x > b.x && q.x < b.x + W && q.y > b.y && q.y <= front + .3));
  }
  // 🥊 the boxing gym that never opened (east park, by the rose arch) is gone, with the flower box beside it: a little rest garden
  //    sits on its lot instead (removed here, last, so every older random layout stays as it was)
  {
    const gb = BUILDINGS.find(b => b.id === 'gym2');
    if (gb) {
      for (let j = gb.y; j < gb.y + gb.h; j++) for (let i = gb.x; i < gb.x + gb.w; i++) if (get(i, j) === 'B') set(i, j, '.');
      for (let j = gb.y + gb.h; j <= gb.y + gb.h + 1; j++) for (let i = gb.x; i < gb.x + gb.w; i++) if (get(i, j) === 'c') set(i, j, '.');
      keep(BUILDINGS, b => b.id !== 'gym2');
      keep(PROPS, q => !(q.s === 'flowerbed' && q.x === 61.5 && q.y === 41.2));
      keep(PROPS, q => !(q.s === 'b_pavilion' && q.x === 66 && q.y === 44)); if (get(66, 43) === 'o') set(66, 43, 'c');   // and the wooden pavilion beside it
      prop('tree_pink', 60.8, 42.6); prop('o_flowerbed', 63, 42.4, false); prop('o_lampball', 59.4, 41.9);
      prop('bench2', 62.6, 44.2, false); prop('o_tulips', 60.6, 44.7, false); prop('o_roses', 64.6, 44.7, false);
    }
  }
}

return { FOOTBALL, PARK_ARCH };
};
