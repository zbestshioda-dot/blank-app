'use strict';
// 👽 the admin's secret room: knock 10 times on the old pinball in the game centre (each knock within GAP of the last) and it opens.
const N = 10, GAP = 2500;
// k = the player's knock state ({ n, t } or null), now = ms. Returns the new state and whether the wall opens.
function knock(k, now) {
  const n = k && now - k.t <= GAP ? k.n + 1 : 1;
  return n >= N ? { k: null, open: true, n } : { k: { n, t: now }, open: false, n };
}
// 💎 finding the room: the 1st finder gets TOP gems, each next finder 1 less (never under 1); once per account
const TOP = 50, gemsFor = rank => Math.max(1, TOP + 1 - rank);
module.exports = { knock, N, GAP, TOP, gemsFor };
