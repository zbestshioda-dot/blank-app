'use strict';
// 🎬 the story of the week: the rules (docs/design/town_week.md). Monday a townsperson asks for help, everybody picks a part with three steps, the town brings goods together,
// Wednesday–Friday a vote decides how it ends, Saturday 19:00 a party, and what was built stays. Plain functions; town_week.js does the sending and saving. Test: townweek.test.js
const DAY = 864e5, TH = 7 * 36e5, HR = 36e5, SHARE = .35, CAP = 20, EASY = .6, PTS = { fish: 3, dish: 8, wood: 4, part: 8, ball: 3 }, kinds = S => Object.keys(S.need);
const dayN = t => Math.floor((t + TH) / DAY), dow = t => (dayN(t) + 3) % 7;   // 0 = Monday (Thai time)
const monday = t => (dayN(t) - dow(t)) * DAY - TH;
// a story that could begin now: this week if it is Monday to Wednesday, else next Monday
const startAt = t => dow(t) <= 2 ? monday(t) : monday(t) + 7 * DAY;
// T = the times of a week that starts at `from`
const times = from => ({ vote: from + 2 * DAY, shut: from + 5 * DAY, party: from + 5 * DAY + 19 * HR, over: from + 5 * DAY + 19 * HR + 40 * 6e4, late: from + 12 * DAY + 19 * HR, end: from + 14 * DAY });
// when it makes way for the next one: opened in its own week = the next Monday, so every Monday has a new story; opened late = a week after that
const ends = c => c.open && c.open < c.from + 7 * DAY ? c.from + 7 * DAY : times(c.from).end;
// what the town must bring: from how many played last week; a story that starts late in the week asks for less
function goal(S, players, from, t) {
  const left = Math.min(1, Math.max(.4, (from + 5 * DAY - t) / (5 * DAY)));
  return Object.fromEntries(kinds(S).map(k => [k, Math.max(S.min[k], Math.round(players * SHARE * S.need[k] * left))]));
}
const fresh = (S, from) => ({ id: S.id, from, goal: null, got: Object.fromEntries(kinds(S).map(k => [k, 0])), by: {}, vote: {}, inv: {}, star: 0, open: 0, told: 0 });
const part = c => { const K = Object.keys(c.goal || {}); return K.length ? K.reduce((s, k) => s + Math.min(1, c.got[k] / c.goal[k]), 0) / K.length : 0; };   // 0…1
const winner = c => { const n = [0, 0]; for (const v of Object.values(c.vote)) n[v ? 1 : 0]++; return n[1] > n[0] ? 1 : 0; };
// does it open now? At the party when most of it is there (the townsfolk bring the rest), else the moment it is full, at the latest a week later
const opens = (c, t) => { const T = times(c.from), p = part(c); return !c.open && !!c.goal && t >= T.party && (p >= EASY || t >= T.late); };
// ---- one player: w = { id, r: part, i: step, n: done of it, g: { fish, wood, dish } brought for it, who: [invited], fin, bowl, d: day, dn: { kind: brought today } }
const mine = (w, c) => w && w.id === c.id ? w : null;
const step = (S, w) => w?.r && !w.fin ? S.roles[w.r].steps[w.i] : null;
function pick(S, w0, c, r) {   // choose a part, or change it while its first step is not done yet
  if (!Object.hasOwn(S.roles, r)) return null; const w = mine(w0, c); if (w && (w.i > 0 || w.fin)) return null;
  return { ...(w || {}), id: c.id, r, i: 0, n: 0 };
}
const gave = (s, w) => Object.entries(s.give).every(([k, q]) => (w.g?.[k] || 0) >= q);
function next(S, w) {   // on to the next step; what was brought before its turn counts too
  const L = S.roles[w.r].steps; if (L[w.i].k === 'give') delete w.g; w.i++; w.n = 0;
  if (w.i >= L.length) { w.fin = 1; return 'fin'; } return L[w.i].k === 'give' && gave(L[w.i], w) ? next(S, w) : 'step';
}
const same = (want, x) => want === x || want === 'job' && /^(job_|work$|treat$|deliver$)/.test(x);
// something was done: k = q / eat / gift / ask / who, x = which (quest type, townsperson). '' = not what the step asks, 'more', 'step' = that one done, 'fin' = all three
function did(S, w, k, x, n = 1) {
  const s = step(S, w); if (!s || s.k !== k || k === 'q' && !same(s.q, x)) return ''; if (s.q === 'job') n = 1;
  if (k === 'ask') { w.who = w.who || []; if (w.who.includes(x)) return ''; w.who.push(x); }
  w.n = Math.min(s.n, w.n + n); return w.n >= s.n ? next(S, w) : 'more';
}
// how many of `kind` may be brought now: what the step still wants (always taken), or what the town lacks, 20 of a kind a day
function room(S, w, c, kind, day) {
  const s = step(S, w), own = s?.k === 'give' && s.give[kind] ? Math.max(0, s.give[kind] - (w.g?.[kind] || 0)) : 0, lack = c.open || !c.goal ? 0 : Math.max(0, c.goal[kind] - c.got[kind]), today = w?.d === day ? w.dn?.[kind] || 0 : 0;
  return Math.max(own, Math.min(lack, Math.max(0, CAP - today)));
}
// n pieces were handed over (already taken out of the bag). admin = counts for nobody
function give(S, w, c, kind, n, day, who, name) {
  if (w.d !== day) { w.d = day; w.dn = {}; } w.dn[kind] = (w.dn[kind] || 0) + n;
  c.got[kind] += n; const b = c.by[who] || (c.by[who] = [0, name]); b[0] += n * PTS[kind]; b[1] = name;
  const s = step(S, w); if (!w.fin) { w.g = w.g || {}; w.g[kind] = Math.min(99, (w.g[kind] || 0) + n); }
  if (s?.k !== 'give' || !s.give[kind]) return ''; return gave(s, w) ? next(S, w) : 'more';
}
// 🧺 townsfolk bring what is still missing: from Friday 18:00 to Saturday 15:00 one after the other (hours after `from`), each an even share of what lacks then, so the party of Saturday never fails.
// c.hp = [[townsperson, when, whose friend, { kind: n }]]. → who comes now and with what, or null
const HELP = [114, 116, 118, 129, 132, 135], HGAP = 6e4;
function help(S, c, t) {
  const L = c.hp || [], i = L.length, F = S.guests.filter(f => f !== S.who).slice(0, HELP.length); if (!c.goal || c.open || i >= F.length || t < c.from + HELP[i] * HR || i && t - L[i - 1][1] < HGAP) return null;
  const n = {}; for (const k of kinds(S)) { const q = Math.ceil(Math.max(0, c.goal[k] - c.got[k]) / (F.length - i)); if (q) n[k] = q; }
  return Object.keys(n).length ? { f: F.find(f => !L.some(x => x[0] === f)), n } : null;
}
const helped = (c, f, t, who, n) => { for (const k in n) c.got[k] += n[k]; (c.hp ||= []).push([f, t, who, n]); };
// their best friend among the players (P = [[name, points]]): the one they come for. Somebody who was named already only when there is no other
const friend = (c, P) => { const L = P.filter(x => x[1] >= 10).sort((a, b) => b[1] - a[1]); return (L.find(x => !(c.hp || []).some(h => h[2] === x[0])) || L[0] || [''])[0]; };
const top = (c, n = 40) => Object.values(c.by).sort((a, b) => b[0] - a[0]).slice(0, n).map(x => x[1]);
const heroes = (c, ok) => Object.entries(c.by).filter(([l, x]) => x[0] > 0 && ok(l)).sort((a, b) => b[1][0] - a[1][0]).slice(0, 3).map(x => x[0]);   // who brought the most, the first three
const inHours = (S, h) => h >= S.shop.from || h < S.shop.to;
// the scenes that may be seen by now, and the guess: whom do most name, who was right
const acts = (S, c, t) => (S.acts || []).filter(x => x.d === 'open' ? c.open : t >= c.from + x.d * DAY);
const guess = (S, c) => { const n = S.quiz.o.map(() => 0); for (const i of Object.values(c.who || {})) if (n[i] !== undefined) n[i]++; return n; };
// what the page is told about the stories beforehand: no scene, no answer, no clue
const pub = LIST => LIST.map(({ acts, tell: _t, quiz, say: _s, ...S }) => ({ ...S, ...(acts ? { ad: acts.map(x => x.d) } : {}), ...(quiz ? { quiz: { t: quiz.t, o: quiz.o, gems: quiz.gems } } : {}) }));
module.exports = { CAP, dayN, EASY, PTS, kinds, ends, acts, guess, pub, times, dow, monday, startAt, goal, fresh, part, winner, opens, mine, step, pick, did, room, give, help, helped, friend, top, heroes, inHours };
