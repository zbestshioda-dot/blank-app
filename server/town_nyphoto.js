'use strict';
// 📸 the group picture of New Year's night (a part, how it is joined: server/cmd.js `join`). Rules = nyphoto.js, page = public/nyphoto.js, design = docs/design/newyear.md
const NYP = require('./nyphoto'), FEST = require('./fest'), POT = require('./townpot'), PUSH = require('./push'), S3 = require('./season3'), SF = require('./safety'), AT = { x: 50, y: 33.6 };   // the fountain (FW_AT in public/fireworks.js)
module.exports = town => {
const {
  accounts, areaId, cd, dist, faceOf, feed, hidden, isAdmin, lk, now, online, send, sysMail, toast,
} = town;
const L = () => { const n = town.neigh; return n.snaps = Array.isArray(n.snaps) ? n.snaps : []; }, off = (a, o) => SF.blocks(a, o, isAdmin) || SF.blocks(o, a, isAdmin);
const near = o => o.ws && !hidden(o) && areaId(o) === 'town' && dist(o, AT) < NYP.NEAR;
function nypTick(t = now()) {
  const S = FEST.show(t, 2500); if (!S || t < S.mid) return; const here = [...online.values()].filter(near), r = NYP.look(L(), S, t, here.map(o => [lk(o), o.name, faceOf(o)])); if (!r) return; town.dirty = true;
  if (r.call) for (const o of here) toast(o, 'อีก 15 วินาทีถ่ายรูปหมู่ ยืนใกล้ลานน้ำพุไว้นะ', '📸');
  if (!r.snap) return; const P = r.snap; feed(`📸 รูปหมู่ข้ามปี ${P.y + 543} ได้แล้ว มีชาวเมืองในรูป ${P.L.length} คน`);
  for (const [l] of P.L) { const o = accounts.get(l); if (o) sysMail(o, `📸 รูปหมู่ข้ามปี ${P.y + 543}\n\nคุณอยู่ในรูปนี้ด้วย เปิดดู เก็บไว้ หรือส่งให้เพื่อนก็ได้ รูปอยู่ที่หน้าต่างวงชาบู`, null, undefined, 'nyphoto'); }
  for (const o of online.values()) { send(o, { t: 'nysnap', y: P.y, me: P.L.some(x => x[0] === lk(o)) ? 1 : 0 }); town.ngbLiteSend(o); }
}
setInterval(() => { try { nypTick(); } catch (e) { console.error('nypTick', e); } }, 2500).unref?.();
// the townsfolk of the pot stand in the back row
const folk = a => POT.FOLK.filter(([f]) => town.FOLK_DEF[f] && !S3.gone(a, f)).map(([f]) => { const d = town.FOLK_DEF[f]; return { n: String(d.name || '').replace(/\s*\(.*$/, ''), f: { g: d.g, lk: d.look || {}, of: d.of || '' }, k: 1 }; });
function nypOp(a, m) {
  if (!cd(a, 'nyp', 300, true)) return; const A = L().filter(x => x.done), P = A.find(x => x.y === +m.y) || A.at(-1);
  send(a, { t: 'nyp', ys: A.map(x => x.y), y: P?.y || 0, F: P ? folk(a) : [], L: P ? P.L.filter(x => { const o = accounts.get(x[0]); return !o || o === a || !o.ban && !off(a, o); }).map(x => ({ n: x[1], f: x[2], me: x[0] === lk(a) ? 1 : 0 })) : [] });
}
const nypYear = () => NYP.last(L())?.y || 0, nypNew = () => NYP.fresh(L(), now());   // the button in the pot's window, the row on "วันนี้" (three days)
// 23:00: the phones of those who are not here, once: friends who put something in, and everybody who was here this month
function nypCall(P) {
  const t = now(); for (const o of accounts.values()) if (o.push?.length && !o.ws && !o.ban && !o.guest && t - (o.lastOff || 0) < 30 * 864e5) PUSH.send(o, '🎆 คืนข้ามปีที่ลานน้ำพุ', POT.has(P, lk(o)) ? 'หม้อข้ามปีสุกแล้ว เที่ยงคืนดูพลุ แล้วถ่ายรูปหมู่ด้วยกัน' : 'หม้อข้ามปีเปิดแล้ว เที่ยงคืนดูพลุ แล้วถ่ายรูปหมู่ด้วยกัน', { tag: 'pot', ttl: 3600 });
}
return {
  nypCall, nypNew, nypOp, nypYear,
};
};
