# Roadmap

| Phase | เป้าหมาย | สถานะ |
|---|---|---|
| 2 | HUD | Complete และคงพฤติกรรมเดิม |
| 3A.0 | Existing Panel UI Audit | Complete ดู [ผลตรวจ](CURRENT_STATUS.md) |
| 3A.1 | Panel Design Foundation | เผยแพร่ Quest ที่ 9348e19fb |
| 3A.2 | Inventory grid, หมวด, ค้นหา, sort | เผยแพร่ที่ 74188e671 |
| 3A.3 | Item details, tooltip และ actions | อนุมัติ release |
| 3A.4 | Shop และ Quest panels | เผยแพร่ 9981982 รอตรวจ EN |
| 3A.5 | โปรไฟล์หลักของตนเอง | เผยแพร่ 9981982 รอตรวจหน้าจอ |
| 3A.6 | Responsive และ integration QA | ผ่านเฉพาะส่วน Node รอทดสอบอุปกรณ์ |
| 3A.7 | Production sign-off | Actions #921 และ live NEWS ตรง 9981982 |
| 3B | Phone UI | Node ผ่าน รอตรวจ touch และค้นหาบนจอ |
| 3C | NPC Dialogue UI | Node TH/EN ผ่าน รอตรวจข้อความยาวและ TTS |
| 3D | Animation & Polish | Node ผ่าน รอตรวจ motion และ FPS |
| 4A | World Visual | Local ตะแกรงระบายน้ำและพื้นหน้าร้าน |
| 4B | Lighting & Weather | Local สีพื้นหน้าร้านตามกลางคืนและฝน |
| 4C | Character Animation | Local รอยก้าวเดินและวิ่งของผู้เล่น |
| 4D | Performance | Local ลดคำนวณลมและสำเนาเส้นทาง รอวัด FPS และ RAM |
| 5A | NPC Life | Local บทสนทนาตามช่วงเวลาและกิจวัตรเดิม |
| 5B | Relationship | Local ใช้ระดับสนิทและความสัมพันธ์ที่เปิดเผยแล้ว |
| 5C | Dynamic Events | Local เรื่องลานเมืองตามฝน วันเกิด และการสุ่ม |
| 5D | Story Expansion | Local 4 เหตุการณ์ 8 ตอนจบในเซสชัน |
| 6A | Career & Economy | Local กรองใบอนุญาตและแสดงค่าจ้างจากเซิร์ฟเวอร์ |
| 6B | Housing | Local ตัวกรองคลังของแต่งบ้านและสวน |
| 6C | Multiplayer | Local กรองเพื่อนพร้อมเล่นและแสดงเป้าหมายร่วม |
| 7 | Production Polish | ตรวจในเครื่อง ดู CURRENT_STATUS อนุมัติ release แล้ว รอ QA อุปกรณ์จริง |

## ข้อเสนอ 3A.1

1. เสนอ mockup แนวตั้งและแนวนอนพร้อมรายการ selector ตาม [Design System](DESIGN_SYSTEM.md) และรออนุมัติก่อนลงมือ
2. จำกัด implementation ที่ public/style.css สำหรับ token ระดับ panel, ผิวและขอบ, header, close, typography, spacing, ปุ่มและแท็บมาตรฐานของแผงที่ระบุได้แน่ชัด ตรวจ safe area และ scroll
3. ห้ามเปลี่ยน DOM, JS, HUD, เนื้อหาเฉพาะแผง, inventory grid, item actions, payment, protocol, server หรือ save หาก CSS แยกแผงไม่ได้ ให้หยุดส่วนนั้นแล้วเสนอ data-panel-kind แยก
4. เกณฑ์ผ่านตาม [QA](QA_CHECKLIST.md) พร้อมภาพก่อนและหลัง ข้อจำกัด และ diff ย้อนกลับได้ด้วยการถอนเฉพาะกฎใหม่ของ Phase นี้โดยคงงานอื่นไว้
