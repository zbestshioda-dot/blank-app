// node server/monk.test.js — monk rules
const A = require('assert'), M = require('./monk');
const rice = { eat: { hunger: 30 } }, water = { eat: { hunger: 2 } }, med = { eat: { health: 5 } };
A.ok(M.mayHave('rice', rice, 8) && !M.mayHave('rice', rice, 13) && !M.mayHave('rice', rice, 3), 'meals 05–12 only');
A.ok(M.mayHave('water', water, 15) && M.mayHave('med', med, 20), 'panah + medicine after noon');
A.ok(!M.mayHave('r_milk', { eat: { hunger: 6 } }, 14), 'milk is not panah');
const D = 60e3; A.ok(!M.earnsTid({ monkAt: 1 }, 2.9 * D, D) && M.earnsTid({ monkAt: 1 }, 3 * D + 1, D) && !M.earnsTid({}, 9e9, D), 'tid after 3 days');
A.strictEqual(M.hungerMul({ career: 'chef' }, 14, 'd'), 1);
A.strictEqual(M.hungerMul({ career: 'monk' }, 14, 'd'), .55);
A.ok(Math.abs(M.hungerMul({ career: 'monk', monkFull: 'd' }, 14, 'd') - .22) < 1e-9 && M.hungerMul({ career: 'monk', monkFull: 'd' }, 9, 'd') === .55, 'full before noon: −60% in the afternoon');
A.ok(Math.abs(M.hungerMul({ career: 'chef', tid: 1 }, 14, 'd') - .9) < 1e-9, 'ทิด calm −10%');
console.log('monk ok');
