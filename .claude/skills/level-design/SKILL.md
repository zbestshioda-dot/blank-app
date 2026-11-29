---
name: level-design
description: Design or adjust town map / building / room / dungeon layout and progression pacing for เมืองชีวิตนี้เลือกได้ — where a building goes, room slot order (`late`), walk paths, unlock order, dungeon floors, difficulty curve. Use when the user says "จัดแผนที่", "วางตึก", "ย้ายร้าน", "ห้องใหม่", "ด่าน", "ดันเจี้ยน", "ความยาก", "ปลดล็อก". For money/XP numbers use skill `balance` instead.
---

# Level / map design

1. Find the spot (no full reads): buildings `grep -n "  B('" server/data.js` (args: id, sprite, x, y, opts); room layouts `grep -n "layout" server/data.js public/game.js`; dungeon `server/dungeon.js`; newbie path `server/newbie.js`.
2. Rules:
   - New building → free tiles (check neighbours' x,y + sprite size), near a road, label + icon in Thai.
   - Interiors are slots in declaration order: new rooms get the next `late` number; never reorder existing ones (players' saved positions/furniture break).
   - Unlock pacing: day 1 = see 3–4 places, each new place has 1 clear reason to walk there; long goals far, daily things near spawn.
   - Dungeon/difficulty: each floor ~+15–25% harder, a checkpoint/reward every 3–5 floors, a fail must not delete items.
3. Show it: `node tools/play.js --out <scratchpad>/map.png` (add `--phone`), look at the picture; walk the path once.
4. Ship via skill `update` (NEWS line, `check`). Mention any player-position migration in the reply.
