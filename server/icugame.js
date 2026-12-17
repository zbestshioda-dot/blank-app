'use strict';
// 🏥 ICU hands-on steps: CPR on the beat / stop the scalpel in the green zone (client game in public/icu.js)
const KIND = { '💓': 'cpr', '🔪': 'surg', '🧵': 'surg' };
const PASS = .5;   // at least half right: the step is done at once; less: the doctor finishes it by standing (slower)
// which bed step is played as a game (null = just stand and work)
function kindFor(step) { return step && step.k === 'work' && step.bed ? KIND[step.icon] || null : null; }
// the game sent to the client; harder with the doctor's level (1..)
function make(kind, lv, who) {
  const l = Math.max(1, Math.min(10, lv | 0));
  if (kind === 'cpr') return { kind, who, cpr: { bpm: Math.min(120, 96 + l * 2), n: 12 } };
  const zones = [], speeds = [];
  for (let i = 0; i < 4; i++) { const w = Math.max(.1, .26 - i * .04 - l * .006), c = .2 + Math.random() * .6; zones.push([+Math.max(0, c - w / 2).toFixed(3), +Math.min(1, c + w / 2).toFixed(3)]); speeds.push(+(.8 + i * .2 + l * .03).toFixed(2)); }
  return { kind, who, zones, speeds };
}
// score 0..1 from what the client sent (each value checked, junk counts as a miss)
function judge(g, p) {
  if (!g || !p) return 0;
  if (g.kind === 'cpr') { const off = Array.isArray(p.off) ? p.off.slice(0, g.cpr.n) : []; return off.filter(o => Number.isFinite(o) && Math.abs(o) <= 140).length / g.cpr.n; }
  const pos = Array.isArray(p.pos) ? p.pos.slice(0, g.zones.length) : [];
  return pos.filter((q, i) => Number.isFinite(q) && q >= g.zones[i][0] && q <= g.zones[i][1]).length / g.zones.length;
}
module.exports = { kindFor, make, judge, PASS };
