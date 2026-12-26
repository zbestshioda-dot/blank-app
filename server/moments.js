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

// ☔ a friend knocks on your door on a rainy day · 🌌 a friend sits with you under the stars at night
// lines: '@' = the friend speaks, else narration. {n} = player, {who} = friend's short name
const VISIT_GAP = 7, STAR_GAP = 7, FRIEND_P = 10;   // FRIEND_P: friendship points for "เพื่อน"
const RAIN = {
  d_doctor: ['@ขอหลบฝนแป๊บนะ เพิ่งออกเวรมา ร่มก็ลืมไว้ที่โรงพยาบาล', '@แปลกดี ฝนตกทีไร หมอนึกถึงคืนที่พ่อพาไปดูเขากู้รถที่สะพาน', '@...ช่างเถอะ ขอนั่งเฉย ๆ สักพักได้ไหม หมอไม่ได้นั่งเฉย ๆ มานานมากแล้ว', 'หมอแพรหลับคาโซฟาไปสิบนาที ตื่นมาหน้าแดง ทำเป็นไม่มีอะไรเกิดขึ้น'],
  d_plant: ['@ป้าเดินผ่านมาพอดี เห็นไฟบ้านเปิดเลยแวะ', '@ต้นไม้ชอบฝนนะ แต่คนชอบมีใครสักคนนั่งด้วยตอนฝนตกมากกว่า', '@ฝนหยุดเมื่อไหร่ แวะไปร้านป้านะ ป้าจะเพาะต้นอ่อนไว้ให้ต้นนึง'],
  d_detective: ['@ไม่ได้มาสืบอะไรนะ ฉันแค่ไม่มีร่ม', '@...ก็ได้ ยอมรับ ฉันอยากรู้ว่าบ้านเธอตกแต่งยังไง อาชีพมันติดตัว', '@ชาร้อนนี่ดีนะ คดีไหนก็ไม่สำคัญเท่าชาร้อนตอนฝนตก'],
  d_guide: ['@ฝนตกแบบนี้ ไม่มีใครมาถึงเมืองหรอก พี่เลยว่าง', '@เลยมาทักทายคนที่มาถึงแล้วแทน 😊', '@ตอนน้องมาถึงวันแรก ฝนก็ตกแบบนี้เลยนะ จำได้ไหม... ไม่ได้สินะ ไม่เป็นไร พี่จำไว้ให้แล้ว'],
};
RAIN.somchai = ['@หมอแพรให้ลุงออกมาเดินเล่นได้แล้ว เดินมาถึงนี่ฝนตกพอดี', '@สามสิบปีที่หลับ ลุงคิดถึงเสียงฝนที่สุดเลย', '@...ขอนั่งฟังเงียบ ๆ อีกสักพักนะ'];
const RAIN_ANY = ['@ฝนตกหนักเลย ขอหลบด้วยคนนะ', '@จริง ๆ ไม่ได้ผ่านมาหรอก ตั้งใจมาหานั่นแหละ', '@อยู่คนเดียววันฝนตกมันเหงาน่ะ นั่งคุยกันจนฝนหยุดนะ'];
const STARS = {
  d_doctor: ['@ดาวดวงนั้นสว่างจัง หมอตั้งชื่อให้มันว่า "เตียงศูนย์"', '@เพราะทุกคืนที่เข้าเวร หมอจะมองมันแล้วขอให้คนไข้ตื่น', '@เด็ก ๆ คงว่าหมอเพ้อ แต่หมอว่ามันได้ยินนะ'],
  d_plant: ['@ตอนสาว ๆ ป้าเป็นเสมียนเทศบาล นั่งคัดทะเบียนบ้านจนดึกทุกคืน', '@แปลกนะ ทุกบ้านในเมืองนี้ลงทะเบียนวันเดียวกันหมด', '@แล้วก็มีบ้านว่างหลังนึง ช่องเจ้าของเขียนว่า "ที่นั่ง 13"... ป้าไม่เคยบอกใครเลยนะ'],
  d_detective: ['@ในแฟ้มแดงของฉัน มีกระดาษแผ่นนึงที่ไม่เคยอ่านให้ใครฟัง', '@คำให้การของเด็กผู้หญิงคนนึง: "พี่ที่นั่ง 13 บอกให้หนูจับราวไว้"', '@ดาวคืนนี้เยอะดีนะ เหมือนคืนที่ฉันได้กระดาษแผ่นนั้นมา'],
  d_guide: ['@ตอนพี่มาถึงที่นี่ใหม่ ๆ พี่นั่งนับดาวทุกคืน', '@นับได้สิบสองดวง แล้วก็ดวงที่สิบสาม หรี่ ๆ เกือบมองไม่เห็น', '@พี่ไม่ได้บอกใคร... แต่พี่ภาวนาให้ดวงนั้นไม่ดับนะ'],
};
STARS.somchai = ['@คืนก่อนขึ้นรถ ลุงสัญญากับฟ้าใสว่าจะพาไปดูดาวที่ทะเล', '@สามสิบปีผ่านไป... ยังไม่ได้ไปเลย', '@ถ้าเจ้าของกระดาษพับกลับมาเอาคืนเมื่อไหร่ ลุงจะไปทะเลกับฟ้าใสสักที'];
const STARS_ANY = ['@ดาวเยอะจังคืนนี้ นั่งดูด้วยกันหน่อยไหม', '@รู้ไหม เราไม่ค่อยได้คุยเรื่องแบบนี้กับใครเลย', '@...ไม่ต้องพูดอะไรก็ได้นะ แค่นั่งด้วยกันก็พอ'];

const pickFriend = (folk, defs, rnd = Math.random) => { const ids = Object.entries(folk || {}).filter(([id, f]) => defs[id] && (f.p || 0) >= FRIEND_P).map(([id]) => id); return ids.length ? ids[Math.floor(rnd() * ids.length)] : null; };
function visitDue(a, today, rain, home) { const m = st(a); return rain && home && today - (m.vD ?? -99) >= VISIT_GAP; }
function starDue(a, today, night, outdoors, rnd = Math.random) { const m = st(a); return night && outdoors && today - (m.sD ?? -99) >= STAR_GAP && rnd() < 0.15; }
// the scene lines for msShow: [{ s: id, x }] / [{ x }]
function scene(kind, id, who, player) {
  const src = (kind === 'rain' ? RAIN : STARS)[id] || (kind === 'rain' ? RAIN_ANY : STARS_ANY);
  const open = kind === 'rain' ? { x: `ก๊อก ก๊อก... ${who}ยืนตัวเปียกฝนอยู่หน้าประตูบ้าน` } : { x: `${who}เดินมานั่งข้าง ๆ แล้วชี้ขึ้นไปบนฟ้า` };
  return [open, ...src.map(l => l[0] === '@' ? { s: id, x: l.slice(1).replaceAll('{n}', player) } : { x: l.replaceAll('{n}', player) })];
}

// 🎪 something unexpected at the town festival (event 'festival'): one surprise per festival day, outdoors in town
const FEST = [
  { id: 'lost', who: 'mprang', title: '🎪 เด็กหลงในงาน', money: 300, lines: [
    'เสียงประกาศดังทั่วงาน: "น้องมะปราง พลัดหลงกับผู้ปกครอง"', 'คุณเห็นสติกเกอร์ดาวแปะเป็นทางยาวไปทางน้ำพุ',
    '@mprang:พี่! หนูทำทางไว้ให้พี่เงาตามมา... แต่พี่มาแทนก็ได้ 😆', 'คุณจูงมือน้องกลับไปส่งที่ซุ้มประกาศ'] },
  { id: 'dark', who: 'd_mechanic', title: '🎪 ไฟดับกลางงาน', money: 300, lines: [
    'ปุ๊ง! ไฟทั้งงานดับพรึ่บ คนกรี๊ดกันลั่น', '@d_mechanic:ใครมีไฟฉายบ้าง! ส่องตู้ไฟให้ทีเร็ว!', 'คุณส่องไฟให้ช่างเปี๊ยกต่อสายอยู่สิบนาที',
    'ระหว่างนั้นทั้งงานแหงนมองฟ้า ดาวเต็มฟ้าเลย ไม่มีใครอยากให้ไฟติดเร็วนัก', '@d_mechanic:ติดแล้ว! ...เอ๊ะ ทำไมคนโห่ล่ะ 😅'] },
  { id: 'cat', who: 'd_market', item: 'sausage', title: '🎪 แมวขโมยไส้กรอก', money: 200, lines: [
    '@d_market:เฮ้ย! แมวคาบไส้กรอกเจ๊ไปทั้งพวง!', 'คุณวิ่งตามแมวลอดใต้ซุ้มไปถึงหลังตลาด', 'แมวแม่ลูกอ่อนวางไส้กรอกให้ลูกสี่ตัวกิน',
    '@d_market:...โธ่ ถ้าหิวก็มาขอดี ๆ สิ (เจ๊แอบหยิบให้อีกพวง)', '@d_market:เอ้า อันนี้ของเธอ ค่าวิ่งไล่แมว'] },
];
function festDue(a, today, fest, outdoors, rnd = Math.random) { const m = st(a); return fest && outdoors && m.fD !== today && rnd() < 0.1; }
function festPick(a, rnd = Math.random, sees = () => true) { const m = st(a), ALL = FEST.filter(f => sees(f.who)), left = ALL.filter(f => !(m.fs || []).includes(f.id)), pool = left.length ? left : ALL; return pool[Math.floor(rnd() * pool.length)]; }
function festSent(a, today, f) { const m = st(a); m.fD = today; m.fs = [...new Set([...(m.fs || []), f.id])]; }
const festLines = (f, player) => f.lines.map(l => { const r = /^@([a-z_0-9]+):(.*)$/.exec(l); return r ? { s: r[1], x: r[2].replaceAll('{n}', player) } : { x: l.replaceAll('{n}', player) }; });

const OFF = true;   // full-screen moment scenes (🌌 stars, ☔ rain guest, 🎪 fair surprise) switched off: the user asked (17 Dec)
module.exports = { OFF, FEST, festDue, festPick, festSent, festLines, pickFriend, visitDue, starDue, scene, FRIEND_P, CLOUD, CLOUD_FROM, CLOUD_GIFT, ANNIV, cloudDue, cloudSent, annivDue, annivSent, closest, shortName, annivText };
