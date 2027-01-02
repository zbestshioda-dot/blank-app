'use strict';
// 🌱 first days, goals, books, rewards. What the page asks → who does it (how it works: server/cmd.js).
const BB = require('./board'), COACH = require('./coach'), D = require('./data'), NBM = require('./newbie'), OB = require('./onboard'),
  PUSH = require('./push'), Q = require('./quests'), TGD = require('./tguide');
module.exports = town => {
  const {
    ST, achClaim, achSweep, addItem, addXp, areaId, cd, dayKey, dist, earn, lbClaim, mailClaim, markMe, n3Claim, now, nxMsg, nxStart, obEv, refSend, wayPick,
    refUse, selectLifeGoal, send, toast, tourMsg, xtraSend,
  } = town;
  return {
    mailclaim: (a, m) => mailClaim(a, m.id, m.pick),
    refcode: (a, m) => refSend(a),
    refuse: (a, m) => { if (!cd(a, 'refuse', 2000, true)) return; refUse(a, m.code); return refSend(a); },
    tg: (a, m) => { if (m.op === 'skip' && TGD.skip(a, now())) { markMe(a); toast(a, 'ปิดคู่มือเมืองแล้ว', '📘'); } return; },
    xtra: (a, m) => xtraSend(a),
    td: (a, m) => { if (!m.k || m.k === 'auto') { town.soonSend(a); send(a, town.capView(a)); town.ngbLiteSend(a); town.gvSend(a); town.meetSend(a); town.plotSend(a); } },   // ☀️ "วันนี้" page opened / a card pressed: only counted (useMark in town_stats.js)
    n3: (a, m) => n3Claim(a),
    lifeGoal: (a, m) => selectLifeGoal(a, m.id),
    achclaim: (a, m) => achClaim(a, String(m.id || 'all')),
    achsync: (a, m) => achSweep(a),
    nbev: (a, m) => { if (m.k === 'stuck') { if (NBM.stuckAt(a, m.g, m.w)) a.sd = true; return; } if (NBM.CLIENT_EV.includes(m.k)) NBM.mark(a, m.k, now()); return; },
    'ob.talk': (a, m) => { const p = ST[String(m.st || '')]; if (p && areaId(a) === p.area && dist(a, p) <= 5) obEv(a, 'talk:' + m.st); return; },   // 🎓 goal 1: talked to the staff member, standing at their desk
    way: (a, m) => { if (cd(a, 'way', 300, true)) wayPick(a, String(m.k || '')); return; },   // 🌱 the life picked on the page after "how to play"
    'ob.skip': (a, m) => { if (OB.skip(a, now())) { markMe(a); send(a, { t: 'ob', s: a.ob.s, skip: 1 }); nxStart(a, 1); } return; },   // 🎓 the small ข้าม button
    tour: (a, m) => tourMsg(a, m),   // 📔 the town book
    next: (a, m) => nxMsg(a, m),   // 🪧 the three signs
    'nb.cs': (a, m) => { if (COACH.setStep(a, m.s)) { a.sd = true; markMe(a); } return; },   // 🧭 coach progress from the phone
    'nb.pwa': (a, m) => {                       // 📲 added to the home screen (the phone reports it runs standalone): 💎50 once
      if (a.pwa || !m.on || !a.nb || (a.playMin || 0) < 30) return;   // after 30 minutes of real play (the phone's claim can't be checked; this keeps fresh alts from farming it)
      a.pwa = 1; a.gems = (a.gems || 0) + 50; a.sd = true; markMe(a);
      return toast(a, 'ขอบคุณที่เพิ่มเกมลงหน้าจอ! รับ 💎50 แล้ว', '📲');
    },
    lbclaim: (a, m) => lbClaim(a, m),
    pushsub: (a, m) => { if (!cd(a, 'pushsub', 3000, true)) return; const ok = PUSH.subscribe(a, m.sub); markMe(a); if (ok && m.first) PUSH.send(a, '🔔 เปิดแจ้งเตือนแล้ว!', 'เราจะเตือนตอนมีคนคอมเมนต์ หรือสตรีคใกล้หาย (ไม่เกินวันละ 4 ครั้ง)', { force: true }); return; },
    pushoff: (a, m) => { PUSH.unsubscribe(a, String(m.endpoint || '')); markMe(a); return; },
    lbnseen: (a, m) => { a.lbnSeen = now(); a.sd = true; markMe(a); return; },
    bb: (a, m) => {                            // 📋 daily request board: take / swap / hand in / bonus box, standing at the board
      if (!cd(a, 'bb', 400, true)) return;  // a double tap does nothing twice
      const st = D.STATIONS.find(x => x.id === 'bboard'); if (!st || areaId(a) !== st.area || dist(a, st) > 4) return toast(a, 'เดินไปที่กระดานคำขอก่อน', '📋', false);
      const d = dayKey(), i = Math.floor(+m.i);
      if (m.op === 'take') { const r = BB.accept(a, i, d); if (r.err) return toast(a, r.err, '📋', false); }
      else if (m.op === 'swap') { const r = BB.reroll(a, i, d); if (r.err) return toast(a, r.err, '📋', false); toast(a, 'เปลี่ยนงานใหม่แล้ว', '🔄'); }
      else if (m.op === 'give') {
        const r = BB.turnIn(a, i, d); if (r.err) return toast(a, r.err, '📋', false);
        addItem(a, r.item, -r.n); earn(a, r.money, true, true); if (r.xp) addXp(a, r.xp); if (r.gems) a.gems = (a.gems || 0) + r.gems;
        send(a, { t: 'bbdone', money: r.money, xp: r.xp, gems: r.gems }); 
      } else if (m.op === 'box') {
        const r = BB.claimBox(a, d); if (r.err) return toast(a, r.err, '🎁', false);
        earn(a, r.money, true, true); a.gems = (a.gems || 0) + r.gems; send(a, { t: 'bbdone', money: r.money, gems: r.gems, box: 1 }); 
      } else return;
      a.sd = true; markMe(a); return;
    },
    quest_reroll: (a, m) => {
      const err = Q.reroll(a, Math.floor(+m.i));
      if (err) return toast(a, err, '📜', false);
      markMe(a); return toast(a, 'เปลี่ยนเควสต์แล้ว', '📜');
    },
  };
};
