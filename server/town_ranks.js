'use strict';
// 🗓️ the page "this week" of the ranks window (a part, how it is joined: server/cmd.js `join`). Rules = weekranks.js, page = rkWeek in public/rankview.js
const R = require('./weekranks');
module.exports = town => {
const {
  accounts, isAdmin, lk, now, send, weekKey,
} = town;
let c = { t: 0, v: null };   // it reads every account: counted again at most every 30 s
function wkRank(a) {
  if (!c.v || now() - c.t > 30e3) c = { t: now(), v: R.all([...accounts.values()].filter(o => o.login && o.login !== '__meta'), { wk: weekKey(), story: town.week.cur, cab: town.wkBuilt('cab') ? town.week.cab : null }, l => { const o = accounts.get(l); return !!o && !o.ban && !isAdmin(o); }) };
  send(a, { t: 'wkrank', L: R.view(c.v, lk(a), l => town.faceOf(accounts.get(l))) });
}

return {
  wkRank,
};
};
