'use strict';
// 🤒 diseases: who can catch what, cures and immunity, the doctor's symptom list (glue in index.js: toasts, sends, saving)
const MAX = 3, IMMUNE_MS = 20 * 60000, NEWBIE_MS = 3 * 3600e3, NEWBIE_EARN = 3000;
const allSym = DZ => [...new Set(Object.values(DZ).flatMap(d => d.sym))];
// the bed's symptom list: the disease's own symptoms + one unrelated one, shuffled (kept while the disease is the same)
function bedSym(symV, d, DZ, ALL, rnd = Math.random) {
  if (symV?.d === d) return symV;
  const own = DZ[d].sym, decoy = ALL.filter(x => !own.includes(x));
  return { d, s: [...own, ...(decoy.length ? [decoy[Math.floor(rnd() * decoy.length)]] : [])].sort(() => rnd() - .5) };
}
const logAdd = (log, ms, ok) => [...(log || []), [Math.max(0, Math.round(ms)), ok ? 1 : 0]].slice(-40);   // last 40 answers: [ms, right?]
const prod = (dz, DZ, key) => (dz || []).reduce((m, d) => m * (DZ[d]?.[key] || 1), 1);
const newbie = (a, t) => t - (a.created || t) < NEWBIE_MS || (a.earned || 0) < NEWBIE_EARN;
// can a catch this now? (god-locked players and the chance roll are checked by the caller)
const canCatch = (a, id, DZ, t) => !!DZ[id] && !(a.dz || []).includes(id) && (a.dz || []).length < MAX && !a.down && !((a.immune?.[id] || 0) > t) && !newbie(a, t);
// cured: the new dz list and immunity, or null when a did not have it
const cured = (a, id, t) => (a.dz || []).includes(id) ? { dz: a.dz.filter(x => x !== id), immune: { ...(a.immune || {}), [id]: t + IMMUNE_MS } } : null;
module.exports = { MAX, IMMUNE_MS, allSym, bedSym, logAdd, prod, newbie, canCatch, cured };
