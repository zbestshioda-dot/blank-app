'use strict';
// 📔 the life diary: the big moments of one life, each written down once, with how the player looked that day. Pure so diary.test.js can run it.
// a.diary = { p: [{ k, t, v, n, f, w, x }] }: k = which moment (DEFS) · t = when, 0 = before the book existed · v = what (a job, a pet, a fish …) · n = a name
//   f = the player's face that day { g, lk, of } · w = who stands beside them (a face, or { b: lk } a baby) · x = 1 hidden by the player (kept, or it would be written again)
// Nothing is ever taken out: a sold car or a divorce leaves its page (the player can hide it).
const { lvXp } = require('./jobxp');
const DAY = 864e5, NEW = DAY, CAP = 90;
const firstOf = (L, ok) => (L || []).find(ok) || '';
const top = (L, n) => [...L].reverse().find(x => n >= x) || 0;   // only the highest step reached: an old player gets one photo of it, not three alike
const jobLv = a => Object.entries(a.xp || {}).reduce((b, [c, x]) => { const l = lvXp(c, x || 0); return l > b[1] ? [c, l] : b; }, ['', 0]);
const fishOf = (a, D, r) => firstOf(Object.keys(a.fishdex || {}), id => a.fishdex[id] && D.ITEMS[id]?.rar === r);
const LVS = [10, 25, 50], HOMES = [2, 5, 10], AGES = [7, 30, 100, 365], WORTH = [1e5, 1e6, 1e7];
// what is true of this player now → [{ k, t?, v?, n?, w? }] · X = { D, folk(id) → { n, f }, face(login) → a face, gang(id) → its name }
function facts(a, t, X) {
  const D = X.D, out = [], add = (k, o = {}) => out.push({ k, ...o }), born = a.created || 0;
  add('start', { t: born || t });
  for (const d of AGES) if (born && t - born >= d * DAY) add('age' + d, { t: born + d * DAY });
  if (a.career && a.career !== 'none' && D.CAREERS[a.career]) add('job:' + a.career, { v: a.career });
  const [jc, jl] = jobLv(a); const lv = top(LVS, jl); if (lv && D.CAREERS[jc]) add('lv' + lv, { v: jc });
  for (const n of HOMES) if ((a.hown?.lv || 1) >= n) add('home' + n);
  const pet = firstOf(a.pets, id => D.PETS[id] && !D.PETS[id].adm); if (pet) add('pet', { v: pet });
  const car = firstOf(a.vehicles, id => { const V = D.VEHICLES[id]; return V && !V.adm && !V.rider && !V.mayor && id !== 'police'; }); if (car) add('car', { v: car });
  for (const r of [5, 6]) { const id = fishOf(a, D, r); if (id) add('fish' + r, { v: id }); }
  const S = a.spouse, F = a.fam; if (S?.since) add('wed:' + S.since, { t: S.since, n: S.name, w: X.face(S.login) }); else if (F?.id && F.since) { const o = X.folk(F.id); add('wed:' + F.since, { t: F.since, n: o.n, w: o.f }); }
  (F?.kids || []).forEach((k, i) => add('kid' + i, { n: k.n, w: { b: k.lk } }));
  if (a.gang) add('gang', { n: X.gang(a.gang) });
  if (a.stats?.degree) add('grad');
  const rich = top(WORTH, a.stats?.worth || 0); if (rich) add('rich' + rich);
  for (const [k, e] of Object.entries(a.endings || {})) add('end:' + k, { v: k, n: X.end?.(k), t: +e?.at || undefined });
  return out;
}
// writes down what is new → the new pages ([] = nothing). The first look at an old player fills the book quietly: days nobody wrote down stay 0
function check(a, t, X, face) {
  const first = !a.diary, B = a.diary ||= { p: [] }, had = new Set(B.p.map(e => e.k)), young = t - (a.created || t) < NEW, out = [];
  for (const f of facts(a, t, X)) {
    if (had.has(f.k) || B.p.length >= CAP) continue;
    const e = { k: f.k, t: f.t ?? (first && !young ? 0 : t) }; if (f.v) e.v = f.v; if (f.n) e.n = f.n; if (f.w) e.w = f.w; if (!first && face) e.f = face; B.p.push(e); out.push(e);
  }
  return first ? [] : out;
}
// one page hidden or shown again; no page named = all of them back
function hide(a, k) { const L = a.diary?.p || []; if (!k) { const h = L.filter(e => e.x); h.forEach(e => delete e.x); return h.length > 0; } const e = L.find(e => e.k === k); if (!e || e.k === 'start') return false; e.x = 1; return true; }
// the pages in the order of the life: the first day, the days nobody wrote down, then by date
const view = a => { const at = e => e.k === 'start' ? -1 : e.t || 0, L = a.diary?.p || []; return { t: 'diary', p: L.filter(e => !e.x).sort((x, y) => at(x) - at(y)).map(({ x, ...e }) => e), hid: L.filter(e => e.x).length }; };
module.exports = { facts, check, hide, view, CAP };
