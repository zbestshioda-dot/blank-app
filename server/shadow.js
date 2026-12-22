// 🔐 Shadow Letters: a letter in an emoji cipher names a place; raw evidence there; the player concludes who / why / how.
// Every case is rolled per player (suspects, hands, jobs, motive, method, place, cipher key), so no two players share answers.
// A wrong conclusion still closes the case (a scapegoat goes to jail); the Shadow remembers it, the next letter is harder and pays more.
const PLACES = [['ธนาคาร', 'door_bank'], ['ตลาด', 'market'], ['ร้านอาหาร', 'door_restaurant'], ['มหาลัย', 'door_school'], ['ร้านสัตว์เลี้ยง', 'door_pet1'],
  ['ร้านต้นไม้', 'door_flower'], ['ศาลา', 'square'], ['ร้านสะดวกซื้อ', 'door_cstore'], ['โรงพยาบาล', 'door_hospital'], ['ร้านทำผม', 'door_barber'], ['ร้านเบเกอรี่', 'door_bakery']];
const LOOT = ['แหวนทองโบราณ', 'กล่องเงินบริจาค', 'สมุดบัญชีลับ', 'นาฬิกาพกเงิน', 'ภาพวาดเก่า', 'กุญแจตู้เซฟ'];
// jobs leave a material on what they touch (raw evidence never names the job)
const JOBS = [['บุรุษไปรษณีย์', 'มีเศษขี้ผึ้งสีแดงติดอยู่'], ['ช่างไม้', 'มีขี้เลื่อยละเอียดติดอยู่'], ['คนทำขนมปัง', 'มีผงแป้งสีขาวเกาะอยู่'],
  ['ชาวประมง', 'มีเกล็ดเงินๆ เล็กๆ ติดอยู่'], ['ช่างทาสี', 'มีจุดสีฟ้าแห้งกรังติดอยู่'], ['คนสวน', 'มีดินสีแดงปนรากไม้ติดอยู่']];
const MOTIVES = [['หนี้พนัน', 'ในถังขยะมีตั๋วม้าแข่งขาดๆ 5 ใบ กับใบทวงหนี้ที่ขยำไว้'], ['แก้แค้น', 'บนโต๊ะมีรูปถ่ายหมู่ใบหนึ่ง ใบหน้าเจ้าของร้านถูกขีดด้วยปากกาจนขาด'],
  ['อิจฉา', 'ใบประกาศ "ร้านดีเด่นประจำปี" บนผนังถูกฉีกเป็นชิ้นๆ ส่วนของมีค่าอื่นไม่มีใครแตะ'], ['ปกปิดความลับ', 'ในเตามีจดหมายเก่าที่ถูกเผาไปครึ่งหนึ่ง ตัวหนังสือที่เหลืออ่านได้ว่า "...อย่าให้ใครรู้เรื่องเมื่อสิบปีก่อน..."']];
const METHODS = [['ปีนเข้าทางหน้าต่าง', 'ขอบหน้าต่างด้านหลังมีรอยโคลนกับรอยถลอก กลอนหน้าต่างยังล็อกจากข้างใน... แต่บานพับหลวม'],
  ['ใช้กุญแจสำรอง', 'ประตูไม่มีรอยงัดเลย และกระถางต้นไม้หน้าประตูถูกขยับออกจากรอยฝุ่นเดิมนิดหนึ่ง'],
  ['ปลอมตัวเป็นพนักงาน', 'ตู้ล็อกเกอร์พนักงานเปิดอยู่ ชุดยูนิฟอร์มหายไปหนึ่งชุด และพนักงานทุกคนยืนยันว่ากะนั้นไม่มีคนแปลกหน้า'],
  ['ลงมือตอนไฟดับ', 'นาฬิกาไฟฟ้าทุกเรือนในร้านหยุดที่ 21:10 พร้อมกัน แต่นาฬิกาไขลานบนผนังยังเดินปกติ']];
const NAMES = ['นายเก่ง', 'นายต้น', 'ลุงชาญ', 'นายบอย', 'นายโอ๊ต', 'พี่หนุ่ม', 'นางสาวเมย์', 'ป้าแดง', 'คุณจิ๋ว', 'นางสาวฝน', 'คุณแพร', 'ป้าบุญ', 'นายภูมิ', 'คุณน้ำ'];
const EMO = ['🐍', '🦉', '🌙', '🔥', '🗝️', '🕯️', '🎭', '🦇', '🕸️', '⚓', '🪶', '🍷', '🎲', '🧿', '🌹', '💀', '🐈‍⬛', '⏳', '🪞', '🔔', '🐚', '🍄', '🗡️', '🦂', '🌵', '🧩', '🎻', '🪙', '🐙', '🌀', '🦊', '🐸'];
const LIMIT = 10 * 60e3, CD = 2 * 3600e3, LOCK = 30e3, EN = 6, PAY = { all: 900, part: 300 }, WIN = 5;   // shortcut: the Shadow's finale (case 5) is a later update
const shuf = (a, r) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const chars = s => [...s];   // Thai vowels/tone marks each get their own symbol: the word shape stays visible
// reveal share drops with every wrong conclusion: 50% → 35% → 20%
const reveal = wrongs => Math.max(.2, .5 - .15 * Math.min(2, wrongs));
function makeCase(wrongs = 0, lastGoat = '', r = Math.random) {
  const [place, st] = PLACES[Math.floor(r() * PLACES.length)], loot = LOOT[Math.floor(r() * LOOT.length)];
  // suspects: the culprit plus two look-alikes, each sharing exactly one of the culprit's two traits (so both clues are needed)
  const jobs = shuf(JOBS.map((_, i) => i), r), hand = r() < .5 ? 'ซ้าย' : 'ขวา', other = hand === 'ซ้าย' ? 'ขวา' : 'ซ้าย', nm = shuf(NAMES.filter(n => n !== lastGoat), r);
  const sus = shuf([{ hand, job: jobs[0], c: 1 }, { hand, job: jobs[1] }, { hand: other, job: jobs[0] }], r)
    .map((q, i) => ({ name: nm[i], hand: q.hand, job: JOBS[q.job][0], c: !!q.c, jobI: q.job }));
  const ci = sus.findIndex(q => q.c), cul = sus[ci], mi = Math.floor(r() * MOTIVES.length), wi = Math.floor(r() * METHODS.length);
  const ev = shuf([
    { id: 'blade', text: `🔪 คัตเตอร์ที่ใช้ตัดสายตู้โชว์ ใบมีดสึกเฉพาะด้าน${hand} ${JOBS[cul.jobI][1]}ที่ด้าม` },
    { id: 'motive', text: `🗑️ ${MOTIVES[mi][1]}` },
    { id: 'method', text: `🚪 ${METHODS[wi][1]}` },
    { id: 'loot', text: `📋 ของที่หายไป: ${loot} · เจ้าของร้านบอกว่าวางไว้ที่เดิมทุกวัน` },
  ], r);
  const key = shuf(EMO, r), map = {}, word = chars(place); let k = 0;
  for (const ch of word) if (!(ch in map)) map[ch] = key[k++];
  const uniq = Object.keys(map), shown = shuf(uniq, r).slice(0, Math.max(1, Math.round(uniq.length * reveal(wrongs))));
  return { place, st, loot, sus: sus.map(({ c, jobI, ...q }) => q), ci, mi, wi, ev, code: word.map(ch => map[ch]), known: Object.fromEntries(shown.map(ch => [map[ch], ch])),
    goat: lastGoat, wrongs, decoded: false, seen: false, lockUntil: 0 };
}
// what the player may see: never the answer, never the whole key, evidence only once they stood at the scene
const view = (c, until) => c && { code: c.code, known: c.known, goat: c.goat, wrongs: c.wrongs, decoded: c.decoded, place: c.decoded ? c.place : '', st: c.decoded ? c.st : '', loot: c.seen ? c.loot : '',
  lockUntil: c.lockUntil, until, ev: c.seen ? c.ev : [], sus: c.sus, motives: MOTIVES.map(m => m[0]), methods: METHODS.map(m => m[0]), places: PLACES.map(p => p[0]) };
const guess = (c, name) => String(name || '') === c.place;
// answer: { who, why, how } (indexes) + pins: { who:[evId], why:[...], how:[...] } — every slot needs a pin to be filed
const filed = ans => ['who', 'why', 'how'].every(k => Number.isInteger(ans?.[k]) && Array.isArray(ans?.pins?.[k]) && ans.pins[k].length > 0);
function judge(c, ans) {
  const ok = { who: ans.who === c.ci, why: ans.why === c.mi, how: ans.how === c.wi }, n = ok.who + ok.why + ok.how;
  return { ok, n, all: n === 3, pay: n === 3 ? PAY.all : n === 2 ? PAY.part : 0, goat: ok.who ? '' : c.sus[ans.who]?.name || '' };
}
// the answer card once the case is filed: what you said, what was true, and the evidence that showed it
function solution(c, ans) {
  const cul = c.sus[c.ci], mat = JOBS.find(j => j[0] === cul.job)[1];
  return [
    { q: '👤 ใคร', you: c.sus[ans.who]?.name || '-', ans: cul.name, ok: ans.who === c.ci, why: `ใบมีดสึกด้าน${cul.hand} = ถนัด${cul.hand} · ที่ด้าม${mat} = ${cul.job}` },
    { q: '💭 ทำไม', you: MOTIVES[ans.why]?.[0] || '-', ans: MOTIVES[c.mi][0], ok: ans.why === c.mi, why: MOTIVES[c.mi][1] },
    { q: '🚪 อย่างไร', you: METHODS[ans.how]?.[0] || '-', ans: METHODS[c.wi][0], ok: ans.how === c.wi, why: METHODS[c.wi][1] },
  ];
}
const payMul = (wrongs, detective) => (1 + .25 * Math.min(4, wrongs)) * (detective ? 1.3 : 1);
// the Shadow's letter: taunts the last scapegoat, then the coded place
const HELLO = 'สวัสดีนักสืบ อยากรู้ไหมว่าข้าจะไปเยือนที่ไหนคืนนี้?';
const letter = c => [c.goat ? `ขอบใจนะนักสืบ ที่ส่ง${c.goat}เข้าคุกแทนข้า 🎭` : HELLO, `คืนนี้ข้าจะไปเยือน ⟨ ${c.code.join(' ')} ⟩`, c.wrongs ? 'คราวนี้ข้าบอกใบ้น้อยลงหน่อย ถือว่าเป็นรางวัลจากความผิดพลาดของเจ้า' : 'ถอดรหัสให้ทัน แล้วตามข้ามาสิ', '— เงา'];
module.exports = { PLACES, JOBS, MOTIVES, METHODS, LIMIT, CD, LOCK, EN, PAY, WIN, makeCase, view, guess, filed, judge, solution, payMul, letter, reveal };
