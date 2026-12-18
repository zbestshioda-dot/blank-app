'use strict';
// 🧭 the new starter coach ("คู่มือเมืองใหม่", 18 Dec): new players wake up in hospital and are walked through, step by step,
// with a spotlight (the steps themselves live on the phone: public/coach.js). Here: where they wake, how they feel, the saved step.
// Saved in a.nb.cs: 1.. = the step to resume, -1 = finished or skipped (no field = an older player: no coach).
const START = { health: 50, hunger: 0 };
const LAST = 60;   // steps are small numbers; anything else is refused
// wake up in the hospital ward aisle, beside the first bed
function spawn(stations) { const b = (stations || []).find(s => s.id === 'bed0'); return b ? { x: b.x, y: b.y + 1.6 } : null; }
function begin(a, stations) {
  const p = spawn(stations); if (!p) return false;
  a.nb.cs = 1; a.x = p.x; a.y = p.y; a.health = START.health; a.hunger = START.hunger; return true;
}
const on = a => (a?.nb?.cs || 0) > 0;
// the phone reports progress; only forwards (or -1 = done / skip)
function setStep(a, s) {
  if (!on(a)) return false;
  s = Math.floor(+s);
  if (s === -1) { a.nb.cs = -1; return true; }
  if (!(s >= 1 && s <= LAST) || s <= a.nb.cs) return false;
  a.nb.cs = s; return true;
}
const PATS = 6;   // coach players: the 6th pat hatches the egg there and then
const hatchNow = (a, e) => on(a) && !!e && !e.h && (e.pat || 0) >= PATS;
// 🏦 mission 4: the first deposit in the coach gives one piece of furniture (once)
const BANK_GIFT = 'plant';
function bankGift(a) { if (!a?.nb || a.nb.bg || !(a.nb.cs > 0)) return null; a.nb.bg = 1; return BANK_GIFT; }
module.exports = { START, spawn, begin, on, setStep, PATS, hatchNow, BANK_GIFT, bankGift };
