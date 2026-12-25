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
// 🏷️ NPC name tags standing close together would pile up: nudge NPC tags upward until they clear every other tag (players' tags never move)
function tagSpread(q) {
  if (q.length < 2) return;
  const fs = Math.max(10, Math.round(TS * .27)); ctx.font = `600 ${fs}px Kodchasan, 'Noto Sans Thai', sans-serif`;
  const box = a => { const p = a[0], cy = a[2] - TS * .22;
    if (isNpc(p) && !p.red && !p.bad) { const c = npcPlate(p.name || ''), b = cy + fs * .775 + 2; return { x0: a[1] - c.w / 2, x1: a[1] + c.w / 2, y0: b - c.h, y1: b }; }
    const w = textW(p.name || '') + fs * 2.6; return { x0: a[1] - w / 2, x1: a[1] + w / 2, y0: cy - fs * .8, y1: cy + fs * .8 }; };
  const isNpc = isNpcTag;
  const placed = q.filter(([a]) => !isNpc(a[0])).map(([a]) => box(a));
  for (const [a] of q.filter(([a]) => isNpc(a[0])).sort((u, v) => v[0][2] - u[0][2])) {
    let b = box(a);
    for (let n = 0; n < 6; n++) {
      const hit = placed.find(o => b.x0 < o.x1 && o.x0 < b.x1 && b.y0 < o.y1 && o.y0 < b.y1); if (!hit) break;
      const d = b.y1 - hit.y0 + 2; a[2] -= d; b = box(a);
    }
    placed.push(b);
  }
}
// 🏷️ NPC name plate (user ref 17 Dec): gold name + <job> in cream, on a soft dark box
const isNpcTag = p => !!(p.npc || p.staff || p.wk || p.keeper) && !p.crowd;
const npcPlCache = new Map();
function npcPlate(label) {
  const k = label + '|' + TS + '|' + DPR; let c = npcPlCache.get(k); if (c) return c;
  const full = window.tr ? window.tr(label) : label, m = full.match(/^(.+?)\s*[（(](.+)[)）]$/), nm = m ? m[1] : full, role = m ? `<${m[2]}>` : '';
  const fs = Math.max(11, Math.round(TS * .31)), rs = Math.max(9, Math.round(TS * .22)), F1 = `800 ${fs}px 'Kodchasan','Noto Sans Thai',sans-serif`, F2 = `700 ${rs}px 'Kodchasan','Noto Sans Thai',sans-serif`;
  const g0 = document.createElement('canvas').getContext('2d'); g0.font = F1; const w1 = g0.measureText(nm).width; g0.font = F2; const w2 = role ? g0.measureText(role).width : 0;
  const w = Math.max(w1, w2) + fs * .9, h = fs * 1.25 + (role ? rs * 1.25 : 0) + fs * .2;
  c = document.createElement('canvas'); c.width = Math.ceil(w * DPR); c.height = Math.ceil(h * DPR); c.w = w; c.h = h;
  const g = c.getContext('2d'); g.scale(DPR, DPR); g.fillStyle = 'rgba(20,16,12,.5)'; g.beginPath(); g.roundRect(0, 0, w, h, 3); g.fill();
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  const y1 = fs * .1 + fs * .65; g.font = F1; g.lineWidth = Math.max(2.5, fs * .2); g.strokeStyle = '#2a1608'; g.strokeText(nm, w / 2, y1); g.fillStyle = '#f7d36a'; g.fillText(nm, w / 2, y1);
  if (role) { const y2 = y1 + fs * .6 + rs * .68; g.font = F2; g.lineWidth = Math.max(2, rs * .18); g.strokeStyle = '#1c120a'; g.strokeText(role, w / 2, y2); g.fillStyle = '#f3ead6'; g.fillText(role, w / 2, y2); }
  if (npcPlCache.size > 300) npcPlCache.clear(); npcPlCache.set(k, c); return c;
}
function nameAndBubble(...a) { if (NAMEQ) NAMEQ.push([a, ctx.globalAlpha]); else nameAndBubble0(...a); }
let MYTAG = 0;   // screen y of the top of your own name/title stack
function nameAndBubble0(p, px, top, mine, t = performance.now()) {
  if (p._disg || p._pv) return;   // 🎭 a disguised human shows no name and no chat (_pv: the small picture of your own effects, fxplace.js)
  if (dlgQ) return;   // 💬 talk box open: name tags step aside so the portrait stands clear
  if (p.crowd) return;   // passers-by in the park and the temple: no name tags
  if (p.nn) return chatOnly(p, px, top - TS * .22, t);   // an admin who hid their own name and title (God panel)
  if (NAME_MODE === 'none' && !p.red) return chatOnly(p, px, top - TS * .22, t);   // player setting: characters only (chat still shows)
  if (NAME_MODE === 'name' && (p.gg || p.title)) p = { ...p, gg: null, title: '' };
  // (no emoji before the name any more: user, 14 Dec)
  const admTag = p.adm && !p.ap;   // an admin can switch the coloured name tag off (God panel)
  const label = `${p.wd ? '⭐'.repeat(p.wd) + ' ' : ''}${p.jl ? '🔒' : ''}${admTag ? '👑 ' : ''}${p.vl ? (admTag ? '👑' + p.vl : '\u0001') : ''}${p.mc ? '💳' : ''}${p.name}${(p.dz || []).length ? ' ' + p.dz.join('') : ''}`;
  const npcTag = isNpcTag(p) && !p.red && !p.bad && !mine && NAME_MODE !== 'name';
  if (admTag) premiumName(label, px, top - TS * .22, t);
  else if (npcTag) { const c = npcPlate(label); ctx.drawImage(c, px - c.w / 2, top - TS * .22 + TS * .27 * .775 - c.h + 2, c.w, c.h); }
  else sign(label, px, top - TS * .22, { vl: p.vl, vg: p.vg, size: TS * .27, bg: p.red || p.bad ? 'rgba(210,24,24,.95)' : mine ? 'rgba(255,214,110,.96)' : p.npc ? 'rgba(80,70,50,.62)' : 'rgba(58,36,20,.82)', color: mine ? '#222' : '#fff' });
  if (p.afk) sign('💤 ไม่อยู่', px, top + TS * .12, { size: TS * .2, bg: 'rgba(60,60,80,.85)' });
  // stack the labels from their real pixel sizes so they never overlap: name → gang tag → title, 3px apart
  const nY = top - TS * .22, nFs = Math.max(10, Math.round(TS * (admTag ? .29 : .27))), GAP = 3;
  let yTop = nY - nFs * (admTag ? .8 : .775);
  if (npcTag) yTop = nY + nFs * .775 - npcPlate(label).h + 2;
  const GT = p.gg && !p.npc;
  if (GT) { const gFs = Math.max(10, Math.round(TS * .22)), gh = gFs * 1.3, gy = yTop - GAP - gh / 2, lt = /e8c83a|e8913a/.test(p.gg[2]); sign(`${p.gg[0]} ${p.gg[1]}`, px, gy, { size: gFs, h: gh, bg: p.gg[2], color: lt ? '#2a1a05' : '#fff' }); yTop = gy - gh / 2; }
  const tFs = Math.max(10, Math.round(TS * .22)), [T1, T2] = (p.title || '').split('\n');   // T2 = 💞 the couple's line, under the title (one line of both was two thirds of a phone wide)
  if (T2) {
    const cy = yTop - GAP - tFs * .55; yTop = cy - tFs * .55;
    ctx.font = `700 ${Math.max(9, Math.round(TS * .2))}px 'Kodchasan','Noto Sans Thai',sans-serif`; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.75)'; const cb = px + textBox(T2).dx; ctx.strokeText(T2, cb, cy); ctx.fillStyle = '#ffc4de'; ctx.fillText(T2, cb, cy);
  }
  const ty = yTop - GAP - tFs * .6;
  if (T1) yTop = ty - tFs * .6;
  if (mine) MYTAG = yTop;
  if (T1) {
    ctx.font = `800 ${tFs}px 'Kodchasan','Noto Sans Thai',sans-serif`; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.75)'; const tb = textBox(`«${T1}»`), tx = px + tb.dx; ctx.strokeText(`«${T1}»`, tx, ty);   // tx: centred by the real pixels (iPad Safari)
    // title colour = rarity; legendary titles (and the mayor's) shimmer
    if (p.tr === 8 && !p.adm) {   // 💖 supporter title: pink-gold-cyan shimmer that sweeps across, with twinkling stars around it
      const w = tb.w, g = ctx.createLinearGradient(tx - w / 2, 0, tx + w / 2, 0), sh = (t / 900) % 1.4 - .2;
      g.addColorStop(0, '#ff7ad9'); g.addColorStop(.35, '#ffd86b'); g.addColorStop(.7, '#7fe8ff'); g.addColorStop(1, '#c58bff');
      ctx.fillStyle = g; ctx.fillText(`«${T1}»`, tx, ty);
      const g2 = ctx.createLinearGradient(tx - w / 2, 0, tx + w / 2, 0), c = 'rgba(255,255,255,0)';
      g2.addColorStop(0, c); g2.addColorStop(Math.max(0, Math.min(1, sh - .08)), c); g2.addColorStop(Math.max(0, Math.min(1, sh)), 'rgba(255,255,255,.95)'); g2.addColorStop(Math.max(0, Math.min(1, sh + .08)), c); g2.addColorStop(1, c);
      ctx.fillStyle = g2;
      for (let k = 0; k < 5; k++) {   // little four-point stars blinking on and off around the title
        const ph = (t / 700 + k * .37) % 1, a = Math.sin(ph * Math.PI), sx = px + (((k * 53) % 100) / 100 - .5) * (w + 14), sy = ty + ((k % 2) ? -1 : 1) * tFs * .55, r = 1.5 + a * 3;
        ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = k % 2 ? '#fff6b0' : '#ffd6f6'; ctx.beginPath();
        ctx.moveTo(sx, sy - r); ctx.lineTo(sx + r * .3, sy - r * .3); ctx.lineTo(sx + r, sy); ctx.lineTo(sx + r * .3, sy + r * .3); ctx.lineTo(sx, sy + r); ctx.lineTo(sx - r * .3, sy + r * .3); ctx.lineTo(sx - r, sy); ctx.lineTo(sx - r * .3, sy - r * .3); ctx.closePath(); ctx.fill(); ctx.restore();
      }
      ctx.fillStyle = g2;
    }
    else if (p.tr === 7 && !p.adm) { const w = tb.w, g = ctx.createLinearGradient(tx - w / 2, 0, tx + w / 2, 0), h0 = (t / 12) % 360; for (let k = 0; k <= 6; k++) g.addColorStop(k / 6, `hsl(${(h0 + k * 60) % 360},95%,66%)`); ctx.fillStyle = g; }
    else if (p.tr === 6 && !p.adm) {   // 🛡️ the village helper (ผู้ดูแลหมู่บ้าน): neon red-pink, a white sweep and a pulsing glow
      const w = tb.w, g = ctx.createLinearGradient(tx - w / 2, 0, tx + w / 2, 0), sh = (t / 1400) % 1;
      g.addColorStop(0, '#ff2d6f'); g.addColorStop(Math.max(0, sh - .15), '#ff3d8c'); g.addColorStop(sh, '#ffe3f1'); g.addColorStop(Math.min(1, sh + .15), '#ff4fb8'); g.addColorStop(1, '#ff5ad9');
      ctx.fillStyle = g; if (!TOUCH_UI && !ECO && !FX_LOW) { ctx.shadowColor = '#ff2d8a'; ctx.shadowBlur = 9 + 4 * Math.sin(t / 300); }
    }
    else if (p.adm || p.tr >= 5) { const c0 = p.adm ? '#ffd34d' : RAR_COL[5], w = tb.w, g = ctx.createLinearGradient(tx - w / 2, 0, tx + w / 2, 0), sh = (t / 1400) % 1; g.addColorStop(0, c0); g.addColorStop(Math.max(0, sh - .15), c0); g.addColorStop(sh, '#fffbe6'); g.addColorStop(Math.min(1, sh + .15), c0); g.addColorStop(1, p.adm ? '#ffb52e' : '#ff8a1e'); ctx.fillStyle = g; }
    else ctx.fillStyle = RAR_COL[p.tr] || '#ffd34d';
    ctx.fillText(`«${T1}»`, tx, ty); ctx.shadowBlur = 0;
  }
  if (!p.npc) {
    let evTag = null;
    if (WW.ph === 'on' && !(p.id !== myId && wwHidden(p.id))) {
      if (WW.wolves?.includes(p.id)) evTag = [p.id === WW.wolf ? '👑🐺 โฮสหมาป่า' : '🐺 หมาป่า', 'rgba(124,42,232,.95)', '#fff'];
      else if (WW.aliveIds?.includes(p.id)) evTag = ['🏃 ผู้เข้าร่วม', 'rgba(217,72,15,.94)', '#fff'];
      else evTag = ['🛡️ ไม่ร่วมกิจ', 'rgba(45,52,64,.76)', '#cbd5e1'];
    } else if (WW.ph === 'warn' && WW.joinedIds?.includes(p.id)) {
      evTag = ['🐺 เข้าร่วมแล้ว', 'rgba(124,42,232,.92)', '#fff'];
    } else if (ZN.ph === 'on') {
      if (ZN.aliveIds?.includes(p.id)) evTag = ['🧟 ผู้รอดชีวิต', 'rgba(31,157,85,.95)', '#fff'];
      else if (ZN.deadIds?.includes(p.id)) evTag = ['💀 โดนกัดแล้ว', 'rgba(140,28,28,.88)', '#ffd6d6'];
      else evTag = ['🛡️ ไม่ร่วมกิจ', 'rgba(45,52,64,.76)', '#cbd5e1'];
    } else if (ZN.ph === 'warn' && ZN.joinedIds?.includes(p.id)) {
      evTag = ['🧟 เข้าร่วมแล้ว', 'rgba(31,157,85,.92)', '#fff'];
    }
    if (evTag) {
      const eFs = Math.max(9.5, Math.round(TS * .21)), eh = eFs * 1.32, ey = yTop - GAP - eh / 2;
      sign(evTag[0], px, ey, { size: eFs, h: eh, bg: evTag[1], color: evTag[2] }); yTop = ey - eh / 2;
    }
  }
  if (ZWIN.ids.has(p.id) && t < ZWIN.until && !p.npc) {   // zombie-night survivors wear a gold tag for a while
    const zFs = Math.max(10, Math.round(TS * .22)), zh = zFs * 1.3, zy = yTop - GAP - zh / 2 + Math.sin(t / 260) * 1.5;
    sign('🏆 ผู้รอดชีวิต', px, zy, { size: zFs, h: zh, bg: 'rgba(255,196,40,.95)', color: '#3a2400' }); yTop = zy - zh / 2;
  }
  if (p.emo && performance.now() < p.emoT) {
    const k = 1 - (p.emoT - performance.now()) / 4200, by = yTop - TS * .42 - Math.sin(Math.min(1, k * 4) * Math.PI / 2) * TS * .25;
    ctx.save(); drawEmo(p.emo, px, by - TS * .3 - (p.bubble && performance.now() < p.bt ? TS * .6 : 0) + Math.sin(t / 160) * 2, TS * .95); ctx.restore();
  }
  if (p.id === myId) khSign(px, yTop, t);
  if (p.bubble && performance.now() < p.bt) {
    const txt = p.bubble.length > 30 ? p.bubble.slice(0, 29) + '…' : p.bubble;
    ctx.font = `${Math.round(TS * .3)}px 'Kodchasan','Noto Sans Thai',sans-serif`;
    const w = textW(txt) + 16, bh = TS * .5, by = yTop - GAP - 7 - bh / 2;
    ctx.fillStyle = 'rgba(255,255,255,.96)'; ctx.beginPath(); ctx.roundRect(px - w / 2, by - bh / 2, w, bh, 9); ctx.fill();
    ctx.beginPath(); ctx.moveTo(px - 6, by + bh / 2 - 1); ctx.lineTo(px + 6, by + bh / 2 - 1); ctx.lineTo(px, by + bh / 2 + 7); ctx.fill();
    ctx.fillStyle = '#222'; ctx.fillText(txt, px, by + 1);
  }
}
// names hidden: only the emote and the chat bubble float over the head
function chatOnly(p, px, yTop, t) {
  if (p.emo && performance.now() < p.emoT) { ctx.save(); drawEmo(p.emo, px, yTop - TS * .3 - (p.bubble && performance.now() < p.bt ? TS * .6 : 0) + Math.sin(t / 160) * 2, TS * .95); ctx.restore(); }
  if (p.id === myId) khSign(px, yTop, t);
  if (p.bubble && performance.now() < p.bt) {
    const txt = p.bubble.length > 30 ? p.bubble.slice(0, 29) + '…' : p.bubble;
    ctx.font = `${Math.round(TS * .3)}px 'Kodchasan','Noto Sans Thai',sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const w = textW(txt) + 16, bh = TS * .5, by = yTop - bh / 2;
    ctx.fillStyle = 'rgba(255,255,255,.96)'; ctx.beginPath(); ctx.roundRect(px - w / 2, by - bh / 2, w, bh, 9); ctx.fill();
    ctx.beginPath(); ctx.moveTo(px - 6, by + bh / 2 - 1); ctx.lineTo(px + 6, by + bh / 2 - 1); ctx.lineTo(px, by + bh / 2 + 7); ctx.fill();
    ctx.fillStyle = '#222'; ctx.fillText(txt, px, by + 1);
  }
}
// the admin's name tag: a rainbow that keeps flowing, with a soft glow
function premiumName(text, x, y, t) {
  const fs = Math.max(10, Math.round(TS * .29)), st = Math.floor(t / 60) % 36, T = st * 60;   // 36 colour steps, drawn once each and reused
  ctx.font = `800 ${fs}px 'Kodchasan','Noto Sans Thai',sans-serif`;
  const w = textW(text) + fs * 1.1, h = fs * 1.6, pad = 8;
  const c = glowGet(`pn|${text}|${fs}|${st}`, w, h, pad, g => {
    g.font = ctx.font; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.save(); g.shadowColor = `hsla(${(T / 8) % 360},100%,60%,.9)`; g.shadowBlur = 10;
    g.fillStyle = 'rgba(20,14,30,.92)'; g.beginPath(); g.roundRect(0, 0, w, h, h / 2); g.fill(); g.restore();
    const gr = g.createLinearGradient(0, 0, w, 0);
    for (let i = 0; i <= 6; i++) gr.addColorStop(i / 6, `hsl(${(T / 6 + i * 60) % 360},95%,65%)`);
    g.lineWidth = 2; g.strokeStyle = gr; g.beginPath(); g.roundRect(0, 0, w, h, h / 2); g.stroke();
    g.fillStyle = gr; g.fillText(text, w / 2, h / 2 + fs * .04);
  });
  ctx.drawImage(c, Math.round((x - w / 2 - pad) * DPR) / DPR, Math.round((y - h / 2 - pad) * DPR) / DPR, w + pad * 2, h + pad * 2);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
}
function drawPlayerPixel(p, X, Y, t) {
  const px0 = (p.rx + (p.ox || 0)) * TS + X; let py0 = (p.ry + (p.oy || 0)) * TS + Y + TS * .32;
  if (px0 < -80 || py0 < -120 || px0 > VW + 80 || py0 > VH + 120) return;
  const u = TS / 16, id = p.id || 1, skin = SKIN[id % 4], hair = HAIR[(id * 3 + p.av) % HAIR.length];
  const shirt = COLORS[p.av] || '#999', pants = shade(shirt, -.55), dark = '#1d1a22';
  const pose = p.pose, lying = pose === 'bed' || pose === 'hosp' || pose === 'veg', sitting = pose === 'seat' || pose === 'chair' || pose === 'rest' || pose === 'beg' || pose === 'jail' || pose === 'study';
  const ang = (p.f / 8) * Math.PI * 2 - Math.PI, cx = Math.cos(ang), cy = Math.sin(ang);
  let dir = Math.abs(cy) > Math.abs(cx) ? (cy > 0 ? 'down' : 'up') : (cx > 0 ? 'right' : 'left');
  if (sitting || lying) dir = 'down';
  const moving = !sitting && !lying && (p.id === myId ? meMoving : Math.hypot(p.x - p.rx, p.y - p.ry) > .02);
  p.walk = (p.walk || 0) + (moving ? .25 * FDT * 60 : 0);
  const sw = moving ? Math.sin(p.walk) : 0, bob = moving ? Math.abs(Math.cos(p.walk)) * u * .8 : 0;
  let px = px0, py = py0;
  ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.ellipse(px, py, u * (lying ? 8 : 5.5), u * 2, 0, 0, 7); ctx.fill();
  if (p.veh && G.shop && !roomOf(p.x, p.y) && !sitting && !lying) {
    if (p.veh === 'car') { spr('car_blue', p.rx, p.ry + .55, X, Y, 1.05); py -= u * 4; }
    else { ctx.save(); ctx.translate(px, py - u * 2); if (dir === 'right') ctx.scale(-1, 1); ctx.font = `${Math.round(TS * .9)}px 'Apple Color Emoji','Noto Color Emoji',serif`; ctx.fillText(G.shop.vehicles[p.veh].icon, 0, 0); ctx.restore(); py -= u * 3; }
  }
  ctx.save();
  if (lying) { ctx.translate(px, py - u * 3); ctx.rotate(-Math.PI / 2); px = 0; py = u * 11; }
  const R = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(px + (x - 6) * u), Math.round(py + (y - 22) * u - bob), Math.ceil(w * u), Math.ceil(h * u)); };
  const L = sw * 2, Rr = -sw * 2;
  if (sitting) py += u * 4;
  R(1.4, 0.4, 9.2, 8, dark); R(1.4, 7.6, 9.2, 8, dark); R(0.4, 8.6, 11.2, 6, dark);
  if (!sitting) {
    R(2.4, 14.6, 3.2, 6.8 + Math.min(0, L) * .5, dark); R(6.4, 14.6, 3.2, 6.8 + Math.min(0, Rr) * .5, dark);
    R(3, 15, 2, 5 - Math.max(0, -L) * .4, pants); R(7, 15, 2, 5 - Math.max(0, -Rr) * .4, pants);
    R(2.8, 20 - Math.max(0, -L) * .4, 2.4, 1.2, '#3a2a20'); R(6.8, 20 - Math.max(0, -Rr) * .4, 2.4, 1.2, '#3a2a20');
  } else { R(2.4, 14.6, 7.2, 2.6, dark); R(3, 15, 6, 1.6, pants); }
  R(2, 8, 8, 7, shirt); R(2, 8, 8, 1, shade(shirt, .25));
  const armY = 9 + (dir === 'left' || dir === 'right' ? sw : -sw) * .8;
  if (dir !== 'left') R(1, armY, 1.4, 5, shade(shirt, -.15)); if (dir !== 'right') R(9.6, 9 - (armY - 9), 1.4, 5, shade(shirt, -.15));
  if (dir !== 'left') R(1, armY + 5, 1.4, 1.2, skin); if (dir !== 'right') R(9.6, 14 - (armY - 9), 1.4, 1.2, skin);
  R(2, 1, 8, 7, skin);
  if (dir === 'up') R(2, 1, 8, 6.2, hair);
  else {
    R(2, 1, 8, 2.4, hair); R(2, 1, 1.2, 5, hair); R(8.8, 1, 1.2, 5, hair);
    const eyesShut = pose === 'rest' || lying;
    if (dir === 'down') { if (eyesShut) { R(3.6, 5, 1.6, .5, dark); R(6.8, 5, 1.6, .5, dark); } else { R(3.8, 4.4, 1.2, 1.6, dark); R(7, 4.4, 1.2, 1.6, dark); } R(5.2, 6.4, 1.6, .6, '#c0605a'); }
    if (dir === 'left') { R(2, 1, 4, 3, hair); R(3.2, 4.4, 1.2, 1.6, dark); }
    if (dir === 'right') { R(6, 1, 4, 3, hair); R(7.6, 4.4, 1.2, 1.6, dark); }
  }
  ctx.restore();
  px = px0; if (sitting) py += u * 4;
  const mine = p.id === myId, top = (lying ? py0 - 10 * u : py - 23 * u - bob);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (pose === 'beg') { ctx.font = `${Math.round(TS * .45)}px 'Apple Color Emoji','Noto Color Emoji',serif`; ctx.fillText('🥣', px, py0 + TS * .05); }
  const badge = pose === 'veg' ? '🥬' : pose === 'hosp' ? '🚑' : pose === 'jail' ? '⛓️' : pose === 'rest' || pose === 'bed' ? '💤' : p.sad ? '😞' : '';
  if (badge) { ctx.font = `${Math.round(TS * .42)}px 'Apple Color Emoji','Noto Color Emoji',serif`; ctx.fillText(badge, px + 7 * u, top + Math.sin(t / 300) * 3); }
  sign(`${CAREER_ICON(p.c)} ${p.name}${(p.dz || []).length ? ' ' + p.dz.join('') : ''}`, px, top - TS * .22, { size: TS * .27, bg: mine ? 'rgba(255,201,77,.95)' : 'rgba(18,22,28,.78)', color: mine ? '#222' : '#fff' });
  if (p.title) { ctx.font = `800 ${Math.round(TS * .22)}px 'Kodchasan','Noto Sans Thai',sans-serif`; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.75)'; ctx.strokeText(`«${p.title}»`, px, top - TS * .58); ctx.fillStyle = RAR_COL[p.tr] || '#ffd34d'; ctx.fillText(`«${p.title}»`, px, top - TS * .58); }
  if (p.bubble && performance.now() < p.bt) {
    const txt = p.bubble.length > 30 ? p.bubble.slice(0, 29) + '…' : p.bubble;
    ctx.font = `${Math.round(TS * .3)}px 'Kodchasan','Noto Sans Thai',sans-serif`;
    const w = textW(txt) + 16, by = top - TS * (p.title ? 1.12 : .86), bh = TS * .5;
    ctx.fillStyle = 'rgba(255,255,255,.96)'; ctx.beginPath(); ctx.roundRect(px - w / 2, by - bh / 2, w, bh, 9); ctx.fill();
    ctx.beginPath(); ctx.moveTo(px - 6, by + bh / 2 - 1); ctx.lineTo(px + 6, by + bh / 2 - 1); ctx.lineTo(px, by + bh / 2 + 7); ctx.fill();
    ctx.fillStyle = '#222'; ctx.fillText(txt, px, by + 1);
  }
}
// minimap: the map you are on (inside a building: the map outside it)
const miniBase = {};
const MINI_COLORS = { '=': '#555a63', ',': '#b7b4a6', c: '#a89c86', w: '#4aa3d1', p: '#a47b50', s: '#e3d19a', f: '#7b5538', B: '#c0643a', T: '#2f6b3a', '.': '#5e9b57', o: '#5e9b57', m: '#7fb04e', k: '#c98a5a', ' ': '#07090c' };
function paintAtlasMap(g, a, k) {
  const isTox = a.id === 'toxic', sn = false;
  for (let y = 0; y < a.h; y++) for (let x = 0; x < a.w; x++) {
    const ch = G.map.tiles[a.y + y][a.x + x];
    g.fillStyle = ch === 'w' ? (isTox ? '#2f6e52' : sn ? '#5cb8dc' : '#38b2d4')
      : ch === 's' ? (sn ? '#eae0c8' : '#ecd498')
      : ch === '=' ? (sn ? '#747882' : '#6c666a')
      : ch === ',' || ch === 'c' || ch === 'o' || ch === 'k' ? (sn ? '#dce2ec' : '#d8c29e')
      : ch === 'g' ? (sn ? '#c4b8aa' : '#9a6c40')
      : ch === 'm' ? (isTox ? '#7d6e50' : sn ? '#d8e0ea' : '#b08e62')
      : ch === 'p' ? '#b08054'
      : isTox ? '#426640' : sn ? '#e6eff8' : '#74ae48';
    g.fillRect(x * k, y * k, k + .5, k + .5);
    if (ch === 'T') { g.fillStyle = isTox ? '#284a2a' : sn ? '#6c9c78' : '#3d8236'; g.beginPath(); g.arc((x + .5) * k, (y + .5) * k, k * .48, 0, 7); g.fill(); }
  }
  drawZonesOnMap(g, a, k, false);
  const at = typeof atlas !== 'undefined' && atlas?.sprites ? atlas : null;
  const img = at && (typeof atlasImg !== 'undefined' ? atlasImg : null);
  const ok = !!(at && img && img.complete && img.naturalWidth);
  for (const b of G.map.buildings) {
    if (b.x < a.x || b.x >= a.x + a.w || b.y < a.y || b.y >= a.y + a.h) continue;
    const bx = (b.x - a.x) * k, by = (b.y - a.y) * k, bw = b.w * k, bh = b.h * k;
    const sp = ok && b.sprite && at.sprites[b.sprite];
    if (sp) {
      const dh = Math.max(bh, bw * (sp[3] / Math.max(1, sp[2])));
      g.drawImage(img, sp[0], sp[1], sp[2], sp[3], bx, by + bh - dh, bw, dh);
    } else {
      g.fillStyle = b.renov ? '#d9a21f' : b.deco ? '#b9a48f' : b.house !== undefined ? '#d98f6a' : '#4d5b7a';
      g.fillRect(bx, by, bw, bh);
    }
  }
}
function buildMini() {
  for (const a of G.areas.filter(a => a.kind === 'map')) {
    const c = document.createElement('canvas'); c.width = a.w * 4; c.height = a.h * 4; const g = c.getContext('2d');
    paintAtlasMap(g, a, 4);
    miniBase[a.id] = c;
  }
}
// the football pitch and the amusement park's rides painted onto a map canvas (minimap: k = 2 px per tile; big map: k = its scale)
function drawZonesOnMap(g, A, k, icons) {
  if (A.id !== 'town') return;
  const L = (x, y) => [(x - A.x) * k, (y - A.y) * k];
  const P0 = G.football?.pitch;
  if (P0) {
    const [px, py] = L(P0.x, P0.y), w = P0.w * k, h = P0.h * k;
    for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#5aa04f' : '#66ad5a'; g.fillRect(px + w * i / 6, py, w / 6 + .5, h); }
    g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = Math.max(1, k * .18); g.strokeRect(px, py, w, h);
    g.beginPath(); g.moveTo(px + w / 2, py); g.lineTo(px + w / 2, py + h); g.stroke();
    g.beginPath(); g.arc(px + w / 2, py + h / 2, Math.min(w, h) * .16, 0, 7); g.stroke();
    const gh = G.football.goalH * k; g.fillStyle = '#ffffff'; g.fillRect(px - k * .6, py + (h - gh) / 2, k * .6, gh); g.fillRect(px + w, py + (h - gh) / 2, k * .6, gh);
    for (const d of G.football.deco) if (d[0] === 'stands' || d[0] === 'dugout' || d[0] === 'score' || d[0] === 'kiosk') {
      const sw = d[0] === 'stands' ? 6 : d[0] === 'dugout' ? 4 : d[0] === 'score' ? 3 : 2, sh = d[0] === 'stands' ? 3 : 1.6, [x, y] = L(d[1] - sw / 2, d[2] - sh);
      g.fillStyle = d[0] === 'stands' ? '#5f8fb0' : d[0] === 'score' ? '#34383f' : '#b07a4a'; g.fillRect(x, y, sw * k, sh * k);
    }
    if (icons) { g.font = `${Math.max(10, k * 2.2)}px 'Apple Color Emoji','Noto Color Emoji',serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('⚽', px + w / 2, py + h / 2); }
  }
  const RC = { carousel: '#f29ac1', ferris: '#f7c25c', coaster: '#e0675a', pool: '#5fc2ea', bumper: '#9b86e0', shooting: '#f2a35c' };
  for (const st of G.stations) if (st.type === 'ride' && st.w) {
    const [x, y] = L(st.cx - st.w / 2, st.cy - st.h / 2);
    g.fillStyle = RC[st.k] || '#f29ac1'; g.beginPath(); g.roundRect ? g.roundRect(x, y, st.w * k, st.h * k, Math.min(6, k)) : g.rect(x, y, st.w * k, st.h * k); g.fill();
    if (icons) { g.font = `${Math.max(10, k * 1.6)}px 'Apple Color Emoji','Noto Color Emoji',serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(st.icon, x + st.w * k / 2, y + st.h * k / 2); }
  }
  if (G.parkArch) { const [x, y] = L(G.parkArch.x - 2, G.parkArch.y - .8); g.fillStyle = '#b5533c'; g.fillRect(x, y, 4 * k, .8 * k); }
  const R = G.ranch;
  if (R) {   // 🐄 the ranch: pasture, white fence with its gate, the three barns and the pigs' mud
    const [x0, y0] = L(R.x0, R.y0), w = (R.x1 - R.x0 + 1) * k, h = (R.y1 - R.y0 + 1) * k;
    g.fillStyle = SEA_MAPG[SEA.k] || '#8cc46a'; g.fillRect(x0, y0, w, h);
    g.fillStyle = '#7a5a3c'; { const [mx, my] = L(R.x0 + 9, 65); g.fillRect(mx, my, 7 * k, 6 * k); }
    g.strokeStyle = '#fbf6ea'; g.lineWidth = Math.max(1, k * .35); g.strokeRect(x0 + .5, y0 + .5, w - 1, h - 1);
    { const [gx, gy] = L(R.gate[0], R.y1); g.fillStyle = ranchOpen() ? (SEA_MAPG[SEA.k] || '#8cc46a') : '#a0703f'; g.fillRect(gx, gy, (R.gate[1] - R.gate[0] + 1) * k, k); }
    for (const b of R.barns) { const [bx, by] = L(b.x - 2, R.y0 + 1); g.fillStyle = b.k === 'cow' ? '#c8382f' : b.k === 'pig' ? '#9a8f80' : '#b8875a'; g.fillRect(bx, by, 4 * k, 4 * k); }
    if (icons) { g.font = `${Math.max(12, k * 3)}px 'Apple Color Emoji','Noto Color Emoji',serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('🐄', x0 + w / 2, y0 + h * .62); }
  }
  const T = STN('gate_temple')?.facade;
  if (T) {   // 🛕 the temple front in town: a gold block, the way in to the temple grounds
    const [tx, ty] = L(T.x0, T.by - 5.6); g.fillStyle = '#e2b13c'; g.fillRect(tx, ty, T.w * k, 5.6 * k); g.fillStyle = '#c9472f'; g.fillRect(tx, ty + 1.6 * k, T.w * k, 1.2 * k);
    if (icons) { g.font = `${Math.max(12, k * 2.6)}px 'Apple Color Emoji','Noto Color Emoji',serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('🛕', tx + T.w * k / 2, ty + 2.8 * k); }
  }
}
const outPos = (x, y) => { const r = roomOf(x, y); return r ? r.outside : { x, y }; };
const MAP_IMG = {};
let curMapId = '';
function mapArt(id) {
  if (!/^(town|housing|temple|toxic)$/.test(id || '')) return null;
  const sn = SEA.k && id !== 'toxic';   // 🍂 the same map in the season's colours (tools/cut_season.py maps)
  const key = sn ? `${id}_${SEA.k}` : id;
  if (!MAP_IMG[key]) {
    const im = new Image(); im._alt = 0;
    im.onload = () => { try { drawMini(); if (curMapId === id && !$('#mapView')?.classList.contains('hidden')) openMap(id, true); } catch {} };
    im.onerror = () => {
      if (im._alt === 0) { im._alt = 1; im.src = `assets/maps/${id}.webp?v=95`; }
    };
    im.src = `assets/maps/${key}.webp?v=95${sn ? 's' + SEA_V : ''}`;
    MAP_IMG[key] = im;
  }
  return MAP_IMG[key].complete && MAP_IMG[key].naturalWidth ? MAP_IMG[key] : null;
}
function drawMini() {
  const m = P.get(myId); if (!m) return;
  const mapId = mapOf(areaOf(m.x, m.y)?.id), A = AREA[mapId], base = miniBase[mapId]; if (!base) return;
  // a window that follows you (the town grew too big to show whole): 70 x 52 tiles around you, clamped to the map
  // drawn at the screen's pixel density (max 2x) so it stays sharp on phones
  const R = ECO ? 1 : Math.min(2, Math.max(1, Math.round(devicePixelRatio || 1))), MW = 140, MH = 104, mini = $('#mini'); if (mini.width !== MW * R || mini.height !== MH * R) { mini.width = MW * R; mini.height = MH * R; }
  const g = mini.getContext('2d'); g.setTransform(R, 0, 0, R, 0, 0); g.imageSmoothingEnabled = false; g.fillStyle = '#1b2a1e'; g.fillRect(0, 0, MW, MH);
  let mmK = 1;   // 🐺 a sniffing wolf sees the whole town shrunk into the minimap (dots stay big)
  const bw2 = A.w * 2, bh2 = A.h * 2;
  if (WW.ph === 'on' && wwSniffing() && mapId === 'town') { mmK = Math.min(MW / bw2, MH / bh2); g.setTransform(mmK * R, 0, 0, mmK * R, (MW - bw2 * mmK) / 2 * R, (MH - bh2 * mmK) / 2 * R); }
  else { const q = outPos(m.rx, m.ry), fit = (c, size, view) => size <= view ? (size - view) / 2 : clamp(c - view / 2, 0, size - view);
    const ox = Math.round(fit((q.x - A.x) * 2, bw2, MW)), oy = Math.round(fit((q.y - A.y) * 2, bh2, MH)); g.setTransform(R, 0, 0, R, -ox * R, -oy * R); }
  const _art = mapArt(mapId);
  g.imageSmoothingEnabled = true; g.drawImage(_art || base, 0, 0, bw2, bh2); g.imageSmoothingEnabled = false;
  const tNow = performance.now();
  const wwOnMap = WW.ph === 'on' && (WW.me === 'wolf' || WW.me === 'alive'), sniff = wwSniffing(), wolfMe = wwIsWolf();
  for (const p of P.values()) {
    if (!inMyDim(p)) continue;
    if (wwOnMap) {   // 🌕 werewolf night: humans see nobody; wolves see their pack (purple), and humans (red) while sniffing
      if (p.id === myId || mapId !== 'town') continue;
      const isW = p.wwm || WW.wolves?.includes(p.id), isH = WW.humans?.includes(p.id) && !wwHidden(p.id);
      if (!(wolfMe && (isW || sniff && isH))) continue;
      const mx = (p.rx - A.x) * 2, my = (p.ry - A.y) * 2, s = (isH ? 12 : 6) / mmK, blink = (tNow / 220 | 0) % 2;
      if (isH) { const k = (tNow % 700) / 700; g.strokeStyle = `rgba(255,40,40,${1 - k})`; g.lineWidth = 2 / mmK; g.beginPath(); g.arc(mx, my, s * (.6 + k * 1.2), 0, 7); g.stroke(); }   // a red pulse round every human
      g.fillStyle = '#fff'; g.fillRect(mx - s / 2 - 1 / mmK, my - s / 2 - 1 / mmK, s + 2 / mmK, s + 2 / mmK); g.fillStyle = isH ? (blink ? '#ff1a1a' : '#ff8080') : '#b44dff'; g.fillRect(mx - s / 2, my - s / 2, s, s);
      continue;
    }
    if (p.zb && areaOf(p.rx, p.ry)?.id === A?.id || p.zb && mapId === areaOf(p.rx, p.ry)?.id) { g.fillStyle = '#ff2b2b'; g.fillRect((p.rx - A.x) * 2 - 2, (p.ry - A.y) * 2 - 2, 4, 4); continue; }
    if (p.npc || p.id === myId) continue;
    const q = outPos(p.rx, p.ry); if (mapOf(areaOf(q.x, q.y)?.id) !== mapId) continue;
    const s = 5, mx = (q.x - A.x) * 2, my = (q.y - A.y) * 2;
    if (Math.hypot(q.x - (p._mmx ?? q.x), q.y - (p._mmy ?? q.y)) > .004) p._mmt = tNow; p._mmx = q.x; p._mmy = q.y;
    if (tNow - (p._mmt || 0) < 600) { const k = ((tNow + Math.abs(p.id) * 137) % 900) / 900; g.strokeStyle = `rgba(255,255,255,${.85 * (1 - k)})`; g.lineWidth = 1.5; g.beginPath(); g.arc(mx, my, 3 + k * 7, 0, 7); g.stroke(); }   // walking right now: a ripple
    g.fillStyle = '#fff'; g.fillRect(mx - s / 2 - 1, my - s / 2 - 1, s + 2, s + 2);
    g.fillStyle = p.adm && !p.nn ? `hsl(${(performance.now() / 8) % 360},90%,55%)` : COLORS[Math.abs(p.id * 7 + (p.av || 0)) % COLORS.length]; g.fillRect(mx - s / 2, my - s / 2, s, s);
  }
  misMini(g, A, mapId);
  eerMini(g, A, mapId);   // 🌙 eerie.js
  if (ZN.ph === 'on' && ZN.me === 'alive' && mapId === 'town') {   // 🧟 zombie night: the minimap goes dark, only a small circle around you is lit
    const q = outPos(m.rx, m.ry), mx = (q.x - A.x) * 2, my = (q.y - A.y) * 2, d = g.createRadialGradient(mx, my, 10, mx, my, 34);
    d.addColorStop(0, 'rgba(0,8,2,0)'); d.addColorStop(1, 'rgba(0,8,2,.93)'); g.fillStyle = d; g.fillRect(-2000, -2000, 6000, 6000);
  }
  if (me?.alms && mapId === 'town') { const b = (performance.now() / 350 | 0) % 2; me.alms.pts.forEach((q, i) => { if (me.alms.got[i]) return; const x = (q[0] - A.x) * 2, y = (q[1] - A.y) * 2; g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill(); g.fillStyle = b ? '#ffb300' : '#ffd84d'; g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); });
  }
  if (mapId === 'town') { const x = (74 - A.x) * 2, y = (67 - A.y) * 2, big = me?.alms?.got.every(Boolean); g.font = `${big ? 20 : 14}px 'Apple Color Emoji','Noto Color Emoji',serif`; g.textAlign = 'center'; g.fillText('🛕', x, y + 5); }
  if (mapId === 'town' && mmK === 1) { const c = STN('cave'); if (c) { const x = (c.x - A.x) * 2, y = (c.y - A.y) * 2, R0 = 7;   // 🗝️ the treasure cave: a dark arch in a gold ring (players could not find it)
    g.fillStyle = '#ffd45c'; g.beginPath(); g.arc(x, y, R0, 0, 7); g.fill(); g.fillStyle = '#6d5a4a'; g.beginPath(); g.arc(x, y, R0 - 1.6, 0, 7); g.fill(); g.fillStyle = '#140c10'; g.beginPath(); g.arc(x, y, 3, Math.PI, 0); g.lineTo(x + 3, y + 4); g.lineTo(x - 3, y + 4); g.closePath(); g.fill(); g.fillStyle = '#ffd45c'; g.fillRect(x - 1, y + 1, 2, 2); } }
  if (me?.dogq?.kind === 'thief' && mapId === 'town') { const b = (performance.now() / 300 | 0) % 2, x0 = (me.dogq.x - A.x) * 2, y0 = (me.dogq.y - A.y) * 2; g.fillStyle = '#fff'; g.beginPath(); g.arc(x0, y0, 8, 0, 7); g.fill(); g.fillStyle = b ? '#ff2a2a' : '#a80000'; g.beginPath(); g.arc(x0, y0, 6, 0, 7); g.fill(); }
  if (me?.dogq?.hc && mapId === 'town') { const [hx, hy, hr] = me.dogq.hc; g.strokeStyle = (performance.now() / 400 | 0) % 2 ? '#ffd23a' : '#ff9f1a'; g.lineWidth = 3; g.setLineDash([6, 4]); g.beginPath(); g.arc((hx - A.x) * 2, (hy - A.y) * 2, hr * 2, 0, 7); g.stroke(); g.setLineDash([]); g.font = '16px serif'; g.textAlign = 'center'; g.fillText('🐕', (hx - A.x) * 2, (hy - A.y) * 2 + 6); }
  { const q = PETST.get(myId); if (q && mapOf(areaOf(q.x, q.y)?.id) === mapId) { const mx = (q.x - A.x) * 2, my = (q.y - A.y) * 2; g.fillStyle = '#fff'; g.beginPath(); g.arc(mx, my, 4.5, 0, 7); g.fill(); g.fillStyle = '#ff7eb0'; g.beginPath(); g.arc(mx, my, 3, 0, 7); g.fill(); } }   // your pet: a pink dot
  { // you: drawn last, bigger, with a pulsing ring so you can always find yourself
    const q = outPos(m.rx, m.ry), mx = (q.x - A.x) * 2, my = (q.y - A.y) * 2, k = (performance.now() % 1200) / 1200;
    g.strokeStyle = `rgba(255,230,60,${1 - k})`; g.lineWidth = 2.5; g.beginPath(); g.arc(mx, my, 6 + k * 11, 0, 7); g.stroke();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(mx, my, 6, 0, 7); g.fill();
    g.fillStyle = '#ff2a10'; g.beginPath(); g.arc(mx, my, 4.2, 0, 7); g.fill();
  }
  g.setTransform(1, 0, 0, 1, 0, 0);
  $('#miniName').textContent = `🗺️ ${A.yard && wd?.houses?.[A.house]?.[0] ? 'บ้าน' + wd.houses[A.house][0] : A.name}`;
}


// 🙏 a soft warm glow around you while on the alms round
function drawAlmsGlow(X, Y) {
  const p = me?.alms && P.get(myId); if (!p || drawArea?.id !== 'town') return;
  const x = p.x * TS + X, y = (p.y - .4) * TS + Y, r = TS * (1.15 + Math.sin(Date.now() / 600) * .06);
  const g = ctx.createRadialGradient(x, y, TS * .15, x, y, r); g.addColorStop(0, 'rgba(255,214,120,.26)'); g.addColorStop(1, 'rgba(255,190,90,0)');
  ctx.save(); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.restore();
}
