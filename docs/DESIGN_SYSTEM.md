# Cozy Wooden UI — ฐานเดิมและข้อเสนอ

## สิ่งที่มีใน 43fa891

public/index.html:32 ใช้ body.warm.nlt และ :119 มี #panel > .sheet ครอบ #panelX กับ #panelBody ใน public/style.css:4656 และ 4689–4692 มีกรอบไม้ หัวเรื่องและปุ่มปิดอยู่แล้ว

| หน้าที่ | ตัวแปรเดิม | ค่าปัจจุบัน | สีเสนอเฉพาะ Panel |
|---|---|---|---|
| ขอบ | --nl-woodDk | #5C3A1A | #503321 |
| ไม้ | --nl-wood | #8B5A2B | #99663D |
| แสงไม้ | --nl-woodLt | #C08A50 | ใช้เดิม |
| พื้น | --nl-cream / --nl-cream2 | #FFF4DC / #F6E3BC | #F5E6C8 |
| เลือก | --nl-gold / --nl-goldDk | #E8B040 / #A8741A | #D8AA51 |
| ข้อความ | --nl-ink / --nl-mut | #4A2E16 / #8A6440 | ใช้เดิมและวัด contrast |
| ยืนยัน | ตรวจ .good ตาม theme | — | #77965D |

ข้อเสนอ 3A.1 ใช้ alias ภายในแผงก่อนเพิ่มสี ห้ามเปลี่ยน token ที่ HUD ใช้ร่วมกัน เลือกด้วยขอบทองและสัญลักษณ์ร่วมกัน แยก action ทำลายออกจาก action ปกติ คง pixel sprites และอัตราส่วนเดิม เป้าหมาย body 14–16 px, heading 18–20 px และพื้นที่แตะ 44×44 CSS px หลัง zoom ทดสอบสระและวรรณยุกต์ไทยกับ English ที่ยาวขึ้น

## แผนที่การทำงานและข้อควรระวัง

ตำแหน่งต่อไปนี้อ้างจาก public/ ที่ baseline ข้างต้น ให้ค้นชื่อ function อีกครั้งเมื่อ revision เปลี่ยน

- panels.js:5–17 openPanel(p) ตั้ง kind/st และ mode, reset preview เมื่อเปลี่ยนแผง closePanel() ซ่อนและยกเลิกลองชุด music.js ผูก #panelX ส่วน mainloop.js:138 ปิดแผงสถานีเมื่อออกห่างตามเงื่อนไข
- panels.js:76–112 refreshPanel(force) รอให้สัมผัสจบ ตรวจ panelSig เรียก gang.js:242 renderPanel(p) แล้วแทน innerHTML และเรียก bindPanel(), panelFind() เก็บ focus, draft, details และ scroll บางส่วนตาม selector และลำดับ DOM การเปลี่ยน wrapper หรือ class จึงมีผล
- loginevent.js:33 B() สร้าง button[data-m] โดย panels.js:168 bindPanel() ส่ง fn เข้า FN หรือส่งข้อความ t ไป server ผ่าน send(m) ห้ามทำ handler ซ้ำ รักษาหน่วงหลังเปิด 300 ms, gemCost(), bigCost() และยืนยันซ้ำภายใน 4 วินาที
- network.js รับ me และ refresh เมื่อข้อมูลสำคัญเปลี่ยน server/index.js จัดการ act, use, rod, wear, quest_reroll, achsync และ pay แค่เปิด profile ก็ส่ง achsync ได้ จึงใช้บัญชีจำลอง

| กลุ่ม | จุดเริ่มและส่วนประกอบที่ต้องรักษา |
|---|---|
| กระเป๋า | gang.js:672 อ่าน me.inv, rods, tools และ G.items ใช้ .bagG, .bagCats, .bagMain, .bagSlots, .bslot.on, .empty, .bstar, .block, .bagBar เก็บ gcat, gsort, gsel, bq, gtab ผ่าน FN.qtab และ wallpaper.js:154 #bagSrch ซึ่งแยกจาก #pFindQ |
| รายละเอียด | gang.js:695–705 .bagDet, .bdHead, .bdRows, .bdAct, rarTag, use, rod, star, lock, toss, boxPut ตามเงื่อนไข daily.js:1560 bagTip() แนบ .bagTip กับ body และ bagDrag() กดค้าง 450 ms ขยับ 10 px ยกเลิก hold ตรวจกล่องบ้านก่อน drop |
| ร้าน | gang.js:315 market, :436 cstore, :643 petshop, :884 furnshop, :942 fashion ใช้ daily.js itemIco(), bindSpr(), itemRow(), itemRowRaw() รักษา .list > .item, .em, .nm การตรวจ buy/rod ใน data-m สร้าง .list.shop, .pDock, .pQty, .pAct ตาม panel.pick และ pq 1–10 ป้ายราคา LC ถูกอ่านเพื่อคำนวณยอดแสดงผล |
| เพชร | gang.js:1005 .gemHero, .gemT และ G.pay → loginevent.js FN.openTopup() ส่ง pay/view → network.js เติม payRes → profile.js topupHtml(), bindPay() ใช้ paySel, #payTo และ #payQrSave ห้ามแตะ payOp(), QR, slip หรือ redirect |
| เควสต์ | gang.js:975 quests ใช้ me.quests / me.wquests, .tabs, .qitem, .done, .tag ปุ่ม guide และเงื่อนไขอาชีพ |
| โปรไฟล์และอุปกรณ์ | gang.js:1012 profile, p.titles, p.frames, .prof, .shGrid, .shTile และ profile.js frameHtml() ส่วนชุดอยู่ที่ bag gtab=wear, .looks > .look อุปกรณ์ใช้ gearHtml() ที่ gang.js:202 และ preview ผ่าน panels.js tryOnToggle(), tryXToggle() |
| ปุ่มและ modal | .primary, .good, .big, .tabs, .ftabs, .sheet .x ส่วน toasts.js:66–72 กำหนด SP_KINDS และ popup() สร้าง .req, .reqX ใต้ #reqTop หรือ #reqs นอก sheet |

## Responsive และขอบเขต

- style.css:104–112 ใช้ sheet เลื่อนและปุ่มปิด sticky มี safe area กฎ :953, :1623, :2247–2267, :2422–2430, :2735 และ :3266–3269 ซ้อนกัน จอไม่เกิน 620 px มี 5 คอลัมน์ หมวดเลื่อนแนวนอน รายละเอียด sticky ด้านล่างและซ่อน .bagDet > .sub แนวนอนสูงไม่เกิน 520 px มี zoom .78 ต้องดู computed style หลัง cascade
- จำกัดกฎใต้ html body.nlt:not(.farm) #panel และเลือกเฉพาะ component ที่ยืนยันได้ หลีกเลี่ยง .sheet หรือ button ระดับ global เพราะ #tradeWin, #mg และ theme warm, royal, hw, farm มี override รวมถึง !important
- ทบทวน .phMode, .soc, .bookMode, .bagMode และ .sp แยกกัน การตัด mode เหล่านี้อย่างเดียวไม่ป้องกัน topup และตู้เสื้อผ้า ห้ามถือว่า selector กลางปลอดภัยทุกแผง ดู [ขอบเขต](ROADMAP.md)

## 3B–3D ในเครื่องบนฐาน 9981982

- Phone home คงจำนวนแอปและลำดับเดิม ป้ายไม่เกินสองบรรทัด มีพื้นเข้ม ขยายพื้นที่แตะจุดเปลี่ยนหน้า เลื่อนแนวตั้งในหน้าล้นและผลค้นหา ล้อเมาส์เปลี่ยนหน้าเมื่อถึงขอบ
- #dlg อยู่ใต้ body โดยตรง ใช้ nlt ยกเว้น Farm เว้นที่ปุ่มเสียงเมื่อมี TTS จัดคอลัมน์ตามพื้นที่ ปุ่มเลือกสูงอย่างน้อย 44 CSS px ก่อน zoom
- ปุ่มตอบสนองเมื่อกดโดยไม่ย้ายตำแหน่งกรอบ เมื่อเปิด reduced motion ปิดการเคลื่อนไหวตกแต่งในส่วนที่แก้ การเปลี่ยนหน้าโทรศัพท์ทันทีและหยุดหมุนแบนเนอร์อัตโนมัติสำหรับทุกธีม

## Phase 4–6

- ลายถนนวาดตอนสร้างพื้น ทางเข้าใช้สีตามฝนและกลางคืนโดยคง NOFX ไว้ โหมดประหยัดหรือ reduced motion ลดการขยับต้นไม้และงดรอยก้าว
- เรื่องเล่าลานเมืองใช้กล่องบทสนทนาเดิม ผู้เล่นเลือกเข้าเองและกลับไปเมนู NPC ได้ ตัวกรองอาชีพ เพื่อนและของแต่งบ้านมีทางกลับไปดูทั้งหมด ไม่บันทึกตัวกรองลง save
