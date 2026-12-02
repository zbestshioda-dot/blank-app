'use strict';
// 🧟 คืนปล่อยผี: one zombie night in every 6-hour block (Bangkok time), at a random minute between +0:30 and +2:30
// of the block (so the werewolf night always fits 2-4 h after it and 2+ h before the next), the same for everyone (hashed from the block key). Pure so ghostnight.test.js can run it.
const BLOCK = 6 * 3600e3, BKK = 7 * 3600e3;
const hash = s => { let x = 2166136261; for (const c of s) x = Math.imul(x ^ c.charCodeAt(0), 16777619) >>> 0; return x; };
const atOf = b => b * BLOCK - BKK + 30 * 60e3 + (hash('zn' + b) % 121) * 60e3;   // zombie night of block b
function slot(t) {   // { key, at (ms) } of the block that holds t
  const b = Math.floor((t + BKK) / BLOCK), key = 'zn' + b;
  return { key, at: atOf(b) };
}
// 🐺 werewolf night: one per block too, 2-4 hours after that block's zombie night (and 2+ hours before the next one when there is room)
function wolfAt(b) {
  const z = atOf(b), gap = atOf(b + 1) - z, lo = 2 * 3600e3, hi = Math.min(4 * 3600e3, gap - lo);
  return hi < lo ? z + Math.round(gap / 2) : z + lo + (hash('ww' + b) % (Math.floor((hi - lo) / 60e3) + 1)) * 60e3;
}
function wolf(t) {   // { key, at } of the next werewolf night (or the one that started in the last 30 min)
  const b = Math.floor((t + BKK) / BLOCK);
  for (const k of [b - 2, b - 1, b]) { const at = wolfAt(k); if (at > t - 30 * 60e3) return { key: 'ww' + k, at }; }
  return { key: 'ww' + (b + 1), at: wolfAt(b + 1) };
}
const hhmm = at => { const d = new Date(at + BKK); return `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`; };
module.exports = { BLOCK, slot, wolf, wolfAt, hhmm };
