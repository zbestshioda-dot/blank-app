'use strict';
// 📮 the time capsule by the fountain (a part, how it is joined: server/cmd.js `join`). Rules = capsule.js, design = docs/design/capsule.md. What is written in a letter is sent to nobody before the day it opens.
const CAP = require('./capsule'), CTC = require('./contacts'), PUSH = require('./push'), SF = require('./safety');
module.exports = town => {
const {
  ST, accounts, areaId, byPhone, cd, clean, dist, faceOf, feed, isAdmin, lk, markMe, muted, now, online, send, toast,
} = town;
let B = null;
const box = () => B || (B = CAP.box(accounts.values())), mine = a => (box().M.get(lk(a)) || []).filter(l => !SF.blocks(a, l.from, isAdmin)), waits = a => mine(a).length + (a.cap?.me ? 1 : 0);
const near = a => { const s = ST.capsule; return areaId(a) === s.area && dist(a, s) < 4; };
const snap = a => ({ c: a.career, lv: town.lvl(a), m: Math.floor(a.money || 0), h: a.hown?.lv || 0, f: faceOf(a) });
function capView(a) {
  const t = now(), ph = CAP.phase(t), c = a.cap || {}, v = { t: 'cap', ph, shut: CAP.T.shut, open: CAP.T.open, all: box().n, in: mine(a).length, len: CAP.LEN, max: CAP.FRIENDS };
  if (ph === 'write') return { ...v, me: c.me?.x || '', fr: (c.fr || []).map(l => { const o = accounts.get(l.to); return { p: o?.phone || '', n: o?.name || l.n, x: l.x }; }) };
  if (ph === 'shut' || !c.op) return { ...v, wrote: (c.me ? 1 : 0) + (c.fr?.length || 0), mine: c.me ? 1 : 0 };
  return { ...v, op: 1, mine: c.me ? 1 : 0, was: c.me ? { x: c.me.x, t: c.me.t, ...c.me.s } : null, is: snap(a), got: mine(a).map(l => ({ n: l.from.name, x: l.x, t: l.t, f: faceOf(l.from) })) };
}
const show = a => { if (a.ws) send(a, capView(a)); }, save = a => { a.sd = true; town.dirty = true; town.noteAt = 0; };
function capOp(a, m) {
  const t = now();
  if (m.op === 'put') {
    if (a.guest) return toast(a, 'สมัครไอดีก่อน จดหมายจะได้ไม่หาย', '📮', false); if (!cd(a, 'cap', 700)) return; if (!near(a)) return toast(a, 'ต้องมาหย่อนที่หีบข้างลานน้ำพุ', '📮', false);
    const x = clean(m.x, CAP.LEN), o = m.p ? byPhone.get(String(m.p)) : null; if (m.p && (!o || o === a)) return toast(a, 'ไม่พบเพื่อนคนนี้', '📮', false);
    if (o && x && (!isAdmin(a) && muted(a))) return; if (o && x && !CTC.has(a, o.phone)) return toast(a, 'เขียนถึงคนในสมุดเบอร์ได้เท่านั้น', '📮', false);
    const r = CAP.put(a, o ? { l: lk(o), n: o.name } : '', x, t, snap(a)); if (r.err) { toast(a, r.err, '📮', false); return show(a); }
    B = null; save(a); markMe(a); toast(a, x ? o ? `หย่อนจดหมายถึง ${o.name} แล้ว เปิดได้ 31 ม.ค.` : 'หย่อนจดหมายถึงตัวเองแล้ว เจอกัน 31 ม.ค.' : 'หยิบจดหมายออกแล้ว', '📮'); if (o) show(o);
  } else if (m.op === 'open') {
    if (CAP.phase(t) !== 'open' || !waits(a)) return; if (!near(a)) return toast(a, 'ต้องมาเปิดที่หีบข้างลานน้ำพุ', '📮', false);
    if (!a.cap?.op) { (a.cap || (a.cap = {})).op = t; save(a); town.joy(a, 15); }   // save-ok (made only when there is none yet)
  }
  show(a);
}
let was = now();
function capTick(t = now()) {
  const { shut, open } = CAP.T;
  if (was < shut && t >= shut) { feed(`📮 ฝังแคปซูลเวลาแล้ว จดหมาย ${box().n} ฉบับ เจอกันอีกที 31 ม.ค. ทุ่มตรง`); for (const o of online.values()) show(o); }
  if (was < open && t >= open) { feed('📮 แคปซูลเวลาเปิดแล้ว! มารับจดหมายของคุณได้ที่ข้างลานน้ำพุ'); for (const o of online.values()) { send(o, { t: 'fw', k: 'm', n: 'แคปซูลเวลา' }); show(o); } }
  was = t; if (t < open || t > open + 3 * 36e5) return;
  for (const o of accounts.values()) if (o.push?.length && !o.ws && !o.cap?.op && !o.cap?.pn && waits(o)) { (o.cap || (o.cap = {})).pn = 1; o.sd = true; town.dirty = true; const w = CAP.nudge(o, t, waits(o)); if (w) PUSH.send(o, w.t, w.b, { tag: 'cap' }); }
}
setInterval(() => { try { capTick(); } catch (e) { console.error('capTick', e); } }, 5000).unref?.();
const capNudge = a => a.guest || a.cap?.pn && now() - CAP.T.open < 864e5 ? null : CAP.nudge(a, now(), waits(a));   // the 19:00 line (pushTick in town_ideas.js); not twice on the day it opens

return {
  capNudge, capOp, capView,
};
};
