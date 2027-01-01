'use strict';
// 🛖 The village on the water (docs/design/sea_village.md): decks over the open sea. South = where the boat lands, middle = the big deck with the
// fire, east = the boat market, west = the homes and the fish pens, north = the lantern tower and, behind it, the house that stays shut.
// CLOSED for now: only admins get in (sea() in town_rooms.js teleport; God mode → "หมู่บ้านกลางน้ำ"); no gate in town leads here yet.
// Its pictures = public/assets/sea.webp (tools/sea_art.py, 2 Jan, user: dress it yourself), drawn by public/seaview.js SEAV_SCENE: what belongs to a step of the repair
// stands there only once that step is done. Here: the decks, what stands there from the first day, the closed tiles (STOPS) and the stands. The repair itself = seavillage.js.
const { kit } = require('./plankit');
const SEA = { id: 'sea', kind: 'map', name: 'หมู่บ้านกลางน้ำ', x: 368, y: 0, w: 48, h: 38, open: 0 };
const X = SEA.x, Y = SEA.y, AREA = [X, Y, X + SEA.w - 1, Y + SEA.h - 1];
// every deck as [x0, y0, x1, y1] inside the map, main ways 3 wide, side ways 2
const DECKS = {
  pier: [[23, 27, 25, 35]], middle: [[16, 16, 32, 26]], tower: [[23, 10, 25, 15], [20, 6, 28, 9]],
  bridge: [[11, 20, 15, 22], [2, 20, 10, 22]], west: [[8, 23, 9, 29], [2, 30, 15, 31]], pens: [[4, 32, 4, 35], [9, 32, 9, 35], [14, 32, 14, 35], [5, 35, 13, 35]],
  market: [[33, 20, 41, 22], [42, 18, 45, 24]], shut: [[29, 7, 36, 8], [37, 6, 42, 8]],
};
// what the town mends, in order (seavillage.js STEPS): the deck that is missing until that step is done
const STAGES = [['bridge'], ['market'], ['west'], ['pens'], ['shut']];
// closed tiles under what stands on a deck (the pictures: SEAV_SCENE)
const STOPS = [[23, 7, 25, 7], [19, 21, 20, 21], [28, 24, 28, 24], [31, 17, 32, 17], [16, 17, 17, 17], [31, 25, 32, 25], [4, 22, 6, 22], [2, 31, 3, 31], [43, 18, 44, 18], [45, 19, 45, 20]];
// where one stands to mend: at the broken edge, [x, y, r]
const FIX = [[17.2, 21], [31.8, 21], [9, 22.3], [9, 31.3], [27.8, 7.9]];
// where things happen (parts 1 to 4): a foot of free deck to stand on, [x, y] on the whole map
const at = (x, y) => [X + x, Y + y], SPOTS = { board: at(27.5, 25.2), boats: [at(35.6, 20.5), at(40, 20.5), at(35.6, 22.6), at(40, 22.6)], homes: [at(5, 20.6), at(5, 30.6), at(12.6, 30.6)], tower: at(24.5, 9.4), shut: at(39.5, 7), fish: at(44, 24.5) };

function apply(ctx) {
  const K = kit(ctx, AREA, () => 'p'), { P, lay } = K, { STATIONS, GATES } = ctx;
  lay(...AREA, 'w');
  for (const L of Object.values(DECKS)) for (const [a, b, c, d] of L) lay(X + a, Y + b, X + c, Y + d, 'p');
  const put = (s, x, y, o) => P(s, X + x, Y + y, o);
  // the boat you came with · the way home
  put('d_ferry0', 27.9, 35.4, { w: 0 }); GATES.sea_in = { x: X + 24.5, y: Y + 32.5 }; GATES.town_from_sea = { x: 104.5, y: 61.4 };
  STATIONS.push({ id: 'gate_town_s', type: 'gate', to: 'town_from_sea', label: 'กลับเข้าเมือง', icon: '🏙️', x: X + 24.5, y: Y + 35.2, r: 1.5, area: 'sea' });
  // the big deck: fire and seats west
  put('campfire', 19.9, 22.2, { w: 0 });
  for (const [v, x, y, fx, face] of [['b', 19.9, 25.3, .55, 'up'], ['f', 19.9, 19.2, .55, 'down']]) {
    put('bn_wood_' + v, x, y, { w: 0 });
    for (const [i, dx] of [[0, -fx], [1, fx]]) STATIONS.push({ id: `seat_sea${v}${i}`, type: 'seat', label: 'ม้านั่งข้างกองไฟ', icon: '🪑', x: +(X + x + dx).toFixed(2), y: +(Y + y - (v === 'f' ? .25 : 1.25)).toFixed(2), r: .9, face, area: 'sea' });
  }
  for (const [a, b, c, d] of STOPS) lay(X + a, Y + b, X + c, Y + d, 'o');
  // 🔨 the board of what the village lacks, and the spot of each step (only the one of now is shown: svHides in seaview.js, stepNow in town_sea.js)
  STATIONS.push({ id: 'sea_board', type: 'seafix', label: 'ป้ายซ่อมหมู่บ้าน', icon: '🔨', x: X + 28, y: Y + 25.3, r: 1.8, area: 'sea' });
  FIX.forEach(([x, y], i) => STATIONS.push({ id: 'sea_fix' + i, type: 'seafix', fix: i, label: 'ซ่อมตรงนี้', icon: '🔨', x: X + x, y: Y + y, r: 1.7, area: 'sea' }));
  // 🐚 the boats that trade (seamarket.js): น้าพาย's own one until the pier is there, then the four of the market (shown by step: svHides in seafix.js, boatOpen in town_sea.js)
  [['phai', 'แลกปลาที่เรือน้าพาย', '🐟', 20.2, 26.3], ['veg', 'แลกของที่เรือผัก', '🥬', ...SPOTS.boats[0]], ['fish', 'แลกของที่เรือปลา', '🐟', ...SPOTS.boats[1]], ['ore', 'แลกของที่เรือแร่', '⛏️', ...SPOTS.boats[2]], ['meal', 'แลกของที่เรืออาหาร', '🍲', ...SPOTS.boats[3]]]
    .forEach(([boat, label, icon, x, y], i) => STATIONS.push({ id: 'sea_boat_' + boat, type: 'seaboat', boat, label, icon, x: i ? x : X + x, y: i ? y : Y + y, r: 1.5, area: 'sea' }));
  // 🕯️ the house nobody speaks of (seacase.js): the man on the boat, three things to find, the shut door (shown by step: scHides in public/seacase.js)
  for (const [c, label, icon, x, y] of [['hood', 'คุยกับคนบนเรือ', '🏮', 25.5, 33.6], ['book', 'ดูใต้บันไดหอ', '🔍', 24.5, 8.9], ['oar', 'ดูไม้พายเก่า', '🔍', 20.2, 26.3], ['bowl', 'ดูหลังแผ่นไม้', '🔍', 41.3, 7.2], ['door', 'บ้านที่ปิดไว้', '🚪', 39.2, 7.2]]) STATIONS.push({ id: 'sea_case_' + c, type: 'seacase', c, label, icon, x: X + x, y: Y + y, r: 1.2, area: 'sea' });
  // out at sea
  for (const [s, x, y] of [['s_rocks', 14.5, 6], ['s_rocks', 33.5, 32.5], ['s_buoy', 18.5, 36.4], ['s_buoy', 45.6, 31], ['d_rowboat', 30.6, 12.5]]) put(s, x, y, { w: 0 });
  K.rows(ctx.UND);
}
module.exports = { apply, SEA, AREA, DECKS, STAGES, SPOTS, FIX };
