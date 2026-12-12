'use strict';
// 🕹️ game centre rules (split out of index.js, 12 Dec): claw machine catch, arcade score -> tickets, the full plush set.
// Plain functions; index.js keeps items, joy, stats, toasts.
// claw: the toy under the claw must be there, still held, and the drop close enough; a play of 2 s .. 2 min
const clawOk = (toy, held, x, aim, secs) => !!(toy && held && Number.isFinite(x) && Math.abs(x - toy.x) <= aim && secs >= 2 && secs < 120);
// any other cabinet: the score can't beat the time played (rate per second), counts only after G.min s and under 3 min
function arcScore(G, secs, score) {
  const sc = Math.max(0, Math.min(G.max, Math.floor(G.rate * secs) + 1, Math.floor(+score) || 0)), ok = secs >= G.min && secs < 180;
  return { sc, ok, tix: ok ? Math.round(sc * G.per) : 0 };
}
const setDone = (got, prizes) => Object.keys(prizes).every(k => got.includes(k));   // every plush of the set collected
module.exports = { clawOk, arcScore, setDone };
