'use strict';
// 💥 a gang is disbanded: half of its bank goes back to the members by what each one donated (mem[l].dn),
// not all to the boss (members' money was walking off with them). The rest (missions, no donations) goes to the boss.
// A copy of the gang is kept for 30 days so an admin can bring it back.
const KEEP = 30 * 864e5, WAIT = 864e5;   // 💥 a disband happens 24 h after the boss asks (boss can cancel in between)
const due = (g, t) => !!g.dis && t >= g.dis;
function refund(g) {
  const half = Math.floor((g.bank || 0) / 2), mem = Object.entries(g.mem || {}), tot = mem.reduce((s, [, m]) => s + (m.dn || 0), 0), out = {};
  if (half <= 0) return out;
  let left = half;
  if (tot > 0) for (const [l, m] of mem) { const v = Math.floor(half * (m.dn || 0) / tot); if (v > 0) { out[l] = v; left -= v; } }
  if (left > 0) out[g.boss] = (out[g.boss] || 0) + left;
  return out;
}
const archive = (list, g, t, by) => [...(Array.isArray(list) ? list : []).filter(x => t - x.gone < KEEP), { ...JSON.parse(JSON.stringify(g)), gone: t, by }].slice(-50);
// bring a disbanded gang back from a saved copy (the 30-day list or a daily backup): a new id if its id is taken now,
// only members who haven't joined another gang since, the HQ left down (its decor stays in the gang's storage),
// and the bank minus the half already given back at disband. taken(id) / inGang(login) → bool, newId() → id
function revive(old, taken, inGang, newId) {
  const g = JSON.parse(JSON.stringify(old)), mem = {}, lost = []; delete g.gone; delete g.by; delete g.dis;
  for (const [l, m] of Object.entries(g.mem || {})) if (inGang(l)) lost.push(l); else mem[l] = m;
  if (!Object.keys(mem).length) return { err: 'สมาชิกทุกคนไปอยู่แก๊งอื่นแล้ว' };
  if (!mem[g.boss]) { g.boss = Object.keys(mem).find(l => mem[l].r === 'vice') || Object.keys(mem)[0]; mem[g.boss].r = 'boss'; }
  if (taken(g.id)) g.id = newId();
  g.mem = mem; g.hq = null; g.req = []; g.bank = (g.bank || 0) - Math.floor((g.bank || 0) / 2);
  return { g, lost };
}
module.exports = { KEEP, WAIT, due, refund, archive, revive };
