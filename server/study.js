'use strict';
// 🎓 a class at the university = one short game (user-set 25 Dec: no more sitting and waiting). Which game a class is, what it is worth, studying together.
// Finishing the game always gives the class; playing well, classmates at the desks, a teacher's help and the question at the end only add EXP. Nobody can fail.
// The games: public/classgames.js, classgames2.js, classgames3.js (one entry each in CGS), the desk's window: public/classroom.js. Test: study.test.js
const GAMES = {
  hs: ['rocket', 'citymap', 'cake', 'hop'],
  degree: ['micro', 'jar', 'bridge', 'robot', 'moon', 'slides'],
  polAcad: ['traffic', 'rope', 'finger'],
};
const ENERGY = 8, MIN = 8000, LONG = 10 * 60e3, HELP = 15 * 60e3;   // (energy goes through spend(), which adds the town's factor)
const STAR = { 1: 0, 2: .15, 3: .3 }, FRIEND = .15, MATE = .1, MATE_MAX = .3, TEACH = .2, ASK = .1;
const game = (id, n) => { const L = GAMES[id]; return L ? L[(n || 0) % L.length] : ''; };
const stars = s => s >= .75 ? 3 : s >= .4 ? 2 : 1;
const r1 = n => Math.round(n * 10) / 10;
// who sits at the other desks: friends (in the phone's contacts) are worth more
const mateUp = (friends, others) => Math.min(MATE_MAX, friends * FRIEND + others * MATE);
const open = (id, n, t) => ({ id, n, g: game(id, n), t0: t });
// is this answer from the page the end of the class that is running? '' = yes
const wrong = (run, a, t) => !run ? 'none' : run.id !== a.enrolled || run.n !== (a.classes || 0) ? 'old' : t - run.t0 > LONG ? 'late' : '';
// what a finished class gives: base EXP + each extra on its own line. half = part of a class from the days of sitting and waiting (never lost: it counts as an extra)
function result(run, score, t, base, x = {}) {
  const s = t - run.t0 < MIN ? 0 : Math.min(1, Math.max(0, +score || 0)), n = stars(s), parts = [];
  const add = (k, u) => { if (u > 0) parts.push([k, r1(base * u)]); };
  add('star', STAR[n]); add('mate', mateUp(x.friends || 0, x.others || 0)); add('teach', x.teach ? TEACH : 0); add('half', Math.min(.5, x.half || 0));
  return { stars: n, base, parts, xp: r1(base + parts.reduce((q, p) => q + p[1], 0)) };
}
// the question at the end of a class: [what the player sees, what the server keeps]
function ask(quiz, id, rnd = Math.random) {
  const pool = quiz.filter(q => q.lv === (id === 'degree' ? 'uni' : 'hs')), q = pool[Math.floor(rnd() * pool.length)]; if (!q) return [null, null];
  const o = q.o.map((txt, i) => ({ txt, ok: !i, k: rnd() })).sort((a, b) => a.k - b.k);
  return [{ q: q.q, o: o.map(v => v.txt) }, { ans: o.findIndex(v => v.ok), xp: 0 }];
}
const askXp = base => r1(base * ASK);
module.exports = { GAMES, ENERGY, MIN, LONG, HELP, game, stars, mateUp, open, wrong, result, ask, askXp };
