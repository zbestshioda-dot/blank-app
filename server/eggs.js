'use strict';
// 🥚 hidden Easter eggs (13 discoverable secrets: secret numbers, chat phrases, weather/time, funny moments)
// Pure helpers so eggs.test.js can test every rule without booting the server.
const DEFS = {
  phone_99:     { ic: '🚌', title: 'สาย 99 ที่นั่ง 13',        gems: 5,  joy: 6,  text: '📞 "สถานีต่อไป... ชีวิตนี้เลือกได้ กรุณาตรวจตั๋วของคุณก่อนลงจากรถ"' },
  phone_00:     { ic: '🏥', title: 'สัญญาณจากเตียงศูนย์',      gems: 3,  joy: 4,  text: '📞 "ตึ๊ก... ตึ๊ก... เสียงชีพจรช้าๆ ดังลอดสาย... ยังไม่ถึงเวลาตื่น..."' },
  phone_11:     { ic: '🛠️', title: 'สายด่วนผู้สร้างเมือง',     gems: 3,  joy: 15, text: '📞 "ฮัลโหล! แอดมินกำลังซดกาแฟแก้วที่ห้าแก้บั๊กให้อยู่ครับ ขอบคุณที่เล่นนะ!"' },
  phone_self:   { ic: '🪞', title: 'เสียงสะท้อนจากอีกฝั่ง',     gems: 3,  joy: 10, text: '📞 "ฮัลโหล?... ทำไมเสียงปลายสายเหมือนคุณเป๊ะเลยล่ะ?"' },
  chat_99:      { ic: '🚌', title: 'เสียงแตรตีสามสามสิบเจ็ด',   gems: 5,  joy: 8,  text: 'เสียงแตรรถเมล์ดังแผ่วๆ ผ่านสายลม ทั้งที่หน้าศาลาประชาคมไม่มีรถจอดอยู่เลย...' },
  chat_sathu:   { ic: '🙏', title: 'จิตใจผ่องใส',              gems: 3,  joy: 10, virtue: 5, text: 'เสียงระฆังวัดดังกังวานเบาๆ เหมือนหลวงพ่อรับรู้คำอธิษฐานของคุณ' },
  chat_who:     { ic: '👻', title: 'เสียงตอบกลับในความมืด',    gems: 5,  joy: 5,  text: 'มีเสียงกระซิบแผ่วๆ ข้างหู: "ฉันอยู่นี่... {name}"' },
  chat_hbd:     { ic: '🎂', title: 'คำอวยพรที่จำไม่ลืม',       gems: 5,  joy: 12, text: '{npc}ยิ้มกว้างจนตาหยี! "ขอบคุณที่จำวันเกิดได้นะ!" (สนิทกันมากขึ้น!)' },
  lake_watch:   { ic: '⌚', title: 'นาฬิกาหยุดตอน 03:37',      gems: 8,  joy: 10, text: 'เบ็ดของคุณเกี่ยวนำนาฬิกาข้อมือเก่าขึ้นมาจากก้นทะเลสาบ เข็มหยุดค้างที่ 03:37 พอดี...' },
  wish_rain:    { ic: '🌧️', title: 'เหรียญเปียกฝนนำโชค',       gems: 5,  joy: 15, text: 'หยดฝนกระทบเหรียญกลางอากาศเป็นประกาย น้ำพุรับคำขอพรของคุณเป็นพิเศษ!' },
  zero_cash:    { ic: '💸', title: 'ผู้รอดชีวิตแห่ง Lifetown', gems: 5,  joy: 10, cash: 100, text: 'เงินเหลือ 0 LC เป๊ะ! ป้าสมใจแอบยัดเงินใส่กระเป๋าให้ 100 LC "อย่าเพิ่งท้อนะลูก!"' },
  fish_unlucky: { ic: '🥫', title: 'นักสู้แห่งท้องทะเล',       gems: 3,  joy: 10, text: 'ดวงกุดติดกัน 5 รอบแต่ยังไม่ยอมแพ้! น้าเล็กปรบมือให้กำลังใจจากฝั่ง' },
  wish_10:      { ic: '⛲', title: 'ขอพรจนเทวดาเหนื่อย',       gems: 3,  joy: 10, text: 'โยนเหรียญครบโควตาของวันนี้แล้ว! "ขอเยอะขนาดนี้ เดี๋ยวเทวดาทำไม่ทันนะ!"' },
};
const TOTAL = Object.keys(DEFS).length;

function storeOf(a) {
  a.egg = a.egg || {};
  a.egg.x = a.egg.x || {};
  return a.egg.x;
}

// unlock an egg once per account; returns payload for client { k:'fun', ... } or null if already unlocked (unless repeat=true)
function trigger(a, id, vars = {}, repeat = false) {
  const def = DEFS[id]; if (!def) return null;
  const st = storeOf(a), isNew = !st[id];
  if (!isNew && !repeat) return null;
  if (isNew) st[id] = Date.now();
  let text = def.text;
  for (const [k, v] of Object.entries(vars)) text = text.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v ?? ''));
  return {
    k: 'fun', id, ic: def.ic, title: def.title, text, isNew: isNew ? 1 : 0,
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
  if (selfPhone && p === String(selfPhone)) return { id: 'phone_self' };
  return null;
}

// 💬 check secret local-chat phrases
function checkChat(text, ctx) {
  const t = String(text || '').trim();
  if (!t) return null;
  if ((t.includes('สาย 99') || t.includes('สาย99') || t.includes('ที่นั่ง 13') || t.includes('ที่นั่ง13')) && ctx.nearSquare && ctx.hour >= 3 && ctx.hour < 4) {
    return { id: 'chat_99' };
  }
  if (t.includes('สาธุ') && ctx.inTemple) {
    return { id: 'chat_sathu', daily: true };
  }
  if ((t.includes('ใครอยู่ตรงนั้น') || t.includes('ใครอยู่ตรงนี้')) && (ctx.inHaunt || (ctx.inToxic && (ctx.hour >= 19 || ctx.hour < 5)))) {
    return { id: 'chat_who' };
  }
  if ((t.includes('สุขสันต์วันเกิด') || /hbd/i.test(t)) && ctx.bdayNpc) {
    return { id: 'chat_hbd', npc: ctx.bdayNpc };
  }
  return null;
}

module.exports = { DEFS, TOTAL, storeOf, trigger, checkPhone, checkChat };
