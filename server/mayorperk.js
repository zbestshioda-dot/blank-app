// 🏛️ the elected mayor's perks while in office: the mayor's limousine (vehicles with `mayor: 1`) is lent for the term only
const keys = V => Object.keys(V).filter(k => V[k].mayor);
// gives (on) or takes back (off) the mayor's cars; returns true when the list changed
function syncLimo(a, on, V) {
  const ks = keys(V), had = a.vehicles || [], v = had.filter(k => !ks.includes(k));
  if (on) v.push(...ks);
  if (!on && ks.includes(a.ride)) a.ride = '';
  const changed = v.length !== had.length; a.vehicles = v; return changed;
}
module.exports = { keys, syncLimo };
