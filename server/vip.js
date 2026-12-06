// 👑 VIP tiers from total real money paid (a.paidThb), renewal reminder + bonus. Plain rules; index.js does mail/toasts/feed.
const TIERS = [   // reach total ฿thb → VIP lv, one-time 💎 reward
  { lv: 1, thb: 50, gems: 20 },
  { lv: 2, thb: 200, gems: 60 },
  { lv: 3, thb: 500, gems: 150 },
  { lv: 4, thb: 1500, gems: 400 },
  { lv: 5, thb: 5000, gems: 1200 },
];
const RENEW_DAYS = 3, RENEW_GEMS = 50;
const lvOf = thb => TIERS.filter(t => (thb || 0) >= t.thb).length;
// tiers newly reached since a.vipGot → give their 💎 once; returns [{lv, gems}]
function grant(a) {
  const lv = lvOf(a.paidThb), had = a.vipGot || 0; if (lv <= had) return [];
  const got = TIERS.slice(had, lv); a.vipGot = lv; a.gems = (a.gems || 0) + got.reduce((s, t) => s + t.gems, 0); return got;
}
// after a refund lowered paidThb: take back 💎 of tiers no longer reached (as much as they still have)
function drop(a) {
  const lv = lvOf(a.paidThb), had = a.vipGot || 0; if (lv >= had) return 0;
  const want = TIERS.slice(lv, had).reduce((s, t) => s + t.gems, 0), take = Math.min(want, a.gems || 0); a.gems = (a.gems || 0) - take; a.vipGot = lv; return take;
}
const next = thb => TIERS.find(t => (thb || 0) < t.thb) || null;
// renewing while the old one still runs and ends within RENEW_DAYS → bonus 💎
const renewBonus = (until, t) => until > t && until - t <= RENEW_DAYS * 864e5 ? RENEW_GEMS : 0;
// which subscriptions end soon and weren't reminded for this end time yet: [{k, until}], marks a.remind
function remind(a, t) {
  const out = [], R = a.remind || (a.remind = {});
  for (const [k, until] of [['card', a.card?.until || 0], ['vip', a.vipT || 0]])
    if (until > t && until - t <= RENEW_DAYS * 864e5 && R[k] !== until) { R[k] = until; out.push({ k, until }); }
  return out;
}
// ✨ monthly shine (hybrid): the tier stays forever; topping up MONTH[lv].thb in a Thai calendar month makes the card shine
// for that month and gives MONTH[lv].gems once
const MONTH = [null, { thb: 50, gems: 10 }, { thb: 100, gems: 20 }, { thb: 200, gems: 40 }, { thb: 300, gems: 60 }, { thb: 500, gems: 100 }];
const monthKey = t => new Date(t + 7 * 3600e3).toISOString().slice(0, 7);
const monthOf = (a, t) => (a.paidM && a.paidM.k === monthKey(t) ? a.paidM : { k: monthKey(t), thb: 0, got: 0 });
function addMonth(a, thb, t) { const m = monthOf(a, t); m.thb = Math.max(0, m.thb + thb); a.paidM = m; }
const glowOn = (a, t) => { const lv = lvOf(a.paidThb); return lv > 0 && monthOf(a, t).thb >= MONTH[lv].thb; };
function monthGrant(a, t) { if (!glowOn(a, t) || monthOf(a, t).got) return 0; const g = MONTH[lvOf(a.paidThb)].gems; a.paidM.got = 1; a.gems = (a.gems || 0) + g; return g; }
module.exports = { MONTH, monthKey, monthOf, addMonth, glowOn, monthGrant, TIERS, RENEW_DAYS, RENEW_GEMS, lvOf, grant, drop, next, renewBonus, remind };
