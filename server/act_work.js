'use strict';
// 💼 places of work and study: police, rubbish, office, ranch, bank, school, library, driving tests. A building or spot pressed ('type.action') → who does it (how it works: server/act.js).
const CRIME = require('./crime'), D = require('./data'), STUDY = require('./study'), UNI = require('./uni');
module.exports = town => {
  const {
    SPEED, addItem, addVirtue, addXp, allJobs, areaId, bankOp, broadcast, cd, deskShut, desks, docPickup, dogSpot, earn, godNoCd, jobPay, joy, lvl, markMe, money, need,
    now, online, pay, payBills, pick, place, quest, resign, rint, rnd, send, sendRoster, spend, standUp, startTest, stat, stockTrade, toast, uniXp,
  } = town;
  return {
    'bank.bills': (a, m, s) => payBills(a),
    'trash.clean': (a, m, s) => {
      const r = CRIME.cleanBin(a, s.id, now()); if (r.err) return toast(a, r.err, '🗑️', false);
      addVirtue(a, r.v); markMe(a); return toast(a, `🧹 เก็บขยะแล้ว ความดี +${r.v}${CRIME.crookOf(a) ? ` (ตอนนี้ ${a.virtue})` : ''}`, '🧹');
    },
    'trash.run trash.dig': (a, m, s) => {   // beggars: an endless run through the street picking up rubbish (played on the client)
      if (a.career !== 'beggar' && !allJobs(a)) return toast(a, 'วิ่งเก็บขยะได้เฉพาะขอทาน', '🗑️', false);
      if (now() < (a.runNext || 0)) return toast(a, `เหนื่อยอยู่ พักอีก ${Math.ceil((a.runNext - now()) / 1000)} วินาทีค่อยวิ่งใหม่`, '😮‍💨', false);
      if (!spend(a, 6)) return;
      a.run0 = now(); markMe(a); return send(a, { t: 'trashrun', seed: rint(1, 1e9) });
    },
    'office.resign': (a, m, s) => resign(a),
    'office.job': (a, m, s) => {
      if (!need(a, 'office')) return; return docPickup(a, m);
    },
    'dealer.dtest': (a, m, s) => startTest(a, 'driving', s),
    'library.read': (a, m, s) => {                 // 📚 the town library: read a book for a little happiness (once per 10 minutes)
      if (!cd(a, 'libread', 10 * 60e3, true)) return toast(a, 'เพิ่งอ่านจบไปเล่มหนึ่ง พักสายตาก่อน แล้วค่อยมายืมเล่มใหม่นะ', '📚', false);
      joy(a, 6); markMe(a);
      return toast(a, `📖 อ่าน "${pick(['เชอร์ล็อก โฮมส์ ฉบับภาษาไทย', 'ตำนาน Lifetown ชีวิตนี้ปั้นได้', 'คู่มือตกปลาฉบับน้าเล็ก', 'สูตรอาหารของเชฟหมี', 'นิทานก่อนนอน 100 เรื่อง', 'ปริศนาฆาตกรรมในหมู่บ้าน', 'ประวัติศาสตร์วัดประจำเมือง', 'บันทึกคดีผู้กองเดช'])}" จบแล้ว ใจฟูขึ้น สุข +6`, '📚');
    },
    'school.ptest': (a, m, s) => startTest(a, 'policeExam', s),
    'school.answer dealer.answer': (a, m, s) => {
      const T = a.dtest; if (!T) return;
      a.dtest = null;
      const ans = Array.isArray(m.ans) ? m.ans : [];
      const right = T.qs.filter((q, i) => +ans[i] === q.ok).length;
      if (right < T.qs.length) return toast(a, `สอบไม่ผ่าน ตอบถูก ${right}/${T.qs.length} ข้อ ต้องจ่ายค่าสอบใหม่`, '❌', false);
      if (!a.licenses.includes(T.lic)) a.licenses = [...a.licenses, T.lic];
      markMe(a); joy(a, 10);
      if (T.lic === 'driving') return toast(a, 'สอบใบขับขี่ผ่าน! ใช้ได้ตลอดชีพ · ขับรถได้ทุกคัน และรับออเดอร์ไรเดอร์ได้แล้ว', '🪪');
      UNI.paid(a, T.lic); return toast(a, `สอบนายสิบตำรวจผ่าน! ${uniXp(a, UNI.gradXp(T.lic, D.LICENSES))}`, '👮');
    },
    'bank.stock': (a, m, s) => stockTrade(a, m),
    'bank.deposit bank.withdraw bank.borrow bank.repay': (a, m, s) => bankOp(a, m),
    // ---------------- university
    'school.enroll': (a, m, s) => {
      const id = ['hs', 'polAcad'].includes(m.lic) ? m.lic : 'degree', L = D.LICENSES[id];
      if (a.licenses.includes(id)) return toast(a, `คุณจบ${L.name}แล้ว`, 'ℹ️', false);
      if (L.need && !a.licenses.includes(L.need)) return toast(a, `ต้องจบ${D.LICENSES[L.need].name}ก่อน`, '🎓', false);
      if (a.enrolled) return toast(a, `คุณกำลังเรียน${D.LICENSES[a.enrolled].name}อยู่ กด "เข้าเรียน" ได้เลย`, 'ℹ️', false);
      if (!pay(a, L.price)) return;
      a.enrolled = id; a.classes = 0; markMe(a);
      return toast(a, `ลงทะเบียนเรียน${L.name}แล้ว! ต้องเข้าเรียน ${L.classes} คาบ ไปนั่งโต๊ะเรียนแล้วเริ่มคาบแรกได้เลย`, '🎓');
    },
    'school.class': (a, m, s) => toast(a, 'เดินไปนั่งที่ 📖 โต๊ะเรียนตัวไหนก็ได้ แล้วกดเริ่มคาบ 1 คาบ = 1 เกมสั้นๆ', '📖'),
    'sdesk.teach': (a, m, s) => {   // 👩‍🏫 a teacher helps the student at this desk: more EXP for the class they are in (or the next one), the teacher gets paid
      if (!need(a, 'teacher')) return;
      const b = desks[s.idx]; if (!b || b === a || !b.enrolled) return toast(a, 'โต๊ะนี้ยังว่าง ไปโต๊ะที่มีนักเรียนนั่งอยู่', '📖', false);
      if ((b.tut || 0) > now()) return toast(a, `${b.name} เพิ่งได้รับการสอนไป รอให้จบคาบนี้ก่อน`, '⏳', false);
      if ((b.taughtT || 0) > now()) return toast(a, `สอน ${b.name} ได้อีกใน ${Math.ceil((b.taughtT - now()) / 1000)} วิ`, '⏳', false);
      if (!cd(a, 'teach', 4000, true)) return;
      b.taughtT = now() + 40000; b.tut = now() + STUDY.HELP; markMe(b); joy(b, 2);
      toast(b, `อาจารย์${a.name}มาช่วยสอน! คาบนี้ได้ EXP เพิ่ม`, '👩‍🏫');
      const got = earn(a, 100 * jobPay(a) * (b.npc ? 1 : 1.3)); addXp(a); quest(a, 'work'); stat(a, 'taught');   // 5 ธ.ค.: flat base (was 70+8*lvl on top of jobPay)
      return toast(a, `สอน ${b.name} เรียบร้อย ได้ค่าสอน ${money(got)}`, '👩‍🏫');
    },
    'rgate.use': (a, m, s) => {                       // 🐄 the ranch gate: anyone can open or close it (not on someone standing in it)
      const R = D.RANCH, y = R.y1; if (!cd(a, 'rgate', 800, true)) return;
      const open = D.TILES[y][R.gate[0]] !== 'o';
      if (m.open && open) return;   // 🚶 an auto-walk only ever opens it
      if (open && [...online.values()].some(o => Math.abs(o.y - (y + .5)) < .9 && o.x > R.gate[0] - .3 && o.x < R.gate[1] + 1.3)) return toast(a, 'มีคนยืนขวางประตูอยู่', '🚪', false);
      const set = []; for (let x = R.gate[0]; x <= R.gate[1]; x++) if (D.setTile(x, y, open ? 'o' : ',')) set.push([x, y, open ? 'o' : ',']);
      broadcast({ t: 'tiles', set }); return toast(a, open ? 'ปิดประตูฟาร์มแล้ว สัตว์ไม่หนีออกไปแน่นอน' : 'เปิดประตูฟาร์มแล้ว', '🚪');
    },
    'rbarn.use': (a, m, s) => {                       // 🐄 rancher work: feed the animals, come back when they are ready, collect
      if (!need(a, 'rancher')) return;
      const W = D.RANCH.work[s.k]; if (!W) return;
      const r = a.ranch = a.ranch || {}, t = now();
      if (!r[s.k]) {
        if (!cd(a, 'rbarn', 1200) || !spend(a, 5)) return;
        r[s.k] = t + W.sec * 1000; markMe(a);
        return toast(a, `${W.feed}แล้ว อีก ${W.sec} วิ กลับมา${W.got}ได้`, s.icon);
      }
      if (t < r[s.k]) return toast(a, `ยังไม่พร้อม อีก ${Math.ceil((r[s.k] - t) / 1000)} วิ`, '⏳', false);
      if (!cd(a, 'rbarn', 1200)) return;
      const it = D.ITEMS[W.item], n = W.n + Math.min(3, Math.floor((lvl(a) - 1) / 4));   // +1 per 4 levels, at most +3 (5 ธ.ค.)
      addItem(a, W.item, n); r[s.k] = 0; addXp(a, 1, 'rancher'); stat(a, 'ranch', n); quest(a, 'job_rancher'); markMe(a);
      const ex = W.extra && D.ITEMS[W.extra[0]]; if (ex) addItem(a, W.extra[0], W.extra[1]);
      return toast(a, `${W.got}ได้ ${it.icon}${it.name} x${n}${ex ? ` + ${ex.icon}${ex.name} x${W.extra[1]}` : ''} · เอาไปขายที่ตลาดกลาง ให้เชฟซื้อไปทำอาหาร`, s.icon);
    },
    'sdesk.sit': (a, m, s) => {
      const id = a.enrolled; if (!id || !D.LICENSES[id]) return toast(a, 'ต้องลงทะเบียนเรียนที่เคาน์เตอร์มหาวิทยาลัยก่อน', '🎓', false);
      if (desks[s.idx] && desks[s.idx] !== a) return toast(a, 'โต๊ะนี้มีคนนั่งแล้ว', '📖', false);
      if (a.desk !== s.idx) { standUp(a); desks[s.idx] = a; a.desk = s.idx; a.pose = 'study'; place(a, s.x, s.y); sendRoster(); markMe(a); }
      return send(a, { t: 'study', op: 'in', i: s.idx });
    },
    'dealer.renew': (a, m, s) => toast(a, 'ใบขับขี่ใช้ได้ตลอดชีพแล้ว ไม่ต้องต่ออายุ 🪪', '🪪', false),
    'school.claim': (a, m, s) => {   // 🎓 diplomas from before courses gave EXP: pick it up once
      if (a.career === 'none') return toast(a, 'สมัครงานก่อน แล้วค่อยมารับ EXP นะ', '🎓', false);
      const n = UNI.claim(a, D.LICENSES); if (!n) return; a.sd = true;
      return toast(a, `รับ EXP จากวุฒิที่เรียนไว้แล้ว · ${uniXp(a, n)}`, '🎓');
    },
    'school.learn': (a, m, s) => {
      const l = D.LICENSES[m.lic]; if (!l || l.classes || l.test || l.where !== 'school') return;
      if (a.licenses.includes(m.lic)) return toast(a, 'คุณมีใบนี้แล้ว', 'ℹ️', false);
      if (l.need && !a.licenses.includes(l.need)) return toast(a, `ต้องจบ${D.LICENSES[l.need].name}ก่อน`, '🎓', false);
      if (!pay(a, l.price)) return;
      a.licenses = [...a.licenses, m.lic]; markMe(a);
      UNI.paid(a, m.lic); return toast(a, `ได้รับ ${l.name} แล้ว! · ${uniXp(a, UNI.gradXp(m.lic, D.LICENSES))}`, '🎓');
    },
    'police.dog': (a, m, s) => {
      if (!need(a, 'police')) return;
      if (a.dogq) return toast(a, 'คุณมีเคสหมาหายอยู่แล้ว', 'ℹ️', false);
      if (deskShut(a, 'police')) return;
      if ((a.dogNext || 0) > now()) return toast(a, `ยังไม่มีเคสใหม่ รออีก ${Math.ceil((a.dogNext - now()) / 1000)} วินาที`, '⏳', false);
      if (areaId(a) !== 'town' && !D.roomAt(a.x, a.y)) return;
      const out = D.roomAt(a.x, a.y)?.outside, from = out ? { x: out.x, y: out.y } : a, sp = dogSpot({ x: from.x, y: from.y, area: 'town' });
      if (!sp) return toast(a, 'ยังไม่มีเคสหมาหายในตอนนี้ ลองใหม่อีกครั้ง', 'ℹ️', false);
      if (!spend(a, D.DOGQ.energy)) return;
      const limit = Math.round(Math.max(150, Math.min(420, sp[2] / SPEED * 2.5 + 75)) * 1000), t = now();
      const bl = D.BUILDINGS.filter(b => b.label && (!b.area || b.area === 'town')).map(b => [b, Math.hypot(b.x + b.w / 2 - sp[0], b.y + b.h - sp[1])]).sort((p, q) => p[1] - q[1])[0];
      const jit = () => rnd(-6, 6);
      a.dogq = { dog: pick(D.DOGQ.dogs), name: pick(D.DOGQ.names), owner: pick(D.DOGQ.owners), x: sp[0] + .5, y: sp[1] + .5, t0: t, limit, until: t + limit, wm: sp[2] / SPEED / 60,
        hint: bl && bl[1] < 14 ? `ใกล้ ${bl[0].label}` : (D.areaAt(sp[0], sp[1])?.name || 'ในเมือง'), hc: [Math.round(sp[0] + jit()), Math.round(sp[1] + jit()), 12] };
      markMe(a); return toast(a, `🐕 ${a.dogq.owner}แจ้งว่า "น้อง${a.dogq.name}" หายไป! ตามหาให้เจอภายใน ${Math.round(limit / 60000 * 10) / 10} นาที`, '🐕');
    },
    'police.thief': (a, m, s) => {                 // a thief was seen somewhere in town: drive out and catch him (red name, red dot on the map)
      if (!need(a, 'police')) return;
      if (a.dogq) return toast(a, 'คุณมีเคสค้างอยู่แล้ว ทำให้จบก่อน', 'ℹ️', false);
      if (deskShut(a, 'police')) return;
      if ((a.thiefNext || 0) > now() && !godNoCd(a)) return toast(a, `ยังไม่มีแจ้งเหตุใหม่ รออีก ${Math.ceil((a.thiefNext - now()) / 1000)} วินาที`, '⏳', false);
      const out = D.roomAt(a.x, a.y)?.outside, from = out ? { x: out.x, y: out.y } : a, sp = dogSpot({ x: from.x, y: from.y, area: 'town' });
      if (!sp) return toast(a, 'ยังไม่มีแจ้งเหตุ ลองใหม่อีกครั้ง', 'ℹ️', false);
      if (!spend(a, D.THIEFQ.energy)) return;
      const limit = Math.round(Math.max(150, Math.min(360, sp[2] / SPEED * 2 + 60)) * 1000), t = now();
      const stole = pick(D.THIEFQ.stole);
      a.dogq = { kind: 'thief', dog: '', name: pick(D.THIEFQ.names), owner: `เจ้าของ${stole}`, stole, x: sp[0] + .5, y: sp[1] + .5, t0: t, limit, until: t + limit, wm: sp[2] / SPEED / 60, hint: D.areaAt(sp[0], sp[1])?.name || 'ในเมือง', hc: null };
      markMe(a); return toast(a, `🚨 แจ้งเหตุ! โจร "${a.dogq.name}" ฉก${a.dogq.stole}แล้วหนี · ดูจุดแดงบนมินิแมพ มันจะวิ่งหนี รอจังหวะที่หอบแล้วเข้าไปจับ ภายใน ${Math.round(limit / 6000) / 10} นาที`, '🚨');
    },
    'police.dogquit': (a, m, s) => { if (a.dogq) { if (a.dogq.kind === 'thief') a.thiefNext = now() + D.THIEFQ.next; else a.dogNext = now() + D.DOGQ.next; a.dogq = null; markMe(a); toast(a, 'ยกเลิกเคสหมาหายแล้ว', 'ℹ️', false); } return; },
  };
};
