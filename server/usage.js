'use strict';
// 🧭 which systems of the town are really used, for God → 📊 วัดผล → การเล่น: every door of a system (its window, its buttons, its building) counted as one system,
// so nothing gets hidden or merged by guess (docs/design/next_plan.md 7). Numbers of people only, never who. Test: server/usage.test.js
// A door: 'w:kind' or 'w:phone:tab' = a window that was open (the page already tells its name once it changes: 'pn') · 's:type' = a building or spot pressed · anything else = a command of the page
const LOW = .05, DAYS = 7, MIN = 20;   // under 5% of the week's players, seven whole days counted, at least 20 players
// [group, name, doors, never hide: story, money, safety, or the heart of the game]
const SYS = [
  ['ผู้คน', 'แชท', 'chat w:phone:chat w:chat', 1], ['ผู้คน', 'โทรศัพท์ สมุดเบอร์', 'call contact_add ctc w:phone:contacts w:phone:call'], ['ผู้คน', 'เพื่อน', 'friendgo w:friends'], ['ผู้คน', 'จดหมาย', 'mail w:mail', 1],
  ['ผู้คน', 'lifebook', 'idea w:ideas'], ['ผู้คน', 'ชาวเมือง', 'folktalk folkgift folkdo folklove w:folks w:folkgift', 1], ['ผู้คน', 'คำขอชาวเมือง', 'w:journal'], ['ผู้คน', 'คู่รักและแต่งงาน', 'spgo sphome w:couple w:wed s:wed'],
  ['ผู้คน', 'ครอบครัว ลูก', 'fam'], ['ผู้คน', 'แก๊ง', 'gang w:gang'], ['ผู้คน', 'เลือกตั้ง นายก', 'w:mayor s:mayordesk'], ['ผู้คน', 'พี่เลี้ยงผู้เล่นใหม่', 'w:mentor'], ['ผู้คน', 'ชวนเพื่อน', 'refuse w:invite', 1], ['ผู้คน', 'โปสการ์ดหาเพื่อนเก่า', 'pcd w:pcard'], ['ผู้คน', 'บ้านสวย เยี่ยมบ้าน', 'homevisit homelike w:homes'],
  ['เงิน', 'ตลาดกลาง', 'mkbook w:market s:market'], ['เงิน', 'แผงลอย', 'stall w:stalls'], ['เงิน', 'แลกของกับผู้เล่น', 'trade_offer'], ['เงิน', 'ประมูล', 'auc aucbid w:auc w:warehouse w:wedask s:warehouse'], ['เงิน', 'ธนาคาร', 'bankop w:bank s:bank', 1],
  ['เงิน', 'การ์ดบริษัท', 'stock w:bank:stock'], ['เงิน', 'ลอตเตอรี่', 'lotto w:lotto'], ['เงิน', 'เดลิเวอรี', 'order w:phone:food w:phone:mkt'], ['เงิน', 'งานไรเดอร์', 'order_take w:phone:rider w:rider s:rider'], ['เงิน', 'สร้างเมือง ลงขัน', 'w:proj s:proj'],
  ['เงิน', 'ประวัติการเงิน บิล', 'w:ledger w:phone:bills', 1], ['เงิน', 'ร้านเพชร เติมเพชร', 'pay gemswap w:gems w:topup w:gemx w:vip', 1], ['เงิน', 'ทาวน์พาส', 'tpass w:tpass', 1], ['เงิน', 'ตู้กาชา', 'gacha w:gacha', 1], ['เงิน', 'ดูโฆษณา', 'adstart w:ach', 1],
  ['ทำทุกวัน', 'หน้า วันนี้ และเควสต์', 'td_open w:quests', 1], ['ทำทุกวัน', 'กระดานคำขอ', 'bb w:bboard s:bboard'], ['ทำทุกวัน', 'ศาลาประชาคม', 'w:square s:square'], ['ทำทุกวัน', 'เรื่องของเมืองสัปดาห์นี้', 'w:week s:week', 1], ['ทำทุกวัน', 'พรุ่งนี้มีนัด', 'meet', 1], ['เนื้อเรื่อง', 'แผนซ้อนแผน', 'plot w:plot', 1], ['ทำทุกวัน', 'แคปซูลเวลา', 'cap w:capsule s:capsule', 1], ['ผู้คน', 'ลานเพื่อนบ้าน', 'ngb w:neigh s:neigh', 1], ['ทำทุกวัน', 'ปฏิทิน', 'w:cal'], ['ทำทุกวัน', 'หนังสือพิมพ์', 'paperad w:paper'], ['ทำทุกวัน', 'อันดับ', 'w:rank'],
  ['สะสม', 'สมุดชีวิต', 'lbclaim w:lbook'], ['สะสม', 'สมุดเที่ยวเมือง', 'w:tour'], ['สะสม', 'สมุดปลา สถิติปลา', 'w:phone:fish w:fishrecs'], ['สะสม', 'เหรียญ รางวัล', 'achclaim w:achv w:rewards'], ['สะสม', 'กล้องและอัลบั้ม', 'photo w:camera w:album'], ['สะสม', 'เรื่องเล่า', 'w:storylog'], ['สะสม', 'เพาะพันธุ์สัตว์', 'eggbook w:breed w:eggbook'],
  ['เนื้อเรื่อง', 'รถสาย 99', 's2 s3 w:ms w:bus99 w:story', 1], ['เนื้อเรื่อง', 'จดหมายชาโดว์', 'shadow'], ['เนื้อเรื่อง', 'กล่องความทรงจำ', 'memlock w:memlock'],
  ['บ้าน', 'จัดบ้าน', 'hplace decor w:homedeco'], ['บ้าน', 'บ้านของฉัน', 'homeup w:myhome'], ['บ้าน', 'ไก่กับโอ่งดอง', 'hen w:hens'], ['บ้าน', 'สวนหลังบ้าน', 'yfarm w:yfield w:yzone s:yzone'], ['บ้าน', 'แขกที่มาสวน', 'gst w:guests', 1], ['บ้าน', 'ตู้ปลา', 'aq w:phone:aq'], ['บ้าน', 'สัตว์เลี้ยง', 'petcare w:pets w:petshop s:petshop'], ['บ้าน', 'หม้อชาบู', 'shabu w:shabu'], ['บ้าน', 'คอนโด', 'w:condo s:condo'],
  ['ของใช้', 'กระเป๋า', 'use w:bag', 1], ['ของใช้', 'ตู้เสื้อผ้า', 'wear w:bag:wear'], ['ของใช้', 'ออร่า', 'aura w:auras'], ['ของใช้', 'โรงช่างคราฟ', 'w:craft s:craft'], ['ของใช้', 'อู่ทำสีรถ', 'vpaint w:garage s:garage'],
  ['ร้าน', 'ร้านแฟชั่น', 'w:fashion s:fashion'], ['ร้าน', 'ร้านทำผม', 'w:barber s:barber'], ['ร้าน', 'ร้านเฟอร์นิเจอร์', 'w:furnshop s:furnshop'], ['ร้าน', 'ร้านต้นไม้', 'w:plantshop s:plantshop'], ['ร้าน', 'ร้านสะดวกซื้อ', 'w:cstore s:cstore', 1], ['ร้าน', 'ร้านเบเกอรี่', 'w:bakery s:bakery'], ['ร้าน', 'ร้านขนมไทย', 'w:sweets s:sweets'],
  ['ร้าน', 'ร้านอาหาร', 'w:restaurant s:restaurant'], ['ร้าน', 'ร้านของวัด', 'w:tshop s:tshop'], ['ร้าน', 'ร้านของฝาก ลูกโป่ง', 'w:pshop s:pshop w:balloon s:balloon'], ['ร้าน', 'ร้านอุปกรณ์', 'w:toolshop s:toolshop', 1], ['ร้าน', 'โชว์รูมรถ', 'w:dealer s:dealer'],
  ['เล่น', 'ตกปลา', 's:fishspot w:fishclub s:fishclub', 1], ['เล่น', 'แข่งตกปลา', 'w:fishcomp'], ['เล่น', 'ถ้ำสมบัติ', 'w:dg s:dg'], ['เล่น', 'บ้านผีสิง', 'haunt w:haunt s:haunt'], ['เล่น', 'คาสิโน', 'w:casino w:slot w:hilo w:roul w:bj s:casino s:slot s:hilo s:roul s:bj'], ['เล่น', 'เกมตู้ ตู้คีบ', 'w:arcade w:arcm w:claw s:arcade s:arcm s:claw s:apin'],
  ['เล่น', 'เครื่องเล่นสวนสนุก', 'w:ride s:ride'], ['เล่น', 'บาร์ คาราโอเกะ', 'w:bar w:bstage s:bar s:bstage'], ['เล่น', 'ฟิตเนส', 'gymbeat w:gymdesk s:gym s:gymdesk'], ['เล่น', 'หมอดู เซียมซี', 'w:fortune s:fortune s:siamsi'], ['เล่น', 'ทำบุญที่วัด', 'w:wpray w:merit s:wpray s:merit s:wbell s:wat'], ['เล่น', 'หอสมุด', 'w:library s:library s:tome'],
  ['เล่น', 'เรียนมหาวิทยาลัย', 'study w:school w:sdesk s:school s:sdesk'], ['เล่น', 'แข่งรถไรเดอร์', 'rb rbseek'], ['เล่น', 'ปล้ำแขน ล้วงกระเป๋า', 'crime'], ['เล่น', 'ใครคือคนร้าย', 'cujoin cuvote'], ['เล่น', 'คืนหมาป่า', 'wwjoin wwskill'], ['เล่น', 'คืนซอมบี้', 'znjoin'], ['เล่น', 'รอยแยก', 'rift'], ['เล่น', 'ฟาร์มสัตว์', 'w:ranch s:ranch s:rbarn'],
  ['เล่น', 'ครัวใหญ่', 'w:kitchen s:kitchen s:kpantry s:kgrill s:kpot s:kboard s:kpan s:kplate'], ['เล่น', 'ลานสุสาน', 'w:cem s:cem s:cemst'],
  ['เดินทาง', 'วินมอไซค์ รถเมล์', 'transit w:transit s:transit'], ['เดินทาง', 'แท็กซี่', 'taxi w:phone:taxi'],
  ['มือถือ', 'อากาศ', 'w:phone:wx'], ['มือถือ', 'เพลง', 'w:phone:music'], ['มือถือ', 'วอลเปเปอร์', 'w:phone:wall'], ['มือถือ', 'สนับสนุน', 'w:phone:support', 1], ['มือถือ', 'ตั้งค่า แจ้งบั๊ก', 'bug w:settings w:bug', 1], ['มือถือ', 'ข่าวอัปเดต', 'w:news', 1],
  ['งาน', 'งานของฉัน และภารกิจ', 'mission w:career w:staff w:shift sh', 1],
].map(([g, n, d, keep]) => ({ g, n, d: d.split(' '), keep: keep ? 1 : 0 }));
const WIN = new Set(SYS.flatMap(s => s.d.filter(x => x.startsWith('w:'))));
// the window a page says is open ('phone:fish', 'bank', …) → what is counted: the tab if it is a system of its own, else the window; '' = nobody asks about it
const winKey = k => { k = 'w:' + k; if (WIN.has(k)) return k; k = k.split(':').slice(0, 2).join(':'); return WIN.has(k) ? k : ''; };
// log = { day: { key: [uses, [logins]] } }, on = Set of this week's players, keyOf(type) = the keys buildings of that type are counted under
function view(log, today, on, keyOf) {
  const all = Object.keys(log).map(Number).sort((a, b) => a - b), first = all[0] ?? today, w0 = all.find(d => Object.keys(log[d]).some(k => k.startsWith('w:'))) ?? today, wk = all.filter(d => d > today - DAYS), full = from => Math.min(DAYS, Math.max(0, today - from));   // (whole days before today)
  const sys = SYS.map(s => {
    const who = new Set(); let uses = 0; const keys = s.d.flatMap(x => x.startsWith('s:') ? keyOf(x.slice(2)) : [x]);
    for (const d of wk) for (const k of keys) { const e = Object.hasOwn(log[d], k) && log[d][k]; if (e) { uses += e[0]; for (const l of e[1]) if (on.has(l)) who.add(l); } }
    const n = who.size, days = full(s.d.some(x => x.startsWith('w:')) ? w0 : first), pct = on.size ? Math.round(n / on.size * 1000) / 10 : 0;
    return { g: s.g, n: s.n, u: n, c: uses, pct, days, keep: s.keep, low: !s.keep && days >= DAYS && on.size >= MIN && n / on.size < LOW ? 1 : 0 };
  });
  return { wN: on.size, need: DAYS, min: MIN, days: full(w0), sys: sys.sort((a, b) => a.u - b.u || a.c - b.c) };
}
module.exports = { SYS, WIN, winKey, view, DAYS, MIN, LOW };
