'use strict';
// 📅 appointments with the townsfolk (a part, how it is joined: server/cmd.js `join`). Rules + words = meet.js, page = public/meetview.js, design = docs/design/meet.md. a.apm = the appointment
const M = require('./meet'), S3 = require('./season3'), BACK = require('./back'), OB = require('./onboard');
module.exports = town => {
const {
  ST, addItem, areaId, credit, dist, folkAdd, joy, ledSweep, markMe, now, send, toast,
} = town;
const bare = f => String(town.FOLK_DEF[f]?.name || '').replace(/\s*\(.*$/, ''), nameOf = id => bare(id);
const day = () => BACK.dayN(now()), can = a => f => !!town.FOLK_DEF[f] && !S3.gone(a, f);
const save = a => { a.sd = true; town.dirty = true; town.noteAt = 0; };
const own = a => { const s = a.apm; if (s?.f && (!M.MEETS[s.f] || !can(a)(s.f))) { s.f = ''; s.st = 0; save(a); } return s || {}; };   // (somebody who is gone in the player's story never waits)
const card = f => { const q = M.MEETS[f], d = town.FOLK_DEF[f], s = ST[q.at]; return { f, n: bare(f), g: d.g, lk: d.look || {}, of: d.of || '', w: q.w, do: q.do, ask: q.ask, at: { x: s.x, y: s.y, area: s.area, label: `จุดนัดกับ${bare(f)}` }, pl: s.type === 'fishspot' ? 'ท่าตกปลาริมทะเลสาบ' : s.label }; };
function meetView(a, x) {
  const s = own(a), nx = s.f ? '' : x?.nx || M.who(s, can(a), s.l);
  return { t: 'meet', k: s.k || 0, of: M.EVERY, gems: M.GEMS, ...(x || {}), cur: s.f ? { ...card(s.f), st: s.st, on: s.d * 864e5 - 7 * 36e5 } : null, nx: nx ? card(nx) : null, no: s.no === day() ? 1 : 0 };   // (nx after x: x.nx is only the id of who asks, the window needs the whole card, bug 31 Dec)
}
const meetSend = (a, x) => { if (a.ws && !a.guest) send(a, meetView(a, x)); };
// somebody asks: right after today's first talk with them, from a newcomer's second day on (2 Jan: it covered the end of the first steps). Once a day, only with nothing arranged yet
function meetAsk(a, f) {
  const s = own(a); if (a.guest || s.f || s.ad === day() || !M.MEETS[f] || !can(a)(f) || (OB.on(a) || a.nb?.v === 2 && BACK.dayN(a.nb.t0) === day())) return;
  a.apm = { n: {}, k: 0, ...s, ad: day() }; save(a); meetSend(a, { nx: f, pop: 1 });
}
function meetOp(a, m) {
  const s = own(a), t = day();
  if (m.op === 'no') { a.apm = { n: {}, k: 0, ...s, no: t }; save(a); return meetSend(a); }
  if (m.op === 'yes') {
    const f = String(m.f || ''), r = Object.hasOwn(M.MEETS, f) && can(a)(f) && M.take(a.apm, f, t); if (!r) return meetSend(a);
    a.apm = r; save(a); toast(a, `พรุ่งนี้เจอกับ${bare(f)}ที่${card(f).pl}`, '📅'); return meetSend(a);
  }
  if (m.op !== 'at' || !M.due(s, t)) return meetSend(a); const q = M.MEETS[s.f], p = ST[q.at];
  if (areaId(a) !== p.area || dist(a, p) > 7) return toast(a, `ไปที่${card(s.f).pl}ก่อน`, '📅', false);
  if (!s.st) { s.st = 1; save(a); } send(a, { t: 'mscut', ss: 0, mt: 1, ti: `นัด${q.w}กับ${bare(s.f)}`, bg: q.bg, lines: M.lines(s, nameOf) }); meetSend(a);
}
// what a player does, as the signs and the pair book hear it (nxEv in town_guide.js): the thing they came for
function meetEv(a, key) {
  if (a.apm?.st !== 1) return; const f = a.apm.f, r = M.ev(own(a), key); if (!r) return;
  a.apm.l = f; addItem(a, r.it, 1); ledSweep(a); credit(a, r.lc); ledSweep(a, '📅 นัดกับชาวเมือง'); if (r.gems) a.gems = (a.gems || 0) + r.gems;
  joy(a, 5); save(a); folkAdd(a, town.FOLK_DEF[f], r.p); markMe(a); meetSend(a, { done: { ...r, n: bare(f) } });
}

return {
  meetAsk, meetEv, meetOp, meetSend,
};
};
