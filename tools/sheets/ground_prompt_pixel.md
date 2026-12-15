# Prompt: พื้นชุดใหม่ แบบพิกเซล (15 ธ.ค.) — แทนชุดพาสเทล
ใช้ ChatGPT/Gemini → อัปโหลดเป็น `tools/sheets/ground_cozy.jpg` (แนวตั้ง 3:4 ใกล้ 1752×2336) → Claude ย่อขนาด + `add_ground_cozy2.py`
ผัง 6 แถบ × 2 แถว × 10 ช่อง เหมือนชุดก่อน (ถ้าช่องเลื่อน Claude วัดใหม่)

```
A single seamless-texture reference sheet for a cozy top-down 2D life-sim RPG, original art.
Style: crisp pixel art (16-bit era look), chunky visible pixels, NO anti-aliasing, NO blur, NO painterly gradients,
flat shading with 1 highlight and 1 shadow tone per colour, small dark outlines only on stones/planks,
rich natural greens like a sunny forest village, warm earthy browns, mossy grey stone, clear teal water.
Bright and friendly but not neon, no pure black, consistent limited palette across the whole sheet.

Layout, portrait 3:4, plain flat cream background (#f6ead2) between cells:
6 horizontal bands, each band = 2 rows x 10 square cells, all cells the same size, evenly spaced, small equal gap,
no labels, no text, no frames.
Every cell is a flat top-down square texture tile that repeats without seams (edges continue on the opposite side).
Band 1 GRASS: plain short grass with small pixel tufts; with tiny white dots; with a few small pink, white and yellow pixel flowers;
  thicker darker grass; then 6 variants of the same family (same green, same pixel size).
Band 2 DIRT/SAND: packed dirt path, tilled soil rows, light sand, pebbly dirt, variants.
Band 3 STONE: rounded mossy cobblestones, square paving slabs, terracotta tiles, light sidewalk slabs,
  dry-stone wall top, smooth grey asphalt road, variants.
Band 4 WOOD: horizontal wooden deck planks with dark seams, variants.
Band 5 CLIFF: earthy rock face, brown and grey layers with a little moss, variants.
Band 6 WATER: calm teal pond water with small pixel sparkles, variants.
Pixel size identical in every cell (about 1/32 of a cell), no perspective, no vignette, no inner borders, no objects, no shadows.
```
ห้าม: ภาพเบลอ/ขอบฟุ้ง, ลายวาดนุ่ม, ตัวอักษร, กรอบ, มุมเอียง
