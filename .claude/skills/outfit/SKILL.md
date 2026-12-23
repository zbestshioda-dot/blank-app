---
name: outfit
description: Add a new character outfit (ชุดใหม่) to the game from a sheet image the user uploaded. Use when the user adds tools/sheets/fashion_<id>.jpg or asks for a new outfit.
---

# Add an outfit

1. `git pull -q`. Check the sheet exists: `ls tools/sheets | grep fashion_` (3x3 sheet, beige background; row1 front, row2 back, row3 side). Women's version = id prefixed with `f`.
2. Build into the atlas: `python3 tools/add_fashion.py` (safe to re-run).
3. If the outfit is dyeable (listed in `DYE_SETS` in `server/data.js`): `python3 tools/dye_masks.py`.
4. Split for the game: `python3 tools/split_pchar.py`, then bump `CH_V` in `public/game.js` (`grep -n "CH_V *=" public/game.js`).
5. Register the item: `grep -n "<similar outfit id>" server/data.js public/game.js | cut -c1-160` and copy how an existing outfit is declared (name, price, shop slot). Edit narrowly.
6. Run the /update routine from the NEWS step on, then /check. Look at one screenshot of the new sprite only if something seems off.
7. Reply in Thai, ≤3 bullets: ชื่อชุด, ขายที่ไหน/ราคา, ต้อง `fly deploy`.

# New body (ตัวละครแบบใหม่, Dec 2026) — use this for every new outfit now

Art: one 3x3 picture per outfit `tools/art_src/newchar/<id>.jpg` (row1 front, row2 back, row3 side, 3 walk steps each; prompts in `tools/art_src/newchar/PROMPTS.md`).
A raw AI sheet on magenta: clean it first, into a NEW folder: `python3 tools/clean_sheet.py <file> --out <scratchpad>/cl` (look at `_preview.png`).

1. Add `<id>` to `ART` in `tools/build_newchar.py`; women's own drawing → `FEM_ART`. Head flag in `FLAG` (default `-` bald: hair + face added):
   `H` hat (hair under it; forehead skin strip under the brim is cut out automatically) · `X` hat taken off · `G` small headwear · `K` mask on mouth · `O` hood · `M` whole head covered · `A` halo.
   Cloth in skin colours (tan fur, a mask's red cheeks) turns blotchy on dark skin: list the hands / open face as boxes in `SKIN_AT` (`tools/compose_newchar.py`).
2. Build: `python3 tools/build_newchar.py <id> f<id>` (one outfit, ~10 s; no args = all 199 sheets, ~5 min). Sheet = 7 columns × 8 rows of 126×120:
   base with NO hair · shirt · pants · hair (grey, its own style, tinted in game) · cloth mask · face-hide mask · skin mask · where any hair style may show (col 7).
   Hair styles players pick: `tools/build_newchar_hair.py` / `build_newchar_hair2.py` (art → hair_<id>.webp), then `python3 tools/build_hairs.py` (→ assets/pchar/hairs.webp); new style = add to `LOOKS.hs` in server/data.js.
   It removes the magenta spill (pink outlines) by itself.
3. Faces are not in the sheets (players pick them): only rebuild `python3 tools/build_faces.py` when face art changes (row 1 = eyes/brows/mouth, row 2 = blush).
4. `python3 tools/cut_book.py` (28 s: the light picture for the Life Book, shops and contacts; the test fails without it). Bump `CH_V` in `public/game.js`. Check a grid in the browser: 5 skin tones (warm fair light brown dark) × front/side, look for pink edges, skin on clothes, skin strip under hats, hair through the face.
5. Register the item + NEWS + tests as above (steps 5–7).
