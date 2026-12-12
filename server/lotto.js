'use strict';
// 🎫 government lottery rules (split out of index.js, 12 Dec): draws on the 1st and 16th of each game month at 16:00 game time.
// A money sink: tickets cost 100 LC, about 45% comes back as prizes. Plain functions; index.js keeps mail, toasts, feed, saving.
const LOTTO = { price: 100, max: 50, first: 3000000, l3: 6000, l2: 3000, hour: 16 };
const num = (rnd = Math.random) => String(Math.floor(rnd() * 1e6)).padStart(6, '0');
const ticket = v => { const n = String(v ?? '').replace(/\D/g, ''); return n.length === 6 ? n : null; };   // a number the player typed
const draw = (rnd = Math.random) => ({ first: num(rnd), l3: [num(rnd).slice(3), num(rnd).slice(3)], l2: num(rnd).slice(4) });
// what a list of tickets won: every prize a ticket matches counts (first + last 3 + last 2 can stack on one ticket)
function check(nums, r) {
  let won = 0, first = false; const hits = [];
  for (const n of nums) {
    if (n === r.first) { won += LOTTO.first; hits.push(`🥇 ${n}`); first = true; }
    if (r.l3.includes(n.slice(3))) { won += LOTTO.l3; hits.push(`3 ตัวท้าย ${n}`); }
    if (n.slice(4) === r.l2) { won += LOTTO.l2; hits.push(`2 ตัวท้าย ${n}`); }
  }
  return { won, hits, first };
}
function next(t, D) {   // the next draw after t: [key 'Y-MM-DD' (game date), real time]
  const C = D.CLOCK, hMs = (LOTTO.hour - C.dawn) * C.dayMin / (C.dusk - C.dawn) * 60000;   // 16:00 sits in the daytime part of a cycle
  for (let n = D.dayAt(t); ; n++) {
    if ((n - D.YEAR0) % 15) continue;   // the 1st and 16th of each game month (every 10.5 real hours), like the real Thai lottery
    const at = n * D.DAY_MS + hMs - D.TIME_OFF;
    if (at > t) { const g = D.dateAt(at); return [`${g.year}-${String(g.month + 1).padStart(2, '0')}-${String(g.day).padStart(2, '0')}`, at]; }
  }
}
const TH_MON = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
const thDate = (k, months = true) => { const [y, mo, d] = k.split('-').map(Number); return `${d} ${months ? TH_MON[mo - 1] : mo} ${y < 2400 ? y + 543 : y}`; };
module.exports = { LOTTO, num, ticket, draw, check, next, thDate };
