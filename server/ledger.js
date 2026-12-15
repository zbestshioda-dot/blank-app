'use strict';
// 💰 money history lines [time, amount, what, balance after, count]: a run of the same thing within 90 s is one line
// (count = how many were merged, so five car paints are not read as one tap — bug report 15 Dec)
const MAX = 200, MERGE_MS = 90e3;
function push(L, t, d, what, bal) {
  const last = L[L.length - 1];
  if (last && last[2] === what && Math.sign(last[1]) === Math.sign(d) && t - last[0] < MERGE_MS) { last[1] += d; last[3] = bal; last[0] = t; last[4] = (last[4] || 1) + 1; }
  else { L.push([t, d, what, bal]); if (L.length > MAX) L.splice(0, L.length - MAX); }
  return L;
}
module.exports = { MAX, MERGE_MS, push };
