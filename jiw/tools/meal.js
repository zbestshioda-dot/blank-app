'use strict';
// 🍲 What a meal is worth in the next round. node jiw/tools/meal.js
const K = require('./round'), B = require('./bedroom');
const M = { warn: [0.08, 0.14, 0.2], heavy: [1.3, 1.6, 2], sec: [0.97, 0.95, 0.93], ...JSON.parse(process.env.M || '{}') }, N = +process.env.N || 12000, base = JSON.parse(JSON.stringify(K.R));
const best = (P, gs, hs) => { let b = 0; for (const g of gs) for (const h of hs) { let a = 0; const f = P.wise(g, h); for (let i = 0; i < N; i++) a += P.play(f)[0]; b = Math.max(b, a / N); } return b; };
const both = () => [best(K, [0.5, 1, 1.5], [75, 90, 120]), best(B, [0.25, 0.5, 0.75], [4, 5, 6])];
if (require.main === module) {
  const z = both(); console.log('อาหาร | ครัว | ห้องนอน'); console.log(`ไม่กิน | ${z.map(x => x.toFixed(0)).join(' | ')}`);
  for (const [n, set] of [['ทอด: แรงดี', s => { K.R.heavy = base.heavy * M.heavy[s]; }], ['ย่าง: ตัวเบา', s => { K.R.sec = base.sec.map(x => x * M.sec[s]); }], ['ต้ม: ตาสว่าง', s => { K.R.warn = base.warn.map(x => x + M.warn[s]); B.B.grace = M.warn[s]; }]])
    for (const s of [0, 2]) { Object.assign(K.R, JSON.parse(JSON.stringify(base))); B.B.grace = 0; set(s); const r = both(); console.log(`${n} ขั้น ${s + 1} | ${r.map((x, i) => `${x.toFixed(0)} (${x >= z[i] ? '+' : ''}${(100 * (x / z[i] - 1)).toFixed(0)}%)`).join(' | ')}`); }
}
module.exports = { M };
