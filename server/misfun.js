'use strict';
const PHOTO = require('./photo');
// 🎮 job missions made fun: action mini-games on "work" steps, star ratings + tips, regulars, surprise twists mid-mission,
// and the town's big co-op job. Plain rules only; server/index.js does the sending/saving.

// ⚡ mini-games: tap (stop the needle in the green zone), pick (choose the right answer), mash (tap fast or hold; done as soon as the bar is full)
const TAP = { mechanic: ['🔧', 'ขันน็อตตอนเข็มอยู่ในโซนเขียว'], photographer: ['📸', 'กดชัตเตอร์ตอนอยู่กลางเฟรม'], bartender: ['🍸', 'หยุดเขย่าให้พอดี'],
  rancher: ['🐄', 'รีดนมให้ตรงจังหวะ'], undertaker: ['⚱️', 'วางให้ตรงตำแหน่ง'], templeboy: ['🔔', 'ตีระฆังให้ตรงจังหวะ'], monk: ['🪷', 'ทำสมาธิให้ใจนิ่ง'] };
const MASH = { police: ['🚓', 'วิ่งไล่ให้ทัน! แตะรัวหรือกดค้าง'], thug: ['💪', 'ออกแรงสุดตัว! แตะรัวหรือกดค้าง'], courier: ['📦', 'ขนของให้ไว! แตะรัวหรือกดค้าง'], rider: ['🛵', 'บิดให้สุด! แตะรัวหรือกดค้าง'], beggar: ['🙏', 'ไหว้ขอ แตะรัวหรือกดค้าง'] };
const PAIRS = {
  doctor: ['🩺', 'เลือกยาให้ตรงอาการ', [['ไข้สูง', 'ยาลดไข้'], ['ไอไม่หยุด', 'ยาแก้ไอ'], ['แผลถลอก', 'ยาฆ่าเชื้อ'], ['ท้องเสีย', 'เกลือแร่'], ['ผื่นคัน', 'ยาแก้แพ้'], ['ปวดหัว', 'ยาแก้ปวด'], ['กระดูกหัก', 'เฝือก'], ['ตาแดง', 'ยาหยอดตา']]],
  detective: ['🔎', 'เลือกเครื่องมือให้ตรงหลักฐาน', [['ลายนิ้วมือ', 'แป้งฝุ่น'], ['รอยเท้าในโคลน', 'ปูนหล่อรอย'], ['เส้นผมตกอยู่', 'ถุงเก็บหลักฐาน'], ['กล้องวงจรปิด', 'ดูภาพย้อนหลัง'], ['จดหมายขู่', 'เทียบลายมือ'], ['รอยเลือด', 'น้ำยาตรวจเลือด']]],
  office: ['🗂️', 'ส่งเอกสารให้ถูกแผนก', [['ใบลาป่วย', 'ฝ่ายบุคคล'], ['ใบเสร็จ', 'ฝ่ายบัญชี'], ['สัญญาลูกค้า', 'ฝ่ายขาย'], ['คอมพิวเตอร์พัง', 'ฝ่ายไอที'], ['ป้ายโฆษณา', 'ฝ่ายการตลาด'], ['ใบสมัครงาน', 'ฝ่ายบุคคล']]],
};
const MATH = { teacher: ['🧮', 'ตอบโจทย์ให้ถูก'], merchant: ['💰', 'ทอนเงินให้ถูก'], cashier: ['🧾', 'คิดเงินให้ถูก'] };
const clamp01 = n => Math.max(0, Math.min(1, n));
const rint = (r, a, b) => a + Math.floor(r() * (b - a + 1));
const shuffle = (r, xs) => { for (let i = xs.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [xs[i], xs[j]] = [xs[j], xs[i]]; } return xs; };
function rounds3(r, make) {   // 3 questions [{q, opts}] + the right indexes
  const pub = [], right = [];
  for (let k = 0; k < 3; k++) { const [q, ok, bad] = make(k), opts = shuffle(r, [ok, ...bad]); pub.push({ q, opts }); right.push(opts.indexOf(ok)); }
  return { pub, right };
}
// 😎 what the other one says; the answer: 0 comfort who is sad, 1 stay calm when shouted at, 2 a stern voice for a fib
const COOL = [['ผมอกหักมาพี่ เลยพาล...', 'กลัวกลับบ้านแล้วโดนแม่ดุ', 'เงินหายหมดเลยพี่ ฮือ', 'ไม่มีใครฟังผมเลย', 'ผมแค่เหนื่อยน่ะพี่'], ['มองหน้าทำไม! อยากมีเรื่องเหรอ!', 'ใครใหญ่แถวนี้ ออกมา!', 'ถอยไปเลยนะ! อย่ามายุ่ง!', 'เสียงดังแล้วไง! จะทำไม!', 'รู้ไหมว่าฉันลูกใคร!'], ['ไม่ใช่ผมนะ แมวมันทำ', 'ผมเปล่าหยิบ มันตกลงกระเป๋าเอง', 'เมื่อวานจ่ายแล้วนะ... มั้ง', 'ไม่ได้บิดเสียงดัง ลมมันพัด', 'กล้องเสียอยู่ใช่ไหมพี่ แหะๆ']];
const cool = r => shuffle(r, [0, 1, 2, rint(r, 0, 2), rint(r, 0, 2)]).reduce((L, a) => { const left = COOL[a].filter(q => !L.some(x => x.q === q)); return [...L, { q: left[rint(r, 0, left.length - 1)], a }]; }, []);
// 🎮 public/careergames.js: job → icon of the step → games (one by luck where the same icon comes often)
const NUT = ['wheel', 'หมุนนิ้ววนขวา ขันน็อตให้แน่นทีละตัว'], WIRE = ['wire', 'ลากไปเสียบช่องที่สีตรงกัน'], PIPE = ['pipe', 'แตะหมุนท่อให้ต่อกันถึงถัง'], TWO = ['pairs', 'จำให้ดี แล้วเปิดคู่ให้ตรงกัน'], LINE = ['path', 'ลากเส้นเดียวให้ผ่านครบ ห้ามซ้ำ'], SLING = ['sling', 'ดึงถอยหลังแล้วปล่อย ให้ถึงคนที่ยกมือ'],
  SPELL = ['spell', 'แตะตัวอักษรเรียงให้เป็นคำ'], FLOW = ['mirror', 'แตะดอกไม้ฝั่งขวาให้เหมือนเงาฝั่งซ้าย'], DRIFT = ['drift', 'แตะน้ำข้างหลัง ให้คลื่นพาไปหาแสง'], POUR = ['pour', 'กดค้างให้ถึงขีด แล้วปล่อยทันที'], FILL = ['serve', 'กดค้างตอนผ่าน เทให้ถึงขีด'], MUG = ['slide', 'ปัดแก้วไปให้หยุดตรงหน้าลูกค้า'], SHOO = ['guard', 'ปัดนิ้วไล่ไปทางที่มันมา'],
  LEVEL = ['scale', 'แตะตุ้มน้ำหนักให้ตาชั่งตรงพอดี'], BEAT = ['pulse', 'กดเมื่อคลื่นที่ผิดปกติมาถึงวง'], PULL = ['tweeze', 'ลากคีบออกตามรอยแผล อย่าให้โดนขอบ'], PILLS = ['latin', 'จัดยาให้แต่ละแถวไม่มีเม็ดซ้ำกัน'], CALM = ['mind', 'แตะค้างบนดอกบัว แล้วตามไปให้ทัน'], TUG = ['mash', 'ออกแรงสุดตัว! แตะรัวหรือกดค้าง', { need: 28, ms: 5000 }], NEEDLE = ['tap', 'กดตอนเข็มอยู่ในแถบเขียว', { n: 3 }];
const CG = {
  mechanic: { '🔋': [WIRE], '🛞': [NUT], '🔧': [NUT, WIRE, PIPE], '🧰': [TWO], '🛢️': [PIPE], '❄️': [PIPE], '🚲': [NUT], '🪝': [TUG], '🧻': [TUG], '🔍': [['torch', 'ส่องไฟหาของให้ครบ 3 ชิ้น', {}]] },
  monk: { '📿': [['simon', 'ฟังแล้วจำลำดับ เคาะตามให้ถูก']], '🪷': [LINE], '🙏': [SLING], '🐠': [DRIFT], '🌱': [FILL], '🧱': [TWO], '🧘': [CALM] },
  undertaker: { '🕯️': [LINE], '🪷': [DRIFT], '📝': [SPELL], '🫙': [POUR], '🌼': [FLOW], '💐': [FLOW], '📖': [TWO], '📏': [NEEDLE] },
  templeboy: { '🔔': [['swing', 'กดดันตอนท่อนซุงเริ่มแกว่งไปหาระฆัง']], '💊': [TWO], '🧵': [WIRE], '🕯️': [LINE], '💧': [FILL], '🥄': [FILL], '✏️': [SPELL], '🍚': [SHOO] },
  bartender: { '🍾': [['flair', 'แตะขวดก่อนหล่น โยนให้ลอยไว้']], '🍹': [POUR], '🌿': [POUR], '🍋': [POUR], '🎈': [MUG], '🍺': [MUG], '💡': [WIRE] },
  teacher: { '✏️': [SPELL], '🖍️': [SPELL], '📖': [SPELL], '📝': [TWO, LEVEL], '🧪': [LEVEL], '🎤': [WIRE], '🎒': [['shell', 'จำเล่มที่ซ่อนเครื่องเกม แล้วมองตามให้ทัน']], '📸': [['tap', 'กดชัตเตอร์ตอนอยู่กลางเฟรม', { n: 3 }]] },
  police: { '💬': [['lie', 'ฟังให้ดี แตะหลักฐานที่ขัดกับคำพูด']] }, thug: { '💸': [['dare', 'ขู่มากไปเขาแจ้งตำรวจ ใจดีไปก็ไม่ได้เงิน']] }, cashier: { '📹': [['cctv', 'ย้อนดูว่าใครหยิบแล้วเดินออกโดยไม่จ่าย']] },   // public/careergames3.js
  office: { '👔': [['hire', 'อ่านแล้วเลือกตำแหน่งให้ตรงคน']] }, beggar: { '📖': [['tale', 'เล่าต่อแบบที่คนฟังอยากได้']] }, detective: { '📌': [['board', 'โยงด้ายให้ตรงคน แล้วชี้ตัวคนร้าย']] },
  doctor: { '💊': [PILLS], '🩹': [PULL], '🩺': [BEAT], '👶': [BEAT], '🫀': [TUG], '💓': [TUG], '💉': [NEEDLE], '🩸': [NEEDLE], '💆': [['song', 'กดตอนโน้ตเข้าวงกลม', { n: 12 }]] },
};
// …and the same games for every other job, by icon
const CGX = { '✏️': [SPELL], '🧠': [TWO], '⚖️': [LEVEL], '🔋': [WIRE], '🧘': [CALM], '🥤': [POUR], '🎒': [['shell', 'จำเล่มที่ซ่อนเครื่องเกม แล้วมองตามให้ทัน']], '🩹': [PULL], '🕯️': [LINE], '💐': [FLOW], '🐠': [DRIFT], '🍱': [SHOO], '🍜': [FILL], '🍺': [MUG], '🍾': [['flair', 'แตะขวดก่อนหล่น โยนให้ลอยไว้']], '🛞': [NUT], '🚰': [PIPE], '💓': [BEAT], '🎵': [['simon', 'ฟังแล้วจำลำดับ เคาะตามให้ถูก']] };
const CGT = { '🔦': [['torch', 'ส่องไฟหาของให้ครบ 3 ชิ้น', {}]], '💰': [['haggle', 'กดก่อนลูกค้าทนไม่ไหว ยิ่งแพงยิ่งดี', {}]] };   // (a tough guy stares down everything else)
const CG_IN = new RegExp('^(' + [...new Set(Object.values(CG).flatMap(c => Object.values(c)).flat().filter(g => !g[2]).map(g => g[0]))].join('|') + ')$');   // these answer { in: 0..1 }
// a mini-game for a career: { pub (sent to the player), right (kept on the server) }
function miniSpec(car, r = Math.random, ctx = {}) {
  if (car === 'photographer') return { pub: { ...PHOTO.spec(ctx.subj || 'couple', ctx.bg, r), want: PHOTO.want(r), icon: '📸', hint: PHOTO.HINT } };   // 📸 the viewfinder (server/photo.js)
  { const cg = CG[car]?.[ctx.icon] || car === 'thug' && CGT[ctx.icon] || CGX[ctx.icon]; if (cg) { const [g, hint, o] = cg[Math.floor(r() * cg.length)]; return { pub: { g, icon: ctx.icon, hint, ...(o || { ms: 3000 }) } }; } }   // the games of careergames.js
  if (/🧽|🧹/u.test(ctx.icon || '') && (car === 'chef' || car === 'beggar')) return { pub: { g: 'wipe', icon: ctx.icon, what: car === 'chef' ? 'kitchen' : ctx.icon === '🧹' ? 'street' : 'car', hint: 'ลากนิ้วถูให้หมดทุกจุด' } };   // public/misgames.js
  if (car === 'beggar' && ctx.icon === '🎶') return { pub: { g: 'song', icon: '🎶', hint: 'กดตอนโน้ตเข้าวงกลม', n: 12 } };
  const load = car === 'thug' && ctx.icon === '💪' ? 'sofa' : car === 'beggar' && { '🪑': 'table', '📦': 'box' }[ctx.icon]; if (load) return { pub: { g: 'carry', icon: ctx.icon, what: load, hint: 'ของเอียงไปทางไหน กดปุ่มทางนั้นค้างไว้', ms: 8000 } };
  if (car === 'beggar' && ctx.icon === '🛌') return { pub: { g: 'mash', icon: '🛌', hint: 'พับกล่องปูที่นอน แตะรัวหรือกดค้าง', need: 28, ms: 5000 } };
  if (car === 'chef' && /🍲|🍚|🥐|🥘/u.test(ctx.icon || '')) return { pub: { g: 'stew', icon: ctx.icon, hint: 'คุมไฟให้เข็มอยู่ในแถบเขียว', ms: 9000 } };   // 🍲 the pot
  if (car === 'thug' && ctx.icon === '✂️') return { pub: { g: 'tap', icon: '✂️', hint: 'นั่งนิ่งๆ กดตอนเข็มอยู่ในโซนเขียว', n: 3 } };
  if (car === 'thug' && ctx.icon) return { pub: { g: 'cool', icon: '😎', hint: 'ห้ามใช้มือ! ฟังแล้วตอบให้ถูกท่า', ms: 5000, rounds: cool(r) } };   // 😎 the stare-down (coolMini in public/armgame.js)
  const ic = ctx.icon || '', G2 = (g, hint, o) => ({ pub: { g, icon: ic, hint, ...o } });   // public/jobminis.js
  if (car === 'rancher') {   // public/ranchgames.js
    if (/^$|🐄|🐮/u.test(ic)) return { pub: { g: 'milk', icon: '🐄', hint: 'บีบนมตามข้างที่ขึ้น', n: 14, ms: 3500 } };
    if (ic === '🥚') return G2('eggs', 'เลื่อนตะกร้าไปรับไข่', { n: 14 });
    if (/🌾|🥣/u.test(ic)) return G2('feed', 'ตัวไหนหิว เทอาหารให้ ตัวที่หลับอย่าปลุก', { n: 14 });
  }
  if (ic === '🛵') return G2('ride', 'หลบหลุมกับแผงกั้น เก็บถุงอาหาร', { ms: 10000 });
  if (ic === '💰') return G2('haggle', 'กดก่อนลูกค้าทนไม่ไหว ยิ่งแพงยิ่งดี');
  if (ic === '📮' || car === 'courier' && ic === '📦') return G2('sort', 'แยกพัสดุลงช่องให้ถูก', { set: 'parcel', n: 10 });
  if (car === 'merchant' && /📋|🧺/u.test(ic)) return G2('sort', 'แยกของขึ้นชั้นให้ถูก', { set: 'stock', n: 10 });
  if (car === 'cashier' && /📋|🛠️/u.test(ic)) return G2('sort', 'แยกเงินลงลิ้นชักให้ถูก', { set: 'cash', n: 10 });
  if (/🔦|👀|🔎|🔬/u.test(ic) || car === 'detective' && /🔍|📋/u.test(ic)) return G2('torch', 'ส่องไฟหาของให้ครบ 3 ชิ้น');
  if (/🧹|🧽|🧼|✨/u.test(ic)) return G2('wipe', 'ลากนิ้วถูให้หมดทุกจุด', { what: ic === '🧹' ? 'street' : car === 'mechanic' ? 'car' : car === 'rancher' ? 'pig' : 'desk' });
  if (/📦|🪑|🎂/u.test(ic)) return G2('carry', 'ของเอียงไปทางไหน กดปุ่มทางนั้นค้างไว้', { what: ic === '🪑' ? 'table' : 'box', ms: 8000 });
  if (car === 'police' && /🚧/u.test(ic)) return G2('cool', 'ฟังแล้วตอบให้ถูกท่า', { ms: 5000, rounds: cool(r) });
  if (/🔨|🪧|🔧|💡|🏷️|🥛|🍫|🎈|🔌|📿|🙏|🪷|🧘/u.test(ic)) return G2('tap', 'กดตอนเข็มอยู่ในแถบเขียว', { n: 3 });
  if (car === 'chef') return { pub: { g: 'cook', icon: '🍳', hint: 'แตะกระทะตอนเข็มอยู่ในแถบเขียว', n: 6 } };   // 🍳 three pans, two sides each (cookMini in public/staffview.js)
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
  if (p.g === 'photo') return PHOTO.judge(p, res?.taps, ms, res?.call) || (ms < p.n * 400 ? null : 0);
  if (/^(stew|carry|wipe|ride|haggle|torch|milk)$/.test(p.g) || CG_IN.test(p.g)) return ms < (p.ms || 1500) ? null : clamp01(+res?.in || 0);
  if (p.g === 'cool') { if (ms < 4000) return null; const a = Array.isArray(res?.ans) ? res.ans : []; return p.rounds.filter((x, i) => a[i] === x.a).length / p.rounds.length; }
  if (p.g === 'pick') { if (ms < 1500) return null; const a = Array.isArray(res?.ans) ? res.ans : []; return spec.right.filter((x, i) => +a[i] === x).length / spec.right.length; }
  if (ms < p.n * (/^(cook|song|sort|eggs|feed)$/.test(p.g) ? 400 : 600)) return null;
  return Math.max(0, Math.min(p.n, Math.floor(+res?.hits || 0))) / p.n;
}

// ⭐ stars: fast (2 pts if under half the time, 1 if under 80%), accurate mini-games (avg ≥ 0.8), no wrong answers, no penalties
function stars({ frac = 1, acc = [], wrong = 0, pen = 0 }) {
  const avg = acc.length ? acc.reduce((s, x) => s + x, 0) / acc.length : 1;
  const pts = (frac < .5 ? 2 : frac < .8 ? 1 : 0) + (avg >= .8 ? 1 : 0) + (wrong ? 0 : 1) - pen;
  return pts >= 4 ? 3 : pts >= 2 ? 2 : 1;
}
const SKIPPED = 'ข้ามมินิเกม';
// what cost a star, the biggest one first (shown on the card at the end); '' = all three stars
function starWhy({ frac = 1, acc = [], wrong = 0, pen = 0, skip = 0 }) {
  if (stars({ frac, acc, wrong, pen }) === 3) return '';
  const avg = acc.length ? acc.reduce((s, x) => s + x, 0) / acc.length : 1;
  return wrong ? 'ตอบคำถามพลาด' : avg < .8 ? skip ? SKIPPED : 'มินิเกมยังไม่แม่น' : frac >= .5 ? 'ใช้เวลาเกินครึ่งของที่ให้' : 'พลาดตอนเหตุการณ์ไม่คาดคิด';
}
// a work step that finished by just standing there: half marks only when its mini-game came up (c.mg) and was left. A game nobody saw never costs a star
function stood(m, c) { if (m.acc && c.mg) { m.acc.push(.5); m.skip = (m.skip || 0) + 1; } }
// ⏩ "ทำเลย ไม่เล่นเกม" in the mini-game's window (28 Dec): the step is done at once; the pay stays, only the star a well-played game brings is missing
function skipGame(m, c) { c.mg = 1; stood(m, c); }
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
module.exports = { BJ_OFF, miniSpec, miniScore, stars, starWhy, skipGame, stood, tip, fanTitle, TWISTS, twistRoll, BIG, bjNew, bjTap, bjDone, bjPay, BJ_GAP, BJ_R, BJ_SHARE };
