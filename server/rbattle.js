'use strict';
// 🛵 rider battle "steal the customer": a turn-based fight against an orange rival rider (rules only; index.js pays, toasts, sends)
const NAMES = ['บอย', 'แจ็ค', 'ต้อม', 'เบียร์', 'ก้อง', 'นัท', 'ปอนด์', 'ตี๋'];
const CUST = ['ป้าแดง', 'คุณนายใจดี', 'พี่ต้นออฟฟิศ', 'น้องข้าวหอม', 'ลุงจุก', 'คุณแพร'];
const MOVES = { dash: ['บิดคันเร่ง', 22, .95], cut: ['มุดทางลัด', 34, .72], honk: ['บีบแตรข่ม', 0, .9], smile: ['ยิ้มหวานให้ลูกค้า', 0, 1] };   // [name, power, hit chance]
const FOE = { block: ['ปาดหน้า', 24, .9], corner: ['เลี้ยวมุมแคบ', 32, .7], shout: ['ตะโกนข่ม', 0, .85], call: ['โทรหาลูกค้าก่อน', 0, 1] };
function stats(L, bonus = 0) { return { lv: L, max: 60 + 8 * L, hp: 60 + 8 * L, atk: 10 + 2 * L + bonus, def: 8 + L + bonus * .5, spd: 10 + L + bonus, deb: 0, cd: 0 }; }
function hit(att, dfn, pow, ev, who, r) {
  const crit = r() < 1 / 12, d = Math.max(1, Math.round(pow * (att.atk * (att.deb > 0 ? .75 : 1)) / dfn.def * (.85 + r() * .15) * (crit ? 1.5 : 1)));
  dfn.hp = Math.max(0, dfn.hp - d); ev.push({ who, text: crit ? 'ได้ผลดีเยี่ยม! (คริติคอล)' : `ได้ผล! ${dfn.name} เสียแรงใจ ${d}`, dmg: d, tgt: who === 'me' ? 'foe' : 'me', crit });
}
// one round: the player's move mv ('dash'|'cut'|'honk'|'smile'|'drink') and the rival's; the faster one goes first.
// b = { me, foe, cust, turn }; returns { ev, end: 'win'|'lose'|'' }
function round(b, mv, r = Math.random) {
  const { me, foe } = b, ev = [];
  const myTurn = () => {
    if (mv === 'drink') {
      if (me.drinks <= 0) { ev.push({ who: 'me', text: 'เครื่องดื่มชูกำลังหมดแล้ว!' }); return; }
      me.drinks--; const h = Math.min(me.max - me.hp, 35); me.hp += h; ev.push({ who: 'me', text: `${me.name} ดื่มเครื่องดื่มชูกำลัง! แรงใจ +${h}`, heal: h, tgt: 'me' }); return;
    }
    const M = MOVES[mv]; if (!M) return;
    ev.push({ who: 'me', text: `${me.name} ใช้ ${M[0]}!`, mv });
    if (mv === 'smile') {
      if (me.cd > 0) { ev.push({ who: 'me', text: 'ยิ้มบ่อยไปลูกค้าเริ่มเขิน... ไม่ได้ผล' }); return; }
      const h = Math.min(me.max - me.hp, Math.round(me.max * .28)); me.hp += h; me.cd = 2; ev.push({ who: 'me', text: `ลูกค้าประทับใจ! แรงใจ +${h}`, heal: h, tgt: 'me' }); return;
    }
    if (r() > M[2]) { ev.push({ who: 'me', text: 'แต่พลาด!', miss: 1 }); return; }
    if (mv === 'honk') { foe.deb = 3; ev.push({ who: 'me', text: `${foe.name} ตกใจ! พลังโจมตีลดลง`, tgt: 'foe', debuff: 1 }); return; }
    hit(me, foe, M[1], ev, 'me', r);
  };
  const foeTurn = () => {
    let k; const x = r();
    if (foe.hp < foe.max * .35 && foe.cd <= 0) k = 'call'; else if (me.deb <= 0 && x < .22) k = 'shout'; else k = x < .62 ? 'block' : 'corner';
    const M = FOE[k]; ev.push({ who: 'foe', text: `${foe.name} ใช้ ${M[0]}!`, mv: k });
    if (k === 'call') { const h = Math.min(foe.max - foe.hp, Math.round(foe.max * .3)); foe.hp += h; foe.cd = 3; ev.push({ who: 'foe', text: `ลูกค้าใจอ่อน! ${foe.name} แรงใจ +${h}`, heal: h, tgt: 'foe' }); return; }
    if (r() > M[2]) { ev.push({ who: 'foe', text: 'แต่พลาด!', miss: 1 }); return; }
    if (k === 'shout') { me.deb = 3; ev.push({ who: 'foe', text: `${me.name} เสียขวัญ! พลังโจมตีลดลง`, tgt: 'me', debuff: 1 }); return; }
    hit(foe, me, M[1], ev, 'foe', r);
  };
  const first = me.spd > foe.spd || me.spd === foe.spd && r() < .5;
  for (const f of first ? [myTurn, foeTurn] : [foeTurn, myTurn]) { f(); if (me.hp <= 0 || foe.hp <= 0) break; }
  for (const x of [me, foe]) { if (x.deb > 0) x.deb--; if (x.cd > 0) x.cd--; }
  b.turn++;
  return { ev, end: foe.hp <= 0 ? 'win' : me.hp <= 0 ? 'lose' : '' };
}
module.exports = { NAMES, CUST, MOVES, FOE, stats, round };
