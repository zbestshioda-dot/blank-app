'use strict';
// 🎣 Fishing in the water jar: the fish bolts left / right / down, answer the other way in time. Three threads for the whole trip.
// A caught fish can go in the basket (safe) or on the hook as bait for the next bigger one. node jiw/tools/fish.js
const F = { win: [1.5, 1.25, 1.05, 0.94, 0.86], moves: [4, 5, 6, 7, 8], threads: 3, ...JSON.parse(process.env.F || '{}') };
const N = +process.env.N || 20000; let seed = 3; const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32, nrm = () => Math.sqrt(-2 * Math.log(rnd() + 1e-9)) * Math.cos(6.2832 * rnd());
const WHO = { 'พอเล่นได้': [0.72, 0.17, 0.06], 'เล่นเป็น': [0.58, 0.12, 0.03] };   // seconds to answer, spread, wrong button (a guess, not measured on people)
const trip = (w, stop) => { let th = F.threads, t = 0; for (let k = 0; k < 5; k++) { for (let i = 0; i < F.moves[k]; i++) { const r = w[0] + w[1] * nrm(); t += Math.min(r, F.win[k]) + 0.45; if (r > F.win[k] || rnd() < w[2]) if (--th <= 0) return [k, 0, t]; } if (k + 1 >= stop) return [k + 1, 1, t]; } };
if (require.main === module) {
  console.log('ใคร | ตั้งใจหยุดที่ตัวที่ | สำเร็จ | วินาที');
  for (const w in WHO) for (let s = 1; s <= 5; s++) { let a = 0, t = 0; for (let i = 0; i < N; i++) { const r = trip(WHO[w], s); a += r[1]; t += r[2]; } console.log(`${w} | ${s} | ${(100 * a / N).toFixed(0)}% | ${(t / N).toFixed(0)}`); }
}
module.exports = { F };
