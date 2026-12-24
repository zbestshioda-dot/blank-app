'use strict';
// 🛵 rider battle "steal the customer": a race in rounds against an orange rival rider (rules only; index.js pays, toasts, sends)
const NAMES = ['บอย', 'แจ็ค', 'ต้อม', 'เบียร์', 'ก้อง', 'นัท', 'ปอนด์', 'ตี๋'];
const CUST = ['ป้าแดง', 'คุณนายใจดี', 'พี่ต้นออฟฟิศ', 'น้องข้าวหอม', 'ลุงจุก', 'คุณแพร'];
const MOVES = { dash: ['บิดคันเร่ง', 22, .95], cut: ['มุดทางลัด', 34, .72], honk: ['บีบแตรสู้', 0, .9], smile: ['ยิ้มให้ลูกค้า', 0, 1] };   // [name, power, hit chance]
const FOE = { block: ['ปาดหน้า', 24, .9], corner: ['เลี้ยวมุมแคบ', 32, .7], shout: ['ตะโกนข่ม', 0, .85], call: ['โทรหาลูกค้าก่อน', 0, 1] };
function stats(L, bonus = 0) { return { lv: L, max: 60 + 8 * L, hp: 60 + 8 * L, atk: 10 + 2 * L + bonus, def: 8 + L + bonus * .5, spd: 10 + L + bonus, deb: 0, cd: 0 }; }
// 24 Dec: the rival shows what he is about to do (b.tell); each of your four moves answers one of his. The page sends how well you hit
// the moving needle: q 0 = too late (half), 1 = good, 2 = right on it. An answered move of his never happens.
const COUNTER = { cut: 'block', dash: 'corner', honk: 'shout', smile: 'call' }, FOE_HP = 1.6, Q = [.5, 1, 1.3], ANS = 1.35;
function foe(L) { const f = stats(L); f.max = f.hp = Math.round(f.max * FOE_HP); return f; }
function tell(b, r = Math.random) {   // his next move; he calls the customer when he is losing, never shouts twice in a row
  const { me, foe } = b, x = r(); return foe.hp < foe.max * .4 && foe.cd <= 0 && r() < .7 ? 'call' : me.deb <= 0 && x < .22 ? 'shout' : x < .62 ? 'block' : 'corner';
}
const dmg = (att, dfn, pow, k, r) => { const d = Math.max(1, Math.round(pow * (att.atk * (att.deb > 0 ? .75 : 1)) / dfn.def * (.9 + r() * .1) * k)); dfn.hp = Math.max(0, dfn.hp - d); return d; };
// one round: the player's move mv ('dash'|'cut'|'honk'|'smile'|'drink') and the one he showed; the answer to it goes first, else the faster one.
// b = { me, foe, cust, turn, tell }; returns { ev, end: 'win'|'lose'|'' }. One event a move: { who, mv, text, dmg / heal, tgt, ans, q, miss }
function round(b, mv, r = Math.random, q0) {
  const { me, foe } = b, ev = [], k = b.tell || tell(b, r), q = [0, 1, 2].includes(q0) ? q0 : 1, ans = COUNTER[mv] === k && !(mv === 'smile' && me.cd > 0);
  const myTurn = () => {
    if (mv === 'drink') {
      if (me.drinks <= 0) return ev.push({ who: 'me', text: 'เครื่องดื่มชูกำลังหมดแล้ว!', miss: 1 });
      me.drinks--; const h = Math.min(me.max - me.hp, Math.max(35, Math.round(me.max * .35))); me.hp += h; return ev.push({ who: 'me', mv, text: 'ดื่มเครื่องดื่มชูกำลัง', heal: h, tgt: 'me' });
    }
    const M = MOVES[mv]; if (!M) return; const e = { who: 'me', mv, text: M[0], q, ...(ans ? { ans: 1 } : {}) }; ev.push(e);
    if (mv === 'smile') {
      if (me.cd > 0) { e.miss = 1; e.text = 'ยิ้มบ่อยไป ลูกค้าเริ่มเขิน... ไม่ได้ผล'; return; }
      const h = Math.min(me.max - me.hp, Math.round(me.max * .28 * Q[q])); me.hp += h; me.cd = 2; e.heal = h; e.tgt = 'me'; if (ans) e.dmg = dmg(me, foe, 20, Q[q], r); return;
    }
    if (mv === 'honk') { foe.deb = 3; e.debuff = 1; e.dmg = dmg(me, foe, ans ? 24 : 8, Q[q], r); return; }
    if (!ans && r() > M[2]) { e.miss = 1; return; }
    e.dmg = dmg(me, foe, M[1], 1.25 * Q[q] * (ans ? ANS : 1), r);
  };
  const foeTurn = () => {
    const M = FOE[k]; if (ans) return ev.push({ who: 'foe', mv: k, text: M[0], stop: 1 });
    const e = { who: 'foe', mv: k, text: M[0] }; ev.push(e);
    if (k === 'call') { const h = Math.min(foe.max - foe.hp, Math.round(foe.max * .22)); foe.hp += h; foe.cd = 3; e.heal = h; e.tgt = 'foe'; return; }
    if (r() > M[2]) { e.miss = 1; return; }
    if (k === 'shout') { me.deb = 3; e.debuff = 1; e.tgt = 'me'; return; }
    e.dmg = dmg(foe, me, M[1], 1.5, r); e.tgt = 'me';
  };
  const first = ans || me.spd > foe.spd || me.spd === foe.spd && r() < .5;
  for (const f of first ? [myTurn, foeTurn] : [foeTurn, myTurn]) { f(); if (me.hp <= 0 || foe.hp <= 0) break; }
  for (const x of [me, foe]) { if (x.deb > 0) x.deb--; if (x.cd > 0) x.cd--; }
  b.turn++; b.tell = tell(b, r);
  return { ev, end: foe.hp <= 0 ? 'win' : me.hp <= 0 ? 'lose' : '' };
}
module.exports = { NAMES, CUST, MOVES, FOE, COUNTER, stats, foe, tell, round };
