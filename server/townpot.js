'use strict';
// 🍲 the evening pot (29 Dec, docs/design/neighbours.md): everybody drops one thing into the big pot on the square during the day, from 20:30 to 21:00 whoever comes eats together. Who could not come finds a bag in the morning. Plain rules. Test townpot.test.js
// town.neigh.pot = { d: day, L: [[login or '@townsfolk', name, item]], ate: [logins], an: { login: answer }, y: yesterday the same way, with got: [who fetched the bag] }
const { hday } = require('./hens'), MIN = 6e4, SHIFT = 2 * 36e5, EAT = 20.5, LONG = 30;   // half past eight: after the fishing contest (20:00-20:15), before the big events and the night market of 21:00 (user, 29 Dec)
const start = d => d * 864e5 - SHIFT + (EAT - 5) * 36e5, phase = t => { const s = start(hday(t)); return t < s ? 'drop' : t < s + LONG * MIN ? 'eat' : 'shut'; };
const TIER = [{ n: 0, name: 'น้ำใส', gain: 15 }, { n: 10, name: 'น้ำข้น', gain: 20 }, { n: 16, name: 'น้ำมังกร', gain: 30 }], tier = P => TIER.findLast(x => P.L.length >= x.n);
const fresh = (d, y = null) => ({ d, L: [], ate: [], an: {}, y });
const roll = (P, t) => { const d = hday(t); if (!P) return fresh(d); if (P.d === d) return P; const { y, ...old } = P; return fresh(d, P.d === d - 1 ? { ...old, got: [] } : null); };
const has = (P, l) => P.L.some(x => x[0] === l);
function put(P, l, n, item, t) { if (phase(t) === 'shut') return 'ล้างหม้อแล้ว พรุ่งนี้ตีห้าใส่ใหม่ได้'; if (has(P, l)) return 'วันนี้คุณใส่ไปแล้ว สองทุ่มครึ่งมากินด้วยกัน'; P.L.push([l, n, item]); return ''; }
function eat(P, l, t) { if (phase(t) !== 'eat') return { err: 'หม้อเปิดตอนสองทุ่มครึ่งถึงสามทุ่ม' }; if (!has(P, l)) return { err: 'ใส่ของลงหม้อก่อน 1 อย่าง แล้วค่อยกิน' }; if (P.ate.includes(l)) return { err: 'คุณอิ่มแล้ว นั่งคุยกันต่อได้' }; P.ate.push(l); return { gain: tier(P).gain }; }
const bag = (P, l) => !!P.y && has(P.y, l) && !P.y.ate.includes(l) && !P.y.got.includes(l);
// the townsfolk bring something every two hours from eight on, so the pot is never empty
const FOLK = [['somjai', 'carrot'], ['dam', 'mackerel'], ['nuan', 'pumpkin'], ['d_restaurant', 'corn'], ['choei', 'r_egg'], ['tonkla', 'tomato']];
const due = t => { const h = (t - (hday(t) * 864e5 - SHIFT)) / 36e5 + 5; return h < 8 ? 0 : Math.min(FOLK.length, 1 + Math.floor((h - 8) / 2)); };
function folk(P, t) { const n = due(t); let k = 0; for (let i = 0; i < n; i++) { const [f, it] = FOLK[(i + P.d) % FOLK.length]; if (!has(P, '@' + f)) { P.L.push(['@' + f, f, it]); k++; } } return k; }
// what the table talks about tonight: the question and three answers
const ASK = [
  ['ถ้าพรุ่งนี้หยุดงาน 1 วัน จะไปไหน', ['ตกปลาทั้งวัน', 'นอนอยู่บ้าน', 'เดินเที่ยวเมือง']], ['ชาบูต้องเริ่มจากอะไร', ['ผักก่อน', 'เนื้อก่อน', 'น้ำจิ้มก่อน']], ['ถ้าเก็บไข่ทองคำได้ จะทำอะไร', ['เก็บไว้ดู', 'ดองเลย', 'ขายสิ']],
  ['ฝนตกตอนเย็น ชอบทำอะไร', ['ฟังเสียงฝน', 'รีบวิ่งกลับบ้าน', 'เดินตากฝน']], ['เพื่อนบ้านแบบไหนดีที่สุด', ['แบ่งกับข้าว', 'เงียบๆ', 'คุยเก่ง']], ['ถ้าได้ร้านในเมืองสักร้าน', ['ร้านอาหาร', 'ร้านต้นไม้', 'ร้านเกม']], ['เช้าวันหยุดกินอะไร', ['ข้าวต้ม', 'กาแฟกับขนมปัง', 'ตื่นไม่ทันเช้า']],
  ['เลี้ยงสัตว์ได้ตัวเดียว เลือกอะไร', ['แมว', 'หมา', 'ไก่']], ['เงินก้อนแรกในเมืองนี้ใช้กับอะไร', ['เบ็ดตกปลา', 'บ้าน', 'หมดไปไม่รู้ตัว']], ['ถ้าต้องอยู่เวรกลางคืนกับใครสักคน', ['คนกล้า', 'คนตลก', 'คนเอาขนมมา']], ['ต้องกินเมนูเดียวทั้งเดือน', ['กะเพราไข่ดาว', 'ส้มตำ', 'ก๋วยเตี๋ยว']],
  ['ของในสวนที่ภูมิใจที่สุด', ['แปลงผัก', 'ของแต่งสวน', 'ยังรกอยู่เลย']], ['เจอกระเป๋าเงินตกกลางลาน', ['ตามหาเจ้าของ', 'ไปหาตำรวจ', 'เฝ้าไว้ตรงนั้น']], ['ฤดูไหนของเมืองสวยที่สุด', ['หน้าร้อน', 'หน้าฝน', 'หน้าหนาว']],
];
const ask = d => ASK[((d % ASK.length) + ASK.length) % ASK.length];
module.exports = { EAT, LONG, TIER, ASK, FOLK, start, phase, tier, fresh, roll, has, put, eat, bag, folk, ask, hday };
