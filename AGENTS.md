# NewLifeTown — คู่มือเริ่มงานทุก Session

**ภาพอาคารบนแผนที่ LifeTown ทุกครั้ง** ใช้ [มุมสูง 3/4 top-down หน้าตรงแบบชุดวัด](.claude/ART_STYLE.md) ไม่หมุนเฉียงซ้ายขวา ใช้มุมเดียวกันทุกฤดู

> **repo นี้มี 2 เกม ดูก่อนว่าเจ้าของสั่งเกมไหน** · เกมที่ 1 **Lifetown** (เปิดเล่นจริง) = `server/` `public/` ใช้ไฟล์นี้ · เกมที่ 2 **LifeTown Origins ตำนานบ้านไทรทอง** (กำลังออกแบบ) = `origins/` อ่าน [origins/README.md](origins/README.md) · เจ้าของพูดว่า "เกมใหม่ / Origins / บ้านไทรทอง / เกมล่าง" = เกมที่ 2 นอกนั้น = เกมที่ 1

1. อ่าน [REPO_MAP](REPO_MAP.md) ก่อน (แผนที่ระบบทั้งหมดและกติกาทำงานร่วมกัน) แล้วอ่านส่วนที่เกี่ยวข้องใน [CURRENT_STATUS](docs/CURRENT_STATUS.md) ตรวจ git status -sb, HEAD, branch และเทียบ remote ที่เกี่ยวข้องด้วย git ls-remote โดยไม่เปลี่ยน checkout ระวังงานค้างของผู้ใช้
2. อ่าน [PROJECT_CONTEXT](docs/PROJECT_CONTEXT.md), [ROADMAP](docs/ROADMAP.md), [DECISIONS](docs/DECISIONS.md) และเอกสารตามงานก่อนพัฒนา งาน UI อ่าน [DESIGN_SYSTEM](docs/DESIGN_SYSTEM.md) งานทดสอบอ่าน [QA_CHECKLIST](docs/QA_CHECKLIST.md) งานเผยแพร่อ่าน [DEPLOYMENT](docs/DEPLOYMENT.md)
3. ตรวจ CLAUDE.md, README.md, เอกสารระบบเดิมและโค้ดจริงก่อนใช้ข้อมูล ยึดคำสั่งล่าสุดของเจ้าของและขอบเขตที่อนุมัติ คำแนะนำเก่าให้ pull, commit หรือ push อัตโนมัติไม่ถือเป็นการอนุมัติ ถ้าเอกสารขัดกับโค้ด ให้รายงานความต่าง
4. สื่อสารภาษาไทย ใช้ English สำหรับ technical identifiers และ source code ใช้ชื่อที่ผู้เล่นเห็นตาม CLAUDE.md
   งานออกแบบ ไอเดีย หน้าต่าง หรือภาพ อ่าน [TASTE](docs/TASTE.md) ก่อน · ก่อนแก้ระบบไหน `grep -n "<ไฟล์หรือคำ>" docs/SYSTEMS.md` · วิธีทำภาพ ทดสอบ ขึ้นเว็บ [HOWTO](docs/HOWTO.md)
5. **เจ้าของส่งรูปใหม่มา (ชุด ตัวละคร สัตว์ ของ) = อ่านและทำตาม [new_picture](docs/design/new_picture.md) ให้ครบทุกข้อ** รวมท่านั่ง ท่านอน หลับตา และท่าถือของ

## ใช้ทุกแชทตั้งแต่เริ่มงาน

- jump-edit — ใช้ `rg -n "<symbol_or_keyword>" <dir>` ในขอบเขตงาน ค้นหาเฉพาะฟังก์ชันหรือจุดที่เกี่ยวข้อง แล้วใช้ `sed -n` อ่านภายในช่วง ±30 บรรทัดก่อนแก้ ไม่สแกนทั้ง repo ไม่เททั้งไฟล์ ไม่อ่านไฟล์เดิมซ้ำถ้าไม่มีการเปลี่ยนแปลง แก้ให้น้อยที่สุดและรันเฉพาะ test ที่ครอบคลุมจุดแก้
- ใช้ [ponytail](.agents/skills/ponytail/SKILL.md) ระดับ full ร่วมกับ jump-edit และ Token-Saving Rules ทุกครั้ง ให้กฎสองข้อเดิมมาก่อนหากขัดกัน
- Token-Saving Rules — ห้ามใช้ Browser Tools จับภาพหน้าจอ หรือตรวจ mockup เว้นแต่ผู้ใช้ขอชัดเจน แสดง log ทดสอบหรือ build เฉพาะบรรทัดที่ล้มเหลวหรือท้ายสุดไม่เกิน 30 บรรทัด งดรายงานทีละขั้น สรุปสั้น ๆ เฉพาะสิ่งที่เปลี่ยนและสิ่งที่ควรทดสอบต่อ ก่อนจบงานใหญ่อัปเดต HANDOFF.md ให้ยาวไม่เกิน 20 บรรทัด

## เสร็จงาน = เขียนอัปเดตทุกครั้ง (เจ้าของสั่ง 25 ธ.ค.)

`node tools/done.js --by codex "ทำอะไรไป" "ต่อไปทำอะไร"` ก่อนส่งงาน ไม่ต้องรอให้สั่ง (ขึ้นเว็บแล้วเติม `--live`) เป็นการแก้เอกสารในขอบเขตงานเดิม

## วงจรงาน

Inspect → Plan → Design (เสนอภาพหรือ mockup สำหรับ UI) → Approval → Implement → Test → Review → Document → Release → Verify

- ระบุเป้าหมาย ไฟล์ ข้อยกเว้น acceptance criteria และทางย้อนกลับ รออนุมัติก่อน implement ทำเฉพาะขอบเขตนั้น รายงานปัญหานอกขอบเขตแยกต่างหาก
- รักษา gameplay, multiplayer, server authority, saves, payment security, ของที่ซื้อ, onboarding, HUD Phase 2, Farm, legacy, มือถือสองแนวและสองภาษา หลีกเลี่ยง dependency และ refactor ที่ไม่จำเป็น
- ใช้ข้อมูลจำลองแยกเท่านั้น ห้ามแก้ข้อมูลผู้เล่นจริง ห้ามเก็บ secrets, credentials หรือข้อมูลส่วนตัวใน repo, ภาพ, log และรายงาน
- ตรวจ diff รวมไฟล์ใหม่และผลทดสอบจริง แยกผลที่รับมา สิ่งที่วัดเอง และสิ่งที่ยังไม่ตรวจ ห้ามสรุปผ่านจากการอ่านโค้ดอย่างเดียว
- เมื่อจบทุก Phase อัปเดต CURRENT_STATUS, ROADMAP และเอกสารที่เปลี่ยนตามจริง ระบุ revision, หลักฐาน, ความเสี่ยง, rollback และการอนุมัติถัดไป เก็บข้อมูลแต่ละเรื่องไว้ที่เดียวแล้วเชื่อมลิงก์
- ห้าม commit, push, merge หรือ deploy เว้นแต่ได้รับอนุมัติชัดเจนสำหรับการกระทำนั้น การอนุมัติแผนแยกจากการอนุมัติ release โดยเฉพาะ main ซึ่ง trigger deploy แม้เปลี่ยนแค่เอกสาร หลัง deploy ต้องตรวจ Production ข้อยกเว้นเดียว (ตรงกับ CLAUDE.md): งานเล็กที่เจ้าของสั่งแก้แล้ว commit และ push เข้าสาขา session ได้เลย ส่วน main และ deploy ต้องได้คำสั่งชัด ("ขึ้นเว็บ") เสมอ รอบที่สั่งให้ตรวจอย่างเดียว ห้ามแก้ ห้าม commit ห้าม push
