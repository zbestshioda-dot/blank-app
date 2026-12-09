'use strict';
// 💥 a gang is disbanded: half of its bank goes back to the members by what each one donated (mem[l].dn),
// not all to the boss (members' money was walking off with them). The rest (missions, no donations) goes to the boss.
// A copy of the gang is kept for 30 days so an admin can bring it back.
const KEEP = 30 * 864e5;
function refund(g) {
  const half = Math.floor((g.bank || 0) / 2), mem = Object.entries(g.mem || {}), tot = mem.reduce((s, [, m]) => s + (m.dn || 0), 0), out = {};
  if (half <= 0) return out;
  let left = half;
  if (tot > 0) for (const [l, m] of mem) { const v = Math.floor(half * (m.dn || 0) / tot); if (v > 0) { out[l] = v; left -= v; } }
  if (left > 0) out[g.boss] = (out[g.boss] || 0) + left;
  return out;
}
const archive = (list, g, t, by) => [...(Array.isArray(list) ? list : []).filter(x => t - x.gone < KEEP), { ...JSON.parse(JSON.stringify(g)), gone: t, by }].slice(-50);
module.exports = { KEEP, refund, archive };
