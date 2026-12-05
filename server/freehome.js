'use strict';
// 🏠 every player gets a small home free (a bed inside, 2 veg plots in the yard). Anyone who paid for a home before gets
// that price back once (the floors / yard zones / furniture they added stay and are not refunded). Pure so freehome.test.js can run it.
const OLD_PRICE = [20000, 65000, 160000];   // what each tier cost before homes were free
// once per account: -> LC refunded (0 when nothing to give back)
function refund(a) {
  if (a.hfree) return 0;
  a.hfree = 1;
  if (!a.hown) return 0;
  const back = OLD_PRICE[a.hown.tier || 0] || 0;
  a.money = (a.money || 0) + back; a.hown = { ...a.hown, paid: 0 };
  return back;
}
// no home (new, reset, sold): a free small home. -> true when one was given
function give(a, style) {
  if (a.hown) return false;
  a.hown = { style, tier: 0, lv: 1, paid: 0 }; a.hlv = 0; a.yz = []; a.fpos = {}; a.ycrops = {};
  a.furniture = (a.furniture || []).filter(k => !/^gfield/.test(k));
  return true;
}
// selling a home back: only what was paid for it after homes went free (60%)
const sellBack = a => Math.round((a.hown?.paid || 0) * 0.6);
module.exports = { OLD_PRICE, refund, give, sellBack };
