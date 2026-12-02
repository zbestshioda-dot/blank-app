'use strict';
// 💌 small moments by mail (docs/npc_bonds_plan.md): ☁️ unsigned letters (from พี่ฟ้า, one a week, 7 in all)
// and townsfolk remembering the day you arrived (7 / 30 / 100 / 365 days). Save: a.moments = { cl, clD, ann: [days] }.
const CLOUD_FROM = '☁️ ไม่ทราบผู้ส่ง', CLOUD_GAP = 7, CLOUD_START = 2;
const CLOUD = [
  'ยินดีต้อนรับนะ\nฉันรู้ว่าตอนนี้ทุกอย่างดูแปลกไปหมด\nไม่ต้องรีบจำอะไรหรอก กินข้าวให้อร่อย นอนให้พอก่อน',
  'วันนี้ฉันเห็นเธอเดินผ่านป้ายรถเมล์\nเธอหยุดมองมันนานเลยนะ\nไม่เป็นไร ป้ายนั้นไม่หนีไปไหนหรอก',
  'เคยมีคนบอกฉันว่า "จับไว้นะ อย่าปล่อย"\nฉันจับไว้จริง ๆ แล้วก็รอดมาได้\nวันนี้เธอได้จับมือใครไว้บ้างหรือยัง',
  'เมืองนี้มีกฎแปลก ๆ อยู่ข้อนึง\nชื่อไหนที่ทั้งเมืองจำได้ครบ จะมีรถมารับ\nฉันเลยเก็บบางชื่อไว้ให้ ไม่ต้องขอบใจนะ',
  'ฝนตกทีไร ฉันนึกถึงคืนนั้นทุกที\nแต่ช่วงนี้เริ่มนึกเรื่องอื่นได้บ้างแล้ว\nเช่น เธอตกปลาได้ตัวใหญ่บ้างหรือยัง',
  'ฉันยืนทักทายทุกคนที่มาถึงเมืองนี้\nแรก ๆ นึกว่ารอใครคนเดียว\nตอนนี้รู้แล้วว่ารอสองคน... อีกคนอาจกำลังอ่านจดหมายนี้อยู่',
  'ฉันไม่ได้เขียนมาบอกให้เธออยู่ หรือให้เธอไปนะ\nแค่อยากให้เธอได้ใช้ชีวิตที่นี่ก่อน แล้วค่อยเลือกเอง\nอยากรู้ว่าฉันเป็นใคร ลองถามคนแรกที่ยิ้มให้เธอในเมืองนี้\n(แนบสายไหมมาด้วย ของโปรดฉันเอง)',
];
const CLOUD_GIFT = { 6: { items: { cottoncandy: 1 } } };
const ANNIV = [
  { d: 7, money: 300, text: 'ครบหนึ่งสัปดาห์แล้วนะที่ {n} มาถึงเมืองนี้\n{who}ยังจำวันแรกได้เลย ตอนนั้นดูงง ๆ น่ารักดี\nขอให้สัปดาห์หน้าสนุกกว่าเดิมนะ' },
  { d: 30, money: 1500, text: 'หนึ่งเดือนแล้วนะ {n}!\nเมืองนี้ดูคึกคักขึ้นตั้งแต่มีเธอ\n{who}แนบของโปรดมาให้ ฉลองด้วยกันนะ' },
  { d: 100, money: 5000, text: '100 วันแล้วนะ {n}\nเรื่องที่เคยทำด้วยกัน {who}จำได้ทุกเรื่องเลย\nขอบคุณที่ยังอยู่ที่นี่นะ' },
  { d: 365, money: 20000, text: 'ครบหนึ่งปีที่ {n} มาถึงเมือง Lifetown!\nวันที่เธอมาถึง เป็นวันดี ๆ วันหนึ่งของเมืองนี้\n{who}ขอให้ปีหน้าดีกว่าเดิมนะ 🎂' },
];
const ANN_WIN = 3;   // a milestone counts only in its first 3 days (old players don't get a late "one week" letter)

const st = a => a.moments || (a.moments = { cl: 0, clD: -99, ann: [] });
// index of the cloud letter due today, or -1
function cloudDue(a, age, today) {
  const m = st(a); return age >= CLOUD_START && m.cl < CLOUD.length && today - m.clD >= CLOUD_GAP ? m.cl : -1;
}
function cloudSent(a, today) { const m = st(a); m.cl++; m.clD = today; }
// the milestone reached in its window and not sent yet, or null
function annivDue(a, age) {
  const m = st(a); return ANNIV.find(x => age >= x.d && age < x.d + ANN_WIN && !m.ann.includes(x.d)) || null;
}
function annivSent(a, d) { st(a).ann.push(d); }
// the townsperson you are closest to (most friendship points), else พี่ฟ้า who greets everyone who arrives
function closest(folk, defs, fallback = 'd_guide') {
  let best = null, bp = 0;
  for (const [id, f] of Object.entries(folk || {})) if (defs[id] && (f.p || 0) > bp) { best = id; bp = f.p; }
  return best || fallback;
}
const shortName = s => String(s || '').replace(/\s*\(.*$/, '');
function annivText(x, player, who) { return x.text.replaceAll('{n}', player).replaceAll('{who}', who); }

module.exports = { CLOUD, CLOUD_FROM, CLOUD_GIFT, ANNIV, cloudDue, cloudSent, annivDue, annivSent, closest, shortName, annivText };
