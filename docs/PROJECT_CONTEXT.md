# NewLifeTown — ภาพรวมและขอบเขตผลิตภัณฑ์

เป้าหมายคือเมืองไทยเล็ก ๆ ที่อบอุ่น มีชีวิต ผู้เล่นผูกพันกับ NPC และเพื่อนผ่านอาชีพ บ้าน และเรื่องราวที่ชวนกลับมาทุกวัน ชื่อในเกมปัจจุบันคือ Lifetown / ชีวิตนี้เลือกได้ ใช้ชื่อโครงการ NewLifeTown ในเอกสารภายใน

## แผนที่โค้ด

- public/index.html และ manifest.json เป็นทางเข้า Mobile Browser/PWA โลก 2D top-down ใช้ Canvas 2D ส่วน HUD และ panel เป็น DOM บน canvas ใช้ Vanilla JS และ CSS รองรับทั้งสองแนว ภาษาอยู่ใน public/lang.js และ lang_en.js
- public/game.js ใช้ wrapper เดียวและ //#part ตามลำดับ ดู server/static.js, server/join_parts.js, Dockerfile และ tools/client_src.js ก่อนแยกไฟล์ การทดสอบเฉพาะ game.js อาจไม่ครอบคลุมส่วนประกอบ
- public/network.js เชื่อม /ws และรวม me แบบเต็มหรือ delta ก่อน refresh หน้าจอ Node.js ใน server/index.js ตรวจสิทธิ์ สถานะ ตำแหน่งและต้นทุนตาม action ก่อนเปลี่ยนข้อมูล server/data.js เป็นแหล่งข้อมูลเกม ส่วน server/store.js ดูแล persistence รายละเอียด live อยู่ใน [Deployment](DEPLOYMENT.md)
- ดู [Design System](DESIGN_SYSTEM.md) สำหรับเส้นทาง panel และ [QA](QA_CHECKLIST.md) สำหรับเงื่อนไขทดสอบ เอกสารเดิมอย่าง npc_bonds_plan.md, npc_stories.md และ season3_story.md เป็นบริบทงานเขียน ต้องเทียบกับ runtime แยกตาม season

## ตรวจเทียบ Vision ที่ 43fa891

| สถานะ | สิ่งที่ทราบและหลักฐาน |
|---|---|
| Implemented | Career Level ใช้ me.lv ใน public/hud.js, เศรษฐกิจ LC และ Diamond, real-time multiplayer, บ้านและเฟอร์นิเจอร์ใน public/homedeco.js และ server/index.js, daily/weekly quests ใน public/gang.js |
| Implemented | NPC มี folkTalk และ folkGift ใน server/index.js เนื้อเรื่องหลักสาย 99 ใน server/mainstory.js มี 8 บท 6 ตอนจบตาม choices และเงื่อนไขข้ามรอบ เก็บ a.ms ต่อผู้เล่นและ a.endings แยกจากความคืบหน้ารอบนั้น |
| Implemented บางส่วน | server/eggs.js มี TOTAL 18 และ HOOD_LINES 5 เบาะแส มีความลับอีกกลุ่มใน server/data.js และ server/index.js ต้องทำบัญชีแยก ID และตัดซ้ำก่อนเทียบเป้า |
| Implemented บางส่วน | public/vehicles.js ตรวจชื่อก่อนสร้างตัวละคร public/network.js เรียก showStory(0) สำหรับตัวใหม่ public/intro.js มีพี่ฟ้าและความจำเลือนรางหลังสร้างตัวละคร เหตุการณ์รถเมล์และโรงพยาบาลใน mainstory ไม่ยืนยันลำดับ Intro ตามเป้า |
| Planned | Intro ตาม Vision คือ เลือกตัวละคร → ขึ้นรถเมล์ → อุบัติเหตุ → ตื่นในโรงพยาบาลและสูญเสียความทรงจำ → พบพี่ฟ้า → ตั้งชื่อ → เริ่มชีวิตในเมือง เป้าหมาย Mixed Discovery 30 จุดและเนื้อเรื่อง 15–20 ชั่วโมงยังต้องตรวจรับ |
| Unknown | ยังไม่ยืนยันเวลาเล่นจริง จำนวนความลับทั้งเมืองหลังตัดซ้ำ หรือกฎห้องสมุดเมืองปิด 22:00 กฎ district เวลาเดียวกันเป็นคนละระบบ ต้องทดสอบว่าการเลือกเรื่องส่วนตัวไม่กระทบความต่อเนื่องของผู้เล่นอื่น |

Implemented หมายถึงพบในโค้ด ขอบเขตที่ตรวจจริงอยู่ใน [Current Status](CURRENT_STATUS.md) Vision ไม่ให้สิทธิ์เพิ่มฟีเจอร์เอง
