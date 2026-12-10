// 🔍 Sherlock look: each suspect carries a trace of where they really were. Innocents' trace fits their alibi;
// the culprit's trace points somewhere else, so a sharp eye catches the lie without the CCTV clue.
const SIGNS = {
  'ร้านอาหาร': '🍛 แขนเสื้อมีคราบแกงเขียวหวาน', 'ธนาคาร': '🧾 ในกระเป๋าเสื้อมีสลิปฝากเงินยับๆ', 'ตลาดกลาง': '🥬 รองเท้ามีเศษผักกับดินโคลนตลาด',
  'โรงเรียน': '✏️ นิ้วเปื้อนผงชอล์กสีขาว', 'ร้านสะดวกซื้อ': '🥤 ถือแก้วน้ำแข็งไสยังไม่ละลาย', 'สมาคมประมง': '🐟 ตัวมีกลิ่นคาวปลาแรงมาก',
  'วัด': '🕯️ มือมีคราบน้ำตาเทียนกับกลิ่นธูป', 'สวนสนุก': '🎟️ ในกระเป๋ามีตั๋วเครื่องเล่นฉีกครึ่ง', 'ร้านตัดผม': '💈 คอเสื้อมีเศษผมเพิ่งตัดใหม่', 'โรงพยาบาล': '🩹 มีกลิ่นแอลกอฮอล์ล้างแผลติดตัว',
};
// where the trace really comes from: the alibi for an innocent; for the culprit, a place nobody named (falls back to any other)
function signPlace(sus, i, ci, rnd = Math.random) {
  const q = sus[i]; if (i !== ci) return q.place;
  const named = new Set(sus.map(s => s.place)), all = Object.keys(SIGNS).filter(p => p !== q.place);
  const free = all.filter(p => !named.has(p)), pool = free.length ? free : all;
  return pool[Math.floor(rnd() * pool.length)];
}
const signFor = (sus, i, ci, rnd) => SIGNS[signPlace(sus, i, ci, rnd)];
const BONUS = .2;   // 🎩 named the culprit without the CCTV clue
const eyeBonus = clues => !clues.some(q => q.k === 'cctv' && q.found);
module.exports = { SIGNS, signPlace, signFor, BONUS, eyeBonus };
