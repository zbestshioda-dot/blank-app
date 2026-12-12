'use strict';
// ⛽ the economy of the day (split out of index.js, 12 Dec): fuel prices move day by day like a real pump board
// (a slow wave plus a little noise, never more than ±15%), and a 14-day cycle of boom / normal / slow
// (a slow economy halves income tax). Plain rules: index.js passes the day key ('YYYY-MM-DD').
const FUEL_BAHT = 32;   // the pump board price on a normal day (just for show: the real cost scales with the same factor)
const cache = new Map();
function econ(dk) {
  if (cache.has(dk)) return cache.get(dk);
  const n = Math.round(Date.parse(dk) / 864e5);
  let x = Math.imul(n * 31 + 7, 2654435761) >>> 0; x ^= x >>> 15; x = Math.imul(x, 2246822519) >>> 0; x ^= x >>> 13; const r = (x >>> 0) / 4294967296;
  const f = Math.max(.85, Math.min(1.15, 1 + .1 * Math.sin(n * 2 * Math.PI / 9) + (r - .5) * .08));
  const cyc = Math.sin(n * 2 * Math.PI / 14 + 1), mood = cyc > .55 ? 'boom' : cyc < -.55 ? 'slow' : 'normal';
  const e = { fuel: Math.round(f * 100) / 100, taxMul: mood === 'slow' ? .5 : 1, mood };
  if (cache.size > 20) cache.clear(); cache.set(dk, e); return e;
}
const nextDay = dk => new Date(Date.parse(dk) + 864e5).toISOString().slice(0, 10);
// what the phone shows: today's litre price, tomorrow's, the tax factor and the mood
const view = dk => { const e = econ(dk), n = econ(nextDay(dk)); return { fuel: e.fuel, litre: +(FUEL_BAHT * e.fuel).toFixed(2), next: +(FUEL_BAHT * n.fuel).toFixed(2), taxMul: e.taxMul, mood: e.mood }; };
module.exports = { econ, nextDay, view, FUEL_BAHT };
