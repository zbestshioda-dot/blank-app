'use strict';
// 🏙️ the town map: roads, buildings, signs. A part of server/data.js: runs once, at its place in the list there (the order matters: maps are laid out on top of each other).
module.exports = ({ B, BUILDINGS, CS, DIRT, HOUSING, PROPS, STATIONS, TOWN, XMAS_END, ellipse, fenceRow, get, pathDown, prop, rect, set, shore }) => {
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

return {};
};
