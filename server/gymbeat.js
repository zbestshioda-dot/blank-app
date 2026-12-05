'use strict';
// 🏋️ working out to the beat: while on a gym machine the action button pulses; a tap on the beat sends one hit.
// A hit adds a little happiness and health (never energy, so the day pass is worth the same) and pushes the
// treadmill/bike progress toward the next energy-ceiling point: every hit = 0.4 s extra (×1.5 when you tap every beat),
// 0.8 s from 10 hits in a row (×2). Missing a beat (no hit for over 1.1 s) resets the combo.
const GAP = 600;                      // ms: at most one hit per beat (the beat is 800 ms)
const CHAIN = 1100;                   // ms: a hit within this of the last one keeps the combo
const GAIN = { happy: .5, health: .1 };
const BOOST = [.4, .8], BIG = 10;     // seconds of machine progress per hit; BIG = combo for the bigger boost
// gym = the player's a.gym (null when not on a machine), t = now; returns the gains (+ acc = seconds of progress, n = combo), or null
function beat(gym, t) {
  if (!gym || t - (gym.bt || 0) < GAP) return null;
  gym.bc = t - (gym.bt || 0) <= CHAIN ? (gym.bc || 0) + 1 : 1; gym.bt = t;
  return { ...GAIN, acc: BOOST[gym.bc >= BIG ? 1 : 0], n: gym.bc };
}
module.exports = { beat, GAP, CHAIN, GAIN, BOOST, BIG };
