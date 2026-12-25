'use strict';
// 👔 applying, resigning, monkhood: what runs in town. Rules = the files required here. Moved out of index.js (how it is joined: server/cmd.js `join`);
// a value index.js replaces is read and written as `town.name`, so is what a part further down the list in index.js gives.
const D = require('./data'), GR = require('./gear'), MONK = require('./monk'), NBM = require('./newbie'), UNI = require('./uni');
module.exports = town => {
const {
  addXp, feed, godNoCd, hasLic, markMe, money, nbEv, now, nxEv, orders, standUp, toast,
} = town;

// ------------------------------------------------------------------ careers
function jobCooldown(a) {
  if (godNoCd(a)) return 0;
  const t = now(), recent = (a.jobChanges || []).filter(x => t - x < 86400e3);
  if (!recent.length) return 0;
  const mins = D.JOB_COOLDOWN_MIN[Math.min(recent.length, D.JOB_COOLDOWN_MIN.length - 1)];
  return Math.max(0, Math.max(...recent) + mins * 60000 - t);
}
// riders get a company delivery bike for free; it goes back to the rider hub when they change job
function riderBikeGive(a) {
  if ((a.vehicles || []).includes('delivery')) return;
  a.vehicles = [...(a.vehicles || []), 'delivery']; a.riderBike = 1;
  toast(a, '🛵 ศูนย์ไรเดอร์ให้ยืม "มอไซค์ส่งอาหาร" ฟรี 1 คัน! กดปุ่ม 🛵 เพื่อขี่ · ถ้าเปลี่ยนอาชีพ บริษัทจะยึดรถคืน', '🛵');
}
function riderBikeTake(a) {
  if (!a.riderBike) return;
  a.riderBike = 0; a.vehicles = (a.vehicles || []).filter(x => x !== 'delivery'); if (a.ride === 'delivery') a.ride = '';
  toast(a, '🛵 ศูนย์ไรเดอร์ยึดรถมอไซค์ส่งอาหารคืนแล้ว (เพราะเปลี่ยนอาชีพ)', '🛵', false);
}
function policeCarGive(a) {
  if ((a.vehicles || []).includes('police')) return;
  a.vehicles = [...(a.vehicles || []), 'police']; a.policeCar = 1;
  toast(a, '🚓 สถานีตำรวจให้ยืม "รถสายตรวจ" ฟรี 1 คัน! กดปุ่มรถเพื่อขับ · ถ้าเปลี่ยนอาชีพ สถานีจะยึดรถคืน', '🚓');
}
function policeCarTake(a) {
  if (!a.policeCar) return;
  a.policeCar = 0; a.vehicles = (a.vehicles || []).filter(x => x !== 'police'); if (a.ride === 'police') a.ride = '';
  toast(a, '🚓 สถานีตำรวจยึดรถสายตรวจคืนแล้ว (เพราะเปลี่ยนอาชีพ)', '🚓', false);
}
const JOB_TIPS = {
    office: 'เข้างาน 08:00 (สายได้ไม่เกิน 08:15) นั่งที่โต๊ะทำงานว่างตัวไหนก็ได้ ได้ค่าแรงตามชั่วโมงที่นั่ง เลิก 17:00',
    merchant: 'ประมูลสินค้าที่โรงประมูล เดาราคาแข่งกับคู่แข่ง ซื้อได้ต่ำกว่ามูลค่าจริง = กำไร',
    doctor: 'คุยกับหมอแพรที่โรงพยาบาล กด เข้ากะ ตรวจคนไข้ 90 วินาที · หรือไปที่ ICU ในโรงพยาบาล รับเคสฉุกเฉิน (กู้ชีพ ผ่าตัด ห้ามเลือด ฯลฯ ลงมือทำในห้องจริง) ได้ค่ารักษาทุกเคส + เดินไปที่เตียงคนไข้ วินิจฉัยจากอาการแล้วรักษา',
    monk: 'ตื่นเช้ามาออกบิณฑบาต (กดที่หน้าโบสถ์ช่วง 05:00–10:00) แล้วฉันเช้าก่อนเที่ยงนะ',
    bartender: 'ไปที่บาร์ชิลล์ราตรี (เปิดตลอดวัน) กดที่เคาน์เตอร์บาร์ แล้วเล่น "ผสมเครื่องดื่มตามออเดอร์" · ลูกค้าที่สั่งเครื่องดื่มตอนคุณอยู่ในบาร์จะทิปให้',
    cashier: 'ไปที่ร้านสะดวกซื้อสาขาไหนก็ได้ เปิดหน้าร้านแล้วกด "เข้ากะแคชเชียร์" คิดเงินทอนให้ลูกค้าให้ถูก · รับภารกิจกับพี่แนนในร้านสาขาถนนเหนือ',
    chef: 'คุยกับเชฟหมีที่ครัวใหญ่ กด เข้ากะ ทำอาหารให้ลูกค้า 90 วินาที · หรือซื้อวัตถุดิบที่ตู้กับข้าว แล้วทำอาหารตามสูตร ขายจานที่ทำได้ที่ตลาด (เชฟได้ราคาดีกว่า) · คุยกับเชฟหมีเพื่อรับภารกิจเชฟ',
    rider: 'เปิดแอพไรเดอร์ในมือถือ 📱 รับออเดอร์ ไปรับอาหารที่ร้านอาหาร แล้วไปส่งลูกค้า',
    police: 'คุยกับผู้กองเอกที่สถานีตำรวจ กด เข้ากะ เฝ้าด่านตรวจ 90 วินาที · หรือรับเคสหมาหาย เคสตามจับโจร เล่นจับผิดภาพหาโจร และซ้อมยิงเป้า · ได้รถสายตรวจขับฟรี',
    templeboy: 'คุยกับพี่ตุ๋ยหน้าประตูวัด รับภารกิจช่วยงานวัด หรือเล่นเกม 🧹 กวาดลานวัด ได้เงินทันที', undertaker: 'คุยกับลุงสัปหน้าประตูวัดเพื่อรับงานพิธี', mechanic: 'คุยกับช่างเปี๊ยกหน้าโชว์รูมรถ กด เข้ากะ ซ่อมรถให้ลูกค้า 90 วินาที · หรือรับงานซ่อมรถทั่วเมือง หรือเล่นเกม 🛠️ ซ่อมรถด่วน ได้เงินทันที',
    teacher: 'ไปที่มหาวิทยาลัย ยืนข้างโต๊ะคนที่กำลังนั่งเรียนแล้วกด "สอน" ได้ค่าสอนทันที · ไม่มีใครเรียนอยู่ก็เล่นเกม 📝 ตรวจการบ้าน ได้เงินทันที · รับภารกิจได้จากแอพงานในมือถือ',
    detective: 'คุยกับผู้กองเดชในหอสมุดเมือง รับคดีค้นหาของหายและไขปริศนา', thug: 'คุยกับเสี่ยเสือในตลาด รับงานนักเลง (ใจดีๆ นะ) หรือเล่นเกม 💪 งัดข้อ ได้เงินทันที', photographer: 'คุยกับพี่โฟกัสที่จัตุรัส รับงานถ่ายภาพ', courier: 'คุยกับพี่ด่วนหน้าคลังสินค้า รับพัสดุไปส่ง หรือเล่นเกม 📦 เรียงกล่อง ได้เงินทันที',
    beggar: 'กดปุ่ม 🥣 เพื่อนั่งขอทานตรงไหนก็ได้ ที่คนพลุกพล่านได้เงินบ่อยกว่า',
    brahmin: 'ตอนนี้คุณมองเห็นผีเร่ร่อนแล้ว 👻 เดินไปคุยแล้วเอาของที่ผีอยากได้ไปให้ ได้เงิน · ตกปลาได้ปลาหายากง่ายขึ้น',
    shaman: 'ตอนนี้คุณมองเห็นผีเร่ร่อนแล้ว 👻 ทำตามที่ผีขอได้เงินมากกว่าพราหมณ์ · ขายปลาแพงขึ้น · ระวังอย่าเข้าใกล้พระ ความดีจะลด',
};
const jobTip = a => a.career === 'rider' && !hasLic(a, 'driving') ? 'เริ่มจากสอบใบขับขี่ที่โชว์รูมรถ (3 ข้อ ใช้ได้ตลอดชีพ) แล้วเปิดแอพไรเดอร์ในมือถือ 📱 รับออเดอร์' : JOB_TIPS[a.career] || '';
function apply(a, career) {
  const c = D.CAREERS[career]; if (!c || career === 'none') return;
  if (a.career === career) return toast(a, `คุณเป็น${c.name}อยู่แล้ว`, 'ℹ️', false);
  for (const l of c.need || []) if (!hasLic(a, l)) return toast(a, `ต้องมี${D.LICENSES[l].name}ก่อน`, '🎓', false);
  if (!GR.hasTool(a, career)) { const T = GR.TYPES[career]; return toast(a, `ต้องมี ${T.icon}${T.name} ก่อนถึงจะทำงาน${c.name}ได้ · ซื้อที่ 🛠️ ร้านอุปกรณ์ (${money(T.price)}) เปิดดูใน "อุปกรณ์อาชีพอื่น"`, '🛠️', false); }
  const wait = jobCooldown(a);
  if (wait > 0) return toast(a, `เพิ่งเปลี่ยนงานไป ต้องรออีก ${Math.ceil(wait / 60000)} นาทีถึงจะสมัครงานใหม่ได้`, '⏳', false);
  if (a.career === 'office') a.office = null;   // quitting keeps the office level (being fired still resets it)
  if (a.career !== 'none' || (a.jobChanges || []).length) a.jobChanges = [...(a.jobChanges || []).filter(x => now() - x < 86400e3), now()];
  else a.jobChanges = [now() - 86400e3 + 1000];             // the very first job does not count against you
  if (a.career === 'rider' && career !== 'rider') riderBikeTake(a);
  if (a.career === 'police' && career !== 'police') policeCarTake(a);
  monkLeave(a, career); if (career === 'monk') a.monkAt = now();
  standUp(a); a.career = career; a.cast = null; nbEv(a, 'tool'); nbEv(a, 'job'); NBM.mark(a, 'job', now()); nxEv(a, 'hired');
  if (career === 'rider') riderBikeGive(a);
  if (career === 'police') policeCarGive(a);
  markMe(a); town.sendRoster();
  feed(`💼 ${a.name} ได้งานเป็น${c.name}`);
  toast(a, `ยินดีด้วย! ได้งานเป็น ${c.icon} ${c.name} · ${jobTip(a)}`, c.icon);
  { const n = UNI.take(a); if (n) { addXp(a, n); toast(a, `🎓 EXP ที่เรียนเก็บไว้ +${n} เข้าอาชีพ${c.name}แล้ว`, '🎓'); } }
}
// 🙏 ลาสิกขา: 3 game days in robes → the permanent <ทิด> title + จิตใจสงบ (hunger drops 10% slower)
function monkLeave(a, to) {
  if (a.career !== 'monk' || to === 'monk') return;
  const d = MONK.days(a, now(), D.DAY_MS); a.monkAt = 0; a.monkFull = '';   // save-ok: only the robe counter resets
  if (a.tid) return toast(a, 'ลาสิกขาแล้ว 🙏 ขออนุโมทนาบุญ', '🙏');
  if (d < MONK.MIN_DAYS) return toast(a, `ลาสิกขาแล้ว · บวชไป ${d.toFixed(1)} วัน (ต้องครบ ${MONK.MIN_DAYS} วันในเกมถึงได้ฉายา "ทิด")`, '🙏', false);
  a.tid = 1; feed(`🙏 ${a.name} ลาสิกขาแล้ว ได้ฉายา "ทิด"`);
  toast(a, '🙏 ลาสิกขาครบ 3 วัน! ได้ฉายาถาวร "ทิด" + สกิล 🧘 จิตใจสงบ (หิวช้าลง 10%) · ตั้งฉายาได้ที่โปรไฟล์', '🙏');
}
function resign(a) {
  if (a.career === 'none') return;
  const c = D.CAREERS[a.career];
  if (a.career === 'office') a.office = null;   // quitting keeps the office level (being fired still resets it)
  if (a.career === 'rider') riderBikeTake(a);
  if (a.career === 'police') policeCarTake(a);
  monkLeave(a, 'none');
  standUp(a); a.career = 'none'; a.cast = null; markMe(a); town.sendRoster();
  for (const o of orders.values()) if (o.rider === a) { o.state = 'open'; o.rider = null; o.riderName = ''; }
  toast(a, `ลาออกจากงาน${c.name}แล้ว`, '📦');
}

return {
  apply, jobCooldown, jobTip, resign,
};
};
