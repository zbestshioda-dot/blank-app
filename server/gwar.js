'use strict';
// ⚔️ weekend gang war: Sat + Sun 19:00–19:30 Thai time. During the week a gang's boss/vice signs up (fee from the gang bank).
// In the war, every 10 s each flag goes to the signed gang with the most members standing in its ring (max 3 count, a tie = nobody), +1 point.
// Most points wins: the fees are split 60/30/10% into the top 3 gang banks (+ a town bonus for 1st); members who stood
// on a held flag for at least 1 min get a personal prize. Fewer than 2 gangs signed = no war, fees back.
const GW = {
  days: [6, 0], hour: 19, dur: 30 * 60e3, tick: 10e3, warn: 10 * 60e3, fee: 5000, bonus: 10000, split: [.6, .3, .1], r: 3.5, minTicks: 6, cap: 3,   // cap: members of one gang that count at one flag (a big gang can't just pile on)
  prize: [{ money: 2000, gems: 5 }, { money: 1000, gems: 3 }, { money: 500, gems: 2 }], join: 300,
  flags: [{ st: 'wish', n: 'ธงน้ำพุ' }, { st: 'fortune', n: 'ธงหมอดู' }, { st: 'pier_p', n: 'ธงท่าน้ำ' }],
};
const TH = 7 * 3600e3, DAY = 864e5;
// the war running now, or the next one: { key, start, end }
function slotAt(t) {
  const mid = Math.floor((t + TH) / DAY) * DAY - TH;   // Thai midnight today, as UTC ms
  for (let k = 0; k < 8; k++) {
    const d0 = mid + k * DAY, dow = new Date(d0 + TH).getUTCDay(); if (!GW.days.includes(dow)) continue;
    const start = d0 + GW.hour * 3600e3, end = start + GW.dur;
    if (end > t) return { key: new Date(d0 + TH).toISOString().slice(0, 10), start, end };
  }
}
const fresh = key => ({ key, signed: {}, on: 0, done: 0, warned: 0, pts: {}, ind: {}, who: {}, flags: GW.flags.map(() => null) });
// counts = { gid: n } → the gang with the most (alone), else null
function holder(counts) {
  let best = null, n = 0, tie = false;
  for (const [g, c] of Object.entries(counts)) { if (c > n) { best = g; n = c; tie = false; } else if (c === n) tie = true; }
  return n > 0 && !tie ? best : null;
}
// near[i] = [{ l: login, g: gid }] standing in flag i's ring (signed gangs only). Returns the flags that changed hands: [{ i, g }]
function tick(st, near) {
  const moved = [];
  near.forEach((list, i) => {
    const counts = {}; for (const p of list) counts[p.g] = Math.min(GW.cap, (counts[p.g] || 0) + 1);
    const h = holder(counts);
    if (h !== st.flags[i]) { st.flags[i] = h; moved.push({ i, g: h }); }
    if (!h) return;
    st.pts[h] = (st.pts[h] || 0) + 1;
    for (const p of list) if (p.g === h) { st.ind[p.l] = (st.ind[p.l] || 0) + 1; st.who[p.l] = h; }
  });
  return moved;
}
// at the end: gang ranks with bank pay, and each member's pay (inGang(login, gid) = still in that gang)
function results(st, inGang) {
  const pot = Object.keys(st.signed).length * GW.fee;
  const rank = Object.entries(st.pts).filter(([g, p]) => p > 0 && st.signed[g]).sort((x, y) => y[1] - x[1])
    .map(([g, pts], i) => ({ g, pts, bank: i < 3 ? Math.floor(pot * GW.split[i]) + (i === 0 ? GW.bonus : 0) : 0 }));
  const at = Object.fromEntries(rank.map((r, i) => [r.g, i]));
  const pay = [];
  for (const [l, n] of Object.entries(st.ind)) {
    const g = st.who[l]; if (n < GW.minTicks || !inGang(l, g)) continue;
    const pr = GW.prize[at[g]]; pay.push({ l, g, money: pr ? pr.money : GW.join, gems: pr ? pr.gems : 0 });
  }
  return { rank, pay };
}
module.exports = { GW, slotAt, fresh, holder, tick, results };
