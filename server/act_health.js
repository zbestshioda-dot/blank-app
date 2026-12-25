'use strict';
// 🏥 hospital: medicine, beds, examining and treating, the ICU. A building or spot pressed ('type.action') → who does it (how it works: server/act.js).
const D = require('./data'), DOCFEE = require('./docfee'), EER = require('./eerie'), ICUG = require('./icugame');
module.exports = town => {
  const {
    DZ, EXAM_MS, addItem, addXp, beds, boost, cd, credit, cure, docLog, earn, feed, hCap, icuCase, isAdmin, jobPay, lvl, markMe, misNext, money, need, now, online, pay,
    pick, place, quest, revive, send, sendRoster, spend, standUp, stat, toast,
  } = town;
  return {
    'hospital.medbuy': (a, m, s) => {
      const it = D.ITEMS[m.item]; if (!it || !it.pharmacy) return;
      if (!pay(a, it.base)) return;
      addItem(a, m.item, 1); markMe(a);
      return toast(a, `ซื้อ ${it.icon}${it.name} ${money(it.base)} ใส่กระเป๋าแล้ว (กดใช้ในกระเป๋า 🎒)`, '💊');
    },
    'hospital.heal': (a, m, s) => {
      if (a.health >= 98 && !(a.dz || []).length) return toast(a, a.health >= 100 ? EER.TXT.doctor : 'คุณสุขภาพดีอยู่แล้ว', a.health >= 100 ? '🩺' : 'ℹ️', false);
      const price = (a.dz || []).length ? 1500 + 500 * (a.dz.length - 1) : 800;
      if (!pay(a, price)) return;
      a.health = Math.min(hCap(a), a.health + 40); for (const d of [...(a.dz || [])]) cure(a, d); markMe(a);
      return toast(a, `พยาบาล NPC รักษา ${money(price)} — หายป่วยแล้ว (นอนรอหมอผู้เล่นที่เตียงถูกกว่ามาก)`, '🏥');
    },
    'bed.lie': (a, m, s) => {
      if (beds[s.idx] && beds[s.idx] !== a) return toast(a, 'เตียงนี้มีคนนอนอยู่แล้ว', '🛏️', false);
      if (a.career === 'doctor' && !(a.dz || []).length) return toast(a, 'คุณเป็นหมอ เดินไปที่เตียงที่มีคนไข้แล้วรักษาได้เลย', 'ℹ️', false);
      standUp(a); beds[s.idx] = a; a.bed = s.idx; a.pose = 'bed'; place(a, s.x, s.y);
      sendRoster(); town.wdAt = 0; markMe(a);
      const docs = [...online.values()].filter(o => o.career === 'doctor' && o !== a);
      for (const d of docs) toast(d, `🛏️ ${a.name} นอนรอหมออยู่ที่โรงพยาบาล เตียง ${s.idx + 1}`, '🩺');
      return toast(a, docs.length ? `นอนรอหมอแล้ว (หมอออนไลน์ ${docs.length} คน) หมอจะเสนอค่ารักษาให้คุณกดตกลงก่อน` : 'นอนรอหมอแล้ว ตอนนี้ไม่มีหมอผู้เล่น หมอเวร NPC จะเดินมารักษาให้ (~450 LC)', '🛏️');
    },
    'bed.exam': (a, m, s) => {                    // 🩺 a doctor starts examining this bed's patient: the treatment can be chosen once the exam is done
      if (!need(a, 'doctor')) return;
      const pt = beds[s.idx]; if (!pt || pt === a) return;
      if (!pt.npc && !DOCFEE.ok(pt, a.id, now())) return;   // a player patient: the fee is agreed first (the bed panel asks)
      if (!(a.exam && a.exam.bed === s.idx && a.exam.pid === pt.id && a.exam.dz === (pt.dz || [])[0])) a.exam = { bed: s.idx, pid: pt.id, dz: (pt.dz || [])[0], t: now() };
      return send(a, { t: 'exam', bed: s.idx, ready: a.exam.t + EXAM_MS });
    },
    'bed.revive bed.treat': (a, m, s, { wb }) => {
      if (!need(a, 'doctor')) return;
      const pt = beds[s.idx];
      if (!pt || pt === a) return toast(a, 'เตียงนี้ยังไม่มีคนไข้', '🛏️', false);
      if (!cd(a, 'treat', 1500) || !spend(a, 8)) return;
      const bm = (1 + boost(a, 'doctor')) * jobPay(a) * wb;
      if (m.a === 'revive') {
        if (!pt.down) return toast(a, 'คนไข้รู้สึกตัวดีอยู่แล้ว', 'ℹ️', false);
        const fee = Math.min(400, Math.floor(pt.money)); pt.money -= fee;
        const got = earn(a, (fee + 120) * bm); revive(pt, 35, `หมอ${a.name}`); addXp(a, 2, 'doctor'); stat(a, 'revived');
        feed(`💓 หมอ${a.name} ช่วยชีวิต ${pt.name} สำเร็จ`);
        return toast(a, `ช่วยให้ ${pt.name} ฟื้นแล้ว ได้ ${money(got)} · ต่อไปวินิจฉัยโรคที่ป่วยอยู่`, '💓');
      }
      if (pt.down) return toast(a, 'คนไข้หมดสติอยู่ ต้องช่วยให้ฟื้นก่อน', '💓', false);
      if (!pt.npc && !DOCFEE.ok(pt, a.id, now())) return toast(a, '🤝 เสนอค่ารักษาให้คนไข้กดตกลงก่อน', '🤝', false);
      const target = (pt.dz || [])[0];
      if (!target) {                                    // check-up only
        let fee = 25, paid = 0;
        if (!pt.npc) { const f = paid = DOCFEE.take(pt); credit(a, f, pt); fee = 40; markMe(pt); toast(pt, `หมอ${a.name}ตรวจร่างกายให้ สุขภาพ +25 (ค่ารักษา ${money(f)})`, '🩺'); }   // the agreed fee goes straight to the doctor; the town adds a small bonus
        pt.health = Math.min(hCap(pt), pt.health + 25);
        const got = earn(a, fee * bm); addXp(a, 1, 'doctor');
        if (pt.npc) beds[s.idx] = null; else standUp(pt);   // one check-up per visit (staying in bed let a doctor tap it over and over for money)
        town.wdAt = 0;
        return toast(a, `ตรวจร่างกาย ${pt.name} เรียบร้อย ได้ ${money(got + paid)}`, '🩺');
      }
      if (!(a.exam && a.exam.bed === s.idx && a.exam.pid === pt.id && a.exam.dz === target && now() - a.exam.t >= EXAM_MS - 300)) return toast(a, '🩺 ตรวจอาการคนไข้ให้เสร็จก่อน แล้วค่อยเลือกการรักษา', '🩺', false);
      docLog(a, now() - a.exam.t - EXAM_MS, DZ[target].cure === m.tx);
      if (DZ[target].cure === m.tx) a.exam = null;   // a wrong cure keeps the exam: the doctor can try another treatment right away (the patient already lost 5 health)
      if (DZ[target].cure !== m.tx) {
        pt.health = Math.max(1, pt.health - 5); if (!pt.npc) { markMe(pt); toast(pt, `หมอ${a.name}วินิจฉัยผิด! อาการยังไม่ดีขึ้น (สุขภาพ -5)`, '😣', false); }
        town.wdAt = 0;
        return toast(a, 'วินิจฉัยผิด! คนไข้ไม่ได้เป็นโรคที่รักษานี้ ลองเลือกวิธีรักษาอื่นได้เลย', '❌', false);
      }
      let fee = 55, paid = 0;
      if (pt.npc) pt.dz = pt.dz.filter(x => x !== target);
      else { cure(pt, target); const f = paid = DOCFEE.take(pt); credit(a, f, pt); fee = 60; markMe(pt); toast(pt, `หมอ${a.name}รักษา${DZ[target].name}หายแล้ว! (ค่ารักษา ${money(f)})`, '💉'); }
      pt.health = Math.min(hCap(pt), pt.health + 20);
      const got = earn(a, fee * bm); addXp(a, 2, 'doctor'); quest(a, 'treat'); stat(a, 'treated');
      if (!pt.dz.length) { if (pt.npc) beds[s.idx] = null; else standUp(pt); }
      town.wdAt = 0;
      if (!pt.npc) feed(`🩺 หมอ${a.name} รักษา${DZ[target].name}ให้ ${pt.name} สำเร็จ`);
      return toast(a, `วินิจฉัยถูกต้อง! รักษา${DZ[target].name}หาย ได้ ${money(got + paid)}`, '💉');
    },
    // ---------------- ICU: emergency cases (doctors). A random case: CPR (press on the beat) or surgery (stop the marker in the zone)
    'icu.start': (a, m, s) => {                     // an emergency case, played out in the hospital: fetch what is needed, work on the patient
      if (!need(a, 'doctor')) return;
      if (a.mis) return toast(a, 'คุณมีเคส/ภารกิจค้างอยู่แล้ว', 'ℹ️', false);
      if ((a.icuNext || 0) > now() && !(isAdmin(a) && a.god?.nocd)) return toast(a, `เคสถัดไปยังไม่เข้า รออีก ${Math.ceil((a.icuNext - now()) / 1000)} วินาที`, '⏳', false);
      if (!spend(a, D.ICU.energy)) return;
      const l = lvl(a, 'doctor'), base = D.ICU.pay[Math.min(l, D.ICU.pay.length) - 1];
      a.mis = icuCase(a, pick(ICUG.CASES), base * 1.2); markMe(a);
      return toast(a, `🚨 ${a.mis.title} — ${a.mis.story}`, '🚑');
    },
    'icu.done icu.skip': (a, m, s, { key }) => {   // 🏥 a hands-on game ended (skip = finish the step by standing instead)
      const mi = a.mis, c = mi?.steps?.[mi.i]; if (mi?.kind !== 'icu' || !mi.game || !c) return;
      const done = key === 'icu.done', sc = done ? ICUG.judge(mi.game, m) : 0; mi.game = null; c.gdone = 1;
      if (sc >= ICUG.PASS) { c.prog = c.sec; mi.bonus = (mi.bonus || 0) + .2 * sc; toast(a, `✅ แม่นยำ ${Math.round(sc * 100)}% · ทำขั้นนี้สำเร็จ (โบนัสค่าตอบแทน)`, '🩺'); misNext(a); }
      else { toast(a, done ? `😓 แม่นยำ ${Math.round(sc * 100)}% ยังไม่พอ ยืนทำต่อจนเสร็จ` : 'ยืนทำขั้นนี้ต่อจนเสร็จ', '🩺', false); markMe(a); }
      return;
    },
    'icu.quit': (a, m, s) => { if (a.mis?.kind === 'icu') { a.mis = null; a.icuNext = now() + D.ICU.next / 2; a.misNext = Math.max(a.misNext || 0, a.icuNext); markMe(a); toast(a, 'ส่งต่อเคสให้หมอคนอื่นแล้ว', '🚑', false); } return; },   // save-ok: a quit case clears itself
  };
};
