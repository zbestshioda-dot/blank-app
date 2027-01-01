'use strict';
// 🎰 fish book, casino, bar, game centre. A part of server/data.js: runs once, at its place in the list there (the order matters: maps are laid out on top of each other).
module.exports = ({ AREAS, ITEMS, grid }) => {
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
  return a.id === 'sea' ? 'sea' : a.id === 'temple' ? 'temple' : a.id === 'town' && best[0] >= 100 ? 'sea' : 'lake';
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

return { ARCADE, BAR, BIG_FISH, CASINO, FISHING, FISH_COL, FISH_RARITY, RAREFISH, waterPool };
};
