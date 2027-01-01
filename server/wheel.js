'use strict';
// 🎡 The plain wheel beside the gacha machine (owner, 1 Jan): one free spin a day, then LC. Plain rules; town_gacha.js takes the money and hands the things over.
// It is a money sink: about a third of the LC comes back. Never put 💎 or a gold prize of the machine in here (the 💎 machine keeps its worth). Chances are shown to players from TABLE.
const COST = 2000, MAX = 10;   // LC a spin · spins you can pay for in a day (the free one not counted)
// the eight fields in the order they stand on the wheel, clockwise from the top. k: m = LC, i:item · w chances in 1,000 · c how good it is: 0 plain 1 nice 2 rare 3 the best
const PRIZES = [
  { k: 'i:gticket', n: 1, c: 3, w: 10 }, { k: 'm', n: 500, c: 0, w: 240 }, { k: 'i:crystal', n: 2, c: 1, w: 160 }, { k: 'm', n: 1000, c: 0, w: 220 },
  { k: 'i:petegg', n: 1, c: 2, w: 20 }, { k: 'i:drink', n: 1, c: 0, w: 200 }, { k: 'i:gshard', n: 1, c: 2, w: 50 }, { k: 'm', n: 3000, c: 1, w: 100 },
];
// sure things on the way: every spin is a point, at 100 the count starts again
const MILE = [{ at: 10, k: 'm', n: 3000, c: 1 }, { at: 30, k: 'i:gshard', n: 1, c: 2 }, { at: 60, k: 'i:petegg', n: 1, c: 2 }, { at: 100, k: 'i:gticket', n: 2, c: 3 }], LAST = MILE[MILE.length - 1].at;
const TABLE = { cost: COST, max: MAX, prizes: PRIZES, mile: MILE };
// saved on the player (a.gc.b): d the Thai day · f the free spin of that day is used · n spins paid for that day · t spins ever · p points (0-99) · h the last 30 [time, prize, how many, 1 = from the points]
const state = (b, day) => { const s = { d: '', f: 0, n: 0, t: 0, p: 0, h: [], ...b }; if (s.d !== day) Object.assign(s, { d: day, f: 0, n: 0 }); return s; };
const free = (b, day) => b?.d !== day || !b.f;
const price = b => !b.f ? 0 : b.n < MAX ? COST : -1;   // -1 = enough for today
// one spin: r = a whole number 0-999. Returns { i: the field it stops on, got: [what you get, the points' present last] }
function spin(b, r, t) {
  if (b.f) b.n++; else b.f = 1;
  b.t++; b.p++;
  const i = PRIZES.findIndex(p => (r -= p.w) < 0), got = [PRIZES[i]], m = MILE.find(x => x.at === b.p); if (m) got.push({ ...m, mile: m.at });
  if (b.p >= LAST) b.p = 0;
  for (const g of got) b.h.unshift([t, g.k, g.n, g.mile || 0]); b.h.length = Math.min(b.h.length, 30);
  return { i, got };
}
// 🎆 New Year 2027: one ticket for the 💎 machine for every account, by letter, once (a.gc.y), for whoever comes in until the end of 15 January; a new account from its second day on
const NY = { end: Date.parse('2027-01-16T00:00:00+07:00'), n: 1, text: '🎆 สวัสดีปีใหม่ 2570!\n\nเมืองมีของขวัญให้คุณ ตั๋วกาชาพรีเมียม 1 ใบ หมุนลุ้นปีกนางฟ้าได้เลย ไม่ต้องใช้เพชร\n\nมีวงล้อธรรมดามาใหม่ด้วย หมุนฟรีได้ทุกวัน วันละ 1 ครั้ง\n\nขอให้ปีนี้โชคดีทั้งปี\n— เมือง Lifetown' };
const nyDue = (a, t) => !a.guest && !a.gc?.y && t < NY.end && t - (a.created || 0) >= 864e5;
module.exports = { COST, MAX, PRIZES, MILE, LAST, TABLE, state, free, price, spin, NY, nyDue };
