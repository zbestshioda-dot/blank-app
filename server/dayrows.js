'use strict';
// 📊 God → วัดผล: one row of numbers per day (who came, who is new, who came back, money). Plain function, numbers only, never who. Used twice by adminStats: the last 30 days, and as far back as the town knows
const NBM = require('./newbie');
const FAR = 120;   // days a player's `seen` keeps (markSeen in town_stats.js)
function rows(players, orders, dayNum, today, N) {
  const d0 = today - N + 1, idx = d => d - d0, z = v => Array(N).fill(v), S = { d0, today, newN: z(0), active: z(0), d1: null, d7: null, thb: z(0), payers: null, retention: {} }, back = { 1: z(0), 7: z(0) };
  for (const a of players) {
    const cd = dayNum(a.created || 0), seen = new Set(a.seen?.length ? a.seen : [cd]);
    if (!a.seen?.length && a.lastLogin) seen.add(dayNum(Date.parse(a.lastLogin + 'T12:00:00+07:00')));   // players from before tracking: their first and last day only
    for (const d of seen) if (d >= d0 && d <= today) S.active[idx(d)]++;
    if (cd < d0 || cd > today) continue;
    S.newN[idx(cd)]++; for (const k of [1, 7]) if (seen.has(cd + k)) back[k][idx(cd)]++;
  }
  for (const k of [1, 7]) { const { daily, ...sum } = NBM.retention(S.newN, back[k], k); S['d' + k] = daily; S.retention['d' + k] = sum; }
  const pay = Array.from({ length: N }, () => new Set());
  for (const o of orders) if (o.st === 'paid' && o.paidT) { const d = dayNum(o.paidT); if (d >= d0 && d <= today) { S.thb[idx(d)] += o.thb || 0; pay[idx(d)].add(o.l); } }
  S.payers = pay.map(x => x.size); return S;
}
// how many days back the numbers are true: from the first day anybody's days were noted, 30 at least
const far = (players, today) => { let m = today; for (const a of players) if (a.seen?.length && a.seen[0] < m) m = a.seen[0]; return Math.min(FAR, Math.max(30, today - m + 1)); };
module.exports = { rows, far, FAR };
