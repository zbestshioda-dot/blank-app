'use strict';
// 💸 paying: money is kept whole first, so a hidden .6 never blocks paying the amount shown on screen
function take(a, amount) {
  a.money = Math.round(a.money);
  if (a.money < amount) return false;
  a.money -= amount; return true;
}
module.exports = { take };
