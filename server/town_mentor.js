'use strict';
// 🤝 the pair book of a newcomer and the friend whose code they came with: what runs in town. Rules = server/mentor.js (how it is joined: server/cmd.js `join`);
// a value index.js replaces is read and written as `town.name`, so is what a part further down the list in index.js gives.
const CTC = require('./contacts'), D = require('./data'), MT = require('./mentor');
module.exports = town => {
const {
  accounts, blocks, dist, friendAct, furnGive, hidden, isAdmin, lk, markMe, now, send, stat, sysMail, toast,
} = town;
const find = k => k ? accounts.get(k) || [...accounts.values()].find(x => lk(x) === k) || null : null;
// the pair somebody is in: a = the newcomer, o = the helper, who = which of the two asked
const pair = x => { if (MT.open(x)) return { a: x, o: find(x.mtee.o), who: 't' }; if (!x.mtor?.of) return null; const a = find(x.mtor.of); return a && MT.open(a) && find(a.mtee.o) === x ? { a, o: x, who: 'm' } : void (x.mtor.of = '', x.sd = true); };
const here = o => !!o?.ws && !hidden(o), away = o => !o || !here(o) && now() - (o.lastOff || 0) > MT.K.away;
const together = (a, o) => here(a) && here(o) && town.areaId(a) === town.areaId(o) && dist(a, o) <= MT.K.near;

function mtView(x) {
  const p = pair(x), t = now(), r = x.mtor || {};
  if (p) {
    const { a, who } = p, o = who === 't' ? p.o : a, i = who === 't' ? 0 : 1, q = a.mtee.p, two = k => { const v = q[k] || [0, 0]; return [v[i], v[1 - i]]; };
    return { role: who, o: o && { n: o.name, f: CTC.face(o, town.wears), on: here(o) ? 1 : 0, w: here(o) && !isAdmin(o) ? friendAct(o) : '', home: o.house >= 0 && o.ws ? 1 : 0 }, end: a.mtee.t + MT.K.days * 864e5, s: a.mtee.s, hi: two('hi'), fish: two('fish'), ride: two('ride'), pray: two('pray'),
      min: Math.min(MT.K.playMin, a.playMin || 0), K: MT.K, away: away(o) ? 1 : 0, say: MT.SAY[who], done: r.n || 0 };
  }
  const why = MT.whyNot(x, t), o = MT.isNew(x, t) && x.refBy ? find(x.refBy) : null;
  return { role: '', off: r.off ? 1 : 0, done: r.n || 0, why, days: Math.max(0, Math.ceil(MT.K.oldDays - (t - (x.created || 0)) / 864e5)), hrs: Math.max(0, Math.ceil((MT.K.oldMin - (x.playMin || 0)) / 60)),
    fresh: MT.isNew(x, t) ? 1 : 0, from: o && !MT.whyNot(o, t) && !blocks(o, x) && !blocks(x, o) ? { n: o.name, f: CTC.face(o, town.wears) } : null,
    past: x.mtee?.end ? { ok: x.mtee.ok || 0, n: find(x.mtee.o)?.name || '', s: x.mtee.s } : null, K: MT.K };
}
const show = (x, more) => { if (x?.ws) send(x, { t: 'mentor', ...mtView(x), ...more }); };
const both = (a, o, f) => { for (const x of [a, o]) if (x) { markMe(x); f(x); } };

function mtJoin(a, o) {   // the newcomer typed this friend's code (or pressed "start" in the window)
  if (!o || blocks(o, a) || blocks(a, o) || (a.devs || []).some(d => (o.devs || []).includes(d)) || !MT.start(a, o, lk(a), lk(o), now())) return false;
  sysMail(a, `🤝 ${o.name} เป็นพี่เลี้ยงของคุณแล้ว\n\nมีสมุดคู่ 7 ช่องทำด้วยกันใน 7 วัน ครบ 5 ช่องได้โคมไฟคู่พี่น้องกับฉายา`, null, undefined, 'mentor');
  sysMail(o, `🤝 คุณเป็นพี่เลี้ยงของ ${a.name} แล้ว\n\nมีสมุดคู่ 7 ช่องทำด้วยกันใน 7 วัน ครบ 5 ช่องได้โคมไฟคู่พี่น้องกับฉายา ไม่สะดวกก็จบคู่ได้ทุกเมื่อ`, null, undefined, 'mentor');
  town.noteAt = 0; both(a, o, x => show(x)); return true;
}
function finish(a, o) {
  if (!MT.full(a) || !MT.close(a, o, now(), true)) return false;
  furnGive(a, 'mtlamp'); stat(a, 'mentee');
  if (o) { if (!o.mtor.lamp) { o.mtor.lamp = 1; furnGive(o, 'mtlamp'); } stat(o, 'mentored'); }
  sysMail(a, `🏮 สมุดคู่กับ ${o?.name || 'พี่เลี้ยง'} สำเร็จแล้ว\n\nโคมไฟคู่พี่น้องอยู่ในคลังบ้านของคุณ ฉายาใหม่เลือกใส่ได้ที่เมนูความสำเร็จ`, null, undefined, 'mentor');
  if (o) sysMail(o, `🏮 สมุดคู่กับ ${a.name} สำเร็จแล้ว\n\nขอบคุณที่ช่วยดูแลน้องใหม่ของเมือง ดูแลจบไปแล้ว ${o.mtor.n} คน`, null, undefined, 'mentor');
  town.noteAt = 0; both(a, o, x => show(x, { fin: 1 })); return true;
}
function part(a, o) { if (MT.close(a, o, now())) both(a, o, x => show(x)); }
// everything that tells the newcomers' signs something (nxEv in town_guide.js) comes by here first; two short looks for whoever has no pair
function mtEv(x, ev) {
  if (!MT.open(x) && !x.mtor?.of) return;
  const p = pair(x); if (!p) return;
  const k = MT.did(p.a, p.who, ev, together(p.a, p.o), now()); if (!k) return;
  if (k !== '+') both(p.a, p.o, y => show(y, { got: k })); else both(p.a, p.o, y => show(y));
  finish(p.a, p.o);
}
function mtVisit(x) {   // (every tick, only for a helper) in the newcomer's yard or house
  const p = pair(x); if (!p || p.who !== 'm' || p.a.mtee.s.visit || !(p.a.house >= 0) || !p.a.ws) return;
  const r = D.areaAt(x.x, x.y); if (r?.house === p.a.house && (r.rk === 'house' || r.yard)) mtEv(x, 'visit');
}
function mtMin(x) {   // every minute: 30 minutes of play reached, seven days over, the other one gone for good
  if (!MT.open(x) && !x.mtor?.of) return;
  const p = pair(x); if (!p || finish(p.a, p.o)) return;
  if (MT.over(p.a, now()) || !p.o || p.o.ban || p.a.ban) part(p.a, p.o);
}
const mtBlock = (x, y) => { const p = pair(x); if (p && (p.a === y || p.o === y)) part(p.a, p.o); };
// what the window asks ('go' = cmd_social.js, it shares the friends' warp)
function mtMsg(x, m) {
  if (x.guest || !town.cd(x, 'mentor' + String(m.op).slice(0, 4), 400, true)) return;
  const p = pair(x);
  if (m.op === 'sw') { x.mtor = { ...(x.mtor || {}), off: m.on ? 0 : 1 }; markMe(x); }
  else if (m.op === 'start') { if (!mtJoin(x, find(x.refBy))) toast(x, 'ตอนนี้เพื่อนที่ชวนคุณมายังรับน้องไม่ได้', '🤝', false); return show(x); }
  else if (m.op === 'end') { if (p) part(p.a, p.o); }
  else if (m.op === 'say' && p) {
    const o = p.who === 't' ? p.o : p.a, s = MT.SAY[p.who][Math.trunc(+m.i)]; if (!o || !s) return;
    if (!town.cd(x, 'mtwords', 60e3, true)) return toast(x, 'ส่งได้นาทีละ 1 ข้อความ', '💌', false);
    sysMail(o, `🤝 ${s}`, null, x.name, 'mentor'); toast(x, `ส่งให้ ${o.name} แล้ว`, '💌'); return mtEv(x, 'hi');
  }
  show(x);
}
const mtMate = x => { const p = pair(x); return p && (p.who === 't' ? p.o : p.a); };

return {
  mtBlock, mtEv, mtJoin, mtMate, mtMin, mtMsg, mtVisit,
};
};
