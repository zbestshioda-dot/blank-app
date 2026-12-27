'use strict';
// 🤧 One trip on the pret's head: is it worth being greedy, and when is it right to go home?
// Rules (GDD part 4): 8 stops. Three cards: safe / so-so / greedy. The nose goes up by the card, and by itself late at night.
// The sneeze comes at 7 to 12 (equal chance, drawn at the start). A sneeze ends the trip and half the bag is lost.
// node pret/tools/trip.js
const R = { stops: 8, val: [4, 10, 20], nose: [0, 1, 2], grow: 0.12, night: 5, hot: 2, keep: 0.5, end: 20, lo: 7, hi: 12, ...JSON.parse(process.env.R || '{}') };
const risk = (from, to) => { const left = Math.max(R.lo, from + 1); if (to < left) return 0; return Math.min(1, (Math.min(to, R.hi) - left + 1) / (R.hi - left + 1)); };
const gain = (s, c, hot) => R.val[c] * (1 + R.grow * s) * (c === hot ? R.hot : 1);
const step = (s, n, c) => Math.min(R.hi, n + R.nose[c] + (s + 1 >= R.night ? 1 : 0));
// best play by looking at every future (the bag is rounded to 5 to keep the table small)
const memo = new Map();
function best(s, n, bag) {            // before the cards of stop s are seen; may go home
  if (s === R.stops) return bag + R.end;
  const b = Math.round(bag / 5) * 5, k = s + '|' + n + '|' + b; if (memo.has(k)) return memo.get(k);
  let on = 0; for (let hot = 0; hot < 3; hot++) on += Math.max(...[0, 1, 2].map(c => after(s, n, b, c, hot))) / 3;
  const v = Math.max(s ? b : 0, on); memo.set(k, v); return v;
}
function after(s, n, bag, c, hot) { const m = step(s, n, c), p = risk(n, m), g = bag + gain(s, c, hot); return p * g * R.keep + (1 - p) * best(s + 1, m, g); }
const pol = {
  'ปลอดภัยทุกจุด': () => 0, 'กลางๆ ทุกจุด': () => 1, 'โลภทุกจุด': () => 2,
  'ตามการ์ดหอม': (s, n, b, hot) => hot,
  'โลภจนจมูกถึง 6 แล้วกลับ': (s, n) => n >= 6 ? -1 : 2,
  'เล่นเก่งที่สุด': (s, n, b, hot) => { const v = [0, 1, 2].map(c => after(s, n, b, c, hot)), m = Math.max(...v); return s && b >= m ? -1 : v.indexOf(m); },
};
const N = +process.env.N || 60000; let seed = 7; const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32;
console.log('วิธีเล่น | ได้เฉลี่ย | โดนจาม % | ไปครบ 8 จุด % | จุดเฉลี่ย');
for (const [name, f] of Object.entries(pol)) {
  let sum = 0, boom = 0, full = 0, len = 0;
  for (let i = 0; i < N; i++) {
    const T = R.lo + Math.floor(rnd() * (R.hi - R.lo + 1)); let n = 0, bag = 0, s = 0, hit = 0;
    for (; s < R.stops; s++) { const hot = Math.floor(rnd() * 3), c = f(s, n, bag, hot); if (c < 0) break; bag += gain(s, c, hot); n = step(s, n, c); if (n >= T) { hit = 1; bag *= R.keep; s++; break; } }
    if (hit) boom++; else if (s === R.stops) { full++; bag += R.end; } sum += bag; len += s;
  }
  console.log(`${name} | ${(sum / N).toFixed(0)} | ${(100 * boom / N).toFixed(0)} | ${(100 * full / N).toFixed(0)} | ${(len / N).toFixed(1)}`);
}
