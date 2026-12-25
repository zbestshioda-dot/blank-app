// Every number of the fight. Source: origins/docs/GDD.md part 5. Units: the screen is 390 high, the hero 96.
const D = {
  VIEW: 390, GROUND: [270, 352],                       // how far up and down the path you can walk
  HERO: { speed: 175, hp: 100, hpLv: 12, atkLv: .02, sta: 100, staBack: 15, roll: 20, rollMs: 420, rollSpeed: 330, safe: [30, 330], perfect: 230 },
  SWORDS: [{ name: 'ดาบไม้', atk: 6, pic: 0 }, { name: 'ดาบทุ่งนา', atk: 10, pic: 1, need: { 'ฟันหนู': 8, 'ไม้': 5, 'เหล็ก': 3 } }],
  ITEM: { 'ฟันหนู': 16, 'หางหนูขาว': 18, 'ก้ามปู': 20, 'ก้ามปูแดง': 21, 'ฟางวิญญาณ': 22, 'หัวใจฟาง': 23, 'ไม้': 24, 'เหล็ก': 26, 'มงกุฎหนู': 19 },   // which picture of items.webp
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
  PILL: { n: 3, heal: .3, cd: 10000 },
  FOES: {   // hp = how many plain blows of a hero of the same level; hurt = part of the hero's life
    rat: { name: 'หนูนา', hp: 4, speed: 62, warn: 900, reach: 74, hurt: 1 / 8, rest: 900, h: 72, drop: 'ฟันหนู', rare: 'หางหนูขาว' },
    crab: { name: 'ปูโกรธ', hp: 5, speed: 44, warn: 1000, reach: 80, hurt: 1 / 5, rest: 1100, h: 56, drop: 'ก้ามปู', rare: 'ก้ามปูแดง' },
    crow: { name: 'หุ่นไล่กาผีสิง', hp: 5, speed: 54, warn: 950, reach: 78, round: 1, hurt: 1 / 6, rest: 1200, h: 92, drop: 'ฟางวิญญาณ', rare: 'หัวใจฟาง' },
    king: { name: 'พญาหนู', hp: 45, speed: 52, reach: 118, h: 160, drop: 'ฟันหนู', rare: 'มงกุฎหนู', rareAt: .18, coins: 10, exp: 10 },
  },
  // the king's blows: warn = red ground before it (ms), rx / rz = its size, hurt = part of the hero's life, open = how long he rests after it
  KING: { slam: { warn: 1000, fly: 520, rx: 100, rz: 36, hurt: 1 / 3, open: 1700 }, swing: { warn: 850, rx: 104, rz: 30, hurt: 1 / 5, open: 800 }, dash: { warn: 950, len: 460, rz: 26, speed: 520, hurt: 1 / 4, open: 1300 }, call: [.66, .33],
    rage: { at: .5, quick: .82, speed: 1.25 }, end: [500, 1500, 3300, 4300] },     // half his life gone: angry, everything a bit quicker; end = lies, cries, begs, runs off (ms)
  DROP: { common: .35, rare: .08, boss: 6, bossSize: 1.45 },
  // things that break in one blow, and the scenery behind the path: [picture, x, size, mirrored]
  BREAK: { jar: { pic: 0, k: .36, coins: 3 }, crate: { pic: 2, k: .34, part: 'ไม้' } },
  MAP: { breaks: [['jar', 430, 276], ['crate', 960, 280], ['jar', 1015, 290], ['jar', 1560, 274], ['crate', 2130, 282], ['jar', 2185, 276], ['jar', 2640, 284], ['crate', 3240, 278], ['jar', 3300, 286]],
    scene: [[9, 90, .8], [7, 268, .42], [13, 520, .42], [15, 800, .78], [6, 905, .42], [6, 995, .42], [14, 1330, .4], [4, 1500, .55], [12, 1690, .45], [15, 1960, .74, -1], [6, 2060, .42], [13, 2300, .42], [8, 2470, .42], [9, 2580, .8, -1], [4, 2790, .5], [12, 3080, .45], [15, 3190, .76], [6, 3400, .42], [6, 3490, .42], [14, 3680, .42], [13, 3860, .42]],
    id: 1, name: 'คันนาหน้าบ้าน', level: 1, length: 4050, first: 100, chest: { 'ไม้': 3, 'เหล็ก': 2, coins: 20 },
    groups: [{ x: 620, foes: ['rat', 'rat', 'rat'] }, { x: 1180, foes: ['rat', 'crab', 'rat', 'crab'] }, { x: 1780, foes: ['crow', 'rat', 'rat', 'crow'] },
      { x: 2360, foes: ['crab', 'crow', 'rat', 'crab', 'rat'] }, { x: 2940, foes: ['RAT', 'rat', 'rat', 'crow'] }, { x: 3560, foes: ['KING'] }] },
};
if (typeof module !== 'undefined') module.exports = D;
