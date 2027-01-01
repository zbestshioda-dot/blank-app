'use strict';
// Static game data: maps, stations, items, careers. Tile units everywhere.
// Here: the grid, its helpers and the list of the parts (server/data_*.js). They run one after the other, in this order; each gets the names it
// needs and returns what it gives. Never change the order: maps are laid out on top of each other, items get their places by order.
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
const YX0 = RX0 + 10 * 18 + 4;                           // (the home yards stood here until 28 Dec; now data_yards.js yardAt)
const W = YX0 + 4 * 34, H = 215 + 19 * 18;   // (215 -> 557: big house rooms, 3 per home, 6 per row: 38 homes)   // (215 -> 287: four rows of big house ground floors that grow with the home level)   // (172 -> 215: three rows for the haunted house's copies)
//   // (125 -> 172: room for the floors and yards of houses 13-24)   // rows 90+ : the town's south district (amusement park + football ground)                          // 6 columns of interiors + 4 columns of upstairs floors (house expansions) + the yards

// ---------------------------------------------------------------- grid helpers
// tile codes: . grass  = road  , sidewalk  c cobble path  k plaza bricks  w water  p pier/bridge
//             s sand  m meadow  f soil  B building  T tree  o solid prop  g solid prop on grass (drawn as grass)  # wall  i floor  D door mat  ' ' void
const grid = Array.from({ length: H }, () => Array.from({ length: W }, () => ' '));
const POSTBOOK = require('./posts').book(W);   // 🪧 small things whose foot, not whole tile, stops a player
const set = (x, y, c) => { if (x >= 0 && y >= 0 && x < W && y < H) { grid[y][x] = c; POSTBOOK.gone(x, y); } };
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
const prop = (s, x, y, solid = true) => { const q = { s, x, y }; PROPS.push(q); if (solid) { set(Math.floor(x), Math.floor(y - 0.5), solid === 'grass' ? 'g' : 'o'); POSTBOOK.one(q); } };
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
// a convenience-store branch
const CS = (id, spr, x, front, name, extra = {}) => B(id, spr, x, front, { label: `ร้านสะดวกซื้อ 24 ชม. · ${name}`, icon: '🏪', st: id, stype: 'cstore', rk: 'cstore', layout: id, late: true, ...extra });

require('./data_town')({ B, BUILDINGS, CS, DIRT, HOUSING, PROPS, STATIONS, TOWN, XMAS_END, ellipse, fenceRow, get, pathDown, prop, rect, set, shore });   // 🏙️ the town map: roads, buildings, signs
const { GATES, HOME_FLOORS, HOME_LV, HOME_STYLES, HOME_TIERS, HOME_WALLS, HOUSE_PRICES, HOUSE_RENT, HOUSE_SPRITES } = require('./data_homes')({ B, CS, HOUSING, STATIONS, ellipse, fenceRow, prop, rect, shore });   // 🏡 the village: homes for sale, levels, floors, walls
const { TREES, TREE_KINDS } = require('./data_green')({ ATLAS, B, BUILDINGS, H, HOUSING, PROPS, RX0, STATIONS, TOWN, fenceRow, get, grid, prop, rand, rect, rng, set, skip });   // 🌳 trees, gardens, fences
const {
  ADMINROOM, FLOOR_PRICE, GYM, GYM_FADE, GYM_GRACE, GYM_PASS, HAUNT, HOUSE_FLOORS, HOUSE_LV_SIZE, HROOM, NORTH_FRONT, PASS, ROOMS, VX, houseRect,
} = require('./data_rooms')({ ATLAS, B, BUILDINGS, HOUSE_PRICES, HOUSE_RENT, HOUSE_SPRITES, RX0, SPR, STATIONS, TEMPLE, get, rect, set });   // 🚪 every room inside the buildings, laid out in slots
const { GHQ_MAX, GHQ_ROOMS, GHQ_YARDS, YARD, YARDS, floorRoom, yardZone, zoneNext } = require('./data_yards')({ B, BUILDINGS, GATES, ROOMS, SPR, STATIONS, TREES, TREE_KINDS, grid, pathDown, rect, set });   // 🏡 home yards, gang HQ rooms
const { ENERGY_MUL, JOB_PAY_MUL, POOL, RIDES } = require('./data_park')({ PARK, PROPS, STATIONS, TREES, TREE_KINDS, grid, prop, rect, set });   // 🎡 the amusement park
require('./data_temple')({ GATES, PROPS, STATIONS, TEMPLE, TREES, get, prop, rect, set });   // 🛕 the temple grounds
require('./data_streets')({ B, BUILDINGS, HOUSING, NORTH_FRONT, PARK, PROPS, STATIONS, TREES, TREE_KINDS, VX, fenceRow, get, prop, rect, set });   // 🚶 pavements, lakeside, round after round of dressing up
const { FOOTBALL, PARK_ARCH } = require('./data_south')({ ATLAS, BUILDINGS, FIELD, GATES, HOME_STYLES, PROPS, RANCH, SPR, STATIONS, TOWN, TREES, TREE_KINDS, get, prop, rect, set });   // ⚽ the football ground and the south district
const { FAIR, LK, TOXIC } = require('./data_fair')({ ATLAS, GATES, HAUNT, PROPS, STATIONS, TEMPLE, TREES, prop, rect, set });   // 🏮 Loy Krathong, temple fair, toxic forest
const { AREAS, LAKE_EDGE, NB_SPAWN, RADIUS, SOLID, SPAWN, TILES, ZONES, areaAt, blocked, roomAt, setTile, zoneAt } = require('./data_areas')({
  ATLAS, BUILDINGS, FIELD, GHQ_YARDS, H, HOUSING, LK, PARK, PROPS, ROOMS, STATIONS, TEMPLE, TOWN, TOXIC, TREES, W, YARDS, get, grid, set,
});   // 🗺️ which area / room / tile a spot is in, what blocks, street life
const { CLK, CLOCK, clkAt, clockSwitchAt, dayAt, gameRate, hourAt, minsTo, setClockSwitch } = require('./data_time')();   // 🕐 the game's clock and calendar
const {
  BALLOONS, CSTORE, DESK_OF, DOCTOR, DOGQ, GHOST, HOURS, ICU, JAIL, JOBGAMES, MONTHS, MONTH_DAYS, PSHOP, SHIFT, STOCK, STOCKS, SWEETS, TEMPLEQ,
  THIEFQ, TSHOP, UTIL, YEAR0, dateAt, isOpen, monthIdx,
} = require('./data_hours')({ BUILDINGS, ROOMS, dayAt });   // ⏰ stocks, small shops, opening hours, job games, crimes, bills
const { CATEGORIES, CROPS, ITEMS } = require('./data_items')();   // 🎒 every item and crop
const { ANY, CRAFTS, DUNGEON, MAT_DROPS, RECIPES, SHARD_GEMS } = require('./data_craft')();   // 🍳 recipes, workshop, treasure cave
const { AUC_LOTS, COOK, FIREWORKS, PROJECTS, PROJ_PLACE, RINGS, TREATS } = require('./data_projects')({ ATLAS, BUILDINGS, PROPS, RANCH, STATIONS, TOWN, TREES, areaAt, get, set });   // 🏗️ rings, build-the-town projects, the look of bare lawns
const { FISH, RODS, ROD_ORDER } = require('./data_fish')({ ITEMS });   // 🎣 fish and rods
const { FRAMES, PETS } = require('./data_pets')({ XMAS_END });   // 🐾 picture frames and pets
const { ARCADE, BAR, BIG_FISH, CASINO, FISHING, FISH_COL, FISH_RARITY, RAREFISH, waterPool } = require('./data_play')({ AREAS, ITEMS, grid });   // 🎰 fish book, casino, bar, game centre
const {
  CAREERS, DRIVING_TEST, EVENTS, HAPPY, JOB_COOLDOWN_MIN, LICENSES, OFFICE_TITLES, OFFICE_WAGE, POLICE, POLICE_TEST, QUIZ, RIDER, RUN,
} = require('./data_careers')();   // 💼 jobs, quizzes, licences, happiness, events
const { TOOLS, TOOL_PRICES, VEHICLES } = require('./data_gear')({ CAREERS, ITEMS, XMAS_END });   // 🛵 vehicles and job tools
const { BANK, FURNITURE } = require('./data_furniture')();   // 🛋️ furniture
require('./data_plush')({ CRAFTS, FURNITURE, ITEMS });   // 🧸 claw-machine toys at home + the giants
const { DISEASES, FOLK, FOLK_LV, FOLK_LVN, FOLK_REWARD, NPC_NAMES, TREATMENTS } = require('./data_folk')();   // 💞 illnesses, the townsfolk
const { ANGPAO, EV7, FESTS, LOOKS, NPC_LINES, OUTFITS, SHIRTS } = require('./data_outfits')();   // 👕 looks, outfits, dyes, festivals
const { ACHIEVEMENTS, LUX_TITLES, PAY_TITLE, RARITY } = require('./data_titles')({ CAREERS });   // 🏅 titles and achievements
const { EGG, FORTUNE, FORTUNES, PLANT_INDOOR, TAROT, UND } = require('./data_finish')({ POSTBOOK, BUILDINGS, CAREERS, GATES, HAUNT, ITEMS, LK, PROPS, RANCH, ROOMS, SPR, STATIONS, TREES, areaAt, blocked, get, set });   // 🧹 the town plans laid over the map, job staff, fortunes, last clean-up
const { ROOM_SIZE } = require('./data_sizes')({ PROPS, STATIONS });   // 📏 sizes next to a person
TILES.splice(0, TILES.length, ...grid.map(r => r.join('')));   // tiles changed after the first snapshot (benches, clean-ups) reach the client too
const POSTS = POSTBOOK.done({ PROPS, areaAt, solid: (x, y) => SOLID.includes(get(x, y)) }), blockedMe = (x, y, r = RADIUS) => { const shut = (a, b) => { a = Math.floor(a); b = Math.floor(b); return (SOLID.includes(get(a, b) ?? ' ')) && !POSTS.at(a, b); }; return shut(x - r, y - r) || shut(x + r, y - r) || shut(x - r, y + r) || shut(x + r, y + r); };
const layTile = (x, y, c) => { POSTS.shut(x, y); return setTile(x, y, c); };   // laid anew while the town runs: the whole tile counts again
const WALK = { RADIUS, areaAt, blocked: blockedMe };   // what steps.js needs, for players
module.exports = { POSTS, WALK, blockedMe, ROOM_SIZE, ADMINROOM, TOXIC, blocked, HAUNT, PASS, JAIL, GHOST, RANCH, GYM, GYM_PASS, GYM_GRACE, GYM_FADE, PROJECTS, PROJ_PLACE, setTile: layTile, FESTS, ANGPAO, DUNGEON, RINGS, AUC_LOTS, FIREWORKS, TREATS, CRAFTS, MAT_DROPS, SHARD_GEMS, FAIR, LK, EV7, FIELD, FOOTBALL, PARK_ARCH, ZONES, zoneAt, TAROT, FORTUNE, BALLOONS, QUIZ, PLANT_INDOOR, POOL, PSHOP, SWEETS, TSHOP, TEMPLEQ, EGG, FORTUNES, RIDES, ENERGY_MUL, JOB_PAY_MUL,
  RUN, CLOCK, gameRate, DOCTOR, ICU, FISHING, OUTFITS, LUX_TITLES, PAY_TITLE,
  LOOKS, SHIRTS, NPC_LINES, FOLK, MONTH_DAYS, MONTHS, monthIdx, dateAt, YEAR0, UTIL, POLICE_TEST, POLICE, HAPPY,
  W, H, TILES, UND, DIRT, AREAS, ROOMS, BUILDINGS, STATIONS, PROPS, TREES, GATES, CSTORE, STOCKS, STOCK, YARD, YARDS, yardZone, zoneNext, GHQ_ROOMS, GHQ_YARDS, GHQ_MAX, SPAWN, NB_SPAWN, LAKE_EDGE, RADIUS, SOLID,
  areaAt, roomAt, blocked, get DAY_MS() { return clkAt(Date.now())[0].ms; }, get TIME_OFF() { const [, x] = clkAt(Date.now()); return x - Date.now(); }, clockSwitchAt, setClockSwitch, CLK, hourAt, minsTo, dayAt, HOURS, DESK_OF, isOpen, SHIFT,
  RARITY, FISH_RARITY, RAREFISH, FOLK_LV, FOLK_LVN, FOLK_REWARD, FISH_COL, CASINO, ARCADE, BAR, XMAS_END, RODS, ROD_ORDER, PETS, DOGQ, JOBGAMES, THIEFQ, COOK, FRAMES, waterPool, ITEMS, CATEGORIES, CROPS, RECIPES, ANY, FISH, BIG_FISH, CAREERS, LICENSES, DRIVING_TEST, JOB_COOLDOWN_MIN, OFFICE_TITLES, OFFICE_WAGE, RIDER, EVENTS,
  VEHICLES, TOOLS, TOOL_PRICES, HOUSE_PRICES, HOUSE_RENT, HOME_TIERS, HOME_STYLES, HOME_LV, HOME_FLOORS, HOME_WALLS, FURNITURE, HOUSE_FLOORS, FLOOR_PRICE, HROOM, HOUSE_LV_SIZE, houseRect, floorRoom, BANK, DISEASES, TREATMENTS, NPC_NAMES, ACHIEVEMENTS,
};
