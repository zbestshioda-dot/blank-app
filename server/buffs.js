'use strict';
// 🍳 chef dishes give a buff for 20 minutes (eating it again tops the time back up). Pure so buffs.test.js can run it.
const DUR = 20 * 60e3;
const BUFFS = {
  heal: { name: 'ฟื้นเลือด', icon: '❤️‍🩹', desc: 'เลือดฟื้นเอง +2/นาที' },
  energy: { name: 'ฟื้นพลังงาน', icon: '⚡', desc: 'พลังงานฟื้นเอง +4/นาที' },
  run: { name: 'วิ่งเร็ว', icon: '👟', desc: 'เดิน/วิ่งเร็วขึ้น 20%' },
  tough: { name: 'ทำงานไม่ง่วง', icon: '💪', desc: 'ทำงานใช้พลังงานน้อยลง 30% และไม่ง่วง' },
  warm: { name: 'กันหวัด', icon: '🧣', desc: 'ไม่เป็นหวัด/ไข้หวัดใหญ่ แม้ตากฝน' },
  gEco: { name: 'พักที่ฐานแก๊ง', icon: '🛋️', desc: 'ทำงานใช้พลังงานน้อยลง 10%' },   // 🏴 from using gang HQ decor (GDUR)
  gPay: { name: 'ฮึกเหิมกับแก๊ง', icon: '💰', desc: 'ค่าจ้าง +5%' },
  gXp: { name: 'ฝึกฝีมือที่ฐาน', icon: '📚', desc: 'XP งาน +10%' },
};
const GDUR = 30 * 60e3, GKIND = { sit: 'gEco', sleep: 'gEco', food: 'gEco', drink: 'gPay', fun: 'gPay', game: 'gXp' };
function gang(a, u, t) { const k = GKIND[u]; if (!k) return null; a.bf = a.bf || {}; a.bf[k] = t + GDUR; return k; }   // -> the buff given
const FOOD = {   // the chef's dishes
  fried_rice: ['energy'], corn_soup: ['warm'], grilled_fish: ['run'], tomyum: ['warm', 'heal'], durian_sweet: ['energy', 'heal'],
  dryfish: ['tough'], omelet: ['tough'], kaprao_moo: ['tough', 'run'], milk_pudding: ['heal'], steak: ['heal', 'tough'], beef_salad: ['run', 'energy'], pork_rice: ['tough', 'energy'],
  mackerel_fry: ['energy'], goong_tomyum: ['warm', 'heal'], squid_grill: ['run'], crab_rice: ['tough', 'energy'], kaengsom: ['warm', 'energy'],
  pumpkin_soup: ['warm', 'heal'], melon_smoothie: ['energy'], berry_pudding: ['heal', 'energy'], carrot_salad: ['run', 'heal'],
  eel_grill: ['heal', 'tough'], salmon_steak: ['heal', 'run'], tuna_yum: ['run', 'tough'],
  dong_veg: ['run'], dong_fish: ['warm'], dong_egg: ['energy'], dk_fire: ['run', 'warm'], dk_sea: ['warm', 'tough'], dk_sun: ['heal', 'run'], dk_sweet: ['energy', 'heal'], dk_durian: ['tough', 'heal', 'energy'], dk_gold: ['energy', 'run', 'tough', 'heal'],
  fish_congee: ['warm', 'energy'], fish_garlic: ['energy'], fish_ball: ['run'], fish_yum: ['run', 'energy'], sea_grill: ['tough', 'energy'],
  tilapia_salt: ['energy'], catfish_grill: ['energy'], seabass_lime: ['heal'], snapper_sauce: ['tough', 'energy'], grouper_soy: ['heal', 'tough'], octopus_grill: ['run', 'energy'], ray_curry: ['tough', 'energy'], marlin_pepper: ['heal', 'tough'], trout_butter: ['run', 'energy'], suai_herb: ['heal', 'energy'], sardine_tomato: ['tough'], minnow_fry: ['run'], carp_soup: ['warm'], homok: ['heal', 'warm'], silverbarb_sweet: ['warm'], herring_grill: ['run'], moo_ping: ['tough'], pork_garlic: ['energy'], tomjued: ['heal', 'warm'], larb_moo: ['run'], green_curry: ['warm', 'energy'], beef_jerky: ['run', 'tough'], pumpkin_egg: ['heal', 'energy'], palo: ['tough'], corn_butter: ['energy'], egg_yum: ['run', 'energy'], durian_rice: ['energy'], berry_pancake: ['energy'],
};
const RATE = 2 / 60, ERATE = 4 / 60;   // heal / energy per second (energy x2, 8 Dec balance: 40 a dish was nothing next to the park)
const on = (a, k, t) => (a.bf?.[k] || 0) > t;
function eat(a, id, t) {   // -> the buffs it gave (names for the toast)
  const ks = FOOD[id]; if (!ks) return [];
  a.bf = a.bf || {}; for (const k of ks) a.bf[k] = t + DUR; return ks;
}
function tick(a, dt, t, eCap, hCap = 100) {   // regen; -> true when a buff just ran out (the client's speed has to be resent)
  if (!a.bf) return false;
  if (on(a, 'heal', t)) a.health = Math.min(hCap, a.health + RATE * dt);
  if (on(a, 'energy', t)) a.energy = Math.min(eCap, a.energy + ERATE * dt);
  if (on(a, 'tough', t)) a.awake = Math.max(0, (a.awake || 0) - dt);   // the awake clock stands still
  let gone = false; for (const k in a.bf) if (a.bf[k] <= t) { delete a.bf[k]; gone = true; }
  if (!Object.keys(a.bf).length) delete a.bf;
  return gone;
}
const speed = (a, t) => on(a, 'run', t) ? 1.2 : 1;
const spend = (a, t) => (on(a, 'tough', t) ? .7 : 1) * (on(a, 'gEco', t) ? .9 : 1);
const pay = (a, t) => on(a, 'gPay', t) ? .05 : 0, xp = (a, t) => on(a, 'gXp', t) ? 1.1 : 1;
const blocks = (a, dz, t) => on(a, 'warm', t) && (dz === 'cold' || dz === 'flu');
const view = (a, t) => Object.entries(a.bf || {}).filter(([, u]) => u > t).map(([k, u]) => [k, u]);
module.exports = { DUR, GDUR, GKIND, gang, pay, xp, BUFFS, FOOD, on, eat, tick, speed, spend, blocks, view };
