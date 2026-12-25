'use strict';
// 🏛️ the elected mayor: what runs in town. Rules = the files required here. Moved out of index.js (how it is joined: server/cmd.js `join`);
// a value index.js replaces is read and written as `town.name`, so is what a part further down the list in index.js gives.
const D = require('./data'), FXP = require('./fxplace'), MPERK = require('./mayorperk'), SF = require('./safety'), VT = require('./vote');
module.exports = town => {
const {
  accounts, cleanText, credit, feed, gdirty, isAdmin, lk, lvl, markMe, now, send, toast, weekKey,
} = town;

// ------------------------------------------------------------------ city mayor (elected)
// Every 4 weeks the town votes. Candidates pay to run and can campaign (reputation); one vote per player per cycle.
// The winner serves the next cycle: a title, a daily salary, one city policy and a daily announcement. Two terms in a row at most.
const MY = require('./mayor'), { MAYOR, REP_DAY } = MY;   // rules: server/mayor.js
function repFrom(a, key, n) {
  const c = a?.login && town.elect.c[lk(a)], g = MY.repGain(c, key, n, town.dayKey()); if (!g) return;
  gdirty(); toast(a, `ชื่อเสียง +${g} จาก${MY.REP_SRC[key][1]} (รวม ${c.rep})${c.ad.n >= REP_DAY ? ' · วันนี้ได้ครบแล้ว' : ''}`, '🌟');
}
const cycleKey = () => String(Math.floor(Date.parse(weekKey()) / 604800e3 / MAYOR.weeks));
const isMayor = a => !!town.mayor && town.mayor.l === lk(a);
const mayorPerk = a => isMayor(a) || isAdmin(a) && !!a.god?.mayorTry;   // 🏛️ the mayor's looks + limousine (admins can try them from God mode)
const voteCount = () => VT.count(town.elect.c, l => accounts.get(l), now());
function mayorRoll() {
  const cy = cycleKey(); if (town.elect.cy === cy) return;
  if (town.elect.cy) {                                   // the last election just ended
    const old = town.mayor, win = MY.pickWinner(town.elect.c, voteCount(), old);
    if (win) {
      const o = accounts.get(win.l); if (o) { FXP.fresh(o); o.sd = true; }
      town.mayor = { l: win.l, n: o?.name || win.n, pol: '', terms: old && old.l === win.l ? (old.terms || 1) + 1 : 1, at: now(), ann: '', annD: '', salD: '', mod: 1, ml: [] };
      for (const l of [old?.l, win.l]) { const x = l && accounts.get(l); if (x) MPERK.syncLimo(x, mayorPerk(x), D.VEHICLES); if (x?.ws) markMe(x); }   // helper rights and the 🏛️ limousine move with the seat
      feed(`🏛️ ผลเลือกตั้ง: ${town.mayor.n} ได้เป็นนายกเมืองคนใหม่ ด้วย ${win.vt} คะแนนเสียง!`);
      if (o?.ws) toast(o, `คุณได้เป็นนายกเมือง! เปิดแอป 🏛️ เลือกนโยบายและรับเงินเดือนได้เลย · ได้สิทธิ์ 🛡️ ผู้ช่วยดูแลตลอดวาระ (เตะ/ปิดเสียงมั่วเกิน ${SF.MAYOR_MOD_MAX} ครั้ง/ชม. สิทธิ์ถูกถอดทันที)`, '🏛️');
    } else if (old) { town.mayor = null; feed('🏛️ สิ้นสุดวาระนายกเมือง ไม่มีผู้ชนะการเลือกตั้งรอบนี้ ตำแหน่งว่างลง'); const x = accounts.get(old.l); if (x) MPERK.syncLimo(x, mayorPerk(x), D.VEHICLES); if (x?.ws) markMe(x); }
    town.sendRoster();
  }
  town.elect = { cy, c: {} }; gdirty();
}
setInterval(() => { try { mayorRoll(); } catch (e) { console.error('mayorRoll', e); } }, 60e3).unref?.();
function mayorView(a) {
  mayorRoll(); const me = lk(a), d = town.dayKey(), tw = Math.floor(Date.parse(weekKey()) / 604800e3), dow = (new Date(now() + 7 * 3600e3).getUTCDay() + 6) % 7;
  const vc = voteCount(), cands = MY.posters(town.elect.c, vc, l => town.faceOf(accounts.get(l)));
  const mc = town.elect.c[me];
  return { t: 'mayor', my: me, cur: town.mayor ? { l: town.mayor.l, n: town.mayor.n, pol: town.mayor.pol, terms: town.mayor.terms, ann: town.mayor.ann, f: town.faceOf(accounts.get(town.mayor.l)) } : null, isMe: isMayor(a) ? 1 : 0, left: (MAYOR.weeks - (tw % MAYOR.weeks)) * 7 - dow, cands,
    voted: Object.entries(town.elect.c).find(([, c]) => c.v[me])?.[0] || '', run: mc ? { rep: mc.rep, left: Math.max(0, MAYOR.campDay - (mc.rd?.d === d ? mc.rd.n : 0)), act: mc.ad?.d === d ? mc.ad.n : 0, actMax: REP_DAY } : null,
    claimed: a.mpd === d ? 1 : 0, salDone: town.mayor?.salD === d ? 1 : 0, annDone: town.mayor?.annD === d ? 1 : 0, lv: lvl(a), K: { ...MAYOR, pol: undefined }, pol: MAYOR.pol };
}
function mayorOp(a, m) {
  mayorRoll(); const op = m.op, me = lk(a), d = town.dayKey();
  if (op === 'view') return send(a, mayorView(a));
  if (op === 'run') {
    const rb = MY.runBlock(me, lvl(a), a.money, town.elect.c, town.mayor); if (rb) return toast(a, rb, a.money < MAYOR.fee && lvl(a) >= MAYOR.minLv ? '💸' : '🏛️', false);
    a.money -= MAYOR.fee; town.elect.c[me] = { n: a.name, rep: 0, v: {}, t: now(), rd: null }; gdirty(); markMe(a);
    feed(`🗳️ ${a.name} ลงสมัครรับเลือกตั้งนายกเมือง!`); toast(a, 'ลงสมัครแล้ว! หาเสียงเพื่อเพิ่มชื่อเสียงได้ทุกวัน', '🗳️');
  } else if (op === 'camp') {
    const c = town.elect.c[me]; if (!c) return toast(a, 'ต้องลงสมัครก่อน', '🏛️', false);
    if (!c.rd || c.rd.d !== d) c.rd = { d, n: 0 };
    if (c.rd.n >= MAYOR.campDay) return toast(a, `วันนี้หาเสียงครบ ${MAYOR.campDay} ครั้งแล้ว`, '📣', false);
    if (a.money < MAYOR.camp) return toast(a, `หาเสียงใช้เงิน ${MAYOR.camp.toLocaleString()} LC`, '💸', false);
    a.money -= MAYOR.camp; c.rd.n++; c.rep++; gdirty(); markMe(a); toast(a, `หาเสียงสำเร็จ ชื่อเสียง +1 (รวม ${c.rep})`, '📣');
  } else if (op === 'vote') {
    const l = String(m.l || '').toLowerCase(), c = town.elect.c[l];
    if (lvl(a) < MAYOR.voteLv) return toast(a, `ต้องเลเวล ${MAYOR.voteLv} ขึ้นไปจึงโหวตได้`, '🗳️', false);
    if (!c) return toast(a, 'ไม่พบผู้สมัครคนนี้', '🗳️', false);
    if (l === me) return toast(a, 'โหวตให้ตัวเองไม่ได้', '🗳️', false);
    if (Object.values(town.elect.c).some(x => x.v[me])) return toast(a, 'คุณโหวตไปแล้วในรอบนี้', '🗳️', false);
    const vb = VT.voteBlock(town.elect.c, l, a, x => accounts.get(x), now()); if (vb) return toast(a, vb, '🗳️', false);
    c.v[me] = now(); gdirty(); toast(a, `โหวตให้ ${c.n} แล้ว`, '🗳️');
  } else if (op === 'claim') {
    if (town.mayor?.pol !== 'care') return toast(a, 'ตอนนี้ไม่มีนโยบายเบี้ยเมือง', '🎁', false);
    if (a.mpd === d) return toast(a, 'วันนี้รับเบี้ยเมืองไปแล้ว', '🎁', false);
    a.mpd = d; a.sd = true; credit(a, MAYOR.care); toast(a, `รับเบี้ยเมือง ${MAYOR.care} LC`, '🎁');
  } else if (isMayor(a)) {
    if (op === 'pol') {
      if (!MAYOR.pol[m.k]) return; town.mayor.pol = m.k; gdirty();
      feed(`🏛️ นายกเมือง ${town.mayor.n} ประกาศนโยบาย ${MAYOR.pol[m.k].n}: ${MAYOR.pol[m.k].d}`);
    } else if (op === 'ann') {
      if (town.mayor.annD === d) return toast(a, 'วันนี้ประกาศไปแล้ว พรุ่งนี้ประกาศใหม่ได้', '📢', false);
      const t = cleanText(m.text, 70); if (t.length < 3) return toast(a, 'พิมพ์ประกาศอย่างน้อย 3 ตัวอักษร', '📢', false);
      town.mayor.annD = d; town.mayor.ann = t; gdirty(); feed(`🏛️ นายกเมือง ${town.mayor.n}: ${t}`);
    } else if (op === 'sal') {
      if (town.mayor.salD === d) return toast(a, 'วันนี้รับเงินเดือนไปแล้ว', '💰', false);
      town.mayor.salD = d; gdirty(); credit(a, MAYOR.salary); toast(a, `รับเงินเดือนนายกเมือง ${MAYOR.salary.toLocaleString()} LC`, '🏛️');
    }
  }
  send(a, mayorView(a));
}

return {
  MAYOR, isMayor, mayorOp, mayorPerk, mayorRoll, repFrom, voteCount,
};
};
