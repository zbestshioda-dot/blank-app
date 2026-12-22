'use strict';
// ✨ one effect in one place, so they never lie on top of each other (user-set 22 Dec). Somebody can have four on at once: m the mayor's · o the outfit's · a the walking aura · w the wings.
// Three places: the ring at the feet, round the body, the trail on the move. The phones give each place to the first one in ORD that is on (public/fxplace.js, same list);
// the player may give a place to another one: a.fxp = a letter per place, '-' = the game picks. index.js keeps the glue.
const ORD = ['moa', 'oma', 'awo'];
const pub = a => /^[-moaw]{3}$/.test(a.fxp || '') && a.fxp !== '---' ? a.fxp : '';   // what everybody is told ('' = nothing picked)
function pick(a, place, kind) {
  if (![0, 1, 2].includes(place) || typeof kind !== 'string' || kind.length !== 1 || !ORD[place].includes(kind)) return false;
  const q = [...(pub(a) || '---')]; q[place] = kind; a.fxp = q.join(''); return true;
}
const fresh = a => { a.fxp = ''; };   // save-ok: just bought something with an effect (or became mayor): back to "the game picks", so the new thing is seen
module.exports = { ORD, pub, pick, fresh };
