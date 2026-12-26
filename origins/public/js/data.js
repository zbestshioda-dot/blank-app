// Every number of the fight. Source: origins/docs/GDD.md part 5. Units: the screen is 390 high, the hero 96.
const D = {
  VIEW: 390, GROUND: [270, 332],                       // how far up and down the path you can walk
  HERO: { speed: 175, hp: 100, hpLv: 12, atkLv: .02, sta: 100, staBack: 15, roll: 20, rollMs: 420, rollSpeed: 330, safe: [30, 330], perfect: 230 },
  SWORDS: [{ name: 'ดาบไม้', atk: 6, pic: 0 }, { name: 'ดาบทุ่งนา', atk: 10, pic: 1 }, { name: 'ดาบพญาหนู', atk: 11, pic: 3, heal: .03 }],
  // every thing: pic = which picture of items.webp, kind = part (for the workbench) raw (for the kitchen) food med weapon gear,
  // buy / sell in coins (none = not for sale / nobody buys it), by = who sells it, from = where else it comes from
  THINGS: {
    'ดาบไม้': { pic: 32, kind: 'weapon', note: 'แรงตี 6 ดาบเล่มแรก' }, 'ดาบทุ่งนา': { pic: 33, kind: 'weapon', note: 'แรงตี 10' }, 'ดาบพญาหนู': { pic: 35, kind: 'weapon', note: 'แรงตี 11 ล้มศัตรูแล้วเลือดฟื้น 3%' },
    'เกราะก้ามปู': { pic: 41, kind: 'gear', hp: 25, note: 'เลือด +25' }, 'ผ้าโพกทุ่งนา': { pic: 40, kind: 'gear', hp: 12, note: 'เลือด +12' },
    'ยาลูกกลอน': { pic: 12, kind: 'med', buy: 20, by: 'จันทร์', max: 5, note: 'ฟื้นเลือด 30% รอ 10 วินาที พกได้ 5' },
    'ต้มยำกุ้ง': { pic: 8, kind: 'food', slot: 'คาว', sell: 38, note: 'ตีครั้งที่ 3 ติดไฟ', need: { 'กุ้ง': 1, 'พริก': 1, 'ตะไคร้': 1 } },
    'ข้าวเหนียวหมูปิ้ง': { pic: 9, kind: 'food', slot: 'คาว', sell: 32, note: 'แรงฟื้นเร็วขึ้น 25%', need: { 'หมู': 1, 'ข้าว': 1 } },
    'กล้วยบวชชี': { pic: 10, kind: 'food', slot: 'หวาน', sell: 18, note: 'เลือดสูงสุด +10%', need: { 'กล้วย': 3 } },
    'ข้าวผัดไข่': { pic: 11, kind: 'food', slot: 'คาว', sell: 32, room: 'kitchen', note: 'แรงตี +12%', need: { 'ข้าว': 1, 'ไข่': 1, 'ผักบุ้ง': 1 } },
    'น้ำตะไคร้': { pic: 14, kind: 'food', slot: 'ดื่ม', sell: 15, room: 'kitchen', note: 'ท่าพร้อมเร็วขึ้น 8%', need: { 'ตะไคร้': 3 } },
    'พักผ่อน': { pic: 47, kind: 'rest', note: 'เลือดสูงสุด +20' },
    'ไข่': { pic: 4, kind: 'raw', buy: 16, sell: 12, by: 'แม่ช้อย' }, 'ผักบุ้ง': { pic: 7, kind: 'raw', buy: 6, sell: 4, by: 'แม่ช้อย', from: 'แปลงผัก' },
    'กุ้ง': { pic: 3, kind: 'raw', buy: 30, sell: 15, by: 'แม่ช้อย' }, 'หมู': { pic: 6, kind: 'raw', buy: 25, sell: 12, by: 'แม่ช้อย' }, 'ข้าว': { pic: 0, kind: 'raw', buy: 18, sell: 14, by: 'แม่ช้อย', from: 'แปลงผัก' },
    'พริก': { pic: 1, kind: 'raw', buy: 12, sell: 8, by: 'แม่ช้อย', from: 'โอ่งหรือแปลงผัก' }, 'ตะไคร้': { pic: 2, kind: 'raw', buy: 8, sell: 4, by: 'แม่ช้อย', from: 'โอ่งหรือแปลงผัก' }, 'กล้วย': { pic: 5, kind: 'raw', buy: 8, sell: 4, by: 'แม่ช้อย', from: 'โอ่ง' },
    'ไม้': { pic: 24, kind: 'part', buy: 6, sell: 3, by: 'ลุงหมึก', from: 'ลังไม้และหีบท้ายแมพ' }, 'ไม้ไผ่': { pic: 25, kind: 'part', buy: 5, sell: 2, by: 'ลุงหมึก', from: 'หีบท้ายแมพ' }, 'เหล็ก': { pic: 26, kind: 'part', buy: 15, sell: 7, by: 'ลุงหมึก', from: 'หีบท้ายแมพ' }, 'ผ้า': { pic: 27, kind: 'part', buy: 12, sell: 6, by: 'ลุงหมึก' },
    'ฟันหนู': { pic: 16, kind: 'part', sell: 4, from: 'หนูนา' }, 'หางหนูขาว': { pic: 18, kind: 'part', sell: 8, from: 'หนูนา นานๆ ที' }, 'ก้ามปู': { pic: 20, kind: 'part', sell: 4, from: 'ปูโกรธ' }, 'ก้ามปูแดง': { pic: 21, kind: 'part', sell: 8, from: 'ปูโกรธ นานๆ ที' },
    'ฟางวิญญาณ': { pic: 22, kind: 'part', sell: 4, from: 'หุ่นไล่กาผีสิง' }, 'หัวใจฟาง': { pic: 23, kind: 'part', sell: 8, from: 'หุ่นไล่กาผีสิง นานๆ ที' }, 'มงกุฎหนู': { pic: 19, kind: 'part', sell: 40, from: 'พญาหนู นานๆ ที' }, 'ข้าวเปลือกทอง': { pic: 28, kind: 'part', sell: 40, from: 'ทุกตัว โอกาสน้อยมาก' },
  },
  MAKE: { 'ดาบทุ่งนา': { 'ฟันหนู': 8, 'ไม้': 5, 'เหล็ก': 3 }, 'ผ้าโพกทุ่งนา': { 'ฟางวิญญาณ': 8, 'หัวใจฟาง': 2, 'ไม้': 5 }, 'เกราะก้ามปู': { 'ก้ามปู': 10, 'ไม้ไผ่': 6, 'ผ้า': 4 }, 'ดาบพญาหนู': { 'มงกุฎหนู': 3, 'ฟันหนู': 30, 'ข้าวเปลือกทอง': 3 } },
  BAGS: [{ name: 'ย่ามผ้า', n: 12, buy: 0 }, { name: 'กระบุงสะพาย', n: 18, buy: 500 }, { name: 'เป้หวาย', n: 24, buy: 2000 }], STACK: 20, CHEST: 40, BAR: [8, 3],
  // the yard. Spots: act = what the big button says, pics = [sheet, which, dx, dy, size], top = where its name stands, until = gone once that room is built
  YARD: { length: 1880, speed: 260, scene: [[6, 505, .42], [6, 810, .42], [13, 868, .4], [12, 1232, .45], [6, 1330, .42], [6, 1420, .42], [6, 1510, .42], [6, 1600, .42], [15, 1690, .74], [4, 1765, .45]],
    spots: [{ k: 'cook', name: 'กองไฟ', act: 'ทำกับข้าว', x: 505, z: 284, top: 200, until: 'kitchen', pics: [['prop', 8, 0, 0, .44]] }, { k: 'make', name: 'โต๊ะงาน', act: 'ประกอบ', x: 810, z: 280, top: 196, until: 'work', pics: [['prop', 2, 0, 0, .36], ['item', 38, 2, -66, 46]] },
      { k: 'chest', name: 'หีบ', act: 'เปิดหีบ', x: 1055, z: 284, top: 208, pics: [['item', 30, 0, -32, 74]] }, { k: 'shop', name: 'ตลาด', act: 'ซื้อขาย', x: 1165, z: 276, top: 164, pics: [['prop', 7, 0, 0, .46], ['item', 29, -2, -77, 32]] }, { k: 'out', name: 'ออกไปสู้', act: 'ออกไป', x: 1812, z: 272, top: 176, pics: [['prop', 11, 0, 0, .5]] }],
    // buildings, four pieces each: row = their row on build.webp, need = one per piece, room = counts for the chest and the garden, act = the big button once it stands
    lots: [{ k: 'room', row: 0, name: 'ห้องนอน', x: 140, z: 278, k2: .72, top: 80, room: 1, act: 'นอนพัก', gives: 'นอนพักแล้วเลือดสูงสุด +20', need: [{ 'ไม้ไผ่': 10, 'ไม้': 3 }, { 'ไม้ไผ่': 10, 'ไม้': 6 }, { 'ไม้ไผ่': 10, 'ผ้า': 4 }, { 'ไม้ไผ่': 14, 'ไม้': 6 }] },
      { k: 'kitchen', row: 1, name: 'ครัว', x: 355, z: 278, k2: .72, top: 80, room: 1, act: 'ทำกับข้าว', gives: 'ทำได้เพิ่ม 2 จาน', need: [{ 'ไม้ไผ่': 12, 'ไม้': 8 }, { 'ไม้ไผ่': 12, 'ไม้': 8 }, { 'ไม้ไผ่': 12, 'เหล็ก': 4 }, { 'ไม้ไผ่': 16, 'ไม้': 8 }] },
      { k: 'work', row: 2, name: 'โรงช่าง', x: 660, z: 278, k2: .72, top: 80, room: 1, act: 'ประกอบ', gives: 'ตีบวกดาบได้', need: [{ 'ไม้': 16, 'ไม้ไผ่': 8 }, { 'ไม้': 16, 'ไม้ไผ่': 8 }, { 'ไม้': 14, 'เหล็ก': 5 }, { 'ไม้ไผ่': 16, 'เหล็ก': 8 }] },
      { k: 'pet', row: 3, name: 'บ้านสัตว์', x: 938, z: 282, k2: .6, top: 152, gives: 'เลี้ยงลูกสัตว์ได้ 1 ตัว', need: [{ 'ไม้ไผ่': 6, 'ไม้': 2 }, { 'ไม้ไผ่': 6, 'ไม้': 2 }, { 'ไม้ไผ่': 6, 'ผ้า': 2 }, { 'ไม้ไผ่': 8 }] }],
    plots: { n: 6, more: 3, lv: 2, x: 1310, z: 280, dx: 80, dz: 23 } },
  PIECE: ['เสา', 'พื้น', 'ฝา', 'หลังคา'], HITS: 3, REST: { life: 20, min: 10 },
  // the little one in the pet house: fed once a day, grown after `days`; grown up it finds something for you every day
  BABY: { milk: 5, days: 4, kinds: { kitten: { name: 'ลูกแมว', big: 'cat' }, pup: { name: 'ลูกหมา', big: 'dog' } }, gift: ['ไม้ไผ่', 'ไม้', 'พริก', 'ตะไคร้', 'กล้วย'], n: 3 },
  // the forge: chance and price of each step; a failure loses nothing and adds 10 to the next chance
  PLUS: { atk: .05, luck: 10, chance: [100, 100, 90, 80, 70, 60, 50, 40, 30, 25], price: [80, 120, 190, 300, 460, 720, 1110, 1720, 2670, 4130] },
  // real minutes, seed price, how many you pick; not watered = half as fast, never dies
  CROPS: { 'ตะไคร้': { lv: 2, min: 10, seed: 4, n: 3, row: 0 }, 'ผักบุ้ง': { lv: 4, min: 10, seed: 4, n: 3, row: 3 }, 'พริก': { lv: 5, min: 30, seed: 8, n: 4, row: 1 }, 'ข้าว': { lv: 6, min: 120, seed: 15, n: 5, row: 2 } },
  // what the pet likes once a day; all four = its skill is ready in 3/4 of the time that day
  CARE: [{ k: 'eat', name: 'ป้อนข้าว', pic: 46, cost: 5, say: 'อร่อยจัง!' }, { k: 'ball', name: 'เล่นบอล', pic: 45, say: 'สนุกจัง!' }, { k: 'wash', name: 'อาบน้ำ', pic: 37, say: 'สะอาดแล้ว!' }, { k: 'love', name: 'ลูบหัว', pic: 23, say: 'รักนะ!' }], HAPPY: .75,
  FOOD: { mins: [8, 12, 15], burn: { n: 3, ms: 500, dmg: .4 }, sta: 1.25, hp: 1.1, atk: 1.12, cd: .92 },      // minutes for 1, 2, 3 stars; time runs only while you are out
  // on = when it hurts (ms), reach in front, back = also behind, step = how far it carries you
  MOVES: {
    hit1: { ms: 320, on: [70, 190], reach: 92, dmg: 1, step: 16, push: 14, next: 'hit2' },
    hit2: { ms: 320, on: [70, 190], reach: 92, dmg: 1, step: 16, push: 14, next: 'hit3' },
    hit3: { ms: 420, on: [200, 330], reach: 100, dmg: 1.5, step: 26, push: 60, heavy: 1 },
    spin: { ms: 390, on: [60, 330], reach: 104, back: 1, dmg: 2.4, push: 70, heavy: 1, cd: 6000, name: 'ฟันหมุน' },
    lunge: { ms: 400, on: [80, 330], reach: 96, dmg: 3, step: 170, push: 50, heavy: 1, cd: 12000, name: 'พุ่งแทง' },
  },
  ARENA: 430,          // how far from the meeting point the fight may go, both ways
  // the pet at your side, equally strong: the cat scratches and fetches even in a fight; the dog holds one enemy and barks before a blow (more time to roll)
  PETS: { cat: { name: 'แมว', cd: 20000, dmg: 3, stun: 1500, reach: 300, idle: ['stand', 'tail', 'blink', 'wash'] },
    dog: { name: 'หมา', cd: 20000, dmg: 2, stun: 3000, king: 4, reach: 300, bark: 1.25, barkCd: 2500, idle: ['stand', 'tail', 'blink', 'bored'] } },
  PILL: { n: 3, heal: .3, cd: 10000 },       // n = จันทร์ fills you up to this many before you go out, free
  FOES: {   // hp = how many plain blows of a hero of the same level; hurt = part of the hero's life
    rat: { name: 'หนูนา', hp: 4, speed: 62, warn: 900, reach: 74, hurt: 1 / 8, rest: 900, h: 72, drop: 'ฟันหนู', rare: 'หางหนูขาว' },
    crab: { name: 'ปูโกรธ', hp: 5, speed: 44, warn: 1000, reach: 80, hurt: 1 / 5, rest: 1100, h: 56, drop: 'ก้ามปู', rare: 'ก้ามปูแดง' },
    crow: { name: 'หุ่นไล่กาผีสิง', hp: 5, speed: 54, warn: 950, reach: 78, round: 1, hurt: 1 / 6, rest: 1200, h: 92, drop: 'ฟางวิญญาณ', rare: 'หัวใจฟาง' },
    king: { name: 'พญาหนู', hp: 45, speed: 52, reach: 118, h: 160, drop: 'ฟันหนู', rare: 'มงกุฎหนู', rareAt: .18, coins: 10, exp: 10 },
  },
  // the king's blows: warn = red ground before it (ms), rx / rz = its size, hurt = part of the hero's life, open = how long he rests after it
  KING: { slam: { warn: 1000, fly: 520, rx: 100, rz: 36, hurt: 1 / 3, open: 1700 }, swing: { warn: 850, rx: 104, rz: 30, hurt: 1 / 5, open: 800 }, dash: { warn: 950, len: 460, rz: 26, speed: 520, hurt: 1 / 4, open: 1300 }, call: [.66, .33],
    rage: { at: .5, quick: .82, speed: 1.25 }, end: [500, 1500, 3300, 4300] },     // half his life gone: angry, everything a bit quicker; end = lies, cries, begs, runs off (ms)
  DROP: { common: .35, rare: .08, gem: .01, gemSure: 150, gemName: 'ข้าวเปลือกทอง', boss: 6, bossSize: 1.45 },
  // things that break in one blow, and the scenery behind the path: [picture, x, size, mirrored]
  BREAK: { jar: { pic: 0, k: .36, coins: 3, raw: ['พริก', 'ตะไคร้', 'กล้วย'], rawAt: .5 }, crate: { pic: 2, k: .34, part: 'ไม้' } },
  MAP: { breaks: [['jar', 430, 276], ['crate', 960, 280], ['jar', 1015, 290], ['jar', 1560, 274], ['crate', 2130, 282], ['jar', 2185, 276], ['jar', 2640, 284], ['crate', 3240, 278], ['jar', 3300, 286]],
    scene: [[9, 90, .8], [7, 268, .42], [13, 520, .42], [15, 800, .78], [6, 905, .42], [6, 995, .42], [14, 1330, .4], [4, 1500, .55], [12, 1690, .45], [15, 1960, .74, -1], [6, 2060, .42], [13, 2300, .42], [8, 2470, .42], [9, 2580, .8, -1], [4, 2790, .5], [12, 3080, .45], [15, 3190, .76], [6, 3400, .42], [6, 3490, .42], [14, 3680, .42], [13, 3860, .42]],
    id: 1, name: 'คันนาหน้าบ้าน', level: 1, length: 4050, first: 100, chest: { 'ไม้': 3, 'เหล็ก': 2, 'ไม้ไผ่': 4, coins: 20 },
    groups: [{ x: 620, foes: ['rat', 'rat', 'rat'] }, { x: 1180, foes: ['rat', 'crab', 'rat', 'crab'] }, { x: 1780, foes: ['crow', 'rat', 'rat', 'crow'] },
      { x: 2360, foes: ['crab', 'crow', 'rat', 'crab', 'rat'] }, { x: 2940, foes: ['RAT', 'rat', 'rat', 'crow'] }, { x: 3560, foes: ['KING'] }] },
};
if (typeof module !== 'undefined') module.exports = D;
