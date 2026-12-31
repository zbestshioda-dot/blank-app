// 📕 ตำราลับ 10 เล่ม: a GTA-style hunt. Each tome sleeps at a building's front and wakes only when its condition is met.
// They must be found in order; the page of tome n holds the riddle for tome n+1 and one cheat code (typed in chat).
// One more tome unlocks each week (2 at launch). The first finder of each tome is kept forever on the library board.
const WEEK = 7 * 864e5, START = Date.UTC(2026, 10, 29, 17);   // Mon 30 Nov 2026, 00:00 Thai time
const GEMS = 5, DONE_GEMS = 100, DONE_FRAME = 36;   // all 10: 💎100 + the spider-web frame (+ title tome10)
const inH = (h, a, b) => (a <= b ? h >= a && h < b : h >= a || h < b);   // game hour window, may wrap midnight
// bld = the building whose door it waits beside (dx tiles along the road); ok(a, c) with c = { h: game hour, rain, dow: Thai weekday 0=Sun }
const TOMES = [
  { bld: 'inn', dx: -2.5, name: 'ดวงตาที่ไม่เคยหลับ', ok: (a, c) => inH(c.h, 22, 5), no: 'ตำรากำลังหลับ... รอให้ทั้งเมืองหลับก่อน (ช่วงดึก)',
    clue: 'ดวงตาสีฟ้าจะลืมตาเมื่อฟ้าร้องไห้หรือฟ้ามืด ณ ที่ที่ผู้คนโยนความหวังลงน้ำ', code: 'NOSLEEP' },
  { bld: 'wish', dx: 3.5, dy: -.2, name: 'ตาแห่งพายุ', ok: (a, c) => c.rain || inH(c.h, 19, 7), no: 'ดวงตาสีฟ้ายังปิดอยู่... ฟ้ายังสว่างและไม่ร้องไห้',
    clue: 'อะตอมตื่นก่อนอาจารย์ ตอนไก่ขันแรก หน้าประตูแห่งความรู้', code: 'BIGBANG' },
  { bld: 'school', dx: 2.5, name: 'กฎของสสาร', ok: (a, c) => inH(c.h, 5, 7), no: 'อะตอมยังหลับอยู่... มาก่อนอาจารย์สิ',
    clue: 'วงจรจะติดได้ก็ต่อเมื่อเชื่อมครบห้ามุมเมือง แล้วไปรอที่หอคอยแห่งเทคโนโลยี', code: 'GREENWIRE' },
  { bld: 'office', dx: -2.5, name: 'วงจรห้ามุมเมือง', ok: a => (a.egg?.s?.length || 0) >= 5, no: 'วงจรยังไม่ครบ... ยังขาดบางมุมของเมือง',
    clue: 'ชิปไม้จมอยู่ใต้น้ำ คนที่ถือเบ็ดหน้าบ้านชาวประมงตอนตีสี่เท่านั้นที่ตกมันขึ้นมาได้', code: 'FISHRAIN' },
  { bld: 'fishclub', dx: 1.5, dy: .6, name: 'ชิปใต้บึง', ok: (a, c) => !!a.rodEq && inH(c.h, 3, 5), no: 'น้ำนิ่งสนิท... ไม่มีอะไรมากินเหยื่อ',
    clue: 'กะโหลกใส่หูฟังเต้นอยู่หน้าบาร์ ตอนเข็มทั้งสองชี้ขึ้นฟ้า', code: 'BASSDROP' },
  { bld: 'bar', dx: -2.5, name: 'เพลงของคนตาย', ok: (a, c) => inH(c.h, 23.5, 1), no: 'เพลงยังไม่เริ่ม... รอเข็มทั้งสองชี้ขึ้นฟ้า',
    clue: 'แมงมุมไม่ชอบคนดี ใจต้องดำสักนิด แล้วไปหาที่หน้าโรงพัก', code: 'WEBCRAWL' },
  { bld: 'police', dx: 2.5, name: 'ใยแมงมุมเหล็ก', ok: a => (a.virtue || 0) < 0, no: 'แมงมุมหนีไปแล้ว... มันกลัวคนใจดี',
    clue: 'ตาที่สามเปิดให้แค่คนที่กลับใจ ใจต้องขาวแล้วไปหน้าบ้านหมอ', code: 'THIRDEYE' },
  { bld: 'hospital', dx: -2.5, name: 'ตาที่สาม', ok: a => (a.virtue || 0) >= 100, no: 'ตาที่สามยังปิดอยู่... ใจยังขาวไม่พอ',
    clue: 'รูนสีม่วงอ่านออกได้วันเดียวในสัปดาห์ วันที่สีเสื้อตรงกับปก ที่เต็นท์แม่หมอ', code: 'PURPLEDAY' },
  { bld: 'fortune', dx: 2.5, name: 'รูนแห่งวันเสาร์', ok: (a, c) => c.dow === 6, no: 'ตัวอักษรเลือนหาย... ยังไม่ใช่วันของมัน',
    clue: 'สมองกลับบ้านที่ที่เล่มแรกหลับ ตอนตะวันอยู่กลางหัว', code: 'BUS99' },
  { bld: 'inn', dx: 2.5, name: 'สมองของเมือง', ok: (a, c) => inH(c.h, 12, 13), no: 'สมองยังไม่ตื่น... ตะวันยังไม่อยู่กลางหัว',
    clue: 'บันทึกหน้าสุดท้าย: "รถบัส 99 ไม่ได้หายไปเพราะอุบัติเหตุ..." ที่เหลือถูกฉีกออก', code: 'LIFETOWN' },
];
const TEST_WK = +process.env.TOME_WEEKS || 0;   // testing aid: pretend N weeks have passed (never set on the live server)
const open = t => Math.min(TOMES.length, 2 + Math.max(0, Math.floor((t - START) / WEEK) + TEST_WK));   // how many tomes are awake this week
const thaiDow = t => process.env.TOME_DOW ? +process.env.TOME_DOW : new Date(t + 7 * 36e5).getUTCDay();   // TOME_DOW: testing aid
const CODES = Object.fromEntries(TOMES.map((x, n) => [x.code, n]));
// try to take tome n: returns { err } or { ok, first } (and updates got + firsts)
function take(a, n, c, t, firsts) {
  const T = TOMES[n]; if (!T) return { err: 'ไม่มีอะไรอยู่ตรงนี้' };
  const got = a.tome = a.tome || [];
  if (got.includes(n)) return { err: `คุณมี "${T.name}" แล้ว (${got.length}/10)`, have: 1 };
  if (n >= open(t)) return { err: 'มีบางอย่างซ่อนอยู่ตรงนี้... แต่ยังไม่ถึงเวลาของมัน (ปลดสัปดาห์หน้า)' };
  if (n > 0 && !got.includes(n - 1)) return { err: 'มีบางอย่างซ่อนอยู่ตรงนี้... แต่คุณยังอ่านมันไม่ออก' };
  if (!T.ok(a, c)) return { err: T.no };
  got.push(n);
  const first = !firsts[n]; if (first) firsts[n] = { n: a.name, t };
  return { ok: 1, first, done: got.length >= TOMES.length };
}
// a cheat code typed in chat: the tome it is printed in must be yours; once a day each
function cheat(a, text, day) {
  const n = CODES[String(text).trim().toUpperCase()]; if (n === undefined || !(a.tome || []).includes(n)) return null;
  const u = a.tomeC = a.tomeC && a.tomeC.d === day ? a.tomeC : { d: day, u: [] };
  if (u.u.includes(n)) return { n, again: 1 };
  u.u.push(n); return { n };
}
// 🎲 where a tome hides today: around its building's front (the riddle still names the building), a new spot every Thai day.
// cands(n) = the free spots near that building; salt = a secret per server, so the public code cannot tell the spot
function spotCands(bx, by, free, others) {
  const c = [];
  for (let dx = -4.5; dx <= 4.5; dx += 1) for (const dy of [.2, .8, 1.4]) { const x = +(bx + dx).toFixed(2), y = +(by + dy).toFixed(2); if (Math.abs(dx) >= 1.5 && free(x, y) && !others.some(o => Math.hypot(o.x - x, o.y - y) < 1.4)) c.push([x, y]); }
  return c;
}
const pick = (len, day, n, salt) => { let h = 2166136261; for (const ch of `${day}|${n}|${salt}`) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0) % len; };
module.exports = { spotCands, pick, TOMES, GEMS, DONE_GEMS, DONE_FRAME, START, WEEK, inH, open, thaiDow, take, cheat };
