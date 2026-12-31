# Notes for Gemini

**ภาพอาคารบนแผนที่ LifeTown ทุกครั้ง** ใช้ [มุมสูง 3/4 top-down หน้าตรงแบบชุดวัด](.claude/ART_STYLE.md) ไม่หมุนเฉียงซ้ายขวา ใช้มุมเดียวกันทุกฤดู

> **repo นี้มี 2 เกม ดูก่อนว่าเจ้าของสั่งเกมไหน** · เกมที่ 1 **Lifetown** (เปิดเล่นจริง) = `server/` `public/` ใช้ไฟล์นี้ · เกมที่ 2 **LifeTown Origins ตำนานบ้านไทรทอง** (กำลังออกแบบ) = `origins/` อ่าน [origins/README.md](origins/README.md) · เจ้าของพูดว่า "เกมใหม่ / Origins / บ้านไทรทอง / เกมล่าง" = เกมที่ 2 นอกนั้น = เกมที่ 1

Same rules as Claude: read and follow CLAUDE.md (imported below).
Map of the whole game (which system is in which file): `REPO_MAP.md`.
Start: `git pull`, then read the last line of `.fluctlight/handoffs.jsonl` and continue from it. The user says "ทำงานที่เก็บไว้" or only "ทำต่อ" = `docs/WAITING.md`, top free row.
When you finish or stop (always, without being asked): `node tools/done.js --by gemini "what was done, Thai" "what comes next"`, then commit and push to your own branch.

@./CLAUDE.md
