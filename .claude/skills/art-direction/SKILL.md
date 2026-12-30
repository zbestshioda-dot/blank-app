---
name: art-direction
description: The 4 art rules for Lifetown ชีวิตนี้ปั้นได้ (from player research, 15 Dec 2026) — check any new art, new look, theme, colour tone, building/ground/character set or art style change against them before it goes in. Use when the user says "เปลี่ยนภาพ", "ภาพแบบนี้", "สไตล์ภาพ", "ลุคใหม่", "art style", "ref", sends a reference picture, or uploads a new art set.
---

# Art direction: 4 rules (player research, 15 Dec 2026)

Source: last30days research on cozy mobile life sims (Heartopia, Morikomori Life, Petit Planet, Stardew-likes),
reviews from NGOHQ, Game8, Game Launch Hub, REVU, gamingonphone. Full notes: `docs/art_research_2026-12.md`.

1. **One style for the whole game beats detail.** One colour family, one line style (1-px dark outline, flat shading,
   see `.claude/ART_STYLE.md`). A sharper or prettier picture in a different style makes the town look worse.
   → Never mix a painted/ink/3D set into the pixel town. A new set replaces a whole layer (all ground, or all buildings) or does not go in.
2. **Chibi big heads, pastel colours, warm light sell right now.** Keep characters ~40% head, soft pastel palette,
   warm (not grey or neon) light.
3. **It must run smooth on a mid-range phone.** Reviewers punish frame drops harder than plain graphics.
   → Any art change: keep atlas files the same size or smaller, no full-screen filters/blur, check with
   `node tools/play.js --phone` and `__lt.gbench` (see `docs/HOWTO.md`).
4. **Some adults find "too cute" childish.** Balance the cute with calmer tones and grown-up places (bank, office, stocks,
   night city) — don't push every screen sugary.

## How to use
- Before adding art: say in one Thai line which rule it passes or breaks. If it breaks rule 1 or 3, tell the user before doing it.
- Reference pictures from other games: take the feel (colour, light, mood), never copy their art, characters or layout.
- Then go on with skill `pixel-art` (cleanup) / `sprite` / `outfit` as usual.
