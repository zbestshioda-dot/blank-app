'use strict';
// 🍲 the evening pot (29 Dec, docs/design/neighbours.md): everybody drops one thing into the big pot on the square during the day, from 20:30 to 21:00 whoever comes eats together. Who could not come finds a bag in the morning. Plain rules. Test townpot.test.js
// town.neigh.pot = { d: day, L: [[login or '@townsfolk', name, item]], ate: [logins], an: { login: answer }, y: yesterday the same way, with got: [who fetched the bag] }
const { hday } = require('./hens'), MIN = 6e4, SHIFT = 2 * 36e5, EAT = 20.5, LONG = 30;   // half past eight: after the fishing contest (20:00-20:15), before the big events and the night market of 21:00 (user, 29 Dec)
// 🎆 31 December has a second pot (docs/design/newyear.md): its day is the same number and a half. Things go in from 21:00, everybody eats from 23:00 over midnight until 00:30
const NY = { from: 21, eat: 23, long: 90, gain: 30 }, hr = (d, h) => Math.floor(d) * 864e5 - SHIFT + (h - 5) * 36e5, eve = d => { const x = new Date(Math.floor(d) * 864e5); return x.getUTCMonth() === 11 && x.getUTCDate() === 31; }, ny = d => d % 1 !== 0;
const key = t => { const d = hday(t); return eve(d) && t >= hr(d, NY.from) ? d + .5 : d; };
const start = d => hr(d, ny(d) ? NY.eat : EAT), end = d => start(d) + (ny(d) ? NY.long : LONG) * MIN, phase = t => { const d = key(t); return t < start(d) ? 'drop' : t < end(d) ? 'eat' : 'shut'; };
const TIER = [{ n: 0, name: 'น้ำใส', gain: 15 }, { n: 10, name: 'น้ำข้น', gain: 20 }, { n: 16, name: 'น้ำมังกร', gain: 30 }], tier = P => ny(P.d) ? { n: 0, name: 'น้ำข้ามปี', gain: NY.gain } : TIER.findLast(x => P.L.length >= x.n), next = P => ny(P.d) ? null : TIER.find(x => x.n > P.L.length);
const fresh = (d, y = null) => ({ d, L: [], ate: [], an: {}, y });
const owe = P => P ? P.L.filter(x => x[0][0] !== '@' && !P.ate.includes(x[0]) && !(P.got || []).includes(x[0])) : [];   // put something in, ate nothing
function roll(P, t) {
  const d = key(t); if (!P) return fresh(d); if (P.d === d) return P; const { y, ...old } = P;
  if (d - P.d === .5) { const L = owe(P), had = new Set(L.map(x => x[0])); return fresh(d, { d: P.d, L: [...L, ...owe(y).filter(x => !had.has(x[0]))], ate: [], an: {}, got: [] }); }   // in or out of the New Year pot: who is still owed a bag keeps it, one each
  return fresh(d, P.d === d - 1 ? { ...old, got: [] } : null);
}
const has = (P, l) => P.L.some(x => x[0] === l);
function put(P, l, n, item, t) { if (phase(t) === 'shut') return 'ล้างหม้อแล้ว พรุ่งนี้ตีห้าใส่ใหม่ได้'; if (has(P, l)) return ny(P.d) ? 'คุณใส่หม้อข้ามปีไปแล้ว ห้าทุ่มมากินด้วยกัน' : 'วันนี้คุณใส่ไปแล้ว สองทุ่มครึ่งมากินด้วยกัน'; P.L.push([l, n, item]); return ''; }
function eat(P, l, t) { if (phase(t) !== 'eat') return { err: ny(P.d) ? 'หม้อข้ามปีเปิดห้าทุ่มถึงเที่ยงคืนครึ่ง' : 'หม้อเปิดตอนสองทุ่มครึ่งถึงสามทุ่ม' }; if (!has(P, l)) return { err: 'ใส่ของลงหม้อก่อน 1 อย่าง แล้วค่อยกิน' }; if (P.ate.includes(l)) return { err: 'คุณอิ่มแล้ว นั่งคุยกันต่อได้' }; P.ate.push(l); return { gain: tier(P).gain }; }
const bag = (P, l) => !!P.y && has(P.y, l) && !P.y.ate.includes(l) && !P.y.got.includes(l);
// the townsfolk bring something every two hours from eight on, so the pot is never empty
const FOLK = [['somjai', 'carrot'], ['dam', 'mackerel'], ['nuan', 'pumpkin'], ['d_restaurant', 'corn'], ['choei', 'r_egg'], ['tonkla', 'tomato']];
const due = t => { const d = key(t), h = (t - hr(d, 5)) / 36e5 + 5; return ny(d) ? Math.min(FOLK.length, 1 + Math.floor((h - NY.from) / .35)) : h < 8 ? 0 : Math.min(FOLK.length, 1 + Math.floor((h - 8) / 2)); };
function folk(P, t) { const n = due(t); let k = 0; for (let i = 0; i < n; i++) { const [f, it] = FOLK[(i + Math.floor(P.d)) % FOLK.length]; if (!has(P, '@' + f)) { P.L.push(['@' + f, f, it]); k++; } } return k; }
// what the table talks about tonight: the question and three answers
const ASK = [
  ['ถ้าพรุ่งนี้หยุดงาน 1 วัน จะไปไหน', ['ตกปลาทั้งวัน', 'นอนอยู่บ้าน', 'เดินเที่ยวเมือง']], ['ชาบูต้องเริ่มจากอะไร', ['ผักก่อน', 'เนื้อก่อน', 'น้ำจิ้มก่อน']], ['ถ้าเก็บไข่ทองคำได้ จะทำอะไร', ['เก็บไว้ดู', 'ดองเลย', 'ขายสิ']],
  ['ฝนตกตอนเย็น ชอบทำอะไร', ['ฟังเสียงฝน', 'รีบวิ่งกลับบ้าน', 'เดินตากฝน']], ['เพื่อนบ้านแบบไหนดีที่สุด', ['แบ่งกับข้าว', 'เงียบๆ', 'คุยเก่ง']], ['ถ้าได้ร้านในเมืองสักร้าน', ['ร้านอาหาร', 'ร้านต้นไม้', 'ร้านเกม']], ['เช้าวันหยุดกินอะไร', ['ข้าวต้ม', 'กาแฟกับขนมปัง', 'ตื่นไม่ทันเช้า']],
  ['เลี้ยงสัตว์ได้ตัวเดียว เลือกอะไร', ['แมว', 'หมา', 'ไก่']], ['เงินก้อนแรกในเมืองนี้ใช้กับอะไร', ['เบ็ดตกปลา', 'บ้าน', 'หมดไปไม่รู้ตัว']], ['ถ้าต้องอยู่เวรกลางคืนกับใครสักคน', ['คนกล้า', 'คนตลก', 'คนเอาขนมมา']], ['ต้องกินเมนูเดียวทั้งเดือน', ['กะเพราไข่ดาว', 'ส้มตำ', 'ก๋วยเตี๋ยว']],
  ['ของในสวนที่ภูมิใจที่สุด', ['แปลงผัก', 'ของแต่งสวน', 'ยังรกอยู่เลย']], ['เจอกระเป๋าเงินตกกลางลาน', ['ตามหาเจ้าของ', 'ไปหาตำรวจ', 'เฝ้าไว้ตรงนั้น']], ['ฤดูไหนของเมืองสวยที่สุด', ['หน้าร้อน', 'หน้าฝน', 'หน้าหนาว']],
];
const ASK_NY = ['ปีหน้าอยากให้เป็นปีแบบไหน', ['ปีที่ได้พัก', 'ปีที่รวย', 'ปีที่เจอคนดีๆ']], ask = d => ny(d) ? ASK_NY : ASK[((d % ASK.length) + ASK.length) % ASK.length];
module.exports = { EAT, LONG, NY, TIER, ASK, ASK_NY, FOLK, eve, ny, key, start, end, phase, tier, next, fresh, roll, has, put, eat, bag, folk, ask, hday };
