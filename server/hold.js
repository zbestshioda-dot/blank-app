'use strict';
// ✋ an item from the bag in the hand, or 🙌 carried on the head (arms raised); everyone sees it
function hold(a, m, ITEMS) {   // -> true when it changed (caller saves + sends the roster)
  const id = String(m?.item || '');
  if (id && !(ITEMS[id] && (a.inv?.[id] || 0) > 0)) return false;
  a.held = id; a.heldH = !!(id && m.head && !ITEMS[id].hold);   // (farm tools stay in the hand)
  return true;
}
const rosterHold = a => { const hd = a.held && (a.inv?.[a.held] || 0) > 0 ? a.held : ''; return { hd, hh: hd && a.heldH ? 1 : 0 }; };
const onHead = a => !!rosterHold(a).hh;   // 🙌 both hands busy: no fishing / hand jobs
const HEAD_MSG = '🙌 วางของบนหัวก่อน (กระเป๋า → 🙌 เก็บ)';
module.exports = { hold, rosterHold, onHead, HEAD_MSG };
