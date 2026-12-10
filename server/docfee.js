// 🩺 hospital bed fee: a player-doctor proposes a price, the patient taps OK, only then the exam/treatment can go ahead.
// The agreed price is paid per cure (or check-up) while the patient stays in bed; leaving the bed ends the deal.
const MAX = 1000, TTL = 30 * 60e3;
const fee = v => Math.max(0, Math.min(MAX, Math.floor(+v) || 0));
const ok = (pt, docId, t) => !!(pt.docFee && pt.docFee.by === docId && t - pt.docFee.t < TTL);
const agree = (pt, docId, f, t) => { pt.docFee = { by: docId, fee: fee(f), t }; };
const take = pt => { const f = Math.min(pt.docFee?.fee || 0, Math.max(0, Math.floor(pt.money))); pt.money -= f; return f; };   // what they have, up to the deal
module.exports = { MAX, TTL, fee, ok, agree, take };
