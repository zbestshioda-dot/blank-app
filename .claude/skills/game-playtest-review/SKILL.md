---
name: game-playtest-review
description: Play the game like a real player in a browser and report what feels bad (confusing, boring, too slow, broken on phone, ugly) for เมืองชีวิตนี้เลือกได้. Use when the user says "เพลย์เทส", "ลองเล่นดู", "เล่นแล้วรู้สึกยังไง", "playtest", or after a big feature to judge fun, not just bugs. (Code diff safety → skill `review`; does it run → skill `check`.)
---

# Playtest review

1. Pick 1–3 player types: ใหม่ (just signed up), ขาประจำ, the feature's target (`--set career=...,money=...`).
2. Run: `node tools/play.js --set <state> --out <scratchpad>/pt_<n>.png` (and `--phone`). It prints page/server errors — any error = bug first.
3. For the feature path, take a screenshot at each step (open → act → reward). Look at each picture.
4. Judge each step (score 1–5): เข้าใจไหมว่าต้องทำอะไร · กี่คลิก · รางวัลรู้สึกคุ้ม/มีเอฟเฟกต์ไหม · มือถือปุ่มกดง่าย/ตัวหนังสือล้นไหม · อยากทำอีกไหม.
5. Reply (short Thai): ตาราง ขั้น · คะแนน · ปัญหา; then top 3 fixes (small, concrete, file:line if known). Ask which to apply → skill `update`.
Never test against `/data` or real accounts.
