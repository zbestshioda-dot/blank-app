'use strict';
// 🏪 building the town with goods (docs/design/build_goods.md): the rules. Everybody brings wood, cloth, shells, food and some money; the building grows a stage at a time in front of the whole town.
// Plain functions, no sockets: town_works.js takes the goods, saves and sends. Test: works.test.js
// A goal may be lowered while it runs, never raised.
const DAY_MAX = 40, MIN_LC = 1000, TITLE = 200, GIFT = 'xtoolbox', DISH_PTS = 150;   // pieces of a kind a person a day · points for the title and the gift · the most points one dish counts (else a few dear dishes win everything)
const LIST = [{ id: 'market', name: 'ศาลาตลาดริมน้ำ', desc: 'ศาลาไม้ริมทะเลสาบ ให้คนทั้งเมืองฝากแผงไว้ขายของ', does: 'ออกจากเกมแล้วแผงลอยของคุณยังขายต่อที่ศาลาได้อีก 24 ชม. และตั้งแผงที่ศาลาได้ด้วย', st: 'works_market', need: { wood: 800, cloth: 400, shell: 200, meal: 100, lc: 300000 } }];
const B = id => LIST.find(x => x.id === id), cur = w => LIST.find(x => !w.done.some(d => d.id === x.id)) || null;
const fresh = () => ({ got: {}, by: {}, done: [] });   // got = { kind: n } and by = { login: points } of the one being built
const frac = (b, w, k) => Math.min(1, (w.got[k] || 0) / b.need[k]), pct = (b, w) => { const K = Object.keys(b.need); return K.reduce((s, k) => s + frac(b, w, k), 0) / K.length; };
const full = (b, w) => Object.keys(b.need).every(k => (w.got[k] || 0) >= b.need[k]);
// what stands there: 0 an empty plot, 1 foundation, 2 posts, 3 roof, 4 finished
const stage = (p, done) => done ? 4 : p >= .7 ? 3 : p >= .4 ? 2 : p >= .1 ? 1 : 0;
// the goods the town lacks most: worth double (money never is)
const hot = (b, w) => Object.keys(b.need).filter(k => k !== 'lc' && frac(b, w, k) < 1).sort((x, y) => frac(b, w, x) - frac(b, w, y))[0] || '';
const lack = (b, w, k) => Math.max(0, b.need[k] - (w.got[k] || 0));
// my = a.wks = { d: day, n: { kind: brought that day } }
const room = (b, w, my, k, day) => k === 'lc' ? lack(b, w, k) : Math.min(lack(b, w, k), Math.max(0, DAY_MAX - (my?.d === day ? my.n[k] || 0 : 0)));
const points = (k, n, base, x2) => k === 'lc' ? Math.floor(n / 100) : n * Math.min(DISH_PTS, base) * (x2 ? 2 : 1);
const top = (w, n = 10) => Object.entries(w.by).sort((a, b) => b[1] - a[1]).slice(0, n);
// finished: top = the names for the plaque. What is left over goes nowhere (nothing above the goal is ever taken)
function finish(b, w, t, names) { w.done.push({ id: b.id, t, top: names, n: Object.keys(w.by).length }); w.got = {}; w.by = {}; }
module.exports = { LIST, DAY_MAX, MIN_LC, TITLE, GIFT, B, cur, fresh, pct, full, stage, hot, lack, room, points, top, finish, open: true };   // open: still being built (town_works.js keeps it; the town book asks for help only then)
