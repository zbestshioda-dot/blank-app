'use strict';
// 🃏 "แผนซ้อนแผน", a story for one player: one part a (Thai) day, seven parts. Words = plotstory.js, what runs in town = town_plot.js, design = docs/design/plot.md
// a.pl = { d: part now (0–7), st: 0 opening · 1 on the way, f: { '0a': answer, … }, c: day number the last part ended, e: { ending: 1 }, n: times finished }
const { PARTS, ENDS } = require('./plotstory'), { say } = require('./storyscene');
const PAY = { money: 500, gems: 2 }, LAST = { money: 3000, gems: 10 };
const fresh = () => ({ d: 0, st: 0, f: {}, c: -1 });
const has = (s, id) => Object.values(s.f).includes(id);
const pick = (L, s) => (L || []).flatMap(l => typeof l === 'string' ? [l] : (l.if[0] === '!' ? !has(s, l.if.slice(1)) : has(s, l.if)) ? pick(l.l, s) : []);
const lines = (L, s, nameOf, bg) => say(pick(L, s), bg || '', nameOf);
const by = (v, s) => typeof v === 'string' ? v : v[Object.keys(v).find(k => has(s, k))] || '';   // a place / a label that hangs on an answer
const over = s => s.d >= PARTS.length;
const locked = (s, today) => !over(s) && !s.st && !s.n && s.d > 0 && s.c >= today;   // (told once to the end: again without waiting)
const key = s => s.d + (s.st ? 'b' : 'a');
const ask = s => { const P = PARTS[s.d], c = P && (s.st ? P.cb : P.ca); return c && !s.f[key(s)] ? c : null; };
const bgOf = (P, st) => String((st ? P.b : P.a)[0]).slice(1);
// the scene to play now: its lines, and the answers to choose from
function scene(s, nameOf) {
  const P = PARTS[s.d]; if (!P) return null; const c = ask(s), bg = bgOf(P, s.st);
  if (!c && s.f[key(s)]) return null;   // (answered already: nothing to show twice)
  return { bg, lines: lines(s.st ? P.b : P.a, s, nameOf, bg), opts: c ? c.o.map(({ id, t }) => ({ id, t })) : null, sec: c?.sec || 0, auto: c?.auto || 0 };
}
// goes on: an answer (or none where nothing is asked). Gives the lines that follow and, at the end of a part, done = its number (pay, last)
function next(s, id, today, nameOf) {
  const P = PARTS[s.d], c = ask(s), o = c?.o.find(x => x.id === id); if (!P || c && !o) return null; const k = key(s), bg = bgOf(P, s.st);
  if (o) s.f[k] = o.id; const L = [...(o?.l || []), ...(o && c.then || [])];
  if (!s.st) { s.st = 1; return { bg: lastBg(P.a, s, bg), lines: lines(L, s, nameOf, lastBg(P.a, s, bg)) }; }
  const b = lastBg(P.b, s, bg), out = { bg: b, lines: lines([...L, ...P.end], s, nameOf, b), done: s.d + 1, t: P.t, z: P.z || '', pay: s.n ? null : s.d === PARTS.length - 1 ? LAST : PAY };
  s.d++; s.st = 0; s.c = today;
  if (over(s)) { const e = Object.keys(ENDS).find(x => has(s, x)) || 'k_back'; s.e = { ...s.e, [e]: 1 }; s.n = (s.n || 0) + 1; out.last = e; }
  return out;
}
const lastBg = (L, s, bg) => pick(L, s).filter(l => l[0] === '~').at(-1)?.slice(1) || bg;
// a part that is over, once more: the same words with the answers you gave
function replay(s, d, nameOf) {
  const P = PARTS[d]; if (!P || d >= s.d) return null; const A = (c, k) => { const o = c?.o.find(x => x.id === s.f[k]); return o ? ['>' + o.t, ...o.l, ...(c.then || [])] : []; };
  return { t: P.t, bg: bgOf(P, 0), lines: lines([...P.a, ...A(P.ca, d + 'a'), ...P.b, ...A(P.cb, d + 'b'), ...P.end], s, nameOf, bgOf(P, 0)) };
}
const again = s => over(s) ? Object.assign(s, { d: 0, st: 0, f: {}, c: -1 }) : null;
const view = (s, today) => { const P = PARTS[s.d]; return { d: s.d, st: s.st, all: PARTS.length, ts: PARTS.map((p, i) => i <= s.d && !(i === s.d && locked(s, today)) ? p.t : ''), lock: locked(s, today) ? 1 : 0, at: P && s.st ? by(P.at, s) : '', go: P && s.st ? by(P.go, s) : '', n: s.n || 0, end: over(s) ? Object.keys(ENDS).find(x => has(s, x)) : '', e: Object.keys(s.e || {}), pay: s.n ? null : s.d === PARTS.length - 1 ? LAST : PAY }; };
module.exports = { PARTS, ENDS, PAY, LAST, fresh, scene, next, replay, again, view, locked, over, by, ask };
