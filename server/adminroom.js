'use strict';
// 👽 the admin's secret room: knock 10 times on the old pinball in the game centre (each knock within GAP of the last) and it opens.
const N = 10, GAP = 2500;
// k = the player's knock state ({ n, t } or null), now = ms. Returns the new state and whether the wall opens.
function knock(k, now) {
  const n = k && now - k.t <= GAP ? k.n + 1 : 1;
  return n >= N ? { k: null, open: true, n } : { k: { n, t: now }, open: false, n };
}
// 💎 finding the room (once per account): 1st 50, 2nd 25, 3rd 10, everyone after 1
const PRIZE = [50, 25, 10], TOP = PRIZE[0], gemsFor = rank => PRIZE[rank - 1] || 1;
module.exports = { knock, N, GAP, TOP, gemsFor };
