'use strict';
// 🏅 the first-generation seal on the player page (24 Dec 2026, user ask). Design: docs/design/founder_seal.md
// Everyone who joins before the new year has a number: the order they came to town (never changes, never used twice).
// In the game on 3 different days before the new year = the seal. Number 1–100 = gold, the rest = red wax. No seal is given after that, ever.
// saved per player: seal = { no, t: when the seal was given (0 = not yet), v: 0 new · 1 told · 2 the player saw it being stamped }
const END = Date.parse('2027-01-01T00:00:00+07:00'), DAYS = 3, GOLD = 100;
const dayNo = t => Math.floor((t + 7 * 3600e3) / 864e5);
// days this player came in: the old saves counted them in different ways, so the best of all that is known
function days(a) {
  const known = new Set((a.seen || []).filter(Number.isFinite)); if (a.created) known.add(dayNo(a.created));
  const last = Date.parse(a.lastLogin + 'T12:00:00+07:00'); if (last) known.add(dayNo(last));
  return Math.max(a.loginDays || 0, a.loginStreak || 0, known.size);
}
// numbers for everyone who has none yet, oldest first → the last number used
function number(list, last = 0) {
  for (const a of list) last = Math.max(last, a.seal?.no || 0);
  for (const a of list.filter(x => !x.seal?.no && (x.created || 0) < END).sort((x, y) => (x.created || 0) - (y.created || 0) || (x.login < y.login ? -1 : 1))) a.seal = { t: 0, v: 0, ...a.seal, no: ++last };
  return last;
}
function give(a, now) {   // → true the one time the seal is given
  if (!a.seal?.no || a.seal.t || now >= END || days(a) < DAYS) return false;
  a.seal.t = now; return true;
}
// what the page draws. adm = the town's makers: gold, no number (they take none from the players)
const view = (a, adm) => adm ? { adm: 1, g: 1, at: a.created || 0 } : a.seal?.t ? { no: a.seal.no, g: a.seal.no <= GOLD ? 1 : 0, at: a.created || 0 } : null;
// not there yet, still possible: how many more days
function left(a, now) {
  if (!a.seal?.no || a.seal.t || now >= END) return 0;
  const n = DAYS - days(a), can = dayNo(END - 1) - dayNo(now);   // days after today
  return n > 0 && n <= can ? n : 0;
}
// your own page: the seal (v = has it been watched) or how far it still is
const mine = (a, now, adm) => { const s = view(a, adm), n = s ? 0 : left(a, now); return s ? { ...s, v: a.seal?.v || 0 } : n ? { left: n, n: a.seal.no } : null; };
module.exports = { mine, END, DAYS, GOLD, days, number, give, view, left };
