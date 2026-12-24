'use strict';
// 🤐 ตาเฉย has not said a word for 30 years. For each player he stays silent (gestures, notes on paper) until that player has heard his first words:
// his own story's chapter 'เสียงแรกในรอบ 30 ปี', or the main story's chapter 'เสียงของคนขับ', whichever comes first (or they are a couple).
const VOICE = 'เสียงแรกในรอบ 30 ปี', DRIVER = 'เสียงของคนขับ';
const GEST = ['(พยักหน้าช้า ๆ)', '(โบกมือเบา ๆ)', '(มองผิวน้ำเงียบ ๆ)', '(ยิ้มมุมปาก)', '(ดูนาฬิกาที่หยุดเดิน)'];
const SAY = ['...ลมเย็นดีนะ', '...กินข้าวหรือยัง', '...น้ำนิ่งดีวันนี้', '...ขอบใจที่แวะมา'];
// st = this player's place in his story { ch }, ms = in the main story { ch, end }, chs / msCh = the chapters, mate = they are a couple
function mute(st, ms, chs, msCh, mate) {
  if (mate || (st?.ch || 0) > chs.findIndex(c => c.t === VOICE)) return false;
  return !(ms && (ms.end || (ms.ch || 0) > msCh.findIndex(c => c.t === DRIVER)));
}
module.exports = { VOICE, DRIVER, GEST, SAY, mute };
