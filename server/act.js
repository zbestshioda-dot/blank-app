'use strict';
// 🏪 what happens when a player uses a building or a spot in town ({ t: 'act', st: station, a: 'buy' }), one file per subject: server/act_*.js.
// act() in index.js checks first (near enough, awake, open, not in jail, …), then calls 'type.action' here: (a, m, s, { key, wb }) = player, message, station,
// the full name pressed, wellbeing. Several names with one body stand in one entry with spaces between. What it needs from index.js: like the commands (server/cmd.js).
const { give } = require('./cmd'), GROUPS = ['market', 'shop', 'food', 'health', 'fish', 'fun', 'temple', 'home', 'work'];
module.exports = parts => {
  const town = give(parts), all = new Map();
  for (const g of GROUPS) for (const [k, f] of Object.entries(require(`./act_${g}`)(town))) for (const n of k.split(' ')) { if (all.has(n)) throw Error(`the action "${n}" stands twice`); all.set(n, f); }
  return all;
};
module.exports.GROUPS = GROUPS;
