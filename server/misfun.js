'use strict';
const PHOTO = require('./photo');
// 🎮 job missions made fun: action mini-games on "work" steps, star ratings + tips, regulars, surprise twists mid-mission,
// and the town's big co-op job. Plain rules only; server/index.js does the sending/saving.

// ⚡ mini-games: tap (stop the needle in the green zone), pick (choose the right answer), mash (tap fast or hold; done as soon as the bar is full)
const TAP = { mechanic: ['🔧', 'ขันน็อตตอนเข็มอยู่ในโซนเขียว'], photographer: ['📸', 'กดชัตเตอร์ตอนอยู่กลางเฟรม'], bartender: ['🍸', 'หยุดเขย่าให้พอดี'],
  chef: ['🍳', 'พลิกตอนสุกพอดี'], rancher: ['🐄', 'รีดนมให้ตรงจังหวะ'], undertaker: ['⚱️', 'วางให้ตรงตำแหน่ง'], templeboy: ['🔔', 'ตีระฆังให้ตรงจังหวะ'], monk: ['🪷', 'ทำสมาธิให้ใจนิ่ง'] };
const MASH = { police: ['🚓', 'วิ่งไล่ให้ทัน! แตะรัวหรือกดค้าง'], thug: ['💪', 'ออกแรงสุดตัว! แตะรัวหรือกดค้าง'], courier: ['📦', 'ขนของให้ไว! แตะรัวหรือกดค้าง'], rider: ['🛵', 'บิดให้สุด! แตะรัวหรือกดค้าง'], beggar: ['🙏', 'ไหว้ขอ แตะรัวหรือกดค้าง'] };
const PAIRS = {
  doctor: ['🩺', 'เลือกยาให้ตรงอาการ', [['ไข้สูง', 'ยาลดไข้'], ['ไอไม่หยุด', 'ยาแก้ไอ'], ['แผลถลอก', 'ยาฆ่าเชื้อ'], ['ท้องเสีย', 'เกลือแร่'], ['ผื่นคัน', 'ยาแก้แพ้'], ['ปวดหัว', 'ยาแก้ปวด'], ['กระดูกหัก', 'เฝือก'], ['ตาแดง', 'ยาหยอดตา']]],
  detective: ['🔎', 'เลือกเครื่องมือให้ตรงหลักฐาน', [['ลายนิ้วมือ', 'แป้งฝุ่น'], ['รอยเท้าในโคลน', 'ปูนหล่อรอย'], ['เส้นผมตกอยู่', 'ถุงเก็บหลักฐาน'], ['กล้องวงจรปิด', 'ดูภาพย้อนหลัง'], ['จดหมายขู่', 'เทียบลายมือ'], ['รอยเลือด', 'น้ำยาตรวจเลือด']]],
  office: ['🗂️', 'ส่งเอกสารให้ถูกแผนก', [['ใบลาป่วย', 'ฝ่ายบุคคล'], ['ใบเสร็จ', 'ฝ่ายบัญชี'], ['สัญญาลูกค้า', 'ฝ่ายขาย'], ['คอมพิวเตอร์พัง', 'ฝ่ายไอที'], ['ป้ายโฆษณา', 'ฝ่ายการตลาด'], ['ใบสมัครงาน', 'ฝ่ายบุคคล']]],
};
const MATH = { teacher: ['🧮', 'ตอบโจทย์ให้ถูก'], merchant: ['💰', 'ทอนเงินให้ถูก'], cashier: ['🧾', 'คิดเงินให้ถูก'] };
const rint = (r, a, b) => a + Math.floor(r() * (b - a + 1));
const shuffle = (r, xs) => { for (let i = xs.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [xs[i], xs[j]] = [xs[j], xs[i]]; } return xs; };
function rounds3(r, make) {   // 3 questions [{q, opts}] + the right indexes
  const pub = [], right = [];
  for (let k = 0; k < 3; k++) { const [q, ok, bad] = make(k), opts = shuffle(r, [ok, ...bad]); pub.push({ q, opts }); right.push(opts.indexOf(ok)); }
  return { pub, right };
}
// a mini-game for a career: { pub (sent to the player), right (kept on the server) }
function miniSpec(car, r = Math.random, ctx = {}) {
  if (car === 'photographer') return { pub: { ...PHOTO.spec(ctx.subj || 'couple', ctx.bg, r), icon: '📸', hint: 'กดชัตเตอร์ตอนตัวแบบอยู่กลางกรอบ 3 ครั้ง' } };   // 📸 the viewfinder (server/photo.js)
  if (MASH[car]) return { pub: { g: 'mash', icon: MASH[car][0], hint: MASH[car][1], need: 28, ms: 5000 } };
  if (PAIRS[car]) {
    const [icon, hint, list] = PAIRS[car], pick = shuffle(r, list.slice()).slice(0, 3);
    const { pub, right } = rounds3(r, k => { const [q, ok] = pick[k]; return [q, ok, shuffle(r, [...new Set(list.map(p => p[1]).filter(x => x !== ok))]).slice(0, 2)]; });
    return { pub: { g: 'pick', icon, hint, rounds: pub }, right };
  }
  if (MATH[car]) {
    const { pub, right } = rounds3(r, () => {
      if (car === 'merchant') { const p = rint(r, 11, 89), ok = 100 - p; return [`ของ ${p} LC จ่าย 100 LC ทอนเท่าไร?`, String(ok), [String(ok + 10), String(ok - rint(r, 1, 9))]]; }
      if (car === 'cashier') { const x = rint(r, 2, 9) * 5, y = rint(r, 11, 49), ok = x + y; return [`รวมเท่าไร: ${x} + ${y} LC?`, String(ok), [String(ok + 10), String(ok - rint(r, 1, 9))]]; }
      const a = rint(r, 3, 12), b = rint(r, 3, 12), mul = r() < .5, ok = mul ? a * b : a + b;
      return [a + (mul ? ' × ' : ' + ') + b + ' = ?', String(ok), [String(ok + rint(r, 1, 4)), String(Math.max(0, ok - rint(r, 1, 4)))]];
    });
    return { pub: { g: 'pick', icon: MATH[car][0], hint: MATH[car][1], rounds: pub }, right };
  }
  const [icon, hint] = TAP[car] || ['🛠️', 'กดตอนเข็มอยู่ในโซนเขียว'];
  return { pub: { g: 'tap', icon, hint, n: 3 } };
}
// the player's result → score 0..1, or null if it came back too fast to be real
function miniScore(spec, res, ms) {
  const p = spec.pub;
  if (p.g === 'mash') { if (ms < p.ms - 600 && !(+res?.taps >= p.need && ms >= p.need / 14 * 1000 - 200)) return null; const taps = Math.min(+res?.taps || 0, Math.ceil(ms / 1000 * 14)); return Math.min(1, taps / p.need); }
  if (p.g === 'photo') return PHOTO.judge(p, res?.taps, ms) || (ms < p.n * 400 ? null : 0);
  if (p.g === 'pick') { if (ms < 1500) return null; const a = Array.isArray(res?.ans) ? res.ans : []; return spec.right.filter((x, i) => +a[i] === x).length / spec.right.length; }
  if (ms < p.n * 600) return null;
  return Math.max(0, Math.min(p.n, Math.floor(+res?.hits || 0))) / p.n;
}

// ⭐ stars: fast (2 pts if under half the time, 1 if under 80%), accurate mini-games (avg ≥ 0.8), no wrong answers, no penalties
function stars({ frac = 1, acc = [], wrong = 0, pen = 0 }) {
  const avg = acc.length ? acc.reduce((s, x) => s + x, 0) / acc.length : 1;
  const pts = (frac < .5 ? 2 : frac < .8 ? 1 : 0) + (avg >= .8 ? 1 : 0) + (wrong ? 0 : 1) - pen;
  return pts >= 4 ? 3 : pts >= 2 ? 2 : 1;
}
// what cost a star, the biggest one first (shown on the card at the end); '' = all three stars
function starWhy({ frac = 1, acc = [], wrong = 0, pen = 0, skip = 0 }) {
  if (stars({ frac, acc, wrong, pen }) === 3) return '';
  const avg = acc.length ? acc.reduce((s, x) => s + x, 0) / acc.length : 1;
  return wrong ? 'ตอบคำถามพลาด' : avg < .8 ? skip ? 'ข้ามมินิเกม' : 'มินิเกมยังไม่แม่น' : frac >= .5 ? 'ใช้เวลาเกินครึ่งของที่ให้' : 'พลาดตอนเหตุการณ์ไม่คาดคิด';
}
// a work step that finished by just standing there: half marks only when its mini-game came up (c.mg) and was left. A game nobody saw never costs a star
function stood(m, c) { if (m.acc && c.mg) { m.acc.push(.5); m.skip = (m.skip || 0) + 1; } }
// tip on top of the pay: 3 stars = 25% (+1% per regular, up to +20%), 2 stars = 8%
const tip = (pay, st, fans = 0) => Math.round(pay * (st === 3 ? .25 + Math.min(fans, 20) * .01 : st === 2 ? .08 : 0));
const fanTitle = n => n >= 20 ? 'ขวัญใจชาวเมือง' : n >= 10 ? 'ลูกค้าประจำเพียบ' : n >= 3 ? 'เริ่มมีลูกค้าประจำ' : '';

// 🔀 twists: [id, icon, text, [[choice, effect]...]]; effect: pay (× multiplier add), virtue, time (s lost), pen (star penalty), add (extra steps), hp
const TWISTS = [
  ['rain', '🌧️', 'ฝนตกหนักกะทันหัน!', [['☂️ แวะซื้อร่มก่อน', { add: [['go', 'cstore', 'แวะซื้อร่มที่ร้านสะดวกซื้อ']], pay: .1 }], ['🏃 ฝ่าฝนไปเลย', { pen: 1, hp: -5 }], ['⏳ หลบฝนรอให้หยุด', { time: 30 }]]],
  ['drop', '📦', 'ของหล่นกระจายเต็มถนน!', [['🧺 เก็บให้ครบ', { add: [['collect', 'here', 4, '📦', 'เก็บของที่หล่น']], pay: .15 }], ['🤷 ช่างมัน ไปต่อ', { pay: -.2, pen: 1 }]]],
  ['change', '📞', 'ลูกค้าโทรมาเปลี่ยนใจ ขอให้แวะอีกที่!', [['👍 ได้เลย ไปให้', { add: [['go', 'far', 'แวะไปจุดที่ลูกค้าขอ']], pay: .3 }], ['🙅 ขอโทษ ไม่สะดวก', { pay: -.1 }]]],
  ['thief', '🦹', 'โจรวิ่งตัดหน้า ฉกกระเป๋าคุณป้าไป!', [['🏃 ตามหากระเป๋าคืนป้า', { add: [['find', 'near', '👜', 'ตามหากระเป๋าที่โจรทิ้งไว้'], ['deliver', 'here', 'o:คุณป้าเจ้าของกระเป๋า', 'เอากระเป๋าไปคืนคุณป้า']], virtue: 5, pay: .2 }], ['📞 โทรแจ้งตำรวจแล้วไปต่อ', { virtue: 1 }], ['🙈 ไม่ยุ่ง', { virtue: -3 }]]],
  ['dog', '🐶', 'หมาน้อยหลุดจากสายจูง วิ่งผ่านหน้าไป!', [['🐶 จับไปคืนเจ้าของ', { add: [['chase', 'near', 'corgi', 'จับหมาน้อย'], ['deliver', 'near', 'k:น้องเจ้าของหมา', 'เอาหมาไปคืนน้อง']], virtue: 3, pay: .15 }], ['👋 ปล่อยไป', {}]]],
  ['grandma', '👵', 'คุณยายยืนงงอยู่ริมถนน จะไปตลาดแต่หลงทาง', [['🤝 พาคุณยายไปตลาด', { add: [['escort', 'here', 'market', 'o:คุณยายหลงทาง', 'พาคุณยายไปตลาด']], virtue: 4, pay: .1 }], ['🗺️ ชี้ทางให้', { virtue: 1 }]]],
  ['fan', '🤳', 'มีแฟนคลับจำได้ ขอถ่ายรูปด้วย!', [['📸 ถ่ายเลย', { time: 8, pay: .05 }], ['🏃 ขอตัวก่อนนะ', {}]]],
];
// one in six missions gets a twist after the first step (one in three was too often)
const twistRoll = (r = Math.random) => r() < 1 / 6 ? TWISTS[Math.floor(r() * TWISTS.length)] : null;

// 👥 the big co-op job of the town: anyone helps by tapping on the spot; matching careers count double; needs 2+ helpers
const BIG = [
  ['ไฟไหม้แผงลอยในตลาด!', '🔥', 'market', ['police', 'doctor', 'mechanic', 'thug'], 'ช่วยกันดับไฟ อพยพคน ซ่อมแผง'],
  ['งานเลี้ยงใหญ่กลางเมือง', '🎉', 'square', ['chef', 'bartender', 'photographer', 'merchant'], 'ทำอาหาร ผสมเครื่องดื่ม ถ่ายรูปแขกทั้งเมือง'],
  ['น้ำท่วมโกดังสินค้า', '🌊', 'warehouse', ['courier', 'rider', 'merchant', 'mechanic'], 'ขนของหนีน้ำ ซ่อมปั๊มสูบน้ำ'],
  ['งานรับปริญญา', '🎓', 'school', ['teacher', 'photographer', 'chef', 'office'], 'จัดงาน ถ่ายรูปบัณฑิต เลี้ยงแขก'],
  ['งานบุญใหญ่ประจำปี', '🙏', 'temple', ['monk', 'templeboy', 'undertaker', 'beggar'], 'เตรียมงาน ต้อนรับญาติโยม ล้างจาน'],
  ['คนป่วยล้นโรงพยาบาล', '🏥', 'hospital', ['doctor', 'teacher', 'courier', 'detective'], 'คัดกรองคนไข้ ส่งยา ตามหาญาติ'],
];
const BJ_MAX = 140, BJ_LIFE = 15 * 60000, BJ_GAP = 10 * 60000, BJ_MIN = 2, BJ_SHARE = 8, BJ_R = 4.5;
function bjNew(t, r = Math.random) {
  const [title, icon, place, cars, story] = BIG[Math.floor(r() * BIG.length)];
  return { title, icon, place, cars, story, prog: 0, max: BJ_MAX, t0: t, until: t + BJ_LIFE, who: {} };
}
// a helper's tap: returns the new progress (held at 90% until 2 people have helped)
function bjTap(bj, id, car) {
  bj.who[id] = (bj.who[id] || 0) + (bj.cars.includes(car) ? 2 : 1);
  const n = Object.keys(bj.who).length;
  bj.prog = Math.min(n >= BJ_MIN ? bj.max : Math.floor(bj.max * .9), bj.prog + (bj.cars.includes(car) ? 2 : 1));
  return bj.prog;
}
const bjDone = bj => bj.prog >= bj.max;
// pay for a helper with `pts` taps: a base share for everyone who did ≥ BJ_SHARE, more for more work, capped
const bjPay = (pts, nHelp) => pts < BJ_SHARE ? 0 : Math.round(Math.min(900, 250 + pts * 6) * (1 + Math.min(nHelp - 2, 4) * .1));

// 🚫 the big co-op jobs (market fire, flooded warehouse…: the red rings in town) are switched off (user 17 Dec). Back on = false.
const BJ_OFF = true;
module.exports = { BJ_OFF, miniSpec, miniScore, stars, starWhy, stood, tip, fanTitle, TWISTS, twistRoll, BIG, bjNew, bjTap, bjDone, bjPay, BJ_GAP, BJ_R, BJ_SHARE };
