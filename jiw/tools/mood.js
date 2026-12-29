'use strict';
// 👵 Grandma's mood of the day changes one or two numbers of the kitchen. Is any day worth much more than the others? node jiw/tools/mood.js
const K = require('./round'), base = JSON.parse(JSON.stringify(K.R)), N = +process.env.N || 8000;
const MOOD = {
  'ปกติ': {}, 'ปวดเข่า': { warn: [1.8, 0.9], look: [2, 3.4], looks: 6 }, 'ดูละครตอนจบ': { away: [1.2, 8], warn: [1.2, 0.5], looks: 7 }, 'หลานมาเยี่ยม': { away: [0.8, 4.2], looks: 10 },
  'แมวซน': { cat: 0.5, looks: 6 }, 'ทำขนมขาย': { val: [2, 5, 12], away: [0.8, 5], looks: 7 }, 'ไฟดับ': { warn: [1.7, 0.8], look: [1, 1.8], looks: 7 }, ...JSON.parse(process.env.D || '{}') };
const avg = (f, n) => { let a = 0, b = 0, t = 0; for (let i = 0; i < n; i++) { const r = K.play(f); a += r[0]; b += r[1]; t += r[2]; } return [a / n, 100 * b / n, t / n]; };
if (require.main === module) { console.log('ยายวันนี้ | เล่นเป็น | โดนจับ | วินาที | กดของใหญ่ 3 ชิ้นแล้วกลับ'); let lo = 1e9, hi = 0;
  for (const m in MOOD) { Object.assign(K.R, JSON.parse(JSON.stringify(base)), MOOD[m]); let top = [0]; for (const g of [0.5, 1, 1.5]) for (const h of [60, 75, 90, 120]) { const a = avg(K.wise(g, h), 1500)[0]; if (a > top[0]) top = [a, g, h]; }
    const r = avg(K.wise(top[1], top[2]), N), n = avg(l => l >= 27 ? -1 : 2, N); lo = Math.min(lo, r[0]); hi = Math.max(hi, r[0]); console.log(`${m} | ${r[0].toFixed(0)} | ${r[1].toFixed(0)}% | ${r[2].toFixed(0)} | ${n[0].toFixed(0)}`); }
  console.log(`วันที่คุ้มสุดต่างจากวันที่คุ้มน้อยสุด ${(100 * (hi / lo - 1)).toFixed(0)}%`); }
module.exports = { MOOD };
