'use strict';
// 🏠 The nest: what the two upgrades do to a round, and on which day each matchbox opens. node jiw/tools/nest.js
const K = require('./round'), B = require('./bedroom');
const H = { keep: [0.5, 0.6, 0.7], heavy: [150, 190, 240], box: [30, 60, 100, 160, 240, 340, 460], up: [120, 360], curio: 30, rounds: 6, ...JSON.parse(process.env.H || '{}') };
// everything costs the same of food (kitchen) and of bits (bedroom); a round that brings home H.curio or more = that room's special piece of the day
const WHO = { 'พอเล่นได้': [K.wise(1.5, 40), B.wise(1.5, 4)], 'เล่นเป็น': [K.wise(1, 90), B.wise(0.5, 5)] };
const N = +process.env.N || 4000, set = (b, p) => { K.R.keep = H.keep[b]; K.R.heavy = H.heavy[p]; };
const avg = (w, i) => { let a = 0, c = 0; for (let k = 0; k < N; k++) { const r = (i ? B : K).play(WHO[w][i]); a += r[0]; c += r[0] >= H.curio && !r[1]; } return [a / N, 100 * c / N]; };
if (require.main === module) {
  console.log('ใคร | เบาะ/กระเป๋า | ครัว | ห้องนอน | ได้ชิ้นเด็ดต่อรอบ');
  for (const w in WHO) for (const [b, p] of [[0, 0], [2, 0], [0, 2], [2, 2]]) { set(b, p); const k = avg(w, 0), d = avg(w, 1); console.log(`${w} | ${b + 1}/${p + 1} | ${k[0].toFixed(0)} | ${d[0].toFixed(0)} | ${((k[1] + d[1]) / 2).toFixed(0)}%`); }
  for (const w in WHO) {   // buys the cheapest thing it can: boxes in order, upgrades in between
    let day = 0, box = 0, b = 0, p = 0; const have = [0, 0], log = [], cur = new Set(); let pieces = 0;
    while ((box < H.box.length || b < 2 || p < 2) && day < 200) { day++; set(b, p); for (let i = 0; i < H.rounds; i++) { const r = (i % 2 ? B : K).play(WHO[w][i % 2]); have[i % 2] += Math.floor(r[0]); if (r[0] >= H.curio && !r[1]) cur.add(day + '.' + i % 2); }
      for (;;) { const o = [[H.box[box], () => log.push(`กล่อง ${++box} วันที่ ${day}`)], [H.up[b], () => log.push(`เบาะ ${++b + 1} วันที่ ${day}`)], [H.up[p], () => log.push(`กระเป๋า ${++p + 1} วันที่ ${day}`)]].filter(x => x[0]).sort((x, y) => x[0] - y[0])[0]; if (!o || Math.min(...have) < o[0]) break; have[0] -= o[0]; have[1] -= o[0]; o[1](); } }
    console.log(`${w} (วันละ ${H.rounds} รอบ): ${log.join(' · ')} · ชิ้นเด็ด ${(cur.size / day).toFixed(1)} ชิ้นต่อวัน`); }
}
module.exports = { H };
