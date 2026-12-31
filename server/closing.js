'use strict';
// 🔒 closing time: everybody inside is shown out. Who is in the middle of a shift or a dish finishes it first and leaves right after (31 Dec, bug: they stayed and worked all night).
// rooms(kind) = the rooms of that kind · here(a) = the room somebody stands in · stay(a) = may stay (first day, admin) · busy(a) = shift or cooking battle running
// isOpen(kind, hour) · out(a, room) = shows them out · online() = everybody in town. Test: closing.test.js
module.exports = ({ rooms, here, stay, busy, isOpen, out, online }) => {
  const wait = new Map();   // player → the room they still work in
  return {
    shut(kind) {
      for (const room of rooms(kind)) for (const a of online()) if (here(a) === room && !stay(a)) busy(a) ? wait.set(a, room) : out(a, room);
    },
    late(h) {
      if (!wait.size) return;
      const on = new Set(online());
      for (const [a, room] of wait) {
        if (isOpen(room.rk, h)) { wait.delete(a); continue; }
        if (!on.has(a)) continue;                       // left the game inside: shown out when they come back
        if (here(a) !== room) { wait.delete(a); continue; }
        if (busy(a) || stay(a)) continue;
        wait.delete(a); out(a, room);
      }
    },
  };
};
