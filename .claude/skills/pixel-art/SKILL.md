---
name: pixel-art
description: Style lock + cleanup pipeline for every AI picture going into เมืองชีวิตนี้เลือกได้ (items, icons, props, buildings). Use when the user says "ล้างภาพ", "ภาพ AI", "pixel art", "ไอคอนใหม่", "ตัดภาพ", "ภาพเบลอ/ขอบฟุ้ง", or uploads a sheet to tools/sheets/.
---

# Pixel art: style lock, pipeline, QA

## Style lock (no need to repeat it in prompts)
- **Palette:** `tools/palette.png` (128 colours taken from the game's own art). Every new picture is forced onto it, no dithering.
- **Texel size:** 1 art pixel = 1 game pixel (tile = 48 px). Measured: building outlines are 1 px. Never paste art with chunkier pixels (2–3 px blocks) or finer detail than that.
- **Sizes:** item/HUD icon 48x48 (existing `i_*` ≈ 48–52); prop/furniture = tiles × 48; building = width in tiles × 48 (5–7 tiles); NPC frame 96x112; player frame 126x96.
- **Look:** 1 px dark brown outline (`#3b2416`), 2–3 light/shadow steps, no anti-aliasing (alpha only 0 or 255), no text, no drop shadow.

## Pipeline: `tools/pixclean.py` (runs in this order)
1. `--grid 4x2` cut the sheet; background removed by flood-fill **from the edges only** (beige inside the item stays).
2. Trim clear edges, center in a square.
3. BOX downscale to the real size + hard alpha.
4. Snap to the palette (`--palette tools/palette.png`, dither NONE).
5. Despeckle: orphan pixels (no same colour in the 8 around) take the most common neighbour colour.
6. Outline pass: 1 px dark brown on clear pixels touching the object (`--outline none` for art that already has one, e.g. buildings).

```
python3 tools/pixclean.py tools/sheets/x.jpg /tmp/x.png --grid 4x2 --size 48 --palette tools/palette.png
```
Cuts the sheet into 8 icons x_0.png … x_7.png, cleaned. Then pack them with the matching `tools/add_*.py`.
- Buildings already in the atlas: `python3 tools/clean_buildings.py` (palette + despeckle in place), then
  `node tools/build_snow_atlas.js && python3 tools/build_half_atlas.py` (~6 min) and bump `atlas ?v=` + `bld/…?v=` in `public/game.js`.
- `--px 2` exists for chunkier art, but do NOT mix it with the 1 px art already in the game.

## QA gate (check before saying done; look at the result on a solid colour)
- [ ] No AI text / fake letters (signs, menus) — if any, erase or ask for a new picture.
- [ ] No piece drawn in a different style (cartoon line art, painted, 3D, photo).
- [ ] Every piece reads clearly at real size (view at 1x, not zoomed).
- [ ] No leftover background, no holes in beige parts, no stray specks.
- [ ] Colours close to the source (palette did not wash out pinks/greens).
