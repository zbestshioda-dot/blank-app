'use strict';
// 🧰 LifeWork: what runs in town (a part, how it is joined: server/cmd.js `join`). Rules = lifework.js, page = public/lifework.js
const L = require('./lifework'), D = require('./data'), PUSH = require('./push'), SF = require('./safety');
module.exports = town => {
const {
  accounts, addItem, areaId, blocks, cd, clean, credit, faceOf, goHome, isAdmin, ledAdd, lk, markMe, money, now, plotByArea, send, spend, stat, toast, waterCrop,
} = town;
const get = l => accounts.get(l), newId = () => now().toString(36) + Math.random().toString(36).slice(2, 7);
const save = (...A) => { for (const a of A) a.sd = true; town.dirty = true; town.noteAt = 0; };
const off = (a, o) => !o || o.ban || blocks(a, o) || blocks(o, a);
function* all() { for (const o of accounts.values()) for (const d of L.deals(o)) yield [o, d]; }   // (some thousand players, only when a window asks)
const find = (a, id) => { for (const [o, d] of all()) if (d.id === id) return o === a ? [o, d, 'b', get(d.w)] : d.w === lk(a) ? [o, d, 'w', o] : null; return null; };   // → [who pays, deal, which side a is, the other one]
const mine = a => { const l = lk(a), R = []; for (const [o, d] of all()) if (o === a || d.w === l) R.push([o, d, o === a ? 'b' : 'w', o === a ? get(d.w) : o]); return R; };
const who = o => o ? { n: o.name, f: faceOf(o), on: o.ws ? 1 : 0, j: o.lw?.n || 0, h: o.lw?.h || 0, c: o.lw?.x || 0, r: o.lw?.s?.[1] ? Math.round(o.lw.s[0] / o.lw.s[1] * 10) / 10 : 0 } : { n: '-', f: null, on: 0, j: 0, h: 0, c: 0, r: 0 };
const row = ([, d, w, o]) => ({ id: d.id, w, o: who(o), k: d.k, q: d.q, r: d.r, x: d.x, lc: d.lc, st: d.st, ok: [d.okb, d.okw], got: d.got, pd: d.pd || 0, sr: d.sr || 0, at: d.at, sv: d.sv ? 1 : 0, end: d.st === 'sent' ? L.sentEnd(d) : d.st === 'work' ? d.t + L.WORK_LIFE : 0, un: L.unread(d, w) ? 1 : 0, l: d.m.at(-1)?.[1] || '' });
const room = r => ({ ...row(r), m: r[1].m });
const count = a => mine(a).filter(([, d, w]) => L.unread(d, w)).length;
function view(a) {
  const P = []; for (const o of accounts.values()) if (o.lw?.p?.length && (o === a || !off(a, o))) for (const p of o.lw.p) P.push({ id: p.id, s: p.s, k: p.k, q: p.q, r: p.r, lc: p.lc, x: p.x, t: p.t, me: o === a ? 1 : 0, o: who(o) });
  P.sort((x, y) => y.o.on - x.o.on || y.t - x.t);
  return { t: 'lw', p: [...P.filter(p => p.me), ...P.filter(p => !p.me).slice(0, 80)], d: mine(a).sort((x, y) => y[1].at - x[1].at).map(row), max: L.POSTS };
}
const lwSend = a => { if (a.ws && !a.guest) send(a, view(a)); }, lwLite = a => { if (a.ws && !a.guest) send(a, { t: 'lwn', n: count(a) }); };
// both sides see the room change at once; who is away gets one push a day for each room
function tell(o, d, from, text) {
  const W = get(d.w); if (from !== 's') d[from === 'b' ? 'rb' : 'rw'] = now();   // (who did it has seen it)
  for (const [x, w, y] of [[o, 'b', W], [W, 'w', o]]) { if (!x) continue; if (x.ws) send(x, { t: 'lwd', d: room([o, d, w, y]), by: from === w ? 1 : 0 }); else if (from !== w && text) PUSH.send(x, '🧰 LifeWork', text, { tag: 'lw' + d.id }); }
}
function settle(o, d, full, by) {   // the locked money leaves: everything in one go, both records in one note
  const r = L.finish(d, full, now()); if (!r) return; const W = get(d.w);
  if (r.back || r.pay && !W) { const b = r.back + (W ? 0 : r.pay); o.money += b; ledAdd(o, b, '🧰 LifeWork คืนเงิน'); }
  if (W && r.pay) { credit(W, r.pay, o); ledAdd(W, r.pay, '🧰 LifeWork ค่าจ้าง'); }
  if (full) { L.box(o).h = (o.lw.h || 0) + 1; if (W) { L.box(W).n = (W.lw.n || 0) + 1; stat(W, 'lifework'); } }
  save(o); if (W) save(W); for (const x of [o, W]) if (x?.ws) markMe(x);
  tell(o, d, by, full ? `งานเสร็จแล้ว ค่าจ้าง ${money(r.pay)}` : 'งานถูกยกเลิก เข้ามาดูในแอป LifeWork'); lwSend(o); if (W) lwSend(W);
}
function begin(o, d) {   // hired: a "looking for somebody" post is taken, the other people who asked are told
  ledAdd(o, -d.lc, '🧰 LifeWork ล็อกค่าจ้าง'); if (!L.unpost(o, d.p)) return;
  for (const e of L.deals(o)) if (e !== d && e.p === d.p && L.shut(e, 'งานนี้ได้คนแล้ว', now())) tell(o, e, 'b');
}
function water(a, o, d) {   // the garden of the one who pays: in it while they are in town, from the phone while they are away (their plot is only there when they are)
  const t = now(), L0 = Object.values(o.ycrops || {}).filter(pl => L.thirsty(pl, t)).slice(0, Math.max(1, Math.min(d.q - d.got, Math.floor(a.energy || 0))));
  if (!L0.length) return toast(a, 'ตอนนี้สวนไม่มีช่องที่ต้องรดน้ำ', '💧', false);
  if (o.ws && !(o.house >= 0 && plotByArea.get(areaId(a)) === o.house)) return toast(a, 'ไปที่สวนของผู้จ้างก่อน', '🏡', false);
  if (!spend(a, L0.length)) return 0; let n = 0; for (const pl of L0) if (waterCrop(pl, t)) n++; town.wdAt = 0; return n;
}
function fish(a, o, d) {
  const F = L.fishPick(a.inv, D.ITEMS, d.q - d.got, d.r); let n = 0; if (!F.length) return toast(a, 'ยังไม่มีปลาที่เข้าเงื่อนไขในกระเป๋า', '🎣', false);
  for (const [id, q] of F) { addItem(a, id, -q); addItem(o, id, q); n += q; } return n;
}
const mute = a => { const n = isAdmin(a) ? 0 : SF.muteLeft(a, now()); if (n) toast(a, `ถูกปิดแชทอยู่ อีก ${n} นาที`, '🔇', false); return n > 0; };
function lwOp(a, m) {
  if (a.guest) return toast(a, 'สมัครบัญชีก่อนถึงจะใช้ LifeWork ได้', '🧰', false);
  const op = String(m.op || ''), t = now(), no = x => toast(a, x, '🧰', false);
  if (op === 'list') return cd(a, 'lwl', 500, true) ? lwSend(a) : 0;
  if (op === 'post') {
    if (mute(a) || !cd(a, 'lwp', 1500)) return; const r = L.post(a, { ...m, x: clean(m.x, 90) }, newId(), t); if (r.err) return no(r.err);
    save(a); toast(a, 'ลงประกาศแล้ว', '🧰'); return lwSend(a);
  }
  if (op === 'unpost') { if (L.unpost(a, String(m.id))) save(a); return lwSend(a); }
  if (op === 'ask') {   // tap on somebody's post
    if (!cd(a, 'lwa', 800)) return; let o, p; for (const x of accounts.values()) if ((p = L.posts(x).find(q => q.id === m.id))) { o = x; break; }
    if (!p || o === a || off(a, o)) { no('ประกาศนี้ปิดไปแล้ว'); return lwSend(a); }
    const boss = p.s === 'hire' ? o : a, wk = boss === a ? o : a, was = L.deals(boss).find(d => d.p === p.id && d.w === lk(wk) && L.live(d)); if (was) return tell1(a, boss, was);
    const n = x => mine(x).filter(r => L.live(r[1])).length; if (n(a) >= L.ROOMS) return no(`คุยพร้อมกันได้ ${L.ROOMS} งาน ปิดห้องเก่าก่อน`); if (n(o) >= L.ROOMS * 3) return no('ตอนนี้เขามีคนคุยด้วยเต็มแล้ว');
    const d = L.open(boss, lk(wk), p, boss === a ? 'b' : 'w', newId(), t); L.say(d, 's', `${a.name} สนใจ${p.s === 'hire' ? 'รับงานนี้' : 'จ้างงานนี้'}`, t); d[boss === a ? 'rb' : 'rw'] = t;
    save(boss, wk); tell(boss, d, boss === a ? 'b' : 'w', `${a.name} สนใจประกาศของคุณ`); return tell1(a, boss, d);
  }
  const f = find(a, String(m.id || '')); if (!f) { no('ไม่พบงานนี้แล้ว'); return lwSend(a); } const [o, d, w, y] = f, put = x => { save(o); tell(o, d, w, x); };
  if (op === 'room') { d[w === 'b' ? 'rb' : 'rw'] = t; o.sd = true; town.dirty = true; return tell1(a, o, d); }
  if (op === 'read') { d[w === 'b' ? 'rb' : 'rw'] = t; o.sd = true; town.dirty = true; return; }
  if (op === 'say') {
    if (!y || off(a, y)) return no('คุยกับคนนี้ไม่ได้'); if (d.st === 'end') return no('ห้องนี้ปิดแล้ว'); if (mute(a) || !cd(a, 'lws', 500)) return;
    const x = clean(m.x, 120); if (!x) return; L.say(d, w, x, t); return put(`${a.name}: ${x.slice(0, 80)}`);
  }
  if (op === 'bid') { if (!y || off(a, y)) return no('คุยกับคนนี้ไม่ได้'); if (!cd(a, 'lws', 500)) return; const e = L.bid(d, w, L.int(m.q), L.int(m.lc), t); return e ? no(e) : put(`${a.name} เสนอราคา ${money(d.lc)}`); }
  if (op === 'ok') {
    if (!y || off(a, y)) return no('คุยกับคนนี้ไม่ได้'); const r = L.agree(d, w, o, m, t); if (r.start) { begin(o, d); if (o.ws) markMe(o); }
    save(o); tell(o, d, w, r.start ? `ตกลงจ้างกับ ${a.name} แล้ว` : `${a.name} ตกลงราคาแล้ว`); if (r.start) { lwSend(o); if (y) lwSend(w === 'b' ? y : a); } return r.err ? no(r.err) : 0;
  }
  if (op === 'go') { if (w !== 'w' || d.k !== 'water' || !L.busy(d)) return; return o.ws ? goHome(a, o) : no('ผู้จ้างไม่อยู่ในเมือง กดรดน้ำจากตรงนี้ได้เลย'); }
  if (op === 'do') {   // the worker works
    if (w !== 'w' || d.st !== 'work' || !cd(a, 'lwd', 700)) return;
    if (d.k === 'any') { d.st = 'sent'; d.ts = t; d.sv = o.ws ? t : 0; L.say(d, 's', 'ผู้รับจ้างแจ้งว่าทำเสร็จแล้ว', t); return put(`${a.name} ทำงานเสร็จแล้ว เข้ามาตรวจได้เลย`); }
    const n = (d.k === 'water' ? water : fish)(a, o, d); if (!(n > 0)) return; d.got += n; markMe(a); if (o.ws) markMe(o); save(a);
    L.say(d, 's', d.k === 'water' ? `รดน้ำแล้ว ${d.got}/${d.q} ช่อง` : `ส่งปลาแล้ว ${d.got}/${d.q} ตัว`, t); d.rw = t; return d.got >= d.q ? settle(o, d, true, w) : put();
  }
  if (op === 'pay') { if (w === 'b' && L.busy(d)) settle(o, d, true, w); return; }
  if (op === 'redo') { if (w !== 'b' || d.st !== 'sent') return; d.st = 'work'; d.t = t; d.sv = 0; L.say(d, 's', 'ผู้จ้างบอกว่ายังไม่เสร็จ', t); return put(`${a.name} บอกว่างานยังไม่เสร็จ`); }
  if (op === 'end') {
    if (d.st === 'talk') { L.shut(d, `${a.name} ปิดห้องนี้แล้ว`, t); d[w === 'b' ? 'rb' : 'rw'] = t; put(); return lwSend(a); }
    if (w === 'b' && d.st === 'sent') return no('เขาแจ้งว่าเสร็จแล้ว กดจ่ายเงินหรือยังไม่เสร็จก่อน');
    if (!L.busy(d)) return; if (w === 'b') L.box(o).x = (o.lw.x || 0) + 1; return settle(o, d, false, w);
  }
  if (op === 'star') { if (w !== 'b' || !y || !L.star(d, y, m.n)) return; save(o, y); toast(a, 'ให้ดาวแล้ว', '⭐'); return tell(o, d, w); }
}
const tell1 = (a, o, d) => { const w = o === a ? 'b' : 'w', W = get(d.w); d[w === 'b' ? 'rb' : 'rw'] = now(); send(a, { t: 'lwd', d: room([o, d, w, w === 'b' ? W : o]), go: 1, by: 1 }); };
function lwTick() { const t = now(); for (const o of accounts.values()) { if (!o.lw) continue; if (o.ws) for (const d of L.see(o, t)) { toast(o, 'มีงาน LifeWork รอคุณตรวจ ไม่กดภายใน 24 ชม. จะจ่ายเอง', '🧰'); save(o); tell(o, d, 's'); }
  const { due, ch } = L.age(o, t); for (const [d, full] of due) { if (d.st === 'sent' && !full) L.say(d, 's', 'ผู้จ้างไม่ได้เข้าเมือง 7 วัน', t); settle(o, d, full, 's'); } if (ch) { o.sd = true; town.dirty = true; } } }
setInterval(() => { try { lwTick(); } catch (e) { console.error('lifework', e); } }, 60e3).unref?.();

return {
  lwLite, lwOp,
};
};
