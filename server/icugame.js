'use strict';
// 🏥 ICU hands-on steps: CPR on the beat / stop the scalpel in the green zone (client game in public/icu.js)
// 25 Dec: every treatment has one: cut / stitch, 🩻 find the crack in three films, draw the right dose (hold, let go), press steadily on the wound
const KIND = { '💓': 'cpr', '🔪': 'surg', '🧵': 'surg', '🩻': 'xray', '💉': 'dose', '💧': 'dose', '🫁': 'dose', '🧴': 'dose', '🩹': 'hold', '🦴': 'hold' };
const PASS = .5;   // at least half right: the step is done at once; less: the doctor finishes it by standing (slower)
// which bed step is played as a game (null = just stand and work)
function kindFor(step) { return step && step.k === 'work' && (step.bed || step.icon === '🩻') ? KIND[step.icon] || null : null; }
// the game sent to the client; harder with the doctor's level (1..)
function make(kind, lv, who) {
  const l = Math.max(1, Math.min(10, lv | 0));
  if (kind === 'cpr') return { kind, who, cpr: { bpm: Math.min(120, 96 + l * 2), n: 12 } };
  if (kind === 'xray') return { kind, who, spots: [0, 1, 2].map(() => [+(.16 + Math.random() * .68).toFixed(3), Math.random() < .5 ? 0 : 1]) };   // [how far along, which bone]
  if (kind === 'hold') return { kind, who, secs: 6, zone: [.5, +(.76 - l * .008).toFixed(3)] };
  if (kind === 'dose') { const z = [0, 1, 2].map(() => { const c = .42 + Math.random() * .42, w = .15 - l * .004; return [+(c - w / 2).toFixed(3), +(c + w / 2).toFixed(3)]; }); return { kind, who, zones: z, speeds: z.map((_, i) => +(.42 + i * .1 + l * .015).toFixed(3)) }; }
  const zones = [], speeds = [];
  for (let i = 0; i < 4; i++) { const w = Math.max(.1, .26 - i * .04 - l * .006), c = .2 + Math.random() * .6; zones.push([+Math.max(0, c - w / 2).toFixed(3), +Math.min(1, c + w / 2).toFixed(3)]); speeds.push(+(.8 + i * .2 + l * .03).toFixed(2)); }
  return { kind, who, zones, speeds };
}
// score 0..1 from what the client sent (each value checked, junk counts as a miss)
function judge(g, p) {
  if (!g || !p) return 0;
  if (g.kind === 'cpr') { const off = Array.isArray(p.off) ? p.off.slice(0, g.cpr.n) : []; return off.filter(o => Number.isFinite(o) && Math.abs(o) <= 140).length / g.cpr.n; }
  if (g.kind === 'xray') { const at = Array.isArray(p.at) ? p.at : []; return g.spots.filter((s, i) => Array.isArray(at[i]) && Math.abs(at[i][0] - s[0]) <= .08 && at[i][1] === s[1]).length / g.spots.length; }
  if (g.kind === 'hold') return Number.isFinite(p.in) ? Math.max(0, Math.min(1, p.in)) : 0;   // the share of the time in the green
  const pos = Array.isArray(p.pos) ? p.pos.slice(0, g.zones.length) : [];
  return pos.filter((q, i) => Number.isFinite(q) && q >= g.zones[i][0] && q <= g.zones[i][1]).length / g.zones.length;
}
// 🚨 the emergency cases: [title, icon, story, steps, patients that fit it]; steps at spots in the hospital, 'bed' = the ICU bed
const CASES = [
  ['หัวใจหยุดเต้น!', '💓', 'คนไข้หมดสติ ชีพจรหาย ต้องกู้ชีพด่วน', [['go', 'cab', 'หยิบเครื่องกระตุกหัวใจ (AED) ที่ตู้ยา'], ['work', 'bed', 12, '💓', 'ปั๊มหัวใจและช็อกไฟฟ้าจนชีพจรกลับมา'], ['go', 'fridge', 'หยิบยาอะดรีนาลีนจากตู้เย็นยา'], ['work', 'bed', 5, '💉', 'ฉีดยาและเฝ้าดูสัญญาณชีพ']], ['คุณสมชาย', 'คุณยายทองคำ', 'ช่างไฟ (ไฟดูด)']],
  ['ไส้ติ่งแตก', '🔪', 'คนไข้ปวดท้องขวาล่างรุนแรง ต้องผ่าตัดทันที', [['go', 'cab', 'เตรียมชุดเครื่องมือผ่าตัด'], ['work', 'fridge', 4, '🧼', 'ล้างมือ ใส่ถุงมือและชุดผ่าตัด'], ['work', 'bed', 14, '🔪', 'ผ่าตัดไส้ติ่ง'], ['work', 'bed', 6, '🧵', 'เย็บแผล'], ['go', 'desk', 'ส่งรายงานผ่าตัดให้พยาบาล']], ['ลุงเหม', 'พี่ก้อง', 'ป้าบุญมี']],
  ['หอบหืดกำเริบ', '🫁', 'เด็กหายใจไม่ออก ริมฝีปากเริ่มเขียว', [['go', 'fridge', 'หยิบยาพ่นขยายหลอดลม'], ['go', 'iv', 'เข็นถังออกซิเจนมา'], ['work', 'bed', 9, '🫁', 'ให้ออกซิเจนและพ่นยา']], ['น้องปิ่น', 'น้องต้นกล้า']],
  ['กระดูกขาหัก', '🦴', 'คนงานตกนั่งร้าน ขาผิดรูป', [['work', 'xray', 6, '🩻', 'เอกซเรย์ดูแนวกระดูก'], ['go', 'cab', 'หยิบเฝือกและผ้าพัน'], ['work', 'bed', 10, '🦴', 'จัดกระดูกและใส่เฝือก']], ['ช่างไฟ', 'ช่างปูนเดช']],
  ['เสียเลือดมาก', '🩸', 'อุบัติเหตุรถชน เลือดออกไม่หยุด', [['work', 'bed', 6, '🩹', 'กดห้ามเลือด'], ['go', 'fridge', 'หยิบถุงเลือดกรุ๊ปโอ'], ['go', 'iv', 'เตรียมเสาน้ำเกลือ'], ['work', 'bed', 8, '💉', 'ให้เลือดและน้ำเกลือ']], ['พี่ก้อง (ถูกรถชน)', 'หนุ่มนักวิ่ง']],
  ['แพ้อาหารรุนแรง', '⚠️', 'คนไข้กินกุ้งแล้วหน้าบวม หายใจลำบาก', [['go', 'fridge', 'หยิบยาฉีดแก้แพ้'], ['work', 'bed', 5, '💉', 'ฉีดยาแก้แพ้'], ['work', 'monitor', 6, '📈', 'เฝ้าดูชีพจรและความดัน']], ['ป้าบุญมี', 'คุณสมชาย']],
  ['ไข้เลือดออกช็อก', '🦟', 'เด็กไข้สูงหลายวัน ความดันตก', [['work', 'desk', 4, '📋', 'อ่านประวัติและผลเลือด'], ['go', 'iv', 'เตรียมน้ำเกลือ'], ['work', 'bed', 10, '💧', 'ให้สารน้ำทางหลอดเลือด'], ['work', 'monitor', 5, '📈', 'เช็กความดันจนคงที่']], ['น้องปิ่น', 'น้องต้นกล้า']],
  ['ถูกของมีคมบาด', '🩹', 'แผลลึกที่แขน ต้องเย็บด่วน', [['go', 'cab', 'หยิบชุดเย็บแผล'], ['work', 'bed', 5, '🧴', 'ล้างแผลและฉีดยาชา'], ['work', 'bed', 8, '🧵', 'เย็บแผล']], ['พ่อครัวตู่', 'ลุงเหม']],
];
// who lies in the bed: someone the case can really happen to (22 Dec: a grandmother with a child's asthma)
const patient = (c, pick) => pick(c[4]);
module.exports = { kindFor, make, judge, PASS, CASES, patient };
