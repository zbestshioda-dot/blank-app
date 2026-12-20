'use strict';
// 🌱 home-yard / allotment farming rules (plain numbers, no state)
// how much longer than normal a crop takes: rain halves it, drought ×1.6, each farmer tier −15%
const growMul = (rain, drought, tier) => (rain ? 0.5 : drought ? 1.6 : 1) * (1 - 0.15 * tier);
// soil tiles cost a third of the seed price each, rounded up per tile; energy: 0.8 a tile, at least 2
const soilCost = (seed, n) => ({ seed: Math.ceil(seed / 3), cost: Math.ceil(seed / 3) * n, energy: Math.max(2, Math.ceil(n * .8)) });
// ⛏️ digging your own soil with a hoe (bought once): 2 energy a cell, the dug cell is a free soil tile (worth nothing when thrown away)
const HOE_PRICE = 500, DIG_EN = 5, WATER_EN = 5, DIG_MAX = 60;
const isDug = k => /#d\d+$/.test(String(k));
const digKey = owned => { const s = new Set(owned); let n = 1; while (s.has('gsoil#d' + n)) n++; return 'gsoil#d' + n; };
const dugCount = owned => owned.filter(isDug).length;
// 🎁 free seeds every player gets once (used before paying)
const FREE_SEEDS = { carrot: 5, strawberry: 5 };
const freeLeft = a => ({ ...FREE_SEEDS, ...(a.fseed || {}) });
// plant n cells of crop: how many are free, what the rest costs; useFree writes the new count
const plantCost = (a, crop, seed, n) => { const f = Math.min(n, freeLeft(a)[crop] || 0), c = soilCost(seed, n - f); return { free: f, cost: n - f ? c.cost : 0, energy: soilCost(seed, n).energy }; };
const useFree = (a, crop, f) => { if (f > 0) a.fseed = { ...freeLeft(a), [crop]: Math.max(0, (freeLeft(a)[crop] || 0) - f) }; };
module.exports = { growMul, soilCost, HOE_PRICE, DIG_EN, WATER_EN, DIG_MAX, isDug, digKey, dugCount, FREE_SEEDS, freeLeft, plantCost, useFree };
