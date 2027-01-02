---
name: pixel-art
description: Same pixel size, clean edges and shared colours for every picture going into เมืองชีวิตนี้ปั้นได้. Use EVERY time a new picture goes in (items, icons, props, buildings, buttons, frames, logo), without being asked, and when the user says "ล้างภาพ", "ภาพ AI", "pixel art", "ไอคอนใหม่", "ตัดภาพ", "ภาพเบลอ/ขอบฟุ้ง", or uploads a sheet to tools/sheets/.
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

## A set of pieces (buttons, frame, icons, logo, one window): `tools/pixel_set.py` (user-set 30 Dec)
AI pictures only look like pixel art: soft edges, no grid, another pixel size in every sheet. Put side by side they look pasted together. So, **for every new picture shown on a page**:
1. **Measure the size on the screen first** (css px at a 412 px wide phone, `getBoundingClientRect`). That is the size to reduce to: 1 art pixel = 1 css px. Never pick it from the file.
2. Cut off the ground at full size with agent-sprite-forge when it is installed (user-set 30 Dec: `soft_matte(rgb, key=(0,255,255))` in its `generate2dsprite/scripts/forge_matte.py`; save the RGBA result in `tools/sheets/`), else `tools/matte.py` (`choke` 1–3 until no rim of the ground colour is left), then
   `python3 tools/pixel_set.py fit OUTDIR 48x48 PALETTE a.png b.png` (one size per call), or `reduce()` from a build script (example with 9-slice, wide fields, text: `tools/login_art.py`).
3. **Palette:** a piece that joins a set uses that set's file (login page = `tools/palette_login.png`), never learnt again. A new set: give a new file name, it is learnt once from all its pictures together. Things standing in the town = `tools/palette.png`.
4. Saved 3 times bigger, lossless (smaller than the soft picture was). A 9-slice in css = 3 x the css border. Bump `?v=`.
5. `python3 tools/pixel_set.py check <files>` must say `ok` for all; then one before / after picture beside its neighbours for the user.
- **Text is never reduced:** draw it on the small grid (`words()` in `tools/logo/logo_thai.py`, cell 1), then paste.
- **Furniture for a home is not reduced** (user, 2 Jan): cut it like the shop's (`tools/cut_furniture.py`, `homes()` in `tools/sea_art.py`): 3x its size in a room, LANCZOS, its own colours; compare with shop pieces side by side.
- **Leave alone:** blurred or painted backgrounds, talking portraits, and characters / pets / town buildings: their own build scripts already set 1 art pixel = 1 game pixel.
- It cannot mend a wrong drawing (odd hands, letters, mixed style): ask for a new picture instead. Too small to read after reducing = show it bigger or ask for a simpler one.

## QA gate (check before saying done; look at the result on a solid colour)
- [ ] No AI text / fake letters (signs, menus) — if any, erase or ask for a new picture.
- [ ] No piece drawn in a different style (cartoon line art, painted, 3D, photo).
- [ ] Every piece reads clearly at real size (view at 1x, not zoomed).
- [ ] No leftover background, no holes in beige parts, no stray specks.
- [ ] Colours close to the source (palette did not wash out pinks/greens).
