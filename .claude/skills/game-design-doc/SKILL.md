---
name: game-design-doc
description: Write a short design doc (GDD) for one new feature/system of เมืองชีวิตนี้ปั้นได้ before building it — goal, player loop, numbers, rewards, sinks, UI, server/client split, NEWS line, risks. Use when the user says "ออกแบบระบบ", "เขียน GDD", "วางแผนฟีเจอร์", "design doc", or before any big feature (new career, building, event, minigame).
---

# Feature design doc (1 page, not a novel)

1. `git pull`; read `docs/TASTE.md`; check it isn't already in the game: `grep -n "<keyword>" public/game.js server/*.js` + NEWS in `public/news.js`.
2. Pull real numbers first (never invent prices/pay): `node tools/balance.js`, grep `server/data.js` for nearby items.
3. Write `docs/design/<feature>.md` (Thai, ≤ ~60 lines) with exactly these headings:
   - **เป้าหมาย** — ผู้เล่นได้ความรู้สึกอะไร, ใครเล่น (ใหม่/ขาประจำ/ตัวตึง)
   - **วงจรการเล่น** — ทำอะไร → ได้อะไร → อยากกลับมาทำไม (1–3 บรรทัด)
   - **ตัวเลข** — ราคา, รางวัล/ชม. เทียบอาชีพเดิม (±25%), cooldown, เวลาถึงเป้า
   - **ของที่ดูดเงินออก** — ต้องมีอย่างน้อย 1 ถ้าแจกเงิน/ของ
   - **หน้าจอ/ปุ่ม** — มือถือก่อน; ใช้แผง/ไอคอนที่มีอยู่แล้ว
   - **โค้ด** — server rule ใน `server/<part>.js` + test (ตาม `docs/HOWTO.md` → Code structure), client ใน game.js ตรงไหน, save field ใหม่ (default ให้ผู้เล่นเก่า)
   - **กันโกง/ข้อมูลผู้เล่น** — server ตรวจทุกอย่าง, ไม่ลบของเดิม
   - **ภาพ/เสียง** — ใช้ของเดิม หรือ prompt ตาม `.claude/ART_STYLE.md`; เสียงผ่านสกิล `sound-fx`
   - **NEWS** — 1–3 บรรทัดไทยที่จะขึ้น pop-up
   - **ความเสี่ยง + ตัดอะไรได้** — เวอร์ชันเล็กสุดที่ปล่อยได้ก่อน
4. Reply: 3–5 bullet summary + ask "ทำเลยไหม / ตัดเหลือเวอร์ชันเล็ก?". Build with skill `update` after OK.
