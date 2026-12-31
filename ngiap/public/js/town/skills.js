// ฝีมือและอาชีพของ Last life (GDD 11): เก่งจากการทำ ทำซ้ำอย่างเดิมในวันเดียวได้น้อยลง · ไม่มี DOM
// ครบ 10 สายแล้ว · ลำดับใน LINE ห้ามสลับ (เซฟเก็บเป็นลำดับ)
(root => {
const TR = typeof module !== 'undefined' ? require('./trait.js') : root.TRAIT;
const LINE = [
  { id: 'str', n: 'แข็งแรง', how: 'วิ่ง แบกของหนัก ดิ้นหลุด', fx: v => `แบกเพิ่ม ${(v * .6).toFixed(1)} กก. วิ่งเหนื่อยช้าลง ${v * 4}%` },
  { id: 'sneak', n: 'ย่อง', how: 'ย่องใกล้ผู้ติดเชื้อ', fx: v => `เสียงเดินเบาลง ${v * 4}%` },
  { id: 'hit', n: 'ฟาด', how: 'ฟาดโดนและล้มผู้ติดเชื้อ', fx: v => `ฟาดแรงขึ้น ${v * 4}% เหนื่อยน้อยลง ${v * 3}%` },
  { id: 'craft', n: 'ช่าง', how: 'ทำของ ตอกไม้ ซ่อม แกะ งัด', fx: v => `งานช่างเร็วขึ้น ${v * 5}% ซ่อมอาวุธได้ทนกว่าเดิม` },
  { id: 'cook', n: 'ครัว', how: 'ต้ม ผัด ย่าง ตาก', fx: v => `ทำกับข้าวเร็วขึ้น ${v * 5}% มีโอกาส ${v * 4}% ได้เพิ่มอีกที่` },
  { id: 'med', n: 'แพทย์', how: 'พันแผล ทำยา พยุงเพื่อน', fx: v => `ทำแผลเร็วขึ้น ${v * 5}% ผ้าพันแผลได้ผลขึ้น ${v * 4}%` },
  { id: 'fish', n: 'ตกปลา', how: 'ช้อนปลาที่ท่าน้ำ', fx: v => `ช้อนเร็วขึ้น ${v * 5}% โอกาสได้ปลา ${Math.round(65 + v * 2.5)}%` },
  { id: 'farm', n: 'เกษตร', how: 'ปลูก รดน้ำ จับแมลง เก็บผัก', fx: v => `ทำแปลงเร็วขึ้น ${v * 5}% แมลงลงน้อยลง ${v * 6}% มีโอกาส ${v * 8}% เก็บได้เพิ่ม` },
  { id: 'elec', n: 'ไฟฟ้า', how: 'ทำหลอดไฟ ซ่อมและต่อเครื่องปั่นไฟ', fx: v => `งานไฟฟ้าเร็วขึ้น ${v * 5}% เครื่องที่เราสตาร์ทเสียงเบาลงและกินน้ำมันน้อยลง ${v * 3}%` },
  { id: 'gun', n: 'ยิง', how: 'ยิงโดนผู้ติดเชื้อ ใช้หน้าไม้ก็ได้', fx: v => `ยิงแม่นขึ้น ${v * 3}% บรรจุเร็วขึ้น ${v * 5}%` },
], AT = Object.fromEntries(LINE.map((l, i) => [l.id, i]));
const JOB = {
  nurse: { n: 'พยาบาล', s: { med: 3 }, d: 'ทำแผลเร็วขึ้นเท่าตัว และดูออกว่าเพื่อนเป็นไข้หรือติดเชื้อ' },
  mech: { n: 'ช่างอู่', s: { craft: 2, elec: 1 }, d: 'งัดประตูและแกะของเร็วขึ้นเท่าตัว' },
  vendor: { n: 'แม่ค้าตลาด', s: { cook: 3 }, d: 'แบกของได้อีก 5 กก.' },
  teacher: { n: 'ครู', s: {}, d: 'เก่งเร็วขึ้น 15% ทุกสาย เพื่อนที่อยู่ใกล้ก็ด้วย' },
  rider: { n: 'ไรเดอร์', s: { str: 1, sneak: 1 }, d: 'รู้จักถนนทุกสาย เห็นบนแผนที่ตั้งแต่แรก' },
  farmer: { n: 'ชาวนา', s: { farm: 3, fish: 1 }, d: 'รู้ล่วงหน้า 1 วันว่าฝนจะตก' },
  spark: { n: 'ช่างไฟ', s: { elec: 3 }, d: 'เปิดเสียงตามสายเร็วขึ้นเท่าตัว ถ่านวิทยุสื่อสารใช้ได้นาน 2 เท่า' },
  student: { n: 'นักเรียน', s: { sneak: 2 }, d: 'ตัวเล็ก เสียงเดินเบาลงอีก 1 ใน 5' },
};
// ขั้นที่ n ใช้ 8 × n^1.5 นาทีของงานสายนั้น
const TH = [0]; for (let i = 1; i <= 10; i++) TH[i] = TH[i - 1] + 8 * i ** 1.5;
const level = x => { let v = 0; while (v < 10 && x >= TH[v + 1] - 1e-6) v++; return v; };
const shown = x => { const v = level(x); return v > 9 ? 10 : v + Math.floor((x - TH[v]) / (TH[v + 1] - TH[v]) * 10 + 1e-6) / 10; }; // 2.4 = ขั้น 2 กับอีก 4 ใน 10
const lv = (p, id) => level(p.sk[AT[id]] || 0);
// ผลที่การเดินและการฟาดใช้ทุกก้าว (หน้าเว็บต้องรู้ด้วยถึงเดาตรง)
function able(g, p) { p.ec = (1 - lv(p, 'str') * .04) * TR.val(p, 'lungs'); p.hc = 1 - lv(p, 'hit') * .03; p.soft = (1 - lv(p, 'sneak') * .04) * (p.job === 'student' ? .8 : 1) * TR.val(p, 'light'); g.tidy(p); }
const carry = p => lv(p, 'str') * .6 + (p.job === 'vendor' ? 5 : 0) + (TR.has(p, 'strong') ? 3 : 0), hits = p => (1 + lv(p, 'hit') * .04) * TR.val(p, 'strong');
// rep = ชื่องาน: ทำอย่างเดิมซ้ำในวันเดียวได้น้อยลงเรื่อยๆ
function learn(g, p, id, min, rep) {
  const i = AT[id], M = p.td.m = p.td.m || {}; if (rep) { M[rep] = (M[rep] || 0) + 1; min /= 1 + (M[rep] - 1) / 4; } if (level(p.sk[i]) < (p.bks[id] || 0)) min *= 2;
  const near = p.job === 'teacher' || g.ps.some(q => q !== p && q.job === 'teacher' && !q.st && !q.away && Math.hypot(q.x - p.x, q.y - p.y) < 5), a = level(p.sk[i]); p.sk[i] = Math.min(TH[10], p.sk[i] + min * (near ? 1.15 : 1));
  const b = level(p.sk[i]); if (b > a) { able(g, p); const o = g.p; g.p = p; g.emit({ k: 'lvl', s: i, n: b }); g.p = o; }
}
const kind = r => r.sk ? r.sk : r.c === 'cook' || r.k === 'water' ? 'cook' : r.c === 'body' ? 'med' : r.id === 'light' ? 'elec' : 'craft', HAND = ['board', 'plate', 'brace', 'curtain', 'mend', 'unboard', 'tear', 'pry', 'fixb', 'fixt', 'dent', 'patch', 'oar', 'cord'], CARE = ['aid', 'kit', 'alcohol', 'paste', 'splint'], SOIL = { sow: .8, water: .5, bugs: 1, reap: 1.5, muck: .6, eggs: .8, pen: 1, feed: .5, hwater: .4, catch: .5 }, VOLT = { genfix: 2.5, genwire: 1.5, genfill: .4, genon: .3, siphon: .5, ctrl: 1, fixc: 1, fixe: 2.5, hotw: 1.5, horn: 2.5, plug: .5, shipfix: 3, shipon: 1, txfix: 3, send: .5, light: .5, switch: .5 };
// งานนี้ใช้เวลากี่เท่าของปกติ
function pace(p, a, r) {
  const v = id => 1 - lv(p, id) * .05; if (a.k === 'craft') return v(kind(r)); if (HAND.includes(a.k)) return v('craft') * (p.job === 'mech' && ['pry', 'tear'].includes(a.k) ? .5 : 1);
  if (a.k === 'load') return v('gun'); if (SOIL[a.k]) return v('farm'); if (VOLT[a.k]) return v('elec') * (a.k === 'ctrl' && p.job === 'spark' ? .5 : 1); if (a.k === 'help' || a.k === 'eat' && CARE.includes(a.i)) return v('med') * (p.job === 'nurse' ? .5 : 1); return a.k === 'fish' ? v('fish') : 1;
}
function did(g, p, a) { if (VOLT[a.k]) learn(g, p, 'elec', VOLT[a.k], a.k); else if (SOIL[a.k]) learn(g, p, 'farm', SOIL[a.k], a.k); else if (HAND.includes(a.k)) learn(g, p, 'craft', .6, a.k); else if (a.k === 'help') learn(g, p, 'med', 2); else if (a.k === 'eat' && CARE.includes(a.i)) learn(g, p, 'med', .8); else if (a.k === 'fish' && g.has(p, 'net')) learn(g, p, 'fish', 1); }
function made(g, p, r) { const id = kind(r), m = id === 'craft' || id === 'elec' ? 1 : 1.5; learn(g, p, id, m, r.id); for (const q of g.ps) if (q.act && q.act.k === 'assist' && q.act.o === p) learn(g, q, id, m / 2, r.id); }
// ทุก .4 วินาที: ย่อง วิ่ง แบก และสิ่งที่บางอาชีพรู้
function pulse(g, p, dt, day) {
  const m = dt / 60; if (p.mv === 'run') learn(g, p, 'str', m * 1.5); else if (p.mv === 'bike' || p.mv === 'cart') learn(g, p, 'str', m); else if (p.mv !== 'still' && !p.bike && p.w8 > p.cap * .7) learn(g, p, 'str', m);
  if (p.mv === 'sneak' && g.z.some(z => z.st !== 'dead' && Math.abs(z.x - p.x) < 14 && Math.abs(z.y - p.y) < 14)) learn(g, p, 'sneak', m * 3);
  p.see = p.job === 'nurse' ? g.ps.filter(q => q !== p && !q.away && q.st !== 'dead' && Math.hypot(q.x - p.x, q.y - p.y) < 6).map(q => [q.id, g.stage(q) || (q.ill > 0 ? -1 : 0)]) : null;
  p.wx = p.job !== 'farmer' ? -1 : g.ck > g.rainAt ? 0 : g.rainAt - g.ck < day ? Math.max(1, Math.round((g.rainAt - g.ck) / (day / 24))) : -2;
}
function pick(g, p, id) { if (p.job || !Object.hasOwn(JOB, id)) return 0; p.job = id; for (const k in JOB[id].s) { const i = AT[k]; p.sk[i] = Math.max(p.sk[i], TH[JOB[id].s[k]]); } able(g, p); if (id === 'rider') for (let i = 0; i < g.m.floor.length; i++) if (g.m.floor[i] === 'road') { const x = i % g.m.W; g.map[((i - x) / g.m.W >> 2) * 64 + (x >> 2)] = 1; } g.emit({ k: 'job', j: id }); return 1; }
// นิสัย: เลือกได้ครั้งเดียวต่อหนึ่งชีวิต
function trait(g, p, L) { if (p.tr.length || !TR.ok(L)) return 0; p.tr = L.slice(); able(g, p); g.emit({ k: 'trait' }); return 1; }
// สมุดวิชาที่ที่พัก: คนเก่งจดไว้ คนใหม่อ่านแล้วได้คืนครึ่งหนึ่งของที่จด
const canWrite = (sk, book) => sk.some((x, i) => level(x) > 0 && x > (book[i] || 0) + 1), canRead = (sk, book) => sk.some((x, i) => (book[i] || 0) / 2 > x + 1);
function write(g, p) { p.sk.forEach((x, i) => { if (level(x) > 0) g.book[i] = Math.max(g.book[i] || 0, x); }); g.emit({ k: 'book', w: 1 }); }
function study(g, p) { p.sk.forEach((x, i) => { p.sk[i] = Math.max(x, (g.book[i] || 0) / 2); }); able(g, p); g.emit({ k: 'book', w: 0 }); }
// เซฟที่มีสายน้อยกว่านี้: เติมให้ครบ และได้ฝีมือตั้งต้นของอาชีพในสายที่เพิ่งมี
function pad(p) { const n = p.sk.length; while (p.sk.length < LINE.length) p.sk.push(0); const s = p.job ? JOB[p.job].s : {}; for (const k in s) if (AT[k] >= n) p.sk[AT[k]] = TH[s[k]]; }
const SKILL = { pad, LINE, JOB, TH, level, shown, lv, able, carry, hits, learn, kind, pace, did, made, pulse, pick, trait, canWrite, canRead, write, study }; if (typeof module !== 'undefined') module.exports = SKILL; else root.SKILL = SKILL;
})(typeof window !== 'undefined' ? window : globalThis);
