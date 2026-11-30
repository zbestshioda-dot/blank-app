'use strict';
// 🏋️ working out to the beat: while on a gym machine the action button pulses; a tap on the beat sends one hit.
// A hit adds a little happiness and health (never energy or the energy ceiling, so the day pass is worth the same).
const GAP = 600;                      // ms: at most one hit per beat (the beat is 800 ms)
const GAIN = { happy: .5, health: .1 };
// gym = the player's a.gym (null when not on a machine), t = now; returns the gains, or null when the hit does not count
function beat(gym, t) {
  if (!gym || t - (gym.bt || 0) < GAP) return null;
  gym.bt = t; return GAIN;
}
module.exports = { beat, GAP, GAIN };
