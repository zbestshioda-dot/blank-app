'use strict';
// ✨ walking auras (split out of index.js, 17 Dec): the list, what the client needs to draw the luxury ones, and buying / wearing.
// index.js keeps the glue (cooldown, toasts, roster). lux_* are drawn from their emoji `p` + colour (public/werewolf.js luxTrail/luxOrbit).
const AURAS = [
  { id: 'sakura', icon: '🌸', name: 'กลีบซากุระ', cost: 15000, cur: 'lc', col: '#ff9ec4', p: '🌸' },
  { id: 'firefly', icon: '✨', name: 'หิ่งห้อยกลางคืน', cost: 30000, cur: 'lc', col: '#ffe875', p: '✨' },
  { id: 'sparkle', icon: '💎', name: 'ประกายดาว', cost: 80, cur: 'gem', col: '#8be9ff', p: '✦' },
  { id: 'rainbow', icon: '🌈', name: 'รุ้งนำทาง', cost: 150, cur: 'gem', col: '#ff8cf0', p: '🌈' },
  { id: 'coin', icon: '🪙', name: 'รัศมีทอง', cost: 120000, cur: 'lc', col: '#ffd24c', p: '🪙' },
  // 💸 luxury auras (17 Dec, Phase 2): a place for big savings to go (town money grew 57M→78M in 2 weeks). Drawn from the emoji `p`
  // + colour (werewolf.js luxAura): no new pictures. `orb` = emoji circling the body too.
  { id: 'lux_rose', icon: '🌹', name: 'กลีบกุหลาบแดง', cost: 500000, cur: 'lc', col: '#ff4d6d', p: '🌹', lux: 1 },
  { id: 'lux_gem', icon: '💎', name: 'ฝนเพชรเศรษฐี', cost: 1500000, cur: 'lc', col: '#7fe3ff', p: '💎', lux: 1 },
  { id: 'lux_fire', icon: '🔥', name: 'เปลวเพลิงมังกร', cost: 3000000, cur: 'lc', col: '#ff8a2a', p: '🔥', lux: 1, orb: 1 },
  { id: 'lux_crown', icon: '👑', name: 'มงกุฎจักรพรรดิ', cost: 7500000, cur: 'lc', col: '#ffd700', p: '👑', lux: 1, orb: 1 },
];
const AURA_FX = Object.fromEntries(AURAS.filter(x => x.lux).map(x => [x.id, { p: x.p, col: x.col, orb: x.orb || 0 }]));

// wear (buying first if not owned). Returns null for an unknown id, { err } when it can't be paid, else { def } (a.aura set).
// opt.godGems: gems are not spent (admin) · opt.pay(cost) -> true when LC was taken (it toasts by itself when short)
function wear(a, id, opt) {
  const def = AURAS.find(x => x.id === id); if (!def) return null;
  const owned = (a.auras ||= []);
  if (!owned.includes(id)) {
    if (def.cur === 'gem') { if (!opt.godGems) { if ((a.gems || 0) < def.cost) return { err: `เพชรไม่พอ (ต้องใช้ ${def.cost} 💎)` }; a.gems -= def.cost; } }
    else if (!opt.pay(def.cost)) return { err: '' };
    owned.push(id);
  }
  a.aura = id;
  return { def };
}
module.exports = { AURAS, AURA_FX, wear };
