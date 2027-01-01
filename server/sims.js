'use strict';
// 🚶 people who live by what they need, like in The Sims (1 Jan, user): rules only. Who walks them = simwalk.js (the passers-by) and town_npcs.js (the townsfolk in their free hours).
// food · rest · fun · soc: 100 = content, 0 = cannot wait. Everybody has one trait; the most pressing wish wins, never the same thing twice in a row for long.
const DECAY = { food: 100 / 900, rest: 100 / 1100, fun: 100 / 700, soc: 100 / 550 };   // a second: about once round all four in a town day
const DO = {   // what they can do: [the need it fills, how much a second, the thought over the head]
  eat: ['food', 4, '🍜'], sit: ['rest', 2, '😴'], ride: ['fun', 1.4, '🎡'], fish: ['fun', 1.2, '🎣'], shop: ['fun', 3, '🛍️'], chat: ['soc', 7, '💬'], work: [null, 0, '💼'], walk: [null, 0, ''],
};
const TRAITS = { foodie: { eat: 1.5 }, sleepy: { sit: 1.5 }, player: { ride: 1.6 }, angler: { fish: 1.8 }, shopper: { shop: 1.6 }, social: { chat: 1.6 }, worker: { work: 2 }, walker: { walk: 2 } };
const MAX = 32, NIGHT = 18;   // (12 and 4 until 2 Jan: a third of them sat in an office and a phone screen showed one person in three looks; user: too few)
const want = (real, h) => { const n = h >= 23 || h < 6 ? NIGHT : MAX; return Math.max(Math.ceil(n / 2), n - Math.floor(real / 4)); };   // passers-by about: fewer at night, a few less when real people fill the town, never less than half
const fresh = (r = Math.random) => ({ food: 30 + r() * 65, rest: 30 + r() * 65, fun: 30 + r() * 65, soc: 30 + r() * 65, trait: Object.keys(TRAITS)[Math.floor(r() * 8)], last: '' });
function tick(s, dt, doing) {
  for (const k in DECAY) s[k] = Math.max(0, s[k] - DECAY[k] * dt);
  const d = DO[doing]; if (d?.[0]) s[d[0]] = Math.min(100, s[d[0]] + d[1] * dt);
}
const urge = (s, k) => (DO[k][0] ? ((100 - s[DO[k][0]]) / 100) ** 2 : k === 'work' ? .03 : .2) * (TRAITS[s.trait]?.[k] || 1) * (s.last === k ? .4 : 1);
// what now? can = the things possible here and now → the best one (a little luck, so two people with the same wish do not march together)
const choose = (s, can, r = Math.random) => can.map(k => [k, urge(s, k) + r() * .1]).sort((a, b) => b[1] - a[1])[0]?.[0] || 'walk';
// how long they stay at it: until they have had enough
const secs = (s, k, r = Math.random) => { const d = DO[k]; return k === 'work' ? 20 + r() * 25 : k === 'walk' ? 4 + r() * 10 : Math.max(8, Math.min(75, (98 - s[d[0]]) / d[1])); };
module.exports = { DECAY, DO, TRAITS, MAX, NIGHT, want, fresh, tick, urge, choose, secs };
