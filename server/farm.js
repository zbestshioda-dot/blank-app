'use strict';
// 🌱 home-yard / allotment farming rules (plain numbers, no state)
// how much longer than normal a crop takes: rain halves it, drought ×1.6, each farmer tier −15%
const growMul = (rain, drought, tier) => (rain ? 0.5 : drought ? 1.6 : 1) * (1 - 0.15 * tier);
// soil tiles cost a third of the seed price each, rounded up per tile; energy: 0.8 a tile, at least 2
const soilCost = (seed, n) => ({ seed: Math.ceil(seed / 3), cost: Math.ceil(seed / 3) * n, energy: Math.max(2, Math.ceil(n * .8)) });
// ⛏️ digging your own soil with a hoe (bought once): 2 energy a cell, the dug cell is a free soil tile (worth nothing when thrown away)
const HOE_PRICE = 500, DIG_EN = 5, WATER_EN = 1, DIG_MAX = 60, DIG_MORE = 10;   // DIG_MORE = cells more for every zone of the yard that was bought (2 Jan, a player asked: it was 5, and nothing for the first six)
const digMax = a => DIG_MAX + DIG_MORE * (a.yz || []).length;
// 🚿 the can waters one cell at a time, never a whole bed (user-set 24 Dec): 1 energy a cell, so a bed costs what the old whole-bed button took (it was 5 a cell by hand)
// 🧺 the town market pays half the market price for home-grown produce (the farm buyer's old rate: that map is gone), other goods 30%
const CROP_RATE = .5;
const npcRate = (it, other) => it?.kind === 'crop' ? CROP_RATE : other;
const isDug = k => /#d\d+$/.test(String(k));
const digKey = owned => { const s = new Set(owned); let n = 1; while (s.has('gsoil#d' + n)) n++; return 'gsoil#d' + n; };
const dugCount = owned => owned.filter(isDug).length;
// 🌱 every cell is sown and picked by hand (user-set 24 Dec, no whole-bed buttons): 1 energy each, a bed costs what the old buttons took
const SOW_EN = 1, PICK_EN = 1;
const seedsOf = (a, crop) => (a.inv?.[seedId(crop)] || 0) + (freeLeft(a)[crop] || 0);   // the free ones can be held and sown too
// 🧺 job EXP, material drops, quests and the "harvests" count go by the round, not by the cell (one press used to pick a whole bed): the first cell, then again after 20 s of picking
const PICK_ROUND = 20e3;
const pickCounts = (a, t) => { if (t - (a._pkT || -1e15) < PICK_ROUND) return false; a._pkT = t; return true; };
// ⛏️ fill a soil cell in: a dug one is gone, a bought one (sold until 24 Dec) goes to the home storage and stays the player's -> true. fpos [0] = in storage
const fillIn = (a, k) => { if (a.ycrops) delete a.ycrops[k]; if (isDug(k)) { a.furniture = (a.furniture || []).filter(o => o !== k); delete a.fpos?.[k]; return false; } a.fpos = { ...(a.fpos || {}), [k]: [0] }; return true; };   // save-ok (the player filled this cell in and said yes to losing the plant)
// 🎁 free seeds every player gets once (used before paying)
const FREE_SEEDS = { carrot: 5, strawberry: 5 };
const freeLeft = a => ({ ...FREE_SEEDS, ...(a.fseed || {}) });
// plant n cells of crop: how many are free, what the rest costs; useFree writes the new count
const plantCost = (a, crop, seed, n) => { const f = Math.min(n, freeLeft(a)[crop] || 0), c = soilCost(seed, n - f); return { free: f, cost: n - f ? c.cost : 0, energy: soilCost(seed, n).energy }; };
const useFree = (a, crop, f) => { if (f > 0) a.fseed = { ...freeLeft(a), [crop]: Math.max(0, (freeLeft(a)[crop] || 0) - f) }; };
// 🌳 the plant nursery sells the tools (once each) and seeds (1 seed = 1 soil cell, a third of the crop's seed price)
const TOOL_PRICE = { hoe: 500, wcan: 300 };
const seedId = crop => 'sd_' + crop;
const seedPrice = seed => Math.ceil(seed / 3);
const shopPrice = (id, CROPS) => TOOL_PRICE[id] || (/^sd_/.test(id) && Object.hasOwn(CROPS, id.slice(3)) ? seedPrice(CROPS[id.slice(3)].seed) : 0);
// plant up to n cells: free seeds first, then seed packets from the bag -> { free, bag, n (cells planted), energy }
const plantFrom = (a, crop, n) => { const f = Math.min(n, freeLeft(a)[crop] || 0), b = Math.min(n - f, a.inv?.[seedId(crop)] || 0); return { free: f, bag: b, n: f + b }; };
const FIELD_SEEDS = 3;   // 🌱 the old big vegetable bed (gfield) takes 3 seeds a planting (same as its old seed price)
module.exports = { SOW_EN, PICK_EN, PICK_ROUND, seedsOf, pickCounts, fillIn, CROP_RATE, npcRate, FIELD_SEEDS, TOOL_PRICE, seedId, seedPrice, shopPrice, plantFrom, growMul, soilCost, HOE_PRICE, DIG_EN, WATER_EN, DIG_MAX, digMax, isDug, digKey, dugCount, FREE_SEEDS, freeLeft, plantCost, useFree };

// 👨‍🌾 a hired gardener: every cell you sow is watered at once (as well as your own can does it) and grows 15% faster. No star and no giant for his work:
// those raise what a crop sells for, and he must take money out of the town, never bring more in. One press = one real day more, GARD.max days ahead at most.
const GARD = { price: 3000, max: 7, fast: .85 }, DAY = 864e5;
const gardOn = (a, t) => (a.gdn || 0) > t;
const gardMore = (a, t) => hireMore(a.gdn, t, GARD.max);   // hired until when after one more day; 0 = full
const hireMore = (to, t, max) => { const x = Math.max(to || 0, t) + DAY; return x > t + max * DAY ? 0 : x; };
// 🧺 ป้าสอย, the hired picker (30 Dec, user ask): what got ripe before her time was up goes into the bag, or into the shipping box. No EXP, quests or medals for her work: those are for your own hands
const PICKER = { price: 3000, max: 7 };
const pickable = (a, t) => a.pk?.t ? Object.keys(a.ycrops || {}).filter(k => { const pl = a.ycrops[k]; return Array.isArray(pl) && pl[1] <= t && pl[1] <= a.pk.t && a.fpos?.[k]?.[0]; }) : [];
const gardTend = (pl, t, canCut) => { if (pl[1] > t) pl[1] = t + (pl[1] - t) * (100 - canCut) / 100 * GARD.fast; };
Object.assign(module.exports, { GARD, gardOn, gardMore, gardTend, hireMore, PICKER, pickable });

// Mar–May, Jun–Aug, Sep–Nov, Dec–Feb. The fishing calendar is independent.
const gardenSeason = month => Math.floor(((month + 10) % 12) / 3);
const grade = pl => Number(pl[2] === 1) + Number(!!pl[4]) + Number(!!pl[3]);
const gradeRate = [1, 1.5, 2, 3];
const yieldBonus = pl => Number(!!pl[3]) + (pl[5] ? 2 : 0);
Object.assign(module.exports, { gardenSeason, grade, gradeRate, yieldBonus });
