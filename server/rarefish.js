'use strict';
// 🎣 The 54 fish of 23 Dec that don't bite just anywhere (user-set: a challenge): 12 of a season, 12 of the poisoned forest, 12 of the village pond,
// 12 that need the right spot at the right hour, and the six of หิมพานต์ (★6: season + spot + hour, one of each per season and player).
// They are NOT in the tables of D.FISH: at every bite `roll` is asked first and mostly answers null (then the normal table decides), so orders of the
// fishing club never ask for one. Drawings: tools/cut_fish5.py. The page gets SETS + the items: G.fishSets, G.items[id] { set, se, hr, tod, at, wat, rain, ppe, duo, tip }.
const SEASONS = [['หน้าร้อน', '☀️', 'ก.พ.–พ.ค.'], ['หน้าฝน', '🌧️', 'มิ.ย.–ก.ย.'], ['หน้าหนาว', '❄️', 'ต.ค.–ม.ค.']];   // months of the game's calendar: 2 real days each
const seasonOf = month => month >= 1 && month <= 4 ? 0 : month >= 5 && month <= 8 ? 1 : 2;   // month 0–11
// a year's cool season runs over New Year: it belongs to the year it began in
const seasonKey = d => `${d.month === 0 ? d.year - 1 : d.year}.${seasonOf(d.month)}`;
const SETS = {   // name, picture, 💎 for all of it (D.FISH_COL), what everybody may know
  ss: { name: 'ปลาประจำฤดู', icon: '🌦️', gems: 60, how: 'ฤดูละ 4 ชนิด เปลี่ยนฤดูทุก 2 วันจริง ตกได้ทุกบ่อ ยกเว้นวัดกับป่าพิษ' },
  tx: { name: 'ปลาป่าพิษ', icon: '☠️', gems: 50, how: 'อยู่ในบ่อพิษ 3 บ่อ ใส่ชุด PPE ก่อนเข้าไป' },
  vl: { name: 'ปลาหมู่บ้าน', icon: '🏘️', gems: 40, how: 'อยู่ในบ่อของหมู่บ้านจัดสรรที่เดียว' },
  tm: { name: 'ปลาถูกที่ถูกเวลา', icon: '⏳', gems: 80, how: 'อ่านคำใบ้ ยืนให้ถูกจุด ตกให้ถูกชั่วโมง' },
  hm: { name: 'ปลาหิมพานต์', icon: '🔱', gems: 150, how: 'ถูกฤดู ถูกที่ ถูกเวลา ตกได้ตัวละครั้งต่อฤดู' },
};
// spots: [x, y, radius] or a box [x0, y0, x1, y1] on the town map, and how the book calls it
const AT = {
  light: { p: [105, 61.2, 3], name: 'สุดสะพานปลา ใต้ประภาคาร' }, north: { p: [97, 24, 102.4, 45], name: 'ริมหาดฝั่งเหนือ' }, coast: { p: [96, 0, 109, 125], name: 'ริมทะเล' },
  l1: { p: [26, 67, 3], name: 'ทะเลสาบ ท่าซ้าย' }, l2: { p: [37, 67, 3], name: 'ทะเลสาบ ท่าขวา' }, south: { p: [17, 74.6, 46, 79], name: 'ทะเลสาบ ฝั่งใต้' }, bus: { p: [44.4, 63, 50, 76], name: 'ทะเลสาบ ฝั่งที่สาย 99 จอด' },
  park: { p: [81, 52.4, 3], name: 'บ่อขวาเมือง บนสะพานไม้' }, coop: { p: [70, 55.4, 79, 59], name: 'บ่อขวาเมือง ฝั่งเล้าไก่' }, wat: { p: [198, 66, 214, 81], name: 'สระบัววัด' },
  wood: { p: [216.2, 39.4, 219.8, 44], name: 'สะพานไม้ในหมู่บ้าน' }, tox1: { p: [154.5, 68.5, 4.6], name: 'บ่อพิษขวาบน' }, tox3: { p: [130.5, 86.5, 4.6], name: 'บ่อพิษล่างสุด' },
};
const inside = (k, x, y) => { const p = AT[k]?.p; return !!p && (p.length === 3 ? Math.hypot(x - p[0], y - p[1]) <= p[2] : x >= p[0] && x <= p[2] && y >= p[1] && y <= p[3]); };
// id: [name, icon, ★, price, conditions, riddle (only for the ones the book keeps secret)]
const DAY = { tod: 'd' }, NIGHT = { tod: 'n' }, H = (a, b) => ({ hr: [a, b] }), hot = { se: 0 }, wet = { se: 1 }, cool = { se: 2 };
const LIST = {
  ss_melon: ['ปลาแตงโม', '🍉', 2, 95, hot], ss_mango: ['ปลามะม่วงน้ำดอกไม้', '🥭', 3, 260, hot], ss_songkran: ['ปลาสงกรานต์', '🔫', 4, 820, { ...hot, ...DAY }], ss_sunlion: ['ปลาสิงห์ตะวัน', '🦁', 5, 6500, { ...hot, ...H(12, 14) }],
  ss_lotusleaf: ['ปลากางร่มใบบัว', '🍃', 2, 95, wet], ss_raincoat: ['ปลาเสื้อกันฝน', '🧥', 3, 260, wet], ss_rainbow: ['ปลาสายรุ้งหลังฝน', '🌈', 4, 820, { ...wet, ...DAY }], ss_nagafire: ['พญานาคบั้งไฟ', '🐉', 5, 6900, { ...wet, ...H(19, 21) }],
  ss_scarf: ['ปลาผ้าพันคอ', '🧣', 2, 95, cool], ss_lantern: ['ปลาโคมยี่เป็ง', '🏮', 3, 270, { ...cool, ...NIGHT }], ss_mist: ['ปลาทะเลหมอก', '🏔️', 4, 900, { ...cool, ...H(5, 8) }], ss_icequeen: ['ราชินีเหมันต์', '👑', 5, 6500, { ...cool, ...H(0, 2) }],

  tx_mud: ['ปลาบู่โคลนพิษ', '🟤', 1, 40, {}], tx_shroom: ['ปลาเห็ดพิษ', '🍄', 2, 110, {}], tx_threeeye: ['ปลาสามตา', '👁️', 2, 110, {}], tx_root: ['ปลาไหลรากไม้', '🌿', 2, 120, {}],
  tx_barrel: ['ปลาถังสนิม', '🛢️', 3, 300, {}], tx_toad: ['ปลาคางคกกรด', '🐸', 3, 320, DAY], tx_gasmask: ['ปลาหน้ากากกันแก๊ส', '😷', 3, 340, { ppe: 1 }], tx_flytrap: ['ปลากาบหอยแครง', '🪴', 3, 320, DAY],
  tx_zombie: ['ปลาซอมบี้', '🧟', 4, 1100, NIGHT], tx_smoke: ['ปลาหมอกวิญญาณ', '👻', 4, 1300, H(0, 3)], tx_ore: ['ปลาแก่นแร่', '🪨', 4, 1200, { at: 'tox3' }], tx_dragon: ['พญามังกรบึงพิษ', '🐲', 5, 9500, { ...H(21, 24), at: 'tox1' }],

  vl_flipflop: ['ปลารองเท้าแตะ', '🩴', 1, 25, {}], vl_fence: ['ปลารั้วขาว', '🏡', 1, 25, {}], vl_pot: ['ปลากระถางต้นไม้', '🪴', 2, 70, {}], vl_duck: ['ปลาเป็ดยาง', '🦆', 2, 70, DAY],
  vl_cat: ['ปลาแมวส้ม', '🐱', 2, 75, {}], vl_dog: ['ปลาหมาเฝ้าบ้าน', '🐶', 3, 200, NIGHT], vl_swan: ['ปลาหงส์ขาว', '🦢', 3, 210, H(6, 10)], vl_post: ['ปลาตู้ไปรษณีย์', '📮', 3, 200, DAY],
  vl_bbq: ['ปลาปิ้งย่าง', '🍢', 4, 600, H(17, 20)], vl_madam: ['คุณนายปลาทอง', '🕶️', 4, 600, H(10, 16)], vl_guard: ['ปลา รปภ.', '👮', 4, 600, H(22, 4)], vl_mansion: ['ปลาคฤหาสน์', '🏰', 5, 5500, { ...H(20, 21), at: 'wood' }],

  tm_dawn: ['ปลารุ่งอรุณ', '🌅', 3, 400, { ...H(5, 6), at: 'light' }, 'ว่ายมารับแสงแรก ตรงที่ไฟของทะเลกำลังจะดับ'],
  tm_rooster: ['ปลาไก่ขัน', '🐓', 3, 400, { ...H(6, 7), at: 'coop' }, 'ปลุกทั้งคอก ทั้งที่ไม่มีปีก อยู่ริมบ่อที่ได้ยินเสียงไก่'],
  tm_bell: ['ปลาระฆังทอง', '🔔', 4, 1500, { ...H(7, 8), at: 'wat' }, 'เสียงแรกของวัด อย่าให้หลวงพ่อเห็น'],
  tm_pinto: ['ปลาปิ่นโต', '🍱', 3, 400, { ...H(12, 13), at: 'park' }, 'หิวพร้อมคนทั้งเมือง รออยู่ใต้สะพานไม้ในสวน'],
  tm_sunset: ['ปลาตะวันลับฟ้า', '🌇', 4, 1500, { ...H(18, 19), at: 'north' }, 'ท้องฟ้าลงมาว่ายน้ำ ที่หาดทรายฝั่งเหนือ'],
  tm_firefly: ['ปลาหิ่งห้อย', '✨', 3, 400, { ...H(20, 21), at: 'south' }, 'ไฟดวงเล็กที่น้ำดับไม่ได้ ชอบฝั่งทะเลสาบที่ไม่มีท่า'],
  tm_moon: ['ปลาจันทร์เสี้ยว', '🌙', 4, 1500, { ...H(22, 23), at: 'l2' }, 'พระจันทร์ตกน้ำ ตรงท่าที่สองของทะเลสาบ'],
  tm_slipper: ['ปลารองเท้าแก้ว', '👠', 4, 1600, { ...H(0, 1), at: 'wood' }, 'เที่ยงคืนแล้ว ใครทำหล่นไว้บนสะพานในหมู่บ้าน'],
  tm_bus: ['ปลารถเมล์ผี', '🚌', 5, 9900, { ...H(3, 4), at: 'bus' }, 'คันนี้ไม่รับผู้โดยสาร จอดริมทะเลสาบก่อนฟ้าสาง'],
  tm_reaper: ['ปลายมทูต', '💀', 5, 12000, { ...H(2, 3), at: 'tox1' }, 'มารับคนที่กลั้นหายใจไม่ไหว ในบ่อที่ไม่มีใครกล้าดื่ม'],
  tm_meteor: ['ปลาฝนดาวตก', '🌠', 5, 12000, { ...H(21, 24), at: 'light', rain: 1 }, 'ขอพรให้ทันก่อนฝนหยุด ที่ปลายสะพานปลายามค่ำ'],
  tm_pair: ['ปลาคู่รัก', '💑', 5, 9900, { ...H(19, 20), at: 'coast', duo: 1 }, 'คนเดียวตกไม่ได้ ต้องมีใครสักคนตกปลาอยู่ข้างๆ ริมทะเล'],

  hm_elephant: ['กุญชรวารี', '🐘', 6, 99999, { ...wet, ...H(5, 6), at: 'l1' }, 'ช้างทรงมงกุฎ อาบน้ำฝนที่ท่าแรกของทะเลสาบ ก่อนไก่ขัน'],
  hm_horse: ['สินธพนที', '🐴', 6, 99999, { ...hot, ...H(18, 19), at: 'light' }, 'ม้าแห่งเกลียวคลื่น ควบเข้าหาประภาคาร ตอนตะวันหน้าร้อนแตะน้ำ'],
  hm_lion: ['ราชสีห์วารี', '🦁', 6, 99999, { ...hot, ...H(12, 13), at: 'park' }, 'สิงห์แห่งสายน้ำ คำรามใต้สะพานไม้ในสวน ตอนร้อนที่สุดของหน้าร้อน'],
  hm_machanu: ['มัจฉานุ', '🐒', 6, 99999, { ...wet, ...H(22, 23), at: 'tox1' }, 'ลูกชายหนุมาน เฝ้าบ่อพิษอยู่คนเดียวในคืนหน้าฝน'],
  hm_swan: ['เหมวาริน', '🦢', 6, 99999, { ...cool, ...H(6, 7), at: 'wat' }, 'หงส์ทองลงสระบัว ในเช้าหน้าหนาว ก่อนระฆังวัดดัง'],
  hm_anon: ['ปลาอานนท์', '🐋', 6, 99999, { ...cool, ...H(3, 4), at: 'l2' }, 'ปลาที่แบกโลกไว้ทั้งใบ พลิกตัวกลางดึกหน้าหนาว ตรงท่าที่สอง'],
};
const ITEMS = Object.fromEntries(Object.entries(LIST).map(([id, [name, icon, rar, base, c, tip]]) => [id, { name, icon, kind: 'fish', base, rar, set: id.slice(0, 2), ...c, ...(tip ? { tip } : {}), spr: 'fish_' + id, img: 'fish/s/' + id }]));
const HIMMA = Object.keys(ITEMS).filter(k => ITEMS[k].rar === 6);

// is it out? c = { h: hour 0–24, day: is it day, se: season, zone: 'tox' | 'vil' | 'wat' | 'sea' | 'lake', x, y, rain, ppe, duo }
const ZONE = { tx: ['tox'], vl: ['vil'], ss: ['vil', 'sea', 'lake'] };   // (tm and hm have their own spot)
const inHours = (hr, h) => hr[0] < hr[1] ? h >= hr[0] && h < hr[1] : h >= hr[0] || h < hr[1];
const inTime = (f, c) => !(f.se !== undefined && f.se !== c.se) && !(f.hr && !inHours(f.hr, c.h)) && !(f.tod && (f.tod === 'd') !== !!c.day);
const open = (f, c) => inTime(f, c) && !(ZONE[f.set] && !ZONE[f.set].includes(c.zone)) && !(f.at && !inside(f.at, c.x, c.y)) && !(f.rain && !c.rain) && !(f.ppe && !c.ppe) && !(f.duo && !c.duo);
// chance at one bite: by ★, and the shorter its hours the more often it bites within them, so a riddle solved pays within a few visits
const P = [0, .07, .032, .015, .0055, .0014, .055], hours = f => f.hr ? (f.hr[1] - f.hr[0] + 24) % 24 || 24 : f.tod ? 12 : 24;
const chance = (f, luck = 1) => P[f.rar] * (f.rar === 6 ? 1 : Math.min(8, (24 / hours(f)) ** .7)) * (f.rar >= 3 ? Math.min(1.7, luck ** .45) : 1);
// where a cast lands: the area it is made in and the water it falls into
const zoneOf = (area, pool) => area === 'toxic' ? 'tox' : area === 'housing' ? 'vil' : pool === 'temple' ? 'wat' : pool === 'sea' ? 'sea' : 'lake';
// → the id of a special fish, or null = the normal table decides. mine = { hm_…: season it was last caught in }, max = the hardest ★ allowed (newcomers' first fish stay easy)
const free = (id, mine, key) => !(ITEMS[id].rar === 6 && mine?.[id] === key);
function roll(c, { luck = 1, mine = {}, key = '', max = 6 } = {}, rnd = Math.random) {
  let r = rnd();
  for (const id in ITEMS) { const f = ITEMS[id]; if (f.rar > max || !open(f, c) || !free(id, mine, key)) continue; if ((r -= chance(f, luck)) < 0) return id; }
  return null;
}
// the right spot at the right hour: the water tells (else a riddle solved looks like a riddle missed). → the rarest secret fish that is out here, or null
function sense(c, { mine = {}, key = '' } = {}) {
  let best = null;
  for (const id in ITEMS) if (ITEMS[id].tip && open(ITEMS[id], c) && free(id, mine, key) && !(best && ITEMS[best].rar >= ITEMS[id].rar)) best = id;
  return best;
}
// a.rf = { s: [secret fish whose spot was found: the book then writes place + hour], m: { hm_…: season it was last caught in } }
const mem = a => { const r = a.rf || (a.rf = {}); r.s = r.s || []; r.m = r.m || {}; return r; };
const found = (a, id) => { const r = mem(a); if (!ITEMS[id]?.tip || r.s.includes(id)) return false; r.s.push(id); return true; };
const STATUE = id => id.replace('hm_', 'st_');   // the piece of furniture that comes with the first of each หิมพานต์
// the everyday table of a pool (D.FISH[pool]): rod = { luck, junk }, h = hour, day = is it day, bloom = the fish bloom event
function common(table, items, { luck = 1, junk = 1, lv = 0, h = 12, day = true, bloom = 0 } = {}, rnd = Math.random) {
  const ws = table.map(([id, w]) => {
    if (id === null) return Math.max(5, w - lv) * junk;
    const it = items[id], r = it.rar || 1;
    if (it.tod && (it.tod === 'd') !== day) return 0;   // ☀️ day-only / 🌙 night-only fish
    if (it.hr && !inHours(it.hr, h)) return 0;          // 🌙 only in its game-hour window (e.g. 21:00–04:00, 02:00–04:00)
    if (r >= 3) return w * luck * (r >= 4 ? luck : 1) ** .5 * (bloom ? 2 : 1);   // rarer fish gain the most from a good rod
    return r === 2 ? w * Math.sqrt(luck) : w;
  });
  let r = rnd() * ws.reduce((s, v) => s + v, 0);
  for (let i = 0; i < ws.length; i++) { r -= ws[i]; if (r <= 0) return table[i][0]; }
  return 'sfish';
}
module.exports = { SEASONS, seasonOf, seasonKey, SETS, AT, ITEMS, HIMMA, STATUE, inside, inTime, open, chance, zoneOf, roll, sense, mem, found, common };
