'use strict';
// 🕐 closing time: who is still inside goes out (a part, how it is joined: server/cmd.js `join`). Hours = data_hours.js, the doors = enterRoom in town_rooms.js.
// A shift or a dish that has begun is finished first (a.over = the room they stay in), then they go out too; whoever left the game inside does not wake up in a closed shop (1 Jan, bug report).
// First-day newcomers (nightPass) and an admin with open doors may stay, as at the doors.
const D = require('./data');
module.exports = town => {
const {
  hourNow, isAdmin, nightPass, online, teleport, toast,
} = town;
const hh = h => `${String(h % 24).padStart(2, '0')}:00`;
// the closed room somebody stands in (the late places, open till midnight or longer, never put anybody out)
function shutRoom(a, h = hourNow()) {
  const r = D.roomAt(a.x, a.y), o = r && D.HOURS[r.rk];
  return o && o[1] < 24 && r.outside && !D.isOpen(r.rk, h) && !nightPass(a) && !(isAdmin(a) && a.god?.doors) ? r : null;
}
const busy = a => !!(a.shf || a.cook), say = (a, r) => toast(a, `${r.label}ปิดทำการแล้ว (${hh(D.HOURS[r.rk][1])}) เปิดอีกครั้ง ${hh(D.HOURS[r.rk][0])}`, '🔒');
function goOut(a, r) { a.over = null; teleport(a, r.outside.x, r.outside.y); say(a, r); }
// every tick; `crossed(hour)` = that hour of the clock has just passed
function hoursTick(h, crossed) {
  const shut = new Set(Object.entries(D.HOURS).filter(([, o]) => o[1] < 24 && crossed(o[1])).map(([k]) => k));
  for (const a of online.values()) {
    if (!a.over && !shut.size) continue;
    const r = shutRoom(a, h); if (!r || !a.over && !shut.has(r.rk)) { a.over = null; continue; }
    if (busy(a)) a.over = r.id; else goOut(a, r);
  }
}
// at login, before the town sees them
function wakeOut(a) {
  const r = !busy(a) && shutRoom(a); if (!r) return;
  a.x = r.outside.x; a.y = r.outside.y; setTimeout(() => a.ws && say(a, r), 4000);
}

return {
  hoursTick, wakeOut,
};
};
