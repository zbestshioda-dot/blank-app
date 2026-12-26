'use strict';
// 🏮 Loy Krathong, temple fair, toxic forest. A part of server/data.js: runs once, at its place in the list there (the order matters: maps are laid out on top of each other).
module.exports = ({ ATLAS, GATES, HAUNT, PROPS, STATIONS, TEMPLE, TREES, prop, rect, set }) => {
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

return { FAIR, LK, TOXIC };
};
