'use strict';
// 🗑️ beggar trash run: what a finished run pays (plain rules; server/index.js checks the run is plausible and sends/saves).
// rubbish 5–8 LC, coin 20 LC, every 100 m 10 LC, a new personal best +20 LC + 1 LC per 10 m (max +100), all x the job level's pay;
// at most 500 LC x level a run. (22 Dec: was 2–3 / 8 / 4, a 29-second run paid 35 LC next to 240 for a mission)
const CAP = 500;
function pay(g, boost = 0, best = 0, mul = 1) {
  const base = g.cups * 5 + g.cans * 8 + g.bottles * 8 + g.coins * 20 + Math.floor(g.dist / 100) * 10;
  const record = g.dist > best && g.dist >= 50, bonus = record ? Math.min(100, 20 + Math.floor(g.dist / 10)) : 0;
  const raw = Math.round((base + bonus) * (1 + boost) * mul);
  return { raw, pay: Math.min(Math.round(CAP * mul), raw), record, bonus };
}
module.exports = { pay, CAP };
