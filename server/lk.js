'use strict';
// 🏮 Loy Krathong rules (D.LK): festival window, a player's krathong record, daily rewards, floating together.
// index.js does the paying, toasts and sends.
const on = (LK, t) => t >= LK.start && t <= LK.end;
// the player's record for this year's festival (a new festival id starts fresh)
function of(a, LK) { if (!a.lk || a.lk.id !== LK.id) a.lk = { id: LK.id, days: [], n: 0, nd: '', got: 0 }; return a.lk; }
function view(e, LK, day, isOn, fest) {
  return { t: 'lkv', on: isOn ? 1 : 0, days: e.days.length, need: LK.need, got: e.got, today: e.days.includes(day) ? 1 : 0, left: e.nd === day ? Math.max(0, LK.daily - e.n) : LK.daily, fest: fest ? 1 : 0 };
}
// one float today: counts it and rolls the reward (only the first LK.daily floats a day pay; x2 on the festival day)
// returns { cash, gems, egg } (all 0 once today's rewards are used up); marks the day as floated
function float(e, LK, day, x2, r = Math.random) {
  if (e.nd !== day) { e.nd = day; e.n = 0; }
  const got = { cash: 0, gems: 0, egg: 0 };
  if (e.n < LK.daily) {
    e.n++;
    got.cash = (30 + Math.floor(r() * 121)) * x2;
    if (r() < .15) got.gems = 2 * x2;
    if (r() < .01) got.egg = 1;
  }
  if (!e.days.includes(day)) e.days.push(day);
  return got;
}
// floated on enough days and not rewarded yet: marks it given, returns true (once)
const finish = (e, LK) => e.days.length >= LK.need && !e.got ? (e.got = 1, true) : false;
// someone else who floated in the last 15 s within 6 tiles (and is still online) → floating together
function mate(recent, a, t, isOnline) {
  const m = recent.find(r => r.id !== a.id && t - r.t < 15000 && Math.hypot(r.x - a.x, r.y - a.y) < 6 && isOnline(r.id));
  recent.push({ id: a.id, t, x: a.x, y: a.y }); while (recent.length > 20) recent.shift();
  return m;
}
// krathongs still on the water: last 40, at most 5 minutes old
function keep(floats, fl, t) { floats.push(fl); while (floats.length > 40 || floats.length && t - floats[0].k > 300e3) floats.shift(); }
module.exports = { on, of, view, float, finish, mate, keep };
