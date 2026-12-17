# Prompt: พื้นชุดใหม่ สไตล์ Warm Pastel (15 ธ.ค.)

สไตล์ตามภาพอ้างอิง: พาสเทลอบอุ่น แสงเย็นสีส้มทอง เส้นคมสะอาด ภาพวาดนุ่ม ๆ (ไม่ใช่พิกเซล)
ใช้กับ ChatGPT/Gemini สร้างภาพ → อัปโหลดเป็น `tools/sheets/ground_cozy.jpg` (ทับของเดิม; แนวตั้ง 3:4 ใกล้ 1752×2336)
ผังเหมือนชุดเดิม → `tools/add_ground_cozy2.py` ตัดได้ (ถ้าช่องเลื่อน Claude วัดพิกัดใหม่ให้)

```
A single seamless-texture reference sheet for a cozy top-down 2D life-sim RPG, original art.
Style: soft hand-painted storybook illustration (NOT pixel art), clean thin warm-brown line accents only where needed,
smooth gentle gradients, warm pastel palette with golden-hour light: sage and olive greens, peach, apricot, cream,
honey wood, soft lavender-grey stone, teal-turquoise water. Low contrast, calm, cosy, slightly dreamy, no neon,
no pure black, no pure white, no harsh speckles. Even light across each tile (warmth comes from the colours, not shadows).

Layout, portrait 3:4, plain flat cream background (#f6ead2) between cells:
6 horizontal bands, each band = 2 rows x 10 square cells, all cells the same size, evenly spaced, small equal gap,
no labels, no text, no frames.
Every cell is a flat top-down square texture tile that repeats without seams (edges continue on the opposite side).
Band 1 GRASS: soft sage meadow grass with painterly strokes; with tiny cream dots; with a few small white and peach flowers;
  thicker lush grass; then 6 variants of the same family (same green, same brush size).
Band 2 DIRT/SAND: warm packed-earth path, tilled soil rows, light peach sand, pebbly dirt, variants.
Band 3 STONE: rounded cobblestones in lavender-grey and cream, square paving slabs, terracotta tiles,
  light sidewalk slabs, mossy old stone path, variants.
Band 4 WOOD: horizontal honey-brown wooden deck planks with soft grain, variants.
Band 5 CLIFF: earthy floating-island rock face, warm brown and mauve layers with a little moss, variants.
Band 6 WATER: calm turquoise pond water with small soft cream highlights, variants.
Fine, quiet detail that still reads at 48px game scale, no perspective, no vignette, no inner borders,
no objects, no shadows from outside objects.
```

ห้าม: ตัวอักษร, กรอบ, มุมเอียง, สีสด, เงาดำ, ลายพิกเซล

หลังอัปโหลด Claude รัน (ตัดพื้น + ขอบหญ้า + atlas หิมะ/ครึ่งขนาด แล้ว bump `AV`):
`python3 tools/add_ground_cozy2.py && python3 tools/cut_edges.py && node tools/build_snow_atlas.js && python3 tools/build_half_atlas.py`

ลำดับถัดไป (สไตล์เดียวกันทั้งเกม): 1 พื้น → 2 ต้นไม้/พุ่ม (`trees_cozy2.jpg`) → 3 ตึก/บ้าน → 4 ของตกแต่ง → 5 ตัวละคร/ชุด → 6 HUD
