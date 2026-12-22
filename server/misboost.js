'use strict';
// 💪 job missions, "work on the spot" steps: tapping the action button speeds the job up.
// Each tap adds 4% of the job (at least 0.25 s); the caller rate-limits taps (~5 a second), so busy hands finish ~3x faster.
const RANGE = 1.9;
// c = the mission's current step, d = the player's distance from its spot; returns the new progress, or null if the tap does nothing
function boost(c, d) {
  if (c?.k !== 'work' || !(d < RANGE)) return null;
  return Math.min(c.sec, (c.prog || 0) + Math.max(.25, c.sec * .04));
}
// 🎮 while the player is in the step's mini-game the job waits (it used to finish by itself first and the stars were lost); at most HOLD ms
const HOLD = 25000;
const held = (mini, i, t) => !!mini && mini.i === i && t - mini.t0 < HOLD;
module.exports = { boost, held, HOLD, RANGE };
