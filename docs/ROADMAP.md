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
| 4A | World Visual | 113c824 ตะแกรงระบายน้ำและพื้นหน้าร้าน |
| 4B | Lighting & Weather | 113c824 สีพื้นหน้าร้านตามกลางคืนและฝน |
| 4C | Character Animation | 113c824 รอยก้าวเดินและวิ่งของผู้เล่น |
| 4D | Performance | 113c824 ลดคำนวณลมและสำเนาเส้นทาง รอวัด FPS และ RAM |
| 5A | NPC Life | 113c824 บทสนทนาตามเวลา · เพิ่มตารางถัดไปและแก้ตำแหน่งตาเฉยในเครื่อง |
| 5B | Relationship | 113c824 ใช้ระดับสนิทและความสัมพันธ์ที่เปิดเผยแล้ว · คู่สมรสเลือกเรื่องและผลัดกันเลี้ยงข้าวในเครื่อง |
| 5C | Dynamic Events | 113c824 เรื่องลานเมืองตามฝน วันเกิด และการสุ่ม |
| 5D | Story Expansion | 113c824 4 เหตุการณ์ 8 ตอนจบในเซสชัน · เพิ่มรถเข็นของเรา 3 บทในเครื่อง |
| 6A | Career & Economy | 113c824 กรองใบอนุญาตและแสดงค่าจ้างจากเซิร์ฟเวอร์ · ตรวจปลายทางเอกสารและแผงลอยซื้อหลายชิ้น แสดงยอดสุทธิและสรุปยอดขายส่วนตัวในเครื่อง · จำลองรายได้ส่งเอกสารและ ICU Lv.1–7 |
| 6B | Housing | 113c824 กรองของบ้านและสวน เพิ่มสถานะมื้ออาหารและแปลงแห้งในเครื่อง |
| 6C | Multiplayer | 113c824 กรองเพื่อนและเป้าหมายร่วม แก้ AFK เยี่ยมบ้านและทดสอบรดน้ำสองบัญชีในเครื่อง |
| 7 | Production Polish | ทดสอบโหลดจำลอง 100 บัญชีพร้อมกันในเครื่อง · ตรวจในเครื่อง ดู CURRENT_STATUS เผยแพร่ 113c824 รอตรวจอุปกรณ์จริง |

## ข้อเสนอ 3A.1

1. เสนอ mockup แนวตั้งและแนวนอนพร้อมรายการ selector ตาม [Design System](DESIGN_SYSTEM.md) และรออนุมัติก่อนลงมือ
2. จำกัด implementation ที่ public/style.css สำหรับ token ระดับ panel, ผิวและขอบ, header, close, typography, spacing, ปุ่มและแท็บมาตรฐานของแผงที่ระบุได้แน่ชัด ตรวจ safe area และ scroll
3. ห้ามเปลี่ยน DOM, JS, HUD, เนื้อหาเฉพาะแผง, inventory grid, item actions, payment, protocol, server หรือ save หาก CSS แยกแผงไม่ได้ ให้หยุดส่วนนั้นแล้วเสนอ data-panel-kind แยก
4. เกณฑ์ผ่านตาม [QA](QA_CHECKLIST.md) พร้อมภาพก่อนและหลัง ข้อจำกัด และ diff ย้อนกลับได้ด้วยการถอนเฉพาะกฎใหม่ของ Phase นี้โดยคงงานอื่นไว้
