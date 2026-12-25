'use strict';
// 📨 what a page may ask of the server ({ t: 'name', … }), one file per subject: server/cmd_*.js. index.js takes the message in, checks who sent it
// and calls the command here. Add one: a new entry in the file of its subject. What it needs from index.js stands in the list at the end of index.js
// (`const TOWN = { … }`); a value index.js replaces (let) is read and written as `town.name`, never taken out of `town` at the top of a file.
const GROUPS = ['move', 'looks', 'social', 'home', 'money', 'jobs', 'story', 'events', 'start', 'admin'];
// what index.js gives away: asking for a name that is not in its list stops the start, instead of breaking when a player taps that button
const give = parts => {
  const lost = k => { throw Error(`"${String(k)}" is not in the list index.js gives to its commands (TOWN, end of server/index.js)`); };
  return new Proxy(parts, { get: (o, k) => k in o ? o[k] : lost(k), set: (o, k, v) => { if (!(k in o)) lost(k); o[k] = v; return true; } });
};
// 🧱 a part of the town (server/town_*.js): it takes what it needs from the list and what it gives joins the list
const join = (parts, part) => { const out = part(give(parts)); for (const k of Object.keys(out)) { if (k in parts) throw Error(`"${k}" is given twice (TOWN, end of server/index.js)`); parts[k] = out[k]; } return out; };
module.exports = parts => {
  const town = give(parts);
  const all = new Map();
  for (const g of GROUPS) for (const [t, f] of Object.entries(require(`./cmd_${g}`)(town))) { if (all.has(t)) throw Error(`the command "${t}" stands in two files`); all.set(t, f); }
  return all;
};
module.exports.GROUPS = GROUPS; module.exports.give = give; module.exports.join = join;
