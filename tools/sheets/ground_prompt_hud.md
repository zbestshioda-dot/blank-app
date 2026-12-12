# Prompt: พื้นชุดใหม่ ให้เข้ากับ HUD ไม้ (12 ธ.ค.)

ใช้กับ ChatGPT/Gemini สร้างภาพ แล้วอัปโหลดเป็น `tools/sheets/ground_cozy.jpg` (ทับของเดิม; ขนาดใกล้ 1752×2336 แนวตั้ง 3:4)
ผังเหมือนชุดเดิม จึงใช้ `tools/add_ground_cozy2.py` ตัดได้ทันที

```
A single seamless-texture reference sheet for a cozy top-down 2D life-sim RPG (Stardew-like warmth, NOT a copy of any game),
hand-painted pixel-art look, soft 1px dark-brown outlines only where needed, gentle top-left light, muted warm palette
that matches a wooden UI: honey wood, cream parchment, olive and sage greens, warm ochre dirt, soft slate stone,
teal-blue water. Low saturation, no neon, no pure black, no pure white, no strong contrast speckles (calm on the eyes).

Layout, portrait 3:4, plain flat cream background (#f3e6c8) between cells:
6 horizontal bands, each band = 2 rows x 10 square cells, all cells the same size, evenly spaced, small gap, no labels, no text.
Every cell is a flat top-down square texture tile that repeats without seams (edges continue on the opposite side).
Band 1 GRASS: plain soft grass, grass with tiny dots, grass with few small flowers, thicker grass, then 6 variants of the same family.
Band 2 DIRT: packed dirt path, tilled soil rows, light sand, pebbly dirt, variants.
Band 3 STONE: rounded cobblestone, square paving slabs, terracotta tiles, light sidewalk slabs, variants.
Band 4 WOOD: horizontal wooden deck planks (honey brown, same wood as the UI frames), variants.
Band 5 CLIFF: earthy rock faces, variants.
Band 6 WATER: calm pond water with small soft highlights, variants.
Textures are fine-grained and quiet (small details at 48px game scale), even lighting across the whole tile,
no shadows from outside objects, no perspective, no borders inside a tile, no vignette.
```

ห้าม: ตัวอักษร, กรอบ, เงาขอบ, มุมมองเอียง, สีสด
หลังอัปโหลด Claude รัน: `python3 tools/add_ground_cozy2.py && node tools/build_snow_atlas.js && python3 tools/build_half_atlas.py` แล้ว bump `AV`
