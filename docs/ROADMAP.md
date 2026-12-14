# Roadmap

| Phase | เป้าหมาย | สถานะ |
|---|---|---|
| 2 | HUD | Complete และคงพฤติกรรมเดิม |
| 3A.0 | Existing Panel UI Audit | Complete ดู [ผลตรวจ](CURRENT_STATUS.md) |
| 3A.1 | Panel Design Foundation | เผยแพร่ Quest ที่ 9348e19fb |
| 3A.2 | Inventory grid, หมวด, ค้นหา, sort | เผยแพร่ที่ 74188e671 |
| 3A.3 | Item details, tooltip และ actions | อนุมัติ release |
| 3A.4 | Shop และ Quest panels | Local CSS เฉพาะ shop picker และ quests รอตรวจ EN เพิ่ม ไม่รวม payment |
| 3A.5 | โปรไฟล์หลักของตนเอง | Local CSS ผ่าน Node รอตรวจหน้าจอ |
| 3A.6 | Responsive และ integration QA | Node ตรวจ selector และ breakpoint แล้ว รอตรวจหน้าจอจริง |
| 3A.7 | Production sign-off | อนุมัติ release รอตรวจ Actions และ live |
| 3B / 3C / 3D | Phone UI / NPC Dialogue UI / Animation & Polish | Proposal ยังไม่อนุมัติ |

## ข้อเสนอ 3A.1

1. เสนอ mockup แนวตั้งและแนวนอนพร้อมรายการ selector ตาม [Design System](DESIGN_SYSTEM.md) และรออนุมัติก่อนลงมือ
2. จำกัด implementation ที่ public/style.css สำหรับ token ระดับ panel, ผิวและขอบ, header, close, typography, spacing, ปุ่มและแท็บมาตรฐานของแผงที่ระบุได้แน่ชัด ตรวจ safe area และ scroll
3. ห้ามเปลี่ยน DOM, JS, HUD, เนื้อหาเฉพาะแผง, inventory grid, item actions, payment, protocol, server หรือ save หาก CSS แยกแผงไม่ได้ ให้หยุดส่วนนั้นแล้วเสนอ data-panel-kind แยก
4. เกณฑ์ผ่านตาม [QA](QA_CHECKLIST.md) พร้อมภาพก่อนและหลัง ข้อจำกัด และ diff ย้อนกลับได้ด้วยการถอนเฉพาะกฎใหม่ของ Phase นี้โดยคงงานอื่นไว้
