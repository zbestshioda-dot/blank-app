'use strict';
// 🃏 "แผนซ้อนแผน" (a part, how it is joined: server/cmd.js `join`). Rules = plot.js, words = plotstory.js, page = public/plotview.js, design = docs/design/plot.md. a.pl = how far the player is
const P = require('./plot'), BACK = require('./back');
module.exports = town => {
const {
  ST, areaId, credit, dist, joy, ledSweep, markMe, now, send, stat, toast,
} = town;
const nameOf = id => String(town.FOLK_DEF[id]?.name || '').replace(/\s*\(.*$/, ''), day = () => BACK.dayN(now()), N = P.PARTS.length;
const save = a => { a.sd = true; town.dirty = true; town.noteAt = 0; };
function plotView(a) {
  const s = a.pl || P.fresh(), v = P.view(s, day()), p = v.at && ST[v.at];
  return { t: 'plot', ...v, at: p ? { x: p.x, y: p.y, area: p.area, label: 'แผนซ้อนแผน' } : null, z: s.d ? P.PARTS[s.d - 1].z || '' : '', open: v.lock ? BACK.midnight(now()) : 0, ends: Object.keys(P.ENDS).length, en: Object.fromEntries(v.e.map(k => [k, P.ENDS[k][0]])) };
}
const plotSend = a => { if (a.ws && !a.guest) send(a, plotView(a)); };
const head = (s, d) => ({ t: 'mscut', ss: 0, pl: 1, kick: `แผนซ้อนแผน · ตอนที่ ${d + 1}/${N}`, ti: P.PARTS[d].t });
function plotOp(a, m) {
  if (m.op === 'again') { if (a.pl && P.again(a.pl)) save(a); return plotSend(a); }
  if (m.op === 'replay') { const d = +m.d, r = a.pl && Number.isInteger(d) && P.replay(a.pl, d, nameOf); return r ? send(a, { ...head(a.pl, d), bg: r.bg, lines: r.lines, replay: 1 }) : plotSend(a); }
  if (m.op !== 'go' && m.op !== 'next') return plotSend(a);
  const s = a.pl || P.fresh(); if (P.over(s) || P.locked(s, day())) return plotSend(a); const p = s.st && ST[P.by(P.PARTS[s.d].at, s)];
  if (p && (areaId(a) !== p.area || dist(a, p) > 7)) { toast(a, `${P.by(P.PARTS[s.d].go, s)}ก่อน`, '🃏', false); return plotSend(a); }
  const h = head(s, s.d);
  if (m.op === 'go') { const c = P.scene(s, nameOf); if (!a.pl) { a.pl = s; save(a); } return send(a, { ...h, bg: c.bg, lines: c.lines, ...(c.opts ? { plopts: c.opts, ...(c.sec ? { s3sec: c.sec, s3auto: c.auto } : {}) } : { adv: 1 }) }); }
  const r = P.next(s, String(m.id || ''), day(), nameOf); if (!r) return plotSend(a); a.pl = s;
  if (r.pay) { ledSweep(a); credit(a, r.pay.money); ledSweep(a, '🃏 แผนซ้อนแผน'); a.gems = (a.gems || 0) + r.pay.gems; }
  if (r.done) { joy(a, 5); stat(a, 'plot'); } save(a); markMe(a); plotSend(a); const pay = { pay: r.pay?.money || 0, gems: r.pay?.gems || 0 };
  send(a, { ...h, bg: r.bg, lines: r.lines, ...(r.last ? { end: { name: P.ENDS[r.last][0], lines: [{ x: P.ENDS[r.last][1], bg: r.bg }], n: Object.keys(s.e).length, total: Object.keys(P.ENDS).length, ...pay } } : r.done ? { fin: { n: r.done, t: r.t, next: r.z, tmr: s.n ? 0 : 1, ...pay } } : { walk: 1 }) });
}

return {
  plotOp, plotSend,
};
};
