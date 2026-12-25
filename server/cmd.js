'use strict';
// 📨 what a page may ask of the server ({ t: 'name', … }), one file per subject: server/cmd_*.js. index.js takes the message in, checks who sent it
// and calls the command here. Add one: a new entry in the file of its subject. What it needs from index.js stands in the list at the end of index.js
// (`require('./cmd')({ … })`); a value index.js replaces (let) is read and written as `town.name`, never taken out of `town` at the top of a file.
const GROUPS = ['move', 'looks', 'social', 'home', 'money', 'jobs', 'story', 'events', 'start', 'admin'];
module.exports = parts => {
  const lost = k => { throw Error(`"${String(k)}" is not in the list index.js gives to its commands (end of server/index.js)`); };
  const town = new Proxy(parts, { get: (o, k) => k in o ? o[k] : lost(k), set: (o, k, v) => { if (!(k in o)) lost(k); o[k] = v; return true; } });
  const all = new Map();
  for (const g of GROUPS) for (const [t, f] of Object.entries(require(`./cmd_${g}`)(town))) { if (all.has(t)) throw Error(`the command "${t}" stands in two files`); all.set(t, f); }
  return all;
};
module.exports.GROUPS = GROUPS;
