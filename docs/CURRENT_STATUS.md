# สถานะล่าสุด — 2026-12-14 UTC

**3A.3 อนุมัติ release รวมแก้ popup ทิ้งของ ตรวจ Actions และ live ก่อนยืนยัน**

## Baseline

- zbestshioda-dot/blank-app สาขา claude/career-choice-multiplayer-game-jk4pzj ตรวจ HEAD, origin/main และ GitHub refs ของทั้งสองสาขาตรงกันที่ 43fa89170e5ac06ede986e2b6a0b2fb4cb9c8caa ก่อนเขียนเอกสาร working tree สะอาด
- Production ล่าสุดที่เจ้าของรับรองคือ 43fa891 ไม่ได้ตรวจ live ใหม่ SHA ของ GitHub ไม่ยืนยันสิ่งที่กำลังรัน
- Handover ระบุ HUD Phase 2 complete, 374 checks ผ่าน 0 failed ไม่รวม payment, 295 save fields และ manual Production 10/10 คง Navigation, purchased frame, Career Level จาก me.lv, HUD Settings และ lt_hudvis, การตัด Settings ซ้ำ, ticker, eye position และ photo mode, Career EXP และ adaptive Thai date clock
- Known issue เดิม style.css:3328 ซ่อน #cWx ใน non-farm themes ยังไม่มีคำสั่งแก้

## หลักฐาน 3A.0

ตรวจ source ตาม [แผนที่ Panel](DESIGN_SYSTEM.md) และรัน Node รายไฟล์ตาม [QA](QA_CHECKLIST.md) ทั้งหกไฟล์ exit 0 ยืนยัน save 295 fields และ main story ถึง 6 endings รวมเส้นทางรอบสอง ไม่ได้รัน npm test เต็มหรือ test:pay รอบนี้

Chromium จำลอง touch ภาษาไทย DPR 1 ใช้ tools/play.js กับ scratch DATA_DIR และบัญชีอาชีพตำรวจ ผ่าน onboarding มีไอเทม 4 ชนิด เปิดด้วย __lt.openPanel และ FN.openTopup อ่านขนาดหลัง render ประมาณ 450 ms รวม 8 สถานะต่อจอ ได้แก่ bag, wear, quests, week, profile, cstore, gems, topup ตรวจพบ sheet มีขนาดและข้อความครบ 40 กรณี ส่วนต่าง scrollWidth กับ clientWidth ของ sheet เท่ากับ 0 ทุกกรณี ยังไม่ได้พิสูจน์ว่าเนื้อหาภายในทุกชิ้นไม่ถูกตัด

| Viewport | ปุ่มเตี้ยสุดใน #panelBody ของ bag / daily / profile (px) | ความสูงเนื้อหาเกินพื้นที่ sheet ของ bag / profile / cstore (scrollHeight − clientHeight) |
|---|---|---|
| 320×568 | 21 / 16 / 16 | 36 / 18 / 185 |
| 360×800 | 21 / 16 / 16 | 0 / 0 / 0 |
| 390×844 | 21 / 16 / 16 | 0 / 0 / 0 |
| 915×412 | 18 / 18 / 18 | 53 / 125 / 166 |
| 1280×720 | 21 / 19 / 19 | 0 / 165 / 289 |

- ตัวเลขปุ่มเป็นความสูงจาก getBoundingClientRect ปัดเศษ ไม่รวมพื้นที่แตะที่อาจขยายโดย parent การเลื่อนแนวตั้งเป็นพฤติกรรมที่ต้องทดสอบต่อ จอเล็กควรเน้นหมวดที่เลื่อนออกนอกจอ รายละเอียดที่บังพื้นที่ และความอ่านง่ายของปุ่ม
- ภาพรอบแรก 40 PNG ชุด NewLifeTown-3A0.zip ส่งแยกจาก repo ผลวัดรอบทวนบันทึกในตารางนี้ ใช้แนวทางใน QA เพื่อสร้างใหม่ได้
- Browser runner exit 1 พบ net::ERR_FAILED จากการปิด request ภายนอกไป Google Fonts อาจมีผลต่อ metrics ยังไม่ใช่ผลผ่านทั้งชุด ไม่มีการซื้อหรือรับรางวัล ทดสอบ cstore ด้วย ph:true และ pick water เพื่อไม่ปิดตามระยะ NPC, topup แสดงระบบปิดเท่านั้น
- ยังไม่รับรอง English, เครื่องจริง, Farm/legacy, การเข้าร้านผ่าน NPC, gesture ครบวงจร, payment จริง, multiplayer หลายคน หรือ PWA offline ดู [ประเด็น Vision](PROJECT_CONTEXT.md) เพิ่มเติม

## 3A.1 — 2026-12-14

หลังอนุมัติ mockup และ CSS เพิ่มกฎท้าย public/style.css เฉพาะ .sheet ที่มี #panelBody > .list > .qitem บน nlt ยกเว้น farm, hw, royal ใช้ :has และ CSS nesting เบราว์เซอร์เก่าอาจใช้หน้าตาเดิม คง DOM, JS, HUD และ payment เดิม

- Chromium จำลอง touch ภาษาไทย 5 ขนาดตามตารางด้านบน หลังแก้หัวแผง ตรวจ daily และ weekly พบปุ่มสูงอย่างน้อย 44 px ทั้ง 10 กรณี กว้างไม่ล้น sheet ตัวแปร --panel-edge ไม่ปรากฏใน bag, gems, topup ปิดบริการ ทั้ง 15 กรณี ไม่มี page error ใช้ fallback font โดยแทน Google Fonts stylesheet ด้วย CSS ว่างใน test harness
- ภาพ 320×568 มี toast ชั่วคราวทับหัวแผง ยังไม่ได้ทดสอบเครื่องจริง English และ Farm ในรอบนี้ หน้าอื่นยังไม่ใช้ foundation จนกว่าจะแยก scope ได้แน่ชัด
- อนุมัติ release 3A.1 รวม NEWS แล้ว ตรวจ GitHub Actions และ live ก่อนระบุว่าเผยแพร่สำเร็จ ย้อนกลับด้วยการ revert ชุด release ตาม DEPLOYMENT.md
- npm test ผ่าน 89 ไฟล์ exit 0 รวม savekeys 295 fields ไม่รวม test:pay รันในสภาพแวดล้อมแยกเพราะ sandbox เปิดเซิร์ฟเวอร์ auth_live ไม่สำเร็จ

## ผล Release 3A.1

2026-12-14 UTC main และเว็บที่ตรวจล่าสุด 9348e19fb, GitHub Actions 49201749920 Deploy success, /healthz ok, หน้าแรก 200, style.css และ news.js ตรงกัน ตรวจเฉพาะหน้า public จุดย้อนกลับก่อน release คือ 43fa891

## 3A.2 — Inventory

สร้างตาม Mockup ปรับบล็อก CSS 3A.2 ท้าย public/style.css สำหรับ #panel.bagMode ที่มี #bagSrch บน nlt ยกเว้น farm, hw, royal คงไอเทม ราคาและ action ตามเกมจริง หมวดเลื่อนแนวนอนบนมือถือ กริด 5 ช่อง เรียงเหนือไอเทมและแสดงรายละเอียดด้านขวาเมื่อกว้างอย่างน้อย 700px ย้อนโดยถอนเฉพาะบล็อกนี้ เพิ่ม NEWS 2026-12-14bagwood ตรวจ release บน GitHub Actions และเว็บจริงก่อนยืนยัน ย้อนกลับไป 9348e19fb หากจำเป็น
ผล local Chromium touch ภาษาไทย fallback font ทั้ง 5 ขนาดตามตาราง พบช่องของเล็กสุด 53px ปุ่มเรียงสูง 44px sheet ไม่ล้นแนวนอน ทดสอบคลิกหมวดยา เรียงจำนวน เลือกช่อง และค้นหาไม่พบที่ 1280px ไม่มี page error ผ่าน hud/news/savekeys/reach ไม่ได้ทดสอบเครื่องจริง English หรือ gesture ลากของ
ก่อนปล่อย 3A.2 npm test ผ่าน 89 ไฟล์ รวม 295 save fields ไม่รวม test:pay
ผล 3A.2 วันที่ 2026-12-14 UTC main 74188e671, Actions 49204686954 Deploy success, /healthz ok, หน้าแรก 200, style.css และ news.js ตรงกับ commit ยังไม่ตรวจในบัญชีจริง เสนอ 3A.3 รายละเอียดไอเทมแบบปกติและล็อก พร้อม tooltip

## 3A.2.1 — Hotfix 2026-12-14
กำหนด grid-auto-rows: max-content ในกริดกระเป๋า 3A.2 เพื่อป้องกันแถวบีบจนทับกัน ตรวจ Chromium แบบจำลอง 65 ช่องที่ 5 ขนาดเดิมและ 360×640 แถวห่าง 4px เลื่อนถึงท้ายได้ ไม่มีล้นแนวนอน npm test ผ่าน 89 ไฟล์ ไม่รวม payment ย้อนกลับได้ที่ 74188e671 ซึ่งมีปัญหาแถวซ้อนเดิม

3A.2.1 เผยแพร่ 4c115b490 Actions 49205339785 สำเร็จ healthz ok, CSS และ NEWS ตรงกับ live

## 3A.3 — Local
ตกแต่ง .bagDet และ .bagTip ใน public/style.css เพิ่ม class ตามสถานะจริงของ star, lock, toss ใน public/gang.js คง handlers เดิม ย้อนเฉพาะบล็อก 3A.3 และ class ของปุ่มสามตัว ก่อนเผยแพร่ต้องอนุมัติ release และเพิ่ม NEWS
ตรวจพบว่า send() ใน network.js กัน toss ขณะล็อกอยู่แล้ว แก้ loginevent.js ให้ปิด popup ที่ตรงกับ item เมื่อล็อกและไม่เปิดใหม่ขณะล็อก
ทดสอบ Chromium จำลอง touch ไทย fallback font 65 ช่อง 6 ขนาด gap 4px ไม่ล้นแนวนอน ติดดาวและล็อกปิดปุ่มทิ้ง ปลดล็อกเปิดปุ่มได้ กดค้างพบ tooltip ไม่มี page error ผ่าน hud/news/savekeys/reach และ joined syntax ยังไม่ทดสอบเครื่องจริง ภาษาอังกฤษหรือธุรกรรม
ทดสอบบัญชีจำลอง 65 ช่อง ล็อกแล้ว popup ปิด ปลดล็อกไม่คืน popup ของยังครบ 3 ชิ้น ทิ้งหนึ่งเหลือ 2 ทิ้งทั้งหมดเหลือ 0 npm test ผ่าน 89 ไฟล์ ไม่รวม payment ย้อนกลับที่ 4c115b490
