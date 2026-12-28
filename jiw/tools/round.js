'use strict';
// 👵 One round in grandma's kitchen: take things while she isn't looking. node jiw/tools/round.js
// A card = one move that can't be stopped. Standing still is always safe. Still moving when she looks = caught, half is lost.
// away -> warning (steps, shadow; sometimes only the cat) -> looking -> away ... every look makes her more suspicious: shorter warnings
const R = { val: [1, 4, 12], sec: [0.6, 1.3, 2.6], heavy: 150, away: [0.8, 6], warn: [1.5, 0.6], look: [1.4, 2.6], cat: 0.25, looks: 8, keep: 0.5, tap: 0.25, ...JSON.parse(process.env.R || '{}') };
const N = +process.env.N || 20000; let seed = 5; const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32, btw = ([a, b]) => a + (b - a) * rnd();
const need = (c, load) => R.sec[c] * (1 + load / R.heavy);
// react = seconds to notice the warning; plan(load, k, known) = card to take now, -1 = go home, null = wait; k = looks so far; known = she is coming (or the cat)
function play(plan, react = 0.35) {
  let load = 0, t = 0;
  for (let k = 0; k < R.looks; k++) {
    const away = btw(R.away), warn = R.warn[0] + (R.warn[1] - R.warn[0]) * k / (R.looks - 1), cat = rnd() < R.cat, end = away + warn; let x = 0;
    while (x < end) { const known = x > away + react, c = plan(load, k, known, known ? end - x : 9, x, warn); if (c === -1) return [load, 0, t + x]; if (c === null) { if (known) break; x += 0.1; continue; }
      const d = need(c, load) + R.tap; if (x + d - R.tap > end && !cat) return [load * R.keep, 1, t + end]; x += d; load += R.val[c]; }
    t += end + (cat ? 0.5 : btw(R.look)); if (cat) k -= rnd() < 0.5 ? 1 : 0;
  }
  return [load, 0, t];
}
const sum = f => { let a = 0, b = 0, c = 0; for (let i = 0; i < N; i++) { const [l, g, t] = play(f); a += l; b += g; c += t; } return [a / N, 100 * b / N, c / N]; };
const at = (c, home, late = 0) => (l, k, known, left) => l >= home ? -1 : known ? (late && need(0, l) < left * late ? 0 : null) : c;
// a good player: she never comes back at once, so the big one goes first, right after she leaves; g = how much luck it trusts
const wise = (g, home) => (l, k, known, left, x, warn) => { if (l >= home) return -1; const room = known ? left * 0.85 : R.away[0] + warn - x + g; return [2, 1, 0].find(c => need(c, l) < room) ?? null; };
if (require.main === module) {
  const show = (n, f) => { const [a, b, c] = sum(f); console.log(`${n} | ${a.toFixed(0)} | ${b.toFixed(0)}% | ${c.toFixed(0)}`); return a; };
  console.log('วิธีเล่น | ของเฉลี่ย | โดนจับ | วินาที');
  show('หยิบแต่ของเล็ก', at(0, 1e9)); show('หยิบแต่ของกลาง', at(1, 1e9)); show('หยิบแต่ของใหญ่ ไม่ยอมกลับ', at(2, 1e9));
  show('ของใหญ่ 3 ชิ้นแล้วกลับ', at(2, 27));
  let best = [0]; for (let g = 0; g <= 3; g += 0.5) for (let h = 30; h <= 240; h += 15) { const f = wise(g, h); let a = 0; for (let i = 0; i < 1500; i++) a += play(f, 0.3)[0]; if (a / 1500 > best[0]) best = [a / 1500, g, h]; }
  show('จับจังหวะเป็น ไม่เสี่ยงเลย', wise(0, 1e9)); show(`จับจังหวะเป็น เสี่ยงพอดี (${best[1]}, กลับที่ ${best[2]})`, wise(best[1], best[2])); show('จับจังหวะเป็น แต่โลภ', wise(3, 1e9));
}
module.exports = { R, need, play, wise };
