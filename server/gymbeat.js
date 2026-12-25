'use strict';
// 🏋️ the games on the gym machines (public/gymgame.js): every good move sends one hit. A hit adds a little happiness and health
// (never energy, so the day pass is worth the same) and pushes the treadmill/bike progress toward the next energy-ceiling point:
// 0.4 s extra, 0.8 s from 10 good moves in a row. A mistake (`miss`) or a long pause ends the row.
const GAP = 600;                      // ms: at most one hit in this time
const CHAIN = 5200;                   // ms: a hit within this of the last one keeps the row (one lift or two breaths apart)
const GAIN = { happy: .5, health: .1 };
const BOOST = [.4, .8], BIG = 10;     // seconds of machine progress per hit; BIG = row for the bigger boost
// gym = the player's a.gym (null when not on a machine), t = now; returns the gains (+ acc = seconds of progress, n = row), or null
function beat(gym, t, miss) {
  if (!gym) return null;
  if (miss) { gym.bc = 0; return null; }
  if (t - (gym.bt || 0) < GAP) return null;
  gym.bc = t - (gym.bt || 0) <= CHAIN ? (gym.bc || 0) + 1 : 1; gym.bt = t;
  return { ...GAIN, acc: BOOST[gym.bc >= BIG ? 1 : 0], n: gym.bc };
}
// best = the player's longest row per machine ({ tread: 14 }); returns it with this row in it
const best = (b, k, n) => n > ((b || {})[k] || 0) ? { ...b, [k]: n } : b;
module.exports = { beat, best, GAP, CHAIN, GAIN, BOOST, BIG };
