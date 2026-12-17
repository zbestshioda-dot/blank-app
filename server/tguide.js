'use strict';
// 📘 Town guide (คู่มือเมือง): after the starter path, one chapter at a time shows the player every system in town.
// Learn by doing: each step ticks when the player really does it (an action key) or already has it (a state check).
// Pure rules (tguide.test.js). State: a.tg = { c: chapter index, s: { stepId: 1 }, t0, done }.
// Step: did = action keys ('hbed' also matches 'hbed.sleep'), chk = state check, go = station for the yellow arrow, open = phone panel.
const CH = [
  { id: 'work', icon: '💼', name: 'งานและเงิน', money: 300, steps: [
    { id: 'job', text: 'ทำงานตามอาชีพ 1 ครั้ง (ไปที่ทำงาน แล้วกดปุ่มใหญ่)', did: ['job'], go: '@job' },
    { id: 'bank', text: 'ฝากเงินที่ 🏦 ธนาคาร (เงินในธนาคารได้ดอกเบี้ย ไม่โดนล้วง)', did: ['bank.deposit', 'bankop'], chk: a => (a.bank || 0) > 0, go: 'bank' }] },
  { id: 'home', icon: '🏠', name: 'บ้านของฉัน', money: 300, gems: 2, steps: [
    { id: 'go', text: 'กลับบ้าน (นั่งวินมอไซค์/รถเมล์ หรือเดินไปเอง)', did: ['gohome', 'hbed', 'hplace', 'hstair', 'decor', 'hstyle'] },
    { id: 'furn', text: 'จัดวางเฟอร์นิเจอร์ 1 ชิ้น (ในบ้าน กดปุ่ม 🛋️ จัดบ้าน)', did: ['hplace', 'decor'] },
    { id: 'bed', text: 'นอนบนเตียงที่บ้าน เติมพลังเต็ม', did: ['hbed.sleep'] }] },
  { id: 'pet', icon: '🐶', name: 'สัตว์เลี้ยง', money: 300, gems: 2, steps: [
    { id: 'have', text: 'มีสัตว์เลี้ยงตัวแรก (รอไข่ฟัก หรือแวะ 🐾 ร้านสัตว์เลี้ยง)', chk: a => (a.pets || []).length > 0, go: 'petshop1' },
    { id: 'call', text: 'เรียกสัตว์เลี้ยงออกมาเดินด้วย หรือดูแลมัน (มือถือ → สัตว์เลี้ยง)', did: ['pet.call', 'pet.leash', 'petcare'], open: 'pets' }] },
  { id: 'friend', icon: '📱', name: 'เพื่อนและโซเชียล', money: 400, gems: 3, steps: [
    { id: 'post', text: 'โพสต์ชีวิตบุ๊ก 1 โพสต์ (มือถือ → 📘 ชีวิตบุ๊ก)', did: ['idea.post'], open: 'ideas' },
    { id: 'phone', text: 'แลกเบอร์กับผู้เล่นคนอื่น (แตะตัวผู้เล่น → แลกเบอร์)', did: ['contact_add', 'fbadd'], chk: a => (a.contacts || []).length > 0 },
    { id: 'visit', text: 'ไปเที่ยวบ้านคนอื่น (มือถือ → บ้านเพื่อน)', did: ['homevisit', 'visit', 'estate.visit', 'friendgo'] }] },
  { id: 'folk', icon: '🏘️', name: 'ชาวเมือง', money: 400, gems: 3, steps: [
    { id: 'talk', text: 'คุยกับชาวเมือง (มือถือ → ชาวเมือง)', did: ['folktalk'], open: 'folks' },
    { id: 'gift', text: 'ให้ของขวัญชาวเมือง 1 ชิ้น ยิ่งสนิทยิ่งได้รางวัล', did: ['folkgift'], open: 'folks' },
    { id: 'do', text: 'ทำกิจกรรมหรือช่วยงานชาวเมือง 1 ครั้ง', did: ['folkdo'], open: 'folks' }] },
  { id: 'food', icon: '🌱', name: 'สวนและครัว', money: 500, steps: [
    { id: 'plant', text: 'ปลูกผักในสวนหลังบ้าน (ในบ้าน → 🌱 สวน)', did: ['yfarm.plant'] },
    { id: 'cook', text: 'ทำอาหาร 1 จานที่ 🍳 ครัวใหญ่', did: ['q.cook', 'kitchen.cook'], go: 'kitchen' }] },
  { id: 'move', icon: '🛵', name: 'เดินทาง', money: 500, gems: 3, steps: [
    { id: 'bus', text: 'นั่ง 🚌 รถเมล์ 99 หรือ 🏍️ วินมอไซค์ ไปที่อื่นเร็วๆ', did: ['transit'], go: 'win_square' },
    { id: 'ride', text: 'ขี่รถของตัวเอง (ปุ่ม 🛵 ขี่รถ · ไม่มีรถ? ดูที่ 🚗 โชว์รูมรถ)', chk: a => !!a.ride }] },
  { id: 'temple', icon: '🛕', name: 'วัด', money: 300, gems: 2, steps: [
    { id: 'pray', text: 'ไหว้พระขอพรที่วัด (ได้บุญ อารมณ์ดีขึ้น)', did: ['wpray.pray'], go: 'wat_pray' },
    { id: 'siamsi', text: 'เขย่าเซียมซีเสี่ยงทาย', did: ['siamsi.shake'], go: 'wat_siamsi' }] },
  { id: 'fun', icon: '🎟️', name: 'ดวงและความสนุก', money: 500, gems: 3, steps: [
    { id: 'lotto', text: 'ซื้อลอตเตอรี่ 1 ใบ (คนขายลอตเตอรี่ในเมือง หรือเมนู ☰)', did: ['lotto.buy'], go: 'lotto' },
    { id: 'tarot', text: 'ดูดวงไพ่ทาโรต์ 🔮', did: ['fortune.read'], go: 'fortune' },
    { id: 'game', text: 'เล่นตู้คีบตุ๊กตาหรือตู้เกม 1 ตา', did: ['claw.start', 'arcm.start', 'arcade.buy', 'fairgame.start'], go: 'clawst' }] },
  { id: 'town', icon: '🤝', name: 'สังคมเมือง', lv: 3, money: 800, gems: 5, steps: [
    { id: 'req', text: 'ชวนผู้เล่นคนอื่นทำอะไรด้วยกัน (แตะตัวผู้เล่น)', did: ['req'] },
    { id: 'market', text: 'ซื้อหรือลงขายของที่ 🏪 ตลาดกลาง', did: ['market.buy', 'market.list', 'market.bid', 'market.sell', 'market.npcbuy', 'market.fill'], go: 'market' },
    { id: 'gang', text: 'ดูแก๊งในเมือง (มือถือ → 🏴 แก๊ง)', did: ['gang'], open: 'gang' }] },
  { id: 'pro', icon: '💍', name: 'ชีวิตขั้นสูง', lv: 5, money: 1000, gems: 5, steps: [
    { id: 'stock', text: 'ลงทุนการ์ดบริษัท 1 ตัว (🏦 ธนาคาร หรือมือถือ)', did: ['stock.buy', 'bank.stock'], go: 'bank' },
    { id: 'school', text: 'เรียนที่ 🎓 มหาวิทยาลัย เพิ่มวุฒิ ได้งานดีขึ้น', did: ['school.enroll', 'school.class', 'school.learn'], chk: a => (a.licenses || []).length > 0 || !!a.enrolled, go: 'school' },   // already graduated counts (nothing left to enrol in)
    { id: 'love', text: 'จีบชาวเมืองที่ชอบ 💘 (สนิทถึงขั้น "เหมือนครอบครัว" ก่อน · มือถือ → ชาวเมือง)', did: ['folklove'], chk: a => !!(a.npcLove || a.spouse), open: 'folks' }] },
];
const END = { money: 2000, gems: 20 };

// who gets the guide: anyone who finished the starter path (old players never saw it: they keep playing as they were)
function start(a, t) {
  if (a.tg || !a.nb || !a.nb.done) return false;
  a.tg = { c: 0, s: {}, t0: t }; return true;
}
const hit = (st, key) => !!key && (st.did || []).some(d => key === d || key.startsWith(d + '.'));
const locked = (ch, lv) => (ch.lv || 0) > (lv || 1);
// one action (or a state check when key is empty): ticks steps of the current chapter only.
// Returns null, or { got: [steps], fin: finished chapter or null, all: whole guide just finished }
function step(a, key, lv, t) {
  const S = a.tg; if (!S || S.done) return null;
  const ch = CH[S.c]; if (!ch || locked(ch, lv)) return null;
  const got = [];
  for (const st of ch.steps) {
    if (S.s[st.id]) continue;
    let ok = hit(st, key); if (!ok && st.chk) try { ok = !!st.chk(a); } catch { }
    if (ok) { S.s[st.id] = 1; got.push(st); }
  }
  if (!got.length) return null;
  const fin = ch.steps.every(st => S.s[st.id]);
  if (fin) { S.c++; S.s = {}; if (S.c >= CH.length) S.done = t; }
  return { got, fin: fin ? ch : null, all: !!(fin && S.done) };
}
function skip(a, t) { if (!a.tg || a.tg.done) return false; a.tg.done = t; a.tg.skip = 1; return true; }
// what the phone gets
const view = a => a.tg ? { c: a.tg.c, s: a.tg.s, done: a.tg.done || 0 } : null;
// the chapter list for the phone (no functions)
const pub = () => ({ ch: CH.map(({ id, icon, name, lv, money, gems, steps }) => ({ id, icon, name, lv: lv || 0, money, gems: gems || 0, steps: steps.map(({ id, text, go, open }) => ({ id, text, go, open })) })), end: END });

module.exports = { CH, END, start, step, skip, view, pub, hit, locked };
