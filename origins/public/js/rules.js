// The rules of the fight as plain functions: no screen, no clock. Test: node origins/tools/rules.test.js
const Rules = (D => ({
  expFor: lv => Math.round(40 * lv ** 2.1),
  life: lv => D.HERO.hp + D.HERO.hpLv * lv,
  attack: (sword, lv) => sword * (1 + D.HERO.atkLv * lv),
  damage: (atk, move, double) => Math.max(1, Math.round(atk * move * (double ? 2 : 1))),
  foeLife: (blows, atk, boss) => Math.round(blows * atk * (boss ? D.DROP.boss : 1)),
  coins: map => Math.round(5 + .55 * (map - 1)),
  exp: lv => 4 + 2 * lv,
  // what falls: always coins, sometimes a piece; a leader surely gives three
  drops(foe, map, boss, rnd = Math.random) {
    const out = [{ k: 'coin', n: Rules.coins(map) * (foe.coins || (boss ? 6 : 1)) }];
    if (foe.rareAt) { out.push({ k: 'part', name: foe.drop, n: 3 }); if (rnd() < foe.rareAt) out.push({ k: 'rare', name: foe.rare, n: 1 }); return out; }
    if (boss) out.push({ k: 'part', name: foe.drop, n: 2 }, { k: 'rare', name: foe.rare, n: 1 });
    else { const r = rnd(); if (r < D.DROP.rare) out.push({ k: 'rare', name: foe.rare, n: 1 }); else if (r < D.DROP.rare + D.DROP.common) out.push({ k: 'part', name: foe.drop, n: 1 }); }
    return out;
  },
  // what a recipe still lacks; empty = you can make it
  lacks: (need, bag) => Object.entries(need).filter(([k, n]) => (bag[k] || 0) < n).map(([k, n]) => [k, n - (bag[k] || 0)]),
  make(need, bag) { if (Rules.lacks(need, bag).length) return 0; for (const k in need) bag[k] -= need[k]; return 1; },
  // is somebody at (dx, dz) from the striker inside the blow? dx is measured along the way they face
  inReach: (m, dx, dz) => Math.abs(dz) < 27 && dx < m.reach && dx > (m.back || m.round ? -m.reach : -14),
  // is (x, z) on the red ground of a blow?
  onMark: (m, x, z) => m.len ? (x - m.x) * m.dir > -20 && (x - m.x) * m.dir < m.len && Math.abs(z - m.z) < m.rz : ((x - m.x) / m.rx) ** 2 + ((z - m.z) / m.rz) ** 2 < 1,
  // a roll makes you untouchable for a while; early in it, it is a perfect one
  rolled: ms => ms >= D.HERO.safe[0] && ms <= D.HERO.safe[1] ? (ms <= D.HERO.perfect ? 'perfect' : 'safe') : '',
  grow(p, exp) { p.exp += exp; let up = 0; while (p.lv < 30 && p.exp >= Rules.expFor(p.lv)) { p.exp -= Rules.expFor(p.lv); p.lv++; up++; } return up; },
}))(typeof D === 'undefined' ? require('./data.js') : D);
if (typeof module !== 'undefined') module.exports = Rules;
