// The rules of the fight as plain functions: no screen, no clock. Test: node origins/tools/rules.test.js
const Rules = (D => ({
  expFor: lv => Math.round(40 * lv ** 2.1),
  life: lv => D.HERO.hp + D.HERO.hpLv * lv,
  attack: (sword, lv, plus = 0) => sword * (1 + D.HERO.atkLv * lv) * (1 + D.PLUS.atk * plus),
  damage: (atk, move, double) => Math.max(1, Math.round(atk * move * (double ? 2 : 1))),
  foeLife: (blows, atk, boss) => Math.round(blows * atk * (boss ? D.DROP.boss : 1)),
  coins: map => Math.round(5 + .55 * (map - 1)),
  exp: lv => 4 + 2 * lv,
  // what falls: always coins, sometimes a piece; a leader surely gives three
  drops(foe, map, boss, rnd = Math.random) {
    const out = [{ k: 'coin', n: Rules.coins(map) * (foe.coins || (boss ? 6 : 1)) }];
    if (rnd() < D.DROP.gem) out.push({ k: 'rare', name: D.DROP.gemName, n: 1 });
    if (foe.rareAt) { out.push({ k: 'part', name: foe.drop, n: 3 }); if (rnd() < foe.rareAt) out.push({ k: 'rare', name: foe.rare, n: 1 }); return out; }
    if (boss) out.push({ k: 'part', name: foe.drop, n: 2 }, { k: 'rare', name: foe.rare, n: 1 });
    else { const r = rnd(); if (r < D.DROP.rare) out.push({ k: 'rare', name: foe.rare, n: 1 }); else if (r < D.DROP.rare + D.DROP.common) out.push({ k: 'part', name: foe.drop, n: 1 }); }
    return out;
  },
  // ---- things. A cooked dish carries its stars in its name: 'ต้มยำกุ้ง★3'
  base: k => k.split('★')[0], stars: k => +k.split('★')[1] || 0, thing: k => D.THINGS[Rules.base(k)],
  usable: k => ['food', 'med', 'weapon'].includes(Rules.thing(k)?.kind),
  have: (k, ...stores) => stores.reduce((n, s) => n + (s[k] || 0), 0),
  slots: s => Object.values(s).reduce((n, v) => n + Math.ceil(v / D.STACK), 0),
  fits: (s, k, n, size) => Rules.slots({ ...s, [k]: (s[k] || 0) + n }) <= size,
  // what a recipe still lacks in the bag and the chest together; empty = you can make it
  lacks: (need, ...stores) => Object.entries(need).filter(([k, n]) => Rules.have(k, ...stores) < n).map(([k, n]) => [k, n - Rules.have(k, ...stores)]),
  pay(k, n, ...stores) { for (const s of stores) { const q = Math.min(n, s[k] || 0); if (q) { s[k] -= q; n -= q; if (!s[k]) delete s[k]; } } return !n; },
  make(need, ...stores) { if (Rules.lacks(need, ...stores).length) return 0; for (const k in need) Rules.pay(k, need[k], ...stores); return 1; },
  // what the missing pieces cost; 0 = some of them nobody sells
  priceOf: lacks => lacks.every(([k]) => D.THINGS[k].buy) ? lacks.reduce((c, [k, n]) => c + D.THINGS[k].buy * n, 0) : 0,
  bagPrice: i => D.BAGS[i].buy - D.BAGS[i - 1].buy / 2,         // the old one goes back for half
  // the materials go from the bag to the chest, what you use in a fight stays
  stow(bag, chest) { let n = 0; for (const k of Object.keys(bag)) if (!Rules.usable(k)) { chest[k] = (chest[k] || 0) + bag[k]; n += bag[k]; delete bag[k]; } return n; },
  // ---- the garden. A plot: null = grass, {} = dug, { c, g, at, wet } = crop, ms grown up to `at`, watered or not (dry = half as fast)
  grown: (q, now) => q.g + Math.max(0, now - q.at) * (q.wet ? 1 : .5),
  growLeft: (q, now) => Math.max(0, D.CROPS[q.c].min * 60000 - Rules.grown(q, now)) * (q.wet ? 1 : 2),
  plotJob: (q, now) => !q ? 'dig' : !q.c ? 'sow' : !Rules.growLeft(q, now) ? 'pick' : q.wet ? '' : 'water',
  water(q, now) { q.g = Rules.grown(q, now); q.at = now; q.wet = 1; },
  // ---- the house: { room: 0..4, kitchen, work, pet } = pieces standing
  built: (h, k) => (h?.[k] || 0) >= 4,
  rooms: h => D.YARD.lots.filter(l => l.room && Rules.built(h, l.k)).length,
  chest: h => D.CHEST + 20 * Rules.rooms(h), plots: h => D.YARD.plots.n + D.YARD.plots.more * Rules.rooms(h),
  // the forge: n = steps done, fails = tries lost in a row on this step
  chance: (n, fails) => Math.min(100, D.PLUS.chance[n] + D.PLUS.luck * fails),
  forge(n, fails, rnd = Math.random) { return rnd() * 100 < Rules.chance(n, fails) ? [n + 1, 0] : [n, fails + 1]; },
  // is somebody at (dx, dz) from the striker inside the blow? dx is measured along the way they face
  inReach: (m, dx, dz) => Math.abs(dz) < 27 && dx < m.reach && dx > (m.back || m.round ? -m.reach : -14),
  // is (x, z) on the red ground of a blow?
  onMark: (m, x, z) => m.len ? (x - m.x) * m.dir > -20 && (x - m.x) * m.dir < m.len && Math.abs(z - m.z) < m.rz : ((x - m.x) / m.rx) ** 2 + ((z - m.z) / m.rz) ** 2 < 1,
  // a roll makes you untouchable for a while; early in it, it is a perfect one
  rolled: ms => ms >= D.HERO.safe[0] && ms <= D.HERO.safe[1] ? (ms <= D.HERO.perfect ? 'perfect' : 'safe') : '',
  grow(p, exp) { p.exp += exp; let up = 0; while (p.lv < 30 && p.exp >= Rules.expFor(p.lv)) { p.exp -= Rules.expFor(p.lv); p.lv++; up++; } return up; },
}))(typeof D === 'undefined' ? require('./data.js') : D);
if (typeof module !== 'undefined') module.exports = Rules;
