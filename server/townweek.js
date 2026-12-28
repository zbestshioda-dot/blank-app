'use strict';
// 🎬 the story of the week: the rules (docs/design/town_week.md). Monday a townsperson asks for help, everybody picks a part with three steps, the town brings goods together,
// Wednesday–Friday a vote decides how it ends, Saturday 19:00 a party, and what was built stays. Plain functions; town_week.js does the sending and saving. Test: townweek.test.js
const DAY = 864e5, TH = 7 * 36e5, HR = 36e5, SHARE = .35, CAP = 20, EASY = .6, KINDS = ['fish', 'dish', 'wood'], PTS = { fish: 3, dish: 8, wood: 4 };
const dayN = t => Math.floor((t + TH) / DAY), dow = t => (dayN(t) + 3) % 7;   // 0 = Monday (Thai time)
const monday = t => (dayN(t) - dow(t)) * DAY - TH;
// a story that could begin now: this week if it is Monday to Wednesday, else next Monday
const startAt = t => dow(t) <= 2 ? monday(t) : monday(t) + 7 * DAY;
// T = the times of a week that starts at `from`
const times = from => ({ vote: from + 2 * DAY, shut: from + 5 * DAY, party: from + 5 * DAY + 19 * HR, over: from + 5 * DAY + 19 * HR + 40 * 6e4, late: from + 12 * DAY + 19 * HR, end: from + 14 * DAY });
// what the town must bring: from how many played last week; a story that starts late in the week asks for less
function goal(S, players, from, t) {
  const left = Math.min(1, Math.max(.4, (from + 5 * DAY - t) / (5 * DAY)));
  return Object.fromEntries(KINDS.map(k => [k, Math.max(S.min[k], Math.round(players * SHARE * S.need[k] * left))]));
}
const fresh = (S, from) => ({ id: S.id, from, goal: null, got: { fish: 0, dish: 0, wood: 0 }, by: {}, vote: {}, inv: {}, star: 0, open: 0, told: 0 });
const part = c => c.goal ? KINDS.reduce((s, k) => s + Math.min(1, c.got[k] / c.goal[k]), 0) / KINDS.length : 0;   // 0…1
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
// something was done: k = q / eat / gift / ask, x = which (quest type, townsperson). '' = not what the step asks, 'more', 'step' = that one done, 'fin' = all three
function did(S, w, k, x, n = 1) {
  const s = step(S, w); if (!s || s.k !== k || k === 'q' && s.q !== x) return '';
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
const top = (c, n = 40) => Object.values(c.by).sort((a, b) => b[0] - a[0]).slice(0, n).map(x => x[1]);
const inHours = (S, h) => h >= S.shop.from || h < S.shop.to;
module.exports = { CAP, EASY, KINDS, PTS, times, dow, monday, startAt, goal, fresh, part, winner, opens, mine, step, pick, did, room, give, top, inHours };
