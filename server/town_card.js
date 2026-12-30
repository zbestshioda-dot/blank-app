'use strict';
// 💌 postcards and the shabu link (a part, how it is joined: server/cmd.js `join`). Rules = postcard.js, the links = invite.js, page = public/inviteview.js, design = docs/design/invites.md
const D = require('./data'), crypto = require('crypto'), PC = require('./postcard'), POT = require('./townpot'), PUSH = require('./push'), SF = require('./safety');
module.exports = town => {
const {
  ST, accounts, addItem, byPhone, cd, faceOf, isAdmin, lk, now, online, send, stat, sysMail, toast,
} = town;
const L = () => { const n = town.neigh; return n.card = Array.isArray(n.card) ? n.card : []; }, off = (a, o) => SF.blocks(a, o, isAdmin) || SF.blocks(o, a, isAdmin), of = l => { const o = accounts.get(l); return o && !o.ban ? o : null; };
// friends in the contact list who have been away for a week, the last to leave first
const gone = a => (a.contacts || []).map(c => byPhone.get(c.p)).filter(o => o && o !== a && !o.ban && !o.guest && !isAdmin(o) && PC.away(o, now()) && !off(a, o)).sort((x, y) => y.lastOff - x.lastOff).slice(0, 30);
function pcdView(a) {
  const t = now(), me = lk(a), C = L();
  return { t: 'pcd', left: PC.left(C, me, t), of: PC.WEEK, w: PC.words(t).map(i => [i, PC.WORDS[i]]), n: PC.FRONTS,
    P: gone(a).map(o => ({ p: o.phone, n: o.name, f: faceOf(o), d: Math.floor((t - o.lastOff) / PC.DAY), no: PC.last(C, me, lk(o)) && t - PC.last(C, me, lk(o)).t < PC.AGAIN ? 1 : 0 })),
    L: C.filter(c => c.a === me && of(c.to)).slice(-8).reverse().map(c => ({ id: c.id, n: of(c.to).name, f: faceOf(of(c.to)), m: PC.WORDS[c.m], p: c.p, t: c.t, back: c.back ? 1 : 0 })),
    I: C.filter(c => c.to === me && c.back && of(c.a)).slice(-6).reverse().map(c => ({ id: c.id, n: of(c.a).name, f: faceOf(of(c.a)), m: PC.WORDS[c.m], p: c.p, t: c.t, seen: c.seen ? 1 : 0 })) };
}
const pcdSend = a => { if (a.ws) send(a, pcdView(a)); };
function pcdOp(a, m) {
  const op = String(m.op || ''), C = L(), t = now(), me = lk(a); if (!op) return pcdSend(a); if (!cd(a, 'pcd', 500, true)) return;
  if (op === 'send') {
    if (a.guest) return toast(a, 'สมัครไอดีก่อนนะ เพื่อนจะได้รู้ว่าใครส่งมา', '💌', false);
    const o = gone(a).find(x => x.phone === String(m.p || '')), w = Math.floor(+m.m), p = Math.floor(+m.b); if (!o || !PC.words(t).includes(w) || !(p >= 0 && p < PC.FRONTS)) return pcdSend(a);
    const e = PC.why(C, me, lk(o), t); if (e) { toast(a, e, '💌', false); return pcdSend(a); }
    const c = PC.make(C, crypto.randomBytes(6).toString('base64url').replace(/[-_]/g, 'x'), me, lk(o), w, p, t); town.neigh.card = PC.trim(C, t); town.dirty = true; stat(a, 'cards');
    if ((o.contacts || []).some(x => x.p === a.phone)) PUSH.send(o, `💌 โปสการ์ดจาก ${a.name}`, PC.WORDS[w]);   // (only when they have saved each other's number)
    send(a, { t: 'pcdok', id: c.id, n: o.name }); return pcdSend(a);
  }
  if (op === 'seen') { for (const c of C) if (c.to === me && c.back && !c.seen) { c.seen = 1; town.dirty = true; } town.ngbLiteSend(a); return pcdSend(a); }
}
// 🏠 somebody logged in: were they missed? Something to eat for both
function pcdHome(a) {
  const N = PC.home(L(), lk(a), now()).filter(c => of(c.a)); if (!N.length) return; town.dirty = true;
  N.forEach((c, i) => { const o = of(c.a); sysMail(a, `💌 โปสการ์ดจาก ${o.name}\n\n"${PC.WORDS[c.m]}"\n\nยินดีต้อนรับกลับบ้านนะ มีชาบูให้คนละชุด ชวนกันมากินได้เลย`, { items: { shabu: 1 } });
    sysMail(o, `💌 ${a.name} กลับมาแล้ว!\n\nโปสการ์ดของคุณไปถึงแล้ว ลองทักหากันดูนะ มีชาบูให้คนละชุด`, { items: { shabu: 1 } }); if (!o.ws && i < 3) PUSH.send(o, `💌 ${a.name} กลับมาแล้ว`, 'โปสการ์ดของคุณไปถึงแล้ว เข้ามาทักกันหน่อยไหม'); });
}
const pcdNew = a => L().some(c => c.to === lk(a) && c.back && !c.seen && of(c.a)) ? 1 : 0;   // for "วันนี้"
// 🍲 came with the shabu link: a carrot in the hand (newcomers start beside the pot, D.NB_SPAWN), and the friend hears about it
function potGuest(a, code) {
  addItem(a, 'carrot', 1); const o = [...accounts.values()].find(x => x.rcode === code && !x.ban && x !== a);
  if (o?.ws) toast(o, `${a.name} มาตามลิงก์ชาบูของคุณแล้ว ไปรับที่ลานน้ำพุกัน`, '🍲');
}
// the look with its colours written out: the login page does not know the shop's list yet. Bought outfits are left out
const plain = a => { const f = faceOf(a) || {}, lk = { ...f.lk }; for (const k of ['hair', 'shirt', 'pants']) { const c = D.LOOKS[k]?.[lk[k]]?.color; if (c) lk[k] = c; } return { g: f.g, lk }; };
// what the page of a link may know: a name, a face and what is in the pot. Never a login
function invPeek(q) {
  const t = now(); if (!q) return null;
  if (q.k === 'card') { const c = L().find(x => x.id === q.v), a = c && of(c.a), o = c && of(c.to); return a && o ? { k: 'card', n: a.name, f: plain(a), to: o.name, m: PC.WORDS[c.m], p: c.p } : null; }
  const a = [...accounts.values()].find(x => x.rcode === q.v && !x.ban); if (!a) return null; const P = town.neigh.pot, d = POT.key(t), ph = POT.phase(t), nx = ph === 'shut' ? Math.floor(d) + 1 : d;
  return { k: 'pot', n: a.name, f: plain(a), ph, ny: POT.ny(nx) ? 1 : 0, at: POT.start(nx), end: POT.end(d), L: ph === 'shut' || P?.d !== d ? [] : P.L.slice(-6).map(x => x[2]) };
}
return {
  invPeek, pcdHome, pcdNew, pcdOp, potGuest,
};
};
