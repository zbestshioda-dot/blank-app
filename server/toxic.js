'use strict';
// ☠️ ป่าพิษ rules: each visit rolls its own rocks, ore and dead trees; hitting them with a pickaxe costs energy and gives ore chips.
// Without a PPE suit the air takes health every second. Zombies wander and only chase players inside their range.
// Pure (no sockets/DB) so toxic.test.js can run it.
const CFG = {
  rocks: 34, ores: 12, trees: 22,
  ore: [['cu', 60], ['ag', 26], ['au', 11], ['di', 3]],           // ore kinds by weight (rarer = deeper colour)
  hp: { rock: 3, cu: 4, ag: 5, au: 6, di: 8 },                      // hits with a +1 pickaxe
  energy: { rock: 1.2, ore: 2.2 },                                   // per hit (mining is hard work)
  reach: 1.7, hitMs: 350,
  drain: 1.2,                                                        // health lost per second without PPE
  zombies: 5, aggro: 6, leash: 9, bite: .85, biteMs: 2500, dmg: 4,   // (was 1.5 s / 6: a zombie on you while mining took 100 health in ~30 s)  // dmg: health per bite (PPE upgrades soften it)
};
const pickW = (r, ws) => { let x = r() * ws.reduce((t, w) => t + w[1], 0); for (const [k, w] of ws) if ((x -= w) < 0) return k; return ws[0][0]; };
// tiles: walkable [x, y] list of the area; avoid: points to keep clear (the gate)
function roll(tiles, avoid = [], rnd = Math.random) {
  const used = new Set(), nodes = [];
  const free = () => { for (let k = 0; k < 60; k++) { const [x, y] = tiles[Math.floor(rnd() * tiles.length) % tiles.length], key = x + ',' + y;
    if (used.has(key) || avoid.some(([ax, ay]) => Math.hypot(ax - x, ay - y) < 4)) continue; used.add(key); return [x + .5, y + .5]; } return null; };
  const put = (k, n) => { for (let i = 0; i < n; i++) { const p = free(); if (p) nodes.push({ i: nodes.length, k, x: p[0], y: p[1], hp: CFG.hp[k] || 0 }); } };
  put('rock', CFG.rocks); for (let i = 0; i < CFG.ores; i++) put(pickW(rnd, CFG.ore), 1); put('tree', CFG.trees);
  return nodes;
}
// one swing: pickLv 0 = no pickaxe. Returns { err } or { energy, broke, got: { itemId: n } }
function hit(n, pickLv, energy, rnd = Math.random) {
  if (!n || n.k === 'tree' || n.hp <= 0) return { err: 'ตีตรงนี้ไม่ได้' };
  if (!pickLv) return { err: 'ต้องมี ⛏️ อีเต้อ ซื้อที่ 🔨 โรงช่างคราฟ' };
  const cost = n.k === 'rock' ? CFG.energy.rock : CFG.energy.ore;
  if (energy < cost) return { err: 'พลังงานไม่พอ พักกินอะไรก่อน' };
  n.hp -= 1 + Math.floor(pickLv / 3);   // +3 already breaks rocks faster (was /4: +2 and +3 bought nothing for mining)
  const got = {};
  if (n.hp <= 0) {
    if (n.k === 'rock') { if (rnd() < .25) got.or_cu = 1; if (rnd() < .04) got['pt_mine_' + (rnd() < .8 ? 'g' : 'y')] = 1; }
    else { got['or_' + n.k] = 1 + (rnd() < .35 + pickLv * .04 ? 1 : 0); if (rnd() < .15) got['pt_mine_' + pickW(rnd, [['g', 50], ['y', 30], ['p', 15], ['r', 5]])] = 1; }   // (was 8%, red 0.8% of that: ~1 red part per 100 visits)
  }
  return { energy: cost, broke: n.hp <= 0, got };
}
// health lost this second: none with any PPE suit
const drain = ppeLv => ppeLv > 0 ? 0 : CFG.drain;
// a zombie bite, softened by the PPE suit's upgrades (bonus 0..0.9)
const bite = ppeBonus => Math.max(2, Math.round(CFG.dmg * (1 - ppeBonus * .8)));
module.exports = { CFG, roll, hit, drain, bite };
