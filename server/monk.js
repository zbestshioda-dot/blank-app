'use strict';
// 🙏 monk rules (glue in index.js): eating hours + น้ำปานะ, the "ate before noon" hunger rest, days ordained, the <ทิด> title.
const MIN_DAYS = 3;                                  // game days in robes before disrobing earns ทิด
const TID = { id: 'tid', title: '🙏 ทิด', r: 4 };     // permanent title once earned
const PANAH = new Set(['water', 'namlamyai', 'thaitea', 'soda', 'coffee', 'drink']);   // drinks allowed after noon
const FULL = 90;                                     // hunger after a morning meal that counts as "full before noon"
const canEat = h => h >= 5 && h < 12;
// may a monk have this item now? (non-food like medicine is always fine)
const mayHave = (id, it, h) => canEat(h) || !(it?.eat?.hunger > 0) || PANAH.has(id);
const days = (a, t, dayMs) => a.monkAt ? Math.max(0, (t - a.monkAt) / dayMs) : 0;
const earnsTid = (a, t, dayMs) => days(a, t, dayMs) >= MIN_DAYS;
// hunger drop multiplier: monks 0.55 (as before); full before noon → afternoon/evening −60%; ทิด "จิตใจสงบ" −10%
function hungerMul(a, h, day) {
  let m = a.career === 'monk' ? .55 : 1;
  if (a.career === 'monk' && a.monkFull === day && h >= 12) m *= .4;
  if (a.tid) m *= .9;
  return m;
}
module.exports = { MIN_DAYS, TID, PANAH, FULL, canEat, mayHave, days, earnsTid, hungerMul };
