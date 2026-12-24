// 🤖 town AI players: how many to keep around and what each one is like (rules only; index.js moves them)
const rint = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = a => a[Math.floor(Math.random() * a.length)];
const FEW = 8;   // fewer real players than this: the town gets 3–6 AI players
// how many AI players the town wants now (want = the number rolled last time, kept while it still fits)
function want(real, cur) {
  if (real >= FEW) return 0;
  return cur >= 3 && cur <= 6 ? cur : rint(3, 6);
}
// walk speed like a real player on foot (speed = the player's tiles/second)
const walkSpeed = speed => speed * (.95 + Math.random() * .1);
// a bot's story like a real player's: days played → level, money and what they can afford
// a regular earns about 2,500–6,000 LC a day and spends some of it
function profile() {
  const days = Math.random() < .6 ? rint(1, 7) : rint(8, 30);
  const lv = Math.max(1, Math.min(15, Math.round(1 + days * (.5 + Math.random() * .6))));
  const worth = Math.round(days * rint(2500, 6000) * (.4 + Math.random() * .4) / 10) * 10;
  return { days, lv, worth };
}
// one bot's habits: rides only what its money could buy; wears a shop outfit it could afford (else the job uniform)
// vehs: [[id, price]], outfits: [[id, price]]
function style(worth, vehs, outfits) {
  const v = vehs.filter(([, p]) => p <= worth * .6), o = outfits.filter(([, p]) => p <= worth * .3);
  return { veh: v.length && Math.random() < .45 ? pick(v)[0] : '', fit: o.length && Math.random() < .6 ? pick(o)[0] : '' };
}
const OFF = true;     // 🚫 AI players removed (user-set 6 Dec): all leave quietly, none come back
const TALK = false;  // AI players keep quiet: no chat lines, no replies, no join/leave greetings in chat
const NAMES = ['มิ้นท์ตี้', 'BossKung', 'น้องพลอย', 'ต้นกล้า99', 'JayZ_TH', 'ปลาทูน่า', 'KaiJeaw', 'แพรวา', 'NongBam', 'อาร์มแกร่ง', 'Fern.ny', 'บอสหนุ่ม',
  'PimPim', 'โอ๊ตคุง', 'MaxPower', 'จุ๊บแจง', 'Toey_Nara', 'เก่งกาจ', 'บีมมี่', 'Kanomtom', 'ไอซ์ซี่', 'Nutty_99', 'ฟ้าใส', 'GolfGG'];
const SAY = {
  any: ['มีใครว่างบ้าง', 'วันนี้เงินเข้าดีมาก 555', 'เหนื่อยจัง', 'ใครรู้ที่ตกปลาดีๆ บ้าง', 'หิวแล้วอะ', 'เดินหลงอีกแล้ว 😅', 'สวัสดีทุกคน', 'เมืองนี้น่าอยู่ดี', 'ใกล้จะเลเวลอัปแล้ว!', 'ใครอยู่แถวนี้บ้าง'],
  none: ['หางานอยู่ มีงานไหนดีบ้าง', 'ว่างงานอะ ไปสมัครงานก่อนดีกว่า'],
  rider: ['ส่งของรอบที่สิบแล้ว 🛵', 'ทิปวันนี้ดีมาก'], farmer: ['ผักโตไวมากวันนี้', 'เดี๋ยวไปรดน้ำผักก่อน'], merchant: ['ของราคาส่งขึ้นอีกแล้ว', 'ใครอยากซื้อของบ้าง ราคาดี'],
  chef: ['ทำต้มยำขายดีมาก', 'วัตถุดิบหมดอีกแล้ว'], doctor: ['ใครป่วยมาหาหมอได้นะ', 'เวรวันนี้ยาวมาก'], police: [ 'ลาดตระเวนอยู่ 👮'],
  office: ['ประชุมอีกแล้ว', 'เงินเดือนออกพอดี'], beggar: ['ขอเศษเงินหน่อยครับ 🙏', 'วันนี้ได้นิดเดียวเอง'],
};
const REPLY = [
  [/สวัสดี|หวัดดี|ดีจ้า|hello|hi\b|ทัก/i, ['สวัสดีครับ 😄', 'หวัดดีจ้า', 'ดีครับบ', 'ทักทายย 👋']],
  [/งาน|สมัคร|อาชีพ/, ['ไปคุยกับเจ้าหน้าที่ตามตึกได้เลย', 'ไรเดอร์เงินดีนะ แต่ต้องมีใบขับขี่', 'ลองเป็นคนเลี้ยงสัตว์ดู ไม่ต้องมีวุฒิ']],
  [/เงิน|รวย|จน/, ['ตกปลาขายก็ได้เงินนะ', 'ทำงานไปเรื่อยๆ เดี๋ยวก็รวย 555', 'จนเหมือนกัน 😭']],
  [/ปลา|ตก/, ['ท่าตกปลาริมทะเลได้ปลาใหญ่', 'ทุ่นจมแล้วค่อยตวัดนะ']],
  [/หิว|กิน|ข้าว/, ['ร้านอาหารอยู่ใจกลางเมือง', 'ไปกินด้วยกันมั้ย']],
  [/เพื่อน|แอด/, ['ได้เลย 😊', 'ยินดีที่ได้รู้จักนะ']],
  [/555|ฮา|lol/i, ['555+', 'ขำ 😂']],
  [/บาย|ไปก่อน|bye/i, ['บายย 👋', 'ไว้เจอกันใหม่']],
];
const DEFAULT = ['อืมๆ', 'จริงด้วย', 'ใช่ๆ', 'โอเคเลย 👍', 'งั้นเหรอ', '😄'];
// a free name (or any, when all are taken); used = Set of names in town
const name = used => { const free = NAMES.filter(x => !used.has(x)); return pick(free.length ? free : NAMES); };
// what a bot answers to a player's line
const reply = text => { const hit = REPLY.find(([re]) => re.test(text)); return pick(hit ? hit[1] : DEFAULT); };
// ⚡ energy after dt seconds: rides and benches fill it, work drains it fastest
const energy = (en, dt, pose, busy) => Math.max(0, Math.min(100, (en ?? 80) + dt * (pose === 'fun' ? .6 : pose === 'seat' ? .15 : busy === 'work' ? -.05 : -.025)));
// job xp for one bit of work (levels slow down like a player's)
const xpStep = lv => 1 / (4 + 1.5 * (lv - 1));
// the cheaper everyday rides bots may own: [[id, price]]
const vehs = V => Object.keys(V).filter(k => !V[k].rider && k !== 'police' && V[k].kind && V[k].price <= 300000).map(k => [k, V[k].price]);
// shop outfits bots may wear (has(id) = its sprite sheet exists): [[id, price]]
const fits = (O, has) => Object.entries(O).filter(([k, o]) => o.price > 0 && !o.gems && !o.nosale && o.cat !== 'dye' && has(k)).map(([k, o]) => [k, o.price]);
// what everyone sees of a bot (like a player's public info)
const pub = (n, CAREERS) => ({ id: n.id, name: n.name, av: 0, c: n.c, lv: n.bot.lv, dz: [], pose: n.pose || null, fn: n.fun ? `${n.fun.k}:${n.fun.slot}` : '', title: n.bot.title?.title || '', tr: n.bot.title?.r || 0, pic: 0, w: 0, sad: 0, g: n.g, lk: n.look, adm: 0,
  of: n.bot.fit || (CAREERS[n.c]?.where ? n.c : ''), th: 0, afk: 0, veh: n.bot.rd || '', x: n.x, y: n.y, f: n.f });
module.exports = { FEW, OFF, TALK, NAMES, SAY, want, walkSpeed, profile, style, name, reply, energy, xpStep, vehs, fits, pub };
