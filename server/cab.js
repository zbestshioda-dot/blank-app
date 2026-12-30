'use strict';
// 🕹️ the town's arcade machine (docs/design/town_week.md, story 2): two games taking turns by the week, one board for the whole town, PLAYER 0's score to beat. Plain functions; town_cab.js does the paying and sending. Test: cab.test.js
// min = shortest real game (s), rate = most points a second, max = score cap, p0 = PLAYER 0's score, tix = tickets a point
const W = require('./townweek'), DAY = 864e5;
const GAMES = {
  tower: { name: 'ต่อตึกเสียดฟ้า', min: 2, rate: 1.7, max: 300, p0: 25, tix: .5 },
  bus: { name: 'รถเมล์สาย 99', min: 3, rate: 2, max: 170, p0: 24, tix: .5 },
};
const PRICE = 20, TIX = 20, BEAT = 3, PRIZE = [10, 5, 3], LONG = 900, KEYS = Object.keys(GAMES), PUB = { price: PRICE, beat: BEAT, prize: PRIZE };
const week = t => W.dayN(W.monday(t));
// the game of this week: the one that won the vote first, then they take turns
const gameOf = (o, open, star, t) => { const n = Math.round((week(t) - week(open)) / 7); return o[(star + Math.max(0, n)) % o.length]; };
const fresh = (g, t) => ({ w: week(t), g, b: {}, last: null });
const top = (c, n = 10) => Object.entries(c.b).sort((x, y) => y[1][0] - x[1][0] || x[1][2] - y[1][2]).slice(0, n);   // the same score: who was first
// a new week: → { cab, won: [[login, score, gems]] } or null when it is still the same week
function roll(c, g, t) {
  if (c && c.w === week(t)) return null; const won = c ? top(c, 3).map(([l, x], i) => [l, x[0], PRIZE[i]]) : [], n = fresh(g, t), t1 = c && top(c, 1)[0];
  n.last = t1 ? { n: t1[1][1], sc: t1[1][0], g: c.g } : c?.last || null; return { cab: n, won };
}
// what a game that took `secs` may have scored
const score = (g, secs, s) => { const G = GAMES[g], sc = Math.max(0, Math.min(G.max, Math.floor(G.rate * secs), Math.floor(+s) || 0)); return secs >= G.min && secs < LONG ? sc : 0; };
// a game is over. → { sc, best: a new best of mine, beat: PLAYER 0 beaten (the first time this week), first: now on top, tix }. count = 0: an admin tries it out
function play(c, l, name, sc, t, count = 1) {
  const o = c.b[l], G = GAMES[c.g], tix = Math.min(TIX, Math.round(sc * G.tix)), best = sc > (o?.[0] || 0), was = top(c, 1)[0]; if (!count) return { sc, best: false, beat: false, first: false, tix };
  const beat = sc > G.p0 && !o?.[3]; if (best) c.b[l] = [sc, name, t, o?.[3] || 0]; if (beat) c.b[l][3] = 1;
  return { sc, best, beat, first: best && sc > 0 && top(c, 1)[0][0] === l && was?.[0] !== l, tix };
}
module.exports = { GAMES, KEYS, PUB, PRICE, TIX, BEAT, PRIZE, week, gameOf, fresh, top, roll, score, play, DAY };
