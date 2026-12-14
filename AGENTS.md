# NewLifeTown — คู่มือเริ่มงานทุก Session

1. อ่าน [CURRENT_STATUS](docs/CURRENT_STATUS.md) ก่อนเสมอ ตรวจ git status -sb, HEAD, branch และเทียบ remote ที่เกี่ยวข้องด้วย git ls-remote โดยไม่เปลี่ยน checkout ระวังงานค้างของผู้ใช้
2. อ่าน [PROJECT_CONTEXT](docs/PROJECT_CONTEXT.md), [ROADMAP](docs/ROADMAP.md), [DECISIONS](docs/DECISIONS.md) และเอกสารตามงานก่อนพัฒนา งาน UI อ่าน [DESIGN_SYSTEM](docs/DESIGN_SYSTEM.md) งานทดสอบอ่าน [QA_CHECKLIST](docs/QA_CHECKLIST.md) งานเผยแพร่อ่าน [DEPLOYMENT](docs/DEPLOYMENT.md)
3. ตรวจ CLAUDE.md, README.md, เอกสารระบบเดิมและโค้ดจริงก่อนใช้ข้อมูล ยึดคำสั่งล่าสุดของเจ้าของและขอบเขตที่อนุมัติ คำแนะนำเก่าให้ pull, commit หรือ push อัตโนมัติไม่ถือเป็นการอนุมัติ ถ้าเอกสารขัดกับโค้ด ให้รายงานความต่าง
4. สื่อสารภาษาไทย ใช้ English สำหรับ technical identifiers และ source code ใช้ชื่อที่ผู้เล่นเห็นตาม CLAUDE.md

## วงจรงาน

Inspect → Plan → Design (เสนอภาพหรือ mockup สำหรับ UI) → Approval → Implement → Test → Review → Document → Release → Verify

- ระบุเป้าหมาย ไฟล์ ข้อยกเว้น acceptance criteria และทางย้อนกลับ รออนุมัติก่อน implement ทำเฉพาะขอบเขตนั้น รายงานปัญหานอกขอบเขตแยกต่างหาก
- รักษา gameplay, multiplayer, server authority, saves, payment security, ของที่ซื้อ, onboarding, HUD Phase 2, Farm, legacy, มือถือสองแนวและสองภาษา หลีกเลี่ยง dependency และ refactor ที่ไม่จำเป็น
- ใช้ข้อมูลจำลองแยกเท่านั้น ห้ามแก้ข้อมูลผู้เล่นจริง ห้ามเก็บ secrets, credentials หรือข้อมูลส่วนตัวใน repo, ภาพ, log และรายงาน
- ตรวจ diff รวมไฟล์ใหม่และผลทดสอบจริง แยกผลที่รับมา สิ่งที่วัดเอง และสิ่งที่ยังไม่ตรวจ ห้ามสรุปผ่านจากการอ่านโค้ดอย่างเดียว
- เมื่อจบทุก Phase อัปเดต CURRENT_STATUS, ROADMAP และเอกสารที่เปลี่ยนตามจริง ระบุ revision, หลักฐาน, ความเสี่ยง, rollback และการอนุมัติถัดไป เก็บข้อมูลแต่ละเรื่องไว้ที่เดียวแล้วเชื่อมลิงก์
- ห้าม commit, push, merge หรือ deploy เว้นแต่ได้รับอนุมัติชัดเจนสำหรับการกระทำนั้น การอนุมัติแผนแยกจากการอนุมัติ release โดยเฉพาะ main ซึ่ง trigger deploy แม้เปลี่ยนแค่เอกสาร หลัง deploy ต้องตรวจ Production
