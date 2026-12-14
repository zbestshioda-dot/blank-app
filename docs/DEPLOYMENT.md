# Deployment และ Rollback

Production คือ https://newlifetownth.fly.dev แอป Fly.io newlifetownth อ้างอิง fly.toml, Dockerfile, server/store.js และ .github/workflows/ ก่อนใช้เสมอ README ส่วนโฮสต์ทางเลือกเป็นข้อมูลเดิม

## จุดควบคุม

- .github/workflows/fly-deploy.yml ทำงานเมื่อ push เข้า main รวม merge และการแก้เฉพาะเอกสาร หรือเมื่อสั่ง workflow_dispatch มีขั้น deploy แบบ remote build และ ha=false การรันจบอาจข้าม deploy ได้ ให้ตรวจ step จริง
- fly.toml ใช้ STORAGE=file และ volume data ที่ /data รักษา mount และข้อมูลไว้ ห้ามใช้ฐานข้อมูลจริงเพื่อทดสอบ ห้ามเปลี่ยน player data
- Workflow เดิมมีขั้นทำลาย volume เก่าชื่อ lifetown_data และจัดการ machine ที่ไม่มี mount ก่อนปล่อยต้องตรวจผลกระทบต่อ machine และ volume จริง หากระบุไม่ได้ว่าอะไรถูกลบ ให้หยุดและรายงาน ห้ามสั่ง workflow เพื่อทดลอง
- backup.yml ตั้งเวลา backup เข้ารหัสทุก 6 ชั่วโมง และ restore-drill.yml ตรวจสำเนาแยกตามกำหนด ตรวจเวลา ผลสำเร็จ และอายุสำเนาจริงก่อนปล่อย ตารางเวลาอย่างเดียวไม่ยืนยันว่ากู้ได้ ห้ามนำข้อมูล backup หรือ credentials เข้า repo

## ก่อนและหลังปล่อย

1. ตรวจ SHA และ diff กับ main ล่าสุด ระบุผู้อนุมัติ ขอบเขต branch และ release ที่จะปล่อย เก็บหมายเลข release เดิมและ image digest ที่ใช้งานได้ พร้อมตรวจความเข้ากันได้ของ saves และ WebSocket ทั้งไปและกลับ
2. ตรวจ [QA](QA_CHECKLIST.md), backup และแผนย้อนกลับ รออนุมัติชัดเจนตาม [AGENTS](../AGENTS.md) สำหรับ commit, push, merge และ deploy แต่ละรายการ ห้าม force push
3. หลังปล่อย ตรวจ run ที่ตรง SHA, deploy step, Fly release และ health check /healthz ดู error โดยไม่เผยข้อมูลส่วนตัว ตรวจหน้า login, assets และ cache แยกผล live จาก local การตรวจในเกมจริงให้เจ้าของดำเนินการหรือใช้ขั้นตอนที่ได้รับอนุญาต
4. อัปเดต CURRENT_STATUS ด้วย SHA, UTC, ผล, หลักฐาน, ความเสี่ยงคงเหลือ และจุด rollback

## เมื่อเกิด regression

หยุดการปล่อยเพิ่มเมื่อ health ล้มเหลว เข้าเกมไม่ได้ ของหรือเงินผิดปกติ หรือ client/server ไม่เข้ากัน บันทึกเวลาและอาการ แจ้งเจ้าของและขออนุมัติ rollback ก่อนลงมือ

- ถ้า image เดิมอ่าน save ปัจจุบันได้ ให้เลือก image digest ของ release ที่ดีล่าสุดซึ่งตรวจไว้บนแอปเดิม คง mount, configuration และ volume ตรวจ health และ smoke ซ้ำ
- ทางเลือก Git คือเตรียม revert เฉพาะ commit ที่ก่อปัญหาบนสาขาแยก ทดสอบแล้วเข้ากระบวนการอนุมัติปกติ การย้อน main ทำให้ deploy อีกครั้ง
- ถ้า schema ไม่เข้ากันหรือสงสัยข้อมูลเสีย ห้ามย้อน image โดยเดา ห้ามกู้ทับ production หยุดและเสนอแผนตรวจสำเนาแยกให้เจ้าของตัดสินใจ การ rollback แอปไม่ย้อนธุรกรรมหรือ player saves
