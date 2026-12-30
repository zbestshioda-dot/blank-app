'use strict';
// A link tag describes the signup page. It cannot authorize a referral or payout.
const channels = ['facebook', 'tiktok', 'youtube', 'line', 'discord'];
function clip(channel, value) {
  return channels.some(k => channel === k || channel === k + '_paid') && ['fish', 'home', 'chef'].includes(value) ? value : undefined;
}
function source(value) {
  if (['invite', 'share', 'pot', 'card'].includes(value)) return value;   // pot = the shabu link, card = a postcard (invite.js)
  return channels.some(k => value === k || value === k + '_paid') ? value : 'unknown';
}

// Cohorts use Thai calendar days. Purchase window = signup day through day +6.
function report(players, orders, dayNum, today, byClip = false) {
  const rows = new Map(), buyers = new Map();
  for (const a of players) {
    const day = dayNum(a.created || 0), age = today - day;
    if (age < 0 || age >= 30) continue;
    const key = a.nb?.source == null ? 'legacy' : source(a.nb.source);
    const tag = byClip && clip(key, a.nb?.clip);
    if (byClip && !tag) continue;
    const group = byClip ? key + '/' + tag : key;
    if (!rows.has(group)) rows.set(group, { key, ...(tag ? {clip: tag} : {}), n: 0, referred: 0, d1: 0, n1: 0, d7: 0, n7: 0, eligible: 0, payers: 0, thb: 0 });
    const row = rows.get(group);
    row.n++;
    if (a.refBy) row.referred++;
    for (const delay of [1, 7]) {
      if (age <= delay) continue;
      row['n' + delay]++;
      if (a.seen?.includes(day + delay)) row['d' + delay]++;
    }
    if (age >= 7) {
      row.eligible++;
      buyers.set(a.login.toLowerCase(), { row, day, paid: false });
    }
  }
  for (const o of Object.values(orders)) {
    if (o.st !== 'paid' || !o.paidT || !(o.thb > 0)) continue;
    const b = buyers.get(o.l);
    if (!b) continue;
    const age = dayNum(o.paidT) - b.day;
    if (age < 0 || age >= 7) continue;
    if (!b.paid) b.row.payers++;
    b.paid = true;
    b.row.thb += Number(o.thb);
  }
  return [...rows.values()].sort((a, b) => b.n - a.n);
}
module.exports = { channels, source, clip, report };
