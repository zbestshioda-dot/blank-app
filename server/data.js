'use strict';
// Static game data: maps, stations, items, careers. Tile units everywhere.
//
// The world is one big tile grid split into separate AREAS that never touch:
//   town (the village), housing (houses to buy / rent), the temple, the poison forest,
//   and the building interiors. You travel between maps through gates and doors.
const ATLAS = require('../public/assets/atlas.json');
const SPR = name => { const s = ATLAS.sprites[name]; return { w: s[2] / ATLAS.tile, h: s[3] / ATLAS.tile }; };

const TOWN = { id: 'town', kind: 'map', name: 'ตัวเมือง', x: 0, y: 0, w: 110, h: 90 };
const DIRT = [];   // 🟫 the winding park paths (x, y pairs): still cobble 'c' on the server, the client paints them as dirt (12 Dec)
const HOUSING = { id: 'housing', kind: 'map', name: 'หมู่บ้านจัดสรร', x: 184, y: 0, w: 70, h: 50, gateS: 1 };   // gateS: you come in from the south, the road goes on past its edge (groundChunk in public/maptiles.js)
const PARK = { id: 'park', kind: 'zone', in: 'town', name: 'สวนสนุก', x: 4, y: 95, w: 40, h: 28 };   // a zone of the town now (its south district), walked into from the street   // compact: every ride a short walk from the gate   // added later, in the free space under the farm (nothing older moves)
const FIELD = { id: 'field', kind: 'zone', in: 'town', name: 'สนามฟุตบอล', x: 52, y: 96, w: 30, h: 23 };   // ⚽ the public football ground, where the old farm used to be
// 🐄 the ranch (ฟาร์มปศุสัตว์) on the old temple lawn under the town pond: a white fence all round (x0..x1, y0..y1 are the fence
// lines), a wooden gate in the south fence anyone can open or close, three barns along the back and the animals' yards in front
const RANCH = { x0: 68, y0: 59, x1: 92, y1: 71, gate: [78, 80],
  barns: [{ k: 'chicken', x: 72.5, label: 'เล้าไก่', icon: '🐔' }, { k: 'pig', x: 80, label: 'คอกหมู', icon: '🐷' }, { k: 'cow', x: 88, label: 'โรงวัว', icon: '🐄' }],
  pens: [{ k: 'chicken', n: 8, x0: 69.6, y0: 64.9, x1: 76, y1: 70.3 }, { k: 'pig', n: 4, x0: 77.3, y0: 65.3, x1: 83.8, y1: 70.2 }, { k: 'cow', n: 3, x0: 84.8, y0: 65.4, x1: 90.6, y1: 69 }],
  // rancher work at each barn: feed (energy), wait `sec`, then collect `n` of `item` (+1 every 4 job levels)
  work: { chicken: { item: 'r_egg', n: 4, sec: 60, feed: 'โปรยข้าวโพดให้ไก่', got: 'เก็บไข่' }, pig: { item: 'r_pork', n: 1, sec: 150, feed: 'เทอาหารลงรางให้หมู', got: 'ได้เนื้อหมู' },
    cow: { item: 'r_milk', n: 3, sec: 90, feed: 'ให้หญ้าแห้งวัว', got: 'รีดนมวัว', extra: ['r_beef', 1] } } };   // extra: a second product from the same barn
const TEMPLE = { id: 'temple', kind: 'map', name: 'วัด Lifetown', x: 184, y: 52, w: 60, h: 32, gateS: 1 };   // w 44 = the temple, +16 = the cemetery (ลานสุสาน) east of its wall   // the temple grounds, under the housing estate
// 🎄 limited Christmas items (reindeer, sleigh) and their showcase in the square: until the end of 31 Dec 2569 (Bangkok)
const XMAS_END = Date.parse('2027-01-01T00:00:00+07:00');
const RX0 = 256;                                         // interiors start here
const YX0 = RX0 + 10 * 18 + 4;                           // home yards (one per house) start here: 4 per row
const W = YX0 + 4 * 34, H = 215 + 19 * 18;   // (215 -> 557: big house rooms, 3 per home, 6 per row: 38 homes)   // (215 -> 287: four rows of big house ground floors that grow with the home level)   // (172 -> 215: three rows for the haunted house's copies)
//   // (125 -> 172: room for the floors and yards of houses 13-24)   // rows 90+ : the town's south district (amusement park + football ground)                          // 6 columns of interiors + 4 columns of upstairs floors (house expansions) + the yards

// ---------------------------------------------------------------- grid helpers
// tile codes: . grass  = road  , sidewalk  c cobble path  k plaza bricks  w water  p pier/bridge
//             s sand  m meadow  f soil  B building  T tree  o solid prop  g solid prop on grass (drawn as grass)  # wall  i floor  D door mat  ' ' void
const grid = Array.from({ length: H }, () => Array.from({ length: W }, () => ' '));
const set = (x, y, c) => { if (x >= 0 && y >= 0 && x < W && y < H) grid[y][x] = c; };
const rect = (x, y, w, h, c) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) set(i, j, c); };
const get = (x, y) => (grid[y] || [])[x];
const ellipse = (cx, cy, rx, ry, c) => { for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) if (((x + .5 - cx) / rx) ** 2 + ((y + .5 - cy) / ry) ** 2 <= 1) set(x, y, c); };
function shore(a, c = 's') {   // sand ring around water inside an area
  for (let y = a.y; y < a.y + a.h; y++) for (let x = a.x; x < a.x + a.w; x++) if (get(x, y) === '.' || get(x, y) === 'm') {
    if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => get(x + dx, y + dy) === 'w')) set(x, y, c);
  }
}
function rng(seed) { return () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const rand = rng(20261112), skip = n => { while (n--) rand(); };   // skip = the numbers the old farm map took (gone 23 Dec): every tree and tuft of the other maps keeps its place
for (const a of [TOWN, HOUSING]) rect(a.x, a.y, a.w, a.h, '.');

const BUILDINGS = [], STATIONS = [], PROPS = [];
let CS;   // adds a convenience-store branch (defined with the town)
const prop = (s, x, y, solid = true) => { PROPS.push({ s, x, y }); if (solid) set(Math.floor(x), Math.floor(y - 0.5), solid === 'grass' ? 'g' : 'o'); };
// a straight run of fence pieces from x0 to x1 along row y (bottom edge); solid fences block the grass tiles they stand on
function fenceRow(s, x0, x1, y, solid = true) {
  const w = SPR(s).w, n = Math.max(1, Math.round((x1 - x0) / w));
  // pieces overlap a little when the run is not a whole number of pieces, so it always ends exactly at x1
  const step = n > 1 ? (x1 - x0 - w) / (n - 1) : 0;
  for (let k = 0; k < n; k++) {
    const x = n > 1 ? x0 + k * step : (x0 + x1 - w) / 2;
    PROPS.push({ s, x: x + w / 2, y });
  }
  if (solid) for (let i = Math.floor(x0 + .15); i <= Math.floor(x1 - .15); i++) if ('.mT'.includes(get(i, Math.floor(y - .5)))) set(i, Math.floor(y - .5), 'o');
}
// a building whose door opens onto row `front` (the first walkable row in front of it)
function B(id, sprite, x, front, extra = {}) {
  const sp = SPR(sprite), w = Math.ceil(sp.w - 0.05), h = Math.max(2, Math.round(sp.h - 0.4));
  const b = { id, sprite, x, y: front - h, w, h, ...extra };
  BUILDINGS.push(b); return b;
}
// cobblestone path from a door straight down to a road
function pathDown(b, toY) { const cx = Math.floor(b.x + b.w / 2); for (let y = b.y + b.h; y < toY; y++) for (const x of [cx - 1, cx]) if ('.mT'.includes(get(x, y))) set(x, y, 'c'); }

// ================================================================= TOWN
{
  const T = TOWN;
  rect(102, 0, 8, 125, 'w'); rect(97, 0, 5, 125, 's');               // sea + beach along the east
  ellipse(26, 68, 15, 9, 'w');                                     // the lake
  ellipse(80, 54, 7, 4.5, 'w');                                    // pond in the east park
  // roads (2 lanes) with sidewalks where buildings face them
  rect(2, 31, 40, 2, '='); rect(2, 30, 40, 1, ','); rect(2, 33, 40, 1, ',');          // west main road
  rect(58, 31, 38, 2, '='); rect(58, 30, 36, 1, ','); rect(58, 33, 36, 1, ',');       // east main road
  rect(94, 33, 2, 45, '=');                                                           // coast road south
  rect(50, 76, 46, 2, '=');                                                           // south road
  rect(49, 4, 2, 20, '=');                                                            // north road
  rect(49, 78, 2, 11, '=');                                                           // the main road runs on south, out to the amusement park
  rect(14, 14, 74, 2, '='); rect(14, 13, 74, 1, ',');                                 // north street
  rect(49, 40, 2, 36, '=');                                                           // south avenue
  rect(4, 46, 45, 2, '='); rect(4, 45, 45, 1, ',');                                   // south-west lane
  rect(49, 76, 2, 2, '=');                                                            // corner: avenue -> south road
  rect(14, 16, 74, 1, ','); rect(4, 48, 45, 1, ',');                                   // sidewalks on the far side of the north street and the south-west lane
  rect(2, 14, 12, 2, '='); rect(2, 16, 2, 15, '=');                                   // north street west end joins the main road
  rect(88, 14, 8, 2, '='); rect(94, 16, 2, 15, '=');                                  // north street east end joins the coast road
  // town square
  rect(42, 24, 16, 16, 'k');
  // winding cobble paths through the parks (they make it feel like a village, not a grid)
  const wiggle = (x0, y0, dirs) => { let x = x0, y = y0; for (const [dx, dy, n] of dirs) for (let i = 0; i < n; i++) { if ('.m'.includes(get(x, y))) { DIRT.push(x, y, x + (dy ? 1 : 0), y + (dx ? 1 : 0)); set(x, y, 'c'); set(x + (dy ? 1 : 0), y + (dx ? 1 : 0), get(x + (dy ? 1 : 0), y + (dx ? 1 : 0)) === '.' ? 'c' : get(x + (dy ? 1 : 0), y + (dx ? 1 : 0))); } x += dx; y += dy; } };
  wiggle(58, 37, [[1, 0, 6], [0, 1, 5], [1, 0, 8], [0, 1, 4], [1, 0, 6], [0, 1, 6], [1, 0, 6]]);
  wiggle(26, 48, [[0, 1, 4], [1, 0, 3], [0, 1, 3]]);
  wiggle(88, 34, [[0, 1, 6], [-1, 0, 4], [0, 1, 6]]);
  wiggle(51, 16, [[1, 0, 4], [0, 1, 3], [1, 0, 6], [0, 1, 3]]);
  rect(20, 56, 2, 7, 'p'); rect(31, 56, 2, 7, 'p');                 // lake piers
  rect(96, 60, 13, 2, 'p');                                          // sea pier, the lighthouse at its end (server/townplan.js)
  rect(78, 50, 2, 4, 'p');                                           // east park pond pier, off the dirt path's end (user 20 Dec)
  shore(T);
  rect(94, 60, 2, 2, '=');

  // ---- districts: shopping street by the square (west main road), civic street (north), services lane (south-west),
  // health & business (east main road), the waterfront by the lake. Declaration order is kept: rooms are laid out in this order.
  B('toolshop', 'b_toolshop', 28, 45, { label: 'ร้านอุปกรณ์', icon: '🛠️', st: 'toolshop' });
  B('dealer', 'b_showroom', 35, 45, { label: 'โชว์รูมรถ', icon: '🚗', st: 'dealer' });
  B('school', 'b_school2', 34, 13, { label: 'มหาวิทยาลัย', icon: '🎓', st: 'school' });
  B('bank', 'b_bank2', 43, 13, { label: 'ธนาคาร', icon: '🏦', st: 'bank' });
  // east main road, north side
  B('market', 'b_market2', 60, 30, { label: 'ตลาดกลาง', icon: '🏪', st: 'market', outdoor: true });   // an open stall: trade right at the counter, no interior
  B('hospital', 'b_hospital2', 68, 30, { label: 'โรงพยาบาล', icon: '🏥', st: 'hospital' });
  pathDown(B('office', 'b_tower', 79, 28, { label: 'บริษัท ไทยเทค', icon: '🏢', st: 'office' }), 30);
  B('flower', 'b_flower2', 13, 30, { label: 'ร้านต้นไม้', icon: '🌳', st: 'plantshop', rk: 'plantshop', layout: 'plantshop', late: 3 });   // walk-in plant nursery (its room is laid out last, so no older room moves)
  // north street: the civic street
  B('police', 'b_police2', 18, 13, { label: 'สถานีตำรวจ', icon: '👮', st: 'police' });
  B('fire', 'b_fire2', 26, 13, { label: 'สถานีดับเพลิง', icon: '🚒', deco: true, renov: true });
  B('furnshop', 'b_furnshop', 27, 30, { label: 'ร้านเฟอร์นิเจอร์', icon: '🛋️', st: 'furnshop', late: 2 });   // walk-in showroom (its room is laid out after the convenience stores)
  B('barber', 'b_salon', 35, 30, { label: 'ร้านทำผม', icon: '💈', st: 'barber', late: 2 });   // walk-in salon
  B('inn', 'b_library', 58, 13, { label: 'หอสมุดเมือง', icon: '📚', st: 'library', layout: 'library', late: 6 });   // open again: reading room + the private detective's office (its room is laid out last)
  // south-west lane: services and trade (doors on row 45)
  B('warehouse', 'b_factory', 5, 45, { label: 'โรงประมูล (คลังสินค้า)', icon: '🔨', st: 'warehouse' });
  B('restaurant', 'b_cafe2', 20, 30, { label: 'ร้านอาหาร', icon: '🍜', st: 'restaurant' });
  B('kitchen', 'b_kitchen', 13, 45, { label: 'ครัวใหญ่', icon: '🍳', st: 'kitchen' });
  B('rider', 'b_rider2', 20, 45, { label: 'ศูนย์ไรเดอร์', icon: '🛵', st: 'rider' });
  B('fishstall', 'b_fishstall', 24, 55, { label: 'ร้านขายปลา', icon: '🐟', deco: true });      // the club's fish counter         // the fishing club's hut by the lake
  B('mayorhome', 'b_mayorhome', 7, 56, { label: 'บ้านพักนายกเมือง', icon: '🏛️', st: 'mayorhome', stype: 'mayordesk', layout: 'mayorhome', late: 13 });   // 🏛️ the elected mayor's residence on the lawn by the lake piers (user-picked spot)
  B('fashion', 'b_boutique', 6, 30, { label: 'ร้านแฟชั่น', icon: '👕', st: 'fashion' });
  // 🎰 the casino: the landmark at the head of the town square (north side, east of the north road); its door opens onto the square
  B('casino', 'b_casino', 52, 24, { label: 'คาสิโน Lifetown', icon: '🎰', st: 'casino', layout: 'casino', late: 4 });

  // villagers' homes scattered around town (scenery) so it reads as a lived-in village
  const HS = ['h_cottage1', 'h_gable_red', 'h_cottage3', 'h_cottage2', 'h_gable_blue', 'h_cottage4'];
  [[54, 76], [61, 75], [68, 76], [76, 75], [83, 76], [3, 13], [8, 12], [12, 85], [20, 85], [30, 85], [70, 85], [80, 85]].forEach(([x, f], i) => {
    if (i === 5 || i === 6) return;                     // the two homes in the north-west corner made way for pet shop branch 2
    if (i === 2 || i === 3) return;                     // the two homes before the temple made way for its forecourt
    const b = B('vh' + i, HS[i % 6], x, f, { label: '', icon: '🏡', deco: true });
    pathDown(b, f + 1);
    prop(i % 2 ? 'flowerbox' : 'hedge', x + (i % 2 ? 4.5 : -0.8), f + .02, false);
  });
  rect(52, 85, 40, 2, 'c'); rect(8, 85, 30, 2, 'c'); rect(37, 78, 2, 9, 'c'); rect(38, 78, 12, 2, 'c'); rect(60, 78, 2, 7, 'c');
  // empty lots kept for careers added later
  // 24-hour convenience stores: four branches, each with its own look and its own interior (rooms laid out after all older rooms: late)
  CS = (id, spr, x, front, name, extra = {}) => B(id, spr, x, front, { label: `ร้านสะดวกซื้อ 24 ชม. · ${name}`, icon: '🏪', st: id, stype: 'cstore', rk: 'cstore', layout: id, late: true, ...extra });
  CS('cstore', 'b_cs1', 72, 13, 'สาขาถนนเหนือ');
  // สาขาหัวมุม (cstore2) closed: น้องภูมิ moved to the bakery; its room slot stays reserved below so other rooms keep their place
  CS('cstore3', 'b_cs2', 42, 45, 'สาขาซอยใต้');
  prop('o_potflower', 42.5, 45.7, false); prop('o_potflower', 48.5, 45.7, false);   // storefront dressing (walk-through)
  B('garage', 'b_garage', 80, 13, { label: 'อู่ทำสีรถช่างเปี๊ยก', icon: '🎨', st: 'paintshop', stype: 'garage', layout: 'garage', late: 12 });   // 🎨 car paint (server/vpaint.js) on the north street: a walk-in workshop, its room after the jail so every older room keeps its slot
  B('gas', 'b_gas', 65, 13, { label: 'ปั๊มน้ำมัน', icon: '⛽', deco: true });   // scenery (no vehicles in the game)

  // town square (the first thing a new player sees): a paved cross of walkways meeting at the fountain, four fenced
  // garden lawns in the corners (white picket fence on the outside, flowering hedges facing the plaza), shade trees,
  // lamps at the plaza corners, benches facing the fountain
  prop('o_fountain', 50, 33.6);
  rect(48, 32, 4, 2, 'o');
  for (const [x0, y0, h] of [[42, 24, 5], [53, 24, 5], [42, 36, 4], [53, 36, 4]]) rect(x0, y0, 5, h, '.');   // the four lawns
  fenceRow('fence_white', 42, 47, 24.95);                                                     // picket fence along the outer edges (the north-east one made way for the casino's forecourt)
  rect(52, 24, 6, 2, 'k');                                                                     // 🎰 paved forecourt from the casino door into the square
  rect(54, 27, 3, 1, 'g');  // daily wealth statues behind seatbNE, keep the casino approach clear
  prop('cz_rope', 54.3, 25.9, false); prop('cz_rope', 57.7, 25.9, false);
  fenceRow('fence_white', 42, 47, 39.95); fenceRow('fence_white', 53, 58, 39.95);
  fenceRow('hedge_flower', 42, 47, 28.95); fenceRow('hedge_flower', 53, 58, 28.95);          // flowering hedges facing the plaza
  fenceRow('hedge_flower', 42, 47, 36.95); fenceRow('hedge_flower', 53, 58, 36.95);
  for (const x of [46.4, 53.6]) { prop('o_hedgecube', x, 26.95); prop('o_hedgecube', x, 27.95); prop('o_hedgecube', x, 38.95); }   // hedge posts down the walkway side
  for (const x of [42.5, 57.5]) { if (x < 50) { prop('bush', x, 26.4); prop('bush2', x, 27.95); } prop('bush2', x, 38.95); }   /* right pair gone: room for the plaza statues */                         // bushes along the street side
  prop('tree_pink', 44.5, 27.6); prop('tree_oak', 46.5, 22.6);                                 // shade trees: the north-east one moved out of the casino doorway to the roadside north-west of the square
  prop('o_roses', 43.6, 25.95, false); prop('o_tulips', 45.4, 25.95, false);   // (the north-east pair went with the old fence: the casino forecourt is there now)
  if (Date.now() < XMAS_END) {   // 🎄 the Christmas showcase on the sidewalk east of the square, in place of a flower bed (the client stops drawing it after XMAS_END)
    const put = (s, x, y, sc, solid) => { PROPS.push({ s, x, y, sc, until: XMAS_END }); if (solid) set(Math.floor(x), Math.floor(y - .5), 'o'); };
    put('i_gift2', 60.0, 35.3, .8); put('i_gift1', 61.9, 35.4, .85); put('w_sleigh_s', 60.9, 36.0, .85, true); set(60, 35, 'o'); set(61, 35, 'o');   // the flower bed at (60.5, 36) steps aside (its row skips taken spots)
    STATIONS.push({ id: 'xmas_show', type: 'xmasshow', label: 'ของรุ่นจำกัดคริสต์มาส', icon: '🎄', x: 60.6, y: 36.7, r: 1.9, area: 'town', until: XMAS_END });
  }
  prop('o_flowerbed', 44.6, 38.6);
  prop('o_flowerbed', 55.4, 38.6);                           // flower beds in the south lawns
  if (Date.now() >= XMAS_END) prop('o_topiary', 46.4, 37.95, false); prop('o_topiary', 53.6, 37.95, false);
  // the plaza: lamps at its four corners, benches facing the fountain, planters at the walkway mouths
  for (const [x, y] of [[47.3, 29.95], [52.7, 29.95], [47.3, 35.95], [52.7, 35.95]]) prop('o_lamp', x, y);
  // benches sit against the lawn hedges on both sides, off the walkways (the first keeps its old id: quests and the map point at it)
  for (const [id, x, y, s] of [['seatb43.6', 44.6, 29.95, 'o_bench'], ['seatbNE', 55.4, 29.95, 'o_bench'], ['seatbSW', 44.6, 35.95, 'o_stonebench'], ['seatbSE', 55.4, 35.95, 'o_stonebench']]) {
    prop(s, x, y, false); STATIONS.push({ id, type: 'seat', label: 'ม้านั่ง', icon: '🪑', x, y: y - .25, r: 1.1, area: 'town' });
  }
  prop('o_lplanter', 47.4, 31.4, false); prop('o_lplanter', 52.6, 31.4, false);   // walk-through: players kept getting stuck on them
 prop('o_bin_green', 42.6, 34.95);
  prop('o_noticeboard', 47.9, 25.6);
  prop('o_noticeboard', 42.6, 31);   // 📋 the daily request board (solid)
  STATIONS.push({ id: 'bboard', type: 'bboard', label: 'กระดานคำขอประจำวัน', icon: '📋', x: 42.6, y: 31.8, r: 1.4, area: 'town' });
  STATIONS.push({ id: 'square', type: 'square', label: 'ศาลาประชาคม', icon: '📋', x: 47.9, y: 26.4, r: 1.4, area: 'town' });
  prop('o_bin', 41.4, 12.2);   // the barber shop stands where a barrel and a crate used to be
  // street furniture
  for (let x = 6; x < 40; x += 9) prop('o_lamp', x + .5, 34.95, 'grass');   // street lamps stand on the verge behind the sidewalk, clear of the road and the footpath
  // street trees on the grass verge behind the sidewalk, between the lamps
  const verge = (y, x0, x1) => { for (let x = x0; x < x1; x += 9) if (get(x, y) === '.' && get(x, y - 1) !== '=' && !BUILDINGS.some(b => x >= b.x - 1 && x <= b.x + b.w && y >= b.y - 1 && y <= b.y + b.h + 1)) prop(['tree2', 'tree3', 'tree4', 'tree'][(x >> 3) % 4], x + .5, y + .95); };
  verge(35, 9, 40); verge(35, 65, 92); verge(18, 20, 46); verge(18, 56, 86); verge(50, 10, 46);
  for (let x = 62; x < 92; x += 9) prop('o_lamp', x === 89 ? 90.6 : x + .5, 34.95, 'grass');
  for (const x of [16, 25, 34, 61, 70, 79, 88]) prop('o_lampball', x, 17.95, 'grass');   // between the verge trees so their crowns don't hide them
 
  for (const [x, y] of [[48.4, 13.95], [51.6, 13.95], [51.6, 16.95], [96.4, 30.95], [92.6, 33.95], [51.6, 75.0], [48.6, 78.95]]) prop('trafficlight', x, y); prop('postbox', 10, 33.95);
  prop('o_phonebooth', 42.7, 23.9); prop('i_bin_blue', 33.8, 29.95); prop('o_bin_green', 75, 33.95); prop('o_bin', 12.2, 33.95);   // phone booth moved from the casino's spot to the square's north-west corner
  // (no parked cars: real traffic drives the roads now)
  // parks, the lake and the beach
  prop('flowerbed', 61.5, 41.2, false); prop('flowerbed2', 70.5, 45.2, false); prop('flowerbox', 59.6, 47.5); prop('bench2', 80.5, 41.2, false); prop('flowerbed', 87.6, 47.2, false);
  prop('b_pavilion', 66, 44);
  // the east park: a rose arch over the path in, a fountain lawn, statues, lanterns by the pond, a playground and café tables by the fruit stall
  prop('o_rosearch', 65, 39.95, false); prop('o_rosearch', 85, 43.95, false);
  prop('o_fountain2', 59, 53.9); rect(58, 52, 3, 2, 'o'); prop('o_topiary', 56.4, 54); prop('o_topiary', 61.6, 54); prop('o_bench', 59, 56.9, false);
  prop('o_birdstatue', 70, 48.9); prop('o_catstatue', 75.7, 49.1); prop('o_lantern', 72.4, 50.9); prop('o_lantern', 87.6, 50.9); prop('o_lantern', 75, 59.9);
  prop('o_slide', 76, 63.9); rect(75, 63, 3, 1, 'o'); prop('o_hedgering', 79.6, 63.9); prop('o_topiary', 79.6, 63.2, false); prop('o_stonebench', 72.4, 63.9, false); prop('o_lampball', 74, 62.4); prop('o_potflower', 70.8, 63.8);
  prop('o_parasol', 69, 41.3); prop('o_parasol2', 79, 41.3); prop('o_pergola', 89, 44.95, false); prop('o_woodtable', 89, 44.5);
  prop('o_planter', 54, 40.9, false); prop('bench', 72, 47, false); prop('bench2', 86, 59.3, false); prop('pond', 64, 60.2);
  // the beach: umbrellas with loungers, palms, rocks at the waterline, a lifebuoy stand by the pier
  for (const [y, k] of [[20, 0], [27, 1], [35, 0], [44, 1], [55, 0], [67, 1], [74, 0], [83, 1]]) { prop(k ? 'parasol2' : 'parasol', 99.2, y); prop('deckchair', 98.3, y + 1.6); }
  for (const y of [16, 31, 49, 64, 79, 87]) prop(y % 2 ? 'palm_small' : 'palm', 98.2, y);
  for (const y of [24, 41, 58, 71, 85]) prop('rock', 100.8, y);
  prop('i_ball', 100.2, 37.6, false); prop('i_lantern', 96.6, 61.2, false); prop('bench2', 98.6, 59.2, false);
  prop('parasol', 99, 30); prop('parasol2', 99, 40); prop('deckchair', 98.6, 46); prop('deckchair', 99.8, 46); prop('palm', 98.7, 22); prop('palm_small', 98.5, 52); prop('palm', 99, 70);
  prop('foodtruck', 89, 74.6); for (let x = 87; x <= 90; x++) for (const y of [73, 74]) if (get(x, y) === '.') set(x, y, ',');   // food truck parked on a paved lay-by off the pavement, not on the lawn
  prop('o_flowercart', 18.5, 29.95, false);
  prop('crate', 20.6, 55.5); prop('barrel', 29.5, 55.5);   // the kiosk was removed: the fish stall stands in its place
  prop('cartstall', 41, 55);

  // where the gates and fishing spots are
  // 🗝️ the treasure cave on the lawn by the workshop (placeholder rocks + chest until the cave art comes)
  prop('o_cave', 39.5, 19.5, false); for (const x of [38, 39, 40]) for (const y of [17, 18]) set(x, y, 'o');   // the rocky hill is solid, the doorway's step is not
  STATIONS.push({ id: 'cave', type: 'dg', label: 'ถ้ำสมบัติ', icon: '🗝️', x: 39.5, y: 20.1, r: 1.8, area: 'town' });
  // 💒 the wedding arch on the temple's east lawn (rings, proposals, the ceremony)
  prop('o_wedarch', 222.5, 75.2, false);
  STATIONS.push({ id: 'wedding', type: 'wed', label: 'ซุ้มแต่งงาน', icon: '💒', x: 222.5, y: 76.1, r: 2.6, area: 'temple' });
  // 🔨 the crafting workshop: an open-air workbench on the lawn across the road from the bank (picked by the owner) (craft-only furniture, see CRAFTS)
  prop('x_workbench', 44.5, 19.6); prop('x_toolbox', 42.4, 19.5, false);
  STATIONS.push({ id: 'workshop', type: 'craft', label: 'โรงช่างคราฟ', icon: '🔨', x: 43.6, y: 19.9, r: 1.5, area: 'town' });
  STATIONS.push({ id: 'wish', type: 'wish', label: 'โยนเหรียญ 10 LC', icon: '⛲', x: 50, y: 34.7, r: 1.4, area: 'town' });
  // five little signs in corners nobody walks to
  [[67, 25.3], [1.6, 38.5], [1.6, 87.6], [92.5, 1.6], [98, 88]].forEach(([x, y], n) => { prop('signpost', x, y - .15, false); STATIONS.push({ id: 'secret' + n, type: 'secret', n, label: 'ป้ายเล็กๆ', icon: '🪧', x, y: y + .1, r: .9, area: 'town' }); });
  STATIONS.push({ id: 'fishclub', type: 'fishclub', label: 'สมาคมประมง · ร้านขายปลา', icon: '🎣', x: 26.5, y: 55.4, r: 1.6, area: 'town' });
  // 🏍️ Win Motorsai & 🚌 Bus 99 Fast Travel stops around town
  const TRANSIT_STOPS = [
    { id: 'win_square',  kind: 'win', fee: 10, label: 'วินมอไซค์ · จัตุรัสกลางเมือง', icon: '🏍️', x: 44.9, y: 23.4 },
    { id: 'win_lake',    kind: 'win', fee: 10, label: 'วินมอไซค์ · สมาคมประมง/ทะเลสาบ', icon: '🏍️', x: 18.5, y: 52.4 },
    { id: 'bus_market',  kind: 'bus', fee: 5,  label: 'ป้ายรถเมล์ 99 · ตลาดกลาง', icon: '🚌', x: 60.0, y: 30.4 },
    { id: 'bus_temple',  kind: 'bus', fee: 5,  label: 'ป้ายรถเมล์ 99 · หน้าวัด', icon: '🚌', x: 54.4, y: 70.3 },
    { id: 'bus_housing', kind: 'bus', fee: 5,  label: 'ป้ายรถเมล์ 99 · ทางเข้าหมู่บ้าน', icon: '🚌', x: 47.0, y: 2.0 },
    { id: 'bus_park',    kind: 'bus', fee: 5,  label: 'ป้ายรถเมล์ 99 · หน้าสวนสนุก', icon: '🚌', x: 34.0, y: 93.4 },   // added 6 Dec, by the north gate of the amusement park
    { id: 'win_village', kind: 'win', fee: 10, label: 'วินมอไซค์ · ในหมู่บ้าน', icon: '🏍️', x: HOUSING.x + 6, y: 26, area: 'housing' },
  ];
  for (const ts of TRANSIT_STOPS) STATIONS.push({ area: 'town', ...ts, type: 'transit', r: 1.9 });

  STATIONS.push({ id: 'pier_l1', type: 'fishspot', pool: 'lake', label: 'ท่าตกปลา (ทะเลสาบ)', icon: '🎣', x: 21, y: 62.2, r: 1.8, area: 'town' });
  STATIONS.push({ id: 'pier_l2', type: 'fishspot', pool: 'lake', label: 'ท่าตกปลา (ทะเลสาบ)', icon: '🎣', x: 32, y: 62.2, r: 1.8, area: 'town' });
  STATIONS.push({ id: 'pier_s1', type: 'fishspot', pool: 'sea', label: 'สะพานปลา (ทะเล)', icon: '🎣', x: 105, y: 61, r: 1.8, area: 'town' });
  STATIONS.push({ id: 'pier_s2', type: 'fishspot', pool: 'sea', label: 'ริมหาด (ทะเล)', icon: '🎣', x: 101.2, y: 38, r: 1.6, area: 'town' });
  STATIONS.push({ id: 'pier_p', type: 'fishspot', pool: 'lake', label: 'บ่อตกปลา', icon: '🎣', x: 80, y: 49.2, r: 1.6, area: 'town' });
  STATIONS.push({ id: 'guide', type: 'guide', label: 'จุดแนะนำเมือง', icon: '💁', x: 53.4, y: 30.95, r: 1.4, area: 'town' });   // the town guide by the fountain (talking is all on the client)
  STATIONS.push({ id: 'gate_housing', type: 'gate', to: 'housing_in', label: 'ไปหมู่บ้านจัดสรร', icon: '🏘️', x: 50, y: 2.6, r: 1.6, area: 'town' });
  prop('signpost', 52.8, 7.4);
  STATIONS.push({ id: 'note_housing', type: 'note', label: 'ป้ายบอกทาง', icon: '🪧', x: 52.8, y: 7.55, r: .9, area: 'town', text: '⬆️ ทางนี้ไปหมู่บ้านจัดสรร 🏘️ ยินดีต้อนรับจ้า' });   // looks like the secret signs, so it reads too
  // the town wall along the north edge, with the wooden town gate standing open over the road to the housing estate
  fenceRow('wall_stone', 1, 47.27, 5.95); fenceRow('wall_stone', 52.73, 97, 5.95);
  prop('gate_wood_l', 48.13, 5.95); prop('gate_wood_r', 51.87, 5.95);
}

// ================================================================= HOUSING (houses to buy / rent)
const HOUSE_SPRITES = ['h_cottage1', 'h_gable_red', 'h_cottage3', 'h_cottage2', 'h_gable_blue', 'h_cottage4'];
const HOUSE_PRICES = [], HOUSE_RENT = [];
// homes belong to players, not to the plots: buy one from the estate agent and it stands on a free plot of the village
// while you are online (the village is made of the homes of whoever is around). Tiers decide the starting floors / yard.
const HOME_TIERS = [
  { name: 'บ้านเล็ก', icon: '🏠', price: 0, floors: 0, zones: 0, desc: 'แจกฟรีทุกคน: บ้านชั้นเดียว มีเตียง สวนหน้าบ้าน แปลงผัก 2 แปลง · ต่อเติมทีหลังได้' },   // free since 2 Dec (server/freehome.js)
  { name: 'บ้านกลาง', icon: '🏡', price: 65000, floors: 1, zones: 1, desc: 'บ้าน 2 ชั้น + ขยายสวนให้แล้ว 1 โซน' },
  { name: 'บ้านใหญ่', icon: '🏘️', price: 160000, floors: 2, zones: 2, desc: 'บ้าน 3 ชั้นเต็ม + ขยายสวนให้แล้ว 2 โซน' },
];
// house interiors: floor and wallpaper styles bought at the furniture shop, chosen per storey in the home menu (the first of each is free)
const HOME_FLOORS = {
  fl_wood: { name: 'พื้นไม้สัก', price: 0 }, fl_beige: { name: 'กระเบื้องครีม', price: 2500 }, fl_white: { name: 'กระเบื้องขาว', price: 2500 }, fl_tatami: { name: 'เสื่อทาทามิ', price: 3500 },
  fl_mint: { name: 'กระเบื้องมิ้นท์', price: 3500 }, fl_checker: { name: 'ลายหมากรุก', price: 4500 }, fl_bluecheck: { name: 'ตารางฟ้า', price: 4500 }, fl_carpet_blue: { name: 'พรมน้ำเงิน', price: 6000 },
  fl_stone: { name: 'หินธรรมชาติ', price: 7000 }, fl_concrete: { name: 'ปูนขัดมันลอฟท์', price: 7000 }, fl_marble: { name: 'หินอ่อนหรู', price: 15000 },
  fl_oak: { name: 'ไม้โอ๊กอ่อน', price: 4000 }, fl_yellow: { name: 'กระเบื้องเหลือง', price: 4000 }, fl_pinkcheck: { name: 'ตารางชมพูหวาน', price: 5000 }, fl_terracotta: { name: 'กระเบื้องดินเผา', price: 5000 },
  fl_diamond: { name: 'ข้าวหลามตัดขาวดำ', price: 6000 }, fl_herring: { name: 'ปาร์เก้ก้างปลา', price: 8000 }, fl_walnut: { name: 'ไม้วอลนัทเข้ม', price: 8000 }, fl_teak: { name: 'ไม้แดงขัดเงา', price: 9000 },
  fl_slate: { name: 'หินกาบเทา', price: 9000 }, fl_casino: { name: 'พรมแดงลายทอง', price: 12000 }, fl_neon: { name: 'พรมนีออนกลางคืน', price: 12000 } };
const HOME_WALLS = {
  cream: { name: 'ครีมอบอุ่น', c: '#ecd2b2', price: 0 }, white: { name: 'ขาวมินิมอล', c: '#f1efe9', price: 1500 }, pink: { name: 'ชมพูพาสเทล', c: '#f6d6e4', price: 2500 },
  sky: { name: 'ฟ้าสดใส', c: '#c9def0', price: 2500 }, mint: { name: 'เขียวมิ้นท์', c: '#cfe8d8', price: 2500 }, lemon: { name: 'เหลืองมะนาว', c: '#f6ecb0', price: 2500 },
  lilac: { name: 'ม่วงลาเวนเดอร์', c: '#ddd0ee', price: 3000 }, sage: { name: 'เขียวเสจ', c: '#b9c9a4', price: 3000 }, plank: { name: 'ไม้ระแนง', c: '#a87a52', price: 5000, pat: 'plank' },
  brick: { name: 'อิฐแดงลอฟท์', c: '#b5654a', price: 5000, pat: 'brick' }, navy: { name: 'กรมท่าหรู', c: '#3c4a6b', price: 6000 }, gold: { name: 'ทองหรูหรา', c: '#e2c37a', price: 15000, pat: 'damask' } };
// 🏡 home upgrade levels (tools/add_house_up.py): price = cost to reach that level; everyone starts in the cabin
const HOME_LV = [['กระท่อมไม้ซุง', 0], ['บ้านไม้มีระเบียง', 15000], ['บ้านทิวดอร์หลังคาส้ม', 35000], ['บ้านหินหลังคากรมท่า', 70000], ['คฤหาสน์หอนาฬิกา', 120000],
  ['บ้านวิกตอเรียนอิฐแดง', 200000], ['วิลล่าเมดิเตอร์เรเนียน', 320000], ['ชาโตว์หลังคาฟ้า', 500000], ['ปราสาทหอระฆัง', 800000], ['พระราชวังคริสตัล', 1200000]]
  .map(([name, price], i) => ({ spr: 'hu_' + (i + 1), name, price }));
const HOME_STYLES = [['h_cottage1', 'กระท่อมไม้'], ['h_gable_red', 'หลังคาจั่วแดง'], ['h_cottage3', 'บ้านสวนอิฐ'], ['h_cottage2', 'บ้านหลังคาเขียว'], ['h_gable_blue', 'หลังคาจั่วฟ้า'], ['h_cottage4', 'บ้านพาสเทล']];
{
  const X = HOUSING.x;
  rect(X + 2, 21, 64, 2, '='); rect(X + 2, 20, 64, 1, ',');
  rect(X + 6, 38, 58, 2, '='); rect(X + 6, 37, 58, 1, ',');
  rect(X + 6, 23, 2, 15, '='); rect(X + 62, 23, 2, 15, '=');
  ellipse(X + 35, 45, 8, 3, 'w'); shore(HOUSING);
  rect(X + 26, 25, 18, 7, 'k');
  for (let i = 0; i < 12; i++) {
    const row = i < 6 ? 0 : 1, col = i % 6;
    const front = row ? 37 : 20, x = X + 10 + col * 9 + (row ? 1 : 0);
    const price = Math.round((28000 + (i % 6) * 7000 + row * 10000) / 1000) * 1000;
    HOUSE_PRICES.push(price); HOUSE_RENT.push(Math.round(price / 160 / 10) * 10);   // a day's rent ≈ a third of a day's starting wage
    B('house' + i, HOUSE_SPRITES[(i + row) % 6], x, front, { label: 'บ้าน', icon: '🏠', st: 'house' + i, house: i, area: 'housing' });
    prop(i % 2 ? 'hedge_flower' : 'hedge', x - 1, front - .1, false);
    if (i % 3 === 0) prop('postbox', x + 5.3, front + .05);
  }
  prop('o_fountain', X + 35, 30.4); rect(X + 33, 29, 4, 2, 'o');
  prop('o_bench', X + 29, 27, false); prop('o_bench', X + 41, 27, false); prop('o_tulips', X + 31.6, 26.9); prop('o_tulips', X + 38.4, 26.9); prop('o_lampball', X + 27, 26.9); prop('o_lampball', X + 43, 26.9); prop('tree_pink', X + 27.5, 31.6); prop('tree_pink', X + 42.5, 31.6);
  CS('cstore4', 'b_cs4', X + 2, 20, 'สาขาหมู่บ้าน', { area: 'housing' });
  prop('kiosk', X + 3.5, 30); STATIONS.push({ id: 'estate', type: 'estate', label: 'สำนักงานอสังหาฯ', icon: '🏡', x: X + 3.5, y: 30.7, r: 1.5, area: 'housing' });
  STATIONS.push({ id: 'gate_town_h', type: 'gate', to: 'town_from_housing', label: 'กลับเข้าเมือง', icon: '🏙️', x: X + 3, y: 22, r: 1.6, area: 'housing' });
  fenceRow('fence_white', X + 8, X + 62, 16.95); fenceRow('fence_white', X + 9, X + 62, 33.95);   // back gardens
  for (const y of [24.95, 32.95]) { fenceRow('fence_iron', X + 25, X + 33.3, y); fenceRow('fence_iron', X + 36.7, X + 45, y); prop('gate_iron', X + 33.8, y, false); prop('gate_iron', X + 36.2, y, false); }
  for (let y = 25; y <= 32; y++) { prop('fence_post', X + 25.4, y + .95); prop('fence_post', X + 44.6, y + .95); }
  for (const [x, y] of [[X + 15, 45], [X + 55, 45]]) STATIONS.push({ id: 'seat_h' + x, type: 'seat', label: 'ม้านั่งในสวน', icon: '🪑', x, y: y - .25, r: 1.1, area: 'housing' }), prop('o_bench', x, y, false);
}

// where gates drop you
const GATES = {
  housing_in: { x: HOUSING.x + 5, y: 22 }, town_from_housing: { x: 50, y: 6 },
};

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

// ================================================================= interiors
// Every enterable building has a room. Furniture is real: solid pieces block movement
// (on the server too). Layout entries: [sprite, x, y(bottom), solid?] relative to the room.
// 🏋️ gym machines (per real second while working out). cap: +1 to the energy ceiling every `cap` seconds, up to 100 + max.
// The extra ceiling fades back to 100 when you stop training (index.js gymDecay)
const GYM = {
  tread: { name: 'ลู่วิ่ง', icon: '🏃', energy: -.25, health: .06, happy: .02, cap: 40, max: 15, desc: 'วิ่งเพิ่มเพดานพลังงานถึง 115 + สุขภาพ' },
  bike:  { name: 'จักรยานออกกำลัง', icon: '🚴', energy: -.18, health: .03, happy: .02, cap: 30, max: 60, desc: 'ปั่นเพิ่มเพดานพลังงานได้สูงสุด 160' },
  bench: { name: 'ม้านั่งยกน้ำหนัก', icon: '🏋️', energy: -.3, health: .14, happy: .04, desc: 'ยกเวทเพิ่มสุขภาพเร็ว (ไม่เพิ่มเพดาน)' },
  yoga:  { name: 'เสื่อโยคะ', icon: '🧘', energy: .12, health: .03, happy: .12, desc: 'โยคะผ่อนคลาย ฟื้นพลังงานและความสุข' },
};
// 🎟️ Town Pass: one season per Thai calendar month. 1 point per minute of real play; every `pts` points = 1 tier.
// outfit: { '2026-12': '<outfit id>' } = the premium tier-30 outfit of that month (missing → 💎200 instead)
const PASS = { from: Date.parse('2026-12-01T00:00:00+07:00'), thb: 59, tiers: 30, pts: 40, refund: 200, ofGems: 200, outfit: { '2026-12': 'passdec' },
  free: Array.from({ length: 30 }, (_, i) => { const t = i + 1; return t % 10 === 0 ? { eggs: 1 } : t % 5 === 0 ? { gems: 5 } : { money: 500 * Math.ceil(t / 3) }; }),
  prem: Array.from({ length: 30 }, (_, i) => { const t = i + 1; return t === 30 ? { outfit: 1, gems: 100 } : t % 10 === 0 ? { eggs: 2, gems: 20 } : t % 5 === 0 ? { gems: 30 } : t % 2 ? { gems: 10 } : { money: 3000 * Math.ceil(t / 5) }; }) };
const GYM_PASS = { price: 150, hours: 24 };   // 🎫 day pass: bought on the first machine you step on, good for 24 real hours
const GYM_SPR = { x_treadmill: 'tread', x_ebike: 'bike', x_wbench: 'bench', x_yoga: 'yoga' };
const GYM_GRACE = 2 * 3600e3, GYM_FADE = 20 * 60e3;   // the extra ceiling holds 2 hours after the last workout, then loses 1 every 20 minutes back to 100
const ROOM_SIZE = { mayorhome: [16, 11], gym: [16, 12], condo: [16, 12], condounit: [16, 11], inn: [16, 12], office: [16, 12], hospital: [16, 11], house: [14, 10], casino: [16, 12], arcade: [16, 12], bar: [16, 12] };
const SOFT = /rug|window|pictures|clock|welcome|bed|chair|beanbag|curtains|picture/;
const LAYOUT = {
  // 🎨 Piak's paint garage (14x10, art: tools/add_garage.py): spray-can shelf, tyre rack, the neon counter (paint here), tool chest and
  // compressor along the back; a car up on the two-post lift, the engine bench and paint tins in front
  // 🏛️ the mayor's residence: desk between the flags at the top, lounge on the right, reception + meeting table on the left, a red carpet from the door between two pillars
  mayorhome: [['mh_portrait', 4.2, 1.85, false], ['mh_map', 12.0, 1.85, false], ['mh_clock', 1.6, 3.3], ['mh_podium', 3.0, 3.5], ['mh_flag', 5.7, 3.6], ['mh_chair', 8, 3.0],
    ['mh_desk', 8, 4.1], ['mh_flag', 10.3, 3.6], ['mh_shelf', 12.2, 3.3], ['mh_safe', 14.2, 3.4], ['mh_reception', 3.3, 6.3], ['mh_sofa', 12.3, 6.4], ['mh_tea', 12.3, 7.7],
    ['mh_meet', 3.3, 8.9], ['mh_carpet', 8, 9.1, false], ['mh_pillar', 5.9, 9.7], ['mh_pillar', 10.1, 9.7], ['mh_box', 11.1, 9.6], ['mh_palm', 12.7, 9.8], ['mh_lamp', 14.4, 9.7]],
  garage: [['gr_spray', 1.7, 2.8], ['gr_tires', 3.5, 2.9], ['gr_neon', 7, 2.2], ['gr_chest', 10.2, 2.7], ['gr_compressor', 12.3, 3.3],
    ['gr_lift', 3.4, 7.3], ['w_sedan_s', 5.2, 6.5, false], ['gr_lift', 7.0, 7.3], ['gr_bench', 11.4, 6.9], ['gr_buckets', 9.4, 8.6, false], ['gr_buckets', 1.6, 8.6, false]],
  // 🏋️ gym (16x12): lockers, mirrors, clock and water along the back wall; treadmills and bikes in the front row, weight benches
  // and yoga mats behind; the machines are not solid (players stand on them to work out, see GYM)
  gym: [['x_lockers', 1.9, 2.8], ['x_mirror', 4.2, 2.6, false], ['x_mirror', 5.4, 2.6, false], ['x_wclock', 8, 1.0, false], ['x_mirror', 10.6, 2.6, false], ['x_mirror', 11.8, 2.6, false],
    ['f_water', 14.4, 2.6], ['x_treadmill', 3.0, 5.8, false], ['x_treadmill', 5.6, 5.8, false], ['x_ebike', 10.4, 5.8, false], ['x_ebike', 13.0, 5.8, false],
    ['x_wbench', 3.0, 8.9, false], ['x_wbench', 5.6, 8.9, false], ['x_yoga', 10.4, 8.9, false], ['x_yoga', 13.0, 8.9, false], ['x_plant', 1.5, 11.0], ['x_plant', 14.5, 11.0]],
  // 🏢 condo lobby (16x12): mailboxes, the reception counter and a notice board along the back wall, two lifts and the parcel
  // shelf on the right behind the key-card gates, a lounge (sofa, rug, lamp, plant) on the left, a water dispenser, plants by the door
  condo: [['cl_mail', 1.9, 2.5], ['cl_counter', 4.7, 2.75], ['cl_board', 7.6, 1.5, false], ['cl_elev', 10.4, 2.35], ['cl_elev', 12.3, 2.35], ['cl_parcel', 14.05, 2.65],
    ['cl_gate', 11.35, 5.3, false], ['cs_rug_loft', 3.6, 9.5, false], ['cl_sofa', 3.6, 7.7], ['cl_table', 3.6, 9.1, false], ['cl_lamp', 1.5, 7.6], ['x_plant', 6.0, 7.7],
    ['cl_water', 14.3, 7.9], ['x_plant', 5.9, 11.0], ['x_plant', 10.1, 11.0]],
  // 🏢 a condo room (16x11), studio style: bathroom door, kitchenette, fridge, air-con, the city window, the balcony door and the
  // wardrobe along the back wall; TV corner and dining table on the left, sofa on a rug in the middle, the bed and a desk on the
  // right, shoe rack by the door. cs_*_min are swapped for the renter's style (bed, sofa, rug) by the client
  condounit: [['cu_bathdoor', 1.9, 2.45, false], ['cu_kitchen', 4.1, 2.75], ['cu_fridge', 5.95, 2.6], ['cu_ac', 7.3, 1.3, false], ['cu_window', 9.1, 2.2, false],
    ['cu_balcony', 11.35, 2.55, false], ['cu_wardrobe', 13.95, 2.75], ['cs_rug_min', 8.6, 8.4, false], ['cs_sofa_min', 8.6, 6.6], ['cs_bed_min', 13.45, 6.9],
    ['cl_lamp', 11.55, 6.0], ['cu_desk', 13.55, 9.95], ['cu_tv', 3.9, 6.7], ['cu_dining', 3.3, 9.7], ['cu_shoes', 5.6, 10.05], ['x_plant', 11.0, 10.0]],
  office: [['f_window', 12, 1.1], ['f_reception', 8, 2.4], ['f_filing_grey', 1.6, 2.6], ['x_vending', 14.2, 2.7], ['x_drinkfridge', 12.6, 2.6], ['x_plant', 1.6, 10.7], ['f_water', 14.4, 10.7], ['x_wclock', 10.2, 1.0, false], ['f_corkboard', 5.5, 1.15, false], ['x_aircon', 8, 1.0, false], ['f_extinguisher', 3.2, 2.4], ['x_coatrack', 12.6, 10.8], ['x_magrack', 3.6, 10.8], ['x_fern', 9.6, 10.8]],
  warehouse: [['x_storage', 2.4, 2.7], ['x_mshelf2', 4.6, 2.7], ['f_cabinet', 7, 2.3], ['x_storage', 9.6, 2.7], ['x_water', 9.3, 5.6], ['x_crate', 2.0, 5.6], ['crate', 3.4, 5.6], ['x_fruit', 11.4, 5.6], ['x_eggs', 2.2, 8.7], ['x_cart2', 4.4, 8.7], ['barrel', 9.6, 8.6], ['x_drum', 10.6, 8.7], ['i_rice_sack', 11.6, 8.6, false], ['x_tires2', 12.5, 8.7]],
  fashion: [['x_shoes', 2.4, 2.7], ['x_bags', 4.6, 2.7], ['x_cashdesk', 7, 2.5], ['x_mirror', 9.4, 2.6], ['x_curtain', 11.6, 2.7], ['x_clothes', 3, 5.8], ['x_clothes', 11, 5.8], ['f_rug_round', 7, 6.6], ['x_mannequin2', 5.0, 6.6], ['x_mannequin3', 9.0, 6.6], ['x_hats', 1.6, 8.8], ['x_jewelcase', 3.6, 8.7], ['x_hats2', 12.4, 8.8], ['x_fabric', 10.6, 8.8], ['i_poster', 5, 1.05, false], ['x_wclock', 9.4, 0.95, false], ['x_pos', 7.6, 1.75, false]],
  rider: [['f_window', 10.5, 1.1], ['x_pcdesk2', 7, 2.5], ['x_lockers', 2.4, 2.6], ['x_water', 4.5, 2.6], ['f_coffee', 10.4, 2.6], ['x_vending', 12.2, 2.8], ['x_helmets', 4.4, 1.0, false], ['x_moto', 3.2, 6.2], ['f_rug_round', 7, 6.4], ['x_tirerack2', 11.6, 6.0], ['f_bench_back', 9.4, 8.95, false], ['f_plant', 1.6, 8.7], ['i_bike', 4, 8.6, false], ['x_airpump', 12.4, 8.8], ['x_wclock', 7, 0.95, false]],
  dealer: [['x_cardesk', 7, 2.4], ['w_sports_s', 3.2, 5.6], ['w_suv_s', 10.8, 5.6], ['w_cruiser_s', 2.6, 8.7], ['w_sport_s', 11.4, 8.7], ['x_plant', 1.5, 2.7], ['x_keys', 9.6, 1.1, false], ['x_tirerack2', 12.0, 2.7], ['x_tools', 11.4, 8.7], ['x_aboard2', 9.0, 8.8, false], ['x_wclock', 4.6, 1.0, false]],
  toolshop: [['x_toolbox', 2.2, 2.6], ['x_mshelf', 4.3, 2.7], ['x_cashdesk', 7, 2.5], ['x_workbench', 9.6, 2.6], ['f_shelf_c', 11.9, 2.8], ['x_storage', 2.4, 6.4], ['x_seeds', 4.8, 6.0, false], ['x_barrow', 10.8, 6.4], ['x_bucket2', 1.8, 8.7], ['x_jack', 4.0, 8.6], ['x_ghose', 10.4, 8.7], ['x_ladder2', 12.5, 8.7], ['i_lantern', 5, 1.15, false], ['i_clock', 9.4, 1.0, false]],
  restaurant: [['x_coffeebar', 3.9, 2.5], ['x_counter', 7, 2.4], ['x_cakecase', 9.9, 2.5], ['x_drinkfridge', 12.1, 2.7], ['x_wclock', 5.4, 0.95, false], ['i_hanging', 12.6, 1.25, false], ['x_cafeset', 3.4, 5.7], ['x_cafeset', 10.6, 5.7], ['x_cafeset', 3.4, 8.6], ['x_cafeset', 10.6, 8.6], ['x_menu', 5.4, 9.15, false], ['x_bell', 7.9, 1.75, false]],
  kitchen: [['x_oven', 1.9, 2.6], ['x_hood', 3.5, 1.45, false], ['x_souppot', 3.5, 2.6], ['f_stove', 5.0, 2.6], ['x_prep', 7.0, 2.5], ['i_clock', 7.0, 1.0, false], ['x_sink', 10.2, 2.5], ['x_dishrack', 9.7, 1.95, false], ['f_fridge', 12.4, 2.6], ['x_breadrack', 1.8, 5.6], ['f_bench', 12.0, 5.8], ['x_tray', 12.0, 4.95, false], ['x_freezer', 2.0, 8.7], ['x_ice', 3.6, 8.8], ['i_rice_sack', 4.7, 8.7], ['x_ext', 12.6, 8.7]],   // everything along the walls, the middle stays free to run through
  hospital: [['f_reception2', 3.5, 2.5], ['x_medcab', 1.6, 2.7], ['f_window', 6.4, 1.1], ['f_firstaid', 9.2, 1.1, false], ['x_medfridge', 5.6, 2.8], ['x_waitseats', 2.6, 6.2], ['x_waitseats', 2.6, 8.4], ['x_plant', 5.2, 9.8], ['x_wheelchair2', 14.3, 9.85], ['x_iv', 14.5, 6.3], ['x_monitor', 9.75, 3.0], ['x_monitor', 12.25, 3.0], ['x_stretcher', 5.4, 6.8, false], ['x_xray', 14.4, 2.7], ['x_clock', 4.0, 1.0, false], ['i_bin_blue', 1.6, 9.85, false], ['x_magrack', 1.6, 4.6]],
  school: [['x_board', 7, 1.75, false], ['x_tdesk', 7, 2.6], ['f_books', 1.8, 2.6], ['f_bookshelf_wide', 3.8, 2.6], ['x_globe', 12.6, 5.0], ['x_cubby', 12.0, 2.7], ['x_locker', 1.6, 5.4], ['x_locker', 1.6, 7.6], ['x_clock', 11.0, 1.0, false], ['i_calendar', 4.8, 1.05, false], ['x_plant', 12.6, 8.8]],
  police: [['x_pdesk', 7, 2.4], ['x_lockers', 2.2, 2.6], ['f_filing_grey', 4.2, 2.6], ['x_radio', 9.4, 2.7], ['f_corkboard', 10.4, 1.15, false], ['x_cuffs', 5.4, 1.15, false], ['x_alarm', 12.4, 1.2, false], ['x_pcdesk2', 3.0, 5.6], ['f_bunk', 11.5, 7.4], ['f_bunk2', 9.5, 7.4], ['x_metaldoor', 12.2, 4.6], ['x_cones', 2.2, 8.8], ['x_barricade', 4.4, 8.8], ['f_plant', 12.6, 8.7], ['x_wclock', 7, 0.95, false]],
  bank: [['x_safe', 1.6, 2.7], ['x_bankcounter', 4.5, 2.4], ['x_bankcounter', 7, 2.4], ['x_bankcounter', 9.5, 2.4], ['x_vault', 12.0, 2.6], ['x_clock', 7, 0.95, false], ['f_rug_blue', 7, 6.6], ['x_waitseats', 2.6, 6.2], ['x_waitseats', 11.4, 6.2], ['x_atm', 1.6, 8.8], ['x_atm', 2.8, 8.8], ['x_plant', 12.4, 8.8], ['x_magrack', 10.6, 8.8], ['f_pictures', 4.7, 1.05], ['f_pictures', 10, 1.05]],
  // the four convenience-store branches (the counter is always top centre, where the till station stands)
  cstore: [['c_cashier', 7, 2.5], ['c_hotdog', 3.6, 2.6], ['c_coffee', 9.6, 2.3], ['c_fridge', 12.05, 2.9], ['c_icebox', 1.9, 2.6], ['c_chips', 2.6, 5.7], ['c_noodles', 11.4, 5.7],
    ['c_bread', 2.9, 8.4], ['c_cans', 11.1, 8.4], ['c_atm', 4.8, 8.8], ['c_umbrella', 9.3, 9.0], ['c_rug1', 7, 9.45, false], ['c_clock', 7, 1.0, false], ['c_cctv', 1.3, 1.2, false]],
  cstore2: [['c_cashier', 7, 2.5], ['c_fridge', 1.6, 2.9], ['c_fridge', 3.6, 2.9], ['c_deli', 10.6, 2.7], ['c_toiletry', 2.8, 5.8], ['c_freezer', 11.2, 5.8],
    ['c_cans', 2.9, 8.4], ['c_fruit', 5.0, 8.6], ['c_cart', 10.2, 8.9], ['c_water', 12.6, 8.7], ['c_rug2', 7, 9.45, false], ['c_clock', 7, 1.0, false], ['c_cctv', 12.8, 1.2, false]],
  cstore3: [['c_cashier', 7, 2.5], ['c_lottery', 3.5, 2.7], ['c_safe', 1.5, 2.6], ['c_giftcards', 9.1, 2.4], ['c_shelfred', 11.4, 2.7], ['c_chips', 2.6, 5.8], ['c_bread', 11.4, 5.8],
    ['c_noodles', 2.6, 8.4], ['c_hotdog2', 11.0, 8.6], ['c_icecream', 12.5, 8.7], ['c_stool', 4.8, 8.9], ['c_rug1', 7, 9.45, false], ['c_clock', 4.6, 1.0, false], ['c_fan', 12.6, 1.3, false]],
  cstore4: [['c_cashier', 7, 2.5], ['c_cups', 9.4, 2.4], ['c_coffee', 10.5, 2.3], ['c_fridge', 12.05, 2.9], ['c_atm', 1.4, 2.8], ['c_bags', 2.8, 2.8], ['c_chips', 2.6, 5.8], ['c_boxes', 11.6, 6.0],
    ['c_toiletry', 2.8, 8.4], ['c_freezer', 11.2, 8.4], ['c_mop', 5.0, 8.9], ['c_bin', 8.9, 9.0], ['c_rug2', 7, 9.45, false], ['c_clock', 7, 1.0, false], ['c_notice', 4.6, 1.6, false]],
  // pet shop: aquarium and shelves along the back, baskets and a rug on the floor (the live pets are drawn by the client); sales desk top centre
  petshop: [['x_cashdesk', 7, 2.5], ['f_window', 3.6, 1.1], ['f_window', 10.4, 1.1], ['x_wclock', 7, 0.95, false], ['f_aquarium', 2.05, 2.7], ['x_aquarium', 12.0, 2.7],
    ['f_rug_round', 7, 7.2, false], ['x_shelf_s', 1.6, 8.8], ['x_shelf_s', 12.4, 8.8], ['f_plant', 4.6, 9.0], ['f_plant2', 9.4, 9.0],
    ['i_pricestand', 5.2, 5.2, false], ['i_pricestand', 8.8, 5.2, false]],
  // pet shop branch 2: its own look (blue rug, aquariums swapped, cat statue and ferns)
  petshop2: [['x_cashdesk', 7, 2.5], ['f_window', 3.6, 1.1], ['f_window', 10.4, 1.1], ['x_wclock', 7, 0.95, false], ['x_aquarium', 2.0, 2.7], ['f_aquarium', 11.95, 2.7],
    ['x_fern', 4.2, 2.7], ['x_plant', 9.8, 2.7], ['f_rug_blue', 7, 7.2, false], ['x_mshelf', 1.9, 8.8], ['x_shelf_s', 12.4, 8.8], ['o_catstatue', 4.6, 9.0], ['x_fern', 9.4, 9.0],
    ['i_pricestand', 5.2, 5.2, false], ['i_pricestand', 8.8, 5.2, false]],
  // plant nursery: cooler and flower stand behind the desk, shelves of pots down both walls, two display beds in the middle, trees and palms in the corners
  plantshop: [['x_cashdesk', 7, 2.5], ['f_window', 3.6, 1.1], ['f_window', 10.4, 1.1], ['x_wclock', 7, 0.95, false],
    ['x_flowerfridge', 1.9, 2.8], ['x_flowers', 12.2, 2.8], ['x_fern', 4.6, 2.8], ['x_plant', 9.4, 2.8],
    ['f_shelf_pots', 1.9, 5.3], ['x_vases', 1.7, 7.3], ['f_shelf_pots', 12.1, 5.3], ['x_ferns', 12.0, 7.3],
    ['flowerbed', 4.9, 6.8, false], ['flowerbed2', 9.1, 6.8, false],
    ['x_tree', 2.0, 9.1], ['o_potpalm', 12.2, 9.2], ['x_hosereel', 4.4, 9.1], ['x_bucket2', 9.6, 9.2], ['i_pricestand', 5.9, 9.0, false], ['i_pricestand', 8.1, 9.0, false], ['f_welcome', 7, 9.55, false]],
  // furniture showroom: sofa corner, bedroom set, dining set and lamps on display; the sales desk is top centre
  furnshop: [['x_cashdesk', 7, 2.5], ['f_window', 3.4, 1.1], ['f_window', 10.6, 1.1], ['x_wclock', 7, 0.95, false], ['f_bookshelf_wide', 2.2, 2.7], ['x_sideboard', 12.2, 2.6],
    ['f_rug_red', 3.4, 6.3], ['f_sofa_red', 3.4, 5.6], ['f_armchair', 5.4, 6.2], ['f_floorlamp', 1.4, 6.0], ['f_bed_pink', 11.4, 5.9], ['f_drawer', 12.4, 5.6], ['x_flamp', 9.6, 5.8],
    ['f_table_chairs', 3.4, 8.9], ['x_lsofa', 10.8, 8.9], ['f_plant', 1.6, 8.8], ['f_plant2', 12.5, 8.8], ['i_pricestand', 5.6, 8.9, false], ['i_pricestand', 8.8, 8.9, false]],
  // hair salon: three styling chairs with mirrors along the left, wash basin and dryer on the right, waiting sofa by the door
  barber: [['x_cashdesk', 7, 2.5], ['x_wclock', 7, 0.95, false], ['f_mirror', 1.4, 2.6], ['f_mirror', 3.0, 2.6], ['f_mirror', 4.6, 2.6], ['x_shelf_s', 10.2, 2.7], ['f_shelf_jars', 11.95, 2.4],
    ['x_barstool', 1.4, 4.4], ['x_barstool', 3.0, 4.4], ['x_barstool', 4.6, 4.4], ['x_sink', 11.1, 5.6], ['x_dryer', 12.6, 7.6], ['x_fan', 9.6, 7.8], ['x_bonsai', 1.4, 8.8],
    ['x_sofa2', 4.6, 8.9], ['f_plant', 12.4, 8.8], ['i_poster', 5, 1.05, false], ['i_poster', 9.6, 1.05, false], ['x_magrack', 9.4, 8.9]],
  // a small home: bedroom (top left), living room (middle), bathroom (top right), kitchen (bottom left); bought furniture fills its own spots (client FURN_POS)
  // a new home comes empty: only the bed (plus windows and the doormat) — everything else is bought and placed by the owner
  house: [['f_window', 6.9, 1.1], ['f_window_flower', 11.2, 1.15, false], ['f_welcome', 7, 9.25]],
  // 🎰 casino: cashier top centre under the jackpot sign, slot machines top left, bar top right, roulette / blackjack in the middle,
  // hi-lo and poker at the bottom, a red carpet up the middle from the door (kept clear)
  // 🕹️ game centre: claw machines top left, prize counter top centre, racing seats top right; hoops, dance pad, pinball,
  // whack-a-mole and air hockey across the middle; a ball pit, slide and play mat for kids at the bottom; the aisle from the door is kept clear
  arcade: [['ad_claw', 1.5, 3.2], ['ad_claw', 3.0, 3.2], ['ad_claw', 4.5, 3.2], ['ad_counter', 8, 3.0], ['ad_token', 10.4, 2.8], ['ad_race', 12.4, 3.6], ['ad_race', 14.2, 3.6],
    ['ad_neon', 8, 6.2, false], ['ad_hoop', 1.6, 7.2], ['ad_hoop', 2.7, 7.2], ['ad_dance', 4.9, 7.0], ['ad_pinball', 10.0, 7.2], ['ad_mole', 11.3, 7.0], ['ad_hockey', 13.4, 7.0],
    ['ad_ballpit', 2.9, 10.9], ['ad_slide', 5.4, 10.8], ['ad_mat', 12.2, 11.0, false], ['ad_blocks', 11.6, 10.5, false], ['ad_cannon', 10.0, 10.8, false], ['ad_bench', 13.9, 11.0]],
  // 📚 town library: the librarian's desk top centre between tall bookcases, bookcase rows down the left, two reading tables on a red rug,
  // a reading corner with armchairs and a sofa at the bottom; the private detective's office in the right half (desk, files, notice board, coat rack)
  library: [['f_window', 3.4, 1.1], ['f_window', 12.6, 1.1], ['x_wclock', 8, 0.95, false], ['x_cashdesk', 8, 2.5],
    ['f_bookshelf_wide', 2.2, 2.7], ['l_ladder', 4.6, 2.75], ['l_catalog', 10.2, 2.7], ['l_board', 12.6, 2.75], ['l_safe', 14.35, 2.75],
    ['f_bookshelf', 1.75, 5.6], ['x_bookshelf', 1.7, 8.4], ['l_rug', 5.0, 9.4, false], ['f_table_chairs', 5.0, 8.9],
    ['l_typedesk', 13.0, 5.0], ['x_coatrack', 14.7, 5.1], ['f_rug_blue', 13.0, 7.2, false], ['l_case', 13.2, 9.0], ['l_news', 9.9, 8.6],
    ['x_alamp', 1.4, 11.2], ['f_armchair', 2.6, 11.2, false], ['l_books', 4.3, 11.25, false], ['f_plant', 6.0, 11.2], ['l_gramo', 10.2, 11.1],
    ['x_lsofa', 12.8, 11.2, false], ['x_plant', 14.35, 11.0], ['f_welcome', 8, 11.55, false]],
  // 🍸 night bar: the counter top left with stools in front (bottles and a drinks fridge behind), the karaoke stage top right,
  // round tables and a pool table at the bottom, a sofa corner; the aisle from the door is kept clear.
  // br_* pictures come from tools/add_bar.py; until then older furniture stands in (BRS below)
  bar: [['br_neon', 12.7, 1.75, false], ['br_shelf', 4.6, 1.9, false], ['br_counter', 4.6, 3.3], ['br_fridge', 1.6, 2.8], ['br_tap', 6.0, 2.75, false], ['br_dart', 9.4, 1.6, false],
    ['br_stool', 3.0, 4.7, false], ['br_stool', 4.6, 4.7, false], ['br_stool', 6.2, 4.7, false],
    ['br_stage', 12.7, 4.6, false], ['br_speaker', 10.9, 3.0], ['br_speaker', 14.5, 3.0], ['br_mic', 12.7, 3.9, false],
    ['br_table', 3.2, 8.0], ['br_table', 12.8, 8.0], ['br_pool', 3.6, 11.0], ['br_sofa', 12.4, 11.0, false], ['br_lamp', 1.3, 6.4], ['br_lamp', 14.8, 6.4], ['br_barrel', 6.0, 11.0], ['br_barrel2', 14.6, 11.0]],
  // 🧁 bakery (14x10): oven and bread rack behind the counter, the cake case beside it, two café tables, plants by the door.
  // bk_* pictures come from tools/add_bakery.py; until then older furniture stands in (BKS below)
  bakery: [['bk_sign', 7, 1.2, false], ['bk_breadrack', 2.2, 2.7], ['bk_oven', 4.4, 2.6], ['bk_counter', 7, 2.4], ['bk_cakecase', 9.8, 2.6], ['bk_fridge', 12.2, 2.7],
    ['bk_table', 3.4, 6.0], ['bk_table', 10.6, 6.0], ['bk_display', 2.6, 8.4], ['bk_display2', 4.4, 8.4], ['bk_plant', 1.4, 8.6], ['bk_plant', 12.6, 8.6], ['bk_menu', 10.2, 9.1, false]],
  casino: [['cz_sign', 8, 1.25, false], ['cz_cashier', 8, 2.7], ['cz_slot1', 1.7, 3.3], ['cz_slot3', 3.2, 3.4], ['cz_slot2', 4.7, 3.3], ['cz_bar', 12.9, 3.2],
    ['cz_carpet', 8, 10.2, false], ['cz_roulette', 4.0, 6.8], ['cz_bj', 12.0, 6.8], ['cz_hilo', 4.0, 9.9], ['cz_poker', 12.2, 9.9],
    ['cz_palm', 1.3, 7.2], ['cz_palm', 14.7, 7.2], ['cz_armchair', 1.4, 11.0], ['cz_armchair', 14.6, 11.0], ['cz_rope', 6.3, 11.4, false], ['cz_rope', 9.7, 11.4, false], ['cz_chips', 6.6, 3.0, false]],
};
// 🪴 extra decor so rooms feel lived-in (all walk-through: never blocks a path or a job spot)
const DECO = {
  school: [['f_window', 9.0, 1.1, false], ['f_rug_red', 7, 6.4, false], ['f_plant2', 1.6, 9.0, false]],
  hospital: [['f_window', 12.6, 1.1, false], ['f_vase', 3.8, 9.85, false], ['f_plant2', 14.4, 8.5, false]],
  police: [['f_window', 3.4, 1.1, false], ['f_rug_red', 7, 6.2, false], ['f_plant2', 6.0, 9.0, false]],
  toolshop: [['f_rug_round', 7, 6.2, false], ['f_plant2', 6.4, 9.0, false]],
  dealer: [['f_rug_red', 7, 6.9, false], ['f_window', 2.8, 1.1, false], ['f_plant2', 12.5, 6.0, false]],
  restaurant: [['f_rug_red', 7, 7.2, false], ['f_plant2', 12.6, 9.0, false], ['f_vase', 1.5, 9.0, false]],
  warehouse: [['f_window', 7, 0.9, false]],
  bank: [['f_plant2', 6.0, 9.0, false], ['f_vase', 8.0, 9.0, false]],
};
for (const k in DECO) LAYOUT[k].push(...DECO[k]);
const BRS = { br_neon: 'ad_neon', br_shelf: 'f_wine_rack', br_counter: 'cz_bar', br_fridge: 'x_drinkfridge', br_tap: 'i_bottles', br_stool: 'x_barstool', br_stage: 'cz_carpet', br_speaker: 'x_flamp',
  br_mic: 'f_guitar', br_table: 'f_round_table', br_pool: 'x_pool', br_dart: 'x_dart', br_sofa: 'f_sofa_red', br_lamp: 'f_floorlamp', br_barrel: 'barrel', br_barrel2: 'barrel' };
for (const e of LAYOUT.bar) if (!ATLAS.sprites[e[0]]) e[0] = BRS[e[0]];
const BKS = { bk_sign: 'i_shopsign', bk_breadrack: 'x_breadrack', bk_oven: 'x_oven', bk_counter: 'x_counter', bk_cakecase: 'x_cakecase', bk_fridge: 'x_drinkfridge',
  bk_table: 'x_cafeset', bk_display: 'f_display', bk_display2: 'f_display', bk_plant: 'x_plant', bk_menu: 'x_menu' };
for (const e of LAYOUT.bakery) if (!ATLAS.sprites[e[0]]) e[0] = BKS[e[0]];
// office: 8 work desks with a chair in front of each
for (const cx of [2.5, 5.5, 10.5, 13.5]) for (const by of [5.2, 8.3]) LAYOUT.office.push(['f_laptop_desk', cx, by], ['f_office_chair', cx, by + 1.25]);
// university classroom: 4 desks, two students each
const SCHOOL_DESKS = [[3.6, 4.6], [10.4, 4.6], [3.6, 7.0], [10.4, 7.0]];
for (const [cx, by] of SCHOOL_DESKS) LAYOUT.school.push(['f_desk', cx, by], ['f_chair', cx - .45, by + 1.25], ['f_chair', cx + .45, by + 1.25]);
// 🏘️ the village west wing (where the old farm was): 12 more home plots, houses 12-23, same layout as the first wing.
// Created here so they get room slots after every existing room (late: 7); their tiles and decor are laid out after the farm wipe.
const VX = 114;   // the wing's left edge (the first wing starts at HOUSING.x = 184)
for (let i = 12; i < 24; i++) {
  const j = i - 12, row = j < 6 ? 0 : 1, col = j % 6, front = row ? 37 : 20, x = VX + 10 + col * 9 + (row ? 1 : 0);
  const price = Math.round((28000 + col * 7000 + row * 10000) / 1000) * 1000;
  HOUSE_PRICES.push(price); HOUSE_RENT.push(Math.round(price / 160 / 10) * 10);
  B('house' + i, HOUSE_SPRITES[(j + row + 3) % 6], x, front, { label: 'บ้าน', icon: '🏠', st: 'house' + i, house: i, area: 'housing', late: 7, vx: 1 });
}
// 🏘️ the north row (5 Dec): 14 more plots along a new street behind the back gardens, across both wings (houses 24-37).
// They take no room slot (their rooms live in the big rows), so every other room keeps its place.
const NORTH_N = 14, NORTH_FRONT = 10;
for (let k = 0; k < NORTH_N; k++) {
  const i = 24 + k, x = 121 + k * 9;
  HOUSE_PRICES.push(30000); HOUSE_RENT.push(190);
  B('house' + i, HOUSE_SPRITES[k % 6], x, NORTH_FRONT, { label: 'บ้าน', icon: '🏠', st: 'house' + i, house: i, area: 'housing', late: 7, vn: 1 });
}
const ROOMS = [];
let slot = 0;
// house expansions: every house owns rooms for floors 2 and 3 (unlocked by buying them), reached by stairs
const HOUSE_FLOORS = 3, STAIR_UP = [12.6, 8.2], STAIR_DOWN = [12.6, 8.2], STAIR_UP2 = [1.4, 8.2];
const FLOOR_PRICE = [0, 0, 60000, 150000];   // [floor] -> price to build it
// 🏡 house ground floors are built at the biggest size (HROOM) in their own rows under everything; the home level decides how much of
// it is open (HOUSE_LV_SIZE, grows out from the front door). Furniture keeps its old 14x10 frame: origin at (fx, fy) inside the room.
const HROOM = { w: 26, h: 16, y0: 215, fx: 6, fy: 6 };
// big-room slot s -> top-left tile: 6 per row of 28 x 18. Slots 0-23 ground floors of houses 0-23, 24-71 their floors 2-3,
// then each newer house gets 3 slots in a row (ground, 2, 3)
const bigAt = s => [RX0 + (s % 6) * 28 + 1, HROOM.y0 + Math.floor(s / 6) * 18 + 1];
const bigSlot = (house, fl) => house < 24 ? (fl === 1 ? house : 24 + house * 2 + fl - 2) : 72 + (house - 24) * 3 + fl - 1;
const HOUSE_LV_SIZE = [[14, 10], [16, 10], [16, 11], [18, 11], [18, 12], [20, 12], [20, 13], [22, 14], [24, 15], [26, 16]];
// open part of a ground floor at this level, in the old frame (same numbers the furniture uses): x0..x1, y0..y1 are the walls
const houseRect = lv => { const [w, h] = HOUSE_LV_SIZE[Math.max(0, Math.min(HOUSE_LV_SIZE.length - 1, (lv || 1) - 1))]; return { x0: 7 - w / 2, x1: 7 + w / 2, y0: 10 - h, y1: 10 }; };
function mkRoom(b) {   // one building's room (and its stations), in the next free slot
  if (!b.st) return;
  if (b.noSlot) {                       // a street counter added later: takes no room slot, so every other room keeps its place
    STATIONS.push({ id: b.st, type: b.stype || b.st, label: b.label, icon: b.icon, x: b.x + b.w / 2, y: b.y + b.h + .45, r: 1.9, area: b.area || 'town' });
    return;
  }
  const kind = b.rk || (b.house !== undefined ? 'house' : b.id);
  const big = kind === 'house';        // 🏡 ground floors: their own big rows (the old slot stays used so other rooms keep their place)
  const [RW, RH] = big ? [HROOM.w, HROOM.h] : ROOM_SIZE[kind] || [14, 10];
  if (b.id === 'cstore3') slot++;      // the removed cstore2's slot (between cstore and cstore3)
  let rx = RX0 + (slot % 6) * 18, ry = 1 + Math.floor(slot / 6) * 14; if (!b.vn) slot++;
  if (big) [rx, ry] = bigAt(bigSlot(b.house, 1));
  const ox = big ? HROOM.fx : 0, oy = big ? HROOM.fy : 0;   // furniture frame
  if (b.outdoor) {                     // served from the street: the counter is in front of the building (its room slot stays unused so other rooms keep their place)
    STATIONS.push({ id: b.st, type: b.st, label: b.label, icon: b.icon, x: b.x + b.w / 2, y: b.y + b.h + .45, r: 1.9, area: b.area || 'town' });
    return;
  }
  rect(rx, ry, RW, RH, '#'); rect(rx + 1, ry + 1, RW - 2, RH - 2, 'i');
  const mx = Math.floor(RW / 2);
  rect(rx + mx - 1, ry + RH - 1, 2, 1, 'D');
  const front = { x: b.x + b.w / 2 + (b.dx || 0), y: b.y + b.h };   // dx: the door sits off-centre in the picture
  const room = {
    id: 'r_' + b.id, kind: 'room', bld: b.id, rk: kind, house: b.house, label: b.label, icon: b.icon, area: b.area || 'town',
    x: rx, y: ry, w: RW, h: RH, spawn: { x: rx + mx, y: ry + RH - 2.3 }, exit: { x: rx + mx, y: ry + RH - 0.5 }, ...(big ? { fx: ox, fy: oy } : {}),
    outside: { x: front.x, y: front.y + 1.2 }, doorPt: { x: front.x, y: front.y + 0.32 }, hours: null,
  };
  ROOMS.push(room); b.room = room.id;
  const items = LAYOUT[b.layout || kind] || [];
  room.furniture = items.map(([s, x, y, solid]) => [s, rx + ox + x, ry + oy + y]);
  for (const [s, x, y, solid] of items) {
    if (solid === false || SOFT.test(s) || y < 1.3 || !ATLAS.sprites[s]) continue;
    const w = SPR(s).w, row = ry + oy + Math.floor(y - 0.45);
    for (let i = Math.floor(rx + ox + x - w / 2 + 0.3); i <= Math.floor(rx + ox + x + w / 2 - 0.3); i++) if (get(i, row) === 'i') set(i, row, 'o');
  }
  STATIONS.push({ id: 'exit_' + b.id, type: 'exit', room: room.id, label: 'ออกนอกอาคาร', icon: '🚪', x: rx + mx, y: ry + RH - 0.55, r: 1.2 });
  STATIONS.push({ id: 'door_' + b.id, type: 'door', to: room.id, label: b.label, icon: b.icon, x: front.x, y: front.y + 0.6, r: 1.5, area: b.area || 'town', bld: b.id, house: b.house, renov: b.renov || undefined });
  if (kind === 'house') {
    STATIONS.push({ id: 'hbed' + b.house, type: 'hbed', idx: b.house, room: room.id, label: 'เตียงนอน', icon: '🛏️', x: rx + ox + 3.4, y: ry + oy + 3.7, r: 1.4 });
    STATIONS.push({ id: `hstair${b.house}_1`, type: 'hstair', idx: b.house, fl: 1, room: room.id, label: 'บันไดขึ้นชั้น 2', icon: '🪜', x: rx + ox + STAIR_UP[0], y: ry + oy + STAIR_UP[1] + .4, r: 1.1 });
    room.furniture.push(['~stairs', rx + ox + STAIR_UP[0], ry + oy + STAIR_UP[1]]);
    return;
  }
  const s = { id: b.st, type: b.stype || b.st, label: b.label, icon: b.icon, room: room.id, x: rx + mx, y: ry + 2.6, r: 1.8 };
  if (kind === 'office') { s.x = rx + 8; s.label = 'ฝ่ายบุคคล (สมัครงาน)'; }
  if (kind === 'mayorhome') { s.x = rx + 8; s.y = ry + 5.1; s.r = 1.5; s.label = 'โต๊ะทำงานนายก'; }
  if (kind === 'condo') {               // 🏢 the counter (rent a room, pick its style) and the lifts up to the rooms
    s.x = rx + 4.7; s.y = ry + 3.6; s.r = 1.6; s.label = 'เคาน์เตอร์นิติบุคคล';
    STATIONS.push({ id: 'celev', type: 'celev', label: 'ลิฟต์ขึ้นห้องพัก', icon: '🛗', room: room.id, x: rx + 11.35, y: ry + 3.6, r: 1.7 });
  }
  if (kind === 'gym') {                 // 🏋️ each machine is its own station: the player stands (or lies) on it while working out
    s.type = 'gymdesk'; s.x = rx + 8; s.y = ry + 3.4; s.r = 1.4; s.label = 'บอร์ดฟิตเนส';
    let n = 0; for (const [sp, x, y] of LAYOUT.gym) { const k = GYM_SPR[sp]; if (k) STATIONS.push({ id: 'gym' + n, type: 'gym', idx: n++, k, room: room.id, label: GYM[k].name, icon: GYM[k].icon, x: rx + x, y: ry + y + .05, r: .85 }); }
  }
  // the rider hub's waiting bench seats two side by side
  if (kind === 'rider') for (const [i, dx] of [[1, -.45], [2, .45]]) STATIONS.push({ id: 'seat_rider' + i, type: 'seat', label: 'ม้านั่งรอออเดอร์', icon: '🪑', room: room.id, x: rx + 9.4 + dx, y: ry + 8.7, r: .55 });
  if (kind === 'kitchen') {             // cooking: work stations around the kitchen (anyone can cook; the counter at the top takes orders)
    for (const [id, type, label, icon, dx, dy] of [['k_pantry', 'kpantry', 'ตู้วัตถุดิบ', '🧺', 12.4, 3.6], ['k_grill', 'kgrill', 'เตาย่าง', '🔥', 1.9, 3.6], ['k_pot', 'kpot', 'หม้อต้ม', '🍲', 3.5, 3.6],
      ['k_board', 'kboard', 'เขียงสับ', '🔪', 10.2, 3.6], ['k_pan', 'kpan', 'กระทะผัด', '🍳', 5.0, 3.6], ['k_plate', 'kplate', 'โต๊ะจัดจาน', '🍽️', 11.9, 6.8]])
      STATIONS.push({ id, type, label, icon, room: room.id, x: rx + dx, y: ry + dy, r: 1.1 });
  }
  if (kind === 'hospital') {
    s.x = rx + 3.5;
    [[8.5, 3.6], [11, 3.6], [13.5, 3.6], [8.5, 7.4], [11, 7.4], [13.5, 7.4]].forEach(([dx, dy], i) => {
      room.furniture.push(['f_bed_hosp', rx + dx, ry + dy - .2]);
      STATIONS.push({ id: 'bed' + i, type: 'bed', idx: i, room: room.id, label: 'เตียงคนไข้', icon: '🛏️', x: rx + dx, y: ry + dy, r: 1.2 });
    });
    // ICU: emergency cases for doctors (CPR or surgery mini-games)
    room.furniture.push(['f_bed_hosp', rx + 12.5, ry + 9.3], ['x_monitor', rx + 10.9, ry + 9.5]);
    STATIONS.push({ id: 'icu', type: 'icu', room: room.id, label: 'ICU · เคสฉุกเฉิน', icon: '🚨', x: rx + 12.5, y: ry + 9.6, r: 1.3 });
  }
  STATIONS.push(s);
  if (kind === 'school') {
    let n = 0;
    for (const [cx, by] of SCHOOL_DESKS) for (const dx of [-.45, .45]) STATIONS.push({ id: 'sdesk' + n, type: 'sdesk', idx: n++, room: room.id, label: 'โต๊ะเรียน', icon: '📖', x: rx + cx + dx, y: ry + by + .95, r: .7 });
  }
  if (kind === 'arcade') {             // every machine is its own station; the main counter (prize exchange) stands below the prize shelf
    s.y = ry + 3.9; s.r = 1.4; s.label = 'เคาน์เตอร์แลกรางวัล';
    for (const [id, type, k, label, icon, dx, dy, r] of [['ad_clawm', 'claw', '', 'ตู้คีบตุ๊กตา', '🧸', 3.0, 4.1, 1.9], ['ad_racem', 'arcm', 'race', 'เกมแข่งรถซิ่ง', '🏎️', 13.3, 4.4, 1.7], ['ad_hoopm', 'arcm', 'hoop', 'ชู้ตบาสเกตบอล', '🏀', 2.0, 7.9, 1.3], ['ad_dancem', 'arcm', 'dance', 'เต้นตามลูกศร', '💃', 4.9, 7.9, 1.1],
      ['ad_molem', 'arcm', 'mole', 'ทุบตัวตุ่น', '🔨', 11.0, 7.8, 1.0], ['ad_hockeym', 'arcm', 'hockey', 'แอร์ฮอกกี้', '🏒', 13.6, 7.9, 1.3]])
      STATIONS.push({ id, type, k, label, icon, room: room.id, x: rx + dx, y: ry + dy, r });
  }
  if (kind === 'bar') {                // the counter (drinks, the bartender's shift), the karaoke stage, seats at the tables and on the sofa
    s.x = rx + 4.6; s.y = ry + 5.2; s.r = 1.9; s.label = 'เคาน์เตอร์บาร์';
    STATIONS.push({ id: 'bstage', type: 'bstage', label: 'เวทีคาราโอเกะ', icon: '🎤', room: room.id, x: rx + 12.7, y: ry + 5.0, r: 1.6 });
    for (const [i, dx, dy] of [[1, 2.0, 8.6], [2, 4.4, 8.6], [3, 11.6, 8.6], [4, 14.0, 8.6], [5, 11.8, 10.9], [6, 13.0, 10.9]])
      STATIONS.push({ id: 'seat_bar' + i, type: 'seat', label: 'ที่นั่งในบาร์', icon: '🪑', room: room.id, x: rx + dx, y: ry + dy, r: .7 });
  }
  if (kind === 'casino') {             // the games: each table / the slot row is its own station
    for (const [id, type, label, icon, dx, dy] of [['cz_slots', 'slot', 'สล็อตแมชชีน', '🎰', 3.2, 4.3], ['cz_roul', 'roul', 'รูเล็ต', '🎡', 4.0, 7.7],
      ['cz_bjt', 'bj', 'แบล็กแจ็ก', '🃏', 12.0, 7.7], ['cz_hilot', 'hilo', 'ไฮโล', '🎲', 4.0, 10.8]])
      STATIONS.push({ id, type, label, icon, room: room.id, x: rx + dx, y: ry + dy, r: 1.6 });
  }
  if (kind === 'office') {
    let n = 0;
    for (const cx of [2.5, 5.5, 10.5, 13.5]) for (const by of [5.2, 8.3]) STATIONS.push({ id: 'chair' + n, type: 'chair', idx: n++, room: room.id, label: 'โต๊ะทำงาน', icon: '💺', x: rx + cx, y: ry + by + .95, r: .9 });
  }
}
for (const b of [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].flatMap(L => BUILDINGS.filter(b => +(b.late || 0) === L))) mkRoom(b);   // late buildings take room slots after all the older ones, so existing rooms keep their place
// 🏢 the condo's 12 rooms: the lift brings a renter up to one of them; the door leads back down to the lobby (by the lifts)
const CONDO_UNITS = 12;
{ const lobby = ROOMS.find(r => r.rk === 'condo');
  if (lobby) for (let u = 0; u < CONDO_UNITS; u++) {
    const [RW, RH] = ROOM_SIZE.condounit, rx = RX0 + (slot % 6) * 18, ry = 1 + Math.floor(slot / 6) * 14, mx = Math.floor(RW / 2); slot++;
    rect(rx, ry, RW, RH, '#'); rect(rx + 1, ry + 1, RW - 2, RH - 2, 'i'); rect(rx + mx - 1, ry + RH - 1, 2, 1, 'D');
    const room = { id: 'r_condo' + u, kind: 'room', bld: 'condo', rk: 'condounit', unit: u, label: 'ห้องพักคอนโด', icon: '🏢', area: 'town',
      x: rx, y: ry, w: RW, h: RH, spawn: { x: rx + mx, y: ry + RH - 2.3 }, exit: { x: rx + mx, y: ry + RH - 0.5 },
      outside: { x: lobby.x + 11.35, y: lobby.y + 4.4 }, doorPt: null, hours: null };
    ROOMS.push(room);
    room.furniture = LAYOUT.condounit.map(([s, x, y]) => [s, rx + x, ry + y]);
    for (const [s, x, y, solid] of LAYOUT.condounit) {
      if (solid === false || SOFT.test(s) || y < 1.3 || !ATLAS.sprites[s]) continue;
      const w = SPR(s).w, row = ry + Math.floor(y - 0.45);
      for (let i = Math.floor(rx + x - w / 2 + 0.3); i <= Math.floor(rx + x + w / 2 - 0.3); i++) if (get(i, row) === 'i') set(i, row, 'o');
    }
    STATIONS.push({ id: 'exit_condo' + u, type: 'exit', room: room.id, label: 'ลงลิฟต์ไปล็อบบี้', icon: '🛗', x: rx + mx, y: ry + RH - 0.55, r: 1.2 });
    STATIONS.push({ id: 'cbed' + u, type: 'cbed', idx: u, room: room.id, label: 'เตียงนอน', icon: '🛏️', x: rx + 13.45, y: ry + 7.3, r: 1.5 });
  }
}
for (const b of BUILDINGS.filter(b => +b.late === 11)) mkRoom(b);   // 🏋️ the gym: after the condo's units so they keep their slots
// 🔒 the jail cell (police station): no door from the street, you only get in by being arrested; laid out after the gym so every other room keeps its slot
{ const pol = ROOMS.find(r => r.rk === 'police'), RW = 14, RH = 10, rx = RX0 + (slot % 6) * 18, ry = 1 + Math.floor(slot / 6) * 14, mx = Math.floor(RW / 2); slot++;
  rect(rx, ry, RW, RH, '#'); rect(rx + 1, ry + 1, RW - 2, RH - 2, 'i');
  const room = { id: 'r_jail', kind: 'room', bld: 'police', rk: 'jail', label: 'ห้องขัง', icon: '🔒', area: 'town', x: rx, y: ry, w: RW, h: RH,
    spawn: { x: rx + mx, y: ry + RH - 2.3 }, exit: { x: -99, y: -99 }, outside: pol ? pol.outside : { x: 50, y: 20 }, doorPt: null, hours: null };
  ROOMS.push(room);
  const items = [['x_cot', 2.6, 3], ['f_toilet', 11.8, 2.2], ['x_laundry', 7, 2.4], ['x_basket', 8.8, 2.8, false], ['x_iron', 5.2, 2.8, false],
    ...[3.06, 7, 10.94].map(x => ['fence_iron', x, 9.1, false])];
  room.furniture = items.map(([s, x, y]) => [s, rx + x, ry + y]);
  for (const [s, x, y, solid] of items) {
    if (solid === false || SOFT.test(s) || y < 1.3 || !ATLAS.sprites[s]) continue;
    const w = SPR(s).w, row = ry + Math.floor(y - 0.45);
    for (let i = Math.floor(rx + x - w / 2 + 0.3); i <= Math.floor(rx + x + w / 2 - 0.3); i++) if (get(i, row) === 'i') set(i, row, 'o');
  }
  STATIONS.push({ id: 'jailwork', type: 'jailwork', room: room.id, label: 'พับผ้า (ลดโทษ)', icon: '👕', x: rx + 7, y: ry + 3.7, r: 1.7 });
}
for (const b of BUILDINGS.filter(b => +b.late === 12)) mkRoom(b);   // 🎨 the paint garage: after the jail so every older room keeps its slot
for (const b of BUILDINGS.filter(b => +b.late === 13)) mkRoom(b);   // 🏛️ the mayor's residence: after the paint garage
{
  for (const g of ROOMS.filter(r => r.rk === 'house')) for (let fl = 2; fl <= HOUSE_FLOORS; fl++) {
    // 🏡 upper floors grow with the home level too: built big (HROOM) in their own rows under the ground floors, the old 14x10 frame at (fx, fy)
    const RW = HROOM.w, RH = HROOM.h, [X0, Y0] = bigAt(bigSlot(g.house, fl));
    rect(X0, Y0, RW, RH, '#'); rect(X0 + 1, Y0 + 1, RW - 2, RH - 2, 'i');
    const rx = X0 + HROOM.fx, ry = Y0 + HROOM.fy;   // the furniture frame (stairs, windows, saved positions)
    const room = { ...g, id: `${g.id}_f${fl}`, floor: fl, x: X0, y: Y0, w: RW, h: RH, fx: HROOM.fx, fy: HROOM.fy,
      spawn: { x: rx + STAIR_DOWN[0] - 1.4, y: ry + STAIR_DOWN[1] + .3 }, exit: { x: -99, y: -99 },
      furniture: [['f_window', rx + 4, ry + 1.1], ['f_window', rx + 10, ry + 1.1], ['~stairs_d', rx + STAIR_DOWN[0], ry + STAIR_DOWN[1]]] };
    ROOMS.push(room);
    STATIONS.push({ id: `hstair${g.house}_${fl}d`, type: 'hstair', idx: g.house, fl, down: 1, room: room.id, label: `บันไดลงชั้น ${fl - 1}`, icon: '🪜', x: rx + STAIR_DOWN[0], y: ry + STAIR_DOWN[1] + .4, r: 1.1 });
    if (fl < HOUSE_FLOORS) {
      room.furniture.push(['~stairs', rx + STAIR_UP2[0], ry + STAIR_UP2[1]]);
      STATIONS.push({ id: `hstair${g.house}_${fl}`, type: 'hstair', idx: g.house, fl, room: room.id, label: `บันไดขึ้นชั้น ${fl + 1}`, icon: '🪜', x: rx + STAIR_UP2[0], y: ry + STAIR_UP2[1] + .4, r: 1.1 });
    }
  }
}
// 🏚️ บ้านผีสิง: 3 copies of the house (one per team), each a row of 6 rooms under everything else; you only get in and
// between rooms through the house's own doors (stations), never by walking. Rules: server/haunt.js
const HAUNT = { n: 3, y0: 173, rooms: [], entry: { x: TEMPLE.x + 8.3, y: TEMPLE.y + 26.5 } };
{ const HR = require('./haunt');
  const FURN = [
    [['f_mirror', 2.2, 2.4], ['hf_photos', 4.6, 1.5, false], ['hf_clock', 9.5, 1.3, false], ['xt_jar', 11.8, 2.4], ['f_rug_red', 7, 6, false], ['hf_wreath', 10.2, 2.6], ['hy_jar', 1.8, 7.9], ['hy_lantern', 12.2, 7.9, false]],
    [['xt_daybed', 2.5, 5.6], ['xt_cabinet', 10.5, 2.4], ['f_pictures', 7, 1.2, false], ['f_rug_round', 7.5, 5.8, false], ['xt_cushion', 5.5, 5.2, false], ['hf_wreath', 12.1, 7.9, false], ['hf_lotus', 12.1, 2.3], ['xt_jar', 1.8, 7.9]],
    [['f_shelf_jars', 2.5, 2.2], ['f_stove', 6.5, 2.4], ['f_stove_pot', 7.9, 2.4], ['o_woodtable', 9.2, 5.6], ['xt_jar', 2, 7.6], ['hy_jar', 12.3, 5.7], ['x_souppot', 9.2, 5.1, false]],
    [['cs_bed_thai', 3, 3], ['xt_cabinet', 8.5, 2.4], ['xt_jar', 12, 5.4], ['f_rug_blue', 7.5, 6.4, false], ['f_mirror', 12.2, 2.4], ['hf_wreath', 12.3, 8.2, false], ['hf_photos', 6, 1.4, false]],
    [['barrel', 5, 2.4], ['crate', 9, 2.4], ['hy_jar2', 12.2, 5.4], ['x_crate', 5, 6.2], ['hb_leaves', 9.5, 6.3, false], ['firewood', 2.2, 5.6], ['hy_puddle', 5, 7.9, false]],
    [['hf_coffin', 7, 2.9], ['hf_altar', 3.2, 3], ['hf_portrait', 10.6, 2.8], ['hf_lotus', 12.2, 2.5], ['hf_lotus', 1.7, 6.5], ['hf_incense', 5.2, 3.8, false], ['hf_rice', 8.9, 3.8, false], ['hf_mat', 7, 6.5, false], ['hf_bench', 11.4, 7.6], ['hf_wreath', 12.4, 5.7], ['hf_candle', 1.7, 3.1, false]]];
  for (let h = 0; h < HAUNT.n; h++) {
    const set6 = [];
    for (let k = 0; k < 6; k++) {
      const RW = 14, RH = 10, rx = RX0 + k * 18, ry = HAUNT.y0 + h * 14;
      rect(rx, ry, RW, RH, '#'); rect(rx + 1, ry + 1, RW - 2, RH - 2, 'i');
      const room = { id: `r_haunt${h}_${k}`, kind: 'room', bld: 'haunt', rk: 'haunt', hi: h, hk: k, label: `บ้านผีสิง · ${HR.ROOMS[k]}`, icon: '🏚️', area: 'temple',
        x: rx, y: ry, w: RW, h: RH, spawn: { x: rx + 7, y: ry + 7.4 }, exit: { x: -99, y: -99 }, outside: HAUNT.entry, doorPt: null, hours: null };
      room.furniture = FURN[k].map(([s, x, y]) => [s, rx + x, ry + y]);
      for (const [s, x, y, solid] of FURN[k]) {
        if (solid === false || SOFT.test(s) || !ATLAS.sprites[s]) continue;
        const w = SPR(s).w, row = ry + Math.floor(y - 0.45);
        for (let i = Math.floor(rx + x - w / 2 + 0.3); i <= Math.floor(rx + x + w / 2 - 0.3); i++) if (get(i, row) === 'i') set(i, row, 'o');
      }
      ROOMS.push(room); set6.push(room);
    }
    HR.SLOTS.forEach(([k, x, y], i) => STATIONS.push({ id: `hs${h}_${i}`, type: 'hdoor', i, label: 'ประตู', icon: '🚪', x: set6[k].x + x, y: set6[k].y + y, r: 1.3, area: set6[k].id }));   // which slots are doors (and where they lead) changes every round
    STATIONS.push({ id: `hx${h}`, type: 'hexit', label: 'ประตูหน้าบ้าน', icon: '🚪', x: set6[0].x + HR.EXIT[1], y: set6[0].y + HR.EXIT[2], r: 1.3, area: set6[0].id });
    HAUNT.rooms.push(set6);
  }
}
// 👽 secret: the admin's hideout (arcade colours). No street door: knock 10 times on the old pinball in the game centre. Rules: server/adminroom.js
const ADMINROOM = { id: 'r_admin', desk: null };
{ const arc = ROOMS.find(r => r.id === 'r_arcade'), RW = 16, RH = 12, rx = 366, ry = 176, mx = 8;
  rect(rx, ry, RW, RH, '#'); rect(rx + 1, ry + 1, RW - 2, RH - 2, 'i'); rect(rx + mx - 1, ry + RH - 1, 2, 1, 'D');
  const room = { id: 'r_admin', kind: 'room', bld: 'admin', rk: 'adminroom', label: 'ห้องลับแอดมิน', icon: '👽', area: 'town', x: rx, y: ry, w: RW, h: RH,
    spawn: { x: rx + mx, y: ry + RH - 2.3 }, exit: { x: rx + mx, y: ry + RH - 0.5 }, outside: { x: arc.x + 10, y: arc.y + 8.7 }, doorPt: null, hours: null };
  ROOMS.push(room);
  const items = [['br_neon', 8, 1.2, false], ['x_wclock', 12.5, 0.95, false], ['x_pcdesk', 8, 3.0], ['x_monitor', 6.1, 2.8], ['cl_lamp', 10.3, 2.8], ['x_gchair', 8, 4.3, false],
    ['ad_race', 1.9, 3.6], ['ad_claw', 3.7, 3.2], ['ad_pinball', 12.6, 3.4], ['ad_claw', 14.1, 3.2], ['f_rug_round', 8, 7.4, false], ['ad_neon', 8, 7.0, false],
    ['xl_sofab', 3.2, 8.4], ['x_beanbag', 5.4, 7.4, false], ['ad_hockey', 12.4, 7.8], ['ad_dance', 2.0, 6.0], ['x_plant', 1.6, 10.4], ['x_plant', 14.4, 10.4]];
  room.furniture = items.map(([s, x, y]) => [s, rx + x, ry + y]);
  for (const [s, x, y, solid] of items) {
    if (solid === false || SOFT.test(s) || y < 1.3 || !ATLAS.sprites[s]) continue;
    const w = SPR(s).w, row = ry + Math.floor(y - 0.45);
    for (let i = Math.floor(rx + x - w / 2 + 0.3); i <= Math.floor(rx + x + w / 2 - 0.3); i++) if (get(i, row) === 'i') set(i, row, 'o');
  }
  ADMINROOM.desk = { x: rx + mx, y: ry + 4.4 };
  STATIONS.push({ id: 'exit_admin', type: 'exit', room: room.id, label: 'ออกนอกอาคาร', icon: '🚪', x: rx + mx, y: ry + RH - 0.55, r: 1.2 });
  STATIONS.push({ id: 'ad_pinm', type: 'apin', room: arc.id, label: 'ตู้พินบอลเก่า', icon: '🕹️', x: arc.x + 9.8, y: arc.y + 7.9, r: .7 });
}
// ================================================================= home yards
// Every house stands in its own big private yard (Hay Day style): the door on the estate street leads into the yard,
// the house's own door in the yard leads inside. The yard is 3x3 zones; the middle column (house, lawn, gate) is open
// from the start and the six side zones are unlocked one by one for a rising price. Owners plant vegetable fields and
// lay out their garden with the same placement tool as the furniture indoors (floor 9 = the yard).
const YARD = { x0: YX0, w: 32, h: 26, zw: 10, zh: 8, start: [1, 4, 7], price: [25000, 40000, 60000, 85000, 115000, 150000] };
const YARDS = [];
for (const room of ROOMS.filter(r => r.rk === 'house' && !r.floor)) {
  const i = room.house, x = YX0 + (i % 4) * 34, y = 1 + Math.floor(i / 4) * 28, ox = x + 1, oy = y + 1;
  const yard = { id: 'yard' + i, kind: 'map', yard: 1, house: i, name: `สวนบ้านเลขที่ ${i + 1}`, x, y, w: YARD.w, h: YARD.h, ox, oy };
  rect(x, y, YARD.w, YARD.h, '.');
  for (let k = 0; k < YARD.w; k++) { set(x + k, y, 'T'); set(x + k, y + YARD.h - 1, 'T'); }
  for (let k = 0; k < YARD.h; k++) { set(x, y + k, 'T'); set(x + YARD.w - 1, y + k, 'T'); }
  const hb = BUILDINGS.find(b => b.house === i), sp = SPR(hb.sprite), front = oy + 6;
  const b = B('yh' + i, hb.sprite, ox + 10 + Math.floor((10 - sp.w) / 2), front, { label: '', icon: '🏠', deco: true, area: yard.id, yhouse: i });
  rect(b.x, b.y, b.w, b.h, 'B');
  pathDown(b, y + YARD.h - 1);
  const cx = Math.floor(b.x + b.w / 2);
  rect(cx - 2, y + YARD.h - 1, 4, 1, 'c');                            // a gap in the hedge of trees for the gate
  const door = { x: b.x + b.w / 2, y: front + .6 };
  STATIONS.push({ id: 'ydoor' + i, type: 'door', to: room.id, label: 'เข้าบ้าน', icon: '🏠', x: door.x, y: door.y, r: 1.5, area: yard.id, house: i, bld: hb.id });
  room.outside = { x: door.x, y: front + 1.2 };                       // walking out of the house puts you in your yard
  yard.spawn = { x: cx, y: y + YARD.h - 3 };
  const street = STATIONS.find(t => t.id === 'door_' + hb.id);
  street.yspawn = yard.spawn;                                          // the estate-street door opens onto the yard
  GATES['yardout' + i] = { x: street.x, y: street.y + .6 };
  STATIONS.push({ id: 'ygate' + i, type: 'gate', to: 'yardout' + i, label: 'ออกไปถนนหมู่บ้าน', icon: '🏘️', x: cx, y: y + YARD.h - 1.7, r: 1.4, area: yard.id });
  for (const z of [0, 2, 3, 5, 6, 8]) {
    const c = z % 3, r = Math.floor(z / 3);
    STATIONS.push({ id: `yzone${i}_${z}`, type: 'yzone', idx: i, z, label: 'ขยายพื้นที่สวน', icon: '🔓', x: c === 0 ? ox + 10.9 : ox + 19.1, y: oy + r * YARD.zh + (r === 0 ? 7.2 : 4), r: 1.2, area: yard.id });
  }
  for (let ty = y; ty < y + YARD.h; ty++) for (let tx = x; tx < x + YARD.w; tx++) if (grid[ty][tx] === 'T') TREES.push([tx, ty, TREE_KINDS[(tx * 7 + ty * 13) % TREE_KINDS.length]]);
  YARDS.push(yard);
}
// which zone of a yard a spot (in yard-relative tiles) falls in
const yardZone = (x, y) => Math.max(0, Math.min(2, Math.floor((x - 1) / YARD.zw))) + 3 * Math.max(0, Math.min(2, Math.floor((y - 1) / YARD.zh)));
// 🏴 gang HQ insides (server/gdecor.js): one room + one garden per HQ slot, east of the home rooms (x 424+).
// Each slot is built at the Lv.10 size; the server walls off what the gang's house level hasn't opened yet
// (bottom-centred, so the door and the gates stay put). The gang's decor is stored on the gang (gang bank only).
const GHQ_N = 6, GHQ_ROOMS = [], GHQ_YARDS = [], GHQ_MAX = { room: [44, 26], yard: [50, 38] };
for (let k = 0; k < GHQ_N; k++) {
  const [YW, YH] = GHQ_MAX.yard, [RW, RH] = GHQ_MAX.room, x = 424 + (k % 3) * 51, y = 281 + Math.floor(k / 3) * 67;   // garden on top, room under it
  const yd = { id: 'gyard' + k, kind: 'map', gyard: 1, gs: k, name: 'สวนแก๊ง', x, y, w: YW, h: YH };
  rect(x, y, YW, YH, '.');
  for (let i = 0; i < YW; i++) { set(x + i, y, 'T'); set(x + i, y + YH - 1, 'T'); }
  for (let i = 0; i < YH; i++) { set(x, y + i, 'T'); set(x + YW - 1, y + i, 'T'); }
  for (let ty = y; ty < y + YH; ty++) for (let tx = x; tx < x + YW; tx++) if (grid[ty][tx] === 'T') TREES.push([tx, ty, TREE_KINDS[(tx * 7 + ty * 13) % TREE_KINDS.length]]);
  yd.spawn = { x: x + YW / 2, y: y + YH - 3 };
  const rx = x + 3, ry = y + YH + 1, mx = RW / 2;
  rect(rx, ry, RW, RH, '#'); rect(rx + 1, ry + 1, RW - 2, RH - 2, 'i'); rect(rx + mx - 1, ry + RH - 1, 2, 1, 'D');
  const room = { id: 'r_ghq' + k, kind: 'room', bld: 'ghq', rk: 'ghq', gs: k, label: 'ฐานแก๊ง', icon: '🏴', area: 'town', x: rx, y: ry, w: RW, h: RH,
    spawn: { x: rx + mx, y: ry + RH - 2.3 }, exit: { x: rx + mx, y: ry + RH - 0.5 }, outside: { x: 50, y: 36.6 }, doorPt: null, hours: null, furniture: [] };
  ROOMS.push(room); GHQ_ROOMS.push(room); GHQ_YARDS.push(yd);
  GATES['ghqg' + k] = yd.spawn; GATES['ghqr' + k] = { x: rx + mx + 10, y: ry + RH - 2.3 };   // inside the Lv.1 part (26 wide, centred)
  STATIONS.push({ id: 'exit_ghq' + k, type: 'exit', room: room.id, label: 'ออกนอกอาคาร', icon: '🚪', x: rx + mx, y: ry + RH - 0.55, r: 1.2 });
  STATIONS.push({ id: 'ghqg' + k, type: 'gate', to: 'ghqg' + k, label: 'ไปสวนแก๊ง', icon: '🌳', x: rx + mx + 10.5, y: ry + RH - 1.6, r: 1.2, area: room.id });
  STATIONS.push({ id: 'ghqr' + k, type: 'gate', to: 'ghqr' + k, label: 'กลับเข้าฐานแก๊ง', icon: '🏴', x: x + YW / 2, y: y + YH - 1.7, r: 1.4, area: yd.id });
}
// the room a house floor lives in, and where you arrive on it
const floorRoom = (house, fl) => ROOMS.find(r => r.rk === 'house' && r.house === house && (r.floor || 1) === fl);
// ================================================================= AMUSEMENT PARK: rides you sit on for a while; every second on a ride
// gives back energy, health and happiness. A ticket buys a few minutes; walking away gets you off.
// k: ride, cx/cy: centre of its footprint, w/h: footprint (solid), cap: riders at once, price: ticket, mins: ticket length,
// gain: per second while riding
const POOL = {};   // the park pool's water (filled in below): swimmers move freely inside it, nobody else (and no vehicle) can enter
const JOB_PAY_MUL = 1.2;   // 💰 every career's work pay x this (5 ธ.ค.: +20%)
const ENERGY_MUL = 0.6;   // every energy cost (jobs, quests, fishing...) x this (was 0.9, 1.3: players ran dry too fast)
const RIDES = {   // energy per second halved (8 Dec balance: 120+/min made beds, chef food and the gang HQ pointless)
  carousel: { name: 'ม้าหมุน', icon: '🎠', price: 0, mins: 3, cap: 6, gain: { energy: 1.0, health: 0.8, happy: .3 }, desc: 'นั่งม้าหมุนชิลๆ พลังงานคืนไว' },
  ferris:   { name: 'ชิงช้าสวรรค์', icon: '🎡', price: 0, mins: 4, cap: 8, gain: { energy: 0.9, health: 1.2, happy: .35 }, desc: 'ขึ้นไปชมวิวทั้งสวน ได้ทุกอย่างสมดุล' },
  coaster:  { name: 'รถไฟเหาะ', icon: '🎢', price: 0, mins: 2, cap: 6, gain: { energy: 0.6, health: 0.4, happy: .8 }, desc: 'หวาดเสียว! ความสุขพุ่งที่สุด' },
  pool:     { name: 'สระว่ายน้ำ', icon: '🏊', price: 0, mins: 4, cap: 10, gain: { energy: 1.2, health: 2.2, happy: .3 }, desc: 'ว่ายน้ำคลายร้อน ฟื้นเลือดดีที่สุด' },
  bumper:   { name: 'รถบั๊มพ์', icon: '🚗', price: 0, mins: 2, cap: 4, gain: { energy: 0.6, health: 0.4, happy: .6 }, desc: 'ขับชนกันสนุกๆ' },
  shooting: { name: 'เกมยิงเป้า', icon: '🎯', price: 0, mins: 2, cap: 3, gain: { energy: 0.5, health: 0.4, happy: .45 }, desc: 'ยิงเป้าเล่นเพลินๆ ราคาถูก' },
};
{
  const X = PARK.x, Y = PARK.y, P = PARK;
  rect(P.x, P.y, P.w, P.h, '.');
  for (let x = P.x; x < P.x + P.w; x++) { set(x, P.y, 'T'); set(x, P.y + P.h - 1, 'T'); }
  for (let y = P.y; y < P.y + P.h; y++) { set(P.x, y, 'T'); set(P.x + P.w - 1, y, 'T'); }
  // compact layout (40 x 28): rides on both sides of one promenade, a shopping street along the south with a minimart,
  // and two short walks joining them, so everything is a few steps apart
  rect(X + 1, Y + 10, 38, 3, 'k');                                   // the promenade (west gate to east)
  rect(X + 22, Y - 2, 4, 12, 'k');                                   // 🎡 north (top) entrance into the amusement park
  rect(X + 15, Y + 13, 2, 9, 'k'); rect(X + 27, Y + 13, 2, 9, 'k');   // walks down to the shopping street
  rect(X + 1, Y + 22, 38, 2, 'k');                                   // the shopping street
  const ride = (k, cx, cy, w, h, solid = true) => {
    const R = RIDES[k], x0 = Math.round(cx - w / 2), y0 = Math.round(cy - h / 2);
    if (solid) rect(x0, y0, w, h, 'o');
    const sy = y0 + h + .6;
    rect(Math.floor(cx) - 1, y0 + h, 2, Math.max(0, Y + 10 - (y0 + h)), 'k');   // a short path from the ride to the promenade (north side)
    STATIONS.push({ id: 'ride_' + k, type: 'ride', k, label: R.name, icon: R.icon, x: cx, y: sy, r: 1.8, area: 'park', cx, cy, w, h });
  };
  ride('carousel', X + 7, Y + 5, 8, 6);
  ride('ferris', X + 18, Y + 5, 8, 8);
  ride('coaster', X + 32, Y + 5, 12, 6);
  // south side: rides open toward the promenade, so their stations sit on their north edge
  const rideS = (k, cx, cy, w, h, solid = true) => {
    const R = RIDES[k], x0 = Math.round(cx - w / 2), y0 = Math.round(cy - h / 2);
    if (solid) rect(x0, y0, w, h, 'o');
    rect(Math.floor(cx) - 1, Y + 13, 2, Math.max(0, y0 - (Y + 13)), 'k');
    STATIONS.push({ id: 'ride_' + k, type: 'ride', k, label: R.name, icon: R.icon, x: cx, y: y0 - .4, r: 1.8, area: 'park', cx, cy, w, h, top: 1 });
  };
  // the pool: a tiled deck round the water; swimmers move about freely in the water (it is not walkable on foot)
  rect(X + 2, Y + 14, 13, 8, 'k'); rect(X + 3, Y + 15, 11, 6, 'w'); rect(X + 8, Y + 13, 2, 1, 'k');
  POOL.x0 = X + 3; POOL.y0 = Y + 15; POOL.x1 = X + 14; POOL.y1 = Y + 21;
  STATIONS.push({ id: 'ride_pool', type: 'ride', k: 'pool', label: RIDES.pool.name, icon: RIDES.pool.icon, x: X + 8.5, y: Y + 13.6, r: 2, area: 'park', cx: X + 8.5, cy: Y + 18, w: 11, h: 6, top: 1, swim: 1 });
  rideS('bumper', X + 22, Y + 17, 10, 6, false);
  { const x0 = X + 17, y0 = Y + 14; rect(x0, y0, 10, 6, 'k'); for (let i = 0; i < 10; i++) { set(x0 + i, y0, 'o'); set(x0 + i, y0 + 5, 'o'); } for (let j = 0; j < 6; j++) { set(x0, y0 + j, 'o'); set(x0 + 9, y0 + j, 'o'); } }   // the bumper car floor
  // (🎯 the shooting gallery was taken out)
  // the shopping street: a minimart, the snack & souvenir kiosk, food trucks and drinks
  const shop = (sp, cx, w, sc) => { PROPS.push({ s: sp, x: X + cx, y: Y + 26.8, sc }); rect(Math.round(X + cx - w / 2), Y + 24, w, 3, 'o'); };
  shop('b_cs1_f', 5, 6, 1);   // 🏪 full size, like the town's minimarts
  STATIONS.push({ id: 'pmart', type: 'cstore', label: 'มินิมาร์ทสวนสนุก', icon: '🏪', x: X + 5, y: Y + 23.4, r: 1.8, area: 'park' });
  shop('kiosk', 10.5, 2);
  STATIONS.push({ id: 'pshop', type: 'pshop', label: 'ร้านขนม & ของฝากสวนสนุก', icon: '🍿', x: X + 10.5, y: Y + 23.4, r: 1.8, area: 'park' });
  shop('foodtruck', 15, 3); shop('icecream', 20, 3, .8); shop('cartstall', 24.5, 2); shop('b_cafe2_f', 31, 4, .55);

  STATIONS.push({ id: 'balloon', type: 'balloon', label: 'ร้านลูกโป่ง', icon: '🎈', x: X + 27.5, y: Y + 23.4, r: 1.5, area: 'park' });   // 🎈 the balloon seller on the shopping street
  prop('signpost', X + 4.2, Y + 9.9);
  for (const [x, y] of [[X + 12, Y + 9.4], [X + 24, Y + 9.4], [X + 24, Y + 13.4], [X + 37, Y + 13.4], [X + 6, Y + 21.4]]) { prop('o_bench', x, y, false); STATIONS.push({ id: 'seat_p' + x + '_' + y, type: 'seat', label: 'ม้านั่งในสวนสนุก', icon: '🪑', x, y: y + .2, r: .7, area: 'park' }); }
  for (const [x, y] of [[X + 6, Y + 9.9], [X + 14.5, Y + 9.9], [X + 26, Y + 9.9], [X + 38, Y + 9.9], [X + 14.4, Y + 14.2], [X + 29.6, Y + 14.2], [X + 1.6, Y + 22.3], [X + 38, Y + 22.3]]) prop('o_lampball', x, y);
  for (let y = P.y; y < P.y + P.h - 1; y++) for (let x = P.x; x < P.x + P.w; x++) if (grid[y][x] === 'T') TREES.push([x, y, TREE_KINDS[(x * 7 + y * 13) % TREE_KINDS.length]]);
  // the way in from town: an arch at the south edge, where the main road leaves town (like the farm and the housing estate)
  for (let i = TREES.length - 1; i >= 0; i--) if (TREES[i][0] >= 50 && TREES[i][0] <= 58 && TREES[i][1] >= 52 && TREES[i][1] <= 61) { set(TREES[i][0], TREES[i][1], '.'); TREES.splice(i, 1); }   // clear the ground in front of the arch
  for (let i = PROPS.length - 1; i >= 0; i--) if (PROPS[i].s === 'o_topiary' && PROPS[i].x === 56.4 && PROPS[i].y === 54) { set(56, 53, '.'); PROPS.splice(i, 1); }
  rect(51, 55, 6, 2, 'c');                                                            // cobblestone from the avenue to the arch
  rect(49, 76, 2, 14, '='); for (let i = TREES.length - 1; i >= 0; i--) if (TREES[i][1] >= 88 && TREES[i][0] >= 47 && TREES[i][0] <= 52) TREES.splice(i, 1);   // a gap in the tree line for the road
  for (let i = TREES.length - 1; i >= 0; i--) if (TREES[i][1] >= Y - 4 && TREES[i][1] <= Y + 1 && TREES[i][0] >= X + 21 && TREES[i][0] <= X + 26) { set(TREES[i][0], TREES[i][1], '.'); TREES.splice(i, 1); }   // clear trees for park top entrance
}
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
// 🏮 Loy Krathong 2569 (the festival night is Tue 24 Nov 2569): float a krathong at the lake landing, release a sky lantern at the
// temple. Floating on 3 different days during the event gives the Thai festival outfit; the festival day pays double.
const LK = { id: 'lk2569', start: Date.parse('2026-11-21T00:00:00+07:00'), end: Date.parse('2026-11-30T00:00:00+07:00'), day: '2026-11-24', need: 3, outfit: 'loykrathong',
  kinds: { leaf: { name: 'กระทงใบตอง', price: 40, sp: 'kr_leaf' }, bread: { name: 'กระทงขนมปัง (ปลากินได้)', price: 40, sp: 'kr_bread' }, lotus: { name: 'กระทงดอกบัว', price: 120, sp: 'kr_lotus' } },
  daily: 3, sky: 30,   // rewarded floats per day; sky lantern price (the first one on the festival day is free)
  deco: [['lights', 31.5, 61.9, 1.7], ['lanna', 27.4, 61.5, 1.5], ['lanna', 29, 61.5, 1.5], ['lanna', 39.4, 61.5, 1.5], ['lanna', 41, 61.5, 1.5],
    ['lanna', 24.5, 65.2, 1.3], ['lanna', 27.5, 65.2, 1.3], ['lanna', 35.5, 65.2, 1.3], ['lanna', 38.5, 65.2, 1.3]] };
STATIONS.push({ id: 'lk_float', type: 'lk', label: 'ท่าลอยกระทง', icon: '🪷', x: 26.5, y: 58.6, r: 2.2, area: 'town', fy: 60.4, fw: 2.5 });
STATIONS.push({ id: 'merit_t', type: 'merit', pool: 'temple', label: 'ปล่อยปลาทำบุญ', icon: '🙏', x: TEMPLE.x + 21.5, y: TEMPLE.y + 28.6, r: 2, area: 'temple' });   // south side of the lotus pond: let fish go for merit (no rod needed)
STATIONS.push({ id: 'lk_float_t', type: 'lk', label: 'ท่าลอยกระทงสระบัววัด', icon: '🪷', x: TEMPLE.x + 21.5, y: TEMPLE.y + 19.6, r: 2, area: 'temple', fy: TEMPLE.y + 20.7, fw: 1.5 });   // the temple's lotus pond
LK.decoT = [['lanna', TEMPLE.x + 16, TEMPLE.y + 19.4, 1.4], ['lanna', TEMPLE.x + 27, TEMPLE.y + 19.4, 1.4], ['lanna', TEMPLE.x + 16, TEMPLE.y + 27.6, 1.4], ['lanna', TEMPLE.x + 27, TEMPLE.y + 27.6, 1.4], ['lights', TEMPLE.x + 21.5, TEMPLE.y + 18.9, 2]];
LK.ponds = { town: [23, 64.4, 40, 65.6], temple: [TEMPLE.x + 18, TEMPLE.y + 20.6, TEMPLE.x + 25, TEMPLE.y + 21.4] };
STATIONS.push({ id: 'lk_sky', type: 'lksky', label: 'ปล่อยโคมลอย', icon: '🏮', x: TEMPLE.x + 22, y: TEMPLE.y + 15.2, r: 2, area: 'temple' });
// 🎪 the temple fair (งานวัด) for the Loy Krathong weeks, in the temple grounds in front of the ordination hall: a food court on the
// west lawn (stalls round a ring of tables, under a red arch), game stalls along the main walk, more snacks east of the courtyard.
// Food stalls sell real food; the game stalls (balloon darts, ring toss, duck fishing) are mini-games.
// Built only when the server starts before the festival ends (the next deploy after it takes them down).
const FAIR = { on: Date.now() < LK.end, x: TEMPLE.x, y: TEMPLE.y, w: TEMPLE.w, h: TEMPLE.h, deco: [], games: {
  darts: { name: 'ปาเป้าลูกโป่ง', price: 20, min: 3, max: 6, pay: [0, 10, 20, 35, 50, 80, 120] },
  ring: { name: 'ปาห่วงขวด', price: 20, min: 3, max: 3, pay: [0, 25, 60, 150] },
  fish: { name: 'ตกเป็ดน้อย', price: 20, min: 18, max: 10, pay: [0, 8, 16, 24, 32, 42, 54, 66, 80, 95, 110] } } };
if (FAIR.on) {
  const F = FAIR, X = TEMPLE.x, Y = TEMPLE.y, deco = (sp, x, y, z = 0) => F.deco.push([sp, X + x, Y + y, z]);
  const keep = (arr, f) => { const k = arr.filter(f); arr.length = 0; arr.push(...k); };
  // the west lawn becomes the fairground: two lanes of stalls behind a red arch on the main walk
  const inW = (x, y) => x >= X + 1 && x <= X + 12 && y >= Y + 1 && y <= Y + 15.99;
  keep(TREES, t => !inW(t[0], t[1])); keep(PROPS, p => !inW(p.x, p.y - .5));
  keep(PROPS, p => !(['bush2', 'o_potflower', 'flowerbed'].includes(p.s) && p.y > Y + 10 && p.y < Y + 13.5 && p.x > X + 14 && p.x < X + 30));   // clear the hall's front corners
  for (let y = Y + 1; y <= Y + 13; y++) for (let x = X + 1; x <= X + 12; x++) set(x, y, 's');   // a sand fairground
  rect(X + 1, Y + 14, 12, 2, 's'); rect(X + 1, Y + 5, 12, 3, 's'); rect(X + 1, Y + 10, 12, 3, 's'); rect(X + 5, Y + 13, 4, 1, 's');   // trodden sand lanes
  const stall = (sp, x, y, st) => { deco(sp, x, y); rect(Math.round(X + x - 1.5), Math.ceil(Y + y) - 2, 3, 2, 'o'); STATIONS.push({ area: 'temple', x: X + x, y: Y + y + .95, r: 1.6, fair: 1, ...st }); };
  const food = (sp, x, y, id, label, icon, items) => stall(sp, x, y, { id, type: 'pshop', label, icon, items });
  const game = (sp, x, y, k, icon) => stall(sp, x, y, { id: 'fair_' + k, type: 'fairgame', k, label: F.games[k].name, icon });
  // back lane: snacks (4 stalls shoulder to shoulder)
  food('s_cotton', 2.5, 4.4, 'fair_cotton', 'ร้านสายไหม', '🍭', ['cottoncandy', 'popcorn']);
  food('s_grill', 5.5, 4.4, 'fair_grill', 'ลูกชิ้นปิ้ง ไส้กรอกอีสาน', '🍢', ['meatball', 'sausage']);
  food('s_kanomkrok', 8.5, 4.4, 'fair_krok', 'ขนมครกหอมๆ', '🥞', ['kanomkrok', 'thaitea']);
  food('s_coconut', 11.5, 4.4, 'fair_coconut', 'ไอติมกะทิมะพร้าว', '🥥', ['coconutice']);
  // middle lane: a game between two food stalls (gaps between them join the lanes)
  food('s_eggs', 2.5, 9.4, 'fair_eggs', 'ไข่นกกระทา', '🍳', ['quaileggs', 'sausage']);
  game('s_ring', 6.5, 9.4, 'ring', '⭕');
  food('s_dessert', 10.5, 9.4, 'fair_dessert', 'ขนมไทยงานวัด', '🍡', ['kanomthai', 'luukchup', 'thaitea']);
  // front, on the main walk: the arch in the middle, a game stall each side
  game('s_darts', 2.5, 14.4, 'darts', '🎈'); game('s_fish', 11, 14.4, 'fish', '🦆');
  deco('f_arch', 6.5, 14.6); set(X + 4, Y + 14, 'o'); set(X + 9, Y + 14, 'o');
  // either side of the hall steps
  food('s_glass', 15, 10.4, 'fair_glass', 'ตู้ขนมหวาน', '🍰', ['luukchup', 'kanomthai', 'coconutice']);
  food('s_sweets', 28, 10.4, 'fair_sweets', 'ของว่างงานวัด', '🥟', ['meatball', 'quaileggs', 'thaitea']);
  // lights over both lanes, lantern poles, balloons, a few tables to eat at
  deco('f_lights', 4.5, 7.6, 2.4); deco('f_lights', 9, 7.6, 2.4); deco('f_lights', 4.5, 12.6, 2.4); deco('f_lights', 9, 12.6, 2.4);
  for (const [x, y] of [[1.6, 1.9], [12.4, 1.9]]) { deco('f_pole', x, y); set(X + Math.floor(x), Y + Math.floor(y - .5), 'o'); }
  deco('f_balloons', 4.2, 13.2); deco('f_speaker', 12.4, 12.6); deco('f_teddy', 8.7, 13.4); deco('f_bin', 1.6, 12.6);
}
{
  // the way in: the haunted stilt house where the sala stood, a funeral tent on the lawn, banana trees all round
  const T0 = TEMPLE, hp = (k, x, y, solid = true) => { if (!ATLAS.sprites[k]) return; PROPS.push({ s: k, x: T0.x + x, y: T0.y + y }); if (solid) set(T0.x + Math.floor(x), T0.y + Math.floor(y - .5), 'o'); };
  if (ATLAS.sprites.hh_house) { PROPS.push({ s: 'hh_house', x: T0.x + 7.5, y: T0.y + 25.9 }); rect(T0.x + 5, T0.y + 22, 6, 4, 'o'); }
  else { PROPS.push({ s: 'b_stilthouse', x: T0.x + 7.5, y: T0.y + 25.9, sc: .7 }); rect(T0.x + 5, T0.y + 22, 6, 4, 'o'); }
  for (const [k, x, y, so] of [['hy_tent', 4, 30.3, false], ['hy_chairs', 4, 30.4, false], ['hy_cooler', 6.6, 30.5], ['hy_wreath', 6.4, 26.9, false], ['hy_wreath', 10.4, 26.9, false],
    ['hy_spirit', 11.8, 29.6], ['hy_jar', 2, 25.6], ['hy_jar2', 12.4, 24.9], ['hy_puddle', 9.4, 29.5, false], ['hy_lantern', 10.9, 27.4, false],
    ['hb_dry', 1.8, 21.6], ['hb_fruit', 12, 22.2], ['hb_clump', 12.6, 27], ['hb_sash', 8.6, 30.7], ['hb_young', 13.2, 28.4, false],
    ['hb_leaves', 5.6, 27.4, false]]) hp(k, x, y, so);
  STATIONS.push({ id: 'haunt', type: 'haunt', label: 'บ้านผีสิง (เรือนไม้ร้าง)', icon: '🏚️', x: HAUNT.entry.x, y: HAUNT.entry.y, r: 1.7, area: 'temple' });
}
// ☠️ ป่าพิษ (2 Dec): a mid-sized toxic forest on the old farm's free ground, reached from the end of the west road.
// Only the ground is fixed here; the rocks, ore and dead trees are rolled for each player every time they walk in (server/index.js).
const TOXIC = { id: 'toxic', kind: 'map', name: 'ป่าพิษ', x: 114, y: 54, w: 48, h: 38, toxic: 1 };
{
  const X = TOXIC.x, Y = TOXIC.y;   // (its ground, trees and scenery: server/toxicplan.js)
  STATIONS.push({ id: 'gate_town_x', type: 'gate', to: 'town_from_toxic', label: 'กลับเข้าเมือง', icon: '🏙️', x: X + 2, y: Y + 19, r: 1.6, area: 'toxic' });
  GATES.toxic_in = { x: X + 4.5, y: Y + 19 }; GATES.town_from_toxic = { x: 3.5, y: 32 };
  prop('tx_way', .9, 33.1, false); Object.assign(PROPS[PROPS.length - 1], { sc: .83, sy: 29 });                                                               // the forest gate on the town side
  STATIONS.push({ id: 'gate_toxic', type: 'gate', to: 'toxic_in', label: 'ไปป่าพิษ ☠️ (ต้องใส่ชุด PPE)', icon: '☠️', x: 1.2, y: 32.4, r: 1.2, area: 'town' });
}
const AREAS = [TOWN, HOUSING, PARK, TEMPLE, FIELD, TOXIC, ...ROOMS, ...YARDS, ...GHQ_YARDS];
const areaAt = (x, y) => AREAS.find(r => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) || null;
const roomAt = (x, y) => { const a = areaAt(x, y); return a && a.kind === 'room' ? a : null; };
const ZONES = [PARK, FIELD];   // parts of a map with their own rules (rides, the ball); areaAt still says 'town' there
const zoneAt = (x, y) => ZONES.find(r => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) || areaAt(x, y);
for (const s of STATIONS) { if (!s.area) s.area = areaAt(s.x, s.y)?.id; const z = AREAS.find(r => r.id === s.area); if (z?.in) { s.zone = s.area; s.area = z.in; } }
const TILES = grid.map(r => r.join(''));
// change one map tile at runtime (town projects: a finished bridge becomes walkable, a building's base becomes solid)
const setTile = (x, y, c) => { if (!grid[y] || grid[y][x] === undefined || grid[y][x] === c) return false; grid[y][x] = c; TILES[y] = grid[y].join(''); return true; };
const SOLID = 'wBT# og';
const isSolidTile = (tx, ty) => tx < 0 || ty < 0 || tx >= W || ty >= H || SOLID.includes(grid[ty][tx]);
const RADIUS = 0.3;
function blocked(x, y, r = RADIUS) {
  return isSolidTile(Math.floor(x - r), Math.floor(y - r)) || isSolidTile(Math.floor(x + r), Math.floor(y - r)) ||
         isSolidTile(Math.floor(x - r), Math.floor(y + r)) || isSolidTile(Math.floor(x + r), Math.floor(y + r));
}
const SPAWN = { x: 50, y: 36.6 };
const NB_SPAWN = { x: 53.2, y: 30.6 };   // 🐣 newcomers start on the town square, between the fountain and พี่ฟ้า (user-set 22 Dec; before: the lake's edge)
const LAKE_EDGE = { x: 72.2, y: 52.6 };   // 🎣 the lake's edge (water just east): the way out of the haunted house, and `nbwater` in public/navmaps.js
// a seat whose spot is walled in on every side would trap whoever sits there (the joystick just rubber-bands): move it to the nearest spot with a free way out
{
  const clear = (x0, y0, x1, y1) => { const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 0.2)); for (let i = 1; i <= n; i++) if (blocked(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, i === n ? RADIUS - 0.04 : RADIUS - 0.12)) return false; return true; };
  const open = (x, y) => { let k = 0; for (let i = 0; i < 8; i++) if (clear(x, y, x + Math.cos(i * Math.PI / 4) * .15, y + Math.sin(i * Math.PI / 4) * .15)) k++; return k; };
  for (const st of STATIONS) {
    if (st.type !== 'seat' || open(st.x, st.y) > 0) continue;
    let best = null;
    for (let dx = -1.5; dx <= 1.5; dx += .1) for (let dy = -1.5; dy <= 1.5; dy += .1) {
      const x = st.x + dx, y = st.y + dy, d = Math.hypot(dx, dy);
      if ((!best || d < best.d) && !blocked(x, y) && open(x, y) === 8) best = { d, x: +x.toFixed(2), y: +y.toFixed(2) };
    }
    if (best) { st.x = best.x; st.y = best.y; }
  }
}

// ================================================================= street life, round 5 (new prop art): wheelie bins beside the shops,
// traffic cones round the buildings closed for renovation, bikes parked by the school, kegs at the bar door. Nothing is solid
// (no path is blocked) and each piece only goes on a free tile, so everything older stays exactly where it was.
{
  const free = (x, y) => '.c'.includes(get(Math.floor(x), Math.floor(y - .5)) || '#') && !PROPS.some(q => Math.hypot(q.x - x, q.y - y) < 1.1) && !STATIONS.some(q => Math.hypot(q.x - x, q.y - y) < 1.6);
  const put = (sp, x, y) => { if (free(x, y)) { PROPS.push({ s: sp, x, y }); return true; } return false; };
  const town = BUILDINGS.filter(b => (!b.area || b.area === 'town') && b.house === undefined && !/^vh/.test(b.id) && b.x < TOWN.x + TOWN.w);
  let i = 0;
  for (const b of town) {
    if (b.renov) { for (const [dx, dy] of [[-.6, .6], [b.w + .6, .6], [-.6, -b.h / 2], [b.w + .6, -b.h / 2]]) put('i_cone', b.x + dx, b.y + b.h + dy); continue; }
    if (b.deco || b.w < 4) continue;
    const sx = (i++ % 2) ? b.x - .55 : b.x + b.w + .55, y = b.y + b.h - .3;   // bins tucked against a side wall, not in front of the door
    if (free(sx, y) && free(sx, y - .8)) { put('i_bin_yellow', sx, y - .8); PROPS.push({ s: 'i_bin_blue', x: sx, y }); }
  }
  const at = id => BUILDINGS.find(b => b.id === id);
  { const b = at('school'); if (b) for (let k = 0; k < 3; k++) put('i_bike', b.x + b.w + .9, b.y + b.h - .4 - k * .9); }
  { const b = at('bar'); if (b) { put('br_barrel2', b.x - .5, b.y + b.h + .1); put('br_barrel', b.x - .5, b.y + b.h - .7); } }
  { const b = at('inn'); if (b) put('i_plant', b.x + .5, b.y + b.h + .2); }
  { const b = at('flower'); if (b) { put('i_vase', b.x - .4, b.y + b.h + .1); put('i_watering', b.x + b.w + .5, b.y + b.h + .1); } }
}

// ================================================================= way-finding, round 6: the far corners show from afar - a lit walk
// down the avenue to the amusement park, lamps and flowers at the gym and the 2nd pet shop, lanterns by the bar. Nothing solid, free grass only.
{
  const free = (x, y) => get(Math.floor(x), Math.floor(y - .5)) === '.' && !PROPS.some(q => Math.hypot(q.x - x, q.y - y) < 1.2) && !STATIONS.some(q => Math.hypot(q.x - x, q.y - y) < 1.5) && !TREES.some(t => Math.hypot(t[0] + .5 - x, t[1] + .5 - y) < 1.4);
  const put = (s, x, y) => free(x, y) && PROPS.push({ s, x, y });
  for (let y = 80; y <= 88; y += 3) { put('o_lantern', 47.5, y + .95); put('o_lantern', 52.5, y + .95); }
  for (let y = 81; y <= 87; y += 3) { put('o_flowerbed', 46.5, y + .9); put('o_flowerbed', 53.5, y + .9); }
  for (const id of ['gym1', 'pet2']) { const b = BUILDINGS.find(q => q.id === id); if (!b) continue; const y = b.y + b.h + .9;
    put('o_lampball', b.x - .6, y); put('o_lampball', b.x + b.w + .6, y); put('o_flowerbed', b.x + 1, y); put('o_flowerbed', b.x + b.w - 1, y); }
  { const b = BUILDINGS.find(q => q.id === 'bar'); if (b) for (const dx of [-1.6, b.w + 1]) put('o_lantern', b.x + dx, b.y + b.h - .1); }
  // round 7: the whole town dressed up (props only, nothing solid)
  const at = id => BUILDINGS.find(q => q.id === id);
  const put2 = (sp, x, y) => '.,'.includes(get(Math.floor(x), Math.floor(y - .5)) || '#') && get(Math.floor(x), Math.floor(y - 1.5)) !== '=' && !PROPS.some(q => Math.hypot(q.x - x, q.y - y) < 1.1) && !STATIONS.some(q => Math.hypot(q.x - x, q.y - y) < 1.5) && PROPS.push({ s: sp, x, y });   // grass or pavement, still never on a path or a station
  for (const id of ['police', 'fire', 'school', 'bank', 'inn']) { const b = at(id); if (b) { put2('o_potpalm', b.x - .8, b.y + b.h + .9); put2('o_potpalm', b.x + b.w + .8, b.y + b.h + .9); } }   // the civic street
  const side = (id, sp, l) => { const b = at(id); if (b) for (const x of l ? [b.x + .6, b.x - .9, b.x + b.w - .6] : [b.x + b.w - .6, b.x + b.w + .9, b.x + .6]) if (put2(sp, x, b.y + b.h + .9)) break; };   // the pavement by the shop's corner, clear of its door
  side('flower', 'o_lplanter', 1); side('restaurant', 'o_woodtable', 1);
  side('furnshop', 'o_planter', 0); side('market', 'o_flowercart', 1); side('toolshop', 'o_lplanter', 0);
  // signs that say where things are, murals on short brick walls, lotus on the lake (krathong and lanterns in the festival weeks)
  if (ATLAS.sprites.o_signpost4) {
    for (const [x, y] of [[44.6, 41.9], [55.4, 41.9], [41.4, 38.9]]) if (put2('o_signpost4', x, y)) { Object.assign(PROPS[PROPS.length - 1], { sc: .6, txt: 'สวนสนุก ↓|ทะเลสาบ ↙|ยิม ↗|วัด ↑', ty: 1.55 }); break; }
    if (put2('o_signboard', 54.6, 88.9)) Object.assign(PROPS[PROPS.length - 1], { sc: .65, txt: 'สวนสนุก|↓', ty: 1.45 });
    { const b = at('gym1'); if (b && put2('o_signarrow', b.x - 1.8, b.y + b.h + 2.9)) Object.assign(PROPS[PROPS.length - 1], { sc: .8, txt: 'ฟิตเนส', ty: 1.0 }); }
    for (const [x, y, s] of [[69, 38, 'o_mural_sea'], [88, 101, 'o_mural_cat']]) {
      let ok = true; for (let i = 0; i < 5; i++) if (get(x + i, y) !== '.') ok = false;
      if (ok) { for (let i = 0; i < 5; i++) set(x + i, y, 'g'); PROPS.push({ s, x: x + 2.5, y: y + 1 }); }   // a solid short wall
    }
    const wet = (x, y) => get(Math.floor(x), Math.floor(y - .3)) === 'w';
    for (const [x, y, s] of [[12, 66, 'w_lotus'], [16.5, 72, 'w_lotus2'], [24, 74.5, 'w_lotus'], [36, 72, 'w_lotus2'], [40, 66.5, 'w_lotus'], [28.5, 70, 'w_lotus2'], [17, 65, 'w_lotus'], [77, 53, 'w_lotus'], [83, 55.5, 'w_lotus2']]) if (wet(x, y)) PROPS.push({ s, x, y });
    for (const [x, y, s] of [[22.5, 68, 'w_krathong'], [27, 66, 'w_krathong'], [31, 73, 'w_lantern'], [35, 67, 'w_krathong'], [19.5, 70.5, 'w_lantern'], [26, 71, 'w_lantern']]) if (wet(x, y)) PROPS.push({ s, x, y, until: LK.end });
  }
  for (const id of ['casino', 'bar']) { const b = at(id); if (b && ATLAS.sprites.ad_neon) PROPS.push({ s: 'ad_neon', x: b.x + 1.1, y: b.y + b.h + .05, z: 1.3, sc: .55, neon: 1 }); }   // neon signs on the night strip
}
// ================================================================= time
// One in-game day lasts 42 real minutes: day 07:00–19:00 and night 19:00–07:00 both take 21 (was 24: night in 3).
// The switch from the old 24-minute clock happens at CLK.sw (a dawn, chosen once and saved in __meta), keeping day numbers unbroken.
const TIME_OFF0 = +process.env.TIME_OFFSET_MS || 0;           // testing aid: shift the in-game clock
const C_OLD = { dawn: 7, dusk: 19, dayMin: 21, ms: 24 * 60000 }, CLOCK = { dawn: 7, dusk: 19, dayMin: 21 };   // the client gets the same numbers
const C_NEW = { ...CLOCK, ms: 42 * 60000 };
const CLK = { sw: Infinity, off: 0 };
const clkAt = t => t < CLK.sw ? [C_OLD, t + TIME_OFF0] : [C_NEW, t + CLK.off];
const midOf = c => (c.dayMin + (24 - c.dusk) * (c.ms / 60000 - c.dayMin) / (24 - (c.dusk - c.dawn))) * 60000;   // midnight, ms into a cycle
// the first dawn of the new clock: the dawn just passed (the hour stays the same in daytime), or the next one if the old date already turned
function clockSwitchAt(t) {
  const x = t + TIME_OFF0, st = Math.floor(x / C_OLD.ms) * C_OLD.ms;
  return (x - st < midOf(C_OLD) ? st : st + C_OLD.ms) - TIME_OFF0;
}
function setClockSwitch(sw) { CLK.sw = sw; CLK.off = Math.round((sw + TIME_OFF0) / C_OLD.ms) * C_NEW.ms - sw; }
const hourOfPhase = (c, m) => {                               // m = real minutes into the cycle
  const dayH = c.dusk - c.dawn, nightMin = c.ms / 60000 - c.dayMin;
  return m < c.dayMin ? c.dawn + m * dayH / c.dayMin : (c.dusk + (m - c.dayMin) * (24 - dayH) / nightMin) % 24;
};
const hourAt = t => { const [c, x] = clkAt(t); return hourOfPhase(c, ((x % c.ms) + c.ms) % c.ms / 60000); };
// real minutes until the game clock shows hour h
const minsTo = (h, t = Date.now()) => {
  const [c, x] = clkAt(t), all = c.ms / 60000, dayH = c.dusk - c.dawn, H = (h % 24 + 24) % 24;
  const at = H >= c.dawn && H < c.dusk ? (H - c.dawn) * c.dayMin / dayH : c.dayMin + (H - c.dusk + 24) % 24 * (all - c.dayMin) / (24 - dayH);
  return ((at - ((x % c.ms) + c.ms) % c.ms / 60000) % all + all) % all;
};
const dayAt = t => { const [c, x] = clkAt(t); return Math.floor((x + c.ms - midOf(c)) / c.ms); };
// game hours that pass per real second at hour h
const gameRate = h => { const c = clkAt(Date.now())[0]; return (h >= c.dawn && h < c.dusk) ? (c.dusk - c.dawn) / (c.dayMin * 60) : (24 - (c.dusk - c.dawn)) / ((c.ms / 60000 - c.dayMin) * 60); };
// opening hours [open, close) in game hours
// ---------------------------------------------------------------- stock market (traded at the bank)
// Prices are a deterministic random walk from a fixed start date (so restarts keep the same history): mean-reverting around a slowly
// drifting fair value, with trend regimes and the odd news shock. One candle every 30 real seconds; vol = typical move per candle.
const STOCKS = [
  { id: 'TTECH', name: 'ไทยเทค', icon: '🏢', base: 120, vol: 0.006, desc: 'บริษัทไอทีที่พนักงานในเมืองทำงานอยู่' },
  { id: 'LTB', name: 'ธนาคารไลฟ์ทาวน์', icon: '🏦', base: 85, vol: 0.003, desc: 'การ์ดบริษัทโบนัสการ์ดมั่นคง ขึ้นลงช้า' },
  { id: 'FARM', name: 'สหกรณ์การเกษตร', icon: '🌾', base: 42, vol: 0.005, desc: 'ราคาพุ่งช่วงภัยแล้ง', ev: { drought: 0.004, rain: -0.002 } },
  { id: 'SEAFD', name: 'ประมงทองคำ', icon: '🐟', base: 28, vol: 0.006, desc: 'ธุรกิจปลาและอาหารทะเล' },
  { id: 'RIDE', name: 'ส่งไวเดลิเวอรี่', icon: '🛵', base: 65, vol: 0.008, desc: 'ขึ้นแรงช่วงเทศกาลและคนหิว', ev: { festival: 0.004, hungry: 0.004 } },
  { id: 'FUEL', name: 'พลังงานไทย', icon: '⛽', base: 150, vol: 0.004, desc: 'ปั๊มน้ำมันและพลังงาน' },
  { id: 'MOON', name: 'มูนคอยน์', icon: '🚀', base: 12, vol: 0.025, vol2: 0.015, desc: 'เสี่ยงสูงมาก ขึ้นลงทีละหลายสิบ%' },
];
const STOCK = { candleMs: 30000, epoch: Date.UTC(2026, 10, 1), fee: 0.01, feeMin: 5, keep: 240 };
// the 24-hour store: what it stocks and its shelf mark-up over the base price
const PSHOP = { items: ['popcorn', 'cottoncandy', 'icecream', 'soda', 'hotdog', 'balloon', 'parkplush', 'thaitea', 'kanomkrok', 'sausage', 'meatball', 'quaileggs', 'coconutice', 'luukchup', 'kanomthai'], markup: 1 };   // the amusement park's snack bar & souvenirs (+ the fair's snacks, which story quests ask for)
const SWEETS = { items: ['luukchup', 'kanomkrok', 'kanomthai', 'coconutice', 'khaotom', 'thaitea', 'namlamyai', 'lc_mango', 'lc_chili', 'lc_mangosteen', 'kanomchan', 'tongyib', 'foithong', 'tongyod', 'mango_rice', 'bualoy', 'kanomtan', 'sweet_box'], markup: 1 };   // 🍡 ป้าละมุน's Thai sweets by the lake (25 Dec)
const TSHOP = { items: ['offering', 'malai', 'amulet', 'khaotom', 'kanomthai', 'namlamyai', 'water'], markup: 1 };
const TEMPLEQ = { pray: 20, blessMin: 20, blessMul: 1.05, almsStops: 5, almsFrom: 5, almsTo: 10, almsPay: 340, almsTip: [20, 50], almsFood: ['khaotom', 'kanomthai', 'bread', 'water', 'namlamyai'] };
const CSTORE = { items: ['water', 'bread', 'coffee', 'bento', 'icecream', 'snack', 'drink', 'noodle', 'choco', 'painkiller', 'medkit', 'umbrella'], markup: 1.35 };
// 🕐 shops close for the night (24 Dec; workplaces too since 25 Dec, user: "the people there live lives of their own"; an hour of the game = 1.75 real minutes).
// Not in the list, or 0-24 = always open: hospital, police, fire, convenience stores, petrol, condo, casino, city hall. Keys = building ids, room kinds and station types (gym1 / gym).
// Who still gets in after closing: newcomers on their first day; who is in the middle of a shift or a dish finishes it (closing time in index.js)
const HOURS = { bakery: [5, 21], fashion: [8, 23], furnshop: [8, 22], barber: [8, 22], bank: [6, 21], dealer: [8, 22], toolshop: [6, 23], flower: [5, 21], plantshop: [5, 21], petshop: [7, 22], pet1: [7, 22], pet2: [7, 22], bar: [12, 27], arcade: [9, 26],
  market: [4, 22], restaurant: [6, 23], kitchen: [5, 23], office: [7, 22], school: [6, 21], warehouse: [6, 22], rider: [6, 24], estate: [7, 21], fishclub: [4, 22], fishstall: [4, 22], fishstall2: [4, 22], inn: [7, 22], library: [7, 22],
  tshop: [5, 21], gym: [5, 23], gym1: [5, 23], garage: [7, 21], fortune: [10, 26], craft: [7, 22], sweets: [6, 21], balloon: [8, 22], ranch: [5, 21],
  desk: [6, 22], monks: [4, 21],   // the people of the places that never close (and the beggars' uncle) sleep too: no job quests from them at night, the counter serves itself
  police: [0, 24], square: [0, 24], hospital: [0, 24], bstage: [0, 24] };
// job givers who go home with a shop's hours
const DESK_OF = { mechanic: 'garage', courier: 'warehouse', photographer: 'fashion', fishing: 'fishclub', rancher: 'ranch',
  police: 'desk', doctor: 'desk', cashier: 'desk', beggar: 'desk', monk: 'monks', templeboy: 'monks' };   // (the tough guy and the undertaker are night people)
// 🚪 the door in the back wall its people sleep behind: building -> where along the wall (n_door, public/jobstaff.js walks them in and out)
const NDOOR = { toolshop: 11.5, dealer: 8.15, school: 1.75, bank: 2.75, hospital: 7.95, office: 4.1, police: 8.6, warehouse: 11.85, restaurant: 1.9, kitchen: 8.95, rider: 8.5, fashion: 6.6, cstore: 9, cstore3: 8.8, cstore4: 9.2, furnshop: 5.4, barber: 8.35, pet1: 8.5, pet2: 5.4, flower: 5.4,
  casino: 4.4, arcade: 5.6, inn: 6.6, bar: 5, bakery: 8.8, condo: 5.6, gym1: 6.7, garage: 5.2, mayorhome: 6.5 };
const isOpen = (kind, h) => { const o = HOURS[kind]; return !o || (h >= o[0] && h < o[1]) || (o[1] > 24 && h < o[1] - 24); };   // past 24 = after midnight (the bar: 18-27 = 18:00-03:00)
const SHIFT = { start: 8, end: 17, grace: 8.25, lunch: null, ot: 21, otMul: 1.25 };   // ot: overtime after 17:00 until the office closes, paid x1.25
// doctors are paid for every game hour they spend inside the hospital during their shift
const DOCTOR = { start: 8, end: 20, wage: [88, 98, 110, 125, 140, 158, 178] };   // (old shift pay, kept for reference)
// ICU cases: pay per case by level, x (0.6 + 0.6 * score); a new case is ready this long after the last one
const ICU = { pay: [55, 60, 65, 70, 76, 83, 90], next: 45000, energy: 12,   // 17 Dec: 6 -> 12 (regen while walking covered it: doctors chained cases for free)
  cpr: { n: 20, bpm: [100, 110, 120] }, surgery: { steps: 5 }, };   // above office: needs a degree + licence
// lost-dog cases for police: find the dog before the time runs out; pay = base + perMin x the minutes the search took (x a speed bonus when found early)
// job mini-games, played on the client and paid by the server: score is capped by max and by how long the game ran (rate per second)
// 🎈 balloons: buy once, hold one in your hand (shown to everyone); shape 'h' = heart, 's' = star
const BALLOONS = {
  red: { name: 'ลูกโป่งแดง', c: '#ff4d5e', price: 80 }, blue: { name: 'ลูกโป่งฟ้า', c: '#4da6ff', price: 80 }, yellow: { name: 'ลูกโป่งเหลือง', c: '#ffd23a', price: 80 },
  green: { name: 'ลูกโป่งเขียว', c: '#5ad15a', price: 80 }, pink: { name: 'ลูกโป่งชมพู', c: '#ff8ad0', price: 100 }, purple: { name: 'ลูกโป่งม่วง', c: '#a77bff', price: 100 },
  white: { name: 'ลูกโป่งขาว', c: '#f4f4f4', price: 120 }, black: { name: 'ลูกโป่งดำ', c: '#3a3a44', price: 150 },
  heart: { name: 'ลูกโป่งหัวใจ', c: '#ff3a6a', price: 400, sh: 'h' }, star: { name: 'ลูกโป่งดาว', c: '#ffc21a', price: 400, sh: 's' },
  gold: { name: 'ลูกโป่งทองคำ', c: '#e8b830', price: 0, gems: 5, sh: 's' },
};
const JOBGAMES = {   // a job's own games: ~200–250 LC a minute at Lv1, the short rest included (22 Dec: they paid a third of a mission). Checked by server/workpay.test.js
  spot:  { career: 'police', name: 'จับผิดภาพหาโจร', icon: '🔍', energy: 5, cd: 10, min: 10, max: 8, per: 20, rate: .7 },
  shoot: { career: 'police', name: 'ซ้อมยิงเป้า', icon: '🎯', energy: 4, cd: 10, min: 20, max: 30, per: 4.6, rate: 1.6 },
  cash:  { career: 'cashier', name: 'คิดเงินทอนลูกค้า', icon: '🧾', energy: 4, cd: 8, min: 20, max: 10, per: 20.5, rate: .4 },
  type:  { career: 'office', name: 'พิมพ์เอกสารตามแบบ', icon: '⌨️', energy: 4, cd: 10, min: 10, max: 12, per: 20, rate: .5 },
  stock: { career: 'cashier', name: 'เติมของและจัดเรียงชั้น', icon: '📦', energy: 4, cd: 8, min: 20, max: 45, per: 3.5, rate: 1.2 },
  vend:  { career: 'merchant', name: 'ส่งของเติมตู้กดน้ำ', icon: '🥤', energy: 4, cd: 12, min: 20, max: 30, per: 5.4, rate: 1.3 },
  mix:   { career: 'bartender', name: 'ผสมเครื่องดื่มตามออเดอร์', icon: '🍸', energy: 4, cd: 8, min: 15, max: 12, per: 14, rate: .5 },
  // 🆕 22 Dec: jobs that only had missions (public/workgames.js)
  teach: { career: 'teacher', name: 'ตรวจการบ้าน', icon: '📝', energy: 4, cd: 8, min: 10, max: 24, per: 8.2, rate: .8 },
  sweep: { career: 'templeboy', name: 'กวาดลานวัด', icon: '🧹', energy: 4, cd: 8, min: 10, max: 36, per: 5, rate: 2.4 },
  fix:   { career: 'mechanic', name: 'ซ่อมรถด่วน', icon: '🛠️', energy: 4, cd: 8, min: 10, max: 24, per: 8.4, rate: .8 },
  arm:   { career: 'thug', name: 'งัดข้อกับขาใหญ่', icon: '💪', energy: 4, cd: 8, min: 10, max: 24, per: 9, rate: .8 },
  stack: { career: 'courier', name: 'เรียงกล่องขึ้นรถเข็น', icon: '📦', energy: 4, cd: 8, min: 10, max: 36, per: 5, rate: 1.4 },
  slice: { career: '', name: 'หั่นผักผลไม้', icon: '🔪', energy: 5, cd: 18, min: 10, max: 70, per: 1.3, rate: 2.5, dayCap: 3000 },   // (3 Dec: was 1.5, paid more per ⚡ than every career game) anyone, at the big kitchen; capped per day
};
// the police "find the thief" case: like the lost dog, but drive out to where the red-named thief was seen and catch him
// 🚔 crimes, wanted stars and the jail (virtue: -1000..1000)
const CRIMES = { pick: { name: 'ล้วงกระเป๋า', icon: '👛', virtue: -50, star: 1, cd: 60000, take: .05, max: 300, ok: .7 },
  hit: { name: 'ทำร้ายร่างกาย', icon: '👊', virtue: -100, star: 2, cd: 60000, dmg: 10 } };
// 👻 wandering ghosts: only a brahmin or a shaman sees them; bring what the ghost longs for and it moves on
const GHOST = { n: 6, pay: 300, shamanMul: 1.6, respawn: 45e3, cd: 1500,
  wishes: [['offering', 'ยายผีเฝ้าวัด', 'อยากไหว้พระครั้งสุดท้าย ขอธูปเทียนดอกไม้หน่อยลูก'], ['malai', 'ผีสาวรอคนรัก', 'เขาสัญญาจะเอามาลัยมาให้... ช่วยเอามาแทนเขาได้ไหม'],
    ['khaotom', 'ผีตาหิวโหย', 'ไม่ได้กินข้าวต้มมัดฝีมือเมียมาตั้งนาน...'], ['kanomthai', 'ผีเด็กน้อย', 'หนูอยากกินขนมไทย แม่ไม่เคยซื้อให้เลย'],
    ['namlamyai', 'ผีคนงานก่อสร้าง', 'ร้อนเหลือเกิน ขอน้ำลำไยเย็นๆ สักแก้ว'], ['water', 'ผีหลงทาง', 'เดินมาไกล คอแห้งมาก ขอน้ำดื่มหน่อย'],
    ['bread', 'ผีนักเรียน', 'ตอนมีชีวิตไม่เคยได้กินขนมปังตอนพักเที่ยงเลย'], ['fried_rice', 'ผีพ่อค้าเก่า', 'คิดถึงข้าวผัดร้านประจำ ช่วยหามาให้ที'],
    ['grilled_fish', 'ผีชาวประมง', 'ขอปลาเผาสักตัว แล้วข้าจะไปสงบ'], ['tilapia', 'ผีแมวเหมียว', 'เมี้ยว... (อยากกินปลานิล)'], ['carp', 'ผีลุงตกปลา', 'ทั้งชีวิตตกปลาไนไม่เคยได้ ช่วยเอามาให้ดูที']] };
const JAIL = { perStar: 120e3, bail: 800, reward: 250, xp: 1, npcAfter: 60e3, npcMax: 3 * 60e3, work: { cut: 20e3, virtue: 5, cd: 8000 } };
const THIEFQ = { energy: 6, next: 30000, base: 85, perMin: 80, names: ['ไอ้เสือดำ', 'ไอ้โจ๊ก', 'เจ้ามืด', 'ไอ้ตี๋มือไว', 'เจ้าหน้ากาก', 'ไอ้ปลาไหล', 'เจ้าจิ้งจก'], stole: ['กระเป๋าสตางค์', 'มือถือ', 'สร้อยทอง', 'กล้องถ่ายรูป', 'จักรยาน', 'นาฬิกาหรู'] };
const DOGQ = { next: 27000, energy: 5, base: 70, perMin: 90, early: .25, minSteps: 40, maxSteps: 150,
  dogs: ['shiba', 'golden', 'corgi', 'pug', 'husky', 'dalmatian', 'poodle', 'pom', 'chihuahua'],
  names: ['โมจิ', 'ถุงเงิน', 'ทองดี', 'บราวนี่', 'ข้าวปั้น', 'ลัคกี้', 'มะลิ', 'ซุปเปอร์', 'โบว์', 'หมูกรอบ', 'ลาเต้', 'ขาวจั๊วะ'],
  owners: ['คุณยายบุญมี', 'น้องปิ่น', 'ลุงสมชาย', 'ป้าแดง', 'คุณหมอใจดี', 'เด็กชายต้น', 'พี่ติ๊ก', 'ครูสมศรี'] };
// calendar: 12 months of 30 game days (a month = 12 real hours, a year = 6 real days). Water & electricity are billed monthly.
const MONTH_DAYS = 30;
const MONTHS = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];
const monthIdx = t => Math.floor(dayAt(t) / MONTH_DAYS);
const YEAR0 = 1247100 - 27 * MONTH_DAYS * 12;   // 30-day months start on 1 ม.ค. 2596 (game day 1247100), after the old 5-day calendar's 2595, so lotto keys never repeat
const dateAt = t => { const d = dayAt(t) - YEAR0; return { day: d % MONTH_DAYS + 1, month: Math.floor(d / MONTH_DAYS) % 12, year: 2569 + Math.floor(d / MONTH_DAYS / 12) }; };
// a home's monthly bill: a fixed part + what you used (nights slept, furniture that runs on power)
const UTIL = { water: 80, waterPerSleep: 12, elec: 110, elecPerComfort: 15, elecPerSleep: 10, lateFee: 0.15 };   // roughly half of the old rates (150/25, 220/35/20)
for (const r of ROOMS) { r.hours = HOURS[r.rk] || null; const x = r.id === 'r_' + r.bld && NDOOR[r.bld]; if (x) { r.nd = [r.x + x, r.y + 1.03]; r.furniture.push(['n_door', ...r.nd]); } }
for (const b of BUILDINGS) b.hours = HOURS[b.house !== undefined ? 'house' : b.id] || null;

// ================================================================= items
// kind: crop | fish | meal | goods.  base = what players typically pay; NPCs buy far below it.
const ITEMS = {
  rice:   { name: 'ข้าว', icon: '🌾', kind: 'crop', base: 25 },
  corn:   { name: 'ข้าวโพด', icon: '🌽', kind: 'crop', base: 45, eat: { hunger: 8 } },
  chili:  { name: 'พริก', icon: '🌶️', kind: 'crop', base: 65 },
  durian: { name: 'ทุเรียน', icon: '🍈', kind: 'crop', base: 220, eat: { hunger: 20, energy: 5 } },
  tomato: { name: 'มะเขือเทศ', icon: '🍅', kind: 'crop', base: 90, eat: { hunger: 8 } },
  sunflower: { name: 'ทานตะวัน', icon: '🌻', kind: 'crop', base: 75 },
  pumpkin: { name: 'ฟักทอง', icon: '🎃', kind: 'crop', base: 140, eat: { hunger: 15 } },
  watermelon: { name: 'แตงโม', icon: '🍉', kind: 'crop', base: 190, eat: { hunger: 12, energy: 3 } },
  hoe: { name: 'จอบ', icon: '⛏️', kind: 'goods', base: 0, hold: 1, nosell: 1, desc: 'ซื้อที่ร้านต้นไม้ · ถือไว้ แล้วกดปุ่มใหญ่ = ขุดหญ้าช่องข้างหน้าเป็นดิน ทีละ 1 ช่อง (⚡5)' },
  wcan: { name: 'บัวรดน้ำ', icon: '🚿', kind: 'goods', base: 0, hold: 1, nosell: 1, desc: 'ซื้อที่ร้านต้นไม้ · ถือไว้ แล้วกดปุ่มใหญ่ข้างช่องที่ยังไม่ได้รดน้ำ = รดน้ำทีละ 1 ช่อง (⚡5)' },
  carrot: { name: 'แครอท', icon: '🥕', kind: 'crop', base: 18, eat: { hunger: 5 } },
  // ⚱️ undertaker night finds (lantern on in the cemetery) + what they make
  n_jasmine: { name: 'ดอกมะลิราตรี', icon: '🌼', kind: 'goods', base: 45, desc: 'ดอกไม้หอมที่บานเฉพาะกลางคืนในลานสุสาน' },
  n_moonshroom: { name: 'เห็ดแสงจันทร์', icon: '🍄', kind: 'goods', base: 60, desc: 'เห็ดเรืองแสงฟ้าอ่อนๆ ขึ้นใต้ต้นไม้ใหญ่ยามดึก' },
  n_firefly: { name: 'หิ่งห้อยในขวด', icon: '✨', kind: 'goods', base: 90, desc: 'แสงเล็กๆ ที่อุ่นใจ ใช้ทำเครื่องราง' },
  n_moonstone: { name: 'หินจันทร์', icon: '🌙', kind: 'goods', base: 150, desc: 'หินสีเงินหายาก ยิ่งสุสานสงบยิ่งเจอบ่อย' },
  n_spiritpearl: { name: 'ไข่มุกวิญญาณ', icon: '🔮', kind: 'goods', base: 600, desc: 'ของขวัญจากดวงวิญญาณที่ส่งขึ้นฟ้าสำเร็จ' },
  c_saisin: { name: 'สายสิญจน์อุ่นใจ', icon: '🧶', kind: 'goods', base: 260, eat: { energy: 30, health: 10 }, desc: 'เครื่องรางยามดึก: ผูกแล้วอุ่นใจ พลังงาน +30 เลือด +10' },
  c_lamp: { name: 'ตะเกียงส่องทางยามดึก', icon: '🏮', kind: 'goods', base: 380, eat: { energy: 15 }, desc: 'เครื่องรางยามดึก: พลังงาน +15 · สัปเหร่อจุดตอนกลางคืน เจอของในลานสุสานเพิ่ม 2 จุด' },
  strawberry: { name: 'สตรอว์เบอร์รี่', icon: '🍓', kind: 'crop', base: 160, eat: { hunger: 6, energy: 2 } },
  // 🐄 ranch goods (rancher work at the barns; sold at the central market, cooked at the kitchen)
  r_egg:  { name: 'ไข่ไก่สด', icon: '🥚', kind: 'crop', base: 25, ranch: 1 },
  r_milk: { name: 'นมวัวสด', icon: '🥛', kind: 'crop', base: 60, ranch: 1, eat: { hunger: 6, energy: 4 } },
  r_pork: { name: 'เนื้อหมู', icon: '🥓', kind: 'crop', base: 140, ranch: 1 },
  r_beef: { name: 'เนื้อวัว', icon: '🥩', kind: 'crop', base: 160, ranch: 1 },

  // fish (rar = rarity 1 ทั่วไป · 2 ไม่ธรรมดา · 3 หายาก · 4 มหากาพย์ · 5 ตำนาน; spr = sprite in the atlas)
  sfish:     { name: 'ปลาซิว', icon: '🐟', kind: 'fish', base: 25, rar: 1 },
  sardine:   { name: 'ปลาซาร์ดีน', icon: '🐟', kind: 'fish', base: 30, rar: 1 },
  herring:   { name: 'ปลาหลังเขียว', icon: '🐟', kind: 'fish', base: 35, rar: 1 },
  carp:      { name: 'ปลาไน', icon: '🐟', kind: 'fish', base: 40, rar: 1 },
  catfish:   { name: 'ปลาดุก', icon: '🐟', kind: 'fish', base: 45, rar: 1, tod: 'n' },
  mackerel:  { name: 'ปลาทู', icon: '🐟', kind: 'fish', base: 45, rar: 1 },
  shrimp:    { name: 'กุ้ง', icon: '🦐', kind: 'fish', base: 55, rar: 1 },
  tilapia:   { name: 'ปลานิล', icon: '🐠', kind: 'fish', base: 60, rar: 1 },
  crab:      { name: 'ปู', icon: '🦀', kind: 'fish', base: 75, rar: 2 },
  squid:     { name: 'ปลาหมึก', icon: '🦑', kind: 'fish', base: 80, rar: 2, tod: 'n' },
  guppy:     { name: 'ปลาหางนกยูง', icon: '🐠', kind: 'fish', base: 90, rar: 2, tod: 'd' },
  snakehead: { name: 'ปลาช่อน', icon: '🐠', kind: 'fish', base: 95, rar: 2 },
  seabass:   { name: 'ปลากะพง', icon: '🐟', kind: 'fish', base: 110, rar: 2 },
  eel:       { name: 'ปลาไหล', icon: '🐍', kind: 'fish', base: 120, rar: 2, tod: 'n' },
  puffer:    { name: 'ปลาปักเป้า', icon: '🐡', kind: 'fish', base: 130, rar: 2 },
  trout:     { name: 'ปลาเทราต์', icon: '🐟', kind: 'fish', base: 140, rar: 2 },
  snapper:   { name: 'ปลากะพงแดง', icon: '🐟', kind: 'fish', base: 160, rar: 2 },
  goldfish:  { name: 'ปลาทอง', icon: '🐠', kind: 'fish', base: 220, rar: 3, tod: 'd' },
  angelfish: { name: 'ปลาเทวดา', icon: '🐠', kind: 'fish', base: 240, rar: 3, tod: 'd' },
  clownfish: { name: 'ปลาการ์ตูน', icon: '🐠', kind: 'fish', base: 250, rar: 3, tod: 'd' },
  octopus:   { name: 'ปลาหมึกยักษ์', icon: '🐙', kind: 'fish', base: 260, rar: 3, tod: 'n' },
  salmon:    { name: 'ปลาแซลมอน', icon: '🐟', kind: 'fish', base: 280, rar: 3 },
  tuna:      { name: 'ทูน่า', icon: '🐋', kind: 'fish', base: 300, rar: 3 },
  grouper:   { name: 'ปลาเก๋า', icon: '🐟', kind: 'fish', base: 320, rar: 3 },
  stingray:  { name: 'ปลากระเบน', icon: '🐟', kind: 'fish', base: 360, rar: 3 },
  lionfish:  { name: 'ปลาสิงโต', icon: '🐠', kind: 'fish', base: 550, rar: 4 },
  koi:       { name: 'ปลาคาร์ป (โคอิ)', icon: '🎏', kind: 'fish', base: 650, rar: 4 },
  seahorse:  { name: 'ม้าน้ำ', icon: '🐉', kind: 'fish', base: 750, rar: 4, tod: 'd' },
  swordfish: { name: 'ปลากระโทงดาบ', icon: '🗡️', kind: 'fish', base: 900, rar: 4 },
  hammerhead:{ name: 'ฉลามหัวค้อน', icon: '🦈', kind: 'fish', base: 1100, rar: 4 },
  shark:     { name: 'ฉลาม', icon: '🦈', kind: 'fish', base: 1200, rar: 4, tod: 'n' },
  goldenfish:{ name: 'ปลาทองคำ', icon: '✨', kind: 'fish', base: 5000, rar: 5 },
  mayorkoi:  { name: 'ปลาทองยักษ์นายกฯ', icon: '🐡', kind: 'fish', base: 15000, rar: 5, legend: 1 },
  // temple-only fish: they live in the lotus pond of the temple and nowhere else
  tp_tapian: { name: 'ปลาตะเพียนทองสระบัว', icon: '🐟', kind: 'fish', base: 110, rar: 2, temple: 1 },
  tp_lotus:  { name: 'ปลาหางนกยูงกลีบบัว', icon: '🪷', kind: 'fish', base: 160, rar: 2, temple: 1 },
  tp_merit:  { name: 'ปลาไหลเผือกปล่อยบุญ', icon: '🤍', kind: 'fish', base: 420, rar: 3, temple: 1 },
  tp_turtle: { name: 'เต่าปล่อยวัดอายุร้อยปี', icon: '🐢', kind: 'fish', base: 520, rar: 3, temple: 1 },
  tp_koi:    { name: 'ปลาคาร์ปลายยันต์', icon: '🎏', kind: 'fish', base: 1300, rar: 4, temple: 1 },
  tp_naga:   { name: 'ปลาพญานาคราช', icon: '🐉', kind: 'fish', base: 7000, rar: 5, temple: 1 },
  // second sheet: freshwater (lake/river) and sea fish, plus a few sea creatures
  bluegill:  { name: 'ปลาบลูกิล', icon: '🐟', kind: 'fish', base: 35, rar: 1, w: 'f' },
  perch:     { name: 'ปลาเพิร์ช', icon: '🐟', kind: 'fish', base: 45, rar: 1, w: 'f' },
  sunfish:   { name: 'ปลาซันฟิช', icon: '🐠', kind: 'fish', base: 85, rar: 2, w: 'f' },
  bream:     { name: 'ปลาบรีม', icon: '🐟', kind: 'fish', base: 40, rar: 1, w: 'f' },
  rudd:      { name: 'ปลาตะเพียนขาว', icon: '🐟', kind: 'fish', base: 35, rar: 1, w: 'f' },
  btrout:    { name: 'ปลาเทราต์สีน้ำตาล', icon: '🐟', kind: 'fish', base: 150, rar: 2, w: 'f' },
  chub:      { name: 'ปลาชับ', icon: '🐟', kind: 'fish', base: 45, rar: 1, w: 'f' },
  whitefish: { name: 'ปลาไวท์ฟิช', icon: '🐟', kind: 'fish', base: 90, rar: 2, w: 'f' },
  goby:      { name: 'ปลาบู่', icon: '🐟', kind: 'fish', base: 30, rar: 1, w: 'f' },
  barbel:    { name: 'ปลาบาร์เบล', icon: '🐟', kind: 'fish', base: 120, rar: 2, w: 'f' },
  pangasius: { name: 'ปลาสวาย', icon: '🐟', kind: 'fish', base: 110, rar: 2, w: 'f' },
  roach:     { name: 'ปลาตะเพียน', icon: '🐟', kind: 'fish', base: 30, rar: 1, w: 'f' },
  dace:      { name: 'ปลาซิวหางแดง', icon: '🐟', kind: 'fish', base: 25, rar: 1, w: 'f' },
  zander:    { name: 'ปลาแซนเดอร์', icon: '🐟', kind: 'fish', base: 260, rar: 3, w: 'f' },
  tench:     { name: 'ปลาเทนช์', icon: '🐟', kind: 'fish', base: 100, rar: 2, w: 'f' },
  char:      { name: 'ปลาชาร์', icon: '🐟', kind: 'fish', base: 240, rar: 3, w: 'f' },
  grayling:  { name: 'ปลาเกรย์ลิง', icon: '🐟', kind: 'fish', base: 130, rar: 2, w: 'f' },
  lamprey:   { name: 'ปลาแลมป์เพรย์', icon: '🐍', kind: 'fish', base: 300, rar: 3, w: 'f' },
  mullet:    { name: 'ปลากระบอก', icon: '🐟', kind: 'fish', base: 40, rar: 1, w: 's' },
  anchovy:   { name: 'ปลากะตัก', icon: '🐟', kind: 'fish', base: 20, rar: 1, w: 's' },
  flounder:  { name: 'ปลาตาเดียว', icon: '🐟', kind: 'fish', base: 120, rar: 2, w: 's' },
  sole:      { name: 'ปลาลิ้นหมา', icon: '🐟', kind: 'fish', base: 140, rar: 2, w: 's' },
  halibut:   { name: 'ปลาฮาลิบัต', icon: '🐟', kind: 'fish', base: 380, rar: 3, w: 's' },
  shad:      { name: 'ปลาตะลุมพุก', icon: '🐟', kind: 'fish', base: 35, rar: 1, w: 's' },
  turbot:    { name: 'ปลาเทอร์บอต', icon: '🐟', kind: 'fish', base: 330, rar: 3, w: 's' },
  cod:       { name: 'ปลาค็อด', icon: '🐟', kind: 'fish', base: 150, rar: 2, w: 's' },
  hake:      { name: 'ปลาเฮก', icon: '🐟', kind: 'fish', base: 110, rar: 2, w: 's' },
  whiting:   { name: 'ปลาไวท์ติ้ง', icon: '🐟', kind: 'fish', base: 45, rar: 1, w: 's' },
  saithe:    { name: 'ปลาพอลลอค', icon: '🐟', kind: 'fish', base: 95, rar: 2, w: 's' },
  haddock:   { name: 'ปลาแฮดด็อก', icon: '🐟', kind: 'fish', base: 105, rar: 2, w: 's' },
  bonito:    { name: 'ปลาโอแถบ', icon: '🐟', kind: 'fish', base: 160, rar: 2, w: 's' },
  skipjack:  { name: 'ปลาทูน่าท้องแถบ', icon: '🐟', kind: 'fish', base: 220, rar: 3, w: 's' },
  barracuda: { name: 'ปลาสาก', icon: '🐟', kind: 'fish', base: 340, rar: 3, w: 's' },
  wahoo:     { name: 'ปลาอินทรี', icon: '🐟', kind: 'fish', base: 300, rar: 3, w: 's' },
  marlin:    { name: 'ปลามาร์ลิน', icon: '🗡️', kind: 'fish', base: 1300, rar: 4, w: 's' },
  tunny:     { name: 'ปลาโอดำ', icon: '🐟', kind: 'fish', base: 140, rar: 2, w: 's' },
  threadfin: { name: 'ปลาทรายแดง', icon: '🐟', kind: 'fish', base: 90, rar: 2, w: 's' },
  seabream:  { name: 'ปลาอีคุด', icon: '🐟', kind: 'fish', base: 110, rar: 2, w: 's' },
  parrotfish:{ name: 'ปลานกแก้ว', icon: '🐠', kind: 'fish', base: 380, rar: 3, w: 's' },
  damsel:    { name: 'ปลาสลิดหินฟ้า', icon: '🐠', kind: 'fish', base: 230, rar: 3, w: 's' },
  moray:     { name: 'ปลาไหลมอเรย์', icon: '🐍', kind: 'fish', base: 400, rar: 3, w: 's' },
  lanternfish:{ name: 'ปลาตะเกียง', icon: '🏮', kind: 'fish', base: 600, rar: 4, w: 's' },
  angler:    { name: 'ปลาตกเบ็ด (ปลาแองเกลอร์)', icon: '🎣', kind: 'fish', base: 900, rar: 4, w: 's' },
  starfish:  { name: 'ปลาดาว', icon: '⭐', kind: 'fish', base: 70, rar: 2, w: 's' },
  jellyfish: { name: 'แมงกะพรุน', icon: '🪼', kind: 'fish', base: 15, rar: 1, w: 's' },
  turtle:    { name: 'เต่าทะเล', icon: '🐢', kind: 'fish', base: 1500, rar: 4, w: 's' },
  dolphin:   { name: 'โลมา', icon: '🐬', kind: 'fish', base: 4000, rar: 5, w: 's' },
  // third fish sheet (tools/add_fish3.py): sea creatures, all in the sea
  blueoct:     { name: 'หมึกสายวงน้ำเงิน', icon: '🐙', kind: 'fish', base: 700, rar: 4, w: 's' },
  eagleray:    { name: 'กระเบนนกจุดขาว', icon: '🐟', kind: 'fish', base: 420, rar: 3, w: 's' },
  nautilus:    { name: 'หอยงวงช้าง', icon: '🐚', kind: 'fish', base: 850, rar: 4, w: 's' },
  seadragon:   { name: 'มังกรทะเลใบไม้', icon: '🐉', kind: 'fish', base: 1000, rar: 4, w: 's' },
  emperorfish: { name: 'ปลาสินสมุทรจักรพรรดิ', icon: '🐠', kind: 'fish', base: 360, rar: 3, w: 's' },
  triggerfish: { name: 'ปลาวัวจุดขาว', icon: '🐠', kind: 'fish', base: 320, rar: 3, w: 's' },
  mandarin:    { name: 'ปลาแมนดาริน', icon: '🐠', kind: 'fish', base: 650, rar: 4, w: 's' },
  yellowtang:  { name: 'ปลาขี้ตังเบ็ดเหลือง', icon: '🐠', kind: 'fish', base: 260, rar: 3, w: 's' },
  bighammer:   { name: 'ฉลามหัวค้อนยักษ์', icon: '🦈', kind: 'fish', base: 1600, rar: 4, w: 's' },
  tigershark:  { name: 'ฉลามเสือ', icon: '🦈', kind: 'fish', base: 1400, rar: 4, w: 's' },
  whaleshark:  { name: 'ฉลามวาฬ', icon: '🦈', kind: 'fish', base: 5000, rar: 5, w: 's' },
  manta:       { name: 'กระเบนราหู', icon: '🐟', kind: 'fish', base: 4500, rar: 5, w: 's' },
  trevally:    { name: 'ปลาตะคองยักษ์ (GT)', icon: '🐟', kind: 'fish', base: 300, rar: 3, w: 's' },
  greenturtle: { name: 'เต่าตนุ', icon: '🐢', kind: 'fish', base: 1300, rar: 4, w: 's' },
  moonjelly:   { name: 'แมงกะพรุนม่วงเรืองแสง', icon: '🪼', kind: 'fish', base: 90, rar: 2, w: 's' },
  fiddler:     { name: 'ปูก้ามดาบ', icon: '🦀', kind: 'fish', base: 70, rar: 2, w: 's' },
  urchin:      { name: 'เม่นทะเลม่วง', icon: '🦔', kind: 'fish', base: 60, rar: 1, w: 's' },
  redurchin:   { name: 'เม่นทะเลแดง', icon: '🦔', kind: 'fish', base: 80, rar: 2, w: 's' },
  giantclam:   { name: 'หอยมือเสือ', icon: '🐚', kind: 'fish', base: 800, rar: 4, w: 's' },
  bluespotray: { name: 'กระเบนจุดฟ้า', icon: '🐟', kind: 'fish', base: 340, rar: 3, w: 's' },
  stonefish:   { name: 'ปลาหิน', icon: '🐟', kind: 'fish', base: 280, rar: 3, w: 's' },
  needlefish:  { name: 'ปลากระทุงเหว', icon: '🐟', kind: 'fish', base: 50, rar: 1, w: 's' },
  redgrouper:  { name: 'ปลาเก๋าแดง', icon: '🐟', kind: 'fish', base: 300, rar: 3, w: 's' },
  narwhal:     { name: 'นาร์วาล', icon: '🐋', kind: 'fish', base: 6000, rar: 5, w: 's' },
  redcrab:     { name: 'ปูแดง', icon: '🦀', kind: 'fish', base: 85, rar: 2, w: 's' },
  mantis:      { name: 'กั้งตั๊กแตน', icon: '🦐', kind: 'fish', base: 150, rar: 2, w: 's' },
  cuttlefish:  { name: 'หมึกกระดอง', icon: '🦑', kind: 'fish', base: 100, rar: 2, w: 's' },
  shelloct:    { name: 'หมึกยักษ์บ้านหอย', icon: '🐙', kind: 'fish', base: 380, rar: 3, w: 's' },
  peacockmantis:{ name: 'กั้งนกยูง', icon: '🦐', kind: 'fish', base: 550, rar: 4, w: 's' },
  mahimahi:    { name: 'ปลาอีโต้มอญ', icon: '🐟', kind: 'fish', base: 280, rar: 3, w: 's' },
  sailfish:    { name: 'ปลากระโทงร่ม', icon: '🐟', kind: 'fish', base: 1200, rar: 4, w: 's' },
  rubysnapper: { name: 'ปลากะพงทับทิม', icon: '🐟', kind: 'fish', base: 170, rar: 2, w: 's' },
  // fish sheets 4-5 (tools/add_fish4.py): dr = drop multiplier (x the rarity weight), kept low on purpose
  megacat:     { name: 'ปลาบึก', icon: '🐟', kind: 'fish', base: 1500, rar: 4, w: 'f', dr: 0.5 },
  arowana:     { name: 'ปลาอโรวาน่าแดง', icon: '🐟', kind: 'fish', base: 1800, rar: 4, w: 'f', dr: 0.5 },
  betta:       { name: 'ปลากัด', icon: '🐟', kind: 'fish', base: 120, rar: 2, w: 'f', dr: 0.5 },
  slid:        { name: 'ปลาสลิด', icon: '🐟', kind: 'fish', base: 40, rar: 1, w: 'f', dr: 0.5 },
  morkor:      { name: 'ปลาหมอ', icon: '🐟', kind: 'fish', base: 35, rar: 1, w: 'f', dr: 0.5 },
  featherback: { name: 'ปลากราย', icon: '🐟', kind: 'fish', base: 150, rar: 2, w: 'f', dr: 0.5 },
  tigerperch:  { name: 'ปลาเสือตอ', icon: '🐟', kind: 'fish', base: 400, rar: 3, w: 'f', dr: 0.5 },
  yisok:       { name: 'ปลายี่สก', icon: '🐟', kind: 'fish', base: 140, rar: 2, w: 'f', dr: 0.5 },
  gourami:     { name: 'ปลาแรด', icon: '🐟', kind: 'fish', base: 130, rar: 2, w: 'f', dr: 0.5 },
  spinyeel:    { name: 'ปลากระทิง', icon: '🐟', kind: 'fish', base: 120, rar: 2, w: 'f', dr: 0.5 },
  flowerhorn:  { name: 'ปลาหมอสี', icon: '🐠', kind: 'fish', base: 380, rar: 3, w: 'f', dr: 0.5 },
  arapaima:    { name: 'ปลาอะราไพม่า', icon: '🐟', kind: 'fish', base: 2000, rar: 4, w: 'f', dr: 0.5 },
  piranha:     { name: 'ปิรันย่า', icon: '🐟', kind: 'fish', base: 350, rar: 3, w: 'f', dr: 0.5 },
  gar:         { name: 'ปลาการ์', icon: '🐟', kind: 'fish', base: 420, rar: 3, w: 'f', dr: 0.5 },
  oscar:       { name: 'ปลาออสการ์', icon: '🐠', kind: 'fish', base: 140, rar: 2, w: 'f', dr: 0.5 },
  discus:      { name: 'ปลาปอมปาดัวร์', icon: '🐠', kind: 'fish', base: 360, rar: 3, w: 'f', dr: 0.5 },
  neon:        { name: 'ปลานีออน', icon: '🐟', kind: 'fish', base: 30, rar: 1, w: 'f', dr: 0.5 },
  pleco:       { name: 'ปลาซักเกอร์', icon: '🐟', kind: 'fish', base: 30, rar: 1, w: 'f', dr: 0.5 },
  axolotl:     { name: 'แอกโซลอเติล', icon: '🦎', kind: 'fish', base: 1600, rar: 4, w: 'f', dr: 0.5 },
  prawn:       { name: 'กุ้งก้ามกราม', icon: '🦐', kind: 'fish', base: 160, rar: 2, w: 'f', dr: 0.5 },
  pike:        { name: 'ปลาไพค์', icon: '🐟', kind: 'fish', base: 150, rar: 2, w: 'f', dr: 0.5 },
  sturgeon:    { name: 'ปลาสเตอร์เจียน', icon: '🐟', kind: 'fish', base: 1900, rar: 4, w: 'f', dr: 0.5 },
  ricecrab:    { name: 'ปูนา', icon: '🦀', kind: 'fish', base: 30, rar: 1, w: 'f', dr: 0.5 },
  fwray:       { name: 'กระเบนน้ำจืดยักษ์', icon: '🐟', kind: 'fish', base: 1700, rar: 4, w: 'f', dr: 0.5 },
  dragoncarp:  { name: 'ปลาคาร์ปมังกรทอง', icon: '🐉', kind: 'fish', base: 7000, rar: 5, w: 'f', dr: 0.5 },
  flyfish:     { name: 'ปลานกกระจอก', icon: '🐟', kind: 'fish', base: 140, rar: 2, w: 's', dr: 0.5 },
  ribboneel:   { name: 'ปลาไหลริบบิ้น', icon: '🐍', kind: 'fish', base: 380, rar: 3, w: 's', dr: 0.5 },
  butterfly:   { name: 'ปลาผีเสื้อ', icon: '🐠', kind: 'fish', base: 150, rar: 2, w: 's', dr: 0.5 },
  porcupine:   { name: 'ปลาปักเป้าหนาม', icon: '🐡', kind: 'fish', base: 160, rar: 2, w: 's', dr: 0.5 },
  boxfish:     { name: 'ปลากล่อง', icon: '🐠', kind: 'fish', base: 150, rar: 2, w: 's', dr: 0.5 },
  pomfret:     { name: 'ปลาจาระเม็ด', icon: '🐟', kind: 'fish', base: 45, rar: 1, w: 's', dr: 0.5 },
  lobster:     { name: 'กุ้งมังกร', icon: '🦞', kind: 'fish', base: 420, rar: 3, w: 's', dr: 0.5 },
  bluecrab:    { name: 'ปูม้า', icon: '🦀', kind: 'fish', base: 45, rar: 1, w: 's', dr: 0.5 },
  hermit:      { name: 'ปูเสฉวน', icon: '🦀', kind: 'fish', base: 35, rar: 1, w: 's', dr: 0.5 },
  seacuke:     { name: 'ปลิงทะเล', icon: '🥒', kind: 'fish', base: 35, rar: 1, w: 's', dr: 0.5 },
  gardeneel:   { name: 'ปลาไหลสวน', icon: '🐍', kind: 'fish', base: 140, rar: 2, w: 's', dr: 0.5 },
  bambooshark: { name: 'ฉลามกบ', icon: '🦈', kind: 'fish', base: 400, rar: 3, w: 's', dr: 0.5 },
  blacktip:    { name: 'ฉลามครีบดำ', icon: '🦈', kind: 'fish', base: 450, rar: 3, w: 's', dr: 0.5 },
  guitarfish:  { name: 'ปลาโรนิน', icon: '🐟', kind: 'fish', base: 1600, rar: 4, w: 's', dr: 0.5 },
  mudskipper:  { name: 'ปลาตีน', icon: '🐟', kind: 'fish', base: 35, rar: 1, w: 's', dr: 0.5 },
  dumbo:       { name: 'หมึกดัมโบ้', icon: '🐙', kind: 'fish', base: 1700, rar: 4, w: 's', dr: 0.5 },
  barreleye:   { name: 'ปลาหัวโปร่ง', icon: '🐟', kind: 'fish', base: 1800, rar: 4, w: 's', dr: 0.5 },
  viperfish:   { name: 'ปลาไวเปอร์', icon: '🐟', kind: 'fish', base: 450, rar: 3, w: 's', dr: 0.5 },
  goblinshark: { name: 'ฉลามก็อบลิน', icon: '🦈', kind: 'fish', base: 2000, rar: 4, w: 's', dr: 0.5 },
  oarfish:     { name: 'ปลาออร์', icon: '🐟', kind: 'fish', base: 2200, rar: 4, w: 's', dr: 0.5 },
  vampsquid:   { name: 'หมึกแวมไพร์', icon: '🦑', kind: 'fish', base: 1900, rar: 4, w: 's', dr: 0.5 },
  greatwhite:  { name: 'ฉลามขาว', icon: '🦈', kind: 'fish', base: 7000, rar: 5, w: 's', dr: 0.5 },
  coelacanth:  { name: 'ปลาซีลาแคนท์', icon: '🐟', kind: 'fish', base: 8000, rar: 5, w: 's', dr: 0.5 },
  isopod:      { name: 'ไอโซพอดยักษ์', icon: '🪲', kind: 'fish', base: 420, rar: 3, w: 's', dr: 0.5 },
  spidercrab:  { name: 'ปูแมงมุมยักษ์', icon: '🦀', kind: 'fish', base: 480, rar: 3, w: 's', dr: 0.5 },
  // sheet 7: legendary sea myths, very rare; the sea dragon emperor is the rarest catch in the game
  kraken:      { name: 'คราเคน', icon: '🦑', kind: 'fish', base: 12000, rar: 5, w: 's', dr: 0.2 },
  islandturtle: { name: 'เต่าเกาะ', icon: '🐢', kind: 'fish', base: 12400, rar: 5, w: 's', dr: 0.2 },
  moonwhale:   { name: 'วาฬจันทรา', icon: '🐋', kind: 'fish', base: 12800, rar: 5, w: 's', dr: 0.2 },
  dragonhorse: { name: 'ม้าน้ำมังกร', icon: '🐉', kind: 'fish', base: 13200, rar: 5, w: 's', dr: 0.2 },
  lavashark:   { name: 'ฉลามลาวา', icon: '🦈', kind: 'fish', base: 13600, rar: 5, w: 's', dr: 0.2 },
  cosmicray:   { name: 'กระเบนจักรวาล', icon: '🌌', kind: 'fish', base: 14000, rar: 5, w: 's', dr: 0.2 },
  aurorajelly: { name: 'แมงกะพรุนออโรร่า', icon: '🪼', kind: 'fish', base: 14400, rar: 5, w: 's', dr: 0.2 },
  clockeel:    { name: 'ปลาไหลจักรกล', icon: '⚙️', kind: 'fish', base: 14800, rar: 5, w: 's', dr: 0.2 },
  robotfish:   { name: 'ปลาหุ่นยนต์ทอง', icon: '🤖', kind: 'fish', base: 15200, rar: 5, w: 's', dr: 0.2 },
  octoking:    { name: 'ราชาหมึกยักษ์', icon: '👑', kind: 'fish', base: 15600, rar: 5, w: 's', dr: 0.2 },
  fortcrab:    { name: 'ปูป้อมปราการ', icon: '🏰', kind: 'fish', base: 16000, rar: 5, w: 's', dr: 0.2 },
  goldlobster: { name: 'กุ้งมังกรทองคำ', icon: '🦞', kind: 'fish', base: 16400, rar: 5, w: 's', dr: 0.2 },
  pearlclam:   { name: 'หอยมุกสวรรค์', icon: '🦪', kind: 'fish', base: 16800, rar: 5, w: 's', dr: 0.2 },
  queenstar:   { name: 'ราชินีปลาดาว', icon: '⭐', kind: 'fish', base: 17200, rar: 5, w: 's', dr: 0.2 },
  dunkle:      { name: 'ปลาเกราะโบราณ', icon: '🐟', kind: 'fish', base: 17600, rar: 5, w: 's', dr: 0.2 },
  megalodon:   { name: 'เมกาโลดอน', icon: '🦈', kind: 'fish', base: 18000, rar: 5, w: 's', dr: 0.2 },
  // 🌙 night-only fish (tools/sheets/pixel_fish_night.jpg): bite only 21:00–04:00 in game
  moondragon:    { name: 'ปลามังกรจันทรา', icon: '🌕', kind: 'fish', base: 6750, rar: 5, w: 'f', dr: 0.2, hr: [21, 4] },
  nebularay:     { name: 'ปลากระเบนเนบิวลา', icon: '🌌', kind: 'fish', base: 7800, rar: 5, w: 's', dr: 0.5, hr: [22, 4] },
  abysslamp:     { name: 'ราชาปลาโคมไฟเหวลึก', icon: '🏮', kind: 'fish', base: 8700, rar: 5, w: 's', dr: 0.2, hr: [22, 4] },
  galaxyoar:     { name: 'พญานาคออร์ฟิชดาราจักร', icon: '🐉', kind: 'fish', base: 10200, rar: 5, w: 's', dr: 0.15, hr: [23, 4] },
  eclipsejelly:  { name: 'แมงกะพรุนสุริยุปราคา', icon: '🪼', kind: 'fish', base: 6300, rar: 5, w: 's', dr: 0.5, hr: [21, 3] },
  ghostshark317: { name: 'ฉลามวิญญาณ 03:17', icon: '🦈', kind: 'fish', base: 12750, rar: 5, w: 's', dr: 0.2, hr: [2, 4] },
  sunnightsquid: { name: 'หมึกยักษ์สุริยันราตรี', icon: '🦑', kind: 'fish', base: 9000, rar: 5, w: 's', dr: 0.5, hr: [22, 4] },
  crystaldragon: { name: 'ปลามังกรคริสตัลราตรี', icon: '💎', kind: 'fish', base: 10800, rar: 5, w: 'f', dr: 0.5, hr: [21, 4] },
  // 🌙 night pack (tools/sheets/night48, add_fish_night2.py): bite only in their hours; price = suggested x0.25–1.5 by rarity
  n_night_catfish: { name: 'ปลาดุกดำราตรี', icon: '🐠', kind: 'fish', base: 60, rar: 1, w: 'f', dr: 0.5, hr: [19, 5] },
  n_spark_eel: { name: 'ปลาไหลไฟฟ้าจิ๋ว', icon: '🐍', kind: 'fish', base: 130, rar: 2, w: 'f', dr: 0.5, hr: [20, 4] },
  n_moon_snakehead: { name: 'ปลาช่อนเงาจันทร์', icon: '🐠', kind: 'fish', base: 120, rar: 2, w: 'f', dr: 0.5, hr: [19, 5] },
  n_silver_feather: { name: 'ปลากรายเงิน', icon: '🐠', kind: 'fish', base: 140, rar: 2, w: 'f', dr: 0.5, hr: [20, 4] },
  n_pearl_barb: { name: 'ปลาตะเพียนเกล็ดมุก', icon: '🐠', kind: 'fish', base: 55, rar: 1, w: 'f', dr: 0.5, hr: [19, 5] },
  n_dusk_goby: { name: 'ปลาบู่ทรายราตรี', icon: '🐠', kind: 'fish', base: 50, rar: 1, w: 'f', dr: 0.5, hr: [19, 5] },
  n_fire_spiny_eel: { name: 'ปลากระทิงไฟ', icon: '🐍', kind: 'fish', base: 295, rar: 3, w: 'f', dr: 0.6, hr: [21, 4] },
  n_indigo_perch: { name: 'ปลาหมอสีคราม', icon: '🐠', kind: 'fish', base: 105, rar: 2, w: 'f', dr: 0.5, hr: [19, 5] },
  n_mid_lionfish: { name: 'ปลาสิงโตมิดไนท์', icon: '🐠', kind: 'fish', base: 375, rar: 3, w: 's', dr: 0.6, hr: [20, 4] },
  n_glow_puffer: { name: 'ปลาปักเป้าเรืองแสง', icon: '🐡', kind: 'fish', base: 170, rar: 2, w: 's', dr: 0.5, hr: [20, 4] },
  n_emerald_moray: { name: 'ปลาไหลมอเรย์มรกต', icon: '🌌', kind: 'fish', base: 355, rar: 3, w: 's', dr: 0.6, hr: [21, 4] },
  n_crimson_snapper: { name: 'ปลากะพงแดงราตรี', icon: '🐠', kind: 'fish', base: 150, rar: 2, w: 's', dr: 0.5, hr: [19, 5] },
  n_star_clown: { name: 'ปลาการ์ตูนแสงดาว', icon: '🐠', kind: 'fish', base: 160, rar: 2, w: 's', dr: 0.5, hr: [20, 4] },
  n_dusk_batfish: { name: 'ปลาค้างคาวปีกราตรี', icon: '🐠', kind: 'fish', base: 315, rar: 3, w: 's', dr: 0.6, hr: [20, 4] },
  n_lunar_seahorse: { name: 'ม้าน้ำจันทรา', icon: '🐉', kind: 'fish', base: 420, rar: 3, w: 's', dr: 0.6, hr: [21, 4] },
  n_noct_butterfly: { name: 'ปลาผีเสื้อรัตติกาล', icon: '🐠', kind: 'fish', base: 180, rar: 2, w: 's', dr: 0.5, hr: [20, 4] },
  n_barreleye: { name: 'ปลาหัวใสเหวลึก', icon: '🐠', kind: 'fish', base: 1440, rar: 4, w: 's', dr: 0.6, hr: [22, 4] },
  n_fangtooth: { name: 'ปลาแวมไพร์เขี้ยวเงิน', icon: '🐠', kind: 'fish', base: 495, rar: 3, w: 's', dr: 0.6, hr: [22, 4] },
  n_viperfish: { name: 'ปลาไวเปอร์เรืองแสง', icon: '🐠', kind: 'fish', base: 1380, rar: 4, w: 's', dr: 0.6, hr: [22, 4] },
  n_frogfish: { name: 'ปลากบน้ำลึก', icon: '🐠', kind: 'fish', base: 435, rar: 3, w: 's', dr: 0.6, hr: [21, 4] },
  n_cutlassfish: { name: 'ปลาดาบแสงจันทร์', icon: '🐠', kind: 'fish', base: 1290, rar: 4, w: 's', dr: 0.6, hr: [21, 4] },
  n_nautilus: { name: 'ปลาหอยงวงช้างโบราณ', icon: '🐚', kind: 'fish', base: 1560, rar: 4, w: 's', dr: 0.6, hr: [22, 4] },
  n_seadevil: { name: 'ปลาปิศาจทะเลดำ', icon: '🐠', kind: 'fish', base: 1680, rar: 4, w: 's', dr: 0.6, hr: [23, 4] },
  n_chimaera: { name: 'ปลาคิเมร่าปีกแก้ว', icon: '🐠', kind: 'fish', base: 1770, rar: 4, w: 's', dr: 0.6, hr: [22, 4] },
  n_crystal_lobster: { name: 'กุ้งมังกรคริสตัล', icon: '🦞', kind: 'fish', base: 1860, rar: 4, w: 's', dr: 0.6, hr: [21, 4] },
  n_star_hermit: { name: 'ปูเสฉวนเปลือกดาว', icon: '🦀', kind: 'fish', base: 405, rar: 3, w: 's', dr: 0.6, hr: [20, 4] },
  n_spider_crab: { name: 'ปูแมงมุมยักษ์ราตรี', icon: '🦀', kind: 'fish', base: 1650, rar: 4, w: 's', dr: 0.6, hr: [22, 4] },
  n_vampire_squid: { name: 'หมึกแวมไพร์ทะเลลึก', icon: '🦑', kind: 'fish', base: 1740, rar: 4, w: 's', dr: 0.6, hr: [22, 4] },
  n_dumbo_octo: { name: 'หมึกดัมโบ้เรืองแสง', icon: '🐙', kind: 'fish', base: 525, rar: 3, w: 's', dr: 0.6, hr: [21, 4] },
  n_neon_mantis: { name: 'กั้งตั๊กแตนสายรุ้งราตรี', icon: '🦐', kind: 'fish', base: 1500, rar: 4, w: 's', dr: 0.6, hr: [21, 4] },
  n_star_turtle: { name: 'เต่าทะเลแสงดาว', icon: '🐢', kind: 'fish', base: 2040, rar: 4, w: 's', dr: 0.6, hr: [21, 4] },
  n_jewel_cucumber: { name: 'ปลิงทะเลอัญมณี', icon: '🥒', kind: 'fish', base: 450, rar: 3, w: 's', dr: 0.6, hr: [20, 4] },
  n_yinyang_koi: { name: 'ปลาคาร์ปสุริยันจันทรา', icon: '🐠', kind: 'fish', base: 8400, rar: 5, w: 'f', dr: 0.3, hr: [22, 4] },
  n_galaxy_whale: { name: 'ปลาวาฬแคระดาราจักร', icon: '🐋', kind: 'fish', base: 11700, rar: 5, w: 's', dr: 0.3, hr: [23, 4] },
  n_cyber_0317: { name: 'ปลานีออนไซเบอร์ 03:17', icon: '🐠', kind: 'fish', base: 13800, rar: 5, w: 's', dr: 0.3, hr: [3, 4] },
  n_phoenix_betta: { name: 'ปลาวิหคเพลิงราตรี', icon: '🐠', kind: 'fish', base: 9600, rar: 5, w: 'f', dr: 0.3, hr: [22, 4] },
  n_seraph_ray: { name: 'ปลากระเบนปีกทอง', icon: '🌌', kind: 'fish', base: 11250, rar: 5, w: 's', dr: 0.3, hr: [22, 4] },
  n_sakura_goldfish: { name: 'ปลาซากุระเที่ยงคืน', icon: '🐠', kind: 'fish', base: 2280, rar: 4, w: 'f', dr: 0.6, hr: [21, 4] },
  n_cursed_bone: { name: 'ปลาโครงกระดูกต้องสาป', icon: '💀', kind: 'fish', base: 2460, rar: 4, w: 's', dr: 0.6, hr: [0, 4] },
  n_baby_leviathan: { name: 'ปลาเลวีอาธานจิ๋ว', icon: '🐉', kind: 'fish', base: 14700, rar: 5, w: 's', dr: 0.3, hr: [2, 4] },
  serpent:     { name: 'งูทะเลยักษ์', icon: '🐍', kind: 'fish', base: 18400, rar: 5, w: 's', dr: 0.2 },
  stormfish:   { name: 'ปลาพายุ', icon: '⛈️', kind: 'fish', base: 18800, rar: 5, w: 's', dr: 0.2 },
  whirlfish:   { name: 'ปลาวังวน', icon: '🌀', kind: 'fish', base: 19200, rar: 5, w: 's', dr: 0.2 },
  ghostship:   { name: 'ปลาเรือผี', icon: '🏴‍☠️', kind: 'fish', base: 19600, rar: 5, w: 's', dr: 0.2 },
  treasurefish: { name: 'ปลาสมบัติโจรสลัด', icon: '💰', kind: 'fish', base: 20000, rar: 5, w: 's', dr: 0.2 },
  timefish:    { name: 'ปลานาฬิกาทราย', icon: '⏳', kind: 'fish', base: 20400, rar: 5, w: 's', dr: 0.2 },
  nightmare:   { name: 'ปลาฝันร้าย', icon: '👁️', kind: 'fish', base: 20800, rar: 5, w: 's', dr: 0.2 },
  winged:      { name: 'ปลาเทวดาปีกขาว', icon: '😇', kind: 'fish', base: 21200, rar: 5, w: 's', dr: 0.2 },
  seaemperor:  { name: 'จักรพรรดิมังกรทะเล', icon: '🐲', kind: 'fish', base: 99000, rar: 5, w: 's', dr: 0.1 },
  chest:    { name: 'หีบสมบัติ', icon: '💎', kind: 'fish', base: 3000, rar: 4 },

  fried_rice:   { name: 'ข้าวผัด', icon: '🍚', kind: 'meal', base: 150, eat: { hunger: 35, energy: 5 } },
  corn_soup:    { name: 'ซุปข้าวโพด', icon: '🥣', kind: 'meal', base: 300, eat: { hunger: 30, energy: 8 } },
  grilled_fish: { name: 'ปลาเผา', icon: '🍤', kind: 'meal', base: 260, eat: { hunger: 45, energy: 10 } },
  tomyum:       { name: 'ต้มยำ', icon: '🍲', kind: 'meal', base: 500, eat: { hunger: 50, energy: 15 } },
  durian_sweet: { name: 'ทุเรียนเชื่อม', icon: '🍨', kind: 'meal', base: 650, eat: { hunger: 30, energy: 25, health: 5 } },
  // 🥕 dishes for the garden crops that had none (pictures: recoloured from corn_soup, thaitea, milk_pudding, somtam)
  pumpkin_soup:   { name: 'ซุปฟักทอง', icon: '🥣', kind: 'meal', base: 420, eat: { hunger: 35, energy: 8 } },
  melon_smoothie: { name: 'แตงโมปั่น', icon: '🥤', kind: 'meal', base: 380, eat: { hunger: 15, energy: 12 } },
  berry_pudding:  { name: 'พุดดิ้งสตรอว์เบอร์รี่', icon: '🍮', kind: 'meal', base: 480, eat: { hunger: 25, happy: 4 } },
  carrot_salad:   { name: 'ส้มตำแครอท', icon: '🥗', kind: 'meal', base: 430, eat: { hunger: 30, health: 4 } },
  omelet:       { name: 'ไข่เจียวฟู', icon: '🍳', kind: 'meal', base: 180, eat: { hunger: 35, energy: 6 } },
  kaprao_moo:   { name: 'กะเพราหมูไข่ดาว', icon: '🍛', kind: 'meal', base: 420, eat: { hunger: 55, energy: 12 } },
  milk_pudding: { name: 'พุดดิ้งนมสด', icon: '🍮', kind: 'meal', base: 300, eat: { hunger: 25, energy: 10, happy: 4 } },
  steak:        { name: 'สเต็กเนื้อย่าง', icon: '🥩', kind: 'meal', base: 560, eat: { hunger: 60, energy: 15, health: 3 } },
  beef_salad:   { name: 'น้ำตกเนื้อ', icon: '🥗', kind: 'meal', base: 480, eat: { hunger: 50, energy: 12 } },
  pork_rice:    { name: 'ข้าวผัดหมูใส่ไข่', icon: '🍚', kind: 'meal', base: 400, eat: { hunger: 50, energy: 10 } },
  // 🎣 6 Dec: dishes from fish you caught yourself (the kitchen doesn't sell these fish)
  mackerel_fry: { name: 'ปลาทูทอดน้ำพริก', icon: '🐟', kind: 'meal', base: 300, eat: { hunger: 40, energy: 8 } },
  goong_tomyum: { name: 'ต้มยำกุ้ง', icon: '🦐', kind: 'meal', base: 360, eat: { hunger: 45, energy: 12 } },
  squid_grill:  { name: 'หมึกย่าง', icon: '🦑', kind: 'meal', base: 300, eat: { hunger: 35, energy: 10 } },
  crab_rice:    { name: 'ข้าวผัดปู', icon: '🦀', kind: 'meal', base: 280, eat: { hunger: 50, energy: 10 } },
  kaengsom:     { name: 'แกงส้มปลาช่อน', icon: '🍲', kind: 'meal', base: 450, eat: { hunger: 50, energy: 12 } },
  eel_grill:    { name: 'ปลาไหลย่างซีอิ๊ว', icon: '🍱', kind: 'meal', base: 300, eat: { hunger: 45, energy: 12, health: 3 } },
  salmon_steak: { name: 'สเต็กแซลมอน', icon: '🍣', kind: 'meal', base: 600, eat: { hunger: 55, energy: 15, health: 5 } },
  tuna_yum:     { name: 'ยำทูน่า', icon: '🥗', kind: 'meal', base: 650, eat: { hunger: 45, energy: 15, happy: 4 } },
  // 25 Dec: 28 more, each with a picture of its own (assets/dish/, tools/cut_dec25.py): 16 from fish, 12 from the farm
  tilapia_salt: { name: 'ปลานิลเผาเกลือ', icon: '🐟', kind: 'meal', base: 300, eat: { hunger: 45, energy: 9 } },
  catfish_grill: { name: 'ปลาดุกย่างน้ำปลาหวาน', icon: '🐟', kind: 'meal', base: 240, eat: { hunger: 40, energy: 8 } },
  seabass_lime: { name: 'ปลากะพงนึ่งมะนาว', icon: '🐟', kind: 'meal', base: 430, eat: { hunger: 50, energy: 12, health: 3 } },
  snapper_sauce: { name: 'ปลากะพงแดงสามรส', icon: '🐠', kind: 'meal', base: 560, eat: { hunger: 50, energy: 13 } },
  grouper_soy: { name: 'ปลาเก๋านึ่งซีอิ๊ว', icon: '🐟', kind: 'meal', base: 680, eat: { hunger: 55, energy: 15, health: 4 } },
  octopus_grill: { name: 'หมึกยักษ์ย่าง', icon: '🐙', kind: 'meal', base: 540, eat: { hunger: 45, energy: 13 } },
  ray_curry: { name: 'กระเบนผัดเผ็ด', icon: '🥘', kind: 'meal', base: 720, eat: { hunger: 55, energy: 15 } },
  marlin_pepper: { name: 'สเต็กปลากระโทงพริกไทยดำ', icon: '🍽️', kind: 'meal', base: 1720, eat: { hunger: 65, energy: 18, health: 5 } },
  trout_butter: { name: 'ปลาเทราต์ทอดเนย', icon: '🐟', kind: 'meal', base: 420, eat: { hunger: 45, energy: 12 } },
  suai_herb: { name: 'ปลาสวายลุยสวน', icon: '🌿', kind: 'meal', base: 400, eat: { hunger: 50, energy: 11, health: 2 } },
  sardine_tomato: { name: 'ปลาซาร์ดีนซอสมะเขือเทศ', icon: '🥫', kind: 'meal', base: 330, eat: { hunger: 40, energy: 9 } },
  minnow_fry: { name: 'ปลาซิวทอดกรอบ', icon: '🍤', kind: 'meal', base: 190, eat: { hunger: 30, energy: 7 } },
  carp_soup: { name: 'ต้มส้มปลาไน', icon: '🍲', kind: 'meal', base: 420, eat: { hunger: 48, energy: 12 } },
  homok: { name: 'ห่อหมกปลากราย', icon: '🍃', kind: 'meal', base: 480, eat: { hunger: 48, energy: 13, health: 3 } },
  silverbarb_sweet: { name: 'ปลาตะเพียนต้มเค็ม', icon: '🍲', kind: 'meal', base: 230, eat: { hunger: 42, energy: 9 } },
  herring_grill: { name: 'ปลาหลังเขียวย่าง', icon: '🐟', kind: 'meal', base: 220, eat: { hunger: 36, energy: 8 } },
  moo_ping: { name: 'หมูปิ้งข้าวเหนียว', icon: '🍢', kind: 'meal', base: 340, eat: { hunger: 48, energy: 10 } },
  pork_garlic: { name: 'หมูกระเทียมราดข้าว', icon: '🍛', kind: 'meal', base: 380, eat: { hunger: 50, energy: 11 } },
  tomjued: { name: 'ต้มจืดหมูสับวุ้นเส้น', icon: '🍲', kind: 'meal', base: 400, eat: { hunger: 42, energy: 11, health: 3 } },
  larb_moo: { name: 'ลาบหมู', icon: '🥗', kind: 'meal', base: 430, eat: { hunger: 48, energy: 12 } },
  green_curry: { name: 'แกงเขียวหวานเนื้อ', icon: '🍛', kind: 'meal', base: 580, eat: { hunger: 55, energy: 14 } },
  beef_jerky: { name: 'เนื้อแดดเดียว', icon: '🥩', kind: 'meal', base: 460, eat: { hunger: 45, energy: 12 } },
  pumpkin_egg: { name: 'ผัดฟักทองใส่ไข่', icon: '🎃', kind: 'meal', base: 390, eat: { hunger: 42, energy: 10, health: 2 } },
  palo: { name: 'ไข่พะโล้', icon: '🥚', kind: 'meal', base: 400, eat: { hunger: 50, energy: 11 } },
  corn_butter: { name: 'ข้าวโพดปิ้งเนย', icon: '🌽', kind: 'meal', base: 300, eat: { hunger: 30, energy: 8 } },
  egg_yum: { name: 'ยำไข่ดาว', icon: '🍳', kind: 'meal', base: 360, eat: { hunger: 40, energy: 10 } },
  durian_rice: { name: 'ข้าวเหนียวทุเรียน', icon: '🍨', kind: 'meal', base: 620, eat: { hunger: 40, energy: 13, happy: 4 } },
  berry_pancake: { name: 'แพนเค้กสตรอว์เบอร์รี่', icon: '🥞', kind: 'meal', base: 520, eat: { hunger: 30, energy: 12, happy: 5 } },
  // restaurant menu (sold at the restaurant and through the delivery app)
  kaprao:  { name: 'ข้าวกะเพรา', icon: '🍛', kind: 'meal', base: 100, eat: { hunger: 32 }, menu: 1 },
  noodle:  { name: 'ก๋วยเตี๋ยว', icon: '🍜', kind: 'meal', base: 80, eat: { hunger: 26 }, menu: 1 },
  somtam:  { name: 'ส้มตำ', icon: '🥗', kind: 'meal', base: 90, eat: { hunger: 22, energy: 6 }, menu: 1 },
  shabu:   { name: 'ชุดชาบู', icon: '🍲', kind: 'meal', base: 320, eat: { hunger: 70, energy: 10 }, menu: 1 },

  // 🧁 bakery (sold only at ร้านเบเกอรี่หวานใจ; can't be resold to NPCs)
  bk_bread:     { name: 'ขนมปังเนยสด', icon: '🍞', kind: 'meal', base: 40, eat: { hunger: 14, happy: 2 }, bake: 1 },
  bk_croissant: { name: 'ครัวซองต์เนยฝรั่งเศส', icon: '🥐', kind: 'meal', base: 70, eat: { hunger: 16, energy: 4, happy: 3 }, bake: 1 },
  bk_donut:     { name: 'โดนัทเคลือบช็อกโกแลต', icon: '🍩', kind: 'meal', base: 55, eat: { hunger: 12, happy: 5 }, bake: 1 },
  bk_cupcake:   { name: 'คัพเค้กสตรอว์เบอร์รี', icon: '🧁', kind: 'meal', base: 80, eat: { hunger: 10, happy: 7 }, bake: 1 },
  bk_choco:     { name: 'เค้กช็อกโกแลตหน้านิ่ม', icon: '🍰', kind: 'meal', base: 120, eat: { hunger: 18, happy: 9 }, bake: 1 },
  bk_coconut:   { name: 'เค้กมะพร้าวอ่อน', icon: '🍥', kind: 'meal', base: 140, eat: { hunger: 18, happy: 10 }, bake: 1 },
  bk_cheese:    { name: 'บลูเบอร์รีชีสเค้ก', icon: '🫐', kind: 'meal', base: 160, eat: { hunger: 20, happy: 11 }, bake: 1 },
  bk_bday:      { name: 'เค้กวันเกิดทั้งก้อน', icon: '🎂', kind: 'meal', base: 900, eat: { hunger: 45, energy: 10, happy: 30 }, bake: 1 },

  // convenience-store goods (sold only at the 24-hour store)
  offering: { name: 'ชุดธูปเทียนดอกไม้', icon: '🪷', kind: 'goods', base: 20 },
  malai:  { name: 'พวงมาลัยดอกมะลิ', icon: '🌼', kind: 'goods', base: 30 },
  khaotom: { name: 'ข้าวต้มมัด', icon: '🍙', kind: 'goods', base: 25, eat: { hunger: 20 } },
  kanomthai: { name: 'ขนมไทย', icon: '🍡', kind: 'goods', base: 18, eat: { hunger: 8, happy: 3 } },
  amulet: { name: 'ผ้ายันต์นำโชค', icon: '🧧', kind: 'goods', base: 199 },
  namlamyai: { name: 'น้ำลำไยเย็น', icon: '🍯', kind: 'goods', base: 15, eat: { energy: 6, hunger: 3, happy: 1 } },
  water:  { name: 'น้ำดื่ม', icon: '💧', kind: 'goods', base: 12, eat: { energy: 3, hunger: 2 } },
  bread:  { name: 'ขนมปังไส้หมูหยอง', icon: '🥐', kind: 'goods', base: 30, eat: { hunger: 18 } },
  coffee: { name: 'กาแฟกระป๋อง', icon: '☕', kind: 'goods', base: 35, eat: { energy: 12 } },
  // 🧰 crafting materials (dropped while fishing / harvesting / working; gshard only from the workshop for 💎 or contest prizes)
  wood:     { name: 'ไม้', icon: '🪵', kind: 'mat', base: 15 },
  cloth:    { name: 'ผ้า', icon: '🧵', kind: 'mat', base: 20 },
  shell:    { name: 'เปลือกหอยมุก', icon: '🐚', kind: 'mat', base: 25 },
  crystal:  { name: 'เศษคริสตัล', icon: '💠', kind: 'mat', base: 120 },
  snow:     { name: 'เกล็ดหิมะ', icon: '❄️', kind: 'mat', base: 30 },   // December only
  wedcake:  { name: 'ขนมแต่งงาน', icon: '🎂', kind: 'goods', base: 40 },   // 💒 a guest's keepsake from a wedding
  gshard:   { name: 'ชิ้นส่วนเพชร', icon: '💎', kind: 'mat', base: 0, nosell: 1 },
  fcbait:   { name: 'เหยื่อแข่งตกปลา', icon: '🪱', kind: 'goods', base: 50, fcb: 1 },   // sold only during the fishing contest: each catch in the contest uses one, the fish comes out heavier
  umbrella: { name: 'ร่มกันฝน', icon: '☂️', kind: 'goods', base: 180, umb: 1 },   // sold only by the umbrella man who walks into the square when it rains · kept in the bag: opens by itself when it rains outdoors, keeps you dry (no cold from the rain)
  choco:  { name: 'กล่องช็อกโกแลตวาเลนไทน์', icon: '🍫', kind: 'goods', base: 80, eat: { hunger: 10, happy: 12 } },   // 💘 from the Valentine's mail
  bento:  { name: 'ข้าวกล่องเวฟ', icon: '🍱', kind: 'goods', base: 55, eat: { hunger: 32, energy: 4 } },
  petegg: { name: 'ไข่สัตว์เลี้ยงปริศนา', icon: '🥚', spr: 'i_egg1', kind: 'goods', base: 0, egg: 1 },
  petegg2: { name: 'ไข่หายาก', icon: '💚', spr: 'i_egg2', kind: 'goods', base: 0, egg: 2, nosell: 1 }, petegg3: { name: 'ไข่เอพิก', icon: '💜', spr: 'i_egg3', kind: 'goods', base: 0, egg: 3, nosell: 1 },
  petegg4: { name: 'ไข่อวกาศ', icon: '🌌', spr: 'i_egg4', kind: 'goods', base: 0, egg: 4, nosell: 1 },   // 🔒 tiers 2-3 only from the gacha machine (server/gacha.js: never to be sold or traded), 4 nowhere yet (admins get one each to try)
  gticket: { name: 'ตั๋วหมุนกาชา', icon: '🎫', img: 'gacha/ticket', kind: 'goods', base: 0, nosell: 1, desc: 'ใช้หมุนตู้กาชาแทนเพชรได้ 1 ครั้ง' },
  popcorn: { name: 'ป๊อปคอร์นคาราเมล', icon: '🍿', kind: 'goods', base: 45, eat: { hunger: 8, happy: 5 } },
  meatball: { name: 'ลูกชิ้นปิ้ง', icon: '🍢', kind: 'goods', base: 25, eat: { hunger: 10, happy: 3 } },
  sausage: { name: 'ไส้กรอกอีสาน', icon: '🌭', kind: 'goods', base: 30, eat: { hunger: 12, happy: 3 } },
  coconutice: { name: 'ไอติมกะทิมะพร้าว', icon: '🥥', kind: 'goods', base: 25, eat: { hunger: 4, happy: 8 } },
  kanomkrok: { name: 'ขนมครก', icon: '🥞', kind: 'goods', base: 20, eat: { hunger: 8, happy: 4 } },
  quaileggs: { name: 'ไข่นกกระทา', icon: '🍳', kind: 'goods', base: 20, eat: { hunger: 7, happy: 3 } },
  thaitea: { name: 'ชาเย็น', icon: '🧋', kind: 'goods', base: 25, eat: { hunger: 2, happy: 6 } },
  lc_mango: { name: 'ลูกชุบมะม่วง', icon: '🥭', kind: 'goods', base: 28, eat: { hunger: 5, happy: 7 } },   // 🍡 ป้าละมุน's own sweets (sheet 7 of 25 Dec)
  lc_chili: { name: 'ลูกชุบพริกแดง', icon: '🌶️', kind: 'goods', base: 28, eat: { hunger: 5, happy: 7 } },
  lc_mangosteen: { name: 'ลูกชุบมังคุด', icon: '🍡', kind: 'goods', base: 28, eat: { hunger: 5, happy: 7 } },
  kanomchan: { name: 'ขนมชั้นกุหลาบ', icon: '🌸', kind: 'goods', base: 26, eat: { hunger: 8, happy: 5 } },
  tongyib: { name: 'ทองหยิบ', icon: '🌼', kind: 'goods', base: 32, eat: { hunger: 7, happy: 7 } },
  foithong: { name: 'ฝอยทอง', icon: '🧡', kind: 'goods', base: 34, eat: { hunger: 7, happy: 8 } },
  tongyod: { name: 'ทองหยอด', icon: '💛', kind: 'goods', base: 32, eat: { hunger: 7, happy: 7 } },
  mango_rice: { name: 'ข้าวเหนียวมะม่วง', icon: '🥭', kind: 'goods', base: 60, eat: { hunger: 18, happy: 10 } },
  bualoy: { name: 'บัวลอยสีรุ้ง', icon: '🥣', kind: 'goods', base: 38, eat: { hunger: 10, happy: 8 } },
  kanomtan: { name: 'ขนมตาล', icon: '🧁', kind: 'goods', base: 24, eat: { hunger: 9, happy: 4 } },
  sweet_box: { name: 'กล่องขนมไทยผูกโบว์', icon: '🎁', kind: 'goods', base: 180, eat: { hunger: 25, happy: 20 } },
  luukchup: { name: 'ลูกชุบ', icon: '🍡', kind: 'goods', base: 25, eat: { hunger: 5, happy: 6 } },
  cottoncandy: { name: 'สายไหมสีชมพู', icon: '🍭', kind: 'goods', base: 35, eat: { hunger: 3, happy: 7 } },
  soda: { name: 'น้ำอัดลมเย็นเจี๊ยบ', icon: '🥤', kind: 'goods', base: 25, eat: { hunger: 2, happy: 3 } },
  hotdog: { name: 'ฮอตดอกจัมโบ้', icon: '🌭', kind: 'goods', base: 60, eat: { hunger: 22, happy: 2 } },
  balloon: { name: 'ลูกโป่งสวนสนุก', icon: '🎈', kind: 'goods', base: 50, eat: { happy: 10 } },
  parkplush: { name: 'ตุ๊กตาของฝากสวนสนุก', icon: '🧸', kind: 'goods', base: 250 },
  // 🧸 game-centre plush toys (claw machine / prize counter)
  py_duck: { name: 'ตุ๊กตาเป็ดเหลือง', icon: '🐤', kind: 'goods', base: 40, spr: 'py_duck', plush: 1 },
  py_cub: { name: 'ตุ๊กตาหมีน้อย', icon: '🧸', kind: 'goods', base: 40, spr: 'py_cub', plush: 1 },
  py_bunny: { name: 'ตุ๊กตากระต่ายถือแครอท', icon: '🐰', kind: 'goods', base: 60, spr: 'py_bunny', plush: 1 },
  py_cat: { name: 'ตุ๊กตาแมวลาย', icon: '🐱', kind: 'goods', base: 60, spr: 'py_cat', plush: 1 },
  py_bear: { name: 'ตุ๊กตาหมีสีน้ำตาล', icon: '🧸', kind: 'goods', base: 80, spr: 'py_bear', plush: 1 },
  py_panda: { name: 'ตุ๊กตาแพนด้า', icon: '🐼', kind: 'goods', base: 100, spr: 'py_panda', plush: 1 },
  py_dino: { name: 'ตุ๊กตาไดโนเขียว', icon: '🦕', kind: 'goods', base: 100, spr: 'py_dino', plush: 1 },
  py_star: { name: 'ตุ๊กตาดาวยิ้ม', icon: '⭐', kind: 'goods', base: 130, spr: 'py_star', plush: 1 },
  py_gold: { name: 'ตุ๊กตาหมีทองคำ', icon: '🏅', kind: 'goods', base: 600, spr: 'py_gold', plush: 1 },
  icecream: { name: 'ไอศกรีมแท่ง', icon: '🍦', kind: 'goods', base: 25, eat: { hunger: 6, happy: 4 } },
  snack:  { name: 'ขนม', icon: '🍪', kind: 'goods', base: 30, eat: { hunger: 10 }, wholesale: 18, stock: 80, refill: 8 },
  drink:  { name: 'เครื่องดื่มชูกำลัง', icon: '🥤', kind: 'goods', base: 400, eat: { energy: 20 }, keepEnergy: 1, dayMax: 3, wholesale: 280, stock: 12, refill: 25 },   // the one drink that still gives energy: pricey, 3 a day
  med_fever:  { name: 'ยาลดไข้', icon: '💊', kind: 'goods', pharmacy: true, base: 300, cures: ['cold'], eat: { health: 5 } },
  med_flu:    { name: 'ยาต้านไวรัส', icon: '🧪', kind: 'goods', pharmacy: true, base: 900, cures: ['flu'], eat: { health: 5 } },
  med_ors:    { name: 'ผงเกลือแร่ + ยาฆ่าเชื้อ', icon: '🧂', kind: 'goods', pharmacy: true, base: 250, cures: ['poison'], eat: { health: 5 } },
  med_sleep:  { name: 'ยานอนหลับ', icon: '😴', kind: 'goods', pharmacy: true, base: 200, cures: ['insomnia'], eat: { health: 2 } },
  med_vit:    { name: 'วิตามินรวม + น้ำเกลือแร่', icon: '💉', kind: 'goods', pharmacy: true, base: 350, cures: ['exhaust', 'malnut'], eat: { energy: 10, health: 5 } },
  painkiller: { name: 'ยาแก้ปวด/ยาบำรุง', icon: '💊', kind: 'goods', pharmacy: true, base: 150, eat: { health: 20 } },
  medkit: { name: 'ชุดปฐมพยาบาล', icon: '🩹', kind: 'goods', pharmacy: true, cures: ['injury'], base: 250, eat: { health: 30 }, wholesale: 180, stock: 10, refill: 40 },
};
const CATEGORIES = { crop: '🌾 พืชผล', fish: '🐟 ปลา', meal: '🍱 อาหาร', goods: '📦 สินค้า', mat: '🧰 วัตถุดิบ' };

const CROPS = {
  rice:   { seed: 15,  grow: 240, min: 3, max: 5 },
  corn:   { seed: 30,  grow: 360, min: 4, max: 5 },
  chili:  { seed: 50,  grow: 480, min: 4, max: 5 },
  durian: { seed: 200, grow: 900, min: 3, max: 4 },
  tomato: { seed: 70, grow: 600, min: 4, max: 5 },
  sunflower: { seed: 60, grow: 540, min: 4, max: 5 },
  pumpkin: { seed: 110, grow: 720, min: 3, max: 4 },
  watermelon: { seed: 150, grow: 840, min: 3, max: 4 },
  carrot: { seed: 9, grow: 150, min: 3, max: 5 },          // 🥕 quick and cheap
  strawberry: { seed: 120, grow: 1080, min: 3, max: 5 },   // 🍓 slow and dear
};
for (const id of Object.keys(CROPS)) ITEMS['sd_' + id] = { name: 'เมล็ด' + ITEMS[id].name, icon: '🌱', kind: 'goods', base: 0, nosell: 1, seed: id, desc: 'ซื้อที่ร้านต้นไม้ · 1 เมล็ด ปลูกแปลงดินที่บ้านได้ 1 ช่อง' };   // 🌱 seed packets (the nursery)
// ops: what each ingredient goes through in the cooking battle before it goes on the plate (chop / fry need you standing
// at the board or the pan; boil / grill cook by themselves and must be taken off in time or they are ruined)
const RECIPES = [
  { id: 'fried_rice',   in: { rice: 2 }, ops: { rice: ['fry'] } },
  { id: 'corn_soup',    in: { corn: 2, rice: 1 }, ops: { corn: ['chop', 'boil'], rice: ['boil'] } },
  { id: 'grilled_fish', in: { catfish: 1, chili: 1 }, ops: { catfish: ['chop', 'grill'], chili: ['chop'] } },
  { id: 'tomyum',       in: { tilapia: 1, chili: 1, corn: 1 }, ops: { tilapia: ['chop', 'boil'], chili: ['chop'], corn: ['chop', 'boil'] } },
  { id: 'durian_sweet', in: { durian: 1, rice: 1 }, ops: { durian: ['chop'], rice: ['boil'] } },
  { id: 'omelet',       in: { r_egg: 2, rice: 1 }, ops: { r_egg: ['fry'], rice: ['boil'] } },
  { id: 'kaprao_moo',   in: { r_pork: 1, chili: 1, r_egg: 1, rice: 1 }, ops: { r_pork: ['chop', 'fry'], chili: ['chop'], r_egg: ['fry'], rice: ['boil'] } },
  { id: 'milk_pudding', in: { r_milk: 2, r_egg: 1 }, ops: { r_milk: ['boil'], r_egg: ['boil'] } },
  { id: 'steak',        in: { r_beef: 1, corn: 1, tomato: 1 }, ops: { r_beef: ['grill'], corn: ['boil'], tomato: ['chop'] } },
  { id: 'beef_salad',   in: { r_beef: 1, chili: 1, rice: 1 }, ops: { r_beef: ['chop', 'grill'], chili: ['chop'], rice: ['boil'] } },
  { id: 'pork_rice',    in: { r_pork: 1, r_egg: 1, rice: 2 }, ops: { r_pork: ['chop', 'fry'], r_egg: ['fry'], rice: ['fry'] } },
  // 🥕 garden crops
  { id: 'pumpkin_soup',   in: { pumpkin: 1, r_milk: 1 }, ops: { pumpkin: ['chop', 'boil'], r_milk: ['boil'] } },
  { id: 'melon_smoothie', in: { watermelon: 1 }, ops: { watermelon: ['chop'] } },
  { id: 'berry_pudding',  in: { strawberry: 1, r_milk: 1, r_egg: 1 }, ops: { strawberry: ['chop'], r_milk: ['boil'], r_egg: ['boil'] } },
  { id: 'carrot_salad',   in: { carrot: 3, chili: 1, tomato: 1 }, ops: { carrot: ['chop'], chili: ['chop'], tomato: ['chop'] } },
  // 🎣 catch: 1 = the fish must be caught (the kitchen pantry doesn't sell it)
  { id: 'mackerel_fry', catch: 1, in: { mackerel: 2, chili: 1 }, ops: { mackerel: ['fry'], chili: ['chop'] } },
  { id: 'goong_tomyum', catch: 1, in: { shrimp: 3, chili: 1 }, ops: { shrimp: ['boil'], chili: ['chop'] } },
  { id: 'squid_grill',  catch: 1, in: { squid: 2 }, ops: { squid: ['chop', 'grill'] } },
  { id: 'crab_rice',    catch: 1, in: { crab: 1, rice: 2, r_egg: 1 }, ops: { crab: ['chop', 'fry'], rice: ['fry'], r_egg: ['fry'] } },
  { id: 'kaengsom',     catch: 1, in: { snakehead: 2, tomato: 1, chili: 1 }, ops: { snakehead: ['chop', 'boil'], tomato: ['chop'], chili: ['chop'] } },
  { id: 'eel_grill',    catch: 1, in: { eel: 1, rice: 1 }, ops: { eel: ['chop', 'grill'], rice: ['boil'] } },
  { id: 'salmon_steak', catch: 1, in: { salmon: 1, corn: 1 }, ops: { salmon: ['grill'], corn: ['boil'] } },
  { id: 'tuna_yum',     catch: 1, in: { tuna: 1, tomato: 1, chili: 1 }, ops: { tuna: ['chop'], tomato: ['chop'], chili: ['chop'] } },
  { id: 'tilapia_salt', catch: 1, in: { tilapia: 2, chili: 1 }, ops: { tilapia: ['grill'], chili: ['chop'] } },
  { id: 'catfish_grill', catch: 1, in: { catfish: 2, rice: 1 }, ops: { catfish: ['chop', 'grill'], rice: ['boil'] } },
  { id: 'seabass_lime', catch: 1, in: { seabass: 1, chili: 2 }, ops: { seabass: ['boil'], chili: ['chop'] } },
  { id: 'snapper_sauce', catch: 1, in: { snapper: 1, chili: 1, tomato: 1 }, ops: { snapper: ['fry'], chili: ['chop'], tomato: ['chop', 'boil'] } },
  { id: 'grouper_soy', catch: 1, in: { grouper: 1, carrot: 2, rice: 1 }, ops: { grouper: ['boil'], carrot: ['chop'], rice: ['boil'] } },
  { id: 'octopus_grill', catch: 1, in: { octopus: 1, chili: 1 }, ops: { octopus: ['chop', 'grill'], chili: ['chop'] } },
  { id: 'ray_curry', catch: 1, in: { stingray: 1, chili: 2 }, ops: { stingray: ['chop', 'fry'], chili: ['chop'] } },
  { id: 'marlin_pepper', catch: 1, in: { sailfish: 1, chili: 1 }, ops: { sailfish: ['grill'], chili: ['chop'] } },
  { id: 'trout_butter', catch: 1, in: { trout: 1, r_milk: 1, carrot: 1 }, ops: { trout: ['fry'], r_milk: ['boil'], carrot: ['chop'] } },
  { id: 'suai_herb', catch: 1, in: { pangasius: 1, chili: 1, carrot: 2 }, ops: { pangasius: ['chop', 'fry'], chili: ['chop'], carrot: ['chop'] } },
  { id: 'sardine_tomato', catch: 1, in: { sardine: 3, tomato: 1 }, ops: { sardine: ['fry'], tomato: ['chop', 'boil'] } },
  { id: 'minnow_fry', catch: 1, in: { sfish: 4 }, ops: { sfish: ['fry'] } },
  { id: 'carp_soup', catch: 1, in: { carp: 2, tomato: 1, chili: 1 }, ops: { carp: ['chop', 'boil'], tomato: ['chop'], chili: ['chop'] } },
  { id: 'homok', catch: 1, in: { featherback: 1, chili: 1, r_egg: 1 }, ops: { featherback: ['chop', 'boil'], chili: ['chop'], r_egg: ['boil'] } },
  { id: 'silverbarb_sweet', catch: 1, in: { rudd: 3, carrot: 1 }, ops: { rudd: ['boil'], carrot: ['chop'] } },
  { id: 'herring_grill', catch: 1, in: { herring: 3 }, ops: { herring: ['grill'] } },
  { id: 'moo_ping', in: { r_pork: 1, rice: 2 }, ops: { r_pork: ['chop', 'grill'], rice: ['boil'] } },
  { id: 'pork_garlic', in: { r_pork: 1, rice: 1, carrot: 1 }, ops: { r_pork: ['chop', 'fry'], rice: ['boil'], carrot: ['chop'] } },
  { id: 'tomjued', in: { r_pork: 1, carrot: 3 }, ops: { r_pork: ['chop', 'boil'], carrot: ['chop', 'boil'] } },
  { id: 'larb_moo', in: { r_pork: 1, chili: 1, rice: 1 }, ops: { r_pork: ['chop', 'fry'], chili: ['chop'], rice: ['fry'] } },
  { id: 'green_curry', in: { r_beef: 1, chili: 1, r_milk: 1 }, ops: { r_beef: ['chop', 'boil'], chili: ['chop'], r_milk: ['boil'] } },
  { id: 'beef_jerky', in: { r_beef: 1, chili: 1 }, ops: { r_beef: ['chop', 'fry'], chili: ['chop'] } },
  { id: 'pumpkin_egg', in: { pumpkin: 1, r_egg: 2 }, ops: { pumpkin: ['chop', 'fry'], r_egg: ['fry'] } },
  { id: 'palo', in: { r_egg: 3, r_pork: 1 }, ops: { r_egg: ['boil'], r_pork: ['chop', 'boil'] } },
  { id: 'corn_butter', in: { corn: 2, r_milk: 1 }, ops: { corn: ['grill'], r_milk: ['boil'] } },
  { id: 'egg_yum', in: { r_egg: 2, chili: 1, tomato: 1 }, ops: { r_egg: ['fry'], chili: ['chop'], tomato: ['chop'] } },
  { id: 'durian_rice', in: { durian: 1, rice: 2, r_milk: 1 }, ops: { durian: ['chop'], rice: ['boil'], r_milk: ['boil'] } },
  { id: 'berry_pancake', in: { strawberry: 1, r_egg: 1, r_milk: 1, rice: 1 }, ops: { strawberry: ['chop'], r_egg: ['fry'], r_milk: ['fry'], rice: ['fry'] } },
];
// 🔨 crafting at the town workshop: in = items used up; out = the craft-only furniture of the same id
const CRAFTS = [
  { id: 'cr_rocker', in: { wood: 8, cloth: 2 } },
  { id: 'cr_quilt',  in: { cloth: 10, sunflower: 3 } },
  { id: 'cr_shelf',  in: { wood: 6, shell: 8 } },
  { id: 'cr_bonsai', in: { wood: 5, crystal: 2, tomato: 5 } },
  { id: 'cr_tank',   in: { shell: 10, crystal: 4, koi: 1 } },
  { id: 'cr_arch',   in: { wood: 20, crystal: 6, gshard: 3 } },   // legend: glows
  // 🧵 30 Nov: cloth-and-wood pieces (art: tools/sheets/living_furn.jpg, tools/add_living_furn.py craft)
  { id: 'cr_box',     in: { wood: 8 } },   // 📦 home storage box (bag ⇄ box, server/box.js)
  { id: 'cr_cushion', in: { cloth: 4 } },
  { id: 'cr_stool',   in: { wood: 3, cloth: 3 } },
  { id: 'cr_rtable',  in: { wood: 4, cloth: 6 } },
  { id: 'cr_gchair',  in: { wood: 4, cloth: 5 } },
  { id: 'cr_woodart', in: { wood: 6, crystal: 1 } },
  { id: 'cr_stable',  in: { wood: 10 } },
  { id: 'cr_curtain', in: { cloth: 12, wood: 4, crystal: 1 } },
  { id: 'cr_cabinet', in: { wood: 14, shell: 4 } },
  { id: 'cr_redarm',  in: { wood: 6, cloth: 14, crystal: 2 } },
  // 🎄 Christmas: December only (season = Thai calendar month)
  { id: 'xm_tree',    in: { snow: 15, wood: 6 }, season: 12 },
  { id: 'xm_snowman', in: { snow: 25, cloth: 3 }, season: 12 },
  { id: 'xm_wreath',  in: { snow: 10, sunflower: 4 }, season: 12 },
  { id: 'xm_sleigh',  in: { snow: 10, wood: 12, cloth: 4 }, season: 12 },
  { id: 'xm_candy',   in: { snow: 12, crystal: 1, sunflower: 2 }, season: 12 },
  { id: 'xm_globe',   in: { snow: 30, crystal: 4, gshard: 2 }, season: 12 },   // legend: glows
];
// chance per stat event (one roll per material)
const MAT_DROPS = { fish: [['shell', .12], ['crystal', .03], ['snow', .15, 12]], harvest: [['wood', .25], ['crystal', .03], ['snow', .15, 12]], shifts: [['wood', .3], ['cloth', .25], ['crystal', .03], ['snow', .2, 12]], jobmis: [['cloth', .35], ['wood', .3], ['crystal', .02], ['snow', .15, 12]] };   // jobmis: any job's mission done (shifts = office only)   // [id, chance, only in this month]
const SHARD_GEMS = 20;
// 🗝️ treasure cave: a ticket per run, a few runs a day; ancient coins 🪙 buy help for the next run
const DUNGEON = { ticket: 300, perDay: 4, prize: [30, 20, 10],
  shop: { torch: { name: 'คบเพลิงสำรอง', icon: '🔥', coin: 3, desc: 'ลงถ้ำเพิ่มได้อีก 1 รอบ (เกินโควตาวันนี้)' },
          potion: { name: 'ยาติดตัว', icon: '🧪', coin: 2, desc: 'รอบหน้าเริ่มด้วยยาเพิ่ม 1 ขวด (สะสมได้ 3)' },
          charm: { name: 'เครื่องรางนักสำรวจ', icon: '🧿', coin: 5, desc: 'รอบหน้าเริ่มพร้อมของวิเศษ 1 ชิ้น' } } };
// 💍 wedding rings, bought at the wedding arch in the temple; the tier shows next to the couple's names
const RINGS = { silver: { name: 'แหวนเงิน', icon: '💍', price: 19999 }, gold: { name: 'แหวนทอง', icon: '💛', price: 49999 }, diamond: { name: 'แหวนเพชร', icon: '💎', gems: 199 } };
// 🏗️ build the town together: everyone donates to one project at a time; when it is full it is built and the next opens.
// The top donors' names go on its plaque. (art: tools/sheets/proj_<id>.png, prompts in docs/town_project_prompts.md)
const PROJECTS = [
  { id: 'memorial', name: 'อนุสรณ์รถเมล์สาย 99', icon: '🚌', goal: 5000000, desc: 'ป้ายรถเมล์หินอ่อนพร้อมรายชื่อผู้โดยสารทั้ง 12 คน ให้ทุกคนที่ยังรอ ได้มีที่ระลึกถึง' },
  { id: 'bridge13', name: 'สะพานซอย 13 ใหม่', icon: '🌉', goal: 20000000, desc: 'สร้างสะพานใหม่แทนสะพานที่รถเมล์ตกลงไป ให้ซอย 13 ไม่พาใครหลงอีกต่อไป' },
  { id: 'wheel', name: 'ชิงช้าสวรรค์ยักษ์', icon: '🎡', goal: 50000000, desc: 'ชิงช้าสวรรค์ที่สูงที่สุดในเมือง มองเห็นทะเลสาบและป้ายรถเมล์ได้ทั้งหมด' },
  { id: 'clock', name: 'หอนาฬิกากลางเมือง', icon: '🕰️', goal: 100000000, desc: 'หอนาฬิกาที่เดินตรงเวลา ไม่หยุดที่ 03:17 อีกแล้ว — สัญลักษณ์ว่าเมืองนี้เดินต่อไปได้' },
];
PROPS.push({ s: 'o_noticeboard', x: 52.5, y: 38.6 });   // the box stands by a notice board so it can be seen from afar (not solid)
// where each finished project stands: cx / by = bottom centre in tiles, w = width in tiles; solid = its base,
// walk = water that becomes a walkway (the bridge links the two fishing piers)
const PROJ_PLACE = {
  memorial: { cx: 44, by: 56.4, w: 4.5, solid: [[42, 55, 45, 55]] },   // on the lawn by the lake, behind the motorbike stand (user 24 Dec; the temple stands on its first place since the town plan of 22 Dec)
  bridge13: { cx: 31.19, by: 68.15, w: 10.82, walk: [[27, 66, 35, 67]] },
  wheel: { cx: 87.6, by: 122.6, w: 7, solid: [[85, 121, 90, 122]] },   // on the lawn by the sea
  clock: { cx: 44.6, by: 30.5, w: 3.6, solid: [[43, 29, 45, 29]], hide: [42.6, 28.5, 46.1, 30.6], fade: 1 },   // replaces the bench at the top of the fountain plaza (hide: props/seats in this box go away)
};
STATIONS.push({ id: 'proj_box', type: 'proj', label: 'กล่องระดมทุนสร้างเมือง', icon: '🏗️', x: 52.5, y: 38.5, r: 1.6, area: 'town' });
// ================================================================= real-town look, round 8: the bare lawns get groves of shade trees
// (only deep inside a lawn, 2 tiles clear of every path, prop, station and project site, so no walk is blocked), and the big
// buildings get a Thai spirit house (ศาลพระภูมิ) by their front corner, like every real office, bank and hospital has
{
  const lawn = (x, y) => { for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (!'.T'.includes(get(x + dx, y + dy) || '#')) return false; return get(x, y) === '.'; };
  const proj = (x, y) => Object.values(PROJ_PLACE).some(p => (p.solid || p.walk || []).some(([a, b, c, d]) => x >= a - 3 && x <= c + 3 && y >= b - 3 && y <= d + 3));
  const rch = (x, y) => x >= RANCH.x0 - 2 && x <= RANCH.x1 + 2 && y >= RANCH.y0 - 2 && y <= RANCH.y1 + 4;
  const KINDS = ['tree', 'tree2', 'tree3', 'tree_oak', 'tree4', 'tree_twin', 'bush2'];
  for (let y = 3; y < 88; y++) for (let x = 3; x < 92; x++) {
    const h = (x * 73 + y * 151) % 97;
    if (h < 40 || !lawn(x, y) || proj(x, y) || rch(x, y)) continue;   // ~60% of the spots that qualify: groves, not a grid
    if (TREES.some(t => Math.abs(t[0] - x) + Math.abs(t[1] - y) < 4) || PROPS.some(q => Math.hypot(q.x - x - .5, q.y - y - .5) < 2.4) || STATIONS.some(q => Math.hypot(q.x - x - .5, q.y - y - .5) < 3)) continue;
    set(x, y, 'T'); TREES.push([x, y, KINDS[h % KINDS.length]]);
  }
  // round 9: every town road gets its kerb - plain grass touching a road becomes pavement (then the corners where two pavements
  // meet), shrubs on those tiles go; lamps and posts beside a pavement stand on a paved pad (drawn as pavement), not on bare ground
  const isPave = c => c === ',' || c === 'o';
  const onTown = (x, y) => x < TOWN.x + TOWN.w && y < 130 && areaAt(x + .5, y + .5)?.id === 'town';
  const newPave = new Set();
  for (let y = 0; y < 130; y++) for (let x = 0; x < TOWN.x + TOWN.w; x++) if (get(x, y) === '.' && onTown(x, y) && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => get(x + a, y + b) === '=')) newPave.add(y * 1000 + x);
  for (const k of newPave) set(k % 1000, Math.floor(k / 1000), ',');
  for (let y = 0; y < 130; y++) for (let x = 0; x < TOWN.x + TOWN.w; x++) if (get(x, y) === '.' && onTown(x, y) && (isPave(get(x - 1, y)) || isPave(get(x + 1, y))) && (isPave(get(x, y - 1)) || isPave(get(x, y + 1)))) {
    let road = false; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (get(x + a, y + b) === '=') road = true;
    if (road) { set(x, y, ','); newPave.add(y * 1000 + x); }
  }
  for (let i = PROPS.length - 1; i >= 0; i--) { const q = PROPS[i]; if (/bush|hedge|flowerbed|flowerbox|tuft|o_grass/.test(q.s) && newPave.has(Math.floor(q.y - .5) * 1000 + Math.floor(q.x))) PROPS.splice(i, 1); }
  for (let y = 0; y < 130; y++) for (let x = 0; x < TOWN.x + TOWN.w; x++) if (get(x, y) === '.' && onTown(x, y)) {   // single grass holes inside a paved area
    const n = [get(x - 1, y), get(x + 1, y), get(x, y - 1), get(x, y + 1)].filter(c => ',ck'.includes(c || '#'));
    if (n.length >= 3) set(x, y, n.sort((a, b) => n.filter(c => c === b).length - n.filter(c => c === a).length)[0]);
  }
  for (let i = PROPS.length - 1; i >= 0; i--) { const q = PROPS[i]; if (/lamp|lantern/.test(q.s) && !q.until && q.x < TOWN.x + TOWN.w && PROPS.some((o, j) => j < i && /lamp|lantern/.test(o.s) && !o.until && Math.hypot(o.x - q.x, o.y - q.y) < 1.6)) { PROPS.splice(i, 1); const x = Math.floor(q.x), y = Math.floor(q.y - .5); if (get(x, y) === 'g' && !PROPS.some(o => Math.floor(o.x) === x && Math.floor(o.y - .5) === y)) set(x, y, '.'); } }   // two lamps side by side: keep one
  for (const q of PROPS) if (/lamp|trafficlight|postbox|signpost|sign_walk|hydrant/.test(q.s)) { const x = Math.floor(q.x), y = Math.floor(q.y - .5);
    const d = get(x, y) === 'g' && onTown(x, y) && [[0, -1], [0, 1], [1, 0], [-1, 0]].find(([a, b]) => get(x + a, y + b) === ',');
    if (d) { q.x += d[0]; q.y += d[1]; } }   // step onto the pavement next to it (a paved pad left a square hole in the lawn / snow)
  if (false && ATLAS.sprites.xt_spirit) for (const id of ['bank',   // 🚫 no spirit houses in town any more (user 17 Dec); the buyable garden one stays
 'hospital', 'condo', 'office', 'police', 'school', 'inn', 'gas', 'fire']) {
    const b = BUILDINGS.find(q => q.id === id); if (!b) continue;
    for (const [x, y] of [[b.x - .7, b.y + b.h + .2], [b.x + b.w + .7, b.y + b.h + .2], [b.x - .7, b.y + b.h - .8], [b.x + b.w + .7, b.y + b.h - .8], [b.x + .6, b.y + b.h + .9], [b.x + b.w - .6, b.y + b.h + .9]]) {
      if ('.,'.includes(get(Math.floor(x), Math.floor(y - .5)) || '#') && !PROPS.some(q => Math.hypot(q.x - x, q.y - y) < 1.2) && !STATIONS.some(q => Math.hypot(q.x - x, q.y - y) < 1.6)) { PROPS.push({ s: 'xt_spirit', x, y, sc: .75 }); break; } }
  }
}
const AUC_LOTS = ['auc_arch', 'auc_piano', 'auc_bonsai', 'auc_tank', 'auc_rocker', 'auc_lamp'];   // 🏆 weekly auction order
// 🎆 fireworks over the fountain square, bought with baht (a money sink everyone in town sees). n bursts over dur seconds
// 👑 High-priced town-wide treats (purchased with Gems 💎; rewards every online non-guest player + town fireworks & banner)
const TREATS = {
  angpao:  { id: 'angpao',  name: 'ฝนอั่งเปาเศรษฐี',         icon: '🧧', gems: 150, money: 1500, full: 0, giveGems: 0, desc: 'แจกเงินสด 1,500 LC ให้ผู้เล่นออนไลน์ทุกคนทั้งเมือง + พลุฉลอง' },
  feast:   { id: 'feast',   name: 'งานเลี้ยงฟื้นพลังทั้งเมือง', icon: '🍽️', gems: 250, money: 2500, full: 1, giveGems: 0, desc: 'เติมพลัง/อิ่ม/ความสุขเต็ม 100% + แจก 2,500 LC ทุกคนทั้งเมือง' },
  gemrain: { id: 'gemrain', name: 'ฝนเพชรมหาเศรษฐี',          icon: '💎', gems: 500, money: 5000, full: 1, giveGems: 10, desc: 'แจก 💎10 เพชร + 5,000 LC + ฟื้นพลังเต็ม 100% ให้ทุกคนทั้งเมือง + พลุทอง!' },
};
const FIREWORKS = { s: { name: 'ดอกเล็ก', price: 500, n: 4, dur: 3 }, m: { name: 'ชุดใหญ่', price: 5000, n: 12, dur: 7 }, l: { name: 'มหาพลุ', price: 50000, n: 40, dur: 15 } };
const COOK = { chop: 2.5, fry: 3, boil: 5, grill: 4, window: { boil: 20, grill: 15 }, grillMax: 3 };   // made easier: quicker chop/fry, much longer before boil/grill burns
// fishing pools: [id, weight]. null = junk
// what bites where. The first sheet's fish keep their hand-set weights; the second sheet's join every water of their kind
// ('f' fresh, 's' sea) with a weight by rarity. The nothing-bites weight is then set so a cast is worth about
// the same on average as before (lake ~56, sea ~72), so more species never means more money.
const FISH = {
  lake:  [['sfish', 34], ['carp', 20], ['catfish', 16], ['tilapia', 24], ['snakehead', 9], ['eel', 3], ['seabass', 4], ['trout', 4], ['guppy', 3], ['goldfish', 2], ['salmon', 1.2], ['koi', 0.45], ['chest', 0.1], ['goldenfish', 0.03]],
  temple:[['sfish', 30], ['carp', 22], ['tilapia', 16], ['goldfish', 3], ['tp_tapian', 9], ['tp_lotus', 6], ['tp_merit', 1.6], ['tp_turtle', 1.2], ['tp_koi', 0.35], ['tp_naga', 0.03], ['mayorkoi', 0.03]],
  sea:   [['sardine', 26], ['mackerel', 18], ['herring', 14], ['shrimp', 9], ['crab', 6], ['squid', 9], ['puffer', 3], ['snapper', 3], ['seabass', 4],
          ['clownfish', 1.2], ['angelfish', 1.2], ['octopus', 1.2], ['grouper', 1.2], ['tuna', 1.6], ['stingray', 0.8], ['lionfish', 0.3], ['seahorse', 0.25], ['swordfish', 0.25], ['hammerhead', 0.2], ['shark', 0.35], ['chest', 0.15], ['goldenfish', 0.025]],
};
{
  const RW = [0, 9, 3.5, 1.1, 0.22, 0.02], TARGET = { lake: 56, sea: 72, temple: 60 };
  for (const [k, it] of Object.entries(ITEMS)) if (it.w) FISH[it.w === 'f' ? 'lake' : 'sea'].push([k, RW[it.rar] * (it.dr || 1)]);
  for (const pool in FISH) {
    const wsum = FISH[pool].reduce((t, [, w]) => t + w, 0), vsum = FISH[pool].reduce((t, [id, w]) => t + w * ITEMS[id].base, 0);
    FISH[pool].unshift([null, Math.max(10, vsum / TARGET[pool] - wsum)]);
  }
}
// rods: bought from the fishing club, kept in the bag, one equipped. zone = width of the timing window, luck = how much
// more often rare (and better) fish bite, junk = how often nothing/junk bites (x the base chance)
const RODS = {
  bamboo: { name: 'เบ็ดไม้ไผ่', icon: '🎋', price: 150, zone: 0.20, bar: 0.25, luck: 1.0, junk: 1.0, desc: 'เบ็ดเริ่มต้น' },
  fiber:  { name: 'เบ็ดไฟเบอร์กลาส', icon: '🎣', price: 1500, zone: 0.24, bar: 0.29, luck: 1.25, junk: 0.75, desc: 'จังหวะกว้างขึ้นนิด ปลาหายากบ่อยขึ้น' },
  carbon: { name: 'เบ็ดคาร์บอน', icon: '🎣', price: 6000, zone: 0.28, bar: 0.33, luck: 1.55, junk: 0.55, desc: 'เบา ไว ขยะน้อยลง' },
  pro:    { name: 'เบ็ดโปรตกทะเล', icon: '🎣', price: 20000, zone: 0.33, bar: 0.37, luck: 1.9, junk: 0.4, desc: 'สำหรับปลาใหญ่ ปลาหายากบ่อยขึ้นมาก' },
  gold:   { name: 'เบ็ดทองคำ', icon: '✨', price: 75000, zone: 0.38, bar: 0.42, luck: 2.4, junk: 0.25, desc: 'แทบไม่เจอขยะ' },
  dragon: { name: 'เบ็ดมังกรทะเลลึก', icon: '🐉', price: 250000, zone: 0.44, bar: 0.48, luck: 3.2, junk: 0.12, desc: 'เบ็ดในตำนาน ปลามหากาพย์-ตำนานกินเบ็ดบ่อยที่สุด' },
};
const ROD_ORDER = Object.keys(RODS);

// profile frames (public/assets/frames.webp, in this order): 12 metal & gem rings, 12 cute ones, 12 special ones (all on sale except กาแล็กซี = reward for the 5 secret places)
const FRAMES = [
  ['กรอบไม้', 300], ['กรอบไม้หมุด', 600], ['กรอบเงิน', 1500], ['กรอบทอง', 3000], ['กรอบแพลทินัม', 5000], ['แหวนเพชร', 12000],
  ['แหวนทับทิม', 6000], ['แหวนมรกต', 6000], ['แหวนไพลิน', 6000], ['แหวนอเมทิสต์', 7000], ['สร้อยไข่มุก', 8000], ['ออบซิเดียน', 9000],
  ['ซากุระ', 2000], ['ทานตะวัน', 2000], ['เถาวัลย์ดอกไม้', 2500], ['ปุยเมฆ', 2500], ['ออร่าชมพู', 3000], ['ราตรีดาว', 3500],
  ['หัวใจ', 2500], ['แมวเหมียว', 3000], ['กระต่ายโบว์', 3000], ['น้องหมา', 3000], ['ลูกกวาด', 3500], ['ป่าเห็ด', 3500],
  ['มงกุฎราชา', 20000, 1, 1], ['ปีกเทวดา', 15000, 1, 1], ['ปีศาจ', 15000, 1, 1], ['เปลวเพลิง', 15000, 1, 1], ['คริสตัลน้ำแข็ง', 15000, 1, 1], ['สายฟ้า', 0, 1],
  ['กาแล็กซี', 0, 1], ['สายรุ้ง', 12000, 1, 1], ['นีออน', 12000, 1, 1], ['ลายไทย', 0, 1], ['ดอกบัว', 0, 1], ['สายน้ำ', 0, 1],
  ['ใยแมงมุม', 0, 1],   // 36: reward for all 10 secret tomes
].map(([name, price, special, open], id) => ({ id, name, price, special: !!special, locked: !!special && !open }));   // 4th flag: a special frame that is on sale
// 💎 four of the plainer special frames are sold for gems (the rest stay locked)
for (const f of FRAMES) if (['สายฟ้า', 'ดอกบัว', 'สายน้ำ', 'ลายไทย'].includes(f.name)) { f.locked = false; f.gem = 50; }
// pets: bought in the pet panel (the pet shops are closed for renovation), one follows you around. rar 1-5 like fish
const PETS = {
  chick:    { name: 'ลูกเจี๊ยบ', icon: '🐤', price: 500, rar: 1, desc: 'ตัวจิ๋วเจี๊ยบๆ กระโดดตุ๊บๆ' },
  duck:     { name: 'ลูกเป็ด', icon: '🦆', price: 600, rar: 1, desc: 'เดินส่ายก้นกุ๊กกิ๊ก' },
  hamster:  { name: 'แฮมสเตอร์', icon: '🐹', price: 800, rar: 1, desc: 'แก้มป่องน่าฟัด' },
  guinea:   { name: 'หนูตะเภา', icon: '🐹', price: 1000, rar: 1, desc: 'ตัวกลมๆ นุ่มนิ่ม' },
  tabby:    { name: 'แมวส้ม', icon: '🐱', price: 1200, rar: 1, desc: 'แมวส้มหน้าตายิ้มแย้ม' },
  blackcat: { name: 'แมวดำ', icon: '🐈‍⬛', price: 1500, rar: 1, desc: 'ตาสีทอง นำโชค' },
  shiba:    { name: 'ชิบะ', icon: '🐕', price: 1500, rar: 1, desc: 'ซนแต่ซื่อสัตย์' },
  rabbit:   { name: 'กระต่ายขาว', icon: '🐰', price: 1500, rar: 1, desc: 'กระโดดเก่งที่สุด' },
  lop:      { name: 'กระต่ายหูตก', icon: '🐰', price: 1800, rar: 1, desc: 'หูยาวตกลงมาน่ารัก' },
  pug:      { name: 'ปั๊ก', icon: '🐶', price: 1800, rar: 1, desc: 'หน้ายู่ ตัวกลม' },
  whitecat: { name: 'แมวขาว', icon: '🐈', price: 1800, rar: 1, desc: 'ขนขาวฟู ตาสองสี' },
  golden:   { name: 'โกลเดนรีทรีฟเวอร์', icon: '🦮', price: 2000, rar: 2, desc: 'เพื่อนซี้ใจดี' },
  calico:   { name: 'แมวสามสี', icon: '🐱', price: 2000, rar: 2, desc: 'ขนสามสีมงคล' },
  hedgehog: { name: 'เม่นน้อย', icon: '🦔', price: 2000, rar: 2, desc: 'หนามนุ่มๆ ไม่เจ็บ' },
  siamese:  { name: 'แมววิเชียรมาศ', icon: '🐱', price: 2200, rar: 2, desc: 'ตาสีฟ้าสวยสง่า' },
  britcat:  { name: 'แมวบริติช', icon: '🐱', price: 2200, rar: 2, desc: 'หน้ากลมแก้มป่อง' },
  squirrel: { name: 'กระรอก', icon: '🐿️', price: 2200, rar: 2, desc: 'หางฟูเป็นเกลียว' },
  corgi:    { name: 'คอร์กี้', icon: '🐕', price: 2500, rar: 2, desc: 'ก้นกลมวิ่งแล้วส่าย' },
  chihuahua:{ name: 'ชิวาวา', icon: '🐕', price: 2500, rar: 2, desc: 'ตัวเล็ก หูใหญ่ ใจกล้า' },
  oddeye:   { name: 'แมวตาสองสี', icon: '🐈', price: 2800, rar: 3, desc: 'ตาสีทอง–ฟ้า หายากนิดๆ' },
  dalmatian:{ name: 'ดัลเมเชียน', icon: '🐕', price: 2800, rar: 3, desc: 'จุดดำเต็มตัว' },
  husky:    { name: 'ฮัสกี้', icon: '🐺', price: 3000, rar: 3, desc: 'ตาสีฟ้า ขนหนา' },
  pom:      { name: 'ปอมเมอเรเนียน', icon: '🐕', price: 3200, rar: 3, desc: 'ก้อนขนสีส้มฟูฟ่อง' },
  poodle:   { name: 'พุดเดิ้ลชมพู', icon: '🐩', price: 3500, rar: 3, desc: 'ผูกโบว์ชมพู' },
  turtle:   { name: 'เต่าน้อย', icon: '🐢', price: 4000, rar: 3, desc: 'ช้านิด แต่ไม่ทิ้งกัน' },
  capybara: { name: 'คาปิบาร่า', icon: '🦫', price: 8000, rar: 4, desc: 'ใจเย็นสุดๆ มีส้มบนหัว' },
  fox:      { name: 'จิ้งจอกส้ม', icon: '🦊', price: 9000, rar: 4, desc: 'หางฟูปลายขาว' },
  redpanda: { name: 'แพนด้าแดง', icon: '🦝', price: 12000, rar: 4, desc: 'หางลายวงแหวน' },
  penguin:  { name: 'เพนกวินน้อย', icon: '🐧', price: 15000, rar: 4, desc: 'ขนปุยเทาเดินเตาะแตะ' },
  panda:    { name: 'แพนด้า', icon: '🐼', price: 20000, rar: 5, desc: 'สุดยอดความน่ารัก' },
  dragon:   { name: 'มังกรน้อย', icon: '🐲', price: 120000, rar: 5, desc: 'ตำนาน! ปีกเล็กๆ หางม้วน' },
  unicorn:  { name: 'ยูนิคอร์น', icon: '🦄', price: 150000, rar: 5, desc: 'ตำนาน! แผงคอสีรุ้ง' },
  // 🐾 2026-12 batch (LC)
  piglet:    { name: 'หมูน้อย', icon: '🐷', price: 1000, rar: 1, desc: 'ตัวกลม ชมพู อู๊ดๆ' },
  frog:      { name: 'กบเขียว', icon: '🐸', price: 1000, rar: 1, desc: 'กระโดดได้ไกล ร้องอ๊บๆ' },
  rooster:   { name: 'ไก่ชน', icon: '🐓', price: 1200, rar: 1, desc: 'ขันปลุกทุกเช้า' },
  beagle:    { name: 'บีเกิ้ล', icon: '🐕', price: 1500, rar: 1, desc: 'จมูกไว หูยาวสามสี' },
  korat:     { name: 'แมวโคราช', icon: '🐱', price: 1500, rar: 1, desc: 'ขนสีเงิน ตาเขียว นำโชค' },
  goat:      { name: 'แพะน้อย', icon: '🐐', price: 1500, rar: 1, desc: 'มีเคราจิ๋ว ชอบปีนป่าย' },
  lamb:      { name: 'แกะขนฟู', icon: '🐑', price: 1800, rar: 1, desc: 'ขนนุ่มเหมือนเมฆ' },
  scotfold:  { name: 'แมวหูพับ', icon: '🐱', price: 1800, rar: 1, desc: 'หูพับ หน้ากลมแป้น' },
  frenchie:  { name: 'เฟรนช์บูลด็อก', icon: '🐶', price: 2000, rar: 2, desc: 'หูค้างคาว หน้ายู่' },
  khaomanee: { name: 'แมวขาวมณี', icon: '🐈', price: 2200, rar: 2, desc: 'แมวไทยขาวล้วน ตาสองสี' },
  bangkaew:  { name: 'บางแก้ว', icon: '🐕', price: 2200, rar: 2, desc: 'หมาไทยขนฟู ใจสู้' },
  parrot:    { name: 'นกแก้ว', icon: '🦜', price: 2200, rar: 2, desc: 'พูดเก่ง ขนเขียวสด' },
  raccoon:   { name: 'แรคคูน', icon: '🦝', price: 2500, rar: 2, desc: 'หน้ากากโจรตัวจิ๋ว' },
  otter:     { name: 'นากน้อย', icon: '🦦', price: 2500, rar: 2, desc: 'ชอบน้ำ จับมือกันนอน' },
  sphynx:    { name: 'แมวสฟิงซ์', icon: '🐈', price: 2800, rar: 3, desc: 'ไม่มีขน หูใหญ่ อบอุ่น' },
  doberman:  { name: 'โดเบอร์แมน', icon: '🐕', price: 2800, rar: 3, desc: 'หูตั้ง ตัวดำ องครักษ์' },
  samoyed:   { name: 'ซามอยด์', icon: '🐕', price: 3000, rar: 3, desc: 'ก้อนเมฆยิ้มได้' },
  mainecoon: { name: 'เมนคูน', icon: '🐈', price: 3200, rar: 3, desc: 'แมวยักษ์ขนฟู หางพวง' },
  chameleon: { name: 'กิ้งก่าคามีเลี่ยน', icon: '🦎', price: 3500, rar: 3, desc: 'หางม้วน ตากลอกไปมา' },
  axolotl:   { name: 'แอกโซลอเติล', icon: '🦎', price: 3500, rar: 3, desc: 'ยิ้มตลอด มีเหงือกชมพู' },
  snowowl:   { name: 'นกฮูกหิมะ', icon: '🦉', price: 4000, rar: 3, desc: 'ตาโต ขาวทั้งตัว' },
  tanuki:    { name: 'ทานูกิ', icon: '🦝', price: 4500, rar: 3, desc: 'พุงกลม ซนแต่ใจดี' },
  flamingo:  { name: 'ฟลามิงโก', icon: '🦩', price: 6000, rar: 4, desc: 'ยืนขาเดียวได้ทั้งวัน' },
  seal:      { name: 'แมวน้ำน้อย', icon: '🦭', price: 7000, rar: 4, desc: 'ขาวนุ่ม กลิ้งไปมา' },
  koala:     { name: 'โคอาล่า', icon: '🐨', price: 8000, rar: 4, desc: 'ง่วงทั้งวัน กอดเก่ง' },
  sloth:     { name: 'สลอธ', icon: '🦥', price: 8000, rar: 4, desc: 'ช้าที่สุดในเมือง ยิ้มตลอด' },
  fawn:      { name: 'ลูกกวาง', icon: '🦌', price: 9000, rar: 4, desc: 'ลายจุดขาว ขาเรียว' },
  croc:      { name: 'จระเข้น้อย', icon: '🐊', price: 10000, rar: 4, desc: 'ฟันเยอะแต่ไม่กัด' },
  babyele:   { name: 'ช้างน้อย', icon: '🐘', price: 15000, rar: 4, desc: 'ช้างไทยตัวจิ๋ว หูใหญ่' },
  buffalo:   { name: 'ควายไทย', icon: '🐃', price: 15000, rar: 4, desc: 'ขยัน ใจดี เขาโค้ง' },
  tigercub:  { name: 'ลูกเสือ', icon: '🐯', price: 25000, rar: 5, desc: 'ลายส้มดำ คำรามเสียงเล็ก' },
  lioncub:   { name: 'ลูกสิงโต', icon: '🦁', price: 30000, rar: 5, desc: 'ราชาตัวจิ๋ว แผงคอฟู' },
  // 💎 aura pets: bought with diamonds only (never from eggs), each glows in its own aura colour
  starpanda:   { name: 'แพนด้าแดงดวงดาว', icon: '🦝', gem: 300, aura: '#ffd23f', rar: 5, desc: 'ออร่าทอง ขนประกายดาว' },
  moonpanda:   { name: 'แพนด้าจันทรา', icon: '🐼', gem: 320, aura: '#cfd8ff', rar: 5, desc: 'ออร่าแสงจันทร์สีเงิน' },
  holopeng:    { name: 'เพนกวินโฮโลแกรม', icon: '🐧', gem: 340, aura: '#7ff5ff', rar: 5, desc: 'ออร่าฟ้าใส ขนรุ้งวิบวับ' },
  runeturtle:  { name: 'เต่ารูนเรืองแสง', icon: '🐢', gem: 350, aura: '#5dff7a', rar: 5, desc: 'ออร่าเขียว อักษรโบราณบนกระดอง' },
  opalpeng:    { name: 'เพนกวินโอปอล', icon: '🐧', gem: 360, aura: '#ff9ee8', rar: 5, desc: 'ออร่าชมพูพาสเทล' },
  jadeturtle:  { name: 'เต่าหยกโบราณ', icon: '🐢', gem: 380, aura: '#00c98d', rar: 5, desc: 'ออร่าหยก อายุพันปี' },
  crystalfox:  { name: 'จิ้งจอกคริสตัล', icon: '🦊', gem: 400, aura: '#ff8a3d', rar: 5, desc: 'ออร่าส้ม หางผลึกแก้ว' },
  goldcapy:    { name: 'คาปิบาร่าทองคำ', icon: '🦫', gem: 420, aura: '#ffb300', rar: 5, desc: 'ออร่าทองอร่าม ใส่สร้อยทอง' },
  featherfox:  { name: 'จิ้งจอกขนนกเพชร', icon: '🦊', gem: 450, aura: '#ff4f81', rar: 5, desc: 'ออร่าชมพูแดง ขนนกคริสตัล' },
  nebulapanda: { name: 'แพนด้าแดงเนบิวลา', icon: '🦝', gem: 480, aura: '#b25cff', rar: 5, desc: 'ออร่าม่วง ตัวเป็นกาแล็กซี' },
  gemcapy:     { name: 'คาปิบาร่าอัญมณี', icon: '🦫', gem: 500, aura: '#ff3b3b', rar: 5, desc: 'ออร่าแดงทับทิม ประดับพลอย' },
  skydragon:   { name: 'มังกรเมฆา', icon: '🐲', gem: 550, aura: '#4fc3ff', rar: 5, desc: 'ออร่าฟ้า ปีกเมฆปุย' },
  starunicorn: { name: 'ยูนิคอร์นดาวรุ้ง', icon: '🦄', gem: 600, aura: '#ffe680', rar: 5, desc: 'ออร่าทองอ่อน มีดาวที่สะโพก' },
  galaxypanda: { name: 'แพนด้ากาแล็กซี', icon: '🐼', gem: 700, aura: '#6a3cff', rar: 5, desc: 'ออร่าม่วงเข้ม ตัวดำเต็มไปด้วยดวงดาว' },
  icedragon:   { name: 'มังกรน้ำแข็ง', icon: '🐲', gem: 800, aura: '#e0f7ff', rar: 5, desc: 'ออร่าขาวน้ำแข็ง เขาคริสตัล' },
  // 💎 2026-12 batch: diamonds only, aura + fx = particles that drift up while it walks
  mushpup:    { name: 'หมาเห็ดพิษ', icon: '🍄', gem: 250, aura: '#ff5a5a', fx: '🍄', rar: 5, desc: 'หมวกเห็ดจุดขาว เดินแล้วมีสปอร์' },
  slime:      { name: 'สไลม์ฟ้า', icon: '💧', gem: 250, aura: '#5ab4ff', fx: '💧', rar: 5, desc: 'เด้งดึ๋ง หยดน้ำกระจาย' },
  pumpcat:    { name: 'แมวฟักทอง', icon: '🎃', gem: 280, aura: '#ff8c1a', fx: '🦇', rar: 5, desc: 'หัวฟักทองยิ้ม มีค้างคาวบิน' },
  snowpup:    { name: 'หมาหิมะ', icon: '⛄', gem: 280, aura: '#e8f6ff', fx: '❄️', rar: 5, desc: 'หมวกสูง ผ้าพันคอแดง หิมะโปรย' },
  sakurabun:  { name: 'กระต่ายซากุระ', icon: '🌸', gem: 300, aura: '#ffb0d0', fx: '🌸', rar: 5, desc: 'กลีบซากุระร่วงตามทาง' },
  ghostcat:   { name: 'แมวผี', icon: '👻', gem: 320, aura: '#a8c8ff', fx: '💫', rar: 5, desc: 'ลอยได้ ทะลุทุกสิ่ง' },
  cloudsheep: { name: 'แกะเมฆ', icon: '☁️', gem: 320, aura: '#dff1ff', fx: '☁️', rar: 5, desc: 'ลอยบนฟ้า นุ่มเหมือนเมฆ' },
  kratong:    { name: 'เต่ากระทง', icon: '🪷', gem: 350, aura: '#ffd27a', fx: '🪷', rar: 5, desc: 'กระทงบนหลัง เทียนสว่างไสว' },
  waterele:   { name: 'ช้างสงกรานต์', icon: '🐘', gem: 380, aura: '#4fd2ff', fx: '💦', rar: 5, desc: 'พ่นน้ำรดทุกคนที่เดินผ่าน' },
  diamondham: { name: 'แฮมสเตอร์เพชร', icon: '💎', gem: 400, aura: '#bff4ff', fx: '💎', rar: 5, desc: 'ตัวเป็นเพชรเจียระไน วิบวับ' },
  luckycat:   { name: 'แมวกวักนำโชค', icon: '🐱', gem: 450, aura: '#ffd23f', fx: '🪙', rar: 5, desc: 'กวักเงินกวักทอง เหรียญร่วง' },
  candycorn:  { name: 'ยูนิคอร์นสายไหม', icon: '🦄', gem: 480, aura: '#ffb3f0', fx: '🍬', rar: 5, desc: 'ขนเหมือนสายไหม หวานฉ่ำ' },
  mechacat:   { name: 'แมวหุ่นยนต์', icon: '🤖', gem: 500, aura: '#4fe3ff', fx: '⚙️', rar: 5, desc: 'ตาไฟฟ้า หางสายไฟ' },
  golem:      { name: 'โกเลมคริสตัล', icon: '🔮', gem: 520, aura: '#b07bff', fx: '🔮', rar: 5, desc: 'หินม่วงเรืองแสง ตัวเล็กแต่แกร่ง' },
  ufo:        { name: 'จานบินเอเลี่ยน', icon: '🛸', gem: 550, aura: '#7dff6a', fx: '✨', rar: 5, desc: 'เอเลี่ยนขับจานบินตามคุณ' },
  cyberfox:   { name: 'จิ้งจอกไซเบอร์', icon: '🦊', gem: 580, aura: '#ff3fa8', fx: '💠', rar: 5, desc: 'ลายนีออนชมพูเรืองแสง' },
  kitsune:    { name: 'คิทสึเนะสามหาง', icon: '🦊', gem: 600, aura: '#ff7a7a', fx: '🔥', rar: 5, desc: 'จิ้งจอกเทพ ไฟวิญญาณลอยรอบตัว' },
  griffin:    { name: 'กริฟฟินทอง', icon: '🦅', gem: 650, aura: '#ffc23d', fx: '🪶', rar: 5, desc: 'หัวนกอินทรี ตัวสิงโต ขนนกร่วง' },
  lavasala:   { name: 'ซาลาแมนเดอร์ลาวา', icon: '🦎', gem: 680, aura: '#ff4a1a', fx: '🔥', rar: 5, desc: 'ตัวลาวา เดินแล้วมีไฟ' },
  // 🥚 the mixes: only from breeding at ลุงทุ่ง's (server/breed.js: parents + riddles), never sold, never in eggs
  catbun:    { name: 'แมวต่าย', icon: '🐱', bred: 1, rar: 4, desc: 'หูยาวฟังเสียงเปิดกระป๋องปลาได้ไกลสามซอย' },
  woolgi:    { name: 'คอร์แกะ', icon: '🐑', bred: 1, rar: 4, desc: 'ก้นฟูยกกำลังสอง นับมันก่อนนอนได้' },
  bunturtle: { name: 'เต่าต่าย', icon: '🐢', bred: 1, rar: 4, desc: 'แข่งกับตัวเองทุกวัน ยังไม่รู้ว่าใครชนะ' },
  capyduck:  { name: 'คาปิเป็ด', icon: '🦆', bred: 1, rar: 4, desc: 'ใจเย็นแบบคาปิ ร้องก๊าบแบบเป็ด' },
  pengcat:   { name: 'เพนเหมียว', icon: '🐧', bred: 1, rar: 4, desc: 'เดินเตาะแตะมาขอปลา ได้แล้วเมินทันที' },
  pandafox:  { name: 'แพนจิ้ง', icon: '🐼', bred: 1, rar: 4, desc: 'ขอบตาคล้ำเพราะเจ้าเล่ห์ทั้งคืน' },
  buffacorn: { name: 'ควายคอร์น', icon: '🦄', bred: 1, rar: 5, desc: 'สามเขา หนึ่งใจ ไถนาแล้วมีรุ้งขึ้น' },
  roodragon: { name: 'ไก่มังกร', icon: '🐲', bred: 1, rar: 5, desc: 'ขันทีเดียวตื่นทั้งเมือง แถมไฟแลบ' },
  hedgeshib: { name: 'ชิบะเม่น', icon: '🦔', bred: 1, rar: 4, desc: 'ลูบได้เฉพาะด้านหน้า ด้านหลังโปรดระวัง' },
  quackfrog: { name: 'กบก๊าบ', icon: '🐸', bred: 1, rar: 4, desc: 'ร้องอ๊บก็ได้ ร้องก๊าบก็ดี ตอนฝนตกร้องพร้อมกัน' },
  chickcroc: { name: 'เข้เจี๊ยบ', icon: '🐊', bred: 1, rar: 4, desc: 'ทำหน้าดุสุดชีวิตแล้ว ทุกคนยังขออุ้ม' },
  slothtle:  { name: 'สลอธเต่า', icon: '🦥', bred: 1, rar: 4, desc: 'ออกไปซื้อน้ำแข็งเมื่อวาน ตอนนี้ยังไม่พ้นหน้าบ้าน' },
  parrotpig: { name: 'หมูแก้ว', icon: '🐷', bred: 1, rar: 4, desc: 'พูดได้คำเดียวว่า “หิว” แต่พูดชัดมาก' },
  ottersquir:{ name: 'นากฟู', icon: '🦦', bred: 1, rar: 4, desc: 'เก็บหอยไว้บนต้นไม้ แล้วลืมว่าต้นไหน' },
  reddeer:   { name: 'กวางแดง', icon: '🦌', bred: 1, rar: 4, desc: 'ขี้อายจนเอาหางตัวเองมาบังหน้า' },
  owlcat:    { name: 'แมวฮูก', icon: '🦉', bred: 1, rar: 4, desc: 'ตีสามยังจ้องหน้าคุณอยู่ ไม่กะพริบตา' },
  sealphant: { name: 'ช้างน้ำ', icon: '🐘', bred: 1, rar: 4, desc: 'พ่นน้ำเก่งที่สุดในสระ ปรบมือให้ตัวเองด้วย' },
  paintdal:  { name: 'ดัลรุ้ง', icon: '🎨', bred: 1, rar: 4, desc: 'จุดเปลี่ยนสีตามอารมณ์ วันนี้อารมณ์ดีครบทุกสี' },
  tigerkaew: { name: 'บางแก้วเสือ', icon: '🐯', bred: 1, rar: 4, desc: 'หวงบ้านระดับเจ้าป่า แต่กลัวเสียงไดร์เป่าผม' },
  cloudlion: { name: 'สิงโตเมฆ', icon: '🦁', bred: 1, rar: 4, desc: 'แผงคอนุ่มเหมือนเมฆ หวีวันละสามรอบ' },
  dragoncat: { name: 'แมวมังกร', icon: '🐉', bred: 1, rar: 5, desc: 'จุดไฟที่ปลายหางไว้อุ่นที่นอนตัวเอง' },
  pomcorn:   { name: 'ปอมคอร์น', icon: '🍿', bred: 1, rar: 5, desc: 'ฟูเหมือนข้าวโพดคั่ว วิ่งแล้วเหมือนมีประกาย' },
  liger:     { name: 'ไลเกอร์', icon: '🐅', bred: 1, rar: 5, desc: 'ลายเสือ แผงคอสิงโต นิสัยแมวบ้าน' },
  tanukoala: { name: 'ทานูลา', icon: '🐨', bred: 1, rar: 5, desc: 'แปลงร่างเป็นหมอนได้ แล้วก็หลับไปเลย' },
  shadowcat:  { name: 'เสือดำเงา', icon: '🐈‍⬛', gem: 700, aura: '#7a3cff', fx: '🌑', rar: 5, desc: 'ตาม่วง ควันเงาตามตัว' },
  thunderwolf:{ name: 'หมาป่าสายฟ้า', icon: '🐺', gem: 750, aura: '#ffe14a', fx: '⚡', rar: 5, desc: 'ประกายไฟฟ้าแลบทุกก้าว' },
  liondance:  { name: 'สิงโตเชิดจีน', icon: '🦁', gem: 800, aura: '#ff3030', fx: '🧧', rar: 5, desc: 'ตรุษจีนทั้งปี อั่งเปาปลิว' },
  kirin:      { name: 'กิเลนหยก', icon: '🐉', gem: 850, aura: '#3dffa8', fx: '🍃', rar: 5, desc: 'สัตว์มงคล ใบไม้หยกปลิว' },
  phoenix:    { name: 'ฟีนิกซ์', icon: '🐦‍🔥', gem: 900, aura: '#ff6a00', fx: '🔥', rar: 5, desc: 'นกไฟอมตะ เปลวไฟตามหาง' },
  reindeer:    { name: 'เรนเดียร์จมูกแดง', icon: '🦌', gem: 400, aura: '#ff4d4d', rar: 5, desc: '🎄 จมูกแดงเรืองแสง กระดิ่งทองกรุ๊งกริ๊ง · ขายถึง 31 ธ.ค. เท่านั้น', until: XMAS_END },
  // 👽 space pets: admin-only for now (adm: never in the shop or in normal eggs; only the space egg 🌌 hatches them)
  alienblob:   { name: 'เอเลี่ยนตาเดียว', icon: '👽', rar: 5, aura: '#7dff6a', adm: 1, space: 1, desc: 'ก้อนวุ้นเขียวตาโต เดินดุ๊กดิ๊ก' },
  spacecat:    { name: 'แมวกาแล็กซี', icon: '🐈', rar: 5, aura: '#b25cff', adm: 1, space: 1, desc: 'ขนเต็มไปด้วยดาว หางเรืองแสง' },
  robodog:     { name: 'หมาหุ่นยนต์', icon: '🤖', rar: 5, aura: '#4fe3ff', adm: 1, space: 1, desc: 'ตาไฟฟ้า เท้ามีไอพ่นจิ๋ว' },
  moonjelly:   { name: 'แมงกะพรุนจันทรา', icon: '🪼', rar: 5, aura: '#9fd8ff', adm: 1, space: 1, desc: 'ลอยละล่องเรืองแสงสีฟ้า' },
  rainbowunicorn:{ name: 'ยูนิคอร์นสายรุ้ง', icon: '🦄', gem: 999, aura: 'rainbow', rar: 5, desc: 'ออร่าสายรุ้งเปลี่ยนสี สุดยอดตำนาน!' },
};
// which water a spot fishes in: the sea along the east coast, the temple's pond, any other water is "lake" (the lake, ponds)
function waterPool(x, y) {
  let best = null, bd = 1.7;
  for (let j = Math.floor(y) - 2; j <= Math.floor(y) + 2; j++) for (let i = Math.floor(x) - 2; i <= Math.floor(x) + 2; i++) {
    if ((grid[j] || [])[i] !== 'w') continue;
    const d = Math.hypot(Math.max(i - x, 0, x - i - 1), Math.max(j - y, 0, y - j - 1));
    if (d < bd) { bd = d; best = [i, j]; }
  }
  if (!best) return null;
  const a = AREAS.find(r => best[0] >= r.x && best[0] < r.x + r.w && best[1] >= r.y && best[1] < r.y + r.h);
  if (!a || a.kind !== 'map') return null;
  return a.id === 'temple' ? 'temple' : a.id === 'town' && best[0] >= 100 ? 'sea' : 'lake';
}
// 📖 fish collection goals in the fish book: species caught (count) and full sets; each pays gems once
const FISH_COL = [
  { id: 'c10', n: 10, gems: 5, name: 'ครบ 10 ชนิด' }, { id: 'c25', n: 25, gems: 10, name: 'ครบ 25 ชนิด' }, { id: 'c40', n: 40, gems: 15, name: 'ครบ 40 ชนิด' },
  { id: 'c60', n: 60, gems: 25, name: 'ครบ 60 ชนิด' }, { id: 'c80', n: 80, gems: 40, name: 'ครบ 80 ชนิด' }, { id: 'c100', n: 100, gems: 60, name: 'ครบ 100 ชนิด' },
  { id: 'r1', rar: 1, gems: 10, name: 'ปลาทั่วไปครบชุด' }, { id: 'r2', rar: 2, gems: 20, name: 'ปลาไม่ธรรมดาครบชุด' }, { id: 'r3', rar: 3, gems: 40, name: 'ปลาหายากครบชุด' },
  { id: 'r4', rar: 4, gems: 80, name: 'ปลามหากาพย์ครบชุด' }, { id: 'tp', temple: 1, gems: 30, name: 'ปลาวัดครบ 6 ชนิด' },
  ...Object.entries(require('./rarefish').SETS).map(([set, S]) => ({ id: set, set, gems: S.gems, name: `${S.name}ครบชุด` })),   // (r1–r4 count the everyday fish only)
];
// 🎰 casino: played with in-game baht only (never gems, never cashed out). Every game keeps a small edge for the house, so it
// drains money from the economy. Bets 10-5,000; a player can lose at most `dayLoss` a day; big wins are announced in the feed.
const CASINO = {
  min: 10, max: 5000, dayLoss: 30000, announce: 20000, jack: 30,   // town news says jackpot only from 20,000 LC AND 30x the bet (an ordinary 7x at the top bet used to be called one, bug 22 Dec)
  // slots: three reels, weighted symbols; 3 alike pays P3x the bet, the first two alike P2x  (return ~94%, a win 1 spin in 5)
  sym: [['cherry', 28], ['lemon', 24], ['bell', 18], ['bar', 13], ['seven', 8], ['diamond', 5], ['star', 4]],
  P3: { cherry: 9, lemon: 11, bell: 19, bar: 30, seven: 60, diamond: 120, star: 250 },
  P2: { cherry: 2, lemon: 2, bell: 2.5, bar: 3, seven: 4, diamond: 5, star: 6 },
  // hi-lo (3 dice): high 11-17 / low 4-10 pay 2x (a triple loses), 11 exactly 7x, any triple 30x, a number pays 1x per die showing it
  hilo: { hl: 2, eleven: 7, triple: 30 },
  // roulette (0-36, one zero): red/black/odd/even/1-18/19-36 pay 2x, a single number 36x
  red: [1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36],
};
// 🍸 the night bar (18:00-03:00). Every drink lifts happiness; alcohol also costs a little health and adds to how drunk you are
// (drunk: 0-100, wears off by `sober` points a real minute). Water and coffee sober you up. Very drunk (>= brawl) may start
// a fight: the police get called (any officer in the bar can calm it down for a reward); if nobody comes it ends by itself.
// Karaoke: one singer at a time holds the stage for `sing` seconds; people in the bar can tip the singer.
const BAR = {
  drinks: {   // price, happy, health, drunk
    beer:     { name: 'เบียร์สด', icon: '🍺', price: 60, happy: 6, health: -1, drunk: 14 },
    cocktail: { name: 'ค็อกเทลผลไม้', icon: '🍹', price: 120, happy: 10, health: -1, drunk: 18 },
    whisky:   { name: 'วิสกี้โซดา', icon: '🥃', price: 150, happy: 12, health: -2, drunk: 26 },
    wine:     { name: 'ไวน์แดง', icon: '🍷', price: 180, happy: 12, health: 0, drunk: 16 },
    shot:     { name: 'ช็อตเตกีลา', icon: '🥂', price: 90, happy: 8, health: -2, drunk: 30 },
    soda:     { name: 'โซดามะนาว (ไม่มีแอลกอฮอล์)', icon: '🥤', price: 40, happy: 4, health: 0, drunk: -15 },
    water:    { name: 'น้ำเปล่าเย็นๆ', icon: '💧', price: 15, happy: 1, health: 1, drunk: -25 },
    coffee:   { name: 'กาแฟดำแก้เมา', icon: '☕', price: 50, happy: 2, health: 0, drunk: -40 },
  },
  max: 100, sober: 4, tipsy: 30, drunk: 60, brawl: 85, brawlChance: .35, brawlFor: 180, brawlPay: 450, brawlFine: 200,
  sing: 60, singCd: 120, singJoy: 10, tips: [20, 50, 100],
  songs: ['ลมหนาวในบาร์', 'คืนนี้ขอเมา', 'รักเธอเท่าฟ้า', 'เพลงรักริมทะเล', 'ไม่ลืมเธอ', 'แด่เพื่อนผู้ร่วมทาง', 'สายฝนที่หัวใจ', 'บาร์เล็กๆ ในเมืองใหญ่'],
  // bartender orders (the mini-game): a recipe = the ingredients in order
  recipes: [['ม็อกเทลมะนาว', '🍹', ['🧊', '🍋', '🥤']], ['วิสกี้โซดา', '🥃', ['🧊', '🥃', '🥤']], ['มาร์การิต้า', '🍸', ['🧂', '🍋', '🥃', '🧊']], ['เบียร์สด', '🍺', ['🍺']],
    ['ไวน์แดง', '🍷', ['🍷']], ['โมฮิโต้', '🍹', ['🌿', '🍋', '🧊', '🥤']], ['ช็อกโกแลตปั่น', '🥛', ['🍫', '🥛', '🧊']], ['พันช์ผลไม้', '🍹', ['🍓', '🍊', '🧊', '🥤']]],
  shelf: ['🧊', '🍋', '🥤', '🥃', '🍺', '🍷', '🌿', '🧂', '🍫', '🥛', '🍓', '🍊'],
};
// 🕹️ game centre: arcade machines cost a coin and pay tickets by score; tickets buy plush toys at the counter. The claw machine
// sells a straight try at a toy: aim the claw over one, then it holds on (or slips) with the toy's grip chance.
const ARCADE = {
  games: {   // min = shortest real game (s), max = score cap, rate = most points per second, per = tickets per point
    hoop: { name: 'ชู้ตบาสเกตบอล', icon: '🏀', price: 20, min: 4, max: 6, rate: 2, per: 2.5 },
    mole: { name: 'ทุบตัวตุ่น', icon: '🔨', price: 20, min: 14, max: 30, rate: 2.5, per: .6 },
    dance: { name: 'เต้นตามลูกศร', icon: '💃', price: 20, min: 19, max: 40, rate: 2.5, per: .45 },
    race: { name: 'แข่งรถซิ่ง', icon: '🏎️', price: 20, min: 3, max: 40, rate: 2, per: .5 },
    hockey: { name: 'แอร์ฮอกกี้', icon: '🏒', price: 20, min: 3, max: 40, rate: 1.6, per: .5 },
  },
  claw: { price: 30, n: 5, gold: .12, hold: { py_gold: .15, py_star: .3 }, holdDef: .45, aim: .085 },
  prizes: { py_duck: 60, py_cub: 60, py_bunny: 90, py_cat: 90, py_bear: 120, py_panda: 150, py_dino: 150, py_star: 200, py_gold: 900 },
  setGems: 20,   // a full set of all nine toys, once
};
const BIG_FISH = Object.keys(ITEMS).filter(k => ITEMS[k].kind === 'fish' && ITEMS[k].rar >= 3);   // better rods and fish blooms make these bite more
const FISH_RARITY = ['', 'ทั่วไป', 'ไม่ธรรมดา', 'หายาก', 'มหากาพย์', 'ตำนาน', 'หิมพานต์'];
const RAREFISH = require('./rarefish');   // 🎣 fish of a season, of one place, of one hour (23 Dec): not in the FISH tables, see there
Object.assign(ITEMS, RAREFISH.ITEMS);
for (const k in ITEMS) if (ITEMS[k].kind === 'fish') ITEMS[k].spr = 'fish_' + (ITEMS[k].spr0 || k);
for (const k of ['rice', 'corn', 'chili', 'durian']) ITEMS[k].spr = 'ic_' + k;   // real pictures for the first four crops (the rest use their emoji)
ITEMS.chest.spr = null;
const FISHING = { rod: 150, xpPerLv: 8, maxLv: 10, zone: [0.2, 0.26, 0.32, 0.4] };   // zone = width of the timing window per rod tier

// ================================================================= careers
// Nobody picks a career at the start: you walk into the right building and apply.
const CAREERS = {
  brahmin: { name: 'พราหมณ์', icon: '🔱', secret: 1, uniform: 1, need: [], desc: 'อาชีพลับ (ค่าความดีถึง 1000) · มองเห็นผีเร่ร่อน ช่วยทำสิ่งที่ผีปรารถนาแล้วได้เงิน · โชคปลาหายากดีขึ้น' },
  shaman: { name: 'หมอผี', icon: '🧿', secret: 1, need: [], desc: 'อาชีพลับ (ค่าความดีถึง -1000) · มองเห็นผีเร่ร่อน ทำตามที่ผีขอได้เงินมากกว่า · ขายปลาได้แพงขึ้น · อยู่ใกล้พระความดีลด · NPC ไม่กล้าคุยด้วย' },
  none:     { name: 'ว่างงาน', icon: '🙂', where: null, desc: 'ยังไม่มีงานทำ ไปสมัครงานตามอาคารต่างๆ' },
  office:   { name: 'พนักงานบริษัท', icon: '👔', where: 'office', need: ['degree'], desc: 'เข้างาน 08:00–17:00 (โอทีต่อได้ถึง 21:00 ค่าส่ง x1.25) รับซองเอกสารที่บริษัทไปส่งตามอาคารทั่วเมือง ได้เงินทุกครั้งที่ส่งถึง ยิ่งไกลยิ่งได้มาก มาสายโดนหักเงินและอาจถูกเลิกจ้าง' },
  merchant: { name: 'พ่อค้า', icon: '🛒', where: 'warehouse', need: [], desc: 'ประมูลสินค้าที่โรงประมูล (คลังสินค้าเดิม) แข่งกับคู่แข่ง เดาราคาให้แม่น ชนะต่ำกว่ามูลค่าจริง = กำไร สูงกว่า = ขาดทุน · ของในกระเป๋ายังวางขายที่ตลาดกลางในราคาที่ตั้งเอง' },
  doctor:   { name: 'แพทย์', icon: '🩺', where: 'hospital', need: ['degree', 'medicine'], desc: 'รับเคสฉุกเฉินที่ ICU: เดินหยิบยา/เครื่องมือแล้วรักษาคนไข้ให้ทันเวลา ได้ค่ารักษาทุกเคส + รักษาคนไข้บนเตียง (วินิจฉัยจากอาการ) ไม่ต้องเข้าเวร' },
  police:   { name: 'ตำรวจ', icon: '👮', where: 'police', need: ['hs', 'policeExam'], desc: 'ตามหาหมาที่หายไปได้ค่าตอบแทนตามเวลา ไปลาดตระเวนและช่วยเหลือชาวเมือง' },
  beggar:   { name: 'ขอทาน', icon: '🥣', where: 'square', need: [], desc: 'สมัครได้ทุกคน ไม่จำกัดเงิน · วิ่งเก็บขยะที่ถังขยะ (หลบสิ่งกีดขวางไปเรื่อยๆ จนกว่าจะชน) หรือนั่งขอทาน (🥣)' },
  monk:     { name: 'พระ', icon: '🙏', where: 'wat_pray', need: [], desc: 'บวชเป็นพระที่วัด · เช้า 05:00–10:00 ออกบิณฑบาตรอบเมือง ได้อาหารและปัจจัย · ฉันอาหารได้ถึงเที่ยงวันเท่านั้น · หิวช้ากว่าคนทั่วไป' },
  cashier:  { name: 'พนักงานซูเปอร์มาร์เก็ต', icon: '🧾', where: 'cstore', need: [], desc: 'ยืนแคชเชียร์ที่ร้านสะดวกซื้อ/ซูเปอร์มาร์เก็ตสาขาไหนก็ได้ คิดเงินและทอนเงินลูกค้าให้ถูก ยิ่งถูกยิ่งได้มาก · รับภารกิจกับพี่แนนในสาขาถนนเหนือ' },
  templeboy: { name: 'เด็กวัด', icon: '🧒', where: 'gate_temple', need: [], desc: 'ช่วยงานวัด: ตามหลวงพ่อบิณฑบาต กวาดลานวัด ซื้อของไหว้พระ บอกบุญ · รับภารกิจและเล่นเกม 🧹 กวาดลานวัด ที่พี่ตุ๋ยหน้าประตูวัด' },
  undertaker: { name: 'สัปเหร่อ', icon: '⚱️', where: 'gate_temple', need: [], desc: 'ดูแลงานศพ: เตรียมพิธี ปลอบญาติ ลอยอังคาร ซ่อมโลง (ไม่ต้องกลัวผีนะ) · รับภารกิจที่ลุงสัปหน้าประตูวัด' },
  mechanic: { name: 'ช่างซ่อมรถ', icon: '🔧', where: 'door_dealer', need: [], desc: 'ตระเวนซ่อมรถเสียทั่วเมือง ปะยาง เปลี่ยนแบต ตรวจรถโชว์รูม · รับภารกิจและเล่นเกม 🛠️ ซ่อมรถด่วน ที่ช่างเปี๊ยกหน้าโชว์รูมรถ' },
  thug: { name: 'นักเลง', icon: '😎', where: 'market', need: [], desc: 'นักเลงใจดีประจำตลาด: ไกล่เกลี่ยวัยรุ่น ตามหนี้ คุ้มกันเสี่ย (ใช้ปากมากกว่ามือ) · รับภารกิจและเล่นเกม 💪 งัดข้อ ที่เสี่ยเสือในตลาด' },
  photographer: { name: 'ช่างภาพ', icon: '📷', where: 'square', need: [], desc: 'รับจ้างถ่ายภาพสถานที่ งานแต่ง สัตว์หายาก ทั่วเมือง · รับภารกิจที่พี่โฟกัสที่จัตุรัส' },
  detective: { name: 'นักสืบเอกชน', icon: '🕵️', where: 'staff_detective', need: [], desc: 'รับคดีค้นหาของหาย ตามหาคนและสัตว์เลี้ยง และไขปริศนา: เก็บเบาะแส สอบปากคำพยาน แล้วชี้ตัวคนร้าย (ตอบผิดเสียเวลา) · คดีที่ปิดได้จะถูกบันทึกในสมุดคดี · รับคดีที่ผู้กองเดชในหอสมุดเมือง (มุมขวา)' },
  courier: { name: 'พนักงานส่งของ', icon: '📦', where: 'door_warehouse', need: [], desc: 'เดินส่งพัสดุตามบ้าน (ไม่ต้องมีใบขับขี่) ส่งครบเร็วได้โบนัส · รับภารกิจและเล่นเกม 📦 เรียงกล่อง ที่พี่ด่วนหน้าคลังสินค้า' },
  chef:     { name: 'เชฟ', icon: '🍳', where: 'kitchen', need: [], desc: 'ทำอาหารที่ครัวใหญ่: ซื้อวัตถุดิบ หั่น ผัด ต้ม ย่าง แล้วจัดจาน · อาหารที่เชฟทำขายให้ร้านอาหารได้ราคาดีกว่าคนทั่วไป (ยิ่งเลเวลสูงยิ่งได้มาก) · รับภารกิจเชฟที่เชฟหมีในครัว' },
  bartender: { name: 'บาร์เทนเดอร์', icon: '🍸', where: 'bar', need: [], desc: 'ผสมเครื่องดื่มที่บาร์ชิลล์ราตรี (เปิดตลอดวัน): ดูออเดอร์ หยิบส่วนผสมให้ถูกสูตรตามลำดับ ยิ่งไวยิ่งได้มาก · ลูกค้าในบาร์ให้ทิปได้' },
  teacher:  { name: 'อาจารย์', icon: '👩‍🏫', where: 'school', need: ['degree'], desc: 'สอนที่มหาวิทยาลัย: ยืนข้างโต๊ะนักเรียนที่กำลังนั่งเรียนแล้วกด "สอน" ช่วยให้เขาได้ EXP คาบนั้นเพิ่ม ได้ค่าสอน · เล่นเกม 📝 ตรวจการบ้าน หรือรับภารกิจ ทำเอกสาร ตามเด็กโดดเรียน · ใส่ชุดกากี' },
  rancher:  { name: 'คนเลี้ยงสัตว์', icon: '🐄', where: 'ranch', need: [], desc: 'ทำงานที่ฟาร์มปศุสัตว์ (ข้างวัด ฝั่งขวาของเมือง): ให้อาหารไก่ หมู วัว ที่โรงเรือน รอสักพักแล้วกลับมาเก็บไข่ นม เนื้อหมู · เอาไปขายที่ตลาดกลาง ให้เชฟซื้อไปทำอาหาร' },
  rider:    { name: 'ไรเดอร์ส่งอาหาร', icon: '🛵', where: 'rider', need: ['driving'], desc: 'รับออเดอร์จากแอพ ไปรับอาหารที่ร้านอาหาร แล้วไปส่งให้ลูกค้า ได้ค่าส่ง + ทิป · ใช้ใบขับขี่ (สอบครั้งเดียวที่โชว์รูมรถ)' },
};
for (const c of Object.values(CAREERS)) c.need = [];   // 🛠️ 2 Dec: no career needs school, a licence or an exam any more (a starter tool instead)
// the degree comes from classes at the university; other licences are bought
// classroom pop quizzes: o[0] is the right answer (the server shuffles); lv hs / uni
const QUIZ = [
  { q: "เมืองหลวงของประเทศไทยคือเมืองอะไร", o: ["กรุงเทพมหานคร", "เชียงใหม่", "ภูเก็ต", "ขอนแก่น"], lv: 'hs' },
  { q: "7 × 8 เท่ากับเท่าไร", o: ["56", "54", "48", "64"], lv: 'hs' },
  { q: "น้ำเดือดที่กี่องศาเซลเซียส (ที่ระดับน้ำทะเล)", o: ["100", "90", "120", "80"], lv: 'hs' },
  { q: "ดาวดวงใดอยู่ใกล้ดวงอาทิตย์ที่สุด", o: ["ดาวพุธ", "ดาวศุกร์", "ดาวโลก", "ดาวอังคาร"], lv: 'hs' },
  { q: "พืชใช้ก๊าซอะไรในการสังเคราะห์แสง", o: ["คาร์บอนไดออกไซด์", "ออกซิเจน", "ไนโตรเจน", "ไฮโดรเจน"], lv: 'hs' },
  { q: "สระในภาษาไทยมีทั้งหมดกี่รูป", o: ["21 รูป", "32 รูป", "44 รูป", "18 รูป"], lv: 'hs' },
  { q: "แม่น้ำสายหลักที่ไหลผ่านกรุงเทพฯ คือแม่น้ำอะไร", o: ["เจ้าพระยา", "โขง", "ปิง", "มูล"], lv: 'hs' },
  { q: "ข้อใดเป็นสัตว์เลี้ยงลูกด้วยนม", o: ["ปลาวาฬ", "ปลาฉลาม", "เต่า", "จระเข้"], lv: 'hs' },
  { q: "1 ชั่วโมงมีกี่นาที", o: ["60", "100", "30", "24"], lv: 'hs' },
  { q: "ประเทศใดอยู่ติดกับประเทศไทยทางทิศตะวันออก", o: ["กัมพูชา", "เมียนมา", "มาเลเซีย", "เวียดนาม"], lv: 'hs' },
  { q: "ผลรวมมุมภายในของสามเหลี่ยมคือกี่องศา", o: ["180", "90", "360", "270"], lv: 'hs' },
  { q: "น้ำ (H₂O) ประกอบด้วยธาตุอะไรบ้าง", o: ["ไฮโดรเจนกับออกซิเจน", "ไฮโดรเจนกับคาร์บอน", "ออกซิเจนกับไนโตรเจน", "คาร์บอนกับออกซิเจน"], lv: 'hs' },
  { q: "วันลอยกระทงตรงกับเดือนอะไรตามปฏิทินจันทรคติ", o: ["เดือน 12", "เดือน 5", "เดือน 8", "เดือน 1"], lv: 'hs' },
  { q: "สัตว์ชนิดใดเป็นสัตว์ประจำชาติไทย", o: ["ช้าง", "เสือ", "ม้า", "นกยูง"], lv: 'hs' },
  { q: "12 หารด้วย 4 เท่ากับเท่าไร", o: ["3", "4", "2", "6"], lv: 'hs' },
  { q: "สีแดงผสมสีเหลืองได้สีอะไร", o: ["สีส้ม", "สีเขียว", "สีม่วง", "สีน้ำตาล"], lv: 'hs' },
  { q: "GDP ย่อมาจากอะไร", o: ["Gross Domestic Product", "General Debt Plan", "Global Demand Price", "Gross Dollar Profit"], lv: 'uni' },
  { q: "อัตราเงินเฟ้อสูงขึ้น หมายความว่าอะไร", o: ["ราคาสินค้าโดยรวมสูงขึ้น", "ราคาสินค้าโดยรวมลดลง", "ค่าเงินแข็งขึ้นเสมอ", "คนว่างงานน้อยลงเสมอ"], lv: 'uni' },
  { q: "ข้อใดคือสกุลเงินของประเทศญี่ปุ่น", o: ["เยน", "วอน", "หยวน", "ริงกิต"], lv: 'uni' },
  { q: "ภาษาโปรแกรมใดนิยมใช้เขียนหน้าเว็บให้โต้ตอบได้", o: ["JavaScript", "SQL", "Excel", "Photoshop"], lv: 'uni' },
  { q: "ค่า 2 ยกกำลัง 10 เท่ากับเท่าไร", o: ["1,024", "512", "2,048", "1,000"], lv: 'uni' },
  { q: "ผู้เขียนบทละคร \"โรมิโอกับจูเลียต\" คือใคร", o: ["เชกสเปียร์", "ดิคเกนส์", "โมซาร์ท", "ดาร์วิน"], lv: 'uni' },
  { q: "ทฤษฎีวิวัฒนาการโดยการคัดเลือกตามธรรมชาติ เสนอโดยใคร", o: ["ชาลส์ ดาร์วิน", "ไอแซก นิวตัน", "กาลิเลโอ", "หลุยส์ ปาสเตอร์"], lv: 'uni' },
  { q: "ข้อใดเป็นอวัยวะที่สูบฉีดเลือดไปทั่วร่างกาย", o: ["หัวใจ", "ปอด", "ตับ", "ไต"], lv: 'uni' },
  { q: "ธนาคารกลางของประเทศไทยคือ", o: ["ธนาคารแห่งประเทศไทย", "ธนาคารกรุงเทพ", "ธนาคารออมสิน", "ธนาคารกสิกรไทย"], lv: 'uni' },
  { q: "ความเร็วแสงในสุญญากาศประมาณกี่กิโลเมตรต่อวินาที", o: ["300,000", "30,000", "3,000", "3,000,000"], lv: 'uni' },
  { q: "ดอกเบี้ยทบต้น หมายถึง", o: ["คิดดอกเบี้ยจากเงินต้นรวมดอกเบี้ยที่สะสม", "คิดดอกเบี้ยจากเงินต้นเท่านั้น", "ไม่มีดอกเบี้ย", "ดอกเบี้ยลดลงทุกปี"], lv: 'uni' },
  { q: "ข้อใดคือหน่วยวัดความถี่", o: ["เฮิรตซ์", "โอห์ม", "โวลต์", "นิวตัน"], lv: 'uni' },
  { q: "โรคใดเกิดจากการขาดวิตามินซี", o: ["เลือดออกตามไรฟัน (โรคลักปิดลักเปิด)", "โรคเหน็บชา", "โรคกระดูกอ่อน", "โรคตาบอดกลางคืน"], lv: 'uni' },
  { q: "เมืองหลวงของประเทศออสเตรเลียคือ", o: ["แคนเบอร์รา", "ซิดนีย์", "เมลเบิร์น", "เพิร์ธ"], lv: 'uni' },
];
const LICENSES = {   // xp: job EXP [each class, on finishing] (server/uni.js)
  hs:       { name: 'วุฒิ ม.6', icon: '📘', price: 1500, classes: 4, where: 'school', xp: [10, 20] },
  degree:   { name: 'ปริญญาตรี', icon: '🎓', price: 4500, classes: 6, need: 'hs', where: 'school', xp: [15, 40] },
  polAcad:  { name: 'หลักสูตรเตรียมนายสิบ', icon: '📕', price: 1500, classes: 3, need: 'hs', where: 'school', xp: [12, 20] },
  policeExam: { name: 'ผลสอบนายสิบตำรวจ', icon: '👮', price: 1000, need: 'polAcad', where: 'school', test: true, xp: [0, 20] },
  cooking:  { name: 'ใบรับรองเชฟ', icon: '📜', price: 1800, where: 'school' },
  medicine: { name: 'ใบประกอบวิชาชีพเวชกรรม', icon: '⚕️', price: 15000, need: 'degree', where: 'school', xp: [0, 200] },
  driving:  { name: 'ใบขับขี่', icon: '🪪', price: 1200, where: 'dealer', test: true },   // 🪪 one test, good for life (no renewal)
};
const DRIVING_TEST = [
  { q: 'สัญญาณไฟสีเหลือง หมายถึงอะไร', a: ['เร่งความเร็วผ่านไป', 'เตรียมหยุดรถ', 'จอดรถได้ทันที'], ok: 1 },
  { q: 'ขี่มอเตอร์ไซค์ต้องสวมอะไรทุกครั้ง', a: ['หมวกกันน็อก', 'แว่นกันแดด', 'ถุงมือ'], ok: 0 },
  { q: 'เห็นคนกำลังข้ามทางม้าลาย ควรทำอย่างไร', a: ['บีบแตรไล่', 'ขับอ้อมไป', 'หยุดรถให้คนข้าม'], ok: 2 },
  { q: 'ป้ายสีแดงแปดเหลี่ยมเขียนว่า หยุด หมายถึง', a: ['หยุดรถก่อนแล้วค่อยไป', 'ลดความเร็ว', 'ห้ามจอด'], ok: 0 },
  { q: 'ดื่มแอลกอฮอล์แล้วควรทำอย่างไร', a: ['ขับช้าๆ', 'ไม่ขับรถ', 'เปิดไฟฉุกเฉินแล้วขับ'], ok: 1 },
];
const POLICE_TEST = [
  { q: 'หมายเลขแจ้งเหตุด่วนเหตุร้ายคือ', a: ['191', '1669', '199'], ok: 0 },
  { q: 'จับกุมผู้ต้องสงสัยได้เมื่อใด', a: ['เมื่อหน้าตาน่าสงสัย', 'เมื่อมีพยานหรือหลักฐานการกระทำผิด', 'ทุกเมื่อที่อยากจับ'], ok: 1 },
  { q: 'ตำรวจควรวางตัวกับประชาชนอย่างไร', a: ['สุภาพและช่วยเหลือ', 'ข่มขู่ให้กลัว', 'ไม่สนใจ'], ok: 0 },
];
// changing careers too often makes you wait longer (minutes); index = changes in the last 24 h
const JOB_COOLDOWN_MIN = [0, 5];
const OFFICE_TITLES = ['พนักงานฝึกหัด', 'พนักงาน', 'พนักงานอาวุโส', 'หัวหน้าทีม', 'ผู้จัดการ', 'ผู้อำนวยการ', 'CEO'];
// pay ladder (Lv.1, per real minute of work): beggar ~12 < fishing ~20 < rider ~27 < merchant ~35 < office ~45 < police ~55 < doctor ~70
// (a game hour of daytime lasts 1.75 real minutes, so 80 LC per game hour ≈ 45 LC a minute)
const OFFICE_WAGE = [80, 92, 106, 122, 140, 160, 185];          // per game hour seated
const RIDER = { baseFee: 18, perTile: 0.45, npcEvery: 55, tipMax: 30, mul: 2.9 };   // the customer pays the fee, the rider gets it x mul (the city adds the rest)
// running: faster, costs energy per tile; you stop running when energy gets low
const RUN = { mul: 1.2, energyPerTile: 0.15, minEnergy: 5 };
const POLICE = { patrolWage: 48, bounty: 300, jailSec: 75, fineBase: 300, wantedMin: 6, outfitMin: 3, npcSpeed: 4.3, begMax: 5000 };   // outfitMin: thief outfit stays on after a pickpocket; npcSpeed: the NPC patrol (players walk at 3)
const HAPPY = { decay: 0.012, low: 20, crave: 22, donateMax: 25 };

const EVENTS = [
  { id: 'festival', text: '🎉 เทศกาลเมือง! ราคาอาหารและสินค้าในตลาดสูงขึ้น 20%' },
  { id: 'drought',  text: '☀️ ภัยแล้ง! พืชโตช้าลง แต่ราคาพืชผลพุ่ง 30%' },
  { id: 'rain',     text: '🌧️ ฝนตกชุก! พืชโตเร็วขึ้นเท่าตัว (ตากฝนนานๆ อาจเป็นไข้หวัด)' },
  { id: 'bloom',    text: '🐟 ปลาชุกชุม! ตกปลาได้ปลาใหญ่บ่อยขึ้น' },
  { id: 'flu',      text: '🦠 ไข้หวัดใหญ่ระบาด! ติดง่าย เลือดลดเร็ว รีบไปหาหมอ' },
  { id: 'hungry',   text: '🛵 ชาวเมืองสั่งอาหารเยอะ! ออเดอร์ไรเดอร์เพิ่มขึ้น ค่าส่ง +30%' },
];

// ================================================================= things to spend money on
const VEHICLES = {   // bought at the car showroom; ride outdoors (🛵 button) — faster than walking, no running needed
  escoot:  { name: 'สกู๊ตเตอร์ไฟฟ้า', icon: '🛴', price: 9000, speed: 1.25, kind: 'moto' },
  cub:     { name: 'มอเตอร์ไซค์คับ', icon: '🛵', price: 28000, speed: 1.5, kind: 'moto', license: 'driving' },
  vespa:   { name: 'เวสป้าวินเทจ', icon: '🛵', price: 55000, speed: 1.55, kind: 'moto', license: 'driving' },
  delivery:{ name: 'มอไซค์ส่งอาหาร', icon: '🛵', price: 35000, speed: 1.55, kind: 'moto', license: 'driving', rider: 1 },
  dirt:    { name: 'วิบากออฟโรด', icon: '🏍️', price: 85000, speed: 1.65, kind: 'moto', license: 'driving' },
  cafe:    { name: 'คาเฟ่เรเซอร์', icon: '🏍️', price: 120000, speed: 1.7, kind: 'moto', license: 'driving' },
  cruiser: { name: 'ครุยเซอร์ฮาร์เลย์', icon: '🏍️', price: 280000, speed: 1.75, kind: 'moto', license: 'driving' },
  sport:   { name: 'บิ๊กไบค์สปอร์ต', icon: '🏍️', price: 450000, speed: 1.9, kind: 'moto', license: 'driving' },
  mini:    { name: 'มินิคูเปอร์', icon: '🚗', price: 180000, speed: 1.7, kind: 'car', license: 'driving' },
  sedan:   { name: 'รถเก๋งซีดาน', icon: '🚘', price: 260000, speed: 1.75, kind: 'car', license: 'driving' },
  taxi:    { name: 'แท็กซี่', icon: '🚕', price: 300000, speed: 1.75, kind: 'car', license: 'driving' },
  pickup:  { name: 'กระบะ', icon: '🛻', price: 350000, speed: 1.75, kind: 'car', license: 'driving' },
  van:     { name: 'รถตู้', icon: '🚐', price: 420000, speed: 1.7, kind: 'car', license: 'driving' },
  suv:     { name: 'SUV ออฟโรด', icon: '🚙', price: 750000, speed: 1.85, kind: 'car', license: 'driving' },
  // 🇹🇭 Thai rides (tools/add_veh_set4.py)
  bicycle: { name: 'จักรยานตะกร้า', icon: '🚲', price: 4000, speed: 1.2, kind: 'moto' },
  saleng:  { name: 'ซาเล้งพ่วงข้าง', icon: '🛵', price: 40000, speed: 1.5, kind: 'moto', license: 'driving' },
  atv:     { name: 'ATV ออฟโรด', icon: '🏍️', price: 150000, speed: 1.7, kind: 'moto', license: 'driving' },
  samlor:  { name: 'สามล้อถีบ', icon: '🛺', price: 12000, speed: 1.25, kind: 'car' },
  kei:     { name: 'รถจิ๋วชมพู', icon: '🚗', price: 120000, speed: 1.65, kind: 'car', license: 'driving' },
  golf:    { name: 'รถกอล์ฟ', icon: '🛺', price: 90000, speed: 1.55, kind: 'car', license: 'driving' },
  tuktuk:  { name: 'ตุ๊กตุ๊ก', icon: '🛺', price: 140000, speed: 1.65, kind: 'car', license: 'driving' },
  etaen:   { name: 'รถอีแต๋น', icon: '🚜', price: 160000, speed: 1.6, kind: 'car', license: 'driving' },
  songthaew:{ name: 'รถสองแถวแดง', icon: '🛻', price: 320000, speed: 1.75, kind: 'car', license: 'driving' },
  foodtruck:{ name: 'ฟู้ดทรัค', icon: '🚚', price: 380000, speed: 1.7, kind: 'car', license: 'driving' },
  sports:  { name: 'ซูเปอร์คาร์เปิดประทุน', icon: '🏎️', price: 1500000, speed: 2.1, kind: 'car', license: 'driving' },
  // 💎 specials: bought with diamonds only, a glowing aura while driving; helicopters fly over everything outdoors
  lambo:   { name: 'ซูเปอร์คาร์แดงเพลิง', icon: '🏎️', gem: 300, speed: 2.2, kind: 'car', license: 'driving', aura: '#ff4a3a' },
  mclaren: { name: 'ไฮเปอร์คาร์ส้มสายฟ้า', icon: '🏎️', gem: 350, speed: 2.25, kind: 'car', license: 'driving', aura: '#ffa12e' },
  phantom: { name: 'แฟนธอมดำ', icon: '🏎️', gem: 400, speed: 2.25, kind: 'car', license: 'driving', aura: '#a46bff' },
  porsche: { name: 'คลาสสิกเงินยวง', icon: '🚗', gem: 450, speed: 2.2, kind: 'car', license: 'driving', aura: '#cfe3ff' },
  jag:     { name: 'คลาสสิกเขียวมรกต', icon: '🚗', gem: 500, speed: 2.2, kind: 'car', license: 'driving', aura: '#3fe08a' },
  limo:    { name: 'ลีมูซีนดำ', icon: '🚘', gem: 550, speed: 2.2, kind: 'car', license: 'driving', aura: '#e8d9a8' },
  mlimo:   { name: 'ลิมูซีนนายกเมือง', icon: '🏛️', price: 0, speed: 2.3, kind: 'car', aura: '#ffd34d', hidden: 1, mayor: 1 },   // 🏛️ only the elected mayor drives it, for the term (server/mayorperk.js)
  spider:  { name: 'สไปเดอร์ขาวทองคำ', icon: '🏎️', gem: 650, speed: 2.3, kind: 'car', license: 'driving', aura: '#ffd34d' },
  sleigh:  { name: 'รถเลื่อนซานต้า', icon: '🛷', gem: 600, speed: 1.6, kind: 'moto', aura: '#ff4d4d', until: XMAS_END },   // 🎄 limited, no licence needed
  // 🪄 fancy mounts (tools/add_mounts.py): 💎 only, float a little above the road, no licence, no passenger · speed 2.3–2.4: never slower than the cheaper 💎 cars (players said they felt slow)
  mduck:   { name: 'เป็ดเหลืองยักษ์ใส่มงกุฎ', icon: '🦆', gem: 800, speed: 2.3, kind: 'moto', mount: 1, aura: '#ffe04a' },
  mbroom:  { name: 'ไม้กวาดเวทมนตร์', icon: '🧹', gem: 900, speed: 2.32, kind: 'moto', mount: 1, aura: '#ffb347' },
  mhover:  { name: 'โฮเวอร์บอร์ดนีออน', icon: '🛹', gem: 900, speed: 2.32, kind: 'moto', mount: 1, aura: '#3fd8ff' },
  mcarpet: { name: 'พรมวิเศษลอยฟ้า', icon: '🧞', gem: 1000, speed: 2.34, kind: 'moto', mount: 1, aura: '#ff5a7a' },
  mstaff:  { name: 'กระบองทองหงอคง', icon: '🐒', gem: 1100, speed: 2.34, kind: 'moto', mount: 1, aura: '#ffcc33' },
  msword:  { name: 'กระบี่บินเซียน', icon: '🗡️', gem: 1200, speed: 2.36, kind: 'moto', mount: 1, aura: '#9fe8ff' },
  mlotus:  { name: 'ดอกบัวทองลอยฟ้า', icon: '🪷', gem: 1200, speed: 2.36, kind: 'moto', mount: 1, aura: '#ffa0c8' },
  mcloud:  { name: 'ก้อนเมฆสีทอง', icon: '☁️', gem: 1500, speed: 2.38, kind: 'moto', mount: 1, aura: '#fff0b0' },
  msaucer: { name: 'จานบิน UFO จิ๋ว', icon: '🛸', gem: 1800, speed: 2.4, kind: 'moto', mount: 1, aura: '#b48cff' },
  heli:    { name: 'เฮลิคอปเตอร์ส่วนตัว', icon: '🚁', admin: 1, gem: 10000, speed: 2.4, kind: 'heli', license: 'driving', aura: '#ffd34d', fly: 1 },   // admin: only admins see / buy it
  ufo:     { name: 'ยาน UFO', icon: '🛸', hidden: 1, adm: 1, speed: 2.6, kind: 'heli', aura: '#7dffb0', fly: 1 },   // 👽 admin-only for now (given at login, never sold)
  heli2:   { name: 'เฮลิคอปเตอร์ VIP น้ำเงิน', icon: '🚁', admin: 1, gem: 2000, speed: 2.6, kind: 'heli', license: 'driving', aura: '#6aa8ff', fly: 1 },
  police:  { name: 'รถสายตรวจ', icon: '🚓', price: 150000, speed: 1.9, kind: 'car', license: 'driving', job: 'police' },
};
const TOOL_PRICES = [4000, 15000, 50000];
const TOOLS = {
  office:   { name: 'แล็ปท็อปทำงาน', icon: '💻', fx: ['ค่าแรง +10%', 'ค่าแรง +20%', 'ค่าแรง +30%'] },
  farmer:   { name: 'จอบ & ปุ๋ย', icon: '🧪', fx: ['ผลผลิต +1, โตเร็วขึ้น 15%', 'ผลผลิต +2, โตเร็วขึ้น 30%', 'ผลผลิต +3, โตเร็วขึ้น 45%'] },
  merchant: { name: 'รถเข็นสินค้า', icon: '🛒', fx: ['ผู้ประเมินแม่นขึ้น (±22%)', 'ผู้ประเมินแม่นขึ้น (±15%)', 'ผู้ประเมินแม่นขึ้น (±9%)'] },
  doctor:   { name: 'เครื่องมือแพทย์', icon: '🩺', up: [0, .15, .3, .4], fx: ['ค่ารักษา +15%', 'ค่ารักษา +30%', 'ค่ารักษา +40%'] },
  police:   { name: 'วิทยุสื่อสาร', icon: '📻', up: [0, .15, .3, .4], fx: ['ค่าตอบแทน +15%', 'ค่าตอบแทน +30%', 'ค่าตอบแทน +40%'] },
  beggar:   { name: 'ป้ายกระดาษซึ้งๆ', icon: '🪧', fx: ['คนให้เงินบ่อยขึ้น 15%', 'คนให้เงินบ่อยขึ้น 30%', 'คนให้เงินบ่อยขึ้น 50%'] },
  chef:     { name: 'ชุดมีดเชฟ', icon: '🔪', fx: ['โอกาสได้อาหารเพิ่ม 20%', 'โอกาสได้อาหารเพิ่ม 40%', 'โอกาสได้อาหารเพิ่ม 60%'] },
  monk:     { name: 'บาตรพระ', icon: '🥣', up: [0, .15, .3, .5], fx: ['ค่าภารกิจ +15%', 'ค่าภารกิจ +30%', 'ค่าภารกิจ +50%'] },
  mechanic: { name: 'ชุดประแจ', icon: '🔧', up: [0, .15, .3, .5], fx: ['ค่าภารกิจ +15%', 'ค่าภารกิจ +30%', 'ค่าภารกิจ +50%'] },
  photographer: { name: 'กล้องถ่ายรูป', icon: '📷', up: [0, .15, .3, .5], fx: ['ค่าภารกิจ +15%', 'ค่าภารกิจ +30%', 'ค่าภารกิจ +50%'] },
  detective: { name: 'แว่นขยาย', icon: '🔍', up: [0, .15, .3, .5], fx: ['ค่าคดี/ภารกิจ +15%', 'ค่าคดี/ภารกิจ +30%', 'ค่าคดี/ภารกิจ +50%'] },
  courier:  { name: 'รถเข็นพัสดุ', icon: '🛻', up: [0, .15, .3, .5], fx: ['ค่าภารกิจ +15%', 'ค่าภารกิจ +30%', 'ค่าภารกิจ +50%'] },
  teacher:  { name: 'ชุดชอล์ก & กระดาน', icon: '📚', up: [0, .15, .3, .5], fx: ['ค่าภารกิจ +15%', 'ค่าภารกิจ +30%', 'ค่าภารกิจ +50%'] },
  rancher:  { name: 'ถังนม & ตะกร้าไข่', icon: '🪣', up: [0, .1, .2, .3], fx: ['ขายของฟาร์ม +10%', 'ขายของฟาร์ม +20%', 'ขายของฟาร์ม +30%'] },
  rider:    { name: 'กล่องเก็บความร้อน', icon: '📦', up: [0, .1, .2, .35], fx: ['ค่าส่ง +10%', 'ค่าส่ง +20%', 'ค่าส่ง +35%'] },
};
require('./gear').addItems(ITEMS, TOOLS, CAREERS);   // 🛠️ equipment, parts, ore (server/gear.js): career tools take the shop's names + art
// 🖼️ pixel pictures for shop items (public/assets/it/<id>.webp, tools/add_item_icons.py); the bag/shops show them through itemIco
for (const id of 'pumpkin_soup melon_smoothie berry_pudding carrot_salad water bread coffee bento snack drink noodle icecream choco painkiller medkit umbrella med_fever med_flu med_ors med_sleep med_vit fried_rice corn_soup grilled_fish tomyum durian_sweet omelet kaprao_moo milk_pudding steak beef_salad pork_rice kaprao somtam shabu fcbait bk_bread bk_croissant bk_donut bk_cupcake bk_choco bk_coconut bk_cheese bk_bday popcorn cottoncandy soda hotdog balloon parkplush thaitea kanomkrok sausage meatball quaileggs coconutice luukchup kanomthai offering malai amulet khaotom namlamyai wedcake petegg petegg2 petegg3 petegg4 py_duck py_cub py_bunny py_cat py_bear py_panda py_dino py_star'.split(' ')) if (ITEMS[id]) ITEMS[id].img = 'it/' + id;
for (const id of 'mackerel_fry goong_tomyum squid_grill crab_rice kaengsom eel_grill salmon_steak tuna_yum tilapia_salt catfish_grill seabass_lime snapper_sauce grouper_soy octopus_grill ray_curry marlin_pepper trout_butter suai_herb sardine_tomato minnow_fry carp_soup homok silverbarb_sweet herring_grill moo_ping pork_garlic tomjued larb_moo green_curry beef_jerky pumpkin_egg palo corn_butter egg_yum durian_rice berry_pancake luukchup lc_mango lc_chili lc_mangosteen kanomchan tongyib foithong tongyod mango_rice bualoy kanomtan sweet_box'.split(' ')) ITEMS[id].img = 'dish/' + id;
for (const t of Object.values(TOOLS)) if (!t.up && t.fx) t.fx = t.fx.map((f, i) => `${f} · ภารกิจ/มินิเกมอาชีพ +${[15, 30, 50][i]}%`);   // these tools also give the default mission/job-game pay boost (BOOST in index.js): say so
const FURNITURE = {
  // gift: only from the 30-day login rewards (never sold in the shop); you keep them even without a house
  bookcase: { name: 'ตู้หนังสือหายาก', icon: '📚', price: 20000, comfort: 3, gift: 1 },
  gclock:   { name: 'นาฬิกาตั้งพื้นโบราณ', icon: '🕰️', price: 30000, comfort: 4, gift: 1 },
  teddy:    { name: 'ตุ๊กตาหมียักษ์', icon: '🧸', price: 40000, comfort: 4, gift: 1 },
  flamp:    { name: 'โคมไฟหรู', icon: '💡', price: 50000, comfort: 5, gift: 1 },
  vase:     { name: 'แจกันลายครามโบราณ', icon: '🏺', price: 80000, comfort: 6, gift: 1 },
  plant:  { name: 'ต้นไม้', icon: '🪴', price: 1500,  comfort: 1 },
  sofa:   { name: 'โซฟา', icon: '🛋️', price: 3000,  comfort: 1 },
  tv:     { name: 'ทีวีจอใหญ่', icon: '📺', price: 6000,  comfort: 2 },
  bed:    { name: 'เตียงนุ่ม', icon: '🛏️', price: 8000,  comfort: 2 },
  sbed:   { name: 'เตียงประจำบ้าน', icon: '🛏️', price: 0, comfort: 0, cat: 'starter', spr: 'f_bed_blue', solid: 1 },   // every home has one; it can be moved, never sold or stored
  aqua:   { name: 'ตู้ปลา', icon: '🐠', price: 12000, comfort: 3 },
  art:    { name: 'ภาพวาด', icon: '🖼️', price: 18000, comfort: 3 },
  piano:  { name: 'กีตาร์โปร่ง', icon: '🎸', price: 25000, comfort: 4 },   // (its picture has always been a guitar)
  jacuzzi:{ name: 'อ่างจากุซซี่', icon: '🛁', price: 40000, comfort: 5 },
  // decor: cheap pieces to arrange your own way (bought at the furniture shop or from your house)
  rugr:   { name: 'พรมกลม', icon: '🟠', price: 800, comfort: 0 },
  rugb:   { name: 'พรมสีฟ้า', icon: '🟦', price: 900, comfort: 0 },
  cactus: { name: 'กระบองเพชร', icon: '🌵', price: 600, comfort: 0 },
  plant2: { name: 'ต้นไม้ใหญ่', icon: '🌿', price: 2200, comfort: 1 },
  lamp:   { name: 'โคมไฟตั้งพื้น', icon: '🛋️', price: 2500, comfort: 1 },
  table:  { name: 'โต๊ะกินข้าว', icon: '🍽️', price: 4500, comfort: 1 },
  rtable: { name: 'โต๊ะกลม', icon: '☕', price: 2000, comfort: 0 },
  shelf:  { name: 'ชั้นหนังสือ', icon: '📖', price: 3500, comfort: 1 },
  desk:   { name: 'โต๊ะทำงาน', icon: '💻', price: 5000, comfort: 1 },
  wardrobe2: { name: 'ตู้เสื้อผ้า', icon: '🚪', price: 4000, comfort: 1 },
  mirror: { name: 'กระจกบานใหญ่', icon: '🪞', price: 3000, comfort: 1 },
  armchair: { name: 'อาร์มแชร์', icon: '💺', price: 3800, comfort: 1 },
  bunk:   { name: 'เตียงสองชั้น', icon: '🛏️', price: 6500, comfort: 1 },
  coffee: { name: 'เครื่องชงกาแฟ', icon: '☕', price: 7000, comfort: 1 },
  winer:  { name: 'ชั้นวางไวน์', icon: '🍷', price: 15000, comfort: 2 },
  // the big furniture-shop catalogue (sprites x_*; cat = shop tab)
  xlsofa: { name: 'โซฟาหนังพรีเมียม', icon: '🛋️', price: 12000, comfort: 2, cat: 'live', spr: 'x_lsofa' },
  xsofa2: { name: 'โซฟาสองที่นั่ง', icon: '🛋️', price: 6000, comfort: 1, cat: 'live', spr: 'x_sofa2' },
  xtv2: { name: 'ทีวีพร้อมชั้นวาง', icon: '📺', price: 15000, comfort: 2, cat: 'live', spr: 'x_tv' },
  xrtable: { name: 'โต๊ะกลมไม้', icon: '🪵', price: 3000, comfort: 0, cat: 'live', spr: 'x_rtable' },
  xbeanbag: { name: 'บีนแบ็ก', icon: '🫘', price: 2500, comfort: 1, cat: 'live', spr: 'x_beanbag' },
  xrocker: { name: 'เก้าอี้โยก', icon: '🪑', price: 5500, comfort: 2, cat: 'live', spr: 'x_rocker' },
  // 👶 for the children (server/family.js; pictures tools/cut_family.py): a cradle of your own is where the baby sleeps
  kcrib: { name: 'เปลเด็ก', icon: '🛏️', price: 4500, comfort: 1, cat: 'live', spr: 'k_crib' },
  khorse: { name: 'ม้าโยกไม้', icon: '🐴', price: 3500, comfort: 1, cat: 'live', spr: 'k_horse' },
  kblocks: { name: 'บล็อกไม้ของเล่น', icon: '🧱', price: 900, comfort: 0, cat: 'deco', spr: 'k_blocks' },
  kmat: { name: 'พรมก้อนเมฆ', icon: '☁️', price: 1800, comfort: 1, cat: 'deco', spr: 'k_mat' },
  kdraw: { name: 'รูปวาดฝีมือลูก', icon: '🖍️', price: 600, comfort: 0, cat: 'deco', spr: 'k_draw' },
  xsideboard: { name: 'ตู้ไซด์บอร์ด', icon: '🗄️', price: 8000, comfort: 1, cat: 'live', spr: 'x_sideboard' },
  xaquarium: { name: 'ตู้ปลาพร้อมฐาน', icon: '🐟', price: 20000, comfort: 3, cat: 'live', spr: 'x_aquarium' },
  xmagrack: { name: 'ชั้นวางนิตยสาร', icon: '📰', price: 1200, comfort: 0, cat: 'live', spr: 'x_magrack' },
  xflamp: { name: 'โคมไฟตั้งพื้นสีครีม', icon: '💡', price: 2000, comfort: 1, cat: 'live', spr: 'x_flamp' },
  xalamp: { name: 'โคมไฟแขนยาว', icon: '💡', price: 2400, comfort: 1, cat: 'live', spr: 'x_alamp' },
  xpendant: { name: 'โคมไฟห้อยเพดาน', icon: '💡', price: 1800, comfort: 0, cat: 'live', spr: 'x_pendant' },
  xaircon: { name: 'แอร์ติดผนัง', icon: '❄️', price: 15000, comfort: 3, cat: 'live', spr: 'x_aircon' },
  xfan: { name: 'พัดลมตั้งพื้น', icon: '🌀', price: 1500, comfort: 1, cat: 'live', spr: 'x_fan' },
  xwclock: { name: 'นาฬิกาแขวน', icon: '🕰️', price: 1500, comfort: 0, cat: 'live', spr: 'x_wclock' },
  xwardrobe: { name: 'ตู้เสื้อผ้าบานใหญ่', icon: '🚪', price: 7000, comfort: 1, cat: 'bed', spr: 'x_wardrobe' },
  xdrawers: { name: 'ตู้ลิ้นชัก', icon: '🗄️', price: 4500, comfort: 1, cat: 'bed', spr: 'x_drawers' },
  xbookshelf: { name: 'ตู้หนังสือ', icon: '📚', price: 4500, comfort: 1, cat: 'bed', spr: 'x_bookshelf' },
  xshelf_s: { name: 'ชั้นวางของจุกจิก', icon: '📚', price: 2500, comfort: 1, cat: 'bed', spr: 'x_shelf_s' },
  xdesk: { name: 'โต๊ะทำงานไม้', icon: '🪵', price: 4000, comfort: 1, cat: 'bed', spr: 'x_desk' },
  xdlamp: { name: 'โคมไฟตั้งโต๊ะ', icon: '💡', price: 900, comfort: 0, cat: 'bed', spr: 'x_dlamp' },
  xgchair: { name: 'เก้าอี้เกมมิ่ง', icon: '🎮', price: 8500, comfort: 2, cat: 'bed', spr: 'x_gchair' },
  xpcdesk2: { name: 'โต๊ะคอมพิวเตอร์', icon: '🖥️', price: 16000, comfort: 2, cat: 'bed', spr: 'x_pcdesk2' },
  xcrib: { name: 'เปลเด็ก', icon: '👶', price: 6000, comfort: 1, cat: 'bed', spr: 'x_crib' },
  xcoatrack: { name: 'ราวแขวนเสื้อโค้ท', icon: '🧥', price: 1500, comfort: 0, cat: 'bed', spr: 'x_coatrack' },
  xmirror: { name: 'กระจกตั้งพื้น', icon: '🪞', price: 2500, comfort: 0, cat: 'bed', spr: 'x_mirror' },
  xchest: { name: 'หีบสมบัติ', icon: '🧰', price: 3500, comfort: 0, cat: 'bed', spr: 'x_chest' },
  xblanket: { name: 'ผ้าห่มลายสก็อต', icon: '🧶', price: 1200, comfort: 1, cat: 'bed', spr: 'x_blanket' },
  xksink: { name: 'ซิงก์ล้างจานสแตนเลส', icon: '🚰', price: 6000, comfort: 1, cat: 'kitchen', spr: 'x_sink' },
  xmicrowave: { name: 'ไมโครเวฟ', icon: '📦', price: 2500, comfort: 1, cat: 'kitchen', spr: 'x_microwave' },
  xespresso: { name: 'เครื่องชงเอสเพรสโซ', icon: '☕', price: 9000, comfort: 1, cat: 'kitchen', spr: 'x_espresso' },
  xdishrack: { name: 'ที่คว่ำจาน', icon: '🍽️', price: 800, comfort: 0, cat: 'kitchen', spr: 'x_dishrack' },
  xdrinkfridge: { name: 'ตู้แช่เครื่องดื่ม', icon: '🥤', price: 14000, comfort: 1, cat: 'kitchen', spr: 'x_drinkfridge' },
  xcafeset: { name: 'ชุดโต๊ะคาเฟ่', icon: '☕', price: 7000, comfort: 1, cat: 'kitchen', spr: 'x_cafeset' },
  xbarstool: { name: 'เก้าอี้บาร์', icon: '🪑', price: 1500, comfort: 0, cat: 'kitchen', spr: 'x_barstool' },
  xwasher: { name: 'เครื่องซักผ้า', icon: '🫧', price: 9000, comfort: 1, cat: 'kitchen', spr: 'x_washer' },
  xlaundry: { name: 'ตะกร้าผ้า', icon: '🧺', price: 500, comfort: 0, cat: 'kitchen', spr: 'x_laundry' },
  xiron: { name: 'โต๊ะรีดผ้า', icon: '👕', price: 1200, comfort: 0, cat: 'kitchen', spr: 'x_iron' },
  xvacuum: { name: 'เครื่องดูดฝุ่น', icon: '🧹', price: 3500, comfort: 0, cat: 'kitchen', spr: 'x_vacuum' },
  xheater: { name: 'เครื่องทำน้ำอุ่น', icon: '🚿', price: 4500, comfort: 1, cat: 'kitchen', spr: 'x_heater' },
  xfern: { name: 'ต้นเฟิร์นในกระถาง', icon: '🌿', price: 1800, comfort: 1, cat: 'deco', spr: 'x_fern' },
  xbonsai: { name: 'บอนไซ', icon: '🌳', price: 4000, comfort: 1, cat: 'deco', spr: 'x_bonsai' },
  xtree: { name: 'ต้นมะกอกในกระถาง', icon: '🌳', price: 4500, comfort: 1, cat: 'deco', spr: 'x_tree' },
  xplantx: { name: 'ต้นยางอินเดีย', icon: '🪴', price: 2600, comfort: 1, cat: 'deco', spr: 'x_plant' },
  xhanging: { name: 'กระถางแขวน', icon: '🪴', price: 2000, comfort: 1, cat: 'deco', spr: 'x_hanging' },
  xvases: { name: 'แจกันดอกไม้สามใบ', icon: '💐', price: 2500, comfort: 1, cat: 'deco', spr: 'x_vases' },
  xorchids: { name: 'กล้วยไม้', icon: '🌸', price: 4000, comfort: 1, cat: 'deco', spr: 'x_orchids' },
  xflowers: { name: 'ชั้นวางดอกไม้', icon: '💐', price: 5500, comfort: 1, cat: 'deco', spr: 'x_flowers' },
  xgnome: { name: 'ตุ๊กตาคนแคระ', icon: '🧙', price: 1500, comfort: 0, cat: 'deco', spr: 'x_gnome' },
  xmushroom: { name: 'โคมเห็ดแดง', icon: '🍄', price: 2000, comfort: 0, cat: 'deco', spr: 'x_mushroom' },
  xglobe: { name: 'ลูกโลก', icon: '🌍', price: 3500, comfort: 0, cat: 'deco', spr: 'x_globe' },
  xcubby: { name: 'ชั้นช่องไม้', icon: '🗃️', price: 4000, comfort: 0, cat: 'deco', spr: 'x_cubby' },
  xpatio: { name: 'โต๊ะร่มสนาม', icon: '⛱️', price: 5000, comfort: 1, cat: 'deco', spr: 'x_patio' },
  xpbench: { name: 'ม้านั่งสวน', icon: '🪑', price: 3500, comfort: 0, cat: 'deco', spr: 'x_pbench' },
  // home-yard garden pieces: buy as many as you like and lay them out in your yard. nosale = not in any shop since 24 Dec (soil is dug with the hoe, seeds come from the nursery); the ones players own keep working
  gsoil: { name: 'แปลงดินปลูกผัก (1 ช่อง · วางต่อกันได้)', icon: '🟫', price: 300, comfort: 0, cat: 'garden', spr: 'y_soil15', multi: 1, max: 200, field: 1, tile: 1, nosale: 1 },
  gsprk: { name: 'สปริงเกลอร์ทองแดง (รดน้ำรอบตัว 3×3)', icon: '💦', price: 2500, comfort: 0, cat: 'garden', spr: 'y_sprk1', multi: 1, sprk: 1 },
  gsprk2: { name: 'สปริงเกลอร์อิริเดียม (รดน้ำรอบตัว 5×5)', icon: '💦', price: 9000, comfort: 0, cat: 'garden', spr: 'y_sprk2', multi: 1, sprk: 2 },
  gfield: { name: 'แปลงผัก (ปลูกพืชได้)', icon: '🌱', price: 2500, comfort: 0, cat: 'garden', spr: 'y_field', multi: 1, field: 1, nosale: 1 },
  gtree: { name: 'ต้นไม้ใหญ่', icon: '🌳', price: 3000, comfort: 0, cat: 'garden', spr: 'tree', multi: 1, solid: 1, sw: 0.8 },
  gtreeoak: { name: 'ต้นโอ๊ก', icon: '🌳', price: 3500, comfort: 0, cat: 'garden', spr: 'tree_oak', multi: 1, solid: 1, sw: 0.8 },
  gsakura: { name: 'ต้นซากุระ', icon: '🌸', price: 4500, comfort: 0, cat: 'garden', spr: 'tree_pink', multi: 1, solid: 1, sw: 0.8 },
  gtreew: { name: 'ต้นดอกขาว', icon: '🌳', price: 4500, comfort: 0, cat: 'garden', spr: 'tree_white', multi: 1, solid: 1, sw: 0.8 },
  gpine: { name: 'ต้นสน', icon: '🌲', price: 3000, comfort: 0, cat: 'garden', spr: 'pine', multi: 1, solid: 1, sw: 0.7 },
  gpalm: { name: 'ต้นมะพร้าว', icon: '🌴', price: 3500, comfort: 0, cat: 'garden', spr: 'palm', multi: 1, solid: 1, sw: 0.6 },
  gbush: { name: 'พุ่มไม้', icon: '🌿', price: 900, comfort: 0, cat: 'garden', spr: 'bush', multi: 1, solid: 1 },
  gbush2: { name: 'พุ่มไม้กลม', icon: '🌿', price: 900, comfort: 0, cat: 'garden', spr: 'bush2', multi: 1, solid: 1 },
  ghedge: { name: 'รั้วต้นไม้', icon: '🌳', price: 1200, comfort: 0, cat: 'garden', spr: 'hedge', multi: 1, solid: 1 },
  ghedgef: { name: 'รั้วต้นไม้ดอก', icon: '🌺', price: 1500, comfort: 0, cat: 'garden', spr: 'hedge_flower', multi: 1, solid: 1 },
  ghcube: { name: 'พุ่มไม้สี่เหลี่ยม', icon: '🟩', price: 1500, comfort: 0, cat: 'garden', spr: 'o_hedgecube', multi: 1, solid: 1 },
  gtopiary: { name: 'ไม้ดัดทรงกลม', icon: '🌳', price: 1800, comfort: 0, cat: 'garden', spr: 'o_topiary', multi: 1, solid: 1 },
  ghring: { name: 'วงพุ่มไม้', icon: '⭕', price: 2500, comfort: 0, cat: 'garden', spr: 'o_hedgering', multi: 1, solid: 1 },
  gfwhite: { name: 'รั้วไม้สีขาว', icon: '🪵', price: 800, comfort: 0, cat: 'garden', spr: 'fence_white', multi: 1, solid: 1 },
  gfbamboo: { name: 'รั้วไม้ไผ่', icon: '🎋', price: 700, comfort: 0, cat: 'garden', spr: 'fence_bamboo', multi: 1, solid: 1 },
  gfiron: { name: 'รั้วเหล็กดัด', icon: '⛓️', price: 1500, comfort: 0, cat: 'garden', spr: 'fence_iron', multi: 1, solid: 1 },
  gfgate: { name: 'ประตูรั้ว', icon: '🚪', price: 1500, comfort: 0, cat: 'garden', spr: 'o_gate', multi: 1 },
  gfbed: { name: 'กระบะดอกไม้ขาว', icon: '💐', price: 2000, comfort: 0, cat: 'garden', spr: 'o_flowerbed', multi: 1, solid: 1 },
  gfbed2: { name: 'แปลงดอกไม้หลากสี', icon: '🌷', price: 2200, comfort: 0, cat: 'garden', spr: 'flowerbed', multi: 1, solid: 1 },
  gplanter: { name: 'กระบะดอกไม้', icon: '🌼', price: 1500, comfort: 0, cat: 'garden', spr: 'o_planter', multi: 1, solid: 1 },
  glplanter: { name: 'กระบะดอกไม้รูปตัวแอล', icon: '🌼', price: 1800, comfort: 0, cat: 'garden', spr: 'o_lplanter', multi: 1, solid: 1 },
  groses: { name: 'กระถางกุหลาบหิน', icon: '🌹', price: 1500, comfort: 0, cat: 'garden', spr: 'o_roses', multi: 1, solid: 1 },
  gtulips: { name: 'แท่นทิวลิป', icon: '🌷', price: 1200, comfort: 0, cat: 'garden', spr: 'o_tulips', multi: 1, solid: 1 },
  gfbox: { name: 'กล่องดอกไม้', icon: '🌸', price: 900, comfort: 0, cat: 'garden', spr: 'flowerbox', multi: 1, solid: 1 },
  gpot: { name: 'กระถางดอกไม้', icon: '🌼', price: 400, comfort: 0, cat: 'garden', spr: 'o_potflower', multi: 1 },
  ggrass: { name: 'กอหญ้า', icon: '🌾', price: 200, comfort: 0, cat: 'garden', spr: 'o_grass', multi: 1 },
  gfount: { name: 'น้ำพุใหญ่สามชั้น', icon: '⛲', price: 25000, comfort: 0, cat: 'garden', spr: 'o_fountain', multi: 1, solid: 1 },
  gfount2: { name: 'น้ำพุกลม', icon: '⛲', price: 15000, comfort: 0, cat: 'garden', spr: 'o_fountain2', multi: 1, solid: 1 },
  gfount3: { name: 'น้ำพุเล็ก', icon: '⛲', price: 8000, comfort: 0, cat: 'garden', spr: 'o_fountain3', multi: 1, solid: 1 },
  gpond: { name: 'บ่อปลา', icon: '🐟', price: 12000, comfort: 0, cat: 'garden', spr: 'pond', multi: 1, solid: 1 },
  gwell: { name: 'บ่อน้ำ', icon: '🪣', price: 6000, comfort: 0, cat: 'garden', spr: 'well', multi: 1, solid: 1, sw: 0.9 },
  gbench: { name: 'ม้านั่งไม้', icon: '🪑', price: 2500, comfort: 0, cat: 'garden', spr: 'o_bench', multi: 1, solid: 1 },
  gsbench: { name: 'ม้านั่งหิน', icon: '🪑', price: 2500, comfort: 0, cat: 'garden', spr: 'o_stonebench', multi: 1, solid: 1 },
  gparasol: { name: 'โต๊ะร่มสนาม', icon: '⛱️', price: 4000, comfort: 0, cat: 'garden', spr: 'o_parasol', multi: 1, solid: 1, sw: 0.6 },
  gwtable: { name: 'โต๊ะไม้กลม', icon: '🪵', price: 2000, comfort: 0, cat: 'garden', spr: 'o_woodtable', multi: 1, solid: 1 },
  glamp: { name: 'เสาไฟสวน', icon: '💡', price: 2500, comfort: 0, cat: 'garden', spr: 'o_lamp', multi: 1, solid: 1, sw: 0.4 },
  glampb: { name: 'โคมไฟหัวกลม', icon: '💡', price: 2000, comfort: 0, cat: 'garden', spr: 'o_lampball', multi: 1, solid: 1, sw: 0.4 },
  glantern: { name: 'ตะเกียงประดับ', icon: '🏮', price: 1800, comfort: 0, cat: 'garden', spr: 'o_lantern', multi: 1 },
  garch: { name: 'ซุ้มกุหลาบ', icon: '🌹', price: 6000, comfort: 0, cat: 'garden', spr: 'o_rosearch', multi: 1 },
  gpergola: { name: 'ซุ้มไม้เลื้อย', icon: '🌿', price: 7000, comfort: 0, cat: 'garden', spr: 'o_pergola', multi: 1 },
  gslide: { name: 'สไลเดอร์เด็กเล่น', icon: '🛝', price: 9000, comfort: 0, cat: 'garden', spr: 'o_slide', multi: 1, solid: 1 },
  gbird: { name: 'รูปปั้นนก', icon: '🕊️', price: 3500, comfort: 0, cat: 'garden', spr: 'o_birdstatue', multi: 1, solid: 1 },
  gcat: { name: 'รูปปั้นแมว', icon: '🐈', price: 3500, comfort: 0, cat: 'garden', spr: 'o_catstatue', multi: 1, solid: 1 },
  ggnome: { name: 'ตุ๊กตาคนแคระ', icon: '🧙', price: 600, comfort: 0, cat: 'garden', spr: 'gnome', multi: 1 },
  gfcart: { name: 'รถเข็นดอกไม้', icon: '🛒', price: 6000, comfort: 0, cat: 'garden', spr: 'o_flowercart', multi: 1, solid: 1 },
  ghay: { name: 'ฟางมัด', icon: '🌾', price: 500, comfort: 0, cat: 'garden', spr: 'hay', multi: 1, solid: 1 },
  gtap: { name: 'ก๊อกน้ำสนาม', icon: '🚰', price: 800, comfort: 0, cat: 'garden', spr: 'o_tap', multi: 1, solid: 1 },
  gmailbox: { name: 'ตู้จดหมาย', icon: '📫', price: 800, comfort: 0, cat: 'garden', spr: 'o_mailbox', multi: 1, solid: 1 },
  gstump: { name: 'ตอไม้', icon: '🪵', price: 400, comfort: 0, cat: 'garden', spr: 'stump', multi: 1, solid: 1 },
  grock: { name: 'ก้อนหิน', icon: '🪨', price: 300, comfort: 0, cat: 'garden', spr: 'rock', multi: 1, solid: 1 },
  // room partitions (pixel_walls sheet): buy as many as you like and build your own rooms; walls and screens block the way, doors and curtains let you through
  wpink: { name: 'ผนังสีชมพู', icon: '🧱', price: 1200, comfort: 0, cat: 'wall', spr: 'pw_pink', multi: 1, solid: 1 },
  wcream: { name: 'ผนังสีครีม', icon: '🧱', price: 1200, comfort: 0, cat: 'wall', spr: 'pw_cream', multi: 1, solid: 1 },
  wblue: { name: 'ผนังสีฟ้าเทา', icon: '🧱', price: 1200, comfort: 0, cat: 'wall', spr: 'pw_blue', multi: 1, solid: 1 },
  wgrey: { name: 'ผนังสีเทา', icon: '🧱', price: 1200, comfort: 0, cat: 'wall', spr: 'pw_grey', multi: 1, solid: 1 },
  wwood: { name: 'ผนังไม้ระแนง', icon: '🪵', price: 1800, comfort: 0, cat: 'wall', spr: 'pw_wood', multi: 1, solid: 1 },
  wcornerl: { name: 'มุมผนังชมพู (ซ้าย)', icon: '📐', price: 1400, comfort: 0, cat: 'wall', spr: 'pw_corner_l', multi: 1, solid: 1 },
  wcornerr: { name: 'มุมผนังชมพู (ขวา)', icon: '📐', price: 1400, comfort: 0, cat: 'wall', spr: 'pw_corner_r', multi: 1, solid: 1 },
  wpillar: { name: 'เสาผนังชมพู', icon: '🏛️', price: 600, comfort: 0, cat: 'wall', spr: 'pw_pillar', multi: 1, solid: 1 },
  wwin: { name: 'ผนังมีหน้าต่าง', icon: '🪟', price: 2500, comfort: 0, cat: 'wall', spr: 'pw_win_pink', multi: 1, solid: 1 },
  wpic: { name: 'ผนังครีมแขวนภาพ', icon: '🖼️', price: 2200, comfort: 0, cat: 'wall', spr: 'pw_pic', multi: 1, solid: 1 },
  wshelf: { name: 'ผนังครีมมีชั้นวาง', icon: '🧱', price: 2200, comfort: 0, cat: 'wall', spr: 'pw_shelf', multi: 1, solid: 1 },
  wdoor: { name: 'ประตูไม้', icon: '🚪', price: 2000, comfort: 0, cat: 'wall', spr: 'pw_door_wood', multi: 1 },
  wdoorg: { name: 'ประตูกระจก', icon: '🚪', price: 3000, comfort: 0, cat: 'wall', spr: 'pw_door_glass', multi: 1 },
  wdoorway: { name: 'วงกบประตู (ช่องทางเดิน)', icon: '🚪', price: 900, comfort: 0, cat: 'wall', spr: 'pw_doorway', multi: 1 },
  wdoorl: { name: 'ประตูบานเกล็ด', icon: '🚪', price: 2200, comfort: 0, cat: 'wall', spr: 'pw_door_louver', multi: 1 },
  wrail: { name: 'ราวกั้นไม้', icon: '🪵', price: 1600, comfort: 0, cat: 'wall', spr: 'pw_railing', multi: 1, solid: 1 },
  wglass: { name: 'ฉากกั้นกระจก', icon: '🪟', price: 3500, comfort: 0, cat: 'wall', spr: 'pw_glass', multi: 1, solid: 1 },
  wlowg: { name: 'ผนังเตี้ยสีเทา', icon: '🧱', price: 1000, comfort: 0, cat: 'wall', spr: 'pw_low_grey', multi: 1, solid: 1 },
  wlowc: { name: 'ผนังเตี้ยสีครีม', icon: '🧱', price: 1000, comfort: 0, cat: 'wall', spr: 'pw_low_cream', multi: 1, solid: 1 },
  wsliding: { name: 'ประตูบานเลื่อนไม้', icon: '🚪', price: 4500, comfort: 0, cat: 'wall', spr: 'pw_sliding', multi: 1, solid: 1 },
  wcurtain: { name: 'ม่านกั้นห้อง', icon: '🎐', price: 1500, comfort: 0, cat: 'wall', spr: 'pw_curtain', multi: 1 },
  wshoji: { name: 'ฉากไม้ฉลุสามบาน', icon: '🏯', price: 4000, comfort: 0, cat: 'wall', spr: 'pw_shoji', multi: 1, solid: 1 },
  wshelfdiv: { name: 'ชั้นวางกั้นห้อง', icon: '🗄️', price: 2800, comfort: 0, cat: 'wall', spr: 'pw_shelfdiv', multi: 1, solid: 1 },
  whalf: { name: 'ฉากกั้นไม้ครึ่งตัว', icon: '🪵', price: 2000, comfort: 0, cat: 'wall', spr: 'pw_halfwall', multi: 1, solid: 1 },
  wlamp: { name: 'โคมไฟติดผนัง', icon: '💡', price: 1200, comfort: 0, cat: 'wall', spr: 'pw_lamp', multi: 1 },
  whooks: { name: 'ราวแขวนติดผนัง', icon: '🧥', price: 700, comfort: 0, cat: 'wall', spr: 'pw_hooks', multi: 1 },
  wmirror: { name: 'กระจกเงาติดผนัง', icon: '🪞', price: 1500, comfort: 0, cat: 'wall', spr: 'pw_mirror', multi: 1 },
  // vertical (north-south) partitions: a 3-tile wall seen from above (tools/make_vwalls.py); vwall = its length, blocking all along it
  vwpink: { name: 'ผนังสีชมพู (แนวตั้ง)', icon: '🧱', price: 1200, comfort: 0, cat: 'wall', spr: 'pv_pink', multi: 1, solid: 1, vwall: 3, sw: .4 },
  vwcream: { name: 'ผนังสีครีม (แนวตั้ง)', icon: '🧱', price: 1200, comfort: 0, cat: 'wall', spr: 'pv_cream', multi: 1, solid: 1, vwall: 3, sw: .4 },
  vwblue: { name: 'ผนังสีฟ้าเทา (แนวตั้ง)', icon: '🧱', price: 1200, comfort: 0, cat: 'wall', spr: 'pv_blue', multi: 1, solid: 1, vwall: 3, sw: .4 },
  vwgrey: { name: 'ผนังสีเทา (แนวตั้ง)', icon: '🧱', price: 1200, comfort: 0, cat: 'wall', spr: 'pv_grey', multi: 1, solid: 1, vwall: 3, sw: .4 },
  vwwood: { name: 'ผนังไม้ระแนง (แนวตั้ง)', icon: '🪵', price: 1800, comfort: 0, cat: 'wall', spr: 'pv_wood', multi: 1, solid: 1, vwall: 3, sw: .4 },
  vwrail: { name: 'ราวกั้นไม้ (แนวตั้ง)', icon: '🪵', price: 1600, comfort: 0, cat: 'wall', spr: 'pv_rail', multi: 1, solid: 1, vwall: 3, sw: .4 },
  vwglass: { name: 'ฉากกั้นกระจก (แนวตั้ง)', icon: '🪟', price: 3500, comfort: 0, cat: 'wall', spr: 'pv_glass', multi: 1, solid: 1, vwall: 3, sw: .4 },
  // garden & outdoor pieces (pixel_outdoor sheet)
  xofount: { name: 'น้ำพุหินเล็ก', icon: '⛲', price: 18000, comfort: 2, cat: 'deco', spr: 'o_fountain3' },
  xopalm: { name: 'ปาล์มกระถางใหญ่', icon: '🌴', price: 5500, comfort: 1, cat: 'deco', spr: 'o_potpalm' },
  xotree: { name: 'ต้นไม้ทรงพุ่มกระถางสูง', icon: '🌳', price: 6000, comfort: 1, cat: 'deco', spr: 'o_pottree' },
  xotopi: { name: 'ไม้ดัดทรงกลม', icon: '🌳', price: 3800, comfort: 1, cat: 'deco', spr: 'o_topiary' },
  xotulip: { name: 'แท่นทิวลิป', icon: '🌷', price: 3200, comfort: 1, cat: 'deco', spr: 'o_tulips' },
  xoroses: { name: 'กระถางกุหลาบหิน', icon: '🌹', price: 4200, comfort: 1, cat: 'deco', spr: 'o_roses' },
  xopot: { name: 'กระถางดอกไม้ดินเผา', icon: '🌼', price: 900, comfort: 0, cat: 'deco', spr: 'o_potflower' },
  xocactus: { name: 'แคคตัสกระถาง', icon: '🌵', price: 800, comfort: 0, cat: 'deco', spr: 'o_cactus' },
  xobowl: { name: 'กระถางหินทรงชาม', icon: '🪴', price: 1500, comfort: 0, cat: 'deco', spr: 'o_bowlpot' },
  xolantern: { name: 'โคมตะเกียงไม้ประดับ', icon: '🏮', price: 4500, comfort: 1, cat: 'deco', spr: 'o_lantern' },
  xocat: { name: 'รูปปั้นแมว', icon: '🐈', price: 7000, comfort: 1, cat: 'deco', spr: 'o_catstatue' },
  xobird: { name: 'รูปปั้นนกพิราบ', icon: '🕊️', price: 7000, comfort: 1, cat: 'deco', spr: 'o_birdstatue' },
  xoplanter: { name: 'กระบะดอกไม้ขาว', icon: '💐', price: 2800, comfort: 1, cat: 'deco', spr: 'o_planter' },
  xohedge: { name: 'พุ่มไม้สี่เหลี่ยม', icon: '🟩', price: 2500, comfort: 0, cat: 'deco', spr: 'o_hedgecube' },
  xotable: { name: 'โต๊ะไม้กลมสนาม', icon: '🪵', price: 3000, comfort: 1, cat: 'deco', spr: 'o_woodtable' },
  xobench: { name: 'ม้านั่งไม้ทาสี', icon: '🪑', price: 4000, comfort: 1, cat: 'deco', spr: 'o_bench' },
  xoslide: { name: 'สไลเดอร์เด็กเล่น', icon: '🛝', price: 25000, comfort: 2, cat: 'fun', spr: 'o_slide' },
  xoarch: { name: 'ซุ้มกุหลาบ', icon: '🌹', price: 22000, comfort: 2, cat: 'deco', spr: 'o_rosearch' },
  xeasel: { name: 'กระดานขาตั้ง', icon: '🖼️', price: 3000, comfort: 0, cat: 'deco', spr: 'x_easel' },
  xarcade: { name: 'ตู้เกมอาเขต', icon: '🕹️', price: 35000, comfort: 3, cat: 'fun', spr: 'x_arcade' },
  xpool: { name: 'โต๊ะพูล', icon: '🎱', price: 60000, comfort: 4, cat: 'fun', spr: 'x_pool' },
  xdart: { name: 'กระดานปาเป้า', icon: '🎯', price: 2500, comfort: 1, cat: 'fun', spr: 'x_dart' },
  xupiano: { name: 'เปียโนตั้งพื้น', icon: '🎹', price: 45000, comfort: 4, cat: 'fun', spr: 'x_piano' },
  xtreadmill: { name: 'ลู่วิ่งไฟฟ้า', icon: '🏃', price: 18000, comfort: 2, cat: 'fun', spr: 'x_treadmill' },
  xebike: { name: 'จักรยานออกกำลัง', icon: '🚲', price: 12000, comfort: 1, cat: 'fun', spr: 'x_ebike' },
  xwbench: { name: 'ม้านั่งยกน้ำหนัก', icon: '🏋️', price: 6000, comfort: 1, cat: 'fun', spr: 'x_wbench' },
  xyoga: { name: 'เสื่อโยคะ', icon: '🧘', price: 800, comfort: 0, cat: 'fun', spr: 'x_yoga' },
  xvending: { name: 'ตู้กดน้ำ', icon: '🥫', price: 25000, comfort: 1, cat: 'fun', spr: 'x_vending' },
  xphonebooth: { name: 'ตู้โทรศัพท์วินเทจ', icon: '☎️', price: 30000, comfort: 1, cat: 'fun', spr: 'x_phonebooth' },
  xmoto: { name: 'มอเตอร์ไซค์โชว์', icon: '🏍️', price: 80000, comfort: 2, cat: 'fun', spr: 'x_moto' },
  // 🔨 craft-only pieces (never sold in a shop; made at the workshop). Art: tools/sheets/craft_furn.jpg via tools/add_craft_furn.py
  cr_rocker:  { name: 'เก้าอี้โยกไม้แกะสลัก', icon: '🪑', price: 0, comfort: 3, cat: 'fun', spr: 'xc_rocker', craft: 1 },
  cr_quilt:   { name: 'ผ้าห่มปะชุนลายเมือง', icon: '🧵', price: 0, comfort: 2, cat: 'fun', spr: 'xc_quilt', craft: 1 },
  cr_shelf:   { name: 'ชั้นโชว์เปลือกหอย', icon: '🐚', price: 0, comfort: 3, cat: 'fun', spr: 'xc_shelf', craft: 1 },
  cr_bonsai:  { name: 'บอนไซคริสตัล', icon: '🌳', price: 0, comfort: 4, cat: 'garden', spr: 'xc_bonsai', craft: 1 },
  cr_tank:    { name: 'ตู้ปลามุกคริสตัล', icon: '🐠', price: 0, comfort: 5, cat: 'fun', spr: 'xc_tank', craft: 1 },
  cr_box:     { name: 'กล่องเก็บของไม้', icon: '📦', price: 0, comfort: 0, cat: 'basic', spr: 'x_chest', craft: 1 },
  cr_cushion: { name: 'เบาะรองนั่งผ้าฝ้าย', icon: '🟦', price: 0, comfort: 1, cat: 'fun', spr: 'xl_cushion', craft: 1 },
  cr_stool:   { name: 'สตูลบุนวม', icon: '🪑', price: 0, comfort: 1, cat: 'fun', spr: 'xl_stool', craft: 1 },
  cr_rtable:  { name: 'โต๊ะกลมคลุมผ้า', icon: '🔵', price: 0, comfort: 2, cat: 'fun', spr: 'xl_roundtable', craft: 1 },
  cr_gchair:  { name: 'เก้าอี้บุผ้ากำมะหยี่เขียว', icon: '🪑', price: 0, comfort: 2, cat: 'fun', spr: 'xl_greenchair', craft: 1 },
  cr_woodart: { name: 'ภาพไม้ลายคลื่น', icon: '🖼️', price: 0, comfort: 2, cat: 'fun', spr: 'xl_woodart', craft: 1 },
  cr_stable:  { name: 'โต๊ะไม้ระแนง', icon: '🪵', price: 0, comfort: 2, cat: 'fun', spr: 'xl_sidetable', craft: 1 },
  cr_curtain: { name: 'ตู้ม่านลายดาว', icon: '🌌', price: 0, comfort: 3, cat: 'fun', spr: 'xl_curtain', craft: 1 },
  cr_cabinet: { name: 'ตู้ไม้ลายวงกลม', icon: '🗄️', price: 0, comfort: 3, cat: 'fun', spr: 'xl_cabinet', craft: 1 },
  cr_redarm:  { name: 'โซฟาเบาะลายแดง', icon: '🛋️', price: 0, comfort: 4, cat: 'fun', spr: 'xl_redarm', craft: 1 },
  cr_arch:    { name: 'ซุ้มประตูเพชรเรืองแสง', icon: '✨', price: 0, comfort: 6, cat: 'garden', spr: 'xc_arch', craft: 1, glow: '#7ff5ff' },
  // 👑 one-of-a-kind pieces sold only in the weekly auction (one owner in the whole town); craft: 1 keeps them out of every shop
  // 🗝️ treasure-cave coin shop (🪙 ancient coins, not baht): one of each
  dg_trophy:  { name: 'รูปปั้นมังกรทองคำ', icon: '🐉', price: 0, comfort: 7, cat: 'basic', spr: 'xd_trophy', craft: 1, dgc: 12, glow: '#ffd23f' },
  dg_chest:   { name: 'หีบสมบัติโบราณ', icon: '💰', price: 0, comfort: 5, cat: 'basic', spr: 'xd_chest', craft: 1, dgc: 8 },
  dg_crystal: { name: 'กระจุกคริสตัลเรืองแสง', icon: '💠', price: 0, comfort: 6, cat: 'basic', spr: 'xd_crystal', craft: 1, dgc: 10, glow: '#7fd8ff' },
  dg_sword:   { name: 'ดาบในศิลา', icon: '🗡️', price: 0, comfort: 6, cat: 'garden', spr: 'xd_sword', craft: 1, dgc: 10 },
  dg_map:     { name: 'แผนที่สมบัติใส่กรอบ', icon: '🗺️', price: 0, comfort: 4, cat: 'basic', spr: 'xd_map', craft: 1, dgc: 5 },
  dg_lantern: { name: 'ตะเกียงเหล็กในถ้ำ', icon: '🏮', price: 0, comfort: 4, cat: 'basic', spr: 'xd_lantern', craft: 1, dgc: 5, glow: '#ffb347' },
  // 🔱 with the first catch of each หิมพานต์ fish (server/rarefish.js): the fish itself on a pedestal. Art: tools/cut_fish_statues.py
  st_elephant: { name: 'รูปปั้นกุญชรวารี', icon: '🐘', price: 0, comfort: 7, cat: 'basic', spr: 'st_elephant', craft: 1, him: 1, glow: '#8fd0ff' },
  st_horse:    { name: 'รูปปั้นสินธพนที', icon: '🐴', price: 0, comfort: 7, cat: 'basic', spr: 'st_horse', craft: 1, him: 1, glow: '#8ff0ff' },
  st_lion:     { name: 'รูปปั้นราชสีห์วารี', icon: '🦁', price: 0, comfort: 7, cat: 'basic', spr: 'st_lion', craft: 1, him: 1, glow: '#ffd23f' },
  st_machanu:  { name: 'รูปปั้นมัจฉานุ', icon: '🐒', price: 0, comfort: 7, cat: 'basic', spr: 'st_machanu', craft: 1, him: 1, glow: '#9dff9a' },
  st_swan:     { name: 'รูปปั้นเหมวาริน', icon: '🦢', price: 0, comfort: 7, cat: 'basic', spr: 'st_swan', craft: 1, him: 1, glow: '#ffe08a' },
  st_anon:     { name: 'รูปปั้นปลาอานนท์', icon: '🐋', price: 0, comfort: 7, cat: 'basic', spr: 'st_anon', craft: 1, him: 1, glow: '#b9a2ff' },
  auc_arch:   { name: 'ซุ้มประตูทองคำราชันย์ 👑', icon: '👑', price: 0, comfort: 8, cat: 'garden', spr: 'xa_arch', craft: 1, auc: 1, glow: '#ffd23f' },
  auc_bonsai: { name: 'บอนไซคริสตัลซากุระ 👑', icon: '👑', price: 0, comfort: 7, cat: 'garden', spr: 'xa_bonsai', craft: 1, auc: 1, glow: '#ff8ad8' },
  auc_tank:   { name: 'ตู้ปลาทองคำแท้ 👑', icon: '👑', price: 0, comfort: 8, cat: 'fun', spr: 'xa_tank', craft: 1, auc: 1, glow: '#ffd23f' },
  auc_piano:  { name: 'เปียโนแกรนด์แสงจันทร์ 👑', icon: '👑', price: 0, comfort: 8, cat: 'fun', spr: 'xa_piano', craft: 1, auc: 1, glow: '#cfd8ff' },
  auc_rocker: { name: 'เก้าอี้โยกบัลลังก์ทอง 👑', icon: '👑', price: 0, comfort: 7, cat: 'fun', spr: 'xa_rocker', craft: 1, auc: 1, glow: '#ffb300' },
  auc_lamp:   { name: 'เสาไฟดาวตก 👑', icon: '👑', price: 0, comfort: 6, cat: 'garden', spr: 'xa_lamp', craft: 1, auc: 1, glow: '#7ff5ff' },
  // 🎄 December craft-only pieces. Art: tools/sheets/xmas_furn.jpg via tools/add_sheet_furn.py xmas
  xm_tree:    { name: 'ต้นคริสต์มาสประกายหิมะ 🎄', icon: '🎄', price: 0, comfort: 4, cat: 'fun', spr: 'xx_tree', craft: 1 },
  xm_snowman: { name: 'ตุ๊กตาหิมะใส่หมวก ⛄', icon: '⛄', price: 0, comfort: 3, cat: 'garden', spr: 'xx_snowman', craft: 1 },
  xm_wreath:  { name: 'พวงหรีดระฆังทอง 🔔', icon: '🔔', price: 0, comfort: 3, cat: 'fun', spr: 'xx_wreath', craft: 1 },
  xm_sleigh:  { name: 'เลื่อนซานต้ากองของขวัญ 🛷', icon: '🛷', price: 0, comfort: 5, cat: 'garden', spr: 'xx_sleigh', craft: 1 },
  xm_candy:   { name: 'แท่งลูกกวาดยักษ์คู่ 🍭', icon: '🍭', price: 0, comfort: 3, cat: 'garden', spr: 'xx_candy', craft: 1 },
  xm_globe:   { name: 'ลูกแก้วหิมะยักษ์ ✨', icon: '🔮', price: 0, comfort: 6, cat: 'fun', spr: 'xx_globe', craft: 1, glow: '#bfe8ff' },
  // 🛋️ shop sets 2026-11-23 (art: tools/sheets/*_furn.jpg via tools/add_sheet_furn.py): beach · Japanese · bathroom · kitchen
  bhammock: { name: 'เปลญวนไม้ลอยน้ำ', icon: '🏖️', price: 6500, comfort: 2, cat: 'garden', spr: 'xb_hammock', multi: 1, solid: 1, sw: 1.8 },
  bwheel:   { name: 'พวงมาลัยเรือโบราณ', icon: '☸️', price: 2500, comfort: 1, cat: 'deco', spr: 'xb_wheel' },
  blight:   { name: 'โคมไฟประภาคาร', icon: '🗼', price: 3800, comfort: 1, cat: 'live', spr: 'xb_lighthouse' },
  bchest:   { name: 'หีบสมบัติเปลือกหอย', icon: '🐚', price: 4500, comfort: 1, cat: 'bed', spr: 'xb_chest' },
  brug:     { name: 'พรมเปลือกหอยถักมือ', icon: '🐚', price: 2200, comfort: 1, cat: 'live', spr: 'xb_rug' },
  bfount:   { name: 'น้ำพุนางเงือก', icon: '🧜', price: 18000, comfort: 2, cat: 'garden', spr: 'xb_fountain', multi: 1, solid: 1, sw: 1.3 },
  jkotatsu: { name: 'โต๊ะโคทัตสึ', icon: '🍊', price: 5500, comfort: 2, cat: 'live', spr: 'xj_kotatsu' },
  jshoji:   { name: 'ฉากโชจิลายซากุระ', icon: '🌸', price: 3200, comfort: 1, cat: 'deco', spr: 'xj_shoji' },
  jlantern: { name: 'โคมหินญี่ปุ่น', icon: '🏮', price: 2800, comfort: 1, cat: 'garden', spr: 'xj_lantern', multi: 1, solid: 1, sw: 0.6 },
  jpond:    { name: 'บ่อปลาคาร์ป', icon: '🎏', price: 12000, comfort: 2, cat: 'garden', spr: 'xj_pond', multi: 1, solid: 1, sw: 1.7 },
  jtea:     { name: 'ชุดน้ำชาญี่ปุ่น', icon: '🍵', price: 1800, comfort: 1, cat: 'kitchen', spr: 'xj_tea' },
  jtorii:   { name: 'ประตูโทริอิ', icon: '⛩️', price: 25000, comfort: 2, cat: 'garden', spr: 'xj_torii', multi: 1 },
  rtub:     { name: 'อ่างอาบน้ำขาสิงห์', icon: '🛁', price: 7500, comfort: 2, cat: 'bath', spr: 'xr_tub' },
  rtoilet:  { name: 'ชักโครกฝาไม้', icon: '🚽', price: 1500, comfort: 0, cat: 'bath', spr: 'xr_toilet' },
  rsink:    { name: 'อ่างล้างหน้าพร้อมกระจก', icon: '🪞', price: 3000, comfort: 1, cat: 'bath', spr: 'xr_sink' },
  rshower:  { name: 'ห้องอาบน้ำฝักบัวกระจก', icon: '🚿', price: 6000, comfort: 1, cat: 'bath', spr: 'xr_shower' },
  rtowel:   { name: 'ราวผ้าเช็ดตัว', icon: '🧺', price: 900, comfort: 0, cat: 'bath', spr: 'xr_towel' },
  rmat:     { name: 'พรมเช็ดเท้ากับกระถางต้นไม้', icon: '🪴', price: 1200, comfort: 1, cat: 'bath', spr: 'xr_mat' },
  kstove:   { name: 'เตาแก๊สพร้อมเตาอบ', icon: '🍳', price: 5000, comfort: 1, cat: 'kitchen', spr: 'xk_stove' },
  kfridge:  { name: 'ตู้เย็นสองประตู', icon: '🧊', price: 6500, comfort: 1, cat: 'kitchen', spr: 'xk_fridge' },
  kcounter: { name: 'เคาน์เตอร์เตรียมอาหาร', icon: '🔪', price: 3500, comfort: 1, cat: 'kitchen', spr: 'xk_counter' },
  kisland:  { name: 'เกาะครัวพร้อมเก้าอี้', icon: '🪑', price: 7000, comfort: 1, cat: 'kitchen', spr: 'xk_island' },
  kshelf:   { name: 'ชั้นเครื่องเทศแขวนกระทะ', icon: '🧂', price: 1500, comfort: 0, cat: 'kitchen', spr: 'xk_shelf' },
  krice:    { name: 'ตู้วางหม้อหุงข้าวกาต้มน้ำ', icon: '🍚', price: 2500, comfort: 1, cat: 'kitchen', spr: 'xk_rice' },
  // 🛋️ living-room set 2026-11-30 (tools/sheets/living_furn.jpg via tools/add_living_furn.py). 🔄 = has side/back views, turns 4 ways
  lsofa:    { name: 'โซฟากำมะหยี่ฟ้า 🔄', icon: '🛋️', price: 38000, comfort: 3, cat: 'live', spr: 'xl_sofa', rot: ['xl_sofa', 'xl_sofa_s', 'xl_sofa_b'] },
  larm:     { name: 'อาร์มแชร์กำมะหยี่ฟ้า 🔄', icon: '💺', price: 22000, comfort: 2, cat: 'live', spr: 'xl_arm', rot: ['xl_arm', 'xl_arm_s', 'xl_arm_b'] },
  lchair:   { name: 'เก้าอี้ไม้ซี่ 🔄', icon: '🪑', price: 9000, comfort: 1, cat: 'live', spr: 'xl_chair', rot: ['xl_chair', 'xl_chair_s', 'xl_chair_b'] },
  ltable:   { name: 'โต๊ะอาหารไม้ยาว 🔄', icon: '🍽️', price: 45000, comfort: 2, cat: 'kitchen', spr: 'xl_table', rot: ['xl_table', 'xl_table_s'] },
  lconsole: { name: 'ตู้คอนโซลไม้สัก 🔄', icon: '🗄️', price: 26000, comfort: 2, cat: 'live', spr: 'xl_console', rot: ['xl_console', 'xl_console_s'] },
  ldresser: { name: 'ตู้ลิ้นชักไม้ 🔄', icon: '🗃️', price: 18000, comfort: 1, cat: 'bed', spr: 'xl_dresser', rot: ['xl_dresser', 'xl_dresser_s'] },
  lbench:   { name: 'ม้านั่งพนักซี่ 🔄', icon: '🪑', price: 12000, comfort: 1, cat: 'live', spr: 'xl_bench', rot: ['xl_bench', 'xl_bench_s'] },
  lnight:   { name: 'ตู้ข้างเตียง 🔄', icon: '🛏️', price: 8000, comfort: 1, cat: 'bed', spr: 'xl_night', rot: ['xl_night', 'xl_night_s'] },
  lhutch:   { name: 'ตู้โชว์ไม้แกะลาย', icon: '🏺', price: 25000, comfort: 2, cat: 'live', spr: 'xl_hutch' },
  lsofab:   { name: 'โซฟาฟ้าสามที่นั่ง', icon: '🛋️', price: 16000, comfort: 2, cat: 'live', spr: 'xl_sofab' },
  lsofao:   { name: 'โซฟาเบาะส้ม', icon: '🛋️', price: 16000, comfort: 2, cat: 'live', spr: 'xl_sofao' },
  lshelf:   { name: 'ชั้นหนังสือไม้', icon: '📚', price: 9000, comfort: 1, cat: 'live', spr: 'xl_shelf' },
  lpaint:   { name: 'ภาพวาดคืนพระจันทร์', icon: '🖼️', price: 6000, comfort: 1, cat: 'deco', spr: 'xl_paint' },
  lruggr:   { name: 'พรมเขียวลายโบราณ', icon: '🟩', price: 4500, comfort: 1, cat: 'live', spr: 'xl_rugg' },
  lrugrd:   { name: 'พรมแดงลายโบราณ', icon: '🟥', price: 4500, comfort: 1, cat: 'live', spr: 'xl_rugr' },
  lrugor:   { name: 'พรมกลมสีส้ม', icon: '🟠', price: 5000, comfort: 1, cat: 'live', spr: 'xl_rugo' },
  llampb:   { name: 'โคมไฟตั้งพื้นฟ้า', icon: '💡', price: 3500, comfort: 1, cat: 'live', spr: 'xl_lampb' },
  llampy:   { name: 'โคมไฟตั้งพื้นเหลือง', icon: '💡', price: 3500, comfort: 1, cat: 'live', spr: 'xl_lampy' },
  lplant:   { name: 'ต้นไม้กระถางดำ', icon: '🪴', price: 1500, comfort: 1, cat: 'deco', spr: 'xl_plant' },
  lfern:    { name: 'ต้นไม้ใบเขียวสด', icon: '🌿', price: 1500, comfort: 1, cat: 'deco', spr: 'xl_fern' },
  // 🛋️ 4-view set 2026-12-04 (tools/sheets/f4 via tools/add_furn4.py): 80 pieces, all turn 4 ways (rugs 2)
  f4jkot: { name: 'โต๊ะโคทัตสึผ้าลายส้ม 🔄', icon: '🍊', price: 6500, comfort: 2, cat: 'live', spr: 'xf_jkot', rot: ['xf_jkot', 'xf_jkot_s', 'xf_jkot_b'] },
  f4jscr: { name: 'ฉากกั้นห้องบานพับญี่ปุ่น 🔄', icon: '🪟', price: 4200, comfort: 1, cat: 'deco', spr: 'xf_jscr', rot: ['xf_jscr', 'xf_jscr_s', 'xf_jscr_b'] },
  f4jtab: { name: 'โต๊ะกลมเตี้ยพร้อมเบาะรองนั่ง 🔄', icon: '🍵', price: 5500, comfort: 2, cat: 'live', spr: 'xf_jtab', rot: ['xf_jtab', 'xf_jtab_s', 'xf_jtab_b'] },
  f4jkat: { name: 'ที่วางดาบคาตานะ 🔄', icon: '⚔️', price: 8000, comfort: 1, cat: 'deco', spr: 'xf_jkat', rot: ['xf_jkat', 'xf_jkat_s', 'xf_jkat_b'] },
  f4wcau: { name: 'หม้อต้มยาแม่มด 🔄', icon: '🧪', price: 9000, comfort: 1, cat: 'fun', spr: 'xf_wcau', rot: ['xf_wcau', 'xf_wcau_s', 'xf_wcau_b'] },
  f4wdsk: { name: 'โต๊ะปรุงยาแม่มด 🔄', icon: '⚗️', price: 14000, comfort: 1, cat: 'fun', spr: 'xf_wdsk', rot: ['xf_wdsk', 'xf_wdsk_s', 'xf_wdsk_b'] },
  f4wcry: { name: 'ลูกแก้วคริสตัลบนแท่นหิน 🔄', icon: '🔮', price: 12000, comfort: 2, cat: 'fun', spr: 'xf_wcry', rot: ['xf_wcry', 'xf_wcry_s', 'xf_wcry_b'] },
  f4wtel: { name: 'กล้องโทรทรรศน์ทองเหลือง 🔄', icon: '🔭', price: 7500, comfort: 1, cat: 'fun', spr: 'xf_wtel', rot: ['xf_wtel', 'xf_wtel_s', 'xf_wtel_b'] },
  f4rthr: { name: 'บัลลังก์กำมะหยี่แดง 🔄', icon: '👑', price: 60000, comfort: 3, cat: 'live', spr: 'xf_rthr', rot: ['xf_rthr', 'xf_rthr_s', 'xf_rthr_b'] },
  f4rchs: { name: 'หีบสมบัติเต็มอัญมณี 🔄', icon: '💎', price: 30000, comfort: 1, cat: 'deco', spr: 'xf_rchs', rot: ['xf_rchs', 'xf_rchs_s', 'xf_rchs_b'] },
  f4rarm: { name: 'หุ่นเกราะอัศวิน 🔄', icon: '🛡️', price: 18000, comfort: 1, cat: 'deco', spr: 'xf_rarm', rot: ['xf_rarm', 'xf_rarm_s', 'xf_rarm_b'] },
  f4rcan: { name: 'เชิงเทียนทองห้าแขน 🔄', icon: '🕯️', price: 7000, comfort: 1, cat: 'live', spr: 'xf_rcan', rot: ['xf_rcan', 'xf_rcan_s', 'xf_rcan_b'] },
  f4qaqu: { name: 'ตู้ปลาทะเลพร้อมตู้ไม้ 🔄', icon: '🐠', price: 22000, comfort: 3, cat: 'live', spr: 'xf_qaqu', rot: ['xf_qaqu', 'xf_qaqu_s', 'xf_qaqu_b'] },
  f4qter: { name: 'ตู้เลี้ยงกบป่าฝน 🔄', icon: '🐸', price: 16000, comfort: 2, cat: 'live', spr: 'xf_qter', rot: ['xf_qter', 'xf_qter_s', 'xf_qter_b'] },
  f4qcat: { name: 'คอนโดแมวสูง 🔄', icon: '🐱', price: 9500, comfort: 2, cat: 'fun', spr: 'xf_qcat', rot: ['xf_qcat', 'xf_qcat_s', 'xf_qcat_b'] },
  f4qjuk: { name: 'ตู้เพลงจูคบ็อกซ์ 🔄', icon: '🎶', price: 28000, comfort: 2, cat: 'fun', spr: 'xf_qjuk', rot: ['xf_qjuk', 'xf_qjuk_s', 'xf_qjuk_b'] },
  f4urr: { name: 'พรมแดงลายเรขาคณิต 🔄', icon: '🟥', price: 5000, comfort: 1, cat: 'live', spr: 'xf_urr', rot: ['xf_urr', 'xf_urr_s'] },
  f4urg: { name: 'พรมเขียวขอบลายครีม 🔄', icon: '🟩', price: 5000, comfort: 1, cat: 'live', spr: 'xf_urg', rot: ['xf_urg', 'xf_urg_s'] },
  f4uro: { name: 'พรมรีสีส้มถัก 🔄', icon: '🟠', price: 4200, comfort: 1, cat: 'live', spr: 'xf_uro', rot: ['xf_uro', 'xf_uro_s'] },
  f4urb: { name: 'พรมกลมสีรุ้ง 🔄', icon: '🌈', price: 4800, comfort: 1, cat: 'live', spr: 'xf_urb', rot: ['xf_urb', 'xf_urb_s'] },
  f4acof: { name: 'เครื่องชงกาแฟ 🔄', icon: '☕', price: 3500, comfort: 1, cat: 'kitchen', spr: 'xf_acof', rot: ['xf_acof', 'xf_acof_s', 'xf_acof_b'] },
  f4atoa: { name: 'เครื่องปิ้งขนมปังสีมิ้นต์ 🔄', icon: '🍞', price: 2200, comfort: 1, cat: 'kitchen', spr: 'xf_atoa', rot: ['xf_atoa', 'xf_atoa_s', 'xf_atoa_b'] },
  f4amic: { name: 'ไมโครเวฟ 🔄', icon: '📟', price: 4000, comfort: 1, cat: 'kitchen', spr: 'xf_amic', rot: ['xf_amic', 'xf_amic_s', 'xf_amic_b'] },
  f4arec: { name: 'เครื่องเล่นแผ่นเสียง 🔄', icon: '📻', price: 9000, comfort: 2, cat: 'live', spr: 'xf_arec', rot: ['xf_arec', 'xf_arec_s', 'xf_arec_b'] },
  f4dsun: { name: 'แจกันลายครามดอกทานตะวัน 🔄', icon: '🌻', price: 3000, comfort: 1, cat: 'deco', spr: 'xf_dsun', rot: ['xf_dsun', 'xf_dsun_s', 'xf_dsun_b'] },
  f4dbok: { name: 'หนังสือกองพร้อมแว่นตา 🔄', icon: '📚', price: 1800, comfort: 1, cat: 'deco', spr: 'xf_dbok', rot: ['xf_dbok', 'xf_dbok_s', 'xf_dbok_b'] },
  f4dlam: { name: 'โคมไฟแบงเกอร์เขียว 🔄', icon: '💡', price: 3200, comfort: 1, cat: 'deco', spr: 'xf_dlam', rot: ['xf_dlam', 'xf_dlam_s', 'xf_dlam_b'] },
  f4dglo: { name: 'ลูกโลกขาตั้งทอง 🔄', icon: '🌍', price: 3800, comfort: 1, cat: 'deco', spr: 'xf_dglo', rot: ['xf_dglo', 'xf_dglo_s', 'xf_dglo_b'] },
  f4tbea: { name: 'ตุ๊กตาหมีผูกโบว์ 🔄', icon: '🧸', price: 2800, comfort: 1, cat: 'fun', spr: 'xf_tbea', rot: ['xf_tbea', 'xf_tbea_s', 'xf_tbea_b'] },
  f4tcat: { name: 'ตุ๊กตาแมวส้มอ้วน 🔄', icon: '🐈', price: 2800, comfort: 1, cat: 'fun', spr: 'xf_tcat', rot: ['xf_tcat', 'xf_tcat_s', 'xf_tcat_b'] },
  f4tche: { name: 'กระดานหมากรุก 🔄', icon: '♟️', price: 3500, comfort: 1, cat: 'fun', spr: 'xf_tche', rot: ['xf_tche', 'xf_tche_s', 'xf_tche_b'] },
  f4tsnes: { name: 'เครื่องเกมคอนโซลย้อนยุค 🔄', icon: '🎮', price: 6500, comfort: 1, cat: 'fun', spr: 'xf_tsnes', rot: ['xf_tsnes', 'xf_tsnes_s', 'xf_tsnes_b'] },
  f4ffru: { name: 'ชามผลไม้รวม 🔄', icon: '🍎', price: 1500, comfort: 1, cat: 'kitchen', spr: 'xf_ffru', rot: ['xf_ffru', 'xf_ffru_s', 'xf_ffru_b'] },
  f4fcak: { name: 'ตู้โชว์เค้กสตรอว์เบอร์รี 🔄', icon: '🍰', price: 4500, comfort: 1, cat: 'kitchen', spr: 'xf_fcak', rot: ['xf_fcak', 'xf_fcak_s', 'xf_fcak_b'] },
  f4ftea: { name: 'ชุดน้ำชาบนถาดไม้ 🔄', icon: '🫖', price: 2400, comfort: 1, cat: 'kitchen', spr: 'xf_ftea', rot: ['xf_ftea', 'xf_ftea_s', 'xf_ftea_b'] },
  f4fgui: { name: 'กีตาร์โปร่งพร้อมขาตั้ง 🔄', icon: '🎸', price: 5500, comfort: 1, cat: 'fun', spr: 'xf_fgui', rot: ['xf_fgui', 'xf_fgui_s', 'xf_fgui_b'] },
  f4sgre: { name: 'โซฟาเขียวมรกต 🔄', icon: '🛋️', price: 18000, comfort: 2, cat: 'live', spr: 'xf_sgre', rot: ['xf_sgre', 'xf_sgre_s', 'xf_sgre_b'] },
  f4sbro: { name: 'โซฟาหนังสีน้ำตาลส้ม 🔄', icon: '🛋️', price: 20000, comfort: 2, cat: 'live', spr: 'xf_sbro', rot: ['xf_sbro', 'xf_sbro_s', 'xf_sbro_b'] },
  f4scre: { name: 'โซฟาครีมพร้อมหมอนส้ม 🔄', icon: '🛋️', price: 16000, comfort: 2, cat: 'live', spr: 'xf_scre', rot: ['xf_scre', 'xf_scre_s', 'xf_scre_b'] },
  f4sbur: { name: 'โซฟาแดงเลือดหมูขอบทอง 🔄', icon: '🛋️', price: 32000, comfort: 3, cat: 'live', spr: 'xf_sbur', rot: ['xf_sbur', 'xf_sbur_s', 'xf_sbur_b'] },
  f4ayel: { name: 'อาร์มแชร์เหลืองมัสตาร์ด 🔄', icon: '💺', price: 8500, comfort: 2, cat: 'live', spr: 'xf_ayel', rot: ['xf_ayel', 'xf_ayel_s', 'xf_ayel_b'] },
  f4anav: { name: 'วิงแบ็กแชร์น้ำเงินเข้ม 🔄', icon: '💺', price: 12000, comfort: 2, cat: 'live', spr: 'xf_anav', rot: ['xf_anav', 'xf_anav_s', 'xf_anav_b'] },
  f4arat: { name: 'เก้าอี้หวายเบาะครีม 🔄', icon: '💺', price: 9000, comfort: 2, cat: 'live', spr: 'xf_arat', rot: ['xf_arat', 'xf_arat_s', 'xf_arat_b'] },
  f4apin: { name: 'อาร์มแชร์ชมพูกระดุม 🔄', icon: '💺', price: 8500, comfort: 2, cat: 'live', spr: 'xf_apin', rot: ['xf_apin', 'xf_apin_s', 'xf_apin_b'] },
  f4ppia: { name: 'เปียโนแกรนด์ดำ 🔄', icon: '🎹', price: 80000, comfort: 3, cat: 'live', spr: 'xf_ppia', rot: ['xf_ppia', 'xf_ppia_s', 'xf_ppia_b'] },
  f4pfir: { name: 'เตาผิงอิฐพร้อมนาฬิกา 🔄', icon: '🔥', price: 24000, comfort: 3, cat: 'live', spr: 'xf_pfir', rot: ['xf_pfir', 'xf_pfir_s', 'xf_pfir_b'] },
  f4pclo: { name: 'นาฬิกาตั้งพื้นไม้โบราณ 🔄', icon: '🕰️', price: 15000, comfort: 2, cat: 'live', spr: 'xf_pclo', rot: ['xf_pclo', 'xf_pclo_s', 'xf_pclo_b'] },
  f4pbar: { name: 'บาร์ลูกโลกไม้ใส่ไวน์ 🔄', icon: '🍷', price: 17000, comfort: 2, cat: 'live', spr: 'xf_pbar', rot: ['xf_pbar', 'xf_pbar_s', 'xf_pbar_b'] },
  f4tbn: { name: 'โต๊ะไม้ส้มทรงยาว 🔄', icon: '🪵', price: 6000, comfort: 1, cat: 'live', spr: 'xf_tbn', rot: ['xf_tbn', 'xf_tbn_s', 'xf_tbn_b'] },
  f4tgl: { name: 'โต๊ะกลางกระจกฟ้า 🔄', icon: '🔷', price: 8000, comfort: 1, cat: 'live', spr: 'xf_tgl', rot: ['xf_tgl', 'xf_tgl_s', 'xf_tgl_b'] },
  f4tsd: { name: 'โต๊ะข้างลิ้นชักไม้ 🔄', icon: '🗃️', price: 3800, comfort: 1, cat: 'live', spr: 'xf_tsd', rot: ['xf_tsd', 'xf_tsd_s', 'xf_tsd_b'] },
  f4tws: { name: 'โต๊ะข้างขาวพร้อมตะกร้าหวาย 🔄', icon: '🧺', price: 3800, comfort: 1, cat: 'live', spr: 'xf_tws', rot: ['xf_tws', 'xf_tws_s', 'xf_tws_b'] },
  f4vtv1: { name: 'ทีวีจอตู้ย้อนยุคพร้อมตู้ 🔄', icon: '📺', price: 11000, comfort: 2, cat: 'live', spr: 'xf_vtv1', rot: ['xf_vtv1', 'xf_vtv1_s', 'xf_vtv1_b'] },
  f4vtv2: { name: 'ทีวีจอแบนพร้อมตู้ขาว-ไม้ 🔄', icon: '📺', price: 18000, comfort: 2, cat: 'live', spr: 'xf_vtv2', rot: ['xf_vtv2', 'xf_vtv2_s', 'xf_vtv2_b'] },
  f4vgls: { name: 'ตู้โชว์กระจกสองบาน 🔄', icon: '🏺', price: 16000, comfort: 2, cat: 'live', spr: 'xf_vgls', rot: ['xf_vgls', 'xf_vgls_s', 'xf_vgls_b'] },
  f4vsid: { name: 'ตู้ไซด์บอร์ดลิ้นชักทอง 🔄', icon: '🗄️', price: 14000, comfort: 2, cat: 'live', spr: 'xf_vsid', rot: ['xf_vsid', 'xf_vsid_s', 'xf_vsid_b'] },
  f4lflo: { name: 'โคมไฟตั้งพื้นแชนเดอลิเยร์ครีม 🔄', icon: '💡', price: 3000, comfort: 1, cat: 'live', spr: 'xf_lflo', rot: ['xf_lflo', 'xf_lflo_s', 'xf_lflo_b'] },
  f4larc: { name: 'โคมไฟโค้งหัวกลม 🔄', icon: '💡', price: 4500, comfort: 1, cat: 'live', spr: 'xf_larc', rot: ['xf_larc', 'xf_larc_s', 'xf_larc_b'] },
  f4lcoat: { name: 'ราวแขวนเสื้อโค้ตไม้ 🔄', icon: '🧥', price: 2500, comfort: 1, cat: 'live', spr: 'xf_lcoat', rot: ['xf_lcoat', 'xf_lcoat_s', 'xf_lcoat_b'] },
  f4lrock: { name: 'เก้าอี้โยกเบาะตารางแดง 🔄', icon: '🪑', price: 8000, comfort: 2, cat: 'live', spr: 'xf_lrock', rot: ['xf_lrock', 'xf_lrock_s', 'xf_lrock_b'] },
  f4bblu: { name: 'เตียงเดี่ยวผ้าห่มลายฟ้า 🔄', icon: '🛏️', price: 9000, comfort: 2, cat: 'bed', spr: 'xf_bblu', rot: ['xf_bblu', 'xf_bblu_s', 'xf_bblu_b'] },
  f4bpnk: { name: 'เตียงเดี่ยวชมพูผ้าห่มลายเพชร 🔄', icon: '🛏️', price: 9000, comfort: 2, cat: 'bed', spr: 'xf_bpnk', rot: ['xf_bpnk', 'xf_bpnk_s', 'xf_bpnk_b'] },
  f4bnav: { name: 'เตียงเดี่ยวหัวไม้เข้มผ้าห่มลายกรมท่า 🔄', icon: '🛏️', price: 10000, comfort: 2, cat: 'bed', spr: 'xf_bnav', rot: ['xf_bnav', 'xf_bnav_s', 'xf_bnav_b'] },
  f4bbnk: { name: 'เตียงสองชั้นผ้าเขียว 🔄', icon: '🛏️', price: 14000, comfort: 2, cat: 'bed', spr: 'xf_bbnk', rot: ['xf_bbnk', 'xf_bbnk_s', 'xf_bbnk_b'] },
  f4cord: { name: 'เตียงคู่ผ้าห่มส้ม 🔄', icon: '🛏️', price: 16000, comfort: 3, cat: 'bed', spr: 'xf_cord', rot: ['xf_cord', 'xf_cord_s', 'xf_cord_b'] },
  f4ccan: { name: 'เตียงเสาสี่ต้นม่านแดง 🔄', icon: '👑', price: 40000, comfort: 3, cat: 'bed', spr: 'xf_ccan', rot: ['xf_ccan', 'xf_ccan_s', 'xf_ccan_b'] },
  f4cgrn: { name: 'เตียงคู่ผ้าห่มเขียวเสจ 🔄', icon: '🛏️', price: 16000, comfort: 3, cat: 'bed', spr: 'xf_cgrn', rot: ['xf_cgrn', 'xf_cgrn_s', 'xf_cgrn_b'] },
  f4cirn: { name: 'เตียงเหล็กดัดผ้าห่มม่วง 🔄', icon: '🛏️', price: 22000, comfort: 3, cat: 'bed', spr: 'xf_cirn', rot: ['xf_cirn', 'xf_cirn_s', 'xf_cirn_b'] },
  f4wor: { name: 'ตู้เสื้อผ้าไม้ส้มสองบาน 🔄', icon: '🚪', price: 12000, comfort: 1, cat: 'bed', spr: 'xf_wor', rot: ['xf_wor', 'xf_wor_s', 'xf_wor_b'] },
  f4wfr: { name: 'ตู้เสื้อผ้าขาวสไตล์ฝรั่งเศส 🔄', icon: '🚪', price: 20000, comfort: 2, cat: 'bed', spr: 'xf_wfr', rot: ['xf_wfr', 'xf_wfr_s', 'xf_wfr_b'] },
  f4wdr: { name: 'ตู้ลิ้นชักไม้มะฮอกกานีหกช่อง 🔄', icon: '🗃️', price: 14000, comfort: 1, cat: 'bed', spr: 'xf_wdr', rot: ['xf_wdr', 'xf_wdr_s', 'xf_wdr_b'] },
  f4wch: { name: 'ตู้สี่ลิ้นชักไม้อ่อน 🔄', icon: '🗃️', price: 9000, comfort: 1, cat: 'bed', spr: 'xf_wch', rot: ['xf_wch', 'xf_wch_s', 'xf_wch_b'] },
  f4nlam: { name: 'ตู้ข้างเตียงพร้อมโคมไฟ 🔄', icon: '🛏️', price: 6000, comfort: 1, cat: 'bed', spr: 'xf_nlam', rot: ['xf_nlam', 'xf_nlam_s', 'xf_nlam_b'] },
  f4npnk: { name: 'ตู้ข้างเตียงชมพูนาฬิกาปลุก 🔄', icon: '⏰', price: 6000, comfort: 1, cat: 'bed', spr: 'xf_npnk', rot: ['xf_npnk', 'xf_npnk_s', 'xf_npnk_b'] },
  f4nvan: { name: 'โต๊ะเครื่องแป้งกระจกวงรี 🔄', icon: '🪞', price: 12000, comfort: 2, cat: 'bed', spr: 'xf_nvan', rot: ['xf_nvan', 'xf_nvan_s', 'xf_nvan_b'] },
  f4nwhi: { name: 'โต๊ะเครื่องแป้งขาวกระจกไฟ 🔄', icon: '💄', price: 12000, comfort: 2, cat: 'bed', spr: 'xf_nwhi', rot: ['xf_nwhi', 'xf_nwhi_s', 'xf_nwhi_b'] },
  f4ktru: { name: 'หีบไม้คาดเหล็ก 🔄', icon: '🧳', price: 6500, comfort: 1, cat: 'bed', spr: 'xf_ktru', rot: ['xf_ktru', 'xf_ktru_s', 'xf_ktru_b'] },
  f4kmir: { name: 'กระจกเงาตั้งพื้นกรอบไม้ 🔄', icon: '🪞', price: 7000, comfort: 1, cat: 'bed', spr: 'xf_kmir', rot: ['xf_kmir', 'xf_kmir_s', 'xf_kmir_b'] },
  f4kbas: { name: 'ตะกร้าผ้าหวาย 🔄', icon: '🧺', price: 2200, comfort: 0, cat: 'bed', spr: 'xf_kbas', rot: ['xf_kbas', 'xf_kbas_s', 'xf_kbas_b'] },
  f4kott: { name: 'สตูลเบาะเขียวกระดุมทอง 🔄', icon: '🟩', price: 4500, comfort: 1, cat: 'live', spr: 'xf_kott', rot: ['xf_kott', 'xf_kott_s', 'xf_kott_b'] },
  // 🛋️ 4-view set b 2026-12-04 (tools/add_furn4.py b)
  g4ksink: { name: 'เคาน์เตอร์ซิงก์ล้างจานไม้ 🔄', icon: '🚰', price: 4500, comfort: 1, cat: 'kitchen', spr: 'xg_ksink', rot: ['xg_ksink', 'xg_ksink_s', 'xg_ksink_b'] },
  g4kmarb: { name: 'เคาน์เตอร์หินอ่อนพร้อมเขียง 🔄', icon: '🔪', price: 5500, comfort: 1, cat: 'kitchen', spr: 'xg_kmarb', rot: ['xg_kmarb', 'xg_kmarb_s', 'xg_kmarb_b'] },
  g4kstv: { name: 'เตาแก๊สพร้อมเตาอบสีครีม 🔄', icon: '🍳', price: 6000, comfort: 1, cat: 'kitchen', spr: 'xg_kstv', rot: ['xg_kstv', 'xg_kstv_s', 'xg_kstv_b'] },
  g4kisl: { name: 'เคาน์เตอร์ท็อปไม้ตู้น้ำเงิน 🔄', icon: '🍽️', price: 6500, comfort: 1, cat: 'kitchen', spr: 'xg_kisl', rot: ['xg_kisl', 'xg_kisl_s', 'xg_kisl_b'] },
  g4kfrg: { name: 'ตู้เย็นมิ้นต์ติดแม่เหล็ก 🔄', icon: '🧊', price: 7000, comfort: 1, cat: 'kitchen', spr: 'xg_kfrg', rot: ['xg_kfrg', 'xg_kfrg_s', 'xg_kfrg_b'] },
  g4kfr2: { name: 'ตู้เย็นสองประตูสีเงิน 🔄', icon: '🧊', price: 14000, comfort: 2, cat: 'kitchen', spr: 'xg_kfr2', rot: ['xg_kfr2', 'xg_kfr2_s', 'xg_kfr2_b'] },
  g4khut: { name: 'ตู้โชว์จานชามไม้ 🔄', icon: '🍽️', price: 9000, comfort: 1, cat: 'kitchen', spr: 'xg_khut', rot: ['xg_khut', 'xg_khut_s', 'xg_khut_b'] },
  g4kwin: { name: 'ตู้ไวน์ไม้เข้ม 🔄', icon: '🍷', price: 12000, comfort: 2, cat: 'live', spr: 'xg_kwin', rot: ['xg_kwin', 'xg_kwin_s', 'xg_kwin_b'] },
  g4ttab: { name: 'โต๊ะไม้ซี่ยาว 🔄', icon: '🪵', price: 4000, comfort: 1, cat: 'kitchen', spr: 'xg_ttab', rot: ['xg_ttab', 'xg_ttab_s', 'xg_ttab_b'] },
  g4trnd: { name: 'โต๊ะกลมผ้าขาวพร้อมแจกัน 🔄', icon: '🌹', price: 5000, comfort: 1, cat: 'kitchen', spr: 'xg_trnd', rot: ['xg_trnd', 'xg_trnd_s', 'xg_trnd_b'] },
  g4tmar: { name: 'โต๊ะหินอ่อนขาทอง 🔄', icon: '⬜', price: 9000, comfort: 1, cat: 'kitchen', spr: 'xg_tmar', rot: ['xg_tmar', 'xg_tmar_s', 'xg_tmar_b'] },
  g4tstl: { name: 'สตูลกลมไม้ 🔄', icon: '🟤', price: 1200, comfort: 0, cat: 'kitchen', spr: 'xg_tstl', rot: ['xg_tstl', 'xg_tstl_s', 'xg_tstl_b'] },
  g4cwin: { name: 'เก้าอี้ไม้ซี่โค้ง 🔄', icon: '🪑', price: 2500, comfort: 1, cat: 'kitchen', spr: 'xg_cwin', rot: ['xg_cwin', 'xg_cwin_s', 'xg_cwin_b'] },
  g4cred: { name: 'เก้าอี้ไม้เบาะแดง 🔄', icon: '🪑', price: 3000, comfort: 1, cat: 'kitchen', spr: 'xg_cred', rot: ['xg_cred', 'xg_cred_s', 'xg_cred_b'] },
  g4cbar: { name: 'เก้าอี้บาร์สูง 🔄', icon: '🪑', price: 2800, comfort: 1, cat: 'kitchen', spr: 'xg_cbar', rot: ['xg_cbar', 'xg_cbar_s', 'xg_cbar_b'] },
  g4cbnc: { name: 'ม้านั่งยาวไม้ 🔄', icon: '🪑', price: 3500, comfort: 1, cat: 'live', spr: 'xg_cbnc', rot: ['xg_cbnc', 'xg_cbnc_s', 'xg_cbnc_b'] },
  g4khod: { name: 'เตาไฟฟ้าพร้อมเครื่องดูดควัน 🔄', icon: '🍳', price: 12000, comfort: 1, cat: 'kitchen', spr: 'xg_khod', rot: ['xg_khod', 'xg_khod_s', 'xg_khod_b'] },
  g4kcrt: { name: 'รถเข็นเสิร์ฟพร้อมจานช้อน 🔄', icon: '🛒', price: 5000, comfort: 1, cat: 'kitchen', spr: 'xg_kcrt', rot: ['xg_kcrt', 'xg_kcrt_s', 'xg_kcrt_b'] },
  g4kcof: { name: 'เคาน์เตอร์เครื่องชงกาแฟ 🔄', icon: '☕', price: 9000, comfort: 1, cat: 'kitchen', spr: 'xg_kcof', rot: ['xg_kcof', 'xg_kcof_s', 'xg_kcof_b'] },
  g4ktrs: { name: 'ถังขยะแยกสแตนเลส 🔄', icon: '🗑️', price: 1800, comfort: 0, cat: 'kitchen', spr: 'xg_ktrs', rot: ['xg_ktrs', 'xg_ktrs_s', 'xg_ktrs_b'] },
  g4dwrk: { name: 'โต๊ะทำงานไม้โคมทอง 🔄', icon: '💡', price: 9000, comfort: 1, cat: 'live', spr: 'xg_dwrk', rot: ['xg_dwrk', 'xg_dwrk_s', 'xg_dwrk_b'] },
  g4dgam: { name: 'โต๊ะเกมมิ่งไฟนีออน 🔄', icon: '🖥️', price: 16000, comfort: 1, cat: 'fun', spr: 'xg_dgam', rot: ['xg_dgam', 'xg_dgam_s', 'xg_dgam_b'] },
  g4dlap: { name: 'โต๊ะขาวพร้อมแล็ปท็อป 🔄', icon: '💻', price: 6000, comfort: 1, cat: 'live', spr: 'xg_dlap', rot: ['xg_dlap', 'xg_dlap_s', 'xg_dlap_b'] },
  g4dexe: { name: 'โต๊ะผู้บริหารไม้เข้ม 🔄', icon: '🖋️', price: 18000, comfort: 2, cat: 'live', spr: 'xg_dexe', rot: ['xg_dexe', 'xg_dexe_s', 'xg_dexe_b'] },
  g4hgam: { name: 'เก้าอี้เกมมิ่งดำแดง 🔄', icon: '🎮', price: 9000, comfort: 2, cat: 'fun', spr: 'xg_hgam', rot: ['xg_hgam', 'xg_hgam_s', 'xg_hgam_b'] },
  g4hpnk: { name: 'เก้าอี้เกมมิ่งชมพูหูแมว 🔄', icon: '🐱', price: 9000, comfort: 2, cat: 'fun', spr: 'xg_hpnk', rot: ['xg_hpnk', 'xg_hpnk_s', 'xg_hpnk_b'] },
  g4hoff: { name: 'เก้าอี้ออฟฟิศตาข่าย 🔄', icon: '💺', price: 5000, comfort: 1, cat: 'live', spr: 'xg_hoff', rot: ['xg_hoff', 'xg_hoff_s', 'xg_hoff_b'] },
  g4hbos: { name: 'เก้าอี้ผู้บริหารหนังน้ำตาล 🔄', icon: '💺', price: 14000, comfort: 3, cat: 'live', spr: 'xg_hbos', rot: ['xg_hbos', 'xg_hbos_s', 'xg_hbos_b'] },
  g4sbk: { name: 'ชั้นหนังสือไม้สามชั้น 🔄', icon: '📚', price: 6000, comfort: 1, cat: 'live', spr: 'xg_sbk', rot: ['xg_sbk', 'xg_sbk_s', 'xg_sbk_b'] },
  g4scub: { name: 'ชั้นช่องลังสีสดใส 🔄', icon: '🗂️', price: 5500, comfort: 1, cat: 'live', spr: 'xg_scub', rot: ['xg_scub', 'xg_scub_s', 'xg_scub_b'] },
  g4sind: { name: 'ชั้นอุตสาหกรรมวางแฟ้มและลัง 🔄', icon: '🗄️', price: 7000, comfort: 1, cat: 'live', spr: 'xg_sind', rot: ['xg_sind', 'xg_sind_s', 'xg_sind_b'] },
  g4sarc: { name: 'ตู้เกมอาร์เคด 🔄', icon: '🕹️', price: 24000, comfort: 2, cat: 'fun', spr: 'xg_sarc', rot: ['xg_sarc', 'xg_sarc_s', 'xg_sarc_b'] },
  g4ffil: { name: 'ตู้เก็บแฟ้มเหล็ก 🔄', icon: '🗄️', price: 6000, comfort: 1, cat: 'live', spr: 'xg_ffil', rot: ['xg_ffil', 'xg_ffil_s', 'xg_ffil_b'] },
  g4fprt: { name: 'เครื่องพิมพ์บนตู้ไม้ 🔄', icon: '🖨️', price: 7500, comfort: 1, cat: 'live', spr: 'xg_fprt', rot: ['xg_fprt', 'xg_fprt_s', 'xg_fprt_b'] },
  g4fwb: { name: 'ไวท์บอร์ดกราฟล้อเลื่อน 🔄', icon: '📊', price: 6500, comfort: 1, cat: 'live', spr: 'xg_fwb', rot: ['xg_fwb', 'xg_fwb_s', 'xg_fwb_b'] },
  g4fshr: { name: 'เครื่องทำลายเอกสาร 🔄', icon: '📄', price: 3500, comfort: 0, cat: 'live', spr: 'xg_fshr', rot: ['xg_fshr', 'xg_fshr_s', 'xg_fshr_b'] },
  g4aeas: { name: 'ขาตั้งภาพวาดทิวทัศน์ 🔄', icon: '🎨', price: 5000, comfort: 1, cat: 'deco', spr: 'xg_aeas', rot: ['xg_aeas', 'xg_aeas_s', 'xg_aeas_b'] },
  g4adft: { name: 'โต๊ะเขียนแบบพิมพ์เขียว 🔄', icon: '📐', price: 9000, comfort: 1, cat: 'live', spr: 'xg_adft', rot: ['xg_adft', 'xg_adft_s', 'xg_adft_b'] },
  g4arng: { name: 'ไมค์สตรีมไฟวงแหวน 🔄', icon: '🎙️', price: 4500, comfort: 1, cat: 'fun', spr: 'xg_arng', rot: ['xg_arng', 'xg_arng_s', 'xg_arng_b'] },
  g4adis: { name: 'ตู้โชว์โมเดลไฟนีออน 🔄', icon: '🧸', price: 15000, comfort: 2, cat: 'fun', spr: 'xg_adis', rot: ['xg_adis', 'xg_adis_s', 'xg_adis_b'] },
  g4bclw: { name: 'อ่างอาบน้ำขาสิงห์ทอง 🔄', icon: '🛁', price: 11000, comfort: 2, cat: 'bath', spr: 'xg_bclw', rot: ['xg_bclw', 'xg_bclw_s', 'xg_bclw_b'] },
  g4bhot: { name: 'อ่างออนเซ็นไม้มีไอน้ำ 🔄', icon: '♨️', price: 16000, comfort: 3, cat: 'bath', spr: 'xg_bhot', rot: ['xg_bhot', 'xg_bhot_s', 'xg_bhot_b'] },
  g4bjac: { name: 'อ่างจากุซซี่สีขาว 🔄', icon: '🫧', price: 18000, comfort: 3, cat: 'bath', spr: 'xg_bjac', rot: ['xg_bjac', 'xg_bjac_s', 'xg_bjac_b'] },
  g4bsho: { name: 'ห้องอาบน้ำกระจกกรอบดำ 🔄', icon: '🚿', price: 9000, comfort: 1, cat: 'bath', spr: 'xg_bsho', rot: ['xg_bsho', 'xg_bsho_s', 'xg_bsho_b'] },
  g4ssnk: { name: 'อ่างล้างหน้าขาตั้งเซรามิก 🔄', icon: '🚰', price: 2500, comfort: 1, cat: 'bath', spr: 'xg_ssnk', rot: ['xg_ssnk', 'xg_ssnk_s', 'xg_ssnk_b'] },
  g4svan: { name: 'ชุดอ่างล้างหน้ากระจกไม้ 🔄', icon: '🪞', price: 6000, comfort: 1, cat: 'bath', spr: 'xg_svan', rot: ['xg_svan', 'xg_svan_s', 'xg_svan_b'] },
  g4sdbl: { name: 'อ่างล้างหน้าคู่หินอ่อน 🔄', icon: '🚰', price: 12000, comfort: 2, cat: 'bath', spr: 'xg_sdbl', rot: ['xg_sdbl', 'xg_sdbl_s', 'xg_sdbl_b'] },
  g4sgrn: { name: 'อ่างล้างหน้าตู้เขียวมิ้นต์ 🔄', icon: '🚰', price: 5500, comfort: 1, cat: 'bath', spr: 'xg_sgrn', rot: ['xg_sgrn', 'xg_sgrn_s', 'xg_sgrn_b'] },
  g4ytoi: { name: 'ชักโครกขาว 🔄', icon: '🚽', price: 1800, comfort: 0, cat: 'bath', spr: 'xg_ytoi', rot: ['xg_ytoi', 'xg_ytoi_s', 'xg_ytoi_b'] },
  g4ysmt: { name: 'ชักโครกอัจฉริยะมีรีโมต 🔄', icon: '🚽', price: 5000, comfort: 1, cat: 'bath', spr: 'xg_ysmt', rot: ['xg_ysmt', 'xg_ysmt_s', 'xg_ysmt_b'] },
  g4yold: { name: 'ชักโครกถังสูงโบราณ 🔄', icon: '🚽', price: 4000, comfort: 0, cat: 'bath', spr: 'xg_yold', rot: ['xg_yold', 'xg_yold_s', 'xg_yold_b'] },
  g4ybid: { name: 'บิเดต์ 🔄', icon: '🚽', price: 2000, comfort: 0, cat: 'bath', spr: 'xg_ybid', rot: ['xg_ybid', 'xg_ybid_s', 'xg_ybid_b'] },
  g4wmch: { name: 'เครื่องซักผ้าฝาหน้า 🔄', icon: '🧺', price: 6500, comfort: 1, cat: 'bath', spr: 'xg_wmch', rot: ['xg_wmch', 'xg_wmch_s', 'xg_wmch_b'] },
  g4wstk: { name: 'เครื่องซัก-อบซ้อนชั้น 🔄', icon: '🧺', price: 11000, comfort: 1, cat: 'bath', spr: 'xg_wstk', rot: ['xg_wstk', 'xg_wstk_s', 'xg_wstk_b'] },
  g4wirn: { name: 'โต๊ะรีดผ้าพร้อมเตารีด 🔄', icon: '👔', price: 2500, comfort: 0, cat: 'bath', spr: 'xg_wirn', rot: ['xg_wirn', 'xg_wirn_s', 'xg_wirn_b'] },
  g4wdry: { name: 'ราวตากผ้าพับได้ 🔄', icon: '🧦', price: 1800, comfort: 0, cat: 'bath', spr: 'xg_wdry', rot: ['xg_wdry', 'xg_wdry_s', 'xg_wdry_b'] },
  g4xtwl: { name: 'ราวผ้าขนหนูไม้ 🔄', icon: '🧖', price: 1800, comfort: 1, cat: 'bath', spr: 'xg_xtwl', rot: ['xg_xtwl', 'xg_xtwl_s', 'xg_xtwl_b'] },
  g4xcab: { name: 'ตู้เก็บของห้องน้ำบานเกล็ด 🔄', icon: '🚪', price: 4500, comfort: 1, cat: 'bath', spr: 'xg_xcab', rot: ['xg_xcab', 'xg_xcab_s', 'xg_xcab_b'] },
  g4xsau: { name: 'ม้านั่งซาวน่าพร้อมถังไม้ 🔄', icon: '🧖', price: 4200, comfort: 1, cat: 'bath', spr: 'xg_xsau', rot: ['xg_xsau', 'xg_xsau_s', 'xg_xsau_b'] },
  g4xcrt: { name: 'รถเข็นผ้าเช็ดตัวและสบู่ 🔄', icon: '🧼', price: 3000, comfort: 1, cat: 'bath', spr: 'xg_xcrt', rot: ['xg_xcrt', 'xg_xcrt_s', 'xg_xcrt_b'] },
  g4mcsh: { name: 'เคาน์เตอร์แคชเชียร์ไม้ 🔄', icon: '💰', price: 6000, comfort: 1, cat: 'live', spr: 'xg_mcsh', rot: ['xg_mcsh', 'xg_mcsh_s', 'xg_mcsh_b'] },
  g4mcak: { name: 'ตู้โชว์เค้กและขนมอบ 🔄', icon: '🍰', price: 12000, comfort: 1, cat: 'kitchen', spr: 'xg_mcak', rot: ['xg_mcak', 'xg_mcak_s', 'xg_mcak_b'] },
  g4mgel: { name: 'ตู้ไอศกรีมเจลาโต้ 🔄', icon: '🍨', price: 14000, comfort: 1, cat: 'kitchen', spr: 'xg_mgel', rot: ['xg_mgel', 'xg_mgel_s', 'xg_mgel_b'] },
  g4mboa: { name: 'ป้ายกระดานดำร้านกาแฟ 🔄', icon: '🪧', price: 1800, comfort: 1, cat: 'deco', spr: 'xg_mboa', rot: ['xg_mboa', 'xg_mboa_s', 'xg_mboa_b'] },
  g4nbrd: { name: 'ชั้นขนมปังไม้ 🔄', icon: '🥖', price: 6500, comfort: 1, cat: 'kitchen', spr: 'xg_nbrd', rot: ['xg_nbrd', 'xg_nbrd_s', 'xg_nbrd_b'] },
  g4nfru: { name: 'แผงผักและผลไม้ไม้ 🔄', icon: '🥕', price: 6500, comfort: 1, cat: 'kitchen', spr: 'xg_nfru', rot: ['xg_nfru', 'xg_nfru_s', 'xg_nfru_b'] },
  g4ngro: { name: 'ชั้นสินค้าของชำ 🔄', icon: '🥫', price: 7500, comfort: 1, cat: 'kitchen', spr: 'xg_ngro', rot: ['xg_ngro', 'xg_ngro_s', 'xg_ngro_b'] },
  g4nflo: { name: 'แผงดอกไม้กระถาง 🔄', icon: '🌻', price: 6000, comfort: 1, cat: 'deco', spr: 'xg_nflo', rot: ['xg_nflo', 'xg_nflo_s', 'xg_nflo_b'] },
  g4ocl: { name: 'ราวแขวนเสื้อผ้าล้อเลื่อน 🔄', icon: '👗', price: 5500, comfort: 1, cat: 'deco', spr: 'xg_ocl', rot: ['xg_ocl', 'xg_ocl_s', 'xg_ocl_b'] },
  g4oman: { name: 'หุ่นโชว์ชุดเดรสแดง 🔄', icon: '👗', price: 3500, comfort: 1, cat: 'deco', spr: 'xg_oman', rot: ['xg_oman', 'xg_oman_s', 'xg_oman_b'] },
  g4obar: { name: 'เก้าอี้ตัดผมสีแดง 🔄', icon: '💈', price: 12000, comfort: 2, cat: 'live', spr: 'xg_obar', rot: ['xg_obar', 'xg_obar_s', 'xg_obar_b'] },
  g4omir: { name: 'โต๊ะเสริมสวยกระจกไดร์เป่าผม 🔄', icon: '💇', price: 8000, comfort: 1, cat: 'bed', spr: 'xg_omir', rot: ['xg_omir', 'xg_omir_s', 'xg_omir_b'] },
  g4pven: { name: 'ตู้กดน้ำอัตโนมัติ 🔄', icon: '🥤', price: 9000, comfort: 1, cat: 'fun', spr: 'xg_pven', rot: ['xg_pven', 'xg_pven_s', 'xg_pven_b'] },
  g4pgac: { name: 'ตู้กาชาปองแดงขาว 🔄', icon: '🎰', price: 8000, comfort: 1, cat: 'fun', spr: 'xg_pgac', rot: ['xg_pgac', 'xg_pgac_s', 'xg_pgac_b'] },
  g4pcla: { name: 'ตู้คีบตุ๊กตาสีชมพู 🔄', icon: '🧸', price: 12000, comfort: 1, cat: 'fun', spr: 'xg_pcla', rot: ['xg_pcla', 'xg_pcla_s', 'xg_pcla_b'] },
  g4patm: { name: 'ตู้ ATM 🔄', icon: '🏧', price: 12000, comfort: 1, cat: 'deco', spr: 'xg_patm', rot: ['xg_patm', 'xg_patm_s', 'xg_patm_b'] },
  g4qbth: { name: 'โซฟาบูธร้านอาหารสีแดง 🔄', icon: '🛋️', price: 9000, comfort: 2, cat: 'live', spr: 'xg_qbth', rot: ['xg_qbth', 'xg_qbth_s', 'xg_qbth_b'] },
  g4qtab: { name: 'โต๊ะร้านอาหารขาเหล็กดำ 🔄', icon: '🍽️', price: 4000, comfort: 1, cat: 'kitchen', spr: 'xg_qtab', rot: ['xg_qtab', 'xg_qtab_s', 'xg_qtab_b'] },
  g4qchr: { name: 'เก้าอี้คาเฟ่หวายสไตล์ปารีส 🔄', icon: '🪑', price: 4000, comfort: 1, cat: 'live', spr: 'xg_qchr', rot: ['xg_qchr', 'xg_qchr_s', 'xg_qchr_b'] },
  g4qcrt: { name: 'รถเข็นกาแฟหลังคาลายทาง 🔄', icon: '☕', price: 12000, comfort: 1, cat: 'live', spr: 'xg_qcrt', rot: ['xg_qcrt', 'xg_qcrt_s', 'xg_qcrt_b'] },
  // 🛋️ 4-view set c 2026-12-04 (tools/add_furn4.py c)
  h4gfou: { name: 'น้ำพุหินสามชั้น 🔄', icon: '⛲', price: 20000, comfort: 2, cat: 'garden', spr: 'xh_gfou', rot: ['xh_gfou', 'xh_gfou_s', 'xh_gfou_b'], multi: 1, solid: 1, sw: 1.5 },
  h4garc: { name: 'ซุ้มไม้เลื้อยกุหลาบ 🔄', icon: '🌹', price: 9000, comfort: 2, cat: 'garden', spr: 'xh_garc', rot: ['xh_garc', 'xh_garc_s', 'xh_garc_b'], multi: 1 },
  h4gpln: { name: 'แปลงผักไม้ยกสูง 🔄', icon: '🥬', price: 5000, comfort: 1, cat: 'garden', spr: 'xh_gpln', rot: ['xh_gpln', 'xh_gpln_s', 'xh_gpln_b'], multi: 1, solid: 1, sw: 1.3 },
  h4gowl: { name: 'รูปปั้นนกฮูกหิน 🔄', icon: '🦉', price: 6500, comfort: 1, cat: 'garden', spr: 'xh_gowl', rot: ['xh_gowl', 'xh_gowl_s', 'xh_gowl_b'], multi: 1, solid: 1, sw: 0.6 },
  h4hmal: { name: 'ตู้จดหมายสีแดง 🔄', icon: '📮', price: 2500, comfort: 1, cat: 'garden', spr: 'xh_hmal', rot: ['xh_hmal', 'xh_hmal_s', 'xh_hmal_b'], multi: 1, solid: 1, sw: 0.6 },
  h4hlmp: { name: 'เสาโคมไฟเหล็กดัด 🔄', icon: '🏮', price: 4500, comfort: 1, cat: 'garden', spr: 'xh_hlmp', rot: ['xh_hlmp', 'xh_hlmp_s', 'xh_hlmp_b'], multi: 1, solid: 1, sw: 0.5 },
  h4hdog: { name: 'บ้านหมาหลังคาแดง 🔄', icon: '🐕', price: 6000, comfort: 1, cat: 'garden', spr: 'xh_hdog', rot: ['xh_hdog', 'xh_hdog_s', 'xh_hdog_b'], multi: 1, solid: 1, sw: 1.0 },
  h4hbar: { name: 'รถเข็นสวนพร้อมพลั่ว 🔄', icon: '🛒', price: 3000, comfort: 1, cat: 'garden', spr: 'xh_hbar', rot: ['xh_hbar', 'xh_hbar_s', 'xh_hbar_b'], multi: 1, solid: 1, sw: 1.1 },
  h4wwin: { name: 'หน้าต่างไม้พร้อมกระถางดอกไม้ 🔄', icon: '🪟', price: 4000, comfort: 1, cat: 'deco', spr: 'xh_wwin', rot: ['xh_wwin', 'xh_wwin_s', 'xh_wwin_b'] },
  h4warc: { name: 'หน้าต่างโค้งกรอบขาว 🔄', icon: '🪟', price: 5000, comfort: 1, cat: 'deco', spr: 'xh_warc', rot: ['xh_warc', 'xh_warc_s', 'xh_warc_b'] },
  h4wgls: { name: 'หน้าต่างกระจกสีโบสถ์ 🔄', icon: '🪟', price: 9000, comfort: 2, cat: 'deco', spr: 'xh_wgls', rot: ['xh_wgls', 'xh_wgls_s', 'xh_wgls_b'] },
  h4wpor: { name: 'หน้าต่างกลมทรงเรือ 🔄', icon: '🪟', price: 4500, comfort: 1, cat: 'deco', spr: 'xh_wpor', rot: ['xh_wpor', 'xh_wpor_s', 'xh_wpor_b'] },
  h4ured: { name: 'ม่านกำมะหยี่แดงขอบทอง 🔄', icon: '🎭', price: 6500, comfort: 1, cat: 'deco', spr: 'xh_ured', rot: ['xh_ured', 'xh_ured_s', 'xh_ured_b'] },
  h4ublu: { name: 'ม่านบางสีฟ้า 🔄', icon: '🪟', price: 3000, comfort: 1, cat: 'deco', spr: 'xh_ublu', rot: ['xh_ublu', 'xh_ublu_s', 'xh_ublu_b'] },
  h4ubld: { name: 'มู่ลี่ไม้ไผ่ 🔄', icon: '🪟', price: 2800, comfort: 1, cat: 'deco', spr: 'xh_ubld', rot: ['xh_ubld', 'xh_ubld_s', 'xh_ubld_b'] },
  h4uflo: { name: 'ม่านลายดอกไม้เล็ก 🔄', icon: '🪟', price: 3000, comfort: 1, cat: 'deco', spr: 'xh_uflo', rot: ['xh_uflo', 'xh_uflo_s', 'xh_uflo_b'] },
  h4fgld: { name: 'กรอบรูปทองทิวทัศน์ 🔄', icon: '🖼️', price: 8000, comfort: 1, cat: 'deco', spr: 'xh_fgld', rot: ['xh_fgld', 'xh_fgld_s', 'xh_fgld_b'] },
  h4fnit: { name: 'กรอบรูปคืนพระจันทร์ 🔄', icon: '🌕', price: 7000, comfort: 1, cat: 'deco', spr: 'xh_fnit', rot: ['xh_fnit', 'xh_fnit_s', 'xh_fnit_b'] },
  h4fbot: { name: 'กรอบรูปใบไม้สามใบ 🔄', icon: '🌿', price: 3500, comfort: 1, cat: 'deco', spr: 'xh_fbot', rot: ['xh_fbot', 'xh_fbot_s', 'xh_fbot_b'] },
  h4fsun: { name: 'กระจกทรงดวงอาทิตย์ 🔄', icon: '🪞', price: 7500, comfort: 1, cat: 'deco', spr: 'xh_fsun', rot: ['xh_fsun', 'xh_fsun_s', 'xh_fsun_b'] },
  h4vshf: { name: 'ชั้นติดผนังหนังสือและไม้เลื้อย 🔄', icon: '📚', price: 3500, comfort: 1, cat: 'deco', spr: 'xh_vshf', rot: ['xh_vshf', 'xh_vshf_s', 'xh_vshf_b'] },
  h4vcuc: { name: 'นาฬิกากุ๊กกู 🔄', icon: '🕰️', price: 9000, comfort: 1, cat: 'deco', spr: 'xh_vcuc', rot: ['xh_vcuc', 'xh_vcuc_s', 'xh_vcuc_b'] },
  h4vclk: { name: 'นาฬิกาติดผนังกลม 🔄', icon: '🕐', price: 2500, comfort: 1, cat: 'deco', spr: 'xh_vclk', rot: ['xh_vclk', 'xh_vclk_s', 'xh_vclk_b'] },
  h4vcor: { name: 'กระดานคอร์กปักหมุด 🔄', icon: '📌', price: 3000, comfort: 1, cat: 'deco', spr: 'xh_vcor', rot: ['xh_vcor', 'xh_vcor_s', 'xh_vcor_b'] },
  h4lscn: { name: 'โคมเทียนติดผนัง 🔄', icon: '🕯️', price: 4500, comfort: 1, cat: 'deco', spr: 'xh_lscn', rot: ['xh_lscn', 'xh_lscn_s', 'xh_lscn_b'] },
  h4lneo: { name: 'ป้ายนีออนถ้วยกาแฟ 🔄', icon: '☕', price: 9000, comfort: 1, cat: 'deco', spr: 'xh_lneo', rot: ['xh_lneo', 'xh_lneo_s', 'xh_lneo_b'] },
  h4lwre: { name: 'พวงหรีดใบไม้ฤดูใบไม้ร่วง 🔄', icon: '🍂', price: 3500, comfort: 1, cat: 'deco', spr: 'xh_lwre', rot: ['xh_lwre', 'xh_lwre_s', 'xh_lwre_b'] },
  h4ltv: { name: 'ทีวีจอแบนติดผนัง 🔄', icon: '📺', price: 14000, comfort: 2, cat: 'live', spr: 'xh_ltv', rot: ['xh_ltv', 'xh_ltv_s', 'xh_ltv_b'] },
  // 🛋️ shop sets 2026-11-23 (2): Thai house · pastel princess room · gamer room
  tcushion: { name: 'หมอนขวานผ้าไทยบนเสื่อ', icon: '🔺', price: 2500, comfort: 1, cat: 'live', spr: 'xt_cushion' },
  tdaybed:  { name: 'ตั่งไม้สักแกะสลัก', icon: '🛋️', price: 9000, comfort: 2, cat: 'live', spr: 'xt_daybed' },
  tjar:     { name: 'ขันลงหินบัวบาน', icon: '🪷', price: 3500, comfort: 1, cat: 'deco', spr: 'xt_jar' },
  tcabinet: { name: 'ตู้ลายรดน้ำลายกนก', icon: '🗄️', price: 8000, comfort: 1, cat: 'bed', spr: 'xt_cabinet' },
  tspirit:  { name: 'ศาลพระภูมิพวงมาลัย', icon: '🛕', price: 15000, comfort: 2, cat: 'garden', spr: 'xt_spirit', multi: 1, solid: 1, sw: 0.7 },
  tlamp:    { name: 'โคมไม้ไผ่สาน', icon: '🏮', price: 2000, comfort: 1, cat: 'live', spr: 'xt_lamp' },
  pbed:     { name: 'เตียงเจ้าหญิงมีม่าน', icon: '👑', price: 12000, comfort: 2, cat: 'bed', spr: 'xp_bed' },
  pvanity:  { name: 'โต๊ะเครื่องแป้งกระจกรี', icon: '🪞', price: 6500, comfort: 1, cat: 'bed', spr: 'xp_vanity' },
  pbear:    { name: 'ตุ๊กตาหมีตัวยักษ์', icon: '🧸', price: 3000, comfort: 1, cat: 'bed', spr: 'xp_bear' },
  pcloud:   { name: 'ชั้นวางรูปก้อนเมฆ', icon: '☁️', price: 2800, comfort: 1, cat: 'bed', spr: 'xp_cloud' },
  prug:     { name: 'พรมขนฟูลายดาว', icon: '⭐', price: 2200, comfort: 1, cat: 'bed', spr: 'xp_rug' },
  pstar:    { name: 'โคมไฟรูปดาว', icon: '🌟', price: 1800, comfort: 1, cat: 'bed', spr: 'xp_star' },
  gdesk:    { name: 'โต๊ะเกมมิ่งจอคู่', icon: '🖥️', price: 15000, comfort: 1, cat: 'fun', spr: 'xg_desk' },
  gstream:  { name: 'ชุดสตรีมไมค์ไฟวงแหวน', icon: '🎙️', price: 8000, comfort: 1, cat: 'fun', spr: 'xg_stream' },
  gbean:    { name: 'บีนแบ็กลายจอยเกม', icon: '🎮', price: 3500, comfort: 1, cat: 'fun', spr: 'xg_bean' },
  gshelf:   { name: 'ชั้นวางไฟ RGB', icon: '🌈', price: 4500, comfort: 1, cat: 'fun', spr: 'xg_shelf' },
  garcade:  { name: 'ตู้เกมย้อนยุค', icon: '🕹️', price: 22000, comfort: 1, cat: 'fun', spr: 'xg_arcade' },
  gfridge:  { name: 'ตู้เย็นมินิเครื่องดื่ม', icon: '🥤', price: 5500, comfort: 1, cat: 'fun', spr: 'xg_fridge' },
  xtoolbox: { name: 'ตู้เครื่องมือช่าง', icon: '🧰', price: 6500, comfort: 0, cat: 'fun', spr: 'x_toolbox' },
};
// 💎 premium pieces: bought with gems only (one extra comfort each); no money back when the house is sold
const FURN_GEM = { xmoto: 150, xpool: 120, xupiano: 100, jacuzzi: 100, xarcade: 80, xphonebooth: 50, xoarch: 40, xofount: 40 };
for (const [k, g] of Object.entries(FURN_GEM)) if (FURNITURE[k]) { FURNITURE[k].gem = g; FURNITURE[k].comfort = (FURNITURE[k].comfort || 0) + 1; }
// rates are per game day (24 real minutes): savings earn 0.5%/day, a loan costs a 2% fee up front plus 1%/day on what is still owed
// (the bank always charges more than it pays, so borrowing to save never pays off); at most 3 game days accrue while you are offline
const BANK = { rate: 0.0005, cap: 200000, loanMax: 30000, loanFee: 0.02, loanRate: 0.01, repayShare: 0.25, offlineDays: 3 };

// ================================================================= health
const DISEASES = {
  cold:    { name: 'ไข้หวัด', icon: '🤒', cure: 'fever', drain: 0.05, income: 0.8, sym: ['ตัวร้อน มีไข้', 'ไอ จาม น้ำมูกไหล', 'หนาวสั่น'], cause: 'ตากฝนนานๆ อยู่ใกล้คนป่วย หรือช่วงไข้หวัดระบาด', self: 'นั่งหรือนอนพักในอาคาร 1 นาทีก็หาย หรือให้หมอรักษา' },
  flu:     { name: 'ไข้หวัดใหญ่', icon: '🦠', cure: 'antiviral', drain: 0.12, income: 0.7, hunger: 1.3, sym: ['ไข้สูง ปวดเมื่อยทั้งตัว', 'ไอแห้ง เจ็บคอ', 'อ่อนเพลียมาก'], cause: 'ช่วงไข้หวัดใหญ่ระบาด ติดต่อกันได้', self: 'อันตราย! เลือดลดเร็ว ต้องให้หมอรักษา' },
  exhaust: { name: 'อ่อนเพลียสะสม', icon: '😵', cure: 'iv', regen: 0.5, income: 0.85, drain: 0.02, sym: ['เหนื่อยง่าย หน้ามืด', 'กล้ามเนื้ออ่อนแรง', 'ใจสั่น'], cause: 'ทำงานตอนพลังงานต่ำ', self: 'นอนพักให้หายง่วงจะหาย หรือให้หมอรักษา' },
  insomnia:{ name: 'อดนอน', icon: '🥱', cure: 'sleep', income: 0.75, sym: ['ง่วงตลอดเวลา ตาลอย', 'สมาธิสั้น ทำงานพลาด', 'ปวดหัวตื้อๆ'], cause: 'ไม่ได้นอนนานเกิน 2 วันในเกม', self: 'นอนที่บ้าน หรือนั่งพักหลับตาจนหายง่วง' },
  poison:  { name: 'อาหารเป็นพิษ', icon: '🤢', cure: 'salt', drain: 0.08, hunger: 2, sym: ['ปวดท้อง คลื่นไส้', 'ท้องเสีย', 'อาเจียน'], cause: 'กินอาหารข้างทางหรือของดิบ', self: 'หายเองไม่ได้ ต้องให้หมอรักษา' },
  injury:  { name: 'บาดเจ็บ', icon: '🤕', cure: 'bandage', speed: 0.7, drain: 0.02, sym: ['ปวดบวม มีแผล', 'เดินกะเผลก', 'ช้ำตามตัว'], cause: 'อุบัติเหตุระหว่างทำงาน', self: 'ใช้ชุดปฐมพยาบาล หรือให้หมอรักษา' },
  malnut:  { name: 'ขาดสารอาหาร', icon: '😩', cure: 'iv', drain: 0.07, income: 0.8, sym: ['ผอมซีด ไม่มีแรง', 'หิวตลอดเวลา', 'เวียนหัว'], cause: 'ปล่อยให้หิวจนหมดหลอดนานๆ', self: 'กินจนอิ่มเกิน 80 จะหาย' },
};
const TREATMENTS = {
  fever:     { name: 'ยาลดไข้ + ให้พักผ่อน', icon: '💊' },
  antiviral: { name: 'ยาต้านไวรัส + แยกกักตัว', icon: '🧪' },
  iv:        { name: 'ให้น้ำเกลือ + วิตามิน', icon: '💉' },
  sleep:     { name: 'ยานอนหลับ + นอนพักฟื้น', icon: '😴' },
  salt:      { name: 'ผงเกลือแร่ + ยาฆ่าเชื้อ', icon: '🧂' },
  bandage:   { name: 'ทำแผล + เข้าเฝือก', icon: '🩹' },
};
// the townsfolk who stroll around: fixed people, each matching a painted portrait (public/assets/portraits, folk_*)
const FOLK = {
  // each one now lives a day: sched = [game hour, what, where] (work = inside that building, hang = near those spots,
  // stroll = around town, home = gone home for the night). likes / love = gifts they enjoy; bday = their birthday (month, day)
  town: [
    { id: 'joe', tales: [['งานด่วนของพี่โจ้', 'พี่โจ้ต้องปั่นงานส่งหัวหน้าทั้งวัน ตาจะปิดแล้ว ขอ{item}มาช่วยหน่อย'], ['เสบียงห้องประชุม', 'ประชุมยาวจนลืมกินข้าว พี่โจ้อยากได้{item}ไปแบ่งเพื่อนในทีม']],  asks: ['coffee', 'bento', 'kaprao', 'fried_rice'],  name: 'พี่โจ้ (พนักงานออฟฟิศ)', g: 'm', face: 'folk_m1', look: { hair: 'black', shirt: 'black', pants: 'gray' },
      likes: ['coffee', 'bento', 'bread', 'hotdog'], love: 'kaprao', bday: [2, 3], about: 'ทำงานบริษัทไทยเทค ชอบกาแฟ เลิกงานชอบไปกินข้าวที่ร้านอาหาร',
      homeDoor: 'door_condo', sched: [[0, 'home'], [7, 'hang', ['square']], [8, 'work', 'door_office'], [17, 'work', 'door_restaurant'], [19, 'stroll'], [22, 'home']] },
    { id: 'may', tales: [['รางวัลให้ตัวเอง', 'คุณเมย์ยืนขายของทั้งวันจนเหนื่อย อยากได้{item}เป็นรางวัลให้ตัวเอง'], ['ของขวัญให้เพื่อน', 'เพื่อนสนิทของคุณเมย์จะย้ายบ้าน เธออยากได้{item}ไปเป็นของขวัญ']],  asks: ['thaitea', 'cottoncandy', 'sunflower', 'py_bunny'],  name: 'คุณเมย์', g: 'f', face: 'folk_f1', look: { hair: 'brown', shirt: 'black', pants: 'black' },
      likes: ['thaitea', 'coconutice', 'cottoncandy', 'malai'], love: 'py_bunny', bday: [4, 2], about: 'ทำงานร้านแฟชั่น ชอบของหวานกับตุ๊กตา',
      homeDoor: 'door_condo', sched: [[0, 'home'], [8, 'hang', ['square']], [10, 'work', 'door_fashion'], [18, 'work', 'door_cstore'], [19, 'hang', ['square', 'fishclub']], [23, 'home']] },
    { id: 'somjai', tales: [['ของไหว้ยามเช้า', 'พรุ่งนี้ป้าสมใจจะไปทำบุญ ขอ{item}ไปเตรียมของ'], ['ร้านต้นไม้ของป้า', 'ลูกค้าประจำสั่งของไว้ แต่ป้าสมใจหาไม่ทัน ขอ{item}หน่อยนะ']],  asks: ['tomato', 'malai', 'kanomthai', 'sunflower'],  name: 'ป้าสมใจ', g: 'f', face: 'folk_f2', look: { hair: 'black', shirt: 'white', pants: 'gray' },
      likes: ['khaotom', 'kanomthai', 'offering', 'namlamyai'], love: 'malai', bday: [7, 1], about: 'แม่ค้าใจดี ตื่นเช้าทุกวัน ชอบขนมไทยกับทำบุญ',
      homeDoor: 'door_flower', sched: [[0, 'home'], [5, 'hang', ['square']], [7, 'work', 'door_flower'], [12, 'work', 'door_restaurant'], [13, 'work', 'door_flower'], [17, 'stroll'], [20, 'home']] },
    { id: 'dam', tales: [['ช่างดำทำงานดึก', 'พี่ดำซ่อมรถจนดึก ยังไม่ได้กินอะไรเลย อยากได้{item}'], ['เหยื่อล่อปลาใหญ่', 'พี่ดำได้ยินว่ามีปลายักษ์ในทะเลสาบ ขอ{item}ไปเป็นเสบียงตอนนั่งรอ']],  asks: ['tilapia', 'carp', 'grilled_fish', 'soda'],  name: 'พี่ดำ', g: 'm', face: 'folk_m2', look: { hair: 'black', shirt: 'red', pants: 'gray' },
      likes: ['sausage', 'meatball', 'soda', 'grilled_fish'], love: 'tomyum', bday: [9, 4], about: 'ช่างซ่อมรถ ชอบตกปลาตอนเย็น ชอบของปิ้งย่าง',
      homeDoor: 'door_inn', sched: [[0, 'home'], [8, 'work', 'door_toolshop'], [12, 'work', 'door_dealer'], [16, 'hang', ['fishclub']], [20, 'stroll'], [23, 'home']] },
    { id: 'tonkla', tales: [['ปาร์ตี้เกมคืนนี้', 'ต้นกล้านัดเพื่อนเล่นเกมทั้งคืน ขอ{item}ไว้กินระหว่างเล่น'], ['อ่านหนังสือสอบ', 'พรุ่งนี้ต้นกล้ามีสอบ ต้องอ่านโต้รุ่ง ขอ{item}มาเติมพลังหน่อย']],  asks: ['soda', 'popcorn', 'hotdog', 'snack'],  name: 'ต้นกล้า', g: 'm', face: 'folk_m3', look: { hair: 'brown', shirt: 'black', pants: 'gray' },
      likes: ['soda', 'popcorn', 'hotdog', 'snack'], love: 'py_dino', bday: [11, 5], about: 'นักศึกษามหาวิทยาลัย ติดเกม ชอบไปเกมเซ็นเตอร์',
      homeDoor: 'door_inn', sched: [[0, 'home'], [9, 'work', 'door_school'], [15, 'work', 'door_inn'], [17, 'work', 'door_arcade'], [21, 'stroll'], [23, 'home']] },
    { id: 'mprang', tales: [['ของขวัญให้คุณยาย', 'น้องมะปรางอยากให้ของขวัญคุณยายที่บ้าน แต่เงินในกระปุกไม่พอ ช่วยหา{item}ให้หน่อย'], ['ปาร์ตี้ตุ๊กตา', 'น้องมะปรางจะจัดปาร์ตี้ให้ตุ๊กตา ขาด{item}อีกนิดเดียว']],  asks: ['icecream', 'balloon', 'py_duck', 'cottoncandy'],  name: 'น้องมะปราง', g: 'f', face: 'mprang_happy', look: { hair: 'brown', shirt: 'pink', pants: 'gray' }, kid: 1,
      likes: ['icecream', 'cottoncandy', 'popcorn', 'py_duck'], love: 'py_star', bday: [1, 2], about: 'เด็กข้างบ้าน ชอบแลกสติกเกอร์ ชอบลูกโป่งกับตุ๊กตา',
      homeDoor: 'door_bakery', sched: [[0, 'home'], [8, 'work', 'door_school'], [13, 'hang', ['square']], [16, 'work', 'door_pet1'], [18, 'hang', ['square']], [20, 'home']] },
  ],
  housing: [
    { id: 'nuan', tales: [['แกงหม้อใหญ่', 'ลูกหลานป้านวลจะมาเยี่ยม ป้าจะทำกับข้าวหม้อใหญ่ แต่ผักในสวนไม่พอ ขอ{item}หน่อย'], ['ตลาดนัดชุมชน', 'ป้านวลจะไปขายของที่ตลาดนัด ขอ{item}ไปวางขายเพิ่ม']],  asks: ['tomato', 'corn', 'chili', 'pumpkin', 'carrot', 'rice'],  name: 'ป้านวล', g: 'f', face: 'folk_f3', look: { hair: 'brown', shirt: 'yellow', pants: 'gray' },
      likes: ['rice', 'tomato', 'chili', 'somtam'], love: 'durian', bday: [5, 3], about: 'ปลูกผักหน้าบ้าน ชอบของสดจากไร่',
      sched: [[0, 'home'], [6, 'stroll'], [11, 'bench'], [14, 'stroll'], [21, 'home']] },
    { id: 'choei', tales: [['คิดถึงวันวาน', 'ตาเฉยคิดถึงขนมที่ยายเคยทำให้กินตอนหนุ่มๆ อยากได้{item}'], ['น้ำชายามบ่าย', 'เพื่อนเก่าของตาเฉยจะมาเยี่ยม ขอ{item}ไว้รับแขก']],  asks: ['namlamyai', 'kanomkrok', 'durian', 'luukchup'],  name: 'ตาเฉย', g: 'm', face: 'folk_m4', look: { hair: 'silver', shirt: 'white', pants: 'gray' },
      likes: ['namlamyai', 'kanomkrok', 'luukchup', 'amulet'], love: 'durian_sweet', bday: [8, 1], about: 'คุณตาเกษียณแล้ว นั่งเล่นหน้าบ้านทั้งวัน ชอบขนมหวาน',
      sched: [[0, 'home'], [6, 'hang', ['fishclub']], [23, 'home']] },   // always by the lake (players could not find him strolling)
    { id: 'james', tales: [['ทำการบ้านกลุ่ม', 'เพื่อนๆ จะมาทำรายงานที่บ้านน้องเจมส์ ขอ{item}ไว้เลี้ยงเพื่อน'], ['ขนมหลังเลิกเรียน', 'แม่น้องเจมส์ลืมให้ค่าขนม ขอ{item}หน่อยนะ หิวมาก']],  asks: ['bread', 'snack', 'soda', 'icecream'],  name: 'น้องเจมส์ (นักเรียน)', g: 'm', face: 'folk_m5', look: { hair: 'black', shirt: 'white', pants: 'black' },
      likes: ['bread', 'snack', 'soda', 'icecream'], love: 'py_panda', bday: [10, 2], about: 'นักเรียน ชอบขนมกับน้ำอัดลม',
      sched: [[0, 'home'], [7, 'stroll'], [16, 'bench'], [18, 'stroll'], [22, 'home']] },
  ],
};
// friendship with the townsfolk: points -> level (0 stranger … 4 like family); rewards the first time each level is reached
const FOLK_LV = [0, 3, 10, 25, 50, 75, 100], FOLK_LVN = ['คนแปลกหน้า', 'คนรู้จัก', 'เพื่อน', 'เพื่อนสนิท', 'เหมือนครอบครัว', 'คนพิเศษ', 'คนสำคัญที่สุด'];   // 10 hearts = 100 points (1 heart = 10)
const FOLK_REWARD = [0, 300, 800, 2000, 4000, 6000, 10000];   // halved 29 Nov (was 300/1000/3000/8000/12000/20000 = 44,300 a townsperson x 50: the biggest non-job money source)
const NPC_NAMES = ['ป้าสมศรี', 'ลุงมี', 'น้องเมย์', 'พี่ต้น', 'ยายจันทร์', 'ตาเหลือง', 'น้าแดง', 'พี่ฝน', 'น้องบอส', 'ป้าแจ๋ว', 'ลุงชัย', 'พี่นก'];

// ================================================================= achievements -> titles shown over your head
// ================================================================= looks (pixel character in public/assets/pchar.*, recoloured per player)
// everyone starts with the same brown hair; hair dye at the barber's, shirts and shorts at the fashion shop
const LOOKS = {
  hair:  { brown: { name: 'ผมสีน้ำตาล (เริ่มต้น)', price: 0, color: '#6e4528' }, black: { name: 'ย้อมผมดำ', price: 800, color: '#2e2622' },
           honey: { name: 'ย้อมผมน้ำตาลน้ำผึ้ง', price: 1200, color: '#b57c3e' }, ash: { name: 'ย้อมผมน้ำตาลเทาหม่น', price: 1600, color: '#8a7e76' },
           blonde: { name: 'ย้อมผมบลอนด์', price: 1200, color: '#e6bd55' }, gold: { name: 'ย้อมผมทองสว่าง', price: 2200, color: '#ffd447' },
           ginger: { name: 'ย้อมผมส้มแดง', price: 1200, color: '#c0552d' }, coral: { name: 'ย้อมผมส้มคอรัล', price: 1600, color: '#ff7b54' },
           peach: { name: 'ย้อมผมส้มพีช', price: 1600, color: '#f5a076' }, crimson: { name: 'ย้อมผมแดงสด', price: 1800, color: '#e03a3e' },
           wine: { name: 'ย้อมผมแดงไวน์', price: 1800, color: '#c23656' }, pink: { name: 'ย้อมผมชมพู', price: 1800, color: '#ec82b8' },
           rose: { name: 'ย้อมผมชมพูโรสโกลด์', price: 2200, color: '#f2a2b8' }, orchid: { name: 'ย้อมผมม่วงอมชมพู', price: 2000, color: '#d470e8' },
           purple: { name: 'ย้อมผมสีม่วง', price: 1800, color: '#9a5ce8' }, lavender: { name: 'ย้อมผมม่วงพาสเทล', price: 2000, color: '#cbb0ff' },
           grape: { name: 'ย้อมผมม่วงองุ่น', price: 1800, color: '#7d3fa3' }, violet: { name: 'ย้อมผมม่วงเข้ม', price: 2000, color: '#6432b8' },
           sky: { name: 'ย้อมผมฟ้าพาสเทล', price: 2000, color: '#7ec8f7' }, blue: { name: 'ย้อมผมน้ำเงิน', price: 1800, color: '#4f6fd6' },
           navy: { name: 'ย้อมผมน้ำเงินเข้ม', price: 1600, color: '#344f9e' }, teal: { name: 'ย้อมผมเขียวน้ำทะเล', price: 1800, color: '#2ea8a8' },
           mint: { name: 'ย้อมผมฟ้ามิ้นต์', price: 1800, color: '#66dec8' }, emerald: { name: 'ย้อมผมเขียวมรกต', price: 1800, color: '#3bb878' },
           lime: { name: 'ย้อมผมเขียวมะนาว', price: 1800, color: '#8fd94c' }, silver: { name: 'ย้อมผมสีเงิน', price: 2200, color: '#d9dbe6' },
           white: { name: 'ย้อมผมขาวหิมะ', price: 2400, color: '#f0f4fa' } },
  shirt: { white: { name: 'เสื้อยืดขาว', price: 300, color: '#ffffff' }, blue: { name: 'เสื้อยืดฟ้า', price: 300, color: '#5aa0e0' }, green: { name: 'เสื้อยืดเขียว', price: 300, color: '#7cc06a' },
           red: { name: 'เสื้อยืดแดง', price: 300, color: '#e0645a' }, yellow: { name: 'เสื้อยืดเหลือง', price: 400, color: '#f2c84b' }, pink: { name: 'เสื้อยืดชมพู', price: 400, color: '#f29ac0' },
           purple: { name: 'เสื้อยืดม่วง', price: 600, color: '#9a7ae0' }, black: { name: 'เสื้อยืดดำ', price: 600, color: '#45454f' } },
  // skin tone: free, pick any time at the barber (the sprites are drawn in 'warm'; the others are recoloured on the client)
  skin:  { warm: { name: 'ผิวสองสี (เริ่มต้น)', price: 0, color: '#ef965e' }, fair: { name: 'ผิวขาว', price: 0, color: '#f7cdb0' },
           light: { name: 'ผิวขาวเหลือง', price: 0, color: '#f2b98d' }, brown: { name: 'ผิวแทน', price: 0, color: '#b9703f' },
           dark: { name: 'ผิวเข้ม', price: 0, color: '#7f4a2b' } },
  // 💇 hair style (new body, tools/build_hairs.py): 4 free (picked when the character is made), the rest sold at the barber; colour = hair dye above
  hs:    { m_spiky: { name: 'ทรงชี้ฟู', price: 0 }, f_bob: { name: 'ทรงบ๊อบหน้าม้า', price: 0 }, swept: { name: 'ทรงสั้นปัดข้าง', price: 0 }, pony: { name: 'ทรงหางม้า', price: 0 },
           m_wild: { name: 'ทรงยุ่งเท่', price: 1500 }, f_bun: { name: 'ทรงดังโงะหน้าม้า', price: 1500 }, topknot: { name: 'ทรงมวยสูง', price: 1800 },
           wavy: { name: 'ทรงยาวลอนคลื่น', price: 2500 }, odango: { name: 'ทรงมวยคู่', price: 2500 }, afro: { name: 'ทรงแอฟโฟร', price: 3000 } },
  // 😊 face (new body, tools/build_faces.py): f0-f8 free (picked when the character is made), the rest sold at the barber
  face:  { f0: { name: 'หน้าเดิม', price: 0 }, f1: { name: 'หน้าหนุ่มตากลม', price: 0 }, f2: { name: 'หน้าหนุ่มคิ้วเข้ม', price: 0 }, f3: { name: 'หน้าหนุ่มใจดี', price: 0 },
           f4: { name: 'หน้าหนุ่มร่าเริง', price: 0 }, f5: { name: 'หน้าสาวตาโต', price: 0 }, f6: { name: 'หน้าสาวตาหวาน', price: 0 }, f7: { name: 'หน้าสาวสดใส', price: 0 },
           f8: { name: 'หน้าสาวตาเรียว', price: 0 }, f9: { name: 'หน้าตาโตวิ้งค์', price: 2500 }, f10: { name: 'หน้าตาคมเท่', price: 2500 }, f11: { name: 'หน้าตาละมุน', price: 2500 },
           f12: { name: 'หน้าตาแมวเขี้ยว', price: 2500 }, f13: { name: 'หน้าขนตางอน', price: 2500 }, f14: { name: 'หน้าคิ้วเข้มมั่นใจ', price: 2500 }, f15: { name: 'หน้ายิ้มตาปิด', price: 2500 },
           f16: { name: 'หน้าตาง่วงกระ', price: 2500 }, f17: { name: 'หน้าตาจุดน่ารัก', price: 3000 }, f18: { name: 'หน้าตาเฉี่ยวยิ้มมุมปาก', price: 3000 }, f19: { name: 'หน้าตาใสปากโอ', price: 3000 },
           f20: { name: 'หน้าตาปรือคูล', price: 3000 }, f21: { name: 'หน้าตาดาวระยิบ', price: 3000 }, f22: { name: 'หน้าขรึม', price: 3000 }, f23: { name: 'หน้าคิ้วเลิกขี้เล่น', price: 3000 },
           f24: { name: 'หน้าไฝใต้ตา', price: 3000 } },
  pants: { gray: { name: 'กางเกงเทา (เริ่มต้น)', price: 0, color: '#bdbdbd' }, jeans: { name: 'กางเกงยีนส์', price: 400, color: '#5574b0' }, brown: { name: 'กางเกงน้ำตาล', price: 400, color: '#93613f' },
           black: { name: 'กางเกงดำ', price: 500, color: '#3d3d47' }, green: { name: 'กางเกงเขียวขี้ม้า', price: 500, color: '#6f8e4c' } },
};
const SHIRTS = ['white', 'blue', 'green', 'red'];       // starter choices
const NPC_LINES = ['วันนี้อากาศดีจังเลย', 'ตลาดวันนี้คนเยอะมาก', 'หิวจัง ไปกินก๋วยเตี๋ยวดีกว่า', 'ได้ยินว่าที่ทะเลมีฉลามด้วย',
  'ค่าไฟเดือนนี้แพงจัง', 'ไปนั่งเล่นที่จัตุรัสกัน', 'หมอที่โรงพยาบาลเก่งมาก', 'อยากได้บ้านในหมู่บ้านจัดสรรจัง', 'ข้าวโพดปีนี้หวานมาก', 'สวัสดีจ้า', 'วันนี้ทำงานเหนื่อยมาก'];

// outfits you can wear instead of your job's clothes (rewards)
const FOX_SALE = Date.parse('2026-12-05T23:59:59+07:00');   // 🦊 nine-tail outfit launch price ends
const NEW_OF = Date.parse('2027-01-12T00:00:00+07:00');   // the outfits of 22 Dec: "new" until then
const OUTFITS = { fisher: { name: 'ชุดนักตกปลา', how: 'ตกปลาจนถึงเลเวลสูงสุด' },
  // sold at the fashion shop (price = how fancy / rare the outfit is)
  pajama:    { name: 'ชุดนอนหมีน้อย', how: 'ซื้อที่ร้านแฟชั่น', price: 10000 },
  tracksuit: { name: 'ชุดวอร์มสปอร์ต', how: 'ซื้อที่ร้านแฟชั่น', price: 25000 },
  hoodie:    { name: 'ชุดฮู้ดดี้สตรีท', how: 'ซื้อที่ร้านแฟชั่น', price: 45000 },
  cowboy:    { name: 'ชุดคาวบอยนายอำเภอ', how: 'ซื้อที่ร้านแฟชั่น', price: 120000 },
  tuxedo:    { name: 'ชุดทักซิโด้หูกระต่าย', how: 'ซื้อที่ร้านแฟชั่น', price: 180000 },
  devil:     { name: 'ชุดปีศาจน้อย', how: 'ซื้อที่ร้านแฟชั่น', price: 250000 },
  pilot:     { name: 'ชุดนักบินขับไล่', how: 'ซื้อที่ร้านแฟชั่น', price: 400000 },
  magician:  { name: 'ชุดสุภาพบุรุษนักมายากล', how: 'ซื้อที่ร้านแฟชั่น', price: 650000 },
  thai:      { name: 'ชุดไทยทองคำ', how: 'ซื้อที่ร้านแฟชั่น', price: 1000000 },
  // new collection (sorted from plain to fanciest); g = only for that gender, nf = the women's name of a unisex outfit
  student:   { name: 'ชุดนักเรียนไทย', how: 'ซื้อที่ร้านแฟชั่น', price: 19999 },
  scout:     { name: 'ชุดลูกเสือ', how: 'ซื้อที่ร้านแฟชั่น', price: 39999, g: 'm' },
  songkran:  { name: 'ชุดสงกรานต์ฉ่ำน้ำ', how: 'ซื้อที่ร้านแฟชั่น', price: 59999 },
  lanna:     { name: 'ชุดพื้นเมืองล้านนา', how: 'ซื้อที่ร้านแฟชั่น', price: 79999, g: 'm' },
  phasin:    { name: 'ชุดผ้าซิ่นพื้นเมือง', how: 'ซื้อที่ร้านแฟชั่น', price: 79999, g: 'f' },
  muaythai:  { name: 'ชุดนักมวยไทย', how: 'ซื้อที่ร้านแฟชั่น', price: 129999, g: 'm' },
  bunny:     { name: 'ชุดกระต่ายชมพู', how: 'ซื้อที่ร้านแฟชั่น', price: 149999, g: 'f' },
  chinese:   { name: 'ชุดตรุษจีนมังกรทอง', nf: 'ชุดกี่เพ้าตรุษจีน', how: 'ซื้อที่ร้านแฟชั่น', price: 199999 },
  lukthung:  { name: 'ชุดนักร้องลูกทุ่งกากเพชร', how: 'ซื้อที่ร้านแฟชั่น', price: 349999 },
  chakri:    { name: 'ชุดไทยจักรี', how: 'ซื้อที่ร้านแฟชั่น', price: 888888, g: 'f' },
  angel:     { name: 'ชุดเทวดา', nf: 'ชุดนางฟ้า', how: 'แพ็กเติมเงิน ฿99 (ไม่มีขายในร้าน)' },
  santa:     { name: 'ชุดซานต้า', nf: 'ชุดซานต้าสาว', how: 'ของขวัญปีใหม่ 2570 จากเมือง (ไม่มีขาย)' },
  mnew:      { name: 'พี่เอ็มเอนิว', how: 'ของขวัญสิ้นปี 2569 เลือกได้ 1 จาก 3 (ไม่มีขาย)' }, ajdang: { name: 'อาจารย์แดง', how: 'ของขวัญสิ้นปี 2569 เลือกได้ 1 จาก 3 (ไม่มีขาย)' }, jhong: { name: 'เจ๊หงส์', how: 'ของขวัญสิ้นปี 2569 เลือกได้ 1 จาก 3 (ไม่มีขาย)' },   // whole characters with their own face (server/yeargift.js)
  // fashion collection 2 (normal money for the plain ones, diamonds for the prettiest)
  scrubs:    { name: 'ชุดหมอผ่าตัดสีเขียว', how: 'ซื้อที่ร้านแฟชั่น', price: 39999 },
  tigerpj:   { name: 'ชุดนอนลายเสือ', how: 'ซื้อที่ร้านแฟชั่น', price: 29999 },
  pigpj:     { name: 'ชุดนอนน้องหมู', how: 'ซื้อที่ร้านแฟชั่น', price: 29999 },
  alien:     { name: 'ชุดเอเลี่ยนเขียว', how: 'ชุดพิเศษของแอดมิน (เร็วๆ นี้)', nosale: 1, adm: 1 }, alien2: { name: 'ชุดเอเลี่ยนม่วง', how: 'ชุดพิเศษของแอดมิน (เร็วๆ นี้)', nosale: 1, adm: 1 },
  reaper:    { name: 'ชุดยมทูต', how: 'ชุดพิเศษของแอดมิน (เร็วๆ นี้)', nosale: 1, adm: 1 },
  // 22 Dec: also in the gacha machine (server/gacha.js). The smiling mask is the dearest outfit in the shop (user-set), has its own effect (public/maskfx.js) and its own rank above ตำนาน (rar 9, user-set). nw = shown first, marked new, until then
  smilemask: { name: 'ชุดผ้าคลุมหน้ากากยิ้ม', how: 'ซื้อที่ร้านแฟชั่น (แสงม่วง · หน้ากากลอยรอบตัว)', gems: 1500, rar: 9, nw: NEW_OF }, bearkid: { name: 'ชุดน้องหมีเอี๊ยมยีนส์', how: 'ซื้อที่ร้านแฟชั่น', gems: 450, nw: NEW_OF },
  redcoat:   { name: 'ชุดกัปตันโค้ทแดง', how: 'ซื้อที่ร้านแฟชั่น', gems: 390, nw: NEW_OF }, sailor: { name: 'ชุดกะลาสีน้อย', how: 'ซื้อที่ร้านแฟชั่น', gems: 250, nw: NEW_OF }, mintkid: { name: 'ชุดเอี๊ยมมิ้นต์', how: 'ซื้อที่ร้านแฟชั่น', gems: 250, nw: NEW_OF },
  // 🍂 24 Dec: one outfit per look of the town, on sale only while the town looks like that (sea: server/outfitsea.js); bought once, yours for good
  ssummer:   { name: 'ชุดเชิ้ตชบาหน้าร้อน', how: 'ร้านแฟชั่น ขายเฉพาะหน้าร้อน', price: 69999, sea: 'h', nw: NEW_OF }, frograin: { name: 'ชุดกันฝนกบน้อย', how: 'ร้านแฟชั่น ขายเฉพาะหน้าฝน', price: 69999, sea: 'r', nw: NEW_OF },
  sautumn:   { name: 'ชุดไหมพรมใบไม้ร่วง', how: 'ร้านแฟชั่น ขายเฉพาะช่วงใบไม้เปลี่ยนสี', price: 69999, sea: 'a', nw: NEW_OF }, swinter: { name: 'ชุดโค้ทหิมะแรก', how: 'ร้านแฟชั่น ขายเฉพาะหน้าหนาว', price: 69999, sea: 'w', nw: NEW_OF },
  photog:    { name: 'ชุดช่างภาพสายลุย', how: 'ซื้อที่ร้านแฟชั่น', price: 49999, g: 'm' },
  raincoat:  { name: 'ชุดกันฝนสีเหลือง', how: 'ซื้อที่ร้านแฟชั่น', price: 69999 },
  explorer:  { name: 'ชุดนักสำรวจป่า', how: 'ซื้อที่ร้านแฟชั่น', price: 99999 },
  catsuit:   { name: 'ชุดแมวขาวขนฟู', how: 'ซื้อที่ร้านแฟชั่น', price: 159999 },
  chicken:   { name: 'ชุดไก่น้อยกุ๊กกุ๊ก', how: 'ซื้อที่ร้านแฟชั่น', gems: 100 },
  surf:      { name: 'ชุดสายเซิร์ฟฮาวาย', how: 'ซื้อที่ร้านแฟชั่น', gems: 150 },
  hiphop:    { name: 'ชุดฮิปฮอปสตรีท', how: 'ซื้อที่ร้านแฟชั่น', gems: 200 },
  thairoyal: { name: 'ชุดไทยราชสำนัก', how: 'ซื้อที่ร้านแฟชั่น', gems: 250 },
  martial:   { name: 'ชุดจอมยุทธ์มังกรแดง', nf: 'ชุดจอมยุทธ์หญิงมังกรแดง', how: 'ซื้อที่ร้านแฟชั่น', gems: 350 },
  knight:    { name: 'ชุดอัศวินเกราะเงิน', how: 'ซื้อที่ร้านแฟชั่น', gems: 450 },
  fortune:   { name: 'ชุดแม่หมอพยากรณ์', how: 'ซื้อที่ร้านแฟชั่น', gems: 300 },
  // collection 3
  swim:      { name: 'ชุดเล่นน้ำ กางเกงขาสั้น', nf: 'ชุดบิกินี่', how: 'ซื้อที่ร้านแฟชั่น', gems: 100 },
  coat:      { name: 'ชุดโค้ทกันหนาว', how: 'ซื้อที่ร้านแฟชั่น', gems: 120 },
  racer:     { name: 'ชุดเด็กแว้นสายซิ่ง', nf: 'ชุดสก๊อยสายซิ่ง', how: 'ซื้อที่ร้านแฟชั่น', gems: 180 },
  maid:      { name: 'ชุดเมดน่ารัก', how: 'ซื้อที่ร้านแฟชั่น', gems: 150, g: 'f' },
  dino:      { name: 'ชุดไดโนเสาร์', how: 'ซื้อที่ร้านแฟชั่น', gems: 200 },
  loykrathong: { name: 'ชุดไทยลอยกระทง', nf: 'ชุดไทยลอยกระทงสาว', how: 'กิจกรรมลอยกระทง 2569 (แจกฟรี ไม่มีขาย)' },
  passdec:   { name: 'ชุดเทศกาลหิมะ', nf: 'ชุดเทศกาลหิมะสาว', how: 'พาสเมือง ธ.ค. 2569 ขั้น 30 (พรีเมียม ไม่มีขาย)' },
  // collection 4 (2026-11-23)
  tanktop:   { name: 'ชุดเสื้อกล้ามยีนส์ขาสั้น', how: 'ซื้อที่ร้านแฟชั่น', price: 14999, g: 'f' },
  bear:      { name: 'ชุดหมีน้ำตาลขนนุ่ม', how: 'ซื้อที่ร้านแฟชั่น', price: 89999 },
  panda:     { name: 'ชุดแพนด้าตัวกลม', how: 'ซื้อที่ร้านแฟชั่น', gems: 120 },
  cathood:   { name: 'ชุดฮู้ดแมวพาสเทล', how: 'ซื้อที่ร้านแฟชั่น', gems: 150 },
  wedding:   { name: 'ชุดเจ้าบ่าว', nf: 'ชุดเจ้าสาว', how: 'ได้ฟรีตอนแต่งงาน หรือซื้อที่ร้านแฟชั่น', gems: 150 },
  hanbok:     { name: 'ชุดฮันบกเกาหลี', nf: 'ชุดฮันบกสาวเกาหลี', how: 'ซื้อที่ร้านแฟชั่น (แยกชาย/หญิง)', price: 110000, cat: 'thai' },
  autumnkim:  { name: 'ชุดกิโมโนใบไม้เปลี่ยนสี', nf: 'ชุดกิโมโนสาวใบไม้แดง', how: 'ซื้อที่ร้านแฟชั่น (แยกชาย/หญิง)', price: 140000, cat: 'thai' },
  pirate:     { name: 'ชุดกัปตันโจรสลัด', nf: 'ชุดกัปตันโจรสลัดสาว', how: 'ซื้อที่ร้านแฟชั่น (แยกชาย/หญิง)', price: 170000, cat: 'costume' },
  pharaoh:    { name: 'ชุดฟาโรห์อียิปต์ทองคำ', nf: 'ชุดราชินีคลีโอพัตรา', how: 'ซื้อที่ร้านแฟชั่น (แยกชาย/หญิง · ออร่าทอง)', gems: 260, cat: 'costume' },
  gala:       { name: 'ชุดสูทกาล่าพรมแดง', nf: 'ชุดราตรีกาล่าพรมแดง', how: 'ซื้อที่ร้านแฟชั่น (แยกชาย/หญิง)', gems: 320, cat: 'casual' },
  royalking:  { name: 'ชุดราชาแห่ง Lifetown', nf: 'ชุดราชินีแห่ง Lifetown', how: 'ซื้อที่ร้านแฟชั่น (แยกชาย/หญิง · ออร่าทองตำนาน)', gems: 480, cat: 'costume' },
  duckhood:   { name: 'ชุดฮู้ดเป็ดเหลือง', nf: 'ชุดฮู้ดเป็ดเหลืองโบว์ชมพู', how: 'ซื้อที่ร้านแฟชั่น (แยกชาย/หญิง)', price: 75000, cat: 'costume' },
  froghood:   { name: 'ชุดฮู้ดกบเขียว', nf: 'ชุดฮู้ดกบน้อยดอกไม้', how: 'ซื้อที่ร้านแฟชั่น (แยกชาย/หญิง)', price: 95000, cat: 'costume' },
  capyhood:   { name: 'ชุดฮู้ดคาปิบาร่า', nf: 'ชุดฮู้ดคาปิบาร่าส้มน้อย', how: 'ซื้อที่ร้านแฟชั่น (แยกชาย/หญิง)', price: 125000, cat: 'costume' },
  penghood:   { name: 'ชุดฮู้ดเพนกวินน้อย', nf: 'ชุดฮู้ดเพนกวินผ้าพันคอ', how: 'ซื้อที่ร้านแฟชั่น (แยกชาย/หญิง)', gems: 160, cat: 'costume' },
  foxhood:    { name: 'ชุดฮู้ดจิ้งจอกส้ม', nf: 'ชุดฮู้ดจิ้งจอกกระดิ่ง', how: 'ซื้อที่ร้านแฟชั่น (แยกชาย/หญิง)', gems: 220, cat: 'costume' },
  unihood:    { name: 'ชุดฮู้ดยูนิคอร์นฟ้า', nf: 'ชุดฮู้ดยูนิคอร์นชมพู', how: 'ซื้อที่ร้านแฟชั่น (แยกชาย/หญิง · ออร่าพาสเทล)', gems: 320, cat: 'costume' },
  mchef:      { name: 'ชุดเชฟมิชลิน', nf: 'ชุดเชฟหญิงมิชลิน', how: 'ซื้อที่ร้านแฟชั่น (แยกชาย/หญิง)', price: 85000, cat: 'casual' },
  fireman:    { name: 'ชุดนักดับเพลิงฮีโร่', nf: 'ชุดนักดับเพลิงหญิง', how: 'ซื้อที่ร้านแฟชั่น (แยกชาย/หญิง)', price: 115000, cat: 'costume' },
  flightatt:  { name: 'ชุดสจ๊วตสายการบิน', nf: 'ชุดแอร์โฮสเตส', how: 'ซื้อที่ร้านแฟชั่น (แยกชาย/หญิง)', price: 145000, cat: 'casual' },
  captain:    { name: 'ชุดกัปตันเรือสำราญ', nf: 'ชุดกัปตันหญิงเรือสำราญ', how: 'ซื้อที่ร้านแฟชั่น (แยกชาย/หญิง)', gems: 200, cat: 'costume' },
  idol:       { name: 'ชุดไอดอลคอนเสิร์ต', nf: 'ชุดไอดอลสาวคอนเสิร์ต', how: 'ซื้อที่ร้านแฟชั่น (แยกชาย/หญิง · ออร่าไอดอล)', gems: 280, cat: 'costume' },
  astronaut:  { name: 'ชุดนักบินอวกาศ', nf: 'ชุดนักบินอวกาศสาว', how: 'ซื้อที่ร้านแฟชั่น (แยกชาย/หญิง · ออร่าอวกาศ)', gems: 380, cat: 'costume' },
  elf:        { name: 'ชุดเอลฟ์ป่าเวทมนตร์', nf: 'ชุดเจ้าหญิงเอลฟ์ป่า', how: 'ซื้อที่ร้านแฟชั่น (แยกชาย/หญิง)', price: 130000, cat: 'costume' },
  viking:     { name: 'ชุดนักรบไวกิ้งแดนเหนือ', nf: 'ชุดนักรบหญิงไวกิ้ง', how: 'ซื้อที่ร้านแฟชั่น (แยกชาย/หญิง)', price: 160000, cat: 'costume' },
  witch:      { name: 'ชุดพ่อมดรัตติกาล', nf: 'ชุดแม่มดรัตติกาล', how: 'ซื้อที่ร้านแฟชั่น (แยกชาย/หญิง)', price: 190000, cat: 'costume' },
  starmage:   { name: 'ชุดจอมเวทแสงดาว', nf: 'ชุดจอมเวทหญิงแสงดาว', how: 'ซื้อที่ร้านแฟชั่น (แยกชาย/หญิง)', gems: 240, cat: 'costume' },
  windgod:    { name: 'ชุดเทพแห่งสายลม', nf: 'ชุดเทพธิดาแห่งสายลม', how: 'ซื้อที่ร้านแฟชั่น (แยกชาย/หญิง · ออร่าแสงสวรรค์)', gems: 320, cat: 'costume' },
  darkknight: { name: 'ชุดอัศวินมังกรดำ', nf: 'ชุดวาลคีรีมังกรดำ', how: 'ซื้อที่ร้านแฟชั่น (แยกชาย/หญิง · ออร่ามังกรดำ)', gems: 450, cat: 'costume' },
  skater:    { name: 'ชุดสเกตบอร์ดสตรีท', nf: 'ชุดสเกตบอร์ดสาว', how: 'ซื้อที่ร้านแฟชั่น (แยกชาย/หญิง)', price: 65000, cat: 'casual' },
  denim:     { name: 'ชุดแจ็กเก็ตยีนส์โอเวอร์ไซส์', nf: 'ชุดยีนส์เดรสขาว', how: 'ซื้อที่ร้านแฟชั่น (แยกชาย/หญิง)', price: 95000, cat: 'casual' },
  bball:     { name: 'ชุดนักบาสเกตบอล #23', nf: 'ชุดนักบาสสาวสตรีท', how: 'ซื้อที่ร้านแฟชั่น (แยกชาย/หญิง)', price: 120000, cat: 'casual' },
  kstreet:   { name: 'ชุดสตรีทเกาหลีโอปป้า', nf: 'ชุดสตรีทเกาหลีออนนี่', how: 'ซื้อที่ร้านแฟชั่น (แยกชาย/หญิง)', gems: 160, cat: 'casual' },
  rockstar:  { name: 'ชุดร็อกสตาร์แจ็กเก็ตหนัง', nf: 'ชุดร็อกสตาร์สาวพังก์', how: 'ซื้อที่ร้านแฟชั่น (แยกชาย/หญิง)', gems: 240, cat: 'costume' },
  harajuku:  { name: 'ชุดฮาราจูกุพาสเทล', nf: 'ชุดฮาราจูกุพาสเทลสาว', how: 'ซื้อที่ร้านแฟชั่น (แยกชาย/หญิง)', gems: 300, cat: 'costume' },
  barista:   { name: 'ชุดบาริสต้าคาเฟ่', nf: 'ชุดบาริสต้าคาเฟ่สาว', how: 'ซื้อที่ร้านแฟชั่น (แยกชาย/หญิง)', gems: 180, cat: 'costume' },
  sharkhood: { name: 'ชุดฮู้ดฉลามน้อย', how: 'ซื้อที่ร้านแฟชั่น (แยกชาย/หญิง)', gems: 220, cat: 'costume' },
  cyber317:  { name: 'ชุดไซเบอร์พังก์ 03:17', nf: 'ชุดไซเบอร์พังก์สาว 03:17', how: 'ซื้อที่ร้านแฟชั่น (แยกชาย/หญิง · ออร่านีออน)', gems: 350, cat: 'costume' },
  vampire:   { name: 'ชุดแวมไพร์ขุนนางราตรี', nf: 'ชุดแวมไพร์เลดี้ราตรี', how: 'ซื้อที่ร้านแฟชั่น (แยกชาย/หญิง)', gems: 280, cat: 'costume' },
  sakurasam: { name: 'ชุดซามูไรซากุระ', nf: 'ชุดเจ้าหญิงซากุระ', how: 'ซื้อที่ร้านแฟชั่น (แยกชาย/หญิง · ออร่าซากุระ)', gems: 420, cat: 'costume' },
  dragonemp: { name: 'ชุดจักรพรรดิมังกรสวรรค์', nf: 'ชุดจักรพรรดินีมังกรสวรรค์', how: 'ซื้อที่ร้านแฟชั่น (แยกชาย/หญิง · ออร่าทองตำนาน)', gems: 550, cat: 'costume' },
  kitsune:   { name: 'ชุดจิ้งจอกเก้าหาง', nf: 'ชุดจิ้งจอกเก้าหางสาว', how: 'ซื้อที่ร้านแฟชั่น (ออร่าควันชมพู)', get gems() { return Date.now() < FOX_SALE ? 800 : 1200; }, full: 1200, sale: FOX_SALE },   // 🦊 launch sale: 💎800 for 7 days, then 💎1,200
  bus99:     { name: 'ชุดคนขับรถเมล์สาย 99', nf: 'ชุดคนขับรถเมล์สาย 99 สาว', how: 'สะสมตั๋วรถเมล์สาย 99 ครบ 12 ใบ (ไม่มีขาย)' },
  winter:    { name: 'ชุดไหมพรมกันหนาว', nf: 'ชุดไหมพรมกันหนาวสาว', how: 'กิจกรรมล็อกอิน 7 วัน (แจกฟรี ไม่มีขาย)' } };
// 🎁 a login event: log in on 7 different days between start and end; each day unlocks the next reward, day 7 is the outfit
// 🎉 the festival calendar: every entry repeats each year by itself (Bangkok dates). from = fixed 'MM-DD'; lunar = the start date
// for each year (the eve of Chinese New Year). days = how long it runs. Gifts: once per festival (gift) or once per day (daily).
const FESTS = [
  { id: 'newyear', name: 'ปีใหม่', icon: '🎆', from: '12-31', days: 3, text: 'สวัสดีปีใหม่! เที่ยงคืนมีพลุทั้งเมืองที่ลานน้ำพุ · รับของขวัญปีใหม่ในจดหมาย',
    gift: { money: 2027, gems: 10 }, mail: '🎆 สวัสดีปีใหม่จากเมือง Lifetown!\n\nขอให้ปีนี้รวย สุขภาพดี และสนุกกับการใช้ชีวิตในเมืองนะ ของขวัญปีใหม่อยู่ในจดหมายนี้แล้ว' },
  { id: 'cny', name: 'ตรุษจีน', icon: '🧧', lunar: { 2027: '02-05', 2028: '01-25', 2029: '02-12', 2030: '02-02', 2031: '01-22', 2032: '02-10', 2033: '01-30' }, days: 4,
    text: 'ซินเจียยู่อี่ ซินนี้ฮวดไช้! รับอั่งเปาทุกวันช่วงตรุษจีน (ดูในจดหมาย)', daily: 'angpao' },
  { id: 'valentine', name: 'วาเลนไทน์', icon: '💘', from: '02-13', days: 3, text: 'อยู่ใกล้เพื่อนสนิทหรือคู่รัก ความสนิทและความรักขึ้นเร็ว 2 เท่า · รับช็อกโกแลตในจดหมาย',
    gift: { items: { choco: 2 } }, mail: '💘 สุขสันต์วันวาเลนไทน์จากเมือง Lifetown!\n\nช่วง 13–15 ก.พ. อยู่ใกล้เพื่อนสนิทหรือคู่รัก ความสนิทและความรักขึ้นเร็วเป็น 2 เท่า\nช็อกโกแลต 2 กล่องในจดหมายนี้ กินเองหรือแลกให้คนพิเศษก็ได้นะ', love: 2 },
];
const ANGPAO = [[88, 40], [168, 30], [288, 18], [888, 9], [8888, 1]];   // [baht, weight]; plus a small chance of 💎8
const EV7 = { id: 'winter26', title: 'ล็อกอิน 7 วัน รับชุดกันหนาวฟรี', start: Date.parse('2026-11-21T00:00:00+07:00'), end: Date.parse('2026-12-14T23:59:59+07:00'),
  days: [{ money: 1000 }, { gems: 10 }, { money: 2000 }, { gems: 15 }, { egg: 1 }, { gems: 25 }, { outfit: 'winter' }] };
// 🎨 dyed versions of the shop outfits: same sheet (base), clothes recoloured to one hue on the client; sold like the original
const DYES = { red: ['แดง', 0], orange: ['ส้ม', 28], yellow: ['เหลือง', 52], green: ['เขียว', 125], sky: ['ฟ้า', 195], blue: ['น้ำเงิน', 228], purple: ['ม่วง', 275], pink: ['ชมพู', 325] };
const DYE_SETS = { tracksuit: ['sky', 'green'], hoodie: ['purple', 'red'], songkran: ['pink', 'purple'], bunny: ['sky', 'purple'], chinese: ['blue', 'purple'],
  lukthung: ['pink', 'blue'], muaythai: ['blue', 'green'], raincoat: ['red', 'sky', 'green'], catsuit: ['pink', 'sky'], chicken: ['blue', 'purple'],
  surf: ['pink', 'purple'], hiphop: ['blue', 'green'], martial: ['blue', 'purple'], knight: ['blue', 'red'] };
const DYE_WHITE = ['catsuit', 'chicken', 'knight'];   // white / silver cloth also takes a soft tint
// shop tabs
const OUTFIT_CAT = { casual: ['pajama', 'tracksuit', 'hoodie', 'student', 'scout', 'tigerpj', 'pigpj', 'scrubs', 'photog', 'raincoat', 'explorer', 'surf', 'hiphop', 'swim', 'coat', 'racer', 'tanktop', 'sailor', 'mintkid', 'ssummer', 'frograin', 'sautumn', 'swinter'],
  thai: ['songkran', 'lanna', 'phasin', 'muaythai', 'lukthung', 'chinese', 'chakri', 'thai', 'thairoyal'],
  costume: ['bunny', 'catsuit', 'chicken', 'devil', 'cowboy', 'pilot', 'tuxedo', 'magician', 'martial', 'knight', 'fortune', 'maid', 'dino', 'bear', 'panda', 'cathood', 'wedding', 'kitsune', 'alien', 'alien2', 'reaper', 'smilemask', 'bearkid', 'redcoat'] };
for (const [c, ids] of Object.entries(OUTFIT_CAT)) for (const id of ids) OUTFITS[id].cat = c;
for (const [base, ds] of Object.entries(DYE_SETS)) for (const d of ds) { const o = OUTFITS[base], [cn, hue] = DYES[d];
  OUTFITS[`${base}_${d}`] = { ...o, name: `${o.name} (สี${cn})`, ...(o.nf ? { nf: `${o.nf} (สี${cn})` } : {}), base, hue, cat: 'dye', nosale: 1, ...(DYE_WHITE.includes(base) ? { wt: 1 } : {}) }; }
// prestige titles bought with money (a money sink for the rich): not achievements, never counted in the achievement total
// the supporter title from the 49 LC top-up pack: lasts 30 days per purchase (stacks), sparkly rarity 8
const PAY_TITLE = { id: 'vip', title: '💖 ผู้สนับสนุนเมือง', r: 8, days: 30 };
const LUX_TITLES = [
  { id: 'lux1', title: 'คนมีอันจะกิน', r: 4, price: 1000000 },
  { id: 'lux2', title: 'พ่อเลี้ยงใหญ่', r: 5, price: 5000000 },
  { id: 'lux3', title: 'เจ้าสัวแห่งเมือง', r: 5, price: 20000000 },
  { id: 'lux4', title: 'ราชันย์เงินตรา', r: 7, price: 100000000 },
];
const ACHIEVEMENTS = [
  { id: 'zsurv1', r: 3, c: null, stat: 'zsurvive', n: 1, title: 'ผู้รอดชีวิต', desc: 'รอดจากคืนปล่อยผีได้ 1 ครั้ง' },
  { id: 'zsurv5', r: 5, c: null, stat: 'zsurvive', n: 5, title: 'นักล่าซอมบี้', desc: 'รอดจากคืนปล่อยผีได้ 5 ครั้ง' },
  { id: 'bus99_3', r: 4, c: null, stat: 'bus99', n: 3, title: 'ขาประจำสาย 99', desc: 'สะสมตั๋วรถเมล์สาย 99 ได้ 3 ใบ' },
  { id: 'bus99_12', r: 7, c: null, stat: 'bus99', n: 12, title: 'ผู้โดยสารคนที่ 13', desc: 'สะสมตั๋วรถเมล์สาย 99 ครบทั้ง 12 ใบ' },
  { id: 'egg_legend', r: 7, c: null, stat: 'legendfish', n: 1, title: 'ผู้พิชิตตำนาน', desc: 'ตกปลาในตำนานได้', secret: 1 },
  { id: 'egg_explore', r: 4, c: null, stat: 'secrets', n: 1, title: 'นักสำรวจ', desc: 'เจอที่ลับในเมือง', secret: 1 },
  { id: 'tome10', r: 7, c: null, stat: 'tomes', n: 10, title: 'ผู้ไขตำราทั้งสิบ', desc: 'ไขตำราลับครบ 10 เล่ม', secret: 1 },
  { id: 'egg_explore5', r: 5, c: null, stat: 'secrets', n: 5, title: 'นักสำรวจตัวจริง', desc: 'เจอที่ลับครบทั้ง 5 จุด', secret: 1 },
  { id: 'egg_mayor', r: 4, c: null, stat: 'mayorfound', n: 1, title: 'ตาเหยี่ยว', desc: 'จับได้ว่านายกฯ ปลอมตัวมาเดินเล่น', secret: 1 },
  { id: 'egg_wish', r: 3, c: null, stat: 'wishwin', n: 1, title: 'ดวงเฮง', desc: 'โยนเหรียญที่น้ำพุแล้วได้เงินก้อน', secret: 1 },
  { id: 'off1', r: 1, c: 'office', stat: 'shifts', n: 3, title: 'มนุษย์เงินเดือน', desc: 'เข้างานครบ 3 วัน' },
  { id: 'off2', r: 2, c: 'office', stat: 'ontime', n: 10, title: 'ตรงต่อเวลา', desc: 'เข้างานตรงเวลา 10 วัน' },
  { id: 'off3', r: 3, c: 'office', stat: 'promo', n: 4, title: 'ผู้จัดการไฟแรง', desc: 'ได้เลื่อนตำแหน่ง 4 ครั้ง' },
  { id: 'far1', r: 1, stat: 'harvest', n: 15, title: 'มือใหม่หัดปลูก', desc: 'เก็บเกี่ยว 15 ครั้ง' },
  { id: 'far2', r: 3, stat: 'plots', n: 30, title: 'เจ้าของไร่', desc: 'ขุดแปลงดินในสวนที่บ้านครบ 30 ช่อง' },
  { id: 'far3', r: 3, stat: 'durian', n: 10, title: 'ราชาทุเรียน', desc: 'เก็บทุเรียน 10 ครั้ง' },
  { id: 'fis1', r: 1, c: null, stat: 'fish', n: 25, title: 'นักตกปลา', desc: 'ตกปลาได้ 25 ตัว' },
  { id: 'fis2', r: 4, c: null, stat: 'shark', n: 1, title: 'นักล่าฉลาม', desc: 'ตกฉลามได้' },
  { id: 'fis3', r: 5, c: null, stat: 'chest', n: 1, title: 'ผู้โชคดี', desc: 'ตกได้หีบสมบัติ' },
  { id: 'mer1', r: 1, c: 'merchant', stat: 'wholesale', n: 50, title: 'พ่อค้าหน้าใหม่', desc: 'ประมูลชนะได้สินค้ารวม 50 ชิ้น' },
  { id: 'mer2', r: 3, c: 'merchant', stat: 'psold', n: 100, title: 'เจ้าสัว', desc: 'ขายของให้ผู้เล่นอื่น 100 ชิ้น' },
  { id: 'che1', r: 2, c: 'chef', stat: 'cooked', n: 20, title: 'แม่ครัวหัวป่าก์', desc: 'ปรุงอาหาร 20 จาน' },
  { id: 'che2', r: 4, c: 'chef', stat: 'cooked', n: 100, title: 'เชฟกระทะเหล็ก', desc: 'ปรุงอาหาร 100 จาน' },
  { id: 'doc1', r: 2, c: 'doctor', stat: 'treated', n: 5, title: 'หมอใจดี', desc: 'รักษาคนไข้หาย 5 คน' },
  { id: 'doc2', r: 4, c: 'doctor', stat: 'treated', n: 50, title: 'หัตถ์เทวดา', desc: 'รักษาคนไข้หาย 50 คน' },
  { id: 'doc3', r: 3, c: 'doctor', stat: 'revived', n: 3, title: 'ผู้กู้ชีพ', desc: 'ช่วยชีวิตผู้เล่นที่หมดสติ 3 ครั้ง' },
  { id: 'rid1', r: 1, c: 'rider', stat: 'delivered', n: 10, title: 'ไรเดอร์สายฟ้า', desc: 'ส่งอาหารสำเร็จ 10 ออเดอร์' },
  { id: 'rid2', r: 3, c: 'rider', stat: 'delivered', n: 60, title: 'ขาซิ่งประจำเมือง', desc: 'ส่งอาหารสำเร็จ 60 ออเดอร์' },
  { id: 'beg1', r: 1, c: 'beggar', stat: 'alms', n: 20, title: 'ผู้ยากไร้', desc: 'ได้รับเงินบริจาค 20 ครั้ง' },
  { id: 'gen5', r: 1, c: null, stat: 'donated', n: 5, title: 'ใจบุญ', desc: 'บริจาคให้ขอทาน 5 ครั้ง' },
  { id: 'gen6', r: 2, c: null, stat: 'cravings', n: 10, title: 'นักชิม', desc: 'กินของที่อยากกินได้ทันเวลา 10 ครั้ง' },
  { id: 'gen1', r: 1, c: null, stat: 'trades', n: 5, title: 'นักเจรจา', desc: 'แลกเปลี่ยนกับผู้เล่นอื่น 5 ครั้ง' },
  { id: 'gen2', r: 3, c: null, stat: 'worth', n: 100000, title: 'เศรษฐีใหม่', desc: 'มีทรัพย์สินรวม 100,000 LC' },
  { id: 'gen3', r: 1, c: null, stat: 'calls', n: 5, title: 'สายโทรศัพท์', desc: 'โทรคุยกับเพื่อน 5 ครั้ง' },
  { id: 'gen4', r: 3, c: null, stat: 'degree', n: 1, title: 'บัณฑิต', desc: 'เรียนจบปริญญาตรี' },
  { id: 'fis4', r: 4, c: null, stat: 'fish', n: 300, title: 'เจ้าแห่งท้องน้ำ', desc: 'ตกปลาได้ 300 ตัว' },
  { id: 'fis6', r: 5, c: null, stat: 'shark', n: 10, title: 'ราชาฉลาม', desc: 'ตกฉลามได้ 10 ตัว' },
  { id: 'him1', r: 5, c: null, stat: 'himma', n: 1, title: 'ผู้พบหิมพานต์', desc: 'ตกปลาหิมพานต์ได้ 1 ชนิด' },
  { id: 'him6', r: 7, c: null, stat: 'himma', n: 6, title: 'ผู้พิชิตหิมพานต์', desc: 'ตกปลาหิมพานต์ได้ครบ 6 ชนิด' },
  { id: 'fis7', r: 3, c: null, stat: 'fishdex', n: 15, title: 'นักสะสมปลา', desc: 'ตกปลาได้ครบ 15 ชนิด' },
  { id: 'fis8', r: 4, c: null, stat: 'epicfish', n: 5, title: 'ตำนานริมน้ำ', desc: 'ตกปลาระดับมหากาพย์ขึ้นไปได้ 5 ตัว' },
  { id: 'fis9', r: 5, c: null, stat: 'goldenfish', n: 1, title: 'ผู้ครอบครองปลาทองคำ', desc: 'ตกปลาทองคำได้' },
  { id: 'far4', r: 4, stat: 'harvest', n: 200, title: 'เทพเกษตร', desc: 'เก็บเกี่ยว 200 ครั้ง' },
  { id: 'che3', r: 5, c: 'chef', stat: 'cooked', n: 500, title: 'ยอดเชฟแห่งเมือง', desc: 'ปรุงอาหาร 500 จาน' },
  { id: 'doc4', r: 5, c: 'doctor', stat: 'treated', n: 200, title: 'แพทย์ในตำนาน', desc: 'รักษาคนไข้หาย 200 คน' },
  { id: 'rid3', r: 5, c: 'rider', stat: 'delivered', n: 300, title: 'ตำนานไรเดอร์', desc: 'ส่งอาหารสำเร็จ 300 ออเดอร์' },
  { id: 'beg2', r: 3, c: 'beggar', stat: 'alms', n: 200, title: 'ขอทานพันล้าน', desc: 'ได้รับเงินบริจาค 200 ครั้ง' },
  { id: 'gen7', r: 5, c: null, stat: 'worth', n: 1000000, title: 'มหาเศรษฐี', desc: 'มีทรัพย์สินรวม 1,000,000 LC' },
  { id: 'gen8', r: 3, c: null, stat: 'trades', n: 50, title: 'นักค้าขายตัวยง', desc: 'แลกเปลี่ยนกับผู้เล่นอื่น 50 ครั้ง' },
  { id: 'gen9', r: 4, c: null, stat: 'donated', n: 50, title: 'นักบุญแห่งเมือง', desc: 'บริจาคให้ขอทาน 50 ครั้ง' },
  { id: 'gen10', r: 2, c: null, stat: 'calls', n: 50, title: 'คนช่างคุย', desc: 'โทรคุยกับเพื่อน 50 ครั้ง' },
  { id: 'gen11', r: 3, c: null, stat: 'cravings', n: 50, title: 'นักชิมระดับมิชลิน', desc: 'กินของที่อยากกินได้ทันเวลา 50 ครั้ง' },
  { id: 'gen12', r: 2, c: null, stat: 'mails', n: 10, title: 'นักเขียนจดหมาย', desc: 'ส่งจดหมายถึงผู้เล่นอื่น 10 ฉบับ' },
  // loyalty and long-term goals
  { id: 'log7', r: 1, stat: 'loginDays', n: 7, title: 'ขาประจำ', desc: 'เข้าเกมรวม 7 วัน' },
  { id: 'log30', r: 3, stat: 'loginDays', n: 30, title: 'ชาวเมืองตัวจริง', desc: 'เข้าเกมรวม 30 วัน' },
  { id: 'log100', r: 5, stat: 'loginDays', n: 100, title: 'ตำนานแห่งเมือง', desc: 'เข้าเกมรวม 100 วัน' },
  { id: 'wk1', r: 2, stat: 'weekAll', n: 1, title: 'นักล่าเควสต์', desc: 'ทำเควสต์รายสัปดาห์ครบ 1 สัปดาห์' },
  { id: 'wk4', r: 4, stat: 'weekAll', n: 4, title: 'ยอดนักผจญภัย', desc: 'ทำเควสต์รายสัปดาห์ครบ 4 สัปดาห์' },
  // small steps: no title, just 💎1–3 (nt = no title, g = diamonds)
  ...[['s_fish1', 'fish', 1, 1, 'ปลาตัวแรก', 'ตกปลาได้ตัวแรก'], ['s_fish100', 'fish', 100, 3, 'ปลาร้อยตัว', 'ตกปลาได้ 100 ตัว'],
    ['s_dex5', 'fishdex', 5, 2, 'สมุดปลาเล่มเล็ก', 'บันทึกปลาลงสมุดภาพ 5 ชนิด'], ['s_harv1', 'harvest', 1, 1, 'ผลผลิตแรก', 'เก็บเกี่ยวได้ครั้งแรก'],
    ['s_harv50', 'harvest', 50, 2, 'มือเปื้อนดิน', 'เก็บเกี่ยว 50 ครั้ง'], ['s_shift1', 'shifts', 1, 1, 'วันแรกของการทำงาน', 'เข้างานครบ 1 วัน'],
    ['s_login3', 'loginDays', 3, 1, 'กลับมาอีกแล้ว', 'เข้าเกมรวม 3 วัน'], ['s_login14', 'loginDays', 14, 2, 'สองสัปดาห์ในเมือง', 'เข้าเกมรวม 14 วัน'],
    ['s_call1', 'calls', 1, 1, 'ฮัลโหล', 'โทรหาเพื่อนครั้งแรก'], ['s_mail1', 'mails', 1, 1, 'จดหมายฉบับแรก', 'ส่งจดหมายถึงผู้เล่นอื่นครั้งแรก'],
    ['s_trade1', 'trades', 1, 1, 'ดีลแรก', 'แลกเปลี่ยนกับผู้เล่นอื่นครั้งแรก'], ['s_donate1', 'donated', 1, 1, 'ใจบุญ', 'บริจาคให้ขอทานครั้งแรก'],
    ['s_cook5', 'cooked', 5, 1, 'เข้าครัว', 'ทำอาหาร 5 จาน'], ['s_crave3', 'cravings', 3, 1, 'อยากกินต้องได้กิน', 'กินของที่อยากกินทันเวลา 3 ครั้ง'],
    ['s_rides5', 'rides', 5, 2, 'ขาเครื่องเล่น', 'เล่นเครื่องเล่นในสวนสนุก 5 ครั้ง'], ['s_pray3', 'pray', 3, 1, 'สายบุญ', 'ไหว้พระ 3 ครั้ง'],
    ['s_quiz5', 'quizOk', 5, 2, 'หัวไว', 'ตอบคำถามถูก 5 ข้อ'], ['s_miss3', 'missions', 3, 2, 'รับจ๊อบ', 'ทำภารกิจสำเร็จ 3 ครั้ง'],
    ['s_dogs1', 'dogs', 1, 1, 'เพื่อนสี่ขา', 'ดูแลน้องหมาครั้งแรก'], ['s_worth50k', 'worth', 50000, 3, 'เริ่มมีเก็บ', 'มีทรัพย์สินรวม 50,000 LC']]
    .map(([id, stat, n, g, title, desc]) => ({ id, r: 1, nt: 1, g, stat, n, title, desc })),
  // 💼 career levels for the jobs that had no achievements yet (stat lv_<career> = highest job level reached)
  ...Object.entries({ police: ['สายตรวจหน้าใหม่', 'มือปราบประจำเมือง', 'ผู้พิทักษ์ในตำนาน'], monk: ['พระนวกะ', 'พระผู้ทรงศีล', 'หลวงพ่อศักดิ์สิทธิ์'],
    cashier: ['แคชเชียร์มือไว', 'หัวหน้ากะ', 'เทพเครื่องคิดเงิน'], templeboy: ['ลูกศิษย์วัด', 'เด็กวัดขยัน', 'ศิษย์เอกแห่งวัด'],
    undertaker: ['สัปเหร่อฝึกหัด', 'สัปเหร่อใจกล้า', 'ผู้ส่งวิญญาณ'], mechanic: ['ช่างมือใหม่', 'ช่างประจำอู่', 'หมอรถในตำนาน'],
    thug: ['นักเลงหน้าใหม่', 'ลูกพี่ประจำตลาด', 'เจ้าพ่อใจดี'], photographer: ['ตากล้องมือใหม่', 'ช่างภาพมืออาชีพ', 'ปรมาจารย์ชัตเตอร์'],
    detective: ['นักสืบฝึกหัด', 'นักสืบตาไว', 'ยอดนักสืบแห่งเมือง'], courier: ['คนส่งของขยัน', 'พนักงานส่งของดีเด่น', 'ตำนานส่งไว'],
    bartender: ['บาร์เทนเดอร์มือใหม่', 'มือเชคเกอร์', 'เจ้าแห่งค็อกเทล'] })
    .flatMap(([c, ts]) => [[5, 2], [15, 3], [30, 5]].map(([n, r], i) => ({ id: `cj_${c}${n}`, r, c, stat: 'lv_' + c, n, title: ts[i], desc: `อาชีพ${CAREERS[c].name}ถึง Lv.${n}` }))),
  // 📖 townsfolk stories (server/stories.js): finishing an arc gives its title
  { id: 'st_dam', r: 4, c: null, stat: 'story_dam', n: 1, title: 'คู่หูล่าตำนาน', desc: 'ช่วยพี่ดำจนจบเรื่อง "ตำนานเจ้าดำน้อย"' },
  { id: 'st_somjai', r: 5, c: null, stat: 'story_somjai', n: 1, title: 'ผู้พาลูกกลับบ้าน', desc: 'ช่วยป้าสมใจจนจบเรื่อง "ขนมห่อที่เกิน"' },
  { id: 'st_choei', r: 5, c: null, stat: 'story_choei', n: 1, title: 'ผู้ทำให้ตาเฉยพูด', desc: 'ช่วยตาเฉยจนจบเรื่อง "ชายผู้ไม่พูด"' },
  { id: 'st_tonkla', r: 4, c: null, stat: 'story_tonkla', n: 1, title: 'ผู้เล่นคนที่ 2', desc: 'ช่วยต้นกล้าจนจบเรื่อง "ตู้เกมหมายเลขศูนย์"' },
  { id: 'st_mprang', r: 4, c: null, stat: 'story_mprang', n: 1, title: 'พี่เงาคนที่สอง', desc: 'ช่วยน้องมะปรางจนจบเรื่อง "พี่เงา"' },
  // 🏗️ building the town together (stat 'built' = baht donated in total)
  { id: 'build1', r: 3, c: null, stat: 'built', n: 100000, title: 'ผู้ร่วมสร้างเมือง', desc: 'ลงขันสร้างเมืองรวม 100,000 LC' },
  { id: 'build2', r: 5, c: null, stat: 'built', n: 1000000, title: 'เสาหลักของเมือง', desc: 'ลงขันสร้างเมืองรวม 1,000,000 LC' },
  { id: 'build3', r: 7, c: null, stat: 'built', n: 10000000, title: 'ผู้สร้างตำนานเมือง', desc: 'ลงขันสร้างเมืองรวม 10,000,000 LC' },
  // 📖 finishing many stories: titles + diamonds (the 50th also pays 100,000 LC, see storyAdv)
  { id: 'story10', r: 4, g: 30, c: null, stat: 'storyDone', n: 10, title: 'นักฟังเรื่องเล่า', desc: 'จบเนื้อเรื่องของชาวเมือง 10 เรื่อง' },
  { id: 'story25', r: 5, g: 80, c: null, stat: 'storyDone', n: 25, title: 'คนที่ทั้งเมืองไว้ใจ', desc: 'จบเนื้อเรื่องของชาวเมือง 25 เรื่อง' },
  { id: 'story50', r: 7, g: 300, c: null, stat: 'storyDone', n: 50, title: 'ผู้รู้ความลับของเมือง', desc: 'จบเนื้อเรื่องครบทั้ง 50 เรื่อง · ได้ 100,000 LC ด้วย' },
  // 📕 main story endings (server/mainstory.js)
  ...Object.entries(require('./mainstory').ENDS).map(([k, e]) => ({ id: 'end_' + k, r: k === 'secret' ? 7 : 5, c: null, stat: 'end_' + k, n: 1, title: e.name, desc: `ได้ฉากจบ ${e.tag} ของเรื่องหลัก` })),
  { id: 'msall', r: 7, c: null, stat: 'msEnds', n: 6, title: 'ผู้โดยสารทุกเที่ยว', desc: 'สะสมฉากจบเรื่องหลักครบทั้ง 6 แบบ' },
  ...Object.entries(require('./stories')).filter(([, v]) => v.ttl).map(([o, v]) => ({ id: 'st_' + o, r: 4, c: null, stat: 'story_' + o, n: 1, title: v.ttl, desc: `จบเรื่อง "${v.name}"` })),   // 📖 newer arcs carry their own title
  // 🛠️ equipment: job tools, vehicles, fishing rods (absolute counts, refreshed by eqSweep on the server)
  { id: 'eq_t1', r: 1, nt: 1, g: 1, stat: 'toolup', n: 1, title: 'อุปกรณ์ชิ้นแรก', desc: 'อัปเกรดอุปกรณ์อาชีพครั้งแรก' },
  { id: 'eq_t2', r: 2, c: null, stat: 'toolup', n: 6, title: 'คนมีของ', desc: 'อัปเกรดอุปกรณ์อาชีพรวม 6 ระดับ' },
  { id: 'eq_t3', r: 3, c: null, stat: 'tooltop', n: 1, title: 'ช่างอัปเกรด', desc: 'อัปเกรดอุปกรณ์อาชีพจนสูงสุด 1 ชิ้น' },
  { id: 'eq_t4', r: 5, c: null, stat: 'tooltop', n: 4, title: 'เจ้าแห่งอุปกรณ์', desc: 'อัปเกรดอุปกรณ์อาชีพจนสูงสุด 4 ชิ้น' },
  { id: 'eq_v1', r: 1, nt: 1, g: 2, stat: 'garage', n: 1, title: 'พาหนะคันแรก', desc: 'มีรถหรือพาหนะเป็นของตัวเอง' },
  { id: 'eq_v2', r: 3, c: null, stat: 'garage', n: 3, title: 'นักสะสมรถ', desc: 'มีพาหนะ 3 คัน' },
  { id: 'eq_v3', r: 5, c: null, stat: 'garage', n: 8, title: 'เจ้าของโชว์รูม', desc: 'มีพาหนะ 8 คัน' },
  { id: 'eq_r1', r: 2, c: null, stat: 'rods', n: 3, title: 'นักสะสมเบ็ด', desc: 'มีเบ็ดตกปลา 3 คัน' },
];
// title rarity: common → legendary (colour on the name tag)
const RARITY = [null, { name: 'ธรรมดา', col: '#e8e8e8' }, { name: 'ไม่ธรรมดา', col: '#7be07b' }, { name: 'หายาก', col: '#62b8ff' }, { name: 'มหากาพย์', col: '#d08cff' }, { name: 'ตำนาน', col: '#ffb43c' }];

// 🪑 benches, redone: every old bench in town (park and football ground too) is replaced by the new wooden / stone benches, drawn
// from four sides (assets/benches.webp). Each seats two, and whoever sits faces the way the bench does: 'down' (front view),
// 'up' (seen from behind: they sit looking away, the backrest in front of them), 'left' / 'right' (seen from the side).
// Old seat ids are handed on to the bench that replaces them (quests and the map point at some).
{
  const OLD = /^(bench|bench2|bench_stone|o_bench|o_stonebench)$/, gone = [];
  for (let i = PROPS.length - 1; i >= 0; i--) {
    const p = PROPS[i]; if (!OLD.test(p.s) || areaAt(p.x, p.y)?.id !== 'town') continue;
    const ids = []; let ar = null;
    for (let j = STATIONS.length - 1; j >= 0; j--) { const st = STATIONS[j]; if (st.type === 'seat' && Math.hypot(st.x - p.x, st.y - p.y) < 1.6) { ids.unshift(st.id); ar = st.area; STATIONS.splice(j, 1); } }
    gone.push({ s: p.s, x: p.x, y: p.y, ids, ar }); PROPS.splice(i, 1);
  }
  // cleared at the players' request: the L-shaped planters in the square, the pots and the little fountain in the east park, the bench
  // and the ice-cream cart by the fountain square
  const drop = (s, x, y, floor = '.') => { const i = PROPS.findIndex(q => q.s === s && Math.abs(q.x - x) < .3 && Math.abs(q.y - y) < .3); if (i < 0) return; const q = PROPS[i]; PROPS.splice(i, 1); if (get(Math.floor(q.x), Math.floor(q.y - .5)) === 'o') set(Math.floor(q.x), Math.floor(q.y - .5), floor); };
  drop('o_lplanter', 47.4, 31.4); drop('o_lplanter', 52.6, 31.4);
  for (const [s1, x, y] of [['o_tulips', 60.6, 44.7], ['o_roses', 64.6, 44.7], ['flowerbox', 59.6, 47.5], ['bush2', 63.5, 50.05], ['o_tulips', 64.5, 49.95], ['o_tulips', 65.2, 50.1], ['o_roses', 66, 49.95], ['o_topiary', 56.4, 54], ['o_topiary', 61.6, 54], ['flowerbed2', 70.5, 45.2]]) drop(s1, x, y);
  drop('o_fountain2', 59, 53.9); for (let y = 52; y < 54; y++) for (let x = 58; x < 61; x++) if (get(x, y) === 'o') set(x, y, '.');
  drop('cartstall', 62.2, 58.1, 'k'); for (let x = 61; x < 64; x++) if (get(x, 57) === 'o') set(x, 57, 'k');
  { const k = STATIONS.findIndex(st => st.id === 'pshop_sq'); if (k >= 0) STATIONS.splice(k, 1); }
  const SIDE_H = 3.6;
  const bench = (mat, v, x, by, ids = [], ar = null) => {
    PROPS.push({ s: `bn_${mat}_${v}`, x, y: by, ...(v === 'l' || v === 'r' ? { sy: by - SIDE_H } : {}) });
    for (let i = 0; i < 2; i++) {
      const sx = v === 'f' || v === 'b' ? x + (i ? .55 : -.55) : x + (v === 'r' ? .15 : -.15);
      const sy = v === 'f' ? by - .25 : v === 'b' ? by - 1.25 : by - (i ? 2.3 : 1.1);
      STATIONS.push({ id: ids[i] || `seat_n${x}_${by}_${i}`, type: 'seat', label: 'ม้านั่ง', icon: '🪑', x: +sx.toFixed(2), y: +sy.toFixed(2), r: .9, area: ar || areaAt(sx, sy)?.id || 'town', face: { f: 'down', b: 'up', l: 'left', r: 'right' }[v] });
    }
    for (let yy = Math.floor(by - (v === 'l' || v === 'r' ? SIDE_H : 1)); yy <= Math.floor(by - .1); yy++) for (const xx of [Math.floor(x - 1), Math.floor(x), Math.floor(x + 1)]) {   // no tree growing through it
      const t = TREES.findIndex(q => q[0] === xx && q[1] === yy); if (t >= 0) { TREES.splice(t, 1); if (get(xx, yy) === 'T') set(xx, yy, '.'); }
    }
  };
  // where an old bench stood, a new one takes its place, turned to face what is worth looking at
  const at = (x, y) => gone.find(g => Math.abs(g.x - x) < .4 && Math.abs(g.y - y) < .4);
  const used = new Set(), take = (x, y) => { const g = at(x, y); if (g) used.add(g); return g?.ids || []; };
  bench('wood', 'f', 44.6, 30.1, take(44.6, 29.95)); bench('wood', 'f', 55.4, 30.1, take(55.4, 29.95));     // the square: north side looks down at the fountain
  bench('wood', 'b', 44.6, 36.3, take(44.6, 35.95)); bench('wood', 'b', 55.4, 36.3, take(55.4, 35.95));   // south side: their backs to us, facing it
  bench('wood', 'r', 52.4, 61.9, [...take(52.6, 58.2), ...take(52.6, 61.2)]); bench('wood', 'l', 60.8, 61.9);   // fountain square: both sides face the fountain
  take(59, 56.9);                                                                                              // (taken out)
  bench('wood', 'f', 62.6, 44.4, take(62.6, 44.2)); bench('wood', 'f', 73.8, 49.5, take(74.6, 45.6)); take(72, 47); bench('stone', 'f', 80.5, 41.4, take(80.5, 41.2)); take(86.5, 40);   // east park
  bench('stone', 'b', 86, 59.6, take(86, 59.3));                                                              // looking out over the pond
  bench('wood', 'f', 98.5, 59.6, take(98.6, 59.2));                                                           // on the beach (front view: the side view read as a grey post)
  for (const [x, y] of [[9.5, 65.9], [10.5, 72.9], [15.5, 76.9], [20.5, 77.9], [24.5, 78.9], [42.5, 68.9]]) take(x, y);   // the lake gets its own set:
  bench('wood', 'r', 8.2, 69.2); bench('wood', 'l', 43.8, 69.6);                                              // west and east shores facing the water
  bench('wood', 'b', 21.5, 80.4); bench('wood', 'b', 30.5, 80.4);                                             // south shore, looking north over it
  for (const g of gone) if (!used.has(g)) bench(/stone/.test(g.s) ? 'stone' : 'wood', 'f', g.x, +(g.y + .2).toFixed(2), g.ids, g.ar);   // anywhere else: same spot, facing front
}
// 🗺️ the town plan (server/townplan.js): everything above builds the town the old way (rooms keep their order), this puts it where it stands now
const PLAN = { get, set, SPR, BUILDINGS, STATIONS, PROPS, TREES, ROOMS, GATES, RANCH }, UND = require('./townplan').apply(PLAN);
require('./villageplan').apply({ ...PLAN, UND });   // 🏘️ and the village its own
require('./templeplan').apply({ ...PLAN, UND, HAUNT, LK });   // 🛕 the temple too
require('./toxicplan').apply({ ...PLAN, UND });   // ☠️ and the poisoned forest
// trash bins beggars can dig through (one station in front of each bin in town)
PROPS.filter(p => /bin/.test(p.s) && areaAt(p.x, p.y)?.id === 'town').forEach((p, i) => STATIONS.push({ id: 'trash' + i, type: 'trash', label: 'ถังขยะ', icon: '🗑️', x: p.x, y: p.y + .7, r: 1.1, area: 'town' }));
// 📕 the 10 secret tomes (server/tomes.js) wait beside these doors; invisible until you stand on one
require('./tomes').TOMES.forEach((t, n) => { const d = STATIONS.find(s => s.id === 'door_' + t.bld || s.id === t.bld); if (d) STATIONS.push({ id: 'tome' + n, type: 'tome', n, label: 'มีบางอย่างซ่อนอยู่', icon: '✨', x: +(d.x + t.dx).toFixed(2), y: +(d.y + (t.dy || 0)).toFixed(2), r: .9, bx: d.x, by: d.y, area: d.area || 'town' }); });
// ================================================================= job staff: an NPC at every place that hires (and the rod seller)
// Each gets its own talk spot next to the place's counter, so talking to staff and using the place are separate.
{
  const near = (s, x, y) => STATIONS.some(o => o !== s && o.area === s.area && Math.hypot(o.x - x, o.y - y) < 1.7);
  const spots = [[2.6, 0], [-2.6, 0], [2.6, 1.2], [-2.6, 1.2], [3.2, -1], [-3.2, -1], [0, 2.2], [3.4, 2], [-3.4, 2], [1.6, 2.4], [-1.6, 2.4]];
  const want = [...Object.entries(CAREERS).filter(([, c]) => c.where).map(([k, c]) => [k, c.where]), ['fishing', 'fishclub']];
  for (const [key, where] of want) {
    const s = STATIONS.find(x => x.id === where); if (!s) continue;
    const fixed = { chef: [s.x - 3.7, s.y + 4.35], thug: [s.x + 5.4, s.y + .15], photographer: [44.4, 30.5], beggar: [46.6, 23.4] }[key];   // 📷 Focus: on the square's west side, across from the guide · 🥣 Uncle Juk: right of the square's motorbike stand (user-set 17 Dec)   // 😎 Suea: on the pavement, right of Jae Sri (not in the road; the client stacks their name tags)   // Chef Mee: the quiet lower left corner, away from the whole row of stoves, sink and counter: next to them the button took the wrong one (players' report 25 Dec)
    const ok = fixed || spots.slice(key === 'thug' ? 1 : 0 /* 😎 not on top of Jae Sri */).map(([dx, dy]) => [s.x + dx, s.y + dy]).find(([x, y]) => areaAt(x, y)?.id === s.area && !blocked(x, y, 0.36) && !near(s, x, y)) || [s.x + 1.5, s.y];
    STATIONS.push({ id: 'staff_' + key, type: 'staff', career: key, at: where, label: 'เจ้าหน้าที่', icon: '💬', x: ok[0], y: ok[1], r: 1.3, area: fixed ? areaAt(ok[0], ok[1]).id : s.area });
  }
  // the private detective's office: in front of the town library (a closed building), so the officer stands outside
  { const r = ROOMS.find(q => q.id === 'r_inn');   // in the library, in front of the office desk
    STATIONS.push({ id: 'staff_detective', type: 'staff', career: 'detective', at: 'staff_detective', label: 'สำนักงานนักสืบ (ในหอสมุดเมือง)', icon: '🕵️', x: r.x + 13.0, y: r.y + 6.1, r: 1.3, area: r.id });
    for (const [i, dx, dy] of [[1, 2.6, 11.3], [2, 12.3, 11.4], [3, 13.3, 11.4]]) STATIONS.push({ id: 'seat_lib' + i, type: 'seat', label: 'ที่นั่งอ่านหนังสือ', icon: '📖', room: r.id, area: r.id, x: r.x + dx, y: r.y + dy - .25, r: 1.1 }); }
}

// easter eggs: the wishing fountain, the disguised mayor, the legendary fish and the secret signs
const EGG = { wishCost: 10, wishWin: 1000, wishOdds: 50, wishDay: 30, legend: { x: 42.6, y: 63.3, r: 2.8, odds: .25 }, secretGems: 5, secretFrame: 30, mayorGems: 3 };
const FORTUNES = [
  'วันนี้ปลาหายากจะกินเบ็ดคุณ', 'จะมีคนแปลกหน้าทักคุณก่อน แล้วกลายเป็นเพื่อนสนิท', 'เงินจะไหลมาเทมา... แต่ก็จะไหลออกเหมือนกัน', 'อย่าเพิ่งขายการ์ดบริษัทวันนี้ รออีกนิด',
  'ของที่คุณตามหาอยู่ใกล้กว่าที่คิด', 'วันนี้เหมาะกับการกินของอร่อยๆ สักมื้อ', 'มีคนแอบชื่นชมคุณอยู่นะ', 'ดวงการงานรุ่งเรือง เจ้านายจะยิ้มให้',
  'ระวังเดินชนเสาไฟ', 'ลองเดินไปมุมที่ไม่เคยไป อาจเจออะไรดีๆ', 'คืนนี้ดาวสวย ฟ้าเปิด', 'สัตว์เลี้ยงของคุณรักคุณมากกว่าที่คิด',
  'โชคดีจะมาตอนที่คุณไม่ทันตั้งตัว', 'วันนี้เหมาะกับการโทรหาเพื่อนเก่า', 'น้ำพุบอกว่า... ขอเหรียญอีกสักเหรียญ', 'ดวงความรักสดใส ยิ้มเยอะๆ นะ',
  'เที่ยงคืนเป็นเวลาของสิ่งแปลกประหลาด', 'คนที่เดินผ่านคุณไปเมื่อกี้ อาจไม่ใช่คนธรรมดา', 'อดทนอีกนิด สิ่งที่รอจะมาถึง', 'วันนี้ใครให้อะไร รับไว้ด้วยรอยยิ้ม',
];
// 🔮 tarot reading at the fortune teller's tent: pick a topic (money / work / love), draw ONE card (upright or reversed), once a day.
// s = [upright, reversed] omen: 1 good, 0 neutral, -1 warning. A good omen pays a small bonus.
const FORTUNE = { price: 50, perDay: 1, bonus: 30, topics: { money: ['💰', 'การเงิน'], work: ['💼', 'การงาน'], love: ['💖', 'ความรัก'] } };
const TAROT = {   // key order = card order in assets/tarot.webp (see tools/build_tarot.py)
  fool:       { n: 'ไพ่ผู้เริ่มต้น (The Fool)', s: [1, -1],
    up: { money: 'มีโอกาสหาเงินทางใหม่ๆ ลองเสี่ยงเล็กน้อยได้ แต่อย่าทุ่มหมดตัว', work: 'เริ่มงานหรือไอเดียใหม่ได้เลย วันนี้ใจกล้าจะพาไปไกล', love: 'ความสัมพันธ์ใหม่กำลังจะเริ่ม เปิดใจให้คนแปลกหน้าสักนิด' },
    rev: { money: 'ระวังใช้เงินไม่คิด ของที่อยากได้ตอนนี้อาจไม่จำเป็น', work: 'อย่าเพิ่งรีบตัดสินใจเรื่องงาน คิดให้รอบคอบก่อน', love: 'ระวังพูดหรือทำอะไรหุนหัน อาจทำให้คนที่รักเข้าใจผิด' } },
  magician:   { n: 'ไพ่นักมายากล (The Magician)', s: [1, -1],
    up: { money: 'คุณมีฝีมือหาเงินอยู่ในมือแล้ว ลงมือทำเลยวันนี้', work: 'ความสามารถของคุณโดดเด่น เหมาะกับการนำเสนอหรือเริ่มโปรเจกต์', love: 'เสน่ห์ของคุณเปล่งประกาย พูดอะไรคนก็อยากฟัง' },
    rev: { money: 'ระวังคำชวนลงทุนที่ฟังดีเกินจริง', work: 'อย่าพูดเกินความจริงกับเพื่อนร่วมงานหรือลูกค้า', love: 'มีคนพูดหวานเกินไป ลองดูการกระทำมากกว่าคำพูด' } },
  priestess:  { n: 'ไพ่นักบวชหญิง (The High Priestess)', s: [0, -1],
    up: { money: 'อย่าเพิ่งรีบ เก็บข้อมูลก่อนตัดสินใจเรื่องเงิน', work: 'เชื่อสัญชาตญาณของคุณ มีคำตอบอยู่ในใจแล้ว', love: 'ความรู้สึกลึกๆ ของคุณถูกต้อง ฟังเสียงหัวใจให้มาก' },
    rev: { money: 'มีค่าใช้จ่ายซ่อนอยู่ ตรวจรายการให้ละเอียด', work: 'มีบางอย่างที่ยังไม่ถูกบอก ลองถามให้ชัดก่อน', love: 'อย่าเก็บความรู้สึกไว้คนเดียว ลองพูดออกมาตรงๆ' } },
  empress:    { n: 'ไพ่จักรพรรดินี (The Empress)', s: [1, 0],
    up: { money: 'ความอุดมสมบูรณ์กำลังมา ผลงานที่ลงแรงไว้จะออกดอกผล', work: 'งานที่ใส่ใจดูแลมาตลอดจะได้รับคำชม', love: 'ความรักอบอุ่นและเติบโต เหมาะกับการดูแลคนที่รัก' },
    rev: { money: 'ใช้จ่ายให้ตัวเองบ้าง แต่อย่าฟุ่มเฟือยเกินไป', work: 'พักผ่อนให้พอ อย่าให้งานกินเวลาชีวิตทั้งหมด', love: 'อย่าลืมรักตัวเองก่อน แล้วความรักจะดีขึ้นเอง' } },
  emperor:    { n: 'ไพ่จักรพรรดิ (The Emperor)', s: [1, -1],
    up: { money: 'การวางแผนการเงินที่มั่นคงจะให้ผลดี ออมเพิ่มได้', work: 'ผู้นำและความรับผิดชอบของคุณจะเป็นที่ยอมรับ', love: 'ความรักที่มั่นคงและเชื่อถือได้ กำลังอยู่ใกล้คุณ' },
    rev: { money: 'ระวังยึดติดกับความคิดเดิมเรื่องเงินมากเกินไป', work: 'อย่าดื้อ ลองฟังความเห็นของคนอื่นบ้าง', love: 'ระวังการควบคุมกันเกินไป ให้พื้นที่แก่กันบ้าง' } },
  hierophant: { n: 'ไพ่พระสังฆราช (The Hierophant)', s: [1, 0],
    up: { money: 'ผู้ใหญ่ใจดีหรือคนมีประสบการณ์จะแนะนำเรื่องเงินให้', work: 'เรียนรู้จากรุ่นพี่แล้วจะก้าวหน้าเร็วขึ้น', love: 'ความรักแบบดั้งเดิม ซื่อตรง จริงใจ จะนำโชคมาให้' },
    rev: { money: 'ไม่ต้องทำตามคนอื่นเสมอไป ลองหาวิธีของตัวเอง', work: 'วิธีเดิมๆ อาจไม่เวิร์กแล้ว ลองคิดนอกกรอบ', love: 'อย่ายึดกฎของใครมากเกินไป ทำตามใจตัวเองบ้าง' } },
  chariot:    { n: 'ไพ่รถศึก (The Chariot)', s: [1, -1],
    up: { money: 'ความมุ่งมั่นจะพาคุณถึงเป้าหมายทางการเงิน', work: 'ลุยเต็มที่ได้เลย งานเดินหน้าและชนะอุปสรรค', love: 'ถ้าชอบใครอยู่ วันนี้กล้าก้าวเข้าไปได้' },
    rev: { money: 'ไปเร็วเกินไปอาจพลาด ชะลอและเช็กตัวเลขอีกที', work: 'ระวังรีบจนงานผิดพลาด ใจเย็นลงสักนิด', love: 'อย่าฝืนเร่งความสัมพันธ์ ให้เวลาแก่กัน' } },
  strength:   { n: 'ไพ่พลัง (Strength)', s: [1, 0],
    up: { money: 'ความอดทนและใจเย็นจะช่วยให้การเงินมั่นคง', work: 'คุณรับมือแรงกดดันได้ดี งานยากวันนี้ผ่านไปได้', love: 'ความอ่อนโยนและความเข้าใจชนะใจคนที่รัก' },
    rev: { money: 'ช่วงนี้ใจอาจไม่มั่นใจเรื่องเงิน อย่าเพิ่งตัดสินใจใหญ่', work: 'ใจอ่อนแรงนิดหน่อย ขอกำลังใจจากเพื่อนร่วมงานได้', love: 'อย่ากลัวที่จะอ่อนแอต่อหน้าคนที่ไว้ใจ' } } };
// food no longer gives energy (energy comes back by sleeping at home or at the amusement park)
for (const it of Object.values(ITEMS)) if (it.eat && it.eat.energy && !it.keepEnergy) { delete it.eat.energy; if (!Object.keys(it.eat).length) it.eat.happy = 2; }
// what the plant nursery sells: every garden piece, plus the potted plants for indoors
const PLANT_INDOOR = ['xfern', 'xbonsai', 'xtree', 'xplantx', 'xvases', 'xflowers', 'xopalm', 'xotree', 'xotulip', 'xoroses', 'xopot', 'xocactus', 'xobowl', 'xoplanter'];
// 🧹 taken out everywhere at the players' request: the rock lily ponds, the wooden pavilion, the beach umbrellas with their tables and
// deckchairs, and the big wooden flower troughs. The ground they stood on goes back to whatever surrounds it (sand on the beach).
{
  const GONE = /^(pond|b_pavilion|parasol|parasol2|deckchair|flowerbed2)$/;
  for (let i = PROPS.length - 1; i >= 0; i--) {
    const q = PROPS[i]; if (!GONE.test(q.s)) continue; PROPS.splice(i, 1);
    const x = Math.floor(q.x), y = Math.floor(q.y - .5);
    if ('og'.includes(get(x, y)) && !PROPS.some(o => Math.floor(o.x) === x && Math.floor(o.y - .5) === y)) {
      const n = {}; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const c = get(x + dx, y + dy); if (c && '.sckm,'.includes(c)) n[c] = (n[c] || 0) + 1; }
      set(x, y, Object.keys(n).sort((a, b) => n[b] - n[a])[0] || '.');
    }
  }
}
TILES.splice(0, TILES.length, ...grid.map(r => r.join('')));   // tiles changed after the first snapshot (benches, clean-ups) reach the client too
module.exports = { ADMINROOM, TOXIC, blocked, HAUNT, PASS, CRIMES, JAIL, GHOST, RANCH, GYM, GYM_PASS, GYM_GRACE, GYM_FADE, PROJECTS, PROJ_PLACE, setTile, FESTS, ANGPAO, DUNGEON, RINGS, AUC_LOTS, FIREWORKS, TREATS, CRAFTS, MAT_DROPS, SHARD_GEMS, FAIR, LK, EV7, FIELD, FOOTBALL, PARK_ARCH, ZONES, zoneAt, TAROT, FORTUNE, BALLOONS, QUIZ, PLANT_INDOOR, POOL, PSHOP, SWEETS, TSHOP, TEMPLEQ, EGG, FORTUNES, RIDES, ENERGY_MUL, JOB_PAY_MUL,
  RUN, CLOCK, gameRate, DOCTOR, ICU, FISHING, OUTFITS, LUX_TITLES, PAY_TITLE,
  LOOKS, SHIRTS, NPC_LINES, FOLK, MONTH_DAYS, MONTHS, monthIdx, dateAt, YEAR0, UTIL, POLICE_TEST, POLICE, HAPPY,
  W, H, TILES, UND, DIRT, AREAS, ROOMS, BUILDINGS, STATIONS, PROPS, TREES, GATES, CSTORE, STOCKS, STOCK, YARD, YARDS, yardZone, GHQ_ROOMS, GHQ_YARDS, GHQ_MAX, SPAWN, NB_SPAWN, LAKE_EDGE, RADIUS, SOLID,
  areaAt, roomAt, blocked, get DAY_MS() { return clkAt(Date.now())[0].ms; }, get TIME_OFF() { const [, x] = clkAt(Date.now()); return x - Date.now(); }, clockSwitchAt, setClockSwitch, CLK, hourAt, minsTo, dayAt, HOURS, DESK_OF, isOpen, SHIFT,
  RARITY, FISH_RARITY, RAREFISH, FOLK_LV, FOLK_LVN, FOLK_REWARD, FISH_COL, CASINO, ARCADE, BAR, XMAS_END, RODS, ROD_ORDER, PETS, DOGQ, JOBGAMES, THIEFQ, COOK, FRAMES, waterPool, ITEMS, CATEGORIES, CROPS, RECIPES, FISH, BIG_FISH, CAREERS, LICENSES, DRIVING_TEST, JOB_COOLDOWN_MIN, OFFICE_TITLES, OFFICE_WAGE, RIDER, EVENTS,
  VEHICLES, TOOLS, TOOL_PRICES, HOUSE_PRICES, HOUSE_RENT, HOME_TIERS, HOME_STYLES, HOME_LV, HOME_FLOORS, HOME_WALLS, FURNITURE, HOUSE_FLOORS, FLOOR_PRICE, HROOM, HOUSE_LV_SIZE, houseRect, floorRoom, BANK, DISEASES, TREATMENTS, NPC_NAMES, ACHIEVEMENTS,
};
