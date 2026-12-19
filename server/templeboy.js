'use strict';
// 🧒 temple boy (เด็กวัด): walks 12% faster, carries a ปิ่นโต (a separate small store), helps a monk on the alms
// round (×1.35 for both), gets 2 free "ข้าวก้นบาตร" a day after 11:30, does temple chores, 90-second errands, feeds the
// temple dog/cat until they trust you (adopt at 100), and at Lv.5 earns <ศิษย์ก้นกุฏิ>. State on the player: a.tb (fresh()).
const r = n => Math.floor(Math.random() * n), pick = a => a[r(a.length)];
const SPEED = 1.12, ESCORT_R = 4, ESCORT_MUL = 1.35, MEALS = 2, MEAL_H = 11.5, KUTI_LV = 5, KUTI_HUNGER = .85, KUTI_XP = 1.2;
const pintoCap = L => L >= 3 ? 10 : 4;
const isAlmsHour = h => h >= 5 && h < 10;   // the game's alms round (monks go out 05:00–10:00)
// chores in the temple grounds (offsets from TEMPLE.x/y), by day
const CHORE_SPOTS = [[6, 16.5], [12, 16.5], [24, 13.5], [30, 16.5], [33, 17], [8, 21], [30, 26.5], [36, 24], [3, 28.5], [10, 28.5], [4, 4], [9, 6]];
const CHORES = [
  { k: 'sweep', icon: '🧹', name: 'กวาดลานวัด', done: 'ลานวัดสะอาดเอี่ยม', pay: 70 },
  { k: 'bowl', icon: '🥣', name: 'ล้างบาตร', done: 'ล้างบาตรสะอาดใส', pay: 80 },
  { k: 'mango', icon: '🥭', name: 'เก็บมะม่วงสุกข้างกุฏิ', done: 'ได้มะม่วงสุกหอมๆ', pay: 50, item: 'mango' },
];
const ERRANDS = [
  { k: 'pinto', icon: '🍱', name: 'วิ่งส่งปิ่นโตให้ลุงจุก', st: 'staff_beggar', who: 'ลุงจุก', done: 'ลุงจุกยิ้มแก้มปริ "ขอบใจนะหลาน ข้าวยังอุ่นอยู่เลย"', pay: 160 },
  { k: 'incense', icon: '🕯️', name: 'วิ่งรับธูปเทียนจากช่างโต', st: 'workshop', who: 'ช่างโต', done: 'ช่างโตยื่นธูปเทียนให้ "รีบเอาไปถวายวัดเลยไอ้หนู"', pay: 160 },
];
const ERRAND_MS = 90e3;
const PETS = {   // the temple's own dog and cat (NPCs that wander the grounds); feed them until 100 to adopt
  dang: { name: 'เจ้าด่าง', species: 'bangkaew', icon: '🐕', home: [10, 22.5], skill: 'วิ่งเก็บของให้: เก็บของ/ทำงานได้จากไกลขึ้น 2 ช่อง' },
  som: { name: 'เจ้าส้ม', species: 'tabby', icon: '🐈', home: [38, 24.5], skill: 'นอนตักอุ่นใจ: หิวช้าลง 10%' },
};
const FEED = { tb_rice: 15, mango: 10, khaotom: 8, kanomthai: 5 }, FEED_CD = 20e3;
const fresh = () => ({ pinto: [], meals: 0, day: '', aff: { dang: 0, som: 0 }, adopted: [], esc: '', chores: null, err: null, kuti: 0, help: 0 });
function newDay(s, dk) { if (s.day !== dk) { s.day = dk; s.meals = 0; } }
function makeChores(until) { const sp = [...CHORE_SPOTS].sort(() => Math.random() - .5), n = 3 + r(2); return { until, ch: Array.from({ length: n }, (_, i) => ({ k: CHORES[i % CHORES.length].k, x: sp[i][0] + .5, y: sp[i][1], done: 0 })) }; }
const canMeal = (s, h) => h >= MEAL_H && s.meals < MEALS;
function pintoAdd(s, L, id) { if (s.pinto.length >= pintoCap(L)) return false; s.pinto.push(id); return true; }
function feed(s, k, item, t) {
  const p = PETS[k]; if (!p || !FEED[item]) return { err: 'food' };
  if ((s.fedAt?.[k] || 0) > t) return { err: 'cd' };
  s.fedAt = { ...s.fedAt, [k]: t + FEED_CD }; s.aff[k] = Math.min(100, (s.aff[k] || 0) + FEED[item]);
  return { aff: s.aff[k], ready: s.aff[k] >= 100 && !s.adopted.includes(k) };
}
const errand = () => ({ ...pick(ERRANDS) });
const errandLate = (e, t) => t > e.until;
const kutiDue = L => L >= KUTI_LV;
const xpMul = (a, c) => a.kuti && (c === 'monk' || c === 'undertaker') ? KUTI_XP : 1;
const hungerMul = a => (a.kuti ? KUTI_HUNGER : 1) * (a.pet === PETS.som.species && a.tb?.adopted?.includes('som') ? .9 : 1);
const reach = a => a.pet === PETS.dang.species && a.tb?.adopted?.includes('dang') ? 2 : 0;
module.exports = { SPEED, ESCORT_R, ESCORT_MUL, MEALS, MEAL_H, KUTI_LV, KUTI_HUNGER, KUTI_XP, pintoCap, isAlmsHour, CHORE_SPOTS, CHORES, ERRANDS, ERRAND_MS, PETS, FEED, FEED_CD,
  fresh, newDay, makeChores, canMeal, pintoAdd, feed, errand, errandLate, kutiDue, xpMul, hungerMul, reach };
