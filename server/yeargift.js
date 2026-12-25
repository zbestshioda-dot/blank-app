'use strict';
// 🎁 the year-end gift (25 Dec 2026, user ask): one letter for everyone who comes in before the new year, with three characters inside: pick ONE, for good.
// The letter carries gift: { pick: [ids], end }; claiming needs the one picked (m.pick) and is over at midnight of 31 Dec. The window = public/pickgift.js.
// saved per player: yg = 1 (the letter was sent). Once claimed the letter says { outfit } like any other present.
const END = Date.parse('2027-01-01T00:00:00+07:00'), PICKS = ['mnew', 'ajdang', 'jhong'];
const due = (a, t) => !a.yg && t < END && !!a.login && a.login !== '__meta';
const gift = () => ({ pick: [...PICKS], end: END });
const text = n => `🎁 ถึง ${n}\n\nก่อนปีเก่าจะผ่านไป เมืองมีของขวัญให้คุณเลือกเอง\n\nพี่เอ็มเอนิว อาจารย์แดง หรือ เจ๊หงส์ เลือกได้คนเดียว แล้วแปลงร่างเป็นคนนั้นได้ตลอดไป\n\nรับได้ถึงเที่ยงคืนวันที่ 31 ธันวาคมนี้\n\nสวัสดีปีใหม่ล่วงหน้า\nเมือง Lifetown`;
// what a claim gives: { outfit } or { why } = the words the player reads
function claim(g, pick, t) {
  if (t >= g.end) return { why: 'หมดเวลารับของขวัญสิ้นปีแล้ว' };
  if (pick === undefined) return { old: 1, why: 'หน้าเกมนี้เป็นรุ่นเก่า กำลังโหลดใหม่ให้ แล้วเปิดจดหมายอีกครั้งนะ' };   // a page opened before 25 Dec has no window to pick in: it loads itself again
  if (typeof pick !== 'string' || !g.pick.includes(pick)) return { why: 'เปิดจดหมายแล้วเลือกตัวละครก่อนนะ' };
  return { outfit: pick };
}
module.exports = { END, PICKS, due, gift, text, claim };
