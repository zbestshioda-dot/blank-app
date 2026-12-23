'use strict';
// 🌅 the show scene on the player page: which outfit, pet, car, backdrop and medals stand there. Rules only (index.js sends and saves).
const has = (list, k) => !!k && (list || []).includes(k);
// what the page shows. Nothing picked yet = what the player uses now (`worn` = the outfit they wear in town); `now` = 1 then
function view(a, worn) {
  const s = a.show || {};
  return { of: s.of === undefined ? worn || '' : has(a.outfits, s.of) ? s.of : '', now: s.of === undefined ? 1 : 0,
    pet: s.pet !== undefined ? (has(a.pets, s.pet) ? s.pet : '') : a.pet || '', car: s.car !== undefined ? (has(a.vehicles, s.car) ? s.car : '') : (a.vehicles || [])[0] || '',
    ach: (s.ach || []).filter(id => has(a.ach, id)), bg: s.bg || 0, wg: a.wgo ? 1 : 0 };
}
// one tap in the show window → the new choice; a thing the player does not own changes nothing. `medal(id)` = may this title be shown as a medal
function pick(a, m, medal = () => true) {
  const sh = { ...(a.show || {}) };
  if (m.of === 'now') delete sh.of;   // back to "what I wear now"
  else if ('of' in m && (m.of === '' || has(a.outfits, m.of))) sh.of = m.of;
  if ('pet' in m && (!m.pet || has(a.pets, m.pet))) sh.pet = m.pet || '';
  if ('car' in m && (!m.car || has(a.vehicles, m.car))) sh.car = m.car || '';
  if ('bg' in m) sh.bg = Math.max(0, Math.min(11, m.bg | 0));
  if (Array.isArray(m.ach)) sh.ach = [...new Set(m.ach)].filter(id => has(a.ach, id) && medal(id)).slice(0, 3);
  return sh;
}
module.exports = { view, pick };
