'use strict';
// 😴 Grandma asleep: move while she snores. Still moving when the snore stops = noise, once per thing taken. She wakes at a noise nobody knows (half is lost); towards morning the snores get shorter.
// node jiw/tools/bedroom.js
const K = require('./round').R, B = { snore: [1.6, 4.4], last: 3, quiet: [0.8, 1.8], noise: [1, 2, 3], wake: [4, 10], snores: 14, ...JSON.parse(process.env.B || '{}') };
let seed = 9; const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32, btw = ([a, b]) => a + (b - a) * rnd(), need = (c, l) => K.sec[c] * (1 + l / K.heavy);
// plan(load, x = seconds into this snore, noise) = card, null = wait for the next snore, -1 = go home
function play(plan) { let load = 0, n = 0, t = 0, late = 0; const full = B.wake[0] + Math.floor(rnd() * (B.wake[1] - B.wake[0] + 1));
  for (let k = 0; k < B.snores; k++) { const s = btw([B.snore[0], B.snore[1] + (B.last - B.snore[1]) * k / (B.snores - 1)]), q = btw(B.quiet); let x = 0.3 + late; late = 0;
    while (x < s) { const c = plan(load, x, n); if (c === -1) return [load, 0, t + x]; if (c === null) break; x += need(c, load); if (x > s + (B.grace || 0)) { n += B.noise[c]; if (n >= full) return [load * K.keep, 1, t + x]; } load += K.val[c]; x += K.tap; }
    t += s + q; late = Math.max(0, x - s - q); }
  return [load, 0, t]; }
// g = how many seconds of luck it trusts, stop = the noise at which it goes home (one more careful snore is never worth it)
const wise = (g, stop) => (l, x, n) => n >= stop ? -1 : [2, 1, 0].find(c => need(c, l) < B.snore[0] - x + g) ?? null;
if (require.main === module) { const N = +process.env.N || 20000, sum = f => { let a = 0, b = 0, c = 0; for (let i = 0; i < N; i++) { const r = play(f); a += r[0]; b += r[1]; c += r[2]; } return [a / N, 100 * b / N, c / N]; };
  const show = (n, f) => { const [a, b, c] = sum(f); console.log(`${n} | ${a.toFixed(0)} | ${b.toFixed(0)}% | ${c.toFixed(0)}`); };
  let best = [0]; for (let g = 0; g <= 2.5; g += 0.25) for (let h = 3; h <= 11; h++) { let a = 0; for (let i = 0; i < 1500; i++) a += play(wise(g, h))[0]; if (a > best[0]) best = [a, g, h]; }
  console.log('วิธีเล่น | ของเฉลี่ย | ยายตื่น | วินาที'); show('หยิบแต่ของเล็ก', () => 0); show('หยิบแต่ของใหญ่', () => 2); show('ฟังจังหวะ ไม่เสี่ยง', wise(0, 99)); show(`ฟังจังหวะ เสี่ยงพอดี (${best[1]}, ${best[2]})`, wise(best[1], best[2])); show('ฟังจังหวะ แต่โลภ', wise(2.5, 99)); }
module.exports = { B, play, wise };
