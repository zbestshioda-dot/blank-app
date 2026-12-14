# สถานะล่าสุด — 2026-12-14 UTC

**3A.7 ตรวจ release แล้ว ส่วน 3B–7 อยู่ใน working tree บน main 9981982**

- [Actions #921](https://github.com/zbestshioda-dot/blank-app/actions/runs/49241118144) success, Production /news.js ตรงกับ public/news.js ทุกไบต์ และ news.test.js ผ่าน
- คำสั่งให้ทำทุกเฟสต่อครอบคลุม implementation ในเครื่อง เลือกปรับโทรศัพท์ บทสนทนา และ motion เฉพาะสองส่วนนี้ตาม [Design System](DESIGN_SYSTEM.md) เจ้าของอนุมัติ release 3B–7 บน main แล้ว
- Node 22.21.1 ตาม Dockerfile ใช้ DATA_DIR ชั่วคราว npm test ผ่าน 90 ไฟล์รวม tools/phone_ui.test.js และ save 295 fields ไม่รวม payment ตรวจ syntax ของ joined client และจำลองบทสนทนา TH/EN ผ่าน
- ลบปีกกาปิดเกินเดิมที่ public/style.css:3197 ของ 9981982 เพื่อให้ PostCSS 8 ตรวจไฟล์เต็มผ่าน รวมกฎใหม่ 23 กฎ ปรับข้อความค้นหาไม่พบให้ใช้ tr และตัดบรรทัดคำค้นยาว
- ยังไม่ตรวจ Browser อุปกรณ์จริงหรือ FPS ก่อนเผยแพร่ตรวจรายการใน HANDOFF.md หากต้องย้อนงาน local ให้เอาเฉพาะ diff 3B–3D ใน public/style.css และ public/wallpaper.js ออกโดยเทียบ 9981982

## Phase 4–7 ในเครื่อง 2026-12-14 UTC

- ผู้ใช้สั่งทำถึง Phase 7 เลือกเพิ่มฟีเจอร์ฝั่ง client ตาม [Roadmap](ROADMAP.md) บนระบบเดิม ไม่มีการเปลี่ยนเศรษฐกิจฝั่ง server ตาราง NPC จริง ระบบครอบครัว save หรือ protocol
- Phase 7 ใช้ Node 22.21.1 และ DATA_DIR แยก npm test ผ่าน 91 ไฟล์รวม tools/town_ui.test.js, save 295 fields ผ่าน test:pay บน localhost ผ่าน 21 กรณีโดยใช้ Slip2Go และ Paddle จำลอง รอบแรกติด timeout เพราะชื่อแสดงผลบัญชีทดสอบตรงชื่อสงวน แก้ server/pay.test.js ให้ใช้ชื่ออื่นและรายงาน loginfail ทันที ไม่แก้โค้ดธุรกรรม
- Node Canvas จำลองพื้นหน้าร้าน 4 สถานะ รอยก้าว 9 กรณี เส้นทาง 4 กรณี และการวาดถนนซ้ำผ่าน ต้นไม้ 200 ต้นในชุดจำลองเรียก gust ครั้งเดียวต่อเฟรมและ 0 ใน ECO ยังไม่ได้วัด FPS, หน่วยความจำ หรือเวลาโหลดบนเครื่องจริง
- เมนูเรื่องเล่าลานเมืองเลือกเปิดเอง ไม่เปิดเหตุการณ์อัตโนมัติ ไม่ให้รางวัล บันทึกตอนจบล่าสุดต่อ NPC ในหน่วยความจำจนเปลี่ยนช่วงเวลา วันที่ หรือสภาพอากาศ รีโหลดแล้วเริ่มใหม่ ตัวเลือกสัมพันธ์ใช้เฉพาะข้อมูลเปิดเผยจาก server
- รายได้ส่งเอกสารเดิมประมาณจากช่วงคงที่ แต่ server/index.js คำนวณจากระยะทางและระดับ จึงใช้ยอดใบงานจริง ไม่เปลี่ยนการจ่าย
- ก่อน release ตรวจ TH/EN สองแนวบนอุปกรณ์จริง ทดสอบร่วมกันสองบัญชีจำลอง ตรวจการออกจากเรื่องและการรับงาน เก็บ baseline FPS, RAM และเวลาโหลด ตรวจ NEWS 2026-12-14towntales หลัง deploy
- ย้อนเฉพาะ 4–7 โดยนำ diff ใน daily.js, drawing.js, ground.js, werewolf.js, gang.js, homedeco.js, lang_en.js รวม server/pay.test.js และ tools/town_ui.test.js ออก พร้อมปรับเอกสาร เก็บ 3B–3D ไว้ ไม่มี migration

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

## 3A.4 — Local บน f1831d8 (2026-12-14 UTC)
ปรับ public/style.css เฉพาะธีม nlt ยกเว้น farm/hw/royal สำหรับ .list.shop.picker และ .qitem คง DOM และ handlers เดิม ย้อนโดยถอนบล็อก 3A.4
บัญชีจำลอง Chromium touch ตรวจ daily, week, cstore ภาษาไทย 6 ขนาดตาม QA รวม 18 กรณี และโหมด EN 5 กรณี (320×568 ทั้งสาม, 360×640 เฉพาะ quests สองแท็บ) ไม่พบ sheet ล้นแนวนอน ปุ่มที่วัดสูงอย่างน้อย 44 CSS px หยุดตามคำสั่งงด Browser ยังไม่ได้ตรวจภาพ ฟอนต์จริง ข้อความ EN ทั้งหมด หรือธุรกรรม
npm test ผ่าน 89 ไฟล์ ไม่รวม payment และ git diff --check ผ่าน ยังไม่ยืนยัน Production 3A.3 หรือเผยแพร่ 3A.4
ตรวจเพิ่มด้วย Node VM จำลองเฉพาะส่วนของ panels.js และ gang.js ผ่านการเลือกสินค้า จำนวน 1–10 ยอดรวม การรีเซ็ตจำนวน และเควสต์สองแท็บที่ 50%/100% พร้อมป้ายสำเร็จ ตรวจ tr() ได้ภาษาอังกฤษ 6 ข้อความ ยังไม่ยืนยัน DOM จริงที่เคยพบไทยปนอังกฤษ
เพิ่มคำแปลที่อนุมัติ 3 รายการใน public/lang_en.js สำหรับแท็บรายวันและรายสัปดาห์รวมตัวนับ ทดสอบ Node ทั้งมีและไม่มีอีโมจิจาก 40/60 เป็น 60/60 ย้อนกลับได้โดยถอนเฉพาะบรรทัดที่เพิ่มก่อน LT_RESET
แก้ตัวแทนจำนวนฝั่ง EN เป็น {0} หลังพบว่าเดิมแสดง {} ตามตัวอักษร รอบแรกตรวจแค่ภาษา รอบใหม่ตรวจข้อความและจำนวน 0/3 ถึง 3/3 ผ่านครบ 60 กรณีใน Node
แก้ปุ่มซื้อ cstore 2–10 ชิ้นใน public/panels.js ตามอนุมัติ นับเงินฝากบวกด้วยเหมือนซื้อชิ้นเดียว Node จำลองเทียบ takeCard ตรงกัน 60/60 เงินสดล้วนและกลุ่มควบคุมร้านอื่นอย่างละ 60/60 ผ่าน joined syntax ย้อนโดยคืนเงื่อนไข tot > me.money เฉพาะจุดนี้

## 3A.5 — Local บน f1831d8 (2026-12-14 UTC)
ปรับเฉพาะ public/style.css สำหรับโปรไฟล์ตนเองที่มี .prof > .phCol ใน nlt ยกเว้น farm/hw/royal และ phMode ใช้กรอบไม้ จัดคอลัมน์และแท็บให้ขึ้นบรรทัดใหม่ ตั้งปุ่มหลักขั้นต่ำ 44px คง JS และกฎกรอบรูปเดิม ย้อนโดยถอนบล็อก 3A.5
Node + PostCSS 8 ตรวจโครงสร้าง CSS, selector, จุดอ้างอิงใน gang.js และค่าปุ่มผ่าน ยังไม่ได้วัด DOM จริง ตรวจเฟส 3A.6 เมื่ออนุญาต Browser โดยเน้นกรอบที่ซื้อเมื่อ zoom เปลี่ยน ชื่อยาว แท็บไทย/อังกฤษ และการเลื่อนจอแนวนอน

## 3A.6 — Node QA บน f1831d8 พร้อมงาน local
NewLifeTown-3A6-check.cjs ใช้ PostCSS, css-select, htmlparser2 และ css-mediaquery ผ่าน 40 กรณีจำลอง selector ของแผงกับธีม และตรวจ media query กริดกระเป๋า 320/360/390/699/700/915/1280px ผ่าน ยังไม่วัดขนาดจริงหรือสัมผัส งด Browser ตามคำสั่ง
ตรวจอาการกระตุกเฉพาะลูป G.props ใน drawing.js ด้วย Node ข้อมูลเกม 1049 ชิ้น mock การซ่อน ต้นแบบคัดเฉพาะพื้นที่ในหน่วยความจำให้รายการตรงกัน 3600 กรณี median 7 รอบเดินจำลอง 1800 เฟรม ลดจาก 0.047 เป็น 0.007 ms ต่อเฟรม เฉพาะลูปนี้ ยังไม่ยืนยันสาเหตุหรือ FPS จริง ไม่ได้แก้ runtime

### 3A.6 ปรับการวาดวัดเฉพาะ local
รายงานจากผู้เล่น 12 FPS, ground 59.4 ms, sprites 21.1 ms ก่อนแก้ ไม่ใช่ผลวัดซ้ำ ปรับ public/drawing.js ให้ขอบขวาและล่างของพื้นวัดอิงกล้องที่ปัดตำแหน่งแล้ว คง groundAhead และความละเอียดเดิม ใน public/temple.js ข้ามปลา ดอกบัว ธูปและใบไม้ที่พ้นจอเผื่อระยะภาพ ย้อนโดยถอนสองส่วนนี้
Node NewLifeTown-temple-check.cjs ใช้ @napi-rs/canvas ในหน่วยความจำ เทียบพิกเซลเฉพาะเอฟเฟกต์ตรงกัน 256/256 คำสั่ง fill/stroke/fillRect 33792 → 4875 ทดสอบกรอบพื้นจำลอง 35000 ตำแหน่ง 7 ขนาดจอ 5 DPR ครอบคลุมจอครบ ตรวจพื้นที่อื่นใช้สูตรเดิม จำนวน drawImage เฉพาะกริดพื้น 305430 → 278664 ไม่รวม prefetch ผ่าน joined syntax ยังไม่ยืนยันความลื่นจริง ต้องวัดซ้ำเส้นทางเดิมและตรวจรอยต่อเมื่ออนุญาต

### 3A.6 ตัวเมือง local
ขยาย trimGround ใน public/drawing.js ไปยัง town ตามอนุมัติ ย้อนเฉพาะเมืองโดยเอาเงื่อนไข town ออก ตรวจ Node ด้วย NewLifeTown-town-temple-check.cjs ครอบคลุมจอ 35000 ตำแหน่งต่อพื้นที่ทั้งเมืองและวัด คำสั่งวาดพื้นเมืองจำลอง 305180 → 279016 ไม่รวมโหลดล่วงหน้า ผ่าน joined syntax ยังไม่มีผล FPS ของเมืองบนเครื่องจริง

## 3A.7 — 2026-12-14 UTC
เจ้าของอนุมัติ commit, push main และ deploy รวมเอกสารและสกิลที่เตรียมไว้ ฐาน f1831d8c5ee10ff8a393e0a633beeacba8abfbf5 ตรง remote ก่อนเผยแพร่ NEWS 2026-12-14townpanels ผ่าน news.test.js ไม่มีการเปลี่ยน server, save หรือ protocol หากต้องย้อนทั้งชุดให้เสนอ revert เฉพาะ commit นี้ตาม DEPLOYMENT.md ผลทดสอบอุปกรณ์จริงและ FPS ยังรอตรวจ
