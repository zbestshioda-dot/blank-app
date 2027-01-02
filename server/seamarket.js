'use strict';
// 🐚 the boat market of the village on the water (docs/design/sea_village.md, part 2): rules only. No LC here: what you carry becomes เบี้ย (cowries), เบี้ย become things of the sea folk.
// Runs in town = town_sea.js (`sea` op swap / buy), window = public/seamarket.js, test = seamarket.test.js. A player's own (in a.sea): p = เบี้ย, q = [day, เบี้ย earned that day]
const CAP = 1500, WANT = 1.25, MAT = 1.5;   // เบี้ย a day · what a boat asks for today is worth more · raw goods cost more than they bring, so nobody trades in circles
const BOATS = ['veg', 'fish', 'ore', 'meal'].map(id => ({ id }));
const PHAI = 'phai';   // น้าพาย's own boat takes fish until the market has its pier (step 2)
const DECO = { sea_basket: 1500, sea_traps: 1600, sea_wash: 1700, sea_rack: 1800, sea_board: 2000, sea_lamp: 2200, sea_pot: 2400, sea_rug: 2500 }, MATS = ['wood', 'cloth', 'shell', 'crystal'];
const seller = id => id === PHAI ? 'phai' : 'samo';   // whose face is in the window; asleep: the goods go into the basket
const open = (id, step) => id === PHAI ? step < 2 : step >= 2 && BOATS.some(b => b.id === id), sort = id => id === PHAI ? 'fish' : id;
const kindOf = (id, it) => !it || !(it.base > 0) ? '' : it.kind === 'crop' ? it.ranch ? '' : 'veg' : it.kind === 'fish' ? 'fish' : it.kind === 'meal' ? 'meal' : /^(or|in)_/.test(id) ? 'ore' : '';
const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822519); return ((h ^ (h >>> 13)) >>> 0) / 4294967296; };
// what anybody can get on any day: nothing rare, nothing that bites only at some hours
const common = (id, it, k) => kindOf(id, it) === k && (k === 'fish' ? it.rar <= 2 && !it.hr && !it.dr : k === 'veg' ? it.base <= 220 : k === 'meal' ? it.base <= 650 && /^(it|dish)\//.test(it.img || '') : it.base <= 400);
function want(items, boat, day) { const k = sort(boat); return Object.keys(items).filter(id => common(id, items[id], k)).sort((a, b) => hash(day + a + k) - hash(day + b + k) || (a < b ? -1 : 1)).slice(0, 3); }
const worth = (it, wanted) => Math.max(1, Math.floor(it.base * (wanted ? WANT : 1)));
const left = (me, day) => me?.q?.[0] === day ? Math.max(0, CAP - me.q[1]) : CAP;
// L = [[id, n]…] as the player picked it → what really goes: { take: { id: n }, pts }. Whole pieces only. The last piece of the day may go over the day's เบี้ย (2 Jan, playtest: 1,485 of 1,500 and nothing small enough
// left to trade, 15 short of the cheapest piece on the shelf); a piece worth more than a whole day is not taken at all. Cheapest first, so what the window allowed always goes through
function swap(me, inv, items, boat, L, day) {
  const W = want(items, boat, day), k = sort(boat), take = {}; let room = left(me, day), pts = 0;
  const v1 = id => worth(items[id], W.includes(id));
  for (const [id, n] of L.filter(([id]) => kindOf(id, items[id]) === k).sort((a, b) => v1(a[0]) - v1(b[0]))) { if (take[id] || room <= 0) continue; const v = v1(id), q = v > CAP ? 0 : Math.min(Math.floor(n) || 0, inv[id] || 0, Math.ceil(room / v)); if (q > 0) { take[id] = q; pts += q * v; room -= q * v; } }
  return { take, pts };
}
function earn(me, pts, day) { me.q = [day, CAP - left(me, day) + pts]; me.p = (me.p || 0) + pts; }
// the shelf: three pieces a week (Monday to Sunday, the same for everybody), all eight come round in three weeks
function shelf(week) { const K = Object.keys(DECO), w = Math.floor(Date.parse(week + 'T00:00:00Z') / 6048e5); return [0, 1, 2].map(i => K[(w * 3 + i) % K.length]); }
const price = (id, items, week) => DECO[id] ? shelf(week).includes(id) ? DECO[id] : 0 : MATS.includes(id) ? Math.ceil(items[id].base * MAT) : 0;
module.exports = { CAP, WANT, MAT, BOATS, PHAI, DECO, MATS, seller, open, kindOf, want, worth, left, swap, earn, shelf, price };
