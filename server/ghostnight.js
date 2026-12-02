'use strict';
// 🧟 คืนปล่อยผี: one zombie night in every 6-hour block (Bangkok time), at a random minute between +1:00 and +5:30
// of the block, the same for everyone (hashed from the block key). Pure so ghostnight.test.js can run it.
const BLOCK = 6 * 3600e3, BKK = 7 * 3600e3;
const hash = s => { let x = 2166136261; for (const c of s) x = Math.imul(x ^ c.charCodeAt(0), 16777619) >>> 0; return x; };
function slot(t) {   // { key, at (ms) } of the block that holds t
  const b = Math.floor((t + BKK) / BLOCK), key = 'zn' + b;
  return { key, at: b * BLOCK - BKK + 3600e3 + (hash(key) % 271) * 60e3 };
}
const hhmm = at => { const d = new Date(at + BKK); return `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`; };
module.exports = { BLOCK, slot, hhmm };
