'use strict';
// 🌱 home-yard / allotment farming rules (plain numbers, no state)
// how much longer than normal a crop takes: rain halves it, drought ×1.6, each farmer tier −15%
const growMul = (rain, drought, tier) => (rain ? 0.5 : drought ? 1.6 : 1) * (1 - 0.15 * tier);
// soil tiles cost a third of the seed price each, rounded up per tile; energy: 0.8 a tile, at least 2
const soilCost = (seed, n) => ({ seed: Math.ceil(seed / 3), cost: Math.ceil(seed / 3) * n, energy: Math.max(2, Math.ceil(n * .8)) });
module.exports = { growMul, soilCost };
