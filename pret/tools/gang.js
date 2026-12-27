'use strict';
// 🤧 The trip with 1-4 friends: does the sneeze stay exciting when everybody picks at once? node pret/tools/gang.js
const B = { stops: 8, val: [4, 10, 20], grow: 0.12, night: 5, hot: 2, keep: 0.5, end: 20, lo: 7, hi: 12 };
// rule sets: nose(counts of [safe, mid, greedy], n) = how far the nose goes; mult = loot when all are greedy; trio = extra each when all 3 cards are picked
const RULES = {
  'ร่างแรก': { nose: (k, n) => k[0] === n && n > 1 ? -1 : k[2] ? 2 + (k[2] > 1 ? 1 : 0) : k[1] ? 1 : 0, all: 2, trio: 0 },
  // in use (GDD part 5): greedy alone = the pret hardly notices; together = it does. Every friend on board = +10% loot
  'ใช้จริง': { nose: (k, n) => n === 1 ? k[1] + 2 * k[2] : k[2] === n ? 3 : k[2] > 1 ? 2 : k[1] || k[2] ? 1 : 0, all: 1.5, trio: 6, pal: 0.1 },
};
const sum = a => a.reduce((x, y) => x + y, 0);
function profiles(n) { const o = []; for (let a = 0; a <= n; a++) for (let b = 0; a + b <= n; b++) o.push([a, b, n - a - b]); return o; }
function loot(r, k, s, hot, n) { const up = 1 + B.grow * s; return k.map((c, i) => B.val[i] * up * (i === hot ? B.hot : 1) * (n > 1 && k[2] === n ? r.all : 1) + (n > 2 && k.every(x => x) ? r.trio * up : 0)); }
const risk = (m, t) => { if (m >= B.hi) return 1; const left = Math.max(B.lo, m + 1); return t < left ? 0 : Math.min(1, (Math.min(t, B.hi) - left + 1) / (B.hi - left + 1)); };
const move = (r, k, s, m, n) => Math.max(0, m + r.nose(k, n) + (s + 1 >= B.night ? 1 : 0));
function solver(r, n) {   // friends who talk and play together as well as possible (loot per head)
  const memo = new Map(), P = profiles(n);
  const go = (s, m, top, bag) => { if (s === B.stops) return bag + B.end; const b = Math.round(bag / 5) * 5, key = [s, m, top, b].join(); if (memo.has(key)) return memo.get(key);
    let on = 0; for (let h = 0; h < 3; h++) on += Math.max(...P.map(k => val(k, s, m, top, b, h))) / 3; const v = Math.max(s ? b : 0, on); memo.set(key, v); return v; };
  const val = (k, s, m, top, bag, h) => { const g = bag + sum(loot(r, k, s, h, n).map((x, i) => x * k[i])) / n, t = move(r, k, s, m, n), p = t > top ? risk(top, t) : 0; return p * g * B.keep + (1 - p) * go(s + 1, t, Math.max(top, t), g); };
  return (s, m, top, bag, h) => { let bk = null, bv = s ? bag : -1; for (const k of P) { const v = val(k, s, m, top, bag, h); if (v > bv) { bv = v; bk = k; } } return bk; };
}
let seed = 11; const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32;
const people = n => (s, m, top, bag, h) => {   // ordinary friends who don't talk: like the smelling card, more careful as the nose reddens, vote to go home
  if (s && sum(Array.from({ length: n }, () => rnd() < (m >= 9 ? 0.75 : m >= 7 ? 0.45 : m >= 5 ? 0.1 : 0))) > n / 2) return null;
  const k = [0, 0, 0], care = m >= 7 ? 0.6 : m >= 5 ? 0.35 : 0.1; for (let i = 0; i < n; i++) k[rnd() < care ? 0 : rnd() < 0.5 ? h : Math.floor(rnd() * 3)]++; return k; };
const N = 20000;
function run(r, n, f) { let tot = 0, boom = 0, len = 0, trio = 0, st = 0;
  for (let i = 0; i < N; i++) { const T = B.lo + Math.floor(rnd() * (B.hi - B.lo + 1)); let m = 0, top = 0, bag = 0, s = 0, hit = 0;
    for (; s < B.stops; s++) { const h = Math.floor(rnd() * 3), k = f(s, m, top, bag, h); if (!k) break; st++; if (n > 2 && k.every(x => x)) trio++; bag += sum(loot(r, k, s, h, n).map((x, i) => x * k[i])) / n; m = move(r, k, s, m, n); top = Math.max(top, m); if (m >= T) { hit = 1; s++; break; } }
    if (hit) { boom++; bag *= B.keep; } else if (s === B.stops) bag += B.end; tot += bag; len += s; }
  return `${(tot / N * (1 + (r.pal || 0) * (n - 1))).toFixed(0)} | ${(100 * boom / N).toFixed(0)}% | ${(len / N).toFixed(1)} | ${(100 * trio / st).toFixed(0)}%`; }
console.log('กติกา | คน | เล่นแบบ | ของต่อคน | จาม | จุดเฉลี่ย | ครบ 3 แบบ');
for (const [name, r] of Object.entries(RULES)) for (const n of [1, 2, 3, 4]) { console.log(`${name} | ${n} | คุยกัน เล่นเก่งสุด | ${run(r, n, solver(r, n))}`); console.log(`${name} | ${n} | ต่างคนต่างกด | ${run(r, n, people(n))}`); }
