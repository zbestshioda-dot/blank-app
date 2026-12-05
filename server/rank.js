'use strict';
// 🎖️ career ranks + base salary: every career climbs 6 ranks by job level; the base salary is paid once a Thai day, on the first work of the day
const RANKS = [[1, 'ฝึกหัด', 50], [5, 'ประจำ', 100], [10, 'ชำนาญการ', 180], [20, 'อาวุโส', 300], [30, 'หัวหน้า', 450], [40, 'ปรมาจารย์', 700]];   // [from level, title, salary LC/day]
const NO_SALARY = new Set(['none', 'beggar', 'monk']);   // the beggar must stay poor, the monk lives on alms
// each career's own rank names (rank 1..6)
const TITLES = {
  brahmin: ['พราหมณ์ฝึกหัด', 'พราหมณ์ประจำเทวาลัย', 'พราหมณ์ผู้ประกอบพิธี', 'พราหมณ์อาวุโส', 'หัวหน้าพราหมณ์', 'พระมหาราชครู'],
  shaman: ['หมอผีฝึกหัด', 'หมอผีประจำหมู่บ้าน', 'หมอผีมือขลัง', 'อาจารย์หมอผี', 'เจ้าสำนักหมอผี', 'ปรมาจารย์ไสยเวท'],
  office: ['เด็กฝึกงาน', 'พนักงานประจำ', 'เจ้าหน้าที่อาวุโส', 'หัวหน้าแผนก', 'ผู้จัดการฝ่าย', 'ผู้บริหารระดับสูง'],
  merchant: ['พ่อค้าหาบเร่', 'พ่อค้าแผงลอย', 'เจ้าของร้าน', 'พ่อค้าส่ง', 'เถ้าแก่', 'เจ้าสัว'],
  doctor: ['นักศึกษาแพทย์', 'แพทย์ใช้ทุน', 'แพทย์ประจำบ้าน', 'แพทย์เฉพาะทาง', 'หัวหน้าแผนก', 'ผู้อำนวยการโรงพยาบาล'],
  police: ['พลตำรวจ', 'สิบตำรวจ', 'ร้อยตำรวจ', 'ผู้กอง', 'สารวัตร', 'ผู้การ'],
  beggar: ['ขอทานหน้าใหม่', 'ขอทานประจำซอย', 'ขอทานมืออาชีพ', 'เจ้าถิ่นขอทาน', 'หัวหน้าแก๊งขอทาน', 'ราชาขอทาน'],
  monk: ['พระนวกะ', 'พระอันดับ', 'พระมหา', 'พระครู', 'เจ้าอาวาส', 'หลวงพ่อ'],
  cashier: ['พนักงานพาร์ทไทม์', 'แคชเชียร์', 'แคชเชียร์อาวุโส', 'หัวหน้ากะ', 'ผู้จัดการสาขา', 'ผู้จัดการเขต'],
  templeboy: ['เด็กวัดหน้าใหม่', 'เด็กวัดประจำ', 'ลูกศิษย์วัด', 'ลูกศิษย์คนโปรด', 'หัวหน้าเด็กวัด', 'ศิษย์เอกแห่งวัด'],
  undertaker: ['สัปเหร่อฝึกหัด', 'สัปเหร่อประจำวัด', 'สัปเหร่อใจกล้า', 'สัปเหร่ออาวุโส', 'หัวหน้าสัปเหร่อ', 'ผู้ส่งวิญญาณ'],
  mechanic: ['เด็กอู่', 'ช่างผู้ช่วย', 'ช่างประจำอู่', 'ช่างใหญ่', 'หัวหน้าช่าง', 'เจ้าของอู่'],
  thug: ['เด็กแว้น', 'นักเลงหน้าใหม่', 'นักเลงประจำตลาด', 'ลูกพี่', 'เสี่ยใหญ่', 'เจ้าพ่อ'],
  photographer: ['ผู้ช่วยตากล้อง', 'ตากล้องมือใหม่', 'ช่างภาพประจำสตูดิโอ', 'ช่างภาพมืออาชีพ', 'หัวหน้าช่างภาพ', 'ปรมาจารย์ชัตเตอร์'],
  detective: ['ผู้ช่วยนักสืบ', 'นักสืบฝึกหัด', 'นักสืบตาไว', 'นักสืบอาวุโส', 'หัวหน้านักสืบ', 'ยอดนักสืบแห่งเมือง'],
  courier: ['พนักงานส่งของฝึกหัด', 'พนักงานส่งของ', 'พนักงานส่งของดีเด่น', 'หัวหน้าสายส่ง', 'ผู้จัดการคลัง', 'ตำนานส่งไว'],
  chef: ['ลูกมือ', 'พ่อครัว', 'เชฟประจำครัว', 'ซูเชฟ', 'หัวหน้าเชฟ', 'เชฟมิชลิน'],
  bartender: ['ผู้ช่วยบาร์', 'บาร์เทนเดอร์', 'มือเชคเกอร์', 'บาร์เทนเดอร์อาวุโส', 'หัวหน้าบาร์', 'เจ้าแห่งค็อกเทล'],
  teacher: ['ผู้ช่วยสอน', 'อาจารย์', 'ผู้ช่วยศาสตราจารย์', 'รองศาสตราจารย์', 'ศาสตราจารย์', 'อธิการบดี'],
  rancher: ['คนงานฟาร์ม', 'คนเลี้ยงสัตว์', 'คนเลี้ยงสัตว์มือดี', 'หัวหน้าคอก', 'ผู้จัดการฟาร์ม', 'เจ้าของฟาร์ม'],
  rider: ['ไรเดอร์มือใหม่', 'ไรเดอร์ประจำ', 'ไรเดอร์ดาวรุ่ง', 'ไรเดอร์ระดับทอง', 'หัวหน้าไรเดอร์', 'ไรเดอร์ในตำนาน'],
};
const titleOf = (career, i) => TITLES[career]?.[i] || RANKS[i][1];
const rankOf = L => { let i = 0; while (i + 1 < RANKS.length && L >= RANKS[i + 1][0]) i++; return i; };
// 🎖️ the rank held: the level only makes you eligible; each new rank needs its promotion exam passed (ok = highest rank passed)
const held = (L, ok) => Math.min(rankOf(L), ok ?? rankOf(L));
// what the career panel shows (exam = 1: the level is there, the exam is waiting)
function view(career, L, paidDay, today, ok) {
  const i = held(L, ok), r = RANKS[i], nx = RANKS[i + 1], pay = !NO_SALARY.has(career);
  return { i, t: titleOf(career, i), sal: pay ? r[2] : 0, paid: paidDay === today ? 1 : 0, exam: rankOf(L) > i ? 1 : 0, next: nx ? { L: nx[0], t: titleOf(career, i + 1), sal: pay ? nx[2] : 0 } : null };
}
// the salary due now (0 = none): first work of the day in a paid career
const salaryDue = (career, L, paidDay, today, ok) => NO_SALARY.has(career) || paidDay === today ? 0 : RANKS[held(L, ok)][2];
module.exports = { TITLES, titleOf, RANKS, NO_SALARY, rankOf, held, view, salaryDue };
