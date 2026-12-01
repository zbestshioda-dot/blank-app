'use strict';
// 🦹 crooks: whoever pickpockets or hits someone wears the thief outfit and a red name until their virtue is back to 0 or more.
// Anyone may catch a wanted crook (the crook pays the fine to the catcher); in jail every stolen coin goes back to its owner.
// While red: shops won't sell to them; the police give a special quest (pick up rubbish, virtue only, no money) until virtue is 0.
const FINE = 300;          // per wanted star, paid by the crook to whoever catches them
const BIN_V = 20;          // virtue for each rubbish bin cleaned on the police quest
const BIN_CD = 10 * 60e3;  // the same bin again after 10 minutes

const crookOf = a => !!a.crook && (a.virtue || 0) < 0;
// virtue back to 0 or more: the red name, the thief outfit and the quest go; true when something changed
function settle(a) { if (!a.crook || (a.virtue || 0) < 0) return false; a.crook = 0; a.redeem = 0; a.rbin = null; return true; }
// the fine for catching a crook with `stars`: taken from the crook's money (never below 0); returns what was actually taken
function takeFine(crook, stars) { const f = Math.min(FINE * Math.max(1, stars), Math.max(0, Math.floor(crook.money || 0))); crook.money -= f; return f; }
// what was stolen goes back in full to each victim; the crook pays it back as far as their money goes. Returns [[login, name, amt]]
function refund(crook) {
  const out = [];
  for (const l of crook.loot || []) { if (!(l.amt > 0)) continue; crook.money = Math.max(0, (crook.money || 0) - l.amt); out.push([l.to, l.n, l.amt]); }
  crook.loot = []; return out;
}
// a rubbish bin on the police quest: { err } or { v } (virtue to add)
function cleanBin(a, binId, t) {
  if (!crookOf(a) || !a.redeem) return { err: 'ต้องรับเควส "ทำความดีชดเชย" ที่สถานีตำรวจก่อน' };
  a.rbin = a.rbin || {};
  if (binId in a.rbin && t - a.rbin[binId] < BIN_CD) return { err: 'ถังนี้เพิ่งเก็บไปแล้ว ไปถังอื่นก่อนนะ' };
  for (const k of Object.keys(a.rbin)) if (t - a.rbin[k] >= BIN_CD) delete a.rbin[k];
  a.rbin[binId] = t; return { v: Math.min(BIN_V, -(a.virtue || 0)) };
}
// shops refuse a crook: the act actions that spend money in a shop
const NO_SALE = new Set(['buy', 'outfit', 'eat', 'order']);
const refuses = (a, act) => crookOf(a) && NO_SALE.has(act);

module.exports = { FINE, BIN_V, BIN_CD, crookOf, settle, takeFine, refund, cleanBin, refuses };
