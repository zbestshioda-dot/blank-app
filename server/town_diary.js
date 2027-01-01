'use strict';
// 📔 the life diary in the town (a part, how it is joined: server/cmd.js `join`). Rules = diary.js, page = public/lifediary.js (first pages of เรื่องราว in the Life Book)
const D = require('./data'), DI = require('./diary'), { ENDS } = require('./mainstory');
const EVERY = 5000;   // each player is looked at once in 5 s, spread out
module.exports = town => {
const {
  accounts, faceOf, now, send, toast,
} = town;
const bare = f => String(town.FOLK_DEF[f]?.name || '').replace(/\s*\(.*$/, '');
const X = { D, folk: id => { const d = town.FOLK_DEF[id] || {}; return { n: bare(id), f: { g: d.g, lk: d.look || {}, of: d.of || '' } }; }, face: l => { const o = accounts.get(l); return o && faceOf(o) || undefined; }, end: k => ENDS[k]?.name, gang: id => town.gangs.get(id)?.name || '' };
function look(a) {
  const was = a.diary, L = DI.check(a, now(), X, faceOf(a)); if (!was || L.length) { a.sd = true; town.dirty = true; }
  return L;
}
function diaryTick(a, t, step) {
  if ((t + a.id * 61) % EVERY >= step) return; const L = look(a); if (!L.length) return;
  send(a, DI.view(a)); toast(a, 'ติดรูปใหม่ในหน้า "เรื่องของฉัน" แล้ว', '📖');
}
function diaryOp(a, m) {
  look(a); if (m.op === 'hide' && typeof m.k === 'string' || m.op === 'all') if (DI.hide(a, m.op === 'all' ? '' : m.k)) { a.sd = true; town.dirty = true; }
  send(a, DI.view(a));
}
return {
  diaryOp, diaryTick,
};
};
