'use strict';
// 💼 office documents, classes: what runs in town. Rules = the files required here. Moved out of index.js (how it is joined: server/cmd.js `join`);
// a value index.js replaces is read and written as `town.name`, so is what a part further down the list in index.js gives.
const D = require('./data'), DOCR = require('./docrun'), STUDY = require('./study'), UNI = require('./uni'), WPAY = require('./workpay');
module.exports = town => {
const {
  ST, addXp, areaId, blocks, boost, buildingOpen, byPhone, cd, desks, earn, faceOf, feed, friendOf, hhmm, hidden, hourNow, isAdmin, lvl, markMe, money, now, pick,
  quest, send, spend, standUp, stat, tier, toast, wellbeing, workPart, workRow,
} = town;

// ------------------------------------------------------------------ office work: run documents around town (shift 08:00–17:00, overtime to 21:00)
// Pick up an envelope at the office's front desk, carry it to the building it is addressed to, come back for the next one.
// A market has no building ID. Only a matching building or arrival at the station counts.
function deliveryReached(a, s) {
  return !!s.bld && D.roomAt(a.x, a.y)?.bld === s.bld ||
    areaId(a) === s.area && Math.hypot(a.x - s.x, a.y - s.y) < 2.2;
}
const DOC_DESTS = D.STATIONS.filter(s => s.type === 'door' && s.house === undefined && s.area === 'town' && !s.renov && s.bld !== 'office' && D.ROOMS.some(r => r.bld === s.bld))
  .concat(D.STATIONS.filter(s => s.type === 'market'));
const OFFICE_DOOR = ST.door_office || D.STATIONS.find(s => s.id === 'door_office');
function officeDay(a, day) { return a.office || (a.office = { strikes: 0, day: -1, late: false, pend: 0, hours: 0, n: 0, closed: -1, absent: -1 }); }
const docWage = a => D.OFFICE_WAGE[Math.min(lvl(a, 'office'), D.OFFICE_WAGE.length) - 1] / D.OFFICE_WAGE[0];
const docPay = (a, d) => WPAY.docFee(d, docWage(a) * D.OFFICE_WAGE[0], D.OFFICE_WAGE[0]);
const docDesk = a => a.docO || (a.docO = DOCR.offers(DOC_DESTS, OFFICE_DOOR, a.lastDoc));   // 📄 the three envelopes on the desk (server/docrun.js; not saved: new ones after a restart)
const docView = a => docDesk(a).map(o => ({ k: o.k, dest: o.dest, pay: docPay(a, o.d), lim: o.k === 'rush' ? DOCR.limit(o.d) : 0 }));
function docPickup(a, m = {}) {
  const h = hourNow(), t = now(), day = D.dayAt(t), o = officeDay(a, day);
  if (h >= D.SHIFT.ot || h < D.SHIFT.start - 1) return toast(a, `ตอนนี้ไม่ใช่เวลางาน (${hhmm(D.SHIFT.start)}–${hhmm(D.SHIFT.end)} · โอทีถึง ${hhmm(D.SHIFT.ot)})`, '🕗', false);
  if (h >= D.SHIFT.end && o.day !== day) return toast(a, 'โอทีทำได้เฉพาะคนที่เข้างานวันนี้แล้ว', '🕗', false);
  if (o.closed === day) return toast(a, 'วันนี้เลิกงานแล้ว พรุ่งนี้ค่อยมาใหม่', '🏢', false);
  if (a.docjob) return toast(a, `ยังมีเอกสารต้องไปส่งที่ ${ST[a.docjob.dest]?.label || ''}`, '📄', false);
  if (h < D.SHIFT.start) return toast(a, `รอเข้างาน ${hhmm(D.SHIFT.start)} ก่อนนะ`, '🕗', false);
  if (town.depressed(a)) return toast(a, 'ไม่มีจิตใจจะทำงาน... (ความสุขต่ำมาก)', '😞', false);
  if (!spend(a, 2)) return;
  if (o.day !== day) {                                 // first envelope of the day = clocking in
    o.day = day; o.late = false; o.pend = 0; o.hours = 0; o.n = 0; o.strikes = 0; stat(a, 'ontime');   // no clock-in time: start whenever you like during work hours
  }
  const offer = m.dest && docDesk(a).find(x => x.dest === m.dest), dest = offer ? ST[offer.dest] : pick(DOC_DESTS.filter(s => s.id !== a.lastDoc));
  const d = Math.hypot(dest.x - OFFICE_DOOR.x, dest.y - OFFICE_DOOR.y);
  a.docjob = { dest: dest.id, pay: docPay(a, d), wm: docWage(a), day, t, ...(offer?.k === 'rush' ? { lim: DOCR.limit(d) } : {}) };   // (5 ธ.ค. x0.4, 22 ธ.ค. x3: 34 LC a trip next to 400 a mission · rules: server/workpay.js)
  a.docO = null;
  a.lastDoc = dest.id; markMe(a);
  return toast(a, `📄 รับเอกสารแล้ว ส่งที่ ${dest.label} · ${a.docjob.lim ? `ถึงใน ${a.docjob.lim} วินาที ได้เพิ่ม ${DOCR.RUSH * 100}% · ` : ''}ค่าส่ง ~${money(a.docjob.pay)}${h >= D.SHIFT.end ? ` (โอที x${D.SHIFT.otMul})` : ''}`, '📄');
}
function officeTick(a, t, h, dt) {
  const day = D.dayAt(t), o = officeDay(a, day), j = a.docjob;
  if (j) {
    const s = ST[j.dest];
    if (j.day !== day || h >= D.SHIFT.ot || !s) { a.docjob = null; markMe(a); toast(a, 'หมดเวลางาน เอกสารที่ยังไม่ได้ส่งถูกเก็บคืนบริษัท', '📄', false); }
    else if (deliveryReached(a, s)) {
      const ot = h >= D.SHIFT.end;
      const row = workRow(a, 'office', t), fee = WPAY.fast(j.pay, (t - (j.t || 0)) / 1000, j.wm || 1);
      const quick = DOCR.rush(j, (t - (j.t || 0)) / 1000), plus = 1 + quick + (j.stars || 0);
      const got = earn(a, D.JOB_PAY_MUL * fee * plus * (1 + WPAY.bonus(row)) * (ot ? D.SHIFT.otMul : 1) * (o.late ? 0.7 : 1) * wellbeing(a) * (1 + [0, .1, .2, .3][tier(a, 'office')]));
      a.docjob = null; o.n = (o.n || 0) + 1; o.hours += 1; quest(a, 'work'); stat(a, 'docs'); town.joy(a, 1);
      workPart(a, 'office');   // 🔩 a delivery can drop a part like any other job's work (parts only came with the day's XP at 21:00 before)
      if (o.n === 4 && o.sh !== day) { o.sh = day; stat(a, 'shifts'); toast(a, '✅ ส่งครบ 4 งาน นับเป็น 1 วันทำงานแล้ว', '🏢'); }   // count the day now: waiting for 21:00 missed players who logged off
      markMe(a); town.FX0(a, 'doc');
      toast(a, `ส่งเอกสารที่ ${s.label} เรียบร้อย ได้ ${money(got)}${quick ? ' · ทันเวลา +' + quick * 100 + '%' : j.lim ? ' · ไม่ทันด่วน' : ''}${ot ? ' (โอที)' : ''}${WPAY.bonus(row) ? ' · ' + WPAY.words(row) : ''} · กลับไปรับงานต่อที่บริษัท (วันนี้ ${o.n} งาน)`, '✅');
    } else if (areaId(a) === 'town') town.starWalk(a, j, j, s);
  }
  if (o.day === day && h >= D.SHIFT.ot && o.closed !== day) {
    o.closed = day;
    const before = lvl(a, 'office');
    if ((o.n || 0) >= 4) { addXp(a, 1, 'office', true); if (o.sh !== day) { o.sh = day; stat(a, 'shifts'); } }
    let msg = `เลิกงานแล้ว! วันนี้ส่งเอกสาร ${o.n || 0} งาน`;
    if (lvl(a, 'office') > before && lvl(a, 'office') <= D.OFFICE_TITLES.length) {
      msg += ` 🎊 เลื่อนเป็น${D.OFFICE_TITLES[lvl(a, 'office') - 1]}`;   // stat + feed already done in addXp
    }
    toast(a, msg, '🏢');
  }
  // (no lateness or absence penalties for document runners)
}
// doctors: paid for every game hour spent inside the hospital during the shift (patients' fees come on top)
function doctorTick(a, t, h, dt) {
  const inside = D.roomAt(a.x, a.y)?.id === 'r_hospital', day = D.dayAt(t);
  const o = a.doc && a.doc.day === day ? a.doc : (a.doc = { day, hours: 0, pend: 0, on: false });
  const onDuty = inside && !a.down && h >= D.DOCTOR.start && h < D.DOCTOR.end;
  if (onDuty && town.depressed(a)) { if (o.on) { o.on = false; toast(a, 'ซึมเศร้า ทำงานไม่ได้... (ความสุขต่ำมาก)', '😞', false); } return; }
  if (onDuty !== o.on) {
    o.on = onDuty;
    if (onDuty) toast(a, `เข้าเวรแล้ว 🩺 อยู่ในโรงพยาบาลจนถึง ${hhmm(D.DOCTOR.end)} ได้เงินเดือนทุกชั่วโมง (+ค่ารักษาคนไข้)`, '🩺');
    else if (inside && h >= D.DOCTOR.end) toast(a, `หมดเวรแล้ว วันนี้ทำงาน ${o.hours.toFixed(1)} ชม.`, '🏥');
    else if (!inside && h >= D.DOCTOR.start && h < D.DOCTOR.end) toast(a, 'ออกจากโรงพยาบาล = หยุดนับเวลางาน (กลับเข้าไปเพื่อรับเงินเดือนต่อ)', '🩺', false);
    markMe(a);
  }
  if (!onDuty || a.afk) return;   // away from the screen: no salary
  const l = Math.min(lvl(a, 'doctor'), D.DOCTOR.wage.length), gh = dt * D.gameRate(h);
  o.pend += D.DOCTOR.wage[l - 1] * gh * wellbeing(a) * (1 + boost(a, 'doctor'));
  o.hours += gh;
  if (o.pend >= D.DOCTOR.wage[l - 1]) { earn(a, o.pend); o.pend = 0; if (o.hours >= 4 && !o.xp) { o.xp = 1; addXp(a); } }
}
// 🎓 EXP from studying: to the job right away, or kept for the first job. Returns the words for the notice
function uniXp(a, n) {
  const r = UNI.give(a, n), b = a.xp[a.career] || 0; a.sd = true;
  if (r.xp) { addXp(a, r.xp); return `EXP อาชีพ +${+(a.xp[a.career] - b).toFixed(1)}`; }
  return `เก็บ EXP +${n} ไว้ให้ สมัครงานเมื่อไหร่ได้ทันที (รวม ${r.kept})`;
}
// 🎓 at a desk: a class is a short game on the page (rules: study.js). Nothing moves by sitting there; the tick only sends people home
function studyTick(a, h) {
  if (a.cls && now() - a.cls.t0 < STUDY.LONG) return;   // (a class that has begun is always finished)
  if (!a.enrolled || !D.LICENSES[a.enrolled]) return standUp(a);
  if (!D.isOpen('school', h)) { standUp(a); return toast(a, 'มหาวิทยาลัยปิดแล้ว พรุ่งนี้มาเรียนต่อ', '🎓', false); }
}
const deskMates = a => desks.filter(b => b && b !== a && b.ws && !hidden(b));
function studyAct(a, m) {
  const t = now(), id = a.enrolled, L = id && D.LICENSES[id];
  if (m.op === 'go') {
    if (!L || a.desk < 0 || a.down) return;
    if (!buildingOpen('school')) return toast(a, 'มหาวิทยาลัยปิดแล้ว พรุ่งนี้มาเรียนต่อ', '🎓', false);
    if (town.depressed(a)) return toast(a, 'ไม่มีจิตใจจะเรียน... (ความสุขต่ำมาก)', '😞', false);
    if (!cd(a, 'study', 800, true) || !spend(a, STUDY.ENERGY)) return;
    a.clsQ = null; a.cls = STUDY.open(id, a.classes || 0, t); markMe(a);
    return send(a, { t: 'study', op: 'go', g: a.cls.g });
  }
  if (m.op === 'quit') { a.cls = null; return; }
  if (m.op === 'ans') {   // the question at the end of the class
    const q = a.clsQ; if (!q) return; a.clsQ = null; const ok = +m.i === q.ans; if (ok) { stat(a, 'quizOk', 1); uniXp(a, q.xp); } markMe(a);
    return send(a, { t: 'study', op: 'ans', ok: ok ? 1 : 0, i: +m.i, ans: q.ans, xp: ok ? q.xp : 0 });
  }
  if (m.op === 'call') {   // 📣 "come and study with me": a friend who is online
    const o = byPhone.get(String(m.p || '')); if (!o || !friendOf(o, a) && !(a.contacts || []).some(c => c.p === o.phone)) return;
    if (!o.ws || isAdmin(o) || hidden(o) || blocks(o, a)) return toast(a, 'เพื่อนคนนี้ไม่ได้ออนไลน์อยู่', '📇', false);
    if (o.desk >= 0) return toast(a, `${o.name} นั่งเรียนอยู่แล้ว`, 'ℹ️', false);
    if (!cd(a, 'studycall:' + o.id, 60000, true)) return toast(a, `ชวน ${o.name} ไปแล้ว รอสักครู่`, '⏳', false);
    send(o, { t: 'study', op: 'call', n: a.name, face: faceOf(a) }); return toast(a, `ชวน ${o.name} มาเรียนด้วยกันแล้ว`, '📣');
  }
  if (m.op !== 'end') return;
  const run = a.cls, bad = STUDY.wrong(run, a, t); a.cls = null; if (bad || !L) return;
  const mates = deskMates(a), fr = mates.filter(b => friendOf(b, a) || friendOf(a, b)).length, half = a.school?.id === id ? a.school.p || 0 : 0;
  const r = STUDY.result(run, m.in, t, UNI.classXp(id, D.LICENSES), { friends: fr, others: mates.length - fr, teach: (a.tut || 0) > t, half });
  a.tut = 0; a.school = null; a.classes = (a.classes || 0) + 1; quest(a, 'study');   // save-ok: half a class from the old days is paid out above
  const done = a.classes >= L.classes, n = a.classes, [q, keep] = STUDY.ask(D.QUIZ, id); uniXp(a, r.xp + (done ? UNI.gradXp(id, D.LICENSES) : 0)); if (keep) a.clsQ = { ...keep, xp: STUDY.askXp(r.base) };
  if (done) {
    a.enrolled = false; a.licenses = [...a.licenses, id]; town.joy(a, 15); UNI.paid(a, id);   // save-ok
    if (id === 'degree') stat(a, 'degree', 1, true);
    feed(`🎓 ${a.name} เรียนจบ${L.name}แล้ว!`);
  }
  markMe(a); send(a, { t: 'study', op: 'end', id, n, g: run.g, ...r, grad: done ? UNI.gradXp(id, D.LICENSES) : 0, kept: a.career === 'none' ? a.uniX || 0 : 0, mates: mates.length, q });
}
function fireCheck(a) {
  const o = a.office;
  if (o.strikes < 3 || Math.random() > 0.25 + 0.15 * (o.strikes - 3)) return false;
  standUp(a);
  a.career = 'none'; a.xp.office = 0; a.office = null; town.joy(a, -20); markMe(a); town.sendRoster();
  toast(a, 'คุณถูกเลิกจ้างเพราะมาสาย/ขาดงานบ่อย! ต้องไปสมัครงานใหม่ และเงินเดือนจะเริ่มนับใหม่', '📦', false);
  feed(`📦 ${a.name} ถูกบริษัทเลิกจ้าง`);
  return true;
}

return {
  docPickup, docView, officeTick, studyAct, studyTick, uniXp,
};
};
