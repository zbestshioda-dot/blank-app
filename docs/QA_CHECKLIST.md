# QA และหลักฐานตรวจรับ

## เตรียมก่อนทดสอบ

- [ ] บันทึก SHA, diff, ขอบเขต, runtime และความเสี่ยง อ่าน [สถานะล่าสุด](CURRENT_STATUS.md) ตรวจว่าไม่มีการเชื่อมฐานข้อมูลจริง payment จริง หรือ service credentials
- [ ] ใช้ Node ตาม Dockerfile และ dependencies ตาม lockfile ในสภาพแวดล้อมแยก ใช้ local file ใน DATA_DIR ชั่วคราวใหม่ อย่าชี้ไป /data หรือส่ง DATABASE_URL เข้า process ทดสอบ ปล่อย STORAGE เป็นค่าเริ่มต้นสำหรับเมืองจำลองว่าง เพราะ STORAGE=file มี guard ป้องกันเมืองจริงหาย ห้ามปิด guard
- [ ] ตรวจ syntax ของไฟล์ที่เปลี่ยน ถ้าเกี่ยวกับ //#part ให้ตรวจ joined client ตาม Dockerfile และ tools/client_src.js

## ชุดตรวจที่รันแยกได้

จาก root รันทีละไฟล์ ตรวจ exit code และข้อความผิดพลาด เก็บ log ที่ไม่มีข้อมูลส่วนตัว

```sh
node server/mainstory.test.js
node server/eggs.test.js
node tools/hud.test.js
node tools/news.test.js
node tools/savekeys.test.js
node tools/reach.test.js
```

ก่อน release รัน npm test ใน sandbox ตรวจรายการที่ยกเว้นใน package.json โดยเฉพาะ server/pay.test.js ซึ่งใช้ npm run test:pay แยกในระบบจำลองเท่านั้น ตรวจ NEWS เมื่อมีอัปเดตเกมและ node tools/lang_missing.js เมื่อมีข้อความใหม่ ดูกติกาใน CLAUDE.md

## ทำซ้ำ Panel audit

ใช้ tools/play.js กับ Playwright และ Chromium ที่ติดตั้งในเครื่องทดสอบ ตัวช่วยสร้างผู้เล่นและเมืองชั่วคราวเอง ตัวอย่างเปิดกระเป๋าโดยตรง

```sh
node tools/play.js --phone --size 320x568 --set 'career=police,nb={"done":true;"t0":1797000000000},inv={"water":5;"bread":7;"coffee":99;"medkit":1},frames=[0],frame=0' --js '__lt.openPanel({kind:"bag"})' --out /tmp/nlt-bag-320.png
```

- [ ] ทวน 320×568, 360×800, 390×844, 915×412 และ 1280×720 สลับ --size และเปลี่ยน argument ของ openPanel เป็น {kind:"bag",gtab:"wear"}, {kind:"quests"}, {kind:"quests",tab:"week"}, {kind:"profile"}, {kind:"cstore",st:"cstore",ph:true,pick:"water"}, {kind:"gems"} ส่วนหน้าเติมใช้ __lt.FN.openTopup() เฉพาะ local วิธีนี้วัด renderer แยกจากเส้นทางเข้าแผงจริง
- [ ] ถ้าเทียบตัวเลขชุด 3A.0 ให้กำหนด deviceScaleFactor 1 ใน test harness ใช้ --hook อ่าน #panelBody.parentElement และขนาดปุ่มตาม [ตาราง](CURRENT_STATUS.md) บันทึก font ที่โหลดจริง ขนาด viewport, mode และ console errors แยกจากจำนวนภาพ
- [ ] ตรวจผ่าน trusted clicks ด้วยทางเข้าปกติ รวม NPC ระยะเข้าและออก การหมุนจอ เปิด keyboard, safe area, ปุ่มปิด, scroll ถึง action สุดท้าย และไม่มีข้อความซ้อนหรือตัดทั้งไทยและ English ตรวจอุปกรณ์จริงเพิ่มเติม
- [ ] ทดสอบกระเป๋าว่าง เต็ม ชื่อยาว จำนวนมาก ค้นหา sort หมวด แตะ กดค้าง drag และ cancel ระหว่างมี state update คง focus, scroll, selected, lock, favorite และจำนวนสินค้า
- [ ] ตรวจ disabled, confirm และ cancel ไม่ส่ง action ซ้ำ ทดลองเฉพาะข้อมูลจำลอง ตรวจเงิน ของที่ซื้อและสิทธิ์หลัง reconnect ใช้สอง client ยืนยัน server authority และ story แยกต่อคน
- [ ] เปรียบเทียบก่อนและหลังทั้ง warm nlt, Farm, legacy, onboarding, HUD, Phone, Trade, Social, Popup, preview ชุด และ payment ที่อยู่นอก scope ถ้าไม่มี fixture ให้ระบุ unverified
- [ ] ตรวจ diff และหลักฐาน บันทึก pass/fail/blocked พร้อม SHA และ rollback ลง CURRENT_STATUS ก่อนขออนุมัติ release
- [ ] ทดสอบกระเป๋า 65 ช่องที่ 360×640 และขนาดมาตรฐาน ตรวจทุกแถวไม่ทับกันและเลื่อนถึงช่องสุดท้าย
- [ ] เปิดหน้าต่างทิ้งไอเทมจำลองแล้วล็อก ตรวจว่าปิดเฉพาะคำขอของชิ้นนั้น ปลดล็อกแล้วต้องเปิดใหม่ ตรวจจำนวนหลังทิ้งหนึ่งหรือทั้งหมด

## Phase 4–7 ก่อนเผยแพร่

- [ ] รัน `node tools/town_ui.test.js` และ `node tools/phone_ui.test.js` จาก root ตามด้วย npm test และ test:pay ใน sandbox จำลอง
- [ ] เมื่อได้รับอนุญาตให้เปิด Browser เทียบเมืองจุดเดียวกันกับ 9981982 ช่วงกลางวัน กลางคืน และฝน ตรวจทางม้าลาย ทางเข้าร้านที่เปิดและปิด รอยก้าวตอนเดิน วิ่ง ขึ้นรถ และ reduced motion จับเวลาโหลด FPS และ RAM ด้วยอุปกรณ์เดียวกัน
- [ ] ทดสอบเรื่องเล่าลานเมืองใน TH/EN ทั้งแนวตั้งและแนวนอน เลือกทั้งสองคำตอบ กลับเข้าบทสนทนา เปลี่ยนช่วงเวลา ตรวจความสัมพันธ์ที่ยังปิดไว้และตรวจว่าไม่มีการเพิ่มรางวัล
- [ ] เทียบค่าจ้างกับใบงานจริงของบัญชีจำลอง กรองอาชีพตามใบอนุญาต สลับบ้าน/สวนและวางของ ทดสอบโทร เยี่ยมบ้าน และเป้าหมายเมืองด้วยผู้เล่นจำลองสองคนที่ออนไลน์และ AFK สลับกัน
