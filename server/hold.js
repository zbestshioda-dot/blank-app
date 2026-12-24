'use strict';
const FARM = require('./farm');
// ✋ an item from the bag in the hand, or 🙌 carried on the head (arms raised); everyone sees it
const has = (a, id) => (a.inv?.[id] || 0) > 0 || id.startsWith('sd_') && FARM.seedsOf(a, id.slice(3)) > 0;   // 🌱 the free seeds are not in the bag, they can be held all the same
function hold(a, m, ITEMS) {   // -> true when it changed (caller saves + sends the roster)
  const id = String(m?.item || '');
  if (id && !(ITEMS[id] && has(a, id))) return false;
  a.held = id; a.heldH = !!(id && m.head && !ITEMS[id].hold);   // (farm tools stay in the hand)
  return true;
}
const rosterHold = a => { const hd = a.held && has(a, a.held) ? a.held : ''; return { hd, hh: hd && a.heldH ? 1 : 0 }; };
const onHead = a => !!rosterHold(a).hh;   // 🙌 both hands busy: no fishing / hand jobs
const HEAD_MSG = '🙌 วางของบนหัวก่อน (กระเป๋า → 🙌 เก็บ)';
module.exports = { hold, rosterHold, onHead, HEAD_MSG };
