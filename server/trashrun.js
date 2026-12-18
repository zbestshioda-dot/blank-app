'use strict';
// 🗑️ beggar trash run: what a finished run pays (plain rules; server/index.js checks the run is plausible and sends/saves).
// rubbish 2–3 LC, coin 8 LC, every 100 m 4 LC (was 2), a new personal best +20 LC + 1 LC per 10 m (max +100); cap 450 a run.
const CAP = 450;
function pay(g, boost = 0, best = 0) {
  const base = g.cups * 2 + g.cans * 3 + g.bottles * 3 + g.coins * 8 + Math.floor(g.dist / 100) * 4;
  const record = g.dist > best && g.dist >= 50, bonus = record ? Math.min(100, 20 + Math.floor(g.dist / 10)) : 0;
  const raw = Math.round((base + bonus) * (1 + boost));
  return { raw, pay: Math.min(CAP, raw), record, bonus };
}
module.exports = { pay, CAP };
