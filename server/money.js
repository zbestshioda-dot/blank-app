'use strict';
// 💸 paying: money is kept whole first, so a hidden .6 never blocks paying the amount shown on screen
function take(a, amount) {
  a.money = Math.round(a.money);
  if (a.money < amount) return false;
  a.money -= amount; return true;
}
// 💳 card: short on cash -> the rest comes out of the bank account (whole LC). Returns the bank part, or -1 when both together are short.
function takeCard(a, amount) {
  if (!(amount >= 0 && amount < Infinity)) return -1;   // NaN or minus would print money
  a.money = Math.round(a.money);
  if (a.money >= amount) { a.money -= amount; return 0; }
  const rest = amount - Math.max(0, a.money), bank = Math.floor(a.bank || 0);
  if (rest > bank) return -1;
  a.money -= amount - rest; a.bank -= rest; return rest;
}
// 🏴 gang pay bonuses (house level + turf + BBQ party + HQ buff) stack up to a cap, so a gang never out-earns solo players by too much
const gangBonus = (parts, max = .25) => Math.min(max, parts.reduce((s, x) => s + (+x || 0), 0));
// 💎 real-money top-up paused (user-set 16 Dec): no new orders; orders already open still finish (slip check, Paddle poll)
const PAY_PAUSED = process.env.PAY_PAUSED !== '0';   // PAY_PAUSED=0 turns it back on (pay.test.js does)
const payMethodsOf = (slip, paddle) => PAY_PAUSED ? {} : { ...(slip ? { slip: 1 } : {}), ...(paddle ? { paddle: 1 } : {}) };
module.exports = { take, takeCard, gangBonus, PAY_PAUSED, payMethodsOf };
