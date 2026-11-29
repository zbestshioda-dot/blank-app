---
name: story-writer
description: Write story, NPC dialogue, character arcs, quests and event text in Thai for เมืองชีวิตนี้เลือกได้, consistent with the main mystery (bus accident, 5 secret places) and existing townsfolk. Use when the user says "เนื้อเรื่อง", "บทพูด", "ตัวละครใหม่", "เควสใหม่", "อีเวนต์", "สตอรี่".
---

# Story / character writing

1. Canon first: `docs/npc_stories.md` (townsfolk + linked threads), `server/mainstory.js`, `server/stories*.js`, `server/quests.js`. Grep names before inventing — no contradictions, no duplicate twists.
2. Character card (one table row): ชื่อ · บทบาท · อารมณ์ (ฮา/ซึ้ง/ลึกลับ) · ปมเปิด · จุดพีค/เฉลย · ผูกกับใคร/ปมใหญ่.
3. Chapters: 10 per NPC unlocked by closeness (1–2 รู้จัก · 3–5 เพื่อน · 6–8 สนิท · 9–10 ครอบครัว); a hook to guess, peak ch.7–8, reveal ch.10.
4. Lines: spoken Thai, short (≤ ~60 chars per bubble, phone), each NPC has a verbal tic; 2–3 player choices max, every choice gets a reply. Family-friendly; no real people/brands.
5. Data goes in the matching `server/stories*.js` format (copy an existing entry's shape); rewards via skill `balance` numbers. Art prompts → `docs/*_art_prompts.md` per `.claude/ART_STYLE.md`.
6. Ship with skill `update` (NEWS line). Run `humanizer` mentally: no stiff/AI-sounding Thai.
