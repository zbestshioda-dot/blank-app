'use strict';
// 🥚 hidden Easter eggs (19 discoverable secrets: secret numbers, chat phrases, weather/time, funny moments, viral mysteries)
// Pure helpers so eggs.test.js can test every rule without booting the server.
const HOOD_LINES = [
  '«ท่อน 1/5» "คืนนั้นบนรถสาย 99... ไม่ได้มีผู้โดยสารแค่ 13 คน"',
  '«ท่อน 2/5» "คนที่ 14 ลงจากรถก่อนถึงสะพาน... พร้อมกระเป๋าเหล็กใบหนึ่ง"',
  '«ท่อน 3/5» "หมอกพิษฝั่งตะวันตกไม่ได้เกิดจากธรรมชาติ แต่มันรั่วมาจากกระเป๋าใบนั้น"',
  '«ท่อน 4/5» "คนไข้เตียงศูนย์จำหน้าคนที่ 14 ได้... นั่นคือเหตุผลที่เขาไม่ยอมตื่น"',
  '«ท่อน 5/5» "ถ้าอ่านครบทั้ง 5 ท่อนแล้ว... ลองมองรอบๆ เมืองดีๆ เขาอาจยืนอยู่ใกล้กว่าที่คิด"',
];

const DEFS = {
  phone_99:     { ic: '🚌', title: 'สาย 99 ที่นั่ง 13',        gems: 5,  joy: 6,  text: '📞 "สถานีต่อไป... ชีวิตนี้เลือกได้ กรุณาตรวจตั๋วของคุณก่อนลงจากรถ"' },
  phone_00:     { ic: '🏥', title: 'สัญญาณจากเตียงศูนย์',      gems: 3,  joy: 4,  text: '📞 "ตึ๊ก... ตึ๊ก... เสียงชีพจรช้าๆ ดังลอดสาย... ยังไม่ถึงเวลาตื่น..."' },
  phone_11:     { ic: '🛠️', title: 'สายด่วนผู้สร้างเมือง',     gems: 3,  joy: 15, text: '📞 "ฮัลโหล! แอดมินกำลังซดกาแฟแก้วที่ห้าแก้บั๊กให้อยู่ครับ ขอบคุณที่เล่นนะ!"' },
  phone_self:   { ic: '🪞', title: 'เสียงสะท้อนจากอีกฝั่ง',     gems: 3,  joy: 10, text: '📞 "ฮัลโหล?... ทำไมเสียงปลายสายเหมือนคุณเป๊ะเลยล่ะ?"' },
  phone_666:    { ic: '☎️', title: 'เบอร์ต้องห้าม 666666',     gems: 5,  joy: 5,  scary: 1, text: '📞 "สวัสดี {name}... ทำงาน{job} มีเงินติดตัว {money} เองเหรอ? คืนนี้ระวังข้างหลังด้วยล่ะ..."' },
  chat_99:      { ic: '🚌', title: 'เสียงแตรตีสามสามสิบเจ็ด',   gems: 5,  joy: 8,  text: 'เสียงแตรรถเมล์ดังแผ่วๆ ผ่านสายลม ทั้งที่หน้าศาลาประชาคมไม่มีรถจอดอยู่เลย...' },
  chat_sathu:   { ic: '🙏', title: 'จิตใจผ่องใส',              gems: 3,  joy: 10, virtue: 5, text: 'เสียงระฆังวัดดังกังวานเบาๆ เหมือนหลวงพ่อรับรู้คำอธิษฐานของคุณ' },
  chat_who:     { ic: '👻', title: 'เสียงตอบกลับในความมืด',    gems: 5,  joy: 5,  scary: 1, text: 'มีเสียงกระซิบแผ่วๆ ข้างหู: "ฉันอยู่นี่... {name}"' },
  chat_hbd:     { ic: '🎂', title: 'คำอวยพรที่จำไม่ลืม',       gems: 5,  joy: 12, text: '{npc}ยิ้มกว้างจนตาหยี! "ขอบคุณที่จำวันเกิดได้นะ!" (สนิทกันมากขึ้น!)' },
  lake_watch:   { ic: '⌚', title: 'นาฬิกาหยุดตอน 03:37',      gems: 8,  joy: 10, text: 'เบ็ดของคุณเกี่ยวนำนาฬิกาข้อมือเก่าขึ้นมาจากก้นทะเลสาบ เข็มหยุดค้างที่ 03:37 พอดี...' },
  wish_rain:    { ic: '🌧️', title: 'เหรียญเปียกฝนนำโชค',       gems: 5,  joy: 15, text: 'หยดฝนกระทบเหรียญกลางอากาศเป็นประกาย น้ำพุรับคำขอพรของคุณเป็นพิเศษ!' },
  free_soul:    { ic: '🎣', title: 'อิสระเหนือระบบ',          gems: 5,  joy: 12, text: 'ไม่สมัครงานเลยครบ 7 วัน แต่ยังอยู่รอดได้สบาย ๆ พี่โจ้เดินมาแซว: "ใช้ชีวิตคุ้มกว่าผมอีกนะเนี่ย"' },
  zero_cash:    { ic: '💸', title: 'ผู้รอดชีวิตแห่ง Lifetown', gems: 5,  joy: 10, cash: 100, text: 'เงินเหลือ 0 LC เป๊ะ! ป้าสมใจแอบยัดเงินใส่กระเป๋าให้ 100 LC "อย่าเพิ่งท้อนะลูก!"' },
  fish_unlucky: { ic: '🥫', title: 'นักสู้แห่งท้องทะเล',       gems: 3,  joy: 10, text: 'ดวงกุดติดกัน 5 รอบแต่ยังไม่ยอมแพ้! น้าเล็กปรบมือให้กำลังใจจากฝั่ง' },
  wish_10:      { ic: '⛲', title: 'ขอพรจนเทวดาเหนื่อย',       gems: 3,  joy: 10, text: 'โยนเหรียญครบโควตาของวันนี้แล้ว! "ขอเยอะขนาดนี้ เดี๋ยวเทวดาทำไม่ทันนะ!"' },
  ritual_3:     { ic: '🕯️', title: 'พิธีกรรมตี 3:37',          gems: 15, joy: 12, hood: 1, scary: 1, text: 'น้ำพุกลางเมืองสั่นสะเทือน... เงาในชุดฮู้ดปรากฏขึ้นชั่วพริบตา: "พวกเธอทั้ง 3 คนเรียกฉันทำไม..."' },
  signal_0337:  { ic: '📡', title: 'ผู้รับสัญญาณ 03:37',       gems: 20, joy: 15, scary: 1, text: 'คุณคือคนแรกของเมืองที่ตอบรับสัญญาณแทรกจากสาย 99! เสียงปลายสายพูดว่า: "เจอกันที่ป้ายนะ {name}"' },
  mirror_self:  { ic: '🪞', title: 'ร่างแยกของตัวเอง',         gems: 10, joy: 5,  scary: 1, text: 'ข้อความแชทเด้งขึ้นมาจากชื่อของคุณเอง: "อย่าหันหลังกลับมานะ {name}... ฉันกำลังเดินตามเธออยู่"' },
  hood_5:       { ic: '🕯️', title: 'บันทึกปริศนาชายชุดฮู้ด',   gems: 10, joy: 8,  hood: 1, scary: 1, text: '{clue}' },
};
const TOTAL = Object.keys(DEFS).length;

function storeOf(a) {
  a.egg = a.egg || {};
  a.egg.x = a.egg.x || {};
  return a.egg.x;
}

// unlock an egg once per account; counts tracks global first-finder rank per egg id
function trigger(a, id, vars = {}, repeat = false, counts = null) {
  const def = DEFS[id]; if (!def) return null;
  const st = storeOf(a), isNew = !st[id];
  if (!isNew && !repeat) return null;
  let rank = 0;
  if (isNew) {
    st[id] = Date.now();
    if (counts) { counts[id] = (counts[id] || 0) + 1; rank = counts[id]; }
  }
  let text = def.text;
  for (const [k, v] of Object.entries(vars)) text = text.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v ?? ''));
  return {
    k: 'fun', id, ic: def.ic, title: def.title, text, isNew: isNew ? 1 : 0,
    scary: def.scary ? 1 : 0, hood: def.hood ? 1 : 0, rank,
    gems: isNew ? (def.gems || 0) : 0,
    cash: isNew ? (def.cash || 0) : 0,
    joy: isNew ? (def.joy || 0) : (repeat ? Math.min(5, def.joy || 0) : 0),
    virtue: isNew ? (def.virtue || 0) : 0,
    got: Object.keys(st).length, total: TOTAL,
  };
}

// 📞 check secret phone numbers; returns { id, hint? } or null
function checkPhone(phone, selfPhone, hour) {
  const p = String(phone || '').replace(/\D/g, '');
  if (!p) return null;
  if (p === '990013') {
    if (hour >= 3 && hour < 4) return { id: 'phone_99' };
    return { hint: '📞 สายเงียบสนิท... มีเสียงซ่าเบาๆ เหมือนสายนี้จะติดเฉพาะช่วงตี 3–4 (เวลาในเกม)' };
  }
  if (p === '000000') return { id: 'phone_00' };
  if (p === '111111') return { id: 'phone_11' };
  if (p === '666666') return { id: 'phone_666' };
  if (selfPhone && p === String(selfPhone)) return { id: 'phone_self' };
  return null;
}

// 💬 check secret local-chat phrases
function checkChat(text, ctx) {
  const t = String(text || '').trim();
  if (!t) return null;
  if (t.includes('เปิดประตู') && ctx.nearFountain && ctx.hour >= 3 && ctx.hour < 4) {
    return { id: 'ritual_3' };
  }
  if ((t.includes('สาย 99') || t.includes('สาย99') || t.includes('ที่นั่ง 13') || t.includes('ที่นั่ง13')) && ctx.nearSquare && ctx.hour >= 3 && ctx.hour < 4) {
    return { id: 'chat_99' };
  }
  if (t.includes('สาธุ') && ctx.inTemple) {
    return { id: 'chat_sathu', daily: true };
  }
  if (t.includes('ใครกันแน่') && (ctx.inTemple || ctx.inToxic) && ctx.rain && (ctx.hour >= 19 || ctx.hour < 5)) {
    return { id: 'hood_5' };
  }
  if ((t.includes('ใครอยู่ตรงนั้น') || t.includes('ใครอยู่ตรงนี้')) && (ctx.inHaunt || (ctx.inToxic && (ctx.hour >= 19 || ctx.hour < 5)))) {
    return { id: 'chat_who' };
  }
  if ((t.includes('สุขสันต์วันเกิด') || /hbd/i.test(t)) && ctx.bdayNpc) {
    return { id: 'chat_hbd', npc: ctx.bdayNpc };
  }
  return null;
}


const BOOK = [
  { id: 'phone_99', icon: '📞', title: 'สายจากรถเมล์ 99', hint: 'ลองโทรเลขสายรถเมล์+ที่นั่ง ช่วงตี 3–4' },
  { id: 'phone_00', icon: '☎️', title: 'หมายเลขศูนย์ทั้งหมด', hint: 'กดโทรเลข 0 หกตัว' },
  { id: 'phone_11', icon: '🚨', title: 'สายด่วนปริศนา', hint: 'กดโทรเลข 1 หกตัว' },
  { id: 'phone_self', icon: '🪞', title: 'เสียงของตัวเอง', hint: 'ลองโทรหาเบอร์โทรศัพท์ของตัวเอง' },
  { id: 'phone_666', icon: '👁️', title: 'คนที่รู้จักชื่อคุณ', hint: 'กดโทรเลขต้องห้าม 6 หกตัว' },
  { id: 'chat_99', icon: '🚌', title: 'คำต้องห้ามในแชท', hint: 'พิมพ์ชื่อสายรถเมล์หรือที่นั่งปริศนาในแชท' },
  { id: 'chat_sathu', icon: '🙏', title: 'เสียงสาธุที่วัด', hint: 'พิมพ์คำอนุโมทนาในแชทตอนอยู่วัด' },
  { id: 'chat_who', icon: '🕯️', title: 'เสียงตอบรับในความมืด', hint: 'ถามในแชทว่า "ใครอยู่ตรงนั้น" ตอนกลางคืน' },
  { id: 'chat_hbd', icon: '🎂', title: 'อวยพรวันเกิดชาวเมือง', hint: 'พิมพ์สุขสันต์วันเกิดให้ชาวเมืองในวันเกิดของเขา' },
  { id: 'lake_watch', icon: '🌊', title: 'ทะเลสาบตี 03:37', hint: 'ยืนริมทะเลสาบตอนเวลา 03:37 น.' },
  { id: 'wish_rain', icon: '☔', title: 'คำอธิษฐานกลางสายฝน', hint: 'โยนเหรียญอธิษฐานที่น้ำพุตอนฝนตก' },
  { id: 'free_soul', icon: '🎣', title: 'ว่างงานแต่ไม่ว่างใจ', hint: 'ใช้ชีวิตไม่สมัครงานเลย 7 วันในเกม' },
  { id: 'zero_cash', icon: '🪙', title: 'กระเป๋าว่างเปล่า 0 LC', hint: 'ถือเงินสดเหลือ 0 LC พอดีเป๊ะ' },
  { id: 'fish_unlucky', icon: '👢', title: 'นักตกขยะมืออาชีพ', hint: 'ตกได้ของขยะติดกันหลายครั้ง' },
  { id: 'wish_10', icon: '⛲', title: 'ศรัทธาแห่งน้ำพุ', hint: 'โยนเหรียญอธิษฐานที่น้ำพุครบ 10 ครั้ง' },
  { id: 'ritual_3', icon: '🔮', title: 'พิธีเปิดประตู 3 คน', hint: 'รวมคน 3 คนรอบน้ำพุแล้วพิมพ์ "เปิดประตู"' },
  { id: 'signal_0337', icon: '📡', title: 'สัญญาณตี 03:37', hint: 'ออนไลน์อยู่ในเมืองตอน 03:37 น.' },
  { id: 'mirror_self', icon: '👤', title: 'เงาในกระจกเที่ยงคืน', hint: 'สำรวจเมืองช่วงเที่ยงคืนตรง' },
  { id: 'hood_5', icon: '🧥', title: 'ปริศนาคนคลุมฮู้ด', hint: 'พิมพ์ถาม "ใครกันแน่" เพื่อสะสมคำใบ้ให้ครบ 5 ชิ้น' },
];

module.exports = { BOOK,  DEFS, HOOD_LINES, TOTAL, storeOf, trigger, checkPhone, checkChat };
