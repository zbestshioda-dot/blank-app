# Prompt: พื้นชุดใหม่ สไตล์หมู่บ้านยุคกลางพิกเซล (แนว Graveyard Keeper 2) (16 ธ.ค.)

ใช้กับ ChatGPT/Gemini → อัปโหลดเป็น `tools/sheets/ground_cozy.jpg` (ทับของเดิม; แนวตั้ง 3:4 ใกล้ 1752×2336)
ผังเหมือนชุด pastel → `tools/add_ground_cozy2.py` ตัดได้ (ถ้าช่องเลื่อน Claude วัดพิกัดใหม่ให้)
ห้ามใส่ชื่อเกมใน prompt: เขียนเป็นลักษณะภาพแทน ภาพต้องเป็นงานใหม่ ไม่ใช่ลอกของเกมนั้น

```
A single seamless-texture reference sheet for a top-down 2D village life-sim RPG, original art.
Style: detailed hand-crafted pixel art (crisp pixels, no blur, no anti-aliased smear), rustic medieval countryside,
moody but cosy. Muted earthy palette: deep moss and olive greens, ochre and umber earth, warm grey and slate stone,
weathered oak brown, dark teal water. Slightly desaturated, soft overcast light, gentle dithering for texture,
dark brown-green outlines inside the texture (no pure black), no neon, no pure white. Even light across each tile.

Layout, portrait 3:4, plain flat dark-taupe background (#3a3430) between cells:
6 horizontal bands, each band = 2 rows x 10 square cells, all cells the same size, evenly spaced, small equal gap,
no labels, no text, no frames.
Every cell is a flat top-down square texture tile that repeats without seams (edges continue on the opposite side).
Band 1 GRASS: dense mossy meadow grass with clumps and tufts; with tiny clover; with a few small white and yellow wildflowers;
  thicker overgrown grass; then 6 variants of the same family (same green, same pixel size).
Band 2 DIRT/SAND: trodden earth path with pebbles, tilled soil rows, pale grey-beige sand, muddy dirt, variants.
Band 3 STONE: worn rounded cobblestones, square flagstones with moss in the cracks, old red-brown brick tiles,
  pale stone sidewalk slabs, broken mossy stone path, variants.
Band 4 WOOD: horizontal weathered oak plank floor with nails and grain, variants.
Band 5 CLIFF: layered earthen rock face, brown and grey strata with roots and moss, variants.
Band 6 WATER: calm dark teal pond water with small pixel ripples and light glints, variants.
Readable at 48px game scale, no perspective, no vignette, no inner borders, no objects, no shadows from outside objects.
```

ห้าม: ตัวอักษร, กรอบ, มุมเอียง, สีสด/นีออน, ภาพเบลอ, เงาดำสนิท

หลังอัปโหลด Claude รัน: ตัดพื้น + ขอบหญ้า + atlas ครึ่งขนาด แล้ว bump `AV` แล้ว `node tools/bake_curves.js` (มือถือไม่กระตุก)
