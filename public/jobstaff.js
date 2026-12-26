'use strict';
// 👔 job staff NPCs (part of game.js, split out 12 Dec: the server puts it back in place, see server/static.js)
// ---- job staff: an NPC at every place that hires (plus the rod seller), each with its own talk spot next to the counter
// 🌊 พี่คลื่น in the bar with you, or gone from it less than a minute ago: all its owner says is this (same words in server/klun.js)
const KLUN_OWNER = 'คนนั้นน่ะเหรอ... เขามาจากเมืองอื่น'; let KLUN_T = -1e9;
function klunHere() { const m = P.get(myId), bar = m && areaOf(m.x, m.y)?.id === 'r_bar'; if (!bar) return false; for (const p of P.values()) if (p.kl && areaOf(p.x, p.y)?.id === 'r_bar') KLUN_T = performance.now(); return performance.now() - KLUN_T < 60e3; }
setInterval(() => { if (G && me) klunHere(); }, 3000);
const STAFF_DEF = {   // every officer looks like their painted portrait (NPC_FACE): gender, hair, clothes
  rancher:  { name: 'ลุงทุ่ง (เจ้าของฟาร์มปศุสัตว์)', short: 'ลุงทุ่ง', of: 'farmer', lk: { hair: 'silver' }, hi: 'มาช่วยลุงเลี้ยงไก่ หมู วัว ไหมหลาน! ให้อาหารแล้วรอเก็บไข่ รีดนม เอาไปขายตลาดได้เงินดีเลย', yes: 'ขยันดีหลาน! ไก่หิวแล้วนะ ไปให้อาหารที่เล้าเลย แล้วอย่าลืมปิดประตูฟาร์มด้วย สัตว์จะหนี' },
  templeboy: { name: 'พี่ตุ๋ย (เด็กวัดรุ่นพี่)', short: 'พี่ตุ๋ย', of: '-', lk: { hair: 'black', shirt: 'white', pants: '#3a3a3a' }, hi: 'เฮ้ย! มาช่วยงานวัดกับพี่ตุ๋ยไหม ได้บุญ ได้เงิน แถมได้กินขนมวัด... ครบสามเด้ง!', yes: 'หลวงพ่อฝากงานไว้แล้ว รับเลย! เดี๋ยวพี่กวาดลานรอ ฟึ่บ ฟึ่บ 🧹' },
  undertaker: { name: 'ลุงสัป (สัปเหร่อประจำวัด)', short: 'ลุงสัป', of: '-', lk: { hair: 'silver', shirt: '#262626', pants: '#262626' }, hi: 'หลานกลัวผีไหม... ถ้าไม่กลัว มาเป็นสัปเหร่อกับลุงสิ งานเงียบ แต่ใจสงบนะ', yes: 'คืนนี้มีงาน เตรียมตัวให้พร้อม... ไม่ต้องกลัว ผีแถวนี้รู้จักลุงหมดแล้ว' },
  mechanic: { name: 'ช่างเปี๊ยก (อู่หน้าโชว์รูม)', short: 'ช่างเปี๊ยก', of: '-', lk: { hair: 'black', shirt: '#2d3d66', pants: '#2d3d66' }, hi: 'โย่! รถเสียเต็มเมือง เสียงเครื่องมันร้องเรียกช่างอยู่ มาช่วยพี่ฟังหน่อยดิ', yes: 'มีรถรอซ่อมอยู่ คว้าประแจแล้วลุย! ฟังเสียงเครื่องดีๆ มันบอกเองว่าเจ็บตรงไหน' },
  thug: { name: 'เสี่ยเสือ (ลูกพี่ประจำตลาด)', short: 'เสี่ยเสือ', of: 'songkran', lk: { hair: 'black' }, hi: 'อยากเป็นนักเลงเหรอ? จำไว้ นักเลงจริงต้องใจดี... แล้วต้องโทรหาแม่ทุกวันด้วยเว้ย', yes: 'มีเรื่องให้เคลียร์ ไปจัดการหน่อย ใช้ปากนะ ห้ามใช้มือ! ไม่งั้นแม่พี่ด่า' },
  detective: { name: 'ผู้กองเดช (สำนักงานนักสืบ)', short: 'ผู้กองเดช', of: 'detective', lk: { hair: 'black' }, hi: 'อืม... ผมสังเกตว่าคุณเดินมาจากทางจัตุรัส รองเท้ามีฝุ่นนิดหน่อย... สนใจมาเป็นนักสืบกับผมไหม?', yes: 'มีคดีใหม่เข้ามาพอดี หยิบแว่นขยาย เติมกาแฟ แล้วไปกันเลย' },
  photographer: { name: 'พี่โฟกัส (สตูดิโอถ่ายภาพ)', short: 'พี่โฟกัส', of: 'photog', lk: { hair: 'brown' }, hi: 'เดี๋ยว! อย่าขยับ... แสงตอนนี้สวยมาก ชอบถ่ายรูปไหม มาเป็นช่างภาพกับพี่สิ', yes: 'มีลูกค้าจ้างถ่ายรูป รับงานเลย ไปเก็บความทรงจำให้คนอื่นกัน แชะ! 📸' },
  courier: { name: 'พี่ด่วน (หัวหน้าส่งพัสดุ)', short: 'พี่ด่วน', of: '-', g: 'm', lk: { hair: 'brown', shirt: '#2b3552', pants: '#2b3552' }, hi: 'ด่วน! ด่วน! ไม่มีใบขับขี่ก็ส่งของได้นะ เดินส่งเอา ได้เงินแถมหุ่นดี!', yes: 'พัสดุมาลงแล้ว! ไปๆ ส่งให้ไวกว่าพี่ให้ได้ ...ซึ่งยากนะ บอกไว้ก่อน' },
  office:   { name: 'คุณนภา (ฝ่ายบุคคล)', short: 'คุณนภา', g: 'f', lk: { hair: 'brown', shirt: 'white' }, hi: 'สวัสดีค่ะ~ ไทยเทครับคนเก่งๆ อยู่นะคะ มาเป็นเพื่อนร่วมงานกับนภาไหม? มีขนมแบ่งด้วยนะ 🍪', yes: 'เข้างาน 8 โมงตรงนะคะ... ถ้ามาสาย นภาจะงอน งอนจริงด้วยนะ ไม่ได้ขู่' },
  fishing:  { name: 'น้าเล็ก (สมาคมประมง)', short: 'น้าเล็ก', lk: { hair: 'silver' }, hi: 'ว่าไงไอ้หนู! มือใหม่ยังไม่มีเงิน? ซื้อเบ็ดคันละ 150 LC ไปตกปลาขายสิ หาเงินง่ายสุดแล้ว!', yes: 'ทุ่นจมเมื่อไหร่ ตวัดเลยนะ! แล้วค่อยๆ เย่อมันเข้ามา... ใจเย็นๆ ปลามันก็เหนื่อยเหมือนกัน' },
  merchant: { name: 'เฮียชัย (เจ้าของโรงประมูล)', short: 'เฮียชัย', of: '-', lk: { hair: 'brown', shirt: '#2f7d50', pants: '#3a3a3a' }, hi: 'อ้าว ลื้อมาแล้ว! มาประมูลกับเฮียไหม ล็อตใหม่ขึ้นเวทีตลอด... ป๊อก! เอ้ย ยังไม่ได้ขาย ติดมือ', yes: 'ซื้อถูกขายแพง แต่อย่าโลภนะลื้อ เฮียเจ็บมาเยอะแล้ว ป๊อก! ...อันนี้ตั้งใจ' },
  doctor:   { name: 'หมอแพร (ผอ.โรงพยาบาล)', short: 'หมอแพร', g: 'f', lk: { hair: 'brown' }, hi: 'สวัสดีค่ะ โรงพยาบาลยังขาดหมออยู่ มีหูฟังแพทย์แล้วมาช่วยกันได้เลยนะคะ ...ว่าแต่วันนี้ดื่มน้ำหรือยังคะ?', yes: 'มีเคสที่ ICU เมื่อไหร่ รีบไปช่วยเลยค่ะ... แต่หมอสั่ง: พักด้วย! หมอเป็นห่วงนะคะ' },
  chef:     { name: 'เชฟหมี (หัวหน้าครัวใหญ่)', short: 'เชฟหมี', of: 'chef', lk: { hair: 'black' }, hi: 'รักการทำอาหารไหม! มาเป็นเชฟกับพี่หมี ทำอาหารขายได้ราคาดีกว่าคนทั่วไป... แล้วพี่สอนใส่พริกให้ด้วย 🌶️', yes: 'มาแล้วเหรอเชฟ! วันนี้งานเพียบ รับภารกิจเลย ครัวพี่ร้อนแต่ใจพี่ร้อนกว่า!' },
  rider:    { name: 'พี่ต่อ (หัวหน้าไรเดอร์)', short: 'พี่ต่อ', of: '-', lk: { hair: 'black', shirt: '#237040', pants: '#222222' }, hi: 'มาวิ่งส่งอาหารกัน ลมเย็นๆ ตอนกลางคืน! ยังไม่มีใบขับขี่ก็สมัครได้ แล้วค่อยไปสอบที่โชว์รูมรถ 3 ข้อ', yes: 'ออเดอร์เข้าเยอะ ดูในแอพเลย! ขับดีๆ นะ อย่าให้พี่แบงค์ต้องเรียกวิทยุตาม' },
  police:   { name: 'ผู้กองเอก (สถานีตำรวจ)', short: 'ผู้กองเอก', lk: { hair: 'black' }, hi: 'เมืองนี้ต้องการผู้พิทักษ์ มีวิทยุแล้วมาสมัครได้เลย ผมจะรอ... ด้วยสีหน้าจริงจัง', yes: 'มีแจ้งเหตุ 191 เมื่อไหร่ รีบไปเลย ผมเชื่อใจคุณ ...ระหว่างทางถ้าเจอรถไอติม บอกผมด้วย' },
  bartender: { name: 'เจ๊แอน (เจ้าของบาร์)', short: 'เจ๊แอน', of: '-', g: 'f', lk: { hair: 'black', shirt: 'black', pants: 'black' }, hi: 'ยินดีต้อนรับสู่บาร์ชิลล์ราตรีจ้า 🍸 เจ๊กำลังหาบาร์เทนเดอร์มือไวอยู่ ไม่ต้องมีวุฒิ ผสมเครื่องดื่มตามสูตรเป็นก็พอ สนใจไหม?', yes: 'เยี่ยม! ไปหลังเคาน์เตอร์เลย กดที่เคาน์เตอร์บาร์แล้วเริ่มผสมเครื่องดื่ม ลูกค้าสั่งตอนเธออยู่ก็ได้ทิปด้วยนะ 💵' },
  cashier:  { name: 'พี่แนน (ผู้จัดการร้าน)', short: 'พี่แนน', of: '-', g: 'f', lk: { hair: 'brown', shirt: '#2f8f55', pants: '#333333' }, hi: 'สวัสดีค่า~ ร้านเรารับแคชเชียร์อยู่นะ ไม่ต้องมีวุฒิ มาทำงานกับพี่แนนไหม ทีมเราน่ารักทุกคน!', yes: 'ถึงกะแล้ว! ไปยืนแคชเชียร์ ทอนเงินให้ถูก ยิ้มให้หวาน พี่แนนเชื่อมือเธอนะ' },
  monk:     { name: 'หลวงพ่อเย็น (เจ้าอาวาส)', short: 'หลวงพ่อเย็น', lk: {}, hi: 'เจริญพร โยม... อยากบวชเรียนศึกษาธรรมไหม ชีวิตเรียบง่าย แต่อิ่มใจนะ เย็นไว้ๆ', yes: 'ตื่นเช้าออกบิณฑบาต แล้วอย่าฉันหลังเที่ยงนะ ...อาตมาก็อดทนมาหลายสิบปีแล้ว เจริญพร' },
  teacher:  { name: 'อาจารย์ใหญ่สมศรี (มหาวิทยาลัย)', short: 'อ.สมศรี', of: 'scout', g: 'f', lk: { hair: 'black' }, hi: 'สวัสดีค่ะ มหาวิทยาลัยยังขาดอาจารย์อยู่ มีชอล์กสักแท่งก็มาช่วยสอนเด็กๆ กันได้เลยนะคะ', yes: 'วันนี้ไปช่วยสอนเด็กๆ ที่โต๊ะเรียนหน่อยนะคะ อย่าลืมตามน้องต้นด้วย โดดอีกแล้ว!' },
  beggar:   { name: 'ลุงจุก (ศาลาประชาคม)', short: 'ลุงจุก', lk: { hair: 'black', shirt: 'white', pants: 'brown' }, hi: 'ไม่มีงานทำก็มาเป็นขอทานกับลุงได้นะ วิ่งเก็บขยะที่ถังขยะ หรือนั่งขอทานก็ได้ ใครก็เป็นได้ ไม่จำกัดเงิน', yes: 'ใครบริจาคก็ขอบคุณเขาด้วยนะหลาน รอยยิ้มเรามีค่าเหมือนกัน... ลุงยิ้มฟรีมาสามสิบปีแล้ว' },
};
let STAFF = [], STAFF_AT = {};
function buildStaff() {
  STAFF = []; STAFF_AT = {};
  for (const s of G.stations.filter(x => x.type === 'staff')) {
    const d = STAFF_DEF[s.career]; if (!d) continue;
    const x = s.x, y = s.y - 0.35;
    const n = { id: 'staff_' + s.career, staff: 1, career: s.career, c: s.career, of: d.of || s.career, g: d.g || 'm', name: d.name, short: d.short, st: s.id, at: s.at, lk: { hair: 'brown', shirt: 'white', pants: 'gray', ...(d.lk || {}) },
      x, y, rx: x, ry: y, f: 6, dz: [], lineRaw: m => (m.career === s.career || s.career === 'fishing' && m.rod) ? d.yes : d.hi, line: m => ` ${unmood(n.lineRaw(m))}`, greetT: 0 };
    STAFF.push(n); STAFF_AT[s.id] = n;
  }
  { const s = G.stations.find(x => x.type === 'guide');   // the town guide by the fountain
    if (s) { const n = { id: 'guide', staff: 1, guide: 1, career: '', c: '', of: '', g: 'f', name: 'พี่ฟ้า (จุดแนะนำเมือง)', short: 'พี่ฟ้า', st: s.id, lk: { hair: 'black', shirt: 'yellow', pants: 'blue' },
      x: s.x, y: s.y - .35, rx: s.x, ry: s.y - .35, f: 6, dz: [], line: () => ` ${obOn() ? GUIDE_NEW : GUIDE_HI[Math.floor(performance.now() / 9000) % GUIDE_HI.length]}`, greetT: 0, icon: '💁' };
      STAFF.push(n); STAFF_AT[s.id] = n; } }
  { const s = G.stations.find(x => x.id === 'staff_doctor');   // 🧓 ลุงสมชาย recovering in the aisle in front of หมอแพร (not on bed 1: its ring took the button): shown once her story is done (the server lists him in FOLKS then)
    if (s) { const x = s.x + .9, y = s.y + 1.5; STAFF.push({ id: 'somchai', staff: 1, som: 1, career: '', c: '', of: '', g: 'm', name: 'ลุงสมชาย (คนไข้พักฟื้น)', short: 'ลุงสมชาย', st: s.id, lk: { hair: 'silver', shirt: 'white', pants: 'gray' },
      x, y, rx: x, ry: y, f: 6, dz: [], line: () => ` ${SOM_HI[Math.floor(performance.now() / 9000) % SOM_HI.length]}`, greetT: 0 }); } }
  // shopkeepers: stand by their counter; talking to them is the same as using the place
  for (const d of KEEPERS) {
    const s = G.stations.find(x => x.id === d.st); if (!s) continue;
    const x = s.x + d.dx, y = s.y + d.dy;
    const n = { id: 'keep_' + d.st, staff: 1, keeper: 1, career: d.c || '', c: d.c || '', of: d.of || '', name: d.name, short: d.short, st: s.id, g: d.g || 'm', lk: { hair: 'brown', shirt: 'white', pants: 'gray', ...(d.lk || {}) },
      x, y, rx: x, ry: y, f: 6, dz: [], line: () => ` ${n.cur || d.hi[0]}`, greetT: 0, icon: d.icon, his: d.hi, bl: d.bl || '' };
    STAFF.push(n); STAFF_AT[s.id] = n;
  }  for (const n of STAFF) { if (n.lk) Object.assign(n.lk, npcLookOf(n.name)); npcVary(n.lk, n.id + n.name, n.g); }   // 🎨 portrait looks first (public/npclooks.js)   // 🧑 each their own hair style / face / skin
}
// same picks as server/npclook.js (the walking townsfolk): from the id + name, the same every time, keeping what is set
function npcVary(lk, seed, g) {
  if (!lk || lk.hs && lk.face && lk.skin) return lk;
  let h = 2166136261; for (const c of String(seed)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } h >>>= 0;
  const f = g === 'f', HS = f ? ['f_bob', 'pony', 'f_bun', 'wavy', 'odango', 'swept', 'pony', 'f_bob'] : ['m_spiky', 'swept', 'm_wild', 'topknot', 'afro', 'wavy', 'm_spiky', 'swept'],
    FA = f ? ['f5', 'f6', 'f7', 'f8', 'f9', 'f11', 'f13', 'f17', 'f19', 'f12'] : ['f1', 'f2', 'f3', 'f4', 'f10', 'f14', 'f15', 'f16', 'f18', 'f20'], SK = ['warm', 'warm', 'warm', 'fair', 'light', 'light', 'brown', 'dark'];
  if (!lk.hs) lk.hs = HS[h % HS.length]; if (!lk.face) lk.face = FA[(h >>> 4) % FA.length]; if (!lk.skin) lk.skin = SK[(h >>> 9) % SK.length];
  return lk;
}
const KEEPERS = [   // shopkeepers, each matching their painted portrait (NPC_FACE)
  { st: 'gym', name: 'โค้ชบิ๊ก (เทรนเนอร์ฟิตเนส)', short: 'โค้ชบิ๊ก', icon: '💪', dx: 1.6, dy: .2, of: 'mechanic', lk: { hair: 'black' }, hi: ['มาเบิร์นกันหน่อย! วิ่งกับปั่นจักรยานช่วยเพิ่มเพดานพลังงานนะ', 'ยกเวทเพิ่มสุขภาพ โยคะช่วยผ่อนคลาย เลือกเลย!', 'หยุดออกกำลังนาน เพดานพลังงานจะค่อยๆ ลดนะ มาบ่อยๆ'] },
  { st: 'condo', name: 'คุณแพรว (นิติบุคคลคอนโด)', short: 'คุณแพรว', icon: '🏢', g: 'f', dx: 1.5, dy: .1, of: 'office', lk: { hair: 'black' }, hi: ['สวัสดีค่ะ ยินดีต้อนรับสู่ Life Condo ค่ะ เช่าห้องได้ที่เคาน์เตอร์นี้เลย', 'ห้องพักมีหลายสไตล์ให้เลือกนะคะ นอนแล้วฟื้นพลังงานด้วย', 'เช่าห้องแล้ว ขึ้นลิฟต์ทางขวามือได้เลยค่ะ'] },
  { st: 'workshop', name: 'ช่างโต (โรงช่างคราฟ)', short: 'ช่างโต', icon: '🔨', dx: 2.5, dy: -.3, lk: { hair: 'black', shirt: 'black', pants: 'jeans' }, hi: ['มาคราฟของที่ร้านไหนก็ไม่มีขายกัน! 🔨', 'ไม้ ผ้า เปลือกหอย คริสตัล... ได้ตอนตกปลา เก็บผัก ทำงานนะ', 'ซุ้มเพชรเรืองแสงน่ะ ทั้งเมืองยังมีไม่กี่คนหรอก ✨', 'ไม่มีบ้านก็คราฟได้ ลุงเก็บไว้ให้ก่อน'] },
  { st: 'balloon', name: 'ลุงโป่ง (ร้านลูกโป่ง)', short: 'ลุงโป่ง', icon: '🎈', dx: 0, dy: 1, of: 'magician', bl: 'bunch', lk: { hair: 'silver', shirt: 'yellow' }, hi: ['ลูกโป่งมาแล้วจ้า! ปุ้ง! 🎈', 'สีไหนดีหลาน ลุงมีครบ... ยกเว้นสีที่แตกไปแล้ว', 'ลูกโป่งหัวใจ เอาไปให้คนที่ชอบสิ ลุงเชียร์!'] },
  { st: 'fortune', name: 'แม่หมอจันทรา (แม่หมอพยากรณ์)', short: 'แม่หมอจันทรา', icon: '🔮', g: 'f', of: 'fortune', dx: -1.6, dy: .3, lk: { hair: 'brown' }, hi: ['ดวงชะตาเรียกเธอมาที่นี่... มานั่งสิลูก 🔮', 'ไพ่บอกว่า... เธอกำลังจะเดินมาหาแม่หมอ ...ถูกไหมล่ะ', 'การเงิน การงาน หรือความรัก ใจเธอถามเรื่องไหนอยู่?'] },
  { st: 'petshop1', name: 'น้องมะลิ (ร้านสัตว์เลี้ยง)', short: 'น้องมะลิ', icon: '🐾', g: 'f', dx: .7, dy: -1.15, lk: { hair: 'brown', shirt: 'red' }, hi: ['ยินดีต้อนรับค่ะ~ เหมียว! เอ้ย สวัสดีค่ะ 🐱', 'น้องๆ ทุกตัวสุขภาพดี ลูบได้นะคะ', 'แมวดีกว่าหมานะคะ... อย่าบอกพี่ภูผานะ'] },
  { st: 'petshop2', name: 'พี่ภูผา (ร้านสัตว์เลี้ยง สาขา 2)', short: 'พี่ภูผา', icon: '🐶', dx: .7, dy: -1.15, of: 'hoodie', lk: { hair: 'black' }, hi: ['เข้ามาดูน้องๆ ได้เลยครับ หางกระดิกรออยู่ 🐶', 'หมา แมว กระต่าย มีครบครับ ...แต่หมาน่ารักสุด', 'เลี้ยงแล้วพาเดินเล่นทุกวันนะครับ น้องรอเราเสมอ'] },
  { st: 'restaurant', name: 'ป้าแดง (เจ้าของร้านอาหาร)', short: 'ป้าแดง', icon: '🍛', g: 'f', dx: .6, dy: -1.15, lk: { hair: 'black', shirt: 'white', pants: 'brown' }, hi: ['หิวไหมลูก! มานั่งก่อน ป้าแดงตักให้ 🍛', 'ผอมลงนะเนี่ย! กินเยอะๆ', 'ต้มยำป้าอร่อยกว่าเชฟหมีอีก ...อย่าไปบอกเขานะ'] },
  { st: 'barber', name: 'ช่างโอ๋ (ช่างทำผม)', short: 'ช่างโอ๋', icon: '💈', dx: .6, dy: -1.15, lk: { hair: 'silver', shirt: 'black', pants: 'black' }, hi: ['ผมคือมงกุฎของคนเรานะครับ ✂️', 'ทรงนี้... ผมเห็นอนาคตคุณสีบลอนด์', 'ฉึบๆ ตัดผมใหม่ ชีวิตใหม่ครับ'] },
  { st: 'plantshop', name: 'ป้าสายใจ (ร้านต้นไม้)', short: 'ป้าสายใจ', icon: '🌳', g: 'f', dx: .6, dy: -1.15, lk: { hair: 'brown', shirt: 'green' }, hi: ['สวัสดีจ้ะ น้องเขียวกับน้องใบเตยก็ทักทายนะ 🌿', 'ต้นไม้ที่นี่ป้าตั้งชื่อให้ทุกต้นเลยจ้ะ', 'ซื้อต้นไม้ไปแล้วอย่าลืมรดน้ำนะจ๊ะ น้องเหี่ยวป้าใจไม่ดี'] },
  { st: 'furnshop', name: 'น้องเก่ง (ร้านเฟอร์นิเจอร์)', short: 'น้องเก่ง', icon: '🛋️', dx: .6, dy: -1.15, of: 'hoodie', lk: { hair: 'black' }, hi: ['โซฟาตัวนี้ผมวัดมาแล้ว นั่งสบายพอดีก้นครับ 📏', 'โต๊ะตัวนั้นผมขัดเองสามรอบครับ ลองลูบดู', 'ซื้อแล้วส่งถึงบ้าน... ผมแบกไปเองครับ'] },
  { st: 'police', name: 'ดาบหญิงสมศรี (เวรประจำโต๊ะ)', short: 'ดาบสมศรี', icon: '👮', g: 'f', dx: .4, dy: -1.15, of: 'police', lk: { hair: 'brown' }, hi: ['มีอะไรให้ช่วยคะ ดาบสมศรีจดบันทึกให้ 📒', 'อยากเป็นตำรวจ คุยกับผู้กองเอกนะคะ ...ถ้าเขาไม่ได้ไปซื้อไอติม', 'ทานข้าวหรือยังคะ ข้าวสำคัญกว่าคดี'] },
  { st: 'school', name: 'ผอ.ประเสริฐ (ผู้อำนวยการ)', short: 'ผอ.ประเสริฐ', icon: '🎓', dx: .5, dy: -1.1, of: 'office', lk: { hair: 'silver' }, hi: ['สวัสดีนักเรียน! วันนี้ครูมีคำถาม... ล้อเล่น 🎓', 'นั่งโต๊ะเรียนครบชั่วโมงได้ 1 คาบนะ', 'ความรู้ไม่มีวันหมดอายุ ต่างจากนมในตู้ร้านสะดวกซื้อ'] },
  { st: 'cstore', name: 'น้องฝน (พนักงานร้าน)', short: 'น้องฝน', icon: '🏪', g: 'f', dx: .7, dy: -1.15, lk: { hair: 'brown', shirt: 'white' }, hi: ['ส-สวัสดีค่ะ... ยินดีต้อนรับค่ะ', 'รับซาลาเปาเพิ่มไหมคะ... ฝนชอบไส้ครีม', 'สะสมแต้มไหมคะ... ถ้าไม่สะดวกก็ไม่เป็นไรนะคะ'] },
  { st: 'bakery', name: 'น้องภูมิ (พนักงานร้านเบเกอรี่ · นักศึกษา)', short: 'น้องภูมิ', icon: '🧁', dx: .7, dy: -1.15, of: 'hoodie', lk: { hair: 'brown' }, hi: ['สวัสดีครับ... หาว... ขอโทษครับ เมื่อคืนอ่านหนังสือ', 'ครัวซองต์เพิ่งออกจากเตาครับ หอมไหม', 'อีกสองวิชาผมก็เรียนจบแล้วครับ!'] },
  { st: 'cstore3', name: 'น้องแพร (พนักงานร้าน)', short: 'น้องแพร', icon: '🏪', g: 'f', dx: .7, dy: -1.15, lk: { hair: 'black', shirt: 'blue' }, hi: ['สวัสดีค่า~ รู้อะไรไหมคะ วันนี้มีเรื่องเล่าด้วย!', 'ข้าวกล่องอุ่นให้ไหมคะ ร้อนๆ ฟิน', 'ลอตเตอรี่งวดนี้มาแล้วค่ะ... แพรรู้สึกว่าเลขสวย'] },
  { st: 'cstore4', name: 'ยายบุญ (เจ้าของร้าน สาขาหมู่บ้าน)', short: 'ยายบุญ', icon: '🏪', g: 'f', dx: .7, dy: -1.15, lk: { hair: 'silver', shirt: 'yellow', pants: 'brown' }, hi: ['มาแล้วเหรอหลาน ยายรออยู่ 👵', 'กินข้าวหรือยังจ๊ะ', 'น้ำเย็นๆ อยู่ในตู้นะลูก ยายแช่ไว้ให้'] },
  { st: 'market', name: 'เจ๊ศรี (ผู้ดูแลตลาดกลาง)', short: 'เจ๊ศรี', icon: '🏪', g: 'f', dx: 2.6, dy: .35, lk: { hair: 'brown', shirt: 'green' }, hi: ['เข้ามาเลยจ้า! ตลาดเจ๊ศรี ราคาความยุติธรรม!', 'วางขายของได้นะ คนซื้อเยอะ เจ๊การันตี', 'ของสดๆ ทั้งนั้น! ...ยกเว้นมุกเจ๊ อันนั้นเก่า'] },
  { st: 'sweets', name: 'ป้าละมุน (ร้านขนมไทย)', short: 'ป้าละมุน', icon: '🍡', g: 'f', dx: -2, dy: .1, lk: { hair: 'black', shirt: 'pink', pants: 'brown' }, hi: ['ลูกชุบเพิ่งเคลือบวุ้นเสร็จ เงาวับเลยลูก 🍡', 'ขนมครกร้อนๆ จ้า ระวังลวกลิ้นนะ', 'ชิมก่อนก็ได้ ป้าไม่หวง', 'หวานพอดี ไม่แสบคอ สูตรคุณยายป้าเอง'] },
  { st: 'fishclub2', name: 'น้าน้อย (ร้านขายปลา สาขา 2)', short: 'น้าน้อย', icon: '🐟', dx: -2.6, dy: .1, lk: { hair: 'black' }, hi: ['ปลาสดๆ จากบ่อข้างๆ นี่แหละ! ตกได้ก็เอามาขายน้าเลย 🐟', 'น้าเล็กน่ะพี่ชายฝาแฝดน้าเอง หน้าเหมือนกันแต่น้าหล่อกว่า', 'บ่อนี้ปลากินดีนะ ลองเหวี่ยงเบ็ดดูสิ 🎣', 'ไม่ต้องเดินไปถึงทะเลสาบแล้ว ขายตรงนี้ได้ราคาเดียวกัน'] },   // 🐟 branch 2 by the pond (user 21 Dec)
  { st: 'estate', name: 'คุณจิ๋ม (นายหน้าอสังหาฯ)', short: 'คุณจิ๋ม', icon: '🏡', g: 'f', dx: 1.4, dy: 0, lk: { hair: 'brown', shirt: 'pink' }, hi: ['ทำเลทองค่ะ! ทุกหลังเลย! 🏡', 'บ้านเล็ก บ้านกลาง บ้านใหญ่ เลือกแบบได้ 6 แบบค่ะ', 'จะไปบ้านตัวเองหรือไปเยี่ยมบ้านเพื่อน บอกจิ๋มได้นะคะ'] },
  { st: 'toolshop', name: 'ช่างเปี๊ยก (ร้านอุปกรณ์)', short: 'ช่างเปี๊ยก', icon: '🛠️', dx: .5, dy: -1.1, lk: { hair: 'brown', shirt: 'black' }, hi: ['ประแจล็อตใหม่มาเมื่อเช้า ยังหอมน้ำมันอยู่เลย 🔧', 'อัปเกรดอุปกรณ์อาชีพได้ที่นี่ งานได้เงินเพิ่มขึ้น', 'ของแท้ทุกชิ้น พี่ลองเคาะฟังเสียงมาแล้ว'] },
  { st: 'office', name: 'คุณแพรว (ประชาสัมพันธ์บริษัท)', short: 'คุณแพรว', icon: '🏢', g: 'f', dx: .6, dy: -1.15, of: 'office', lk: { hair: 'black' }, hi: ['สวัสดีค่ะ ไทยเทคยินดีต้อนรับค่ะ ✨', 'สมัครงานติดต่อคุณนภาฝ่ายบุคคลได้เลยค่ะ', 'พนักงานเข้างาน 8 โมงนะคะ... แพรวมาถึง 7 โมงทุกวันค่ะ'] },
  { st: 'fashion', name: 'น้องมุก (ร้านแฟชั่น)', short: 'น้องมุก', icon: '👗', g: 'f', dx: .6, dy: -1.15, lk: { hair: 'brown', shirt: 'pink' }, hi: ['ลุคนี้... ต้องได้! 💅', 'ชุดใหม่มาแล้ว ลองเลยค่ะ มุกให้คะแนนให้', 'ยินดีต้อนรับค่ะ~ วันนี้ใส่อะไรมาคะ ขอดูหน่อย'] },
  { st: 'rider', name: 'พี่แบงค์ (เคาน์เตอร์ศูนย์ไรเดอร์)', short: 'พี่แบงค์', icon: '🛵', dx: .6, dy: -1.15, lk: { hair: 'black', shirt: 'green' }, hi: ['ศูนย์ไรเดอร์ รับทราบครับ เปลี่ยน 🎧', 'อยากเป็นไรเดอร์ คุยกับพี่ต่อได้เลยครับ เปลี่ยน', 'ขับขี่ปลอดภัยนะครับ ...อันนี้ไม่ต้องเปลี่ยน'] },
  { st: 'dealer', name: 'คุณโอม (พนักงานขายรถ)', short: 'คุณโอม', icon: '🚗', dx: .6, dy: -1.15, of: 'office', lk: { hair: 'brown' }, hi: ['รุ่นนี้ขายดีที่สุดครับ! ...ทุกรุ่นเลยครับ 🚗', 'ซื้อวันนี้ขับออกได้ทันทีครับ', 'ทดลองนั่งได้นะครับ ความหอมรถใหม่ฟรี!'] },
  { st: 'bank', name: 'คุณนิด (พนักงานธนาคาร)', short: 'คุณนิด', icon: '🏦', g: 'f', dx: -2.4, dy: -0.4, of: 'office', lk: { hair: 'brown' }, hi: ['ยินดีต้อนรับสู่ธนาคารค่ะ ฝากวันนี้ ดอกออกพรุ่งนี้ 🏦', 'ฝากเงินไว้ได้ดอกเบี้ยนะคะ', 'กู้ได้ค่ะ แต่อย่าลืมคืนนะคะ นิดจำทุกบาท'] },
];
// 🚪 indoors everyone goes to bed through the door in the back wall and comes out in the morning (seen only when you are there; else they are simply in or out) -> true: not in the room
function npcStep(n) {
  const t = performance.now(), dt = Math.min(.1, (t - (n.stT || 0)) / 1000), live = t - (n.stT || -1e9) < 900, off = somOff(n), s = STN(n.st); n.stT = t;
  if (n.door === undefined) { n.door = s && !n.som && roomOf(s.x, s.y)?.nd || null; n.hx = n.x; n.hy = n.y; }
  const put = (x, y) => { n.x = n.rx = x; n.y = n.ry = y; }, [dx, dy] = n.door ? [n.door[0], n.door[1] + .12] : [];
  if (!n.door || !live) { if (n.trip) put(n.hx, n.hy); n.trip = 0; n.f = 6; return n.gone = off; }
  if (off && !n.gone && n.trip !== 1) { n.trip = 1; n.x = dx; n.y = dy; }
  if (!off && (n.gone || n.trip === 1)) { if (n.gone) put(dx, dy); n.trip = 2; n.gone = false; n.x = n.hx; n.y = n.hy; }
  if (n.trip) { const turn = n.hy - dy > 4.5 && Math.abs(n.trip === 1 ? n.rx - dx : n.ry - n.hy) > .01;   // far from the back wall: across the open floor first, then straight up to the door (and back the same way), never over the tables
    const tx = turn ? dx : n.x, ty = turn ? n.hy : n.y, ex = tx - n.rx, ey = ty - n.ry, d = Math.hypot(ex, ey), k = 2.2 * dt;
    if (d > k + .03) { n.rx += ex / d * k; n.ry += ey / d * k; n.f = Math.abs(ex) > Math.abs(ey) ? ex > 0 ? 4 : 0 : ey > 0 ? 6 : 2; }
    else if (turn) { n.rx = tx; n.ry = ty; }
    else { n.gone = n.trip === 1; n.trip = 0; n.f = 6; put(n.hx, n.hy); } }
  return !!n.gone;
}
const ndAt = (e, n) => n.door && n.door[0] === e[1] && n.door[1] === e[2], ndOpen = e => STAFF.some(n => n.trip && ndAt(e, n) && Math.hypot(n.rx - e[1], n.ry - e[2]) < 1.5);
function ndZz(e, X, Y, t) {   // somebody sleeps behind it
  if (!STAFF.some(n => n.gone && ndAt(e, n))) return; ctx.save(); ctx.textAlign = 'center'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#2b211a'; ctx.fillStyle = '#fff4d8';
  for (let i = 0; i < 3; i++) { const p = (t / 2600 + i / 3) % 1, x = (e[1] + .3 + p * .45 + Math.sin(p * 7) * .06) * TS + X, y = (e[2] - .5 - p * .75) * TS + Y; ctx.globalAlpha = Math.min(1, p * 5, (1 - p) * 3); ctx.font = `700 ${Math.round(TS * (.2 + p * .14))}px 'LT Head','Mitr',sans-serif`; ctx.lineWidth = TS * .07; ctx.strokeText('Z', x, y); ctx.fillText('Z', x, y); }
  ctx.restore();
}
function staffGreet(n) {
  const t = performance.now(); if (t - n.greetT < 20000) return;
  n.greetT = t; if (n.his) n.cur = n.his[Math.floor(Math.random() * n.his.length)]; n.bubble = me?.crook ? SARC_OPEN[Math.random() * SARC_OPEN.length | 0].replace(/^\[\w\]/, '') : n.line(me).trim(); if (!me?.crook && P.get(myId)?.mayo && Math.random() < .6) n.bubble = MAYOR_HI[Math.random() * MAYOR_HI.length | 0]; n.bt = t + 5000;   // 🏛️ the town greets its mayor
}
$('#keyHint').onclick = () => { FX.play('click'); openPanel({ kind: 'keys' }); };
let NAME_MODE = 'all'; try { NAME_MODE = localStorage.getItem('lt_names') || 'all'; } catch { }
const NAME_TXT = { all: '🏷️ ป้ายเหนือหัว: แสดงทั้งหมด', name: '🏷️ ป้ายเหนือหัว: แค่ชื่อ', none: '🏷️ ป้ายเหนือหัว: ซ่อนหมด' };
let NAMEQ = null;   // 🏷️ name tags queued while the world is drawn, so trees and buildings never cover them