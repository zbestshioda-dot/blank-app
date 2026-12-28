'use strict';
// 🎣 fish and rods. A part of server/data.js: runs once, at its place in the list there (the order matters: maps are laid out on top of each other).
module.exports = ({ ITEMS }) => {
// fishing pools: [id, weight]. null = junk
// what bites where. The first sheet's fish keep their hand-set weights; the second sheet's join every water of their kind
// ('f' fresh, 's' sea) with a weight by rarity. The nothing-bites weight is then set so a cast is worth about
// the same on average as before (lake ~56, sea ~72), so more species never means more money.
const FISH = {
  lake:  [['sfish', 34], ['carp', 20], ['catfish', 16], ['tilapia', 24], ['snakehead', 9], ['eel', 3], ['seabass', 4], ['trout', 4], ['guppy', 3], ['goldfish', 2], ['salmon', 1.2], ['koi', 0.45], ['chest', 0.1], ['goldenfish', 0.03]],
  temple:[['sfish', 30], ['carp', 22], ['tilapia', 16], ['goldfish', 3], ['tp_tapian', 9], ['tp_lotus', 6], ['tp_merit', 1.6], ['tp_turtle', 1.2], ['tp_koi', 0.35], ['tp_naga', 0.03], ['mayorkoi', 0.03]],
  sea:   [['sardine', 26], ['mackerel', 18], ['herring', 14], ['shrimp', 9], ['crab', 6], ['squid', 9], ['puffer', 3], ['snapper', 3], ['seabass', 4],
          ['clownfish', 1.2], ['angelfish', 1.2], ['octopus', 1.2], ['grouper', 1.2], ['tuna', 1.6], ['stingray', 0.8], ['lionfish', 0.3], ['seahorse', 0.25], ['swordfish', 0.25], ['hammerhead', 0.2], ['shark', 0.35], ['chest', 0.15], ['goldenfish', 0.025]],
};
{
  const RW = [0, 9, 3.5, 1.1, 0.22, 0.02], TARGET = { lake: 56, sea: 72, temple: 60 };
  for (const [k, it] of Object.entries(ITEMS)) if (it.w) FISH[it.w === 'f' ? 'lake' : 'sea'].push([k, RW[it.rar] * (it.dr || 1)]);
  for (const [k] of FISH.sea) if (!FISH.lake.some(q => q[0] === k)) ITEMS[k].sea = 1;   // bites in the sea only (the page sends you to the right pier)
  for (const pool in FISH) {
    const wsum = FISH[pool].reduce((t, [, w]) => t + w, 0), vsum = FISH[pool].reduce((t, [id, w]) => t + w * ITEMS[id].base, 0);
    FISH[pool].unshift([null, Math.max(10, vsum / TARGET[pool] - wsum)]);
  }
}
// rods: bought from the fishing club, kept in the bag, one equipped. zone = width of the timing window, luck = how much
// more often rare (and better) fish bite, junk = how often nothing/junk bites (x the base chance)
const RODS = {
  bamboo: { name: 'เบ็ดไม้ไผ่', icon: '🎋', price: 150, zone: 0.20, bar: 0.25, luck: 1.0, junk: 1.0, desc: 'เบ็ดเริ่มต้น' },
  fiber:  { name: 'เบ็ดไฟเบอร์กลาส', icon: '🎣', price: 1500, zone: 0.24, bar: 0.29, luck: 1.25, junk: 0.75, desc: 'จังหวะกว้างขึ้นนิด ปลาหายากบ่อยขึ้น' },
  carbon: { name: 'เบ็ดคาร์บอน', icon: '🎣', price: 6000, zone: 0.28, bar: 0.33, luck: 1.55, junk: 0.55, desc: 'เบา ไว ขยะน้อยลง' },
  pro:    { name: 'เบ็ดโปรตกทะเล', icon: '🎣', price: 20000, zone: 0.33, bar: 0.37, luck: 1.9, junk: 0.4, desc: 'สำหรับปลาใหญ่ ปลาหายากบ่อยขึ้นมาก' },
  gold:   { name: 'เบ็ดทองคำ', icon: '✨', price: 75000, zone: 0.38, bar: 0.42, luck: 2.4, junk: 0.25, desc: 'แทบไม่เจอขยะ' },
  dragon: { name: 'เบ็ดมังกรทะเลลึก', icon: '🐉', price: 250000, zone: 0.44, bar: 0.48, luck: 3.2, junk: 0.12, desc: 'เบ็ดในตำนาน ปลามหากาพย์-ตำนานกินเบ็ดบ่อยที่สุด' },
};
const ROD_ORDER = Object.keys(RODS);

return { FISH, RODS, ROD_ORDER };
};
