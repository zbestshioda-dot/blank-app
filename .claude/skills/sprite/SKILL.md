---
name: sprite
description: Put a new sprite sheet (NPC, monster, pet, effect, animated prop) into เมืองชีวิตนี้เลือกได้ without making phones lag — small webp, right frame size, loaded only when needed, drawn straight from the sheet. Use when the user says "sprite", "สไปรท์", "sheet ใหม่", "ตัวละครเดินได้", "ใส่ภาพเคลื่อนไหว", "หนักเครื่อง", "รูปกินแรม". Outfits use skill `outfit` instead.
---

# Light sprite sheet

Phones (iPhone esp.) cap memory for ALL images+canvases together. Cost in memory = width × height × 4 bytes (file size does not matter). The old single character atlas (~135 MB decoded) made iPhones reload → split per outfit.

1. `git pull -q`. Sheet from user: `tools/sheets/<name>.jpg|png`. Size per frame: see `.claude/ART_STYLE.md` → "Sizes the code expects" (walker NPC 3×3, 96×112; 1-row thing 3×96×112).
2. Pack: `python3 tools/pack_sheet.py tools/sheets/<name>.jpg public/assets/<name>.webp <cols> <rows> <fw> <fh>`
   (clears bg/fake checkerboard, one scale for all frames, bottom-aligned, lossless webp; `--keep-bg` for solid art, `--lossy` for big painted art).
   Rules: frame = the size it is drawn on screen (≤ ~2× for sharpness), never bigger. Aim < 2 MB in memory per sheet. Look at the result (Read the webp) before wiring.
3. Load only when needed — never at boot unless seen everywhere:
   `const img = new Image(); let ok = false; function sheet() { if (!img.src) { img.onload = () => ok = true; img.src = 'assets/<name>.webp?v=1'; } return ok ? img : null; }`
   call `sheet()` inside the draw; skip drawing while null. Bump `?v=` when the file changes. Pattern: `chSheet` in `public/game.js`.
4. Draw straight from the sheet, no per-frame copies:
   `ctx.drawImage(im, f * fw, row * fh, fw, fh, x - fw / 2, y - fh, fw, fh)` with `f = (now / 150 | 0) % 3` (ping-pong 0-1-2-1 for 3 frames).
   Skip when off camera. If you must cache (tinted/flipped), use a small LRU and free with `c.width = c.height = 0` (see `chPut`).
5. Many tiny props → atlas (`tools/add_*.py` → `atlas.webp/json`), not one file each.
6. Syntax check, NEWS line, `node tools/news.test.js`, `node tools/lang_missing.js`, commit, push session branch. Reply: file KB + memory MB.

## Portraits (dialogue faces, busts, ending pictures)
Shown in HTML, not on the canvas. Talk pictures = half-body, no frame: `tools/build_tachie.py <unzipped packs>` → `assets/tachie/<key>_<n|h|s|a>.webp` + head icons in `pics.webp`; add the key to `TACHIE` in game.js, bump `TC_V`. Older: `public/assets/anime.webp` (cells of 4 moods per person, `aniBg`), `portraits.webp`, `end/*.webp`.
- Size = shown size × 2 at most (shown 160 px → cell 320 px). Never keep the AI original (1024+).
- Painted art → lossy: `--lossy` (webp q88) or `cwebp -q 82`; 5–10× smaller than lossless, looks the same.
- One character's moods in one small sheet / file each, loaded when their dialogue opens (CSS background only downloads when shown; `<img loading="lazy" decoding="async">` for lists).
  Don't grow one giant sheet for everyone: anime.webp is already 2048×1792 = ~15 MB in memory; split per character if it grows.
- Same framing for every mood (same head size + position) so switching moods doesn't jump: pack with `--keep-bg` off and the same cell size.
