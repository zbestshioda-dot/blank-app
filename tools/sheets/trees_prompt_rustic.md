# Prompt: ต้นไม้ + พุ่มไม้ สไตล์หมู่บ้านยุคกลางพิกเซล (แนว Graveyard Keeper 2) (16 ธ.ค.) — คู่กับพื้น `ground_prompt_rustic.md`

ทำ 2 ภาพ (ภาพละ 12 ต้น = 4 คอลัมน์ x 3 แถว) แล้วอัปโหลดเป็น `tools/sheets/trees_hud_1.jpg` และ `tools/sheets/trees_hud_2.jpg` (ทับของเดิม)
ผังช่องเหมือนชุด 13 ธ.ค. → `tools/add_trees_hud.py` ตัดได้เลย. พื้นหลังต้องเป็นครีมเรียบ (ตัวตัดภาพใช้สีนี้แยกต้นไม้ออก)

## ส่วนหัว (ใช้ทั้ง 2 ภาพ)
```
A sprite sheet for a top-down 2D village life-sim RPG (3/4 top-down view, original art, not a copy of any game),
detailed hand-crafted pixel art (crisp pixels, no blur), rustic medieval countryside, moody but cosy.
Muted earthy palette: deep moss and olive greens, dark pine green, ochre and rust autumn leaves, weathered grey-brown bark,
dusty rose blossom, bone-white petals. Slightly desaturated, soft overcast light from the top-left, gentle dithering,
1px dark brown-green outline (no pure black), no neon, no pure white.
Each plant stands alone, centred in its cell, whole plant visible, trunk/base at the bottom of the cell,
with a small soft oval shadow at its feet. Plain flat cream background (#f3e6c8), wide gaps between plants,
no ground tiles, no grass patches under them, no text, no labels, no frames.
Layout: 4 columns x 3 rows, square cells, same scale for every plant.
```

## ภาพที่ 1 (ต่อท้ายส่วนหัว)
```
Row 1: broad gnarled old oak tree with a thick crooked trunk; tall dark pine tree; autumn tree with ochre-yellow leaves; slim birch tree with pale peeling bark.
Row 2: tree with rust-orange autumn leaves; windswept crooked tree leaning right; blossom tree, dusty pink, round crown; blossom tree, dusty pink, wider crown.
Row 3: tree with bone-white blossom; neat cone-shaped dark evergreen; tall coconut palm; short young palm.
```

## ภาพที่ 2 (ต่อท้ายส่วนหัว)
```
Row 1: round wild leafy bush; round bush with small pink and white wildflowers; long trimmed green hedge (wider than tall); trimmed hedge with small flowers.
Row 2: topiary ball on a short stem; round hedge ring with an empty middle (seen from above); trimmed hedge cube; small tree in a worn clay pot.
Row 3: single fern; big lush fern; cluster of small ferns; small tuft of wild grass.
```

## ช่องไหนแทนอะไรในเกม
| ภาพ | ช่อง (แถว,คอลัมน์) | ชื่อในเกม |
|---|---|---|
| 1 | 1,1 โอ๊ก | tree, tree_oak, x_tree |
| 1 | 1,2 สน | pine, pine2 |
| 1 | 1,3 ใบเหลือง | tree4 |
| 1 | 1,4 เบิร์ช | tree_twin |
| 1 | 2,1 ใบส้ม | tree2 |
| 1 | 2,2 ลู่ลม | tree3 |
| 1 | 2,3 ซากุระ | tree_pink |
| 1 | 2,4 ซากุระพุ่มกว้าง | tree_pink2 |
| 1 | 3,1 ดอกขาว | tree_white |
| 1 | 3,2 สนทรงกรวย | tree_cone |
| 1 | 3,3 มะพร้าว | palm |
| 1 | 3,4 ปาล์มเล็ก | palm_small |
| 2 | 1,1 พุ่มกลม | bush |
| 2 | 1,2 พุ่มดอก | bush2 |
| 2 | 1,3 รั้วต้นไม้ | hedge |
| 2 | 1,4 รั้วต้นไม้มีดอก | hedge_flower |
| 2 | 2,1 ทรงบอล | o_topiary |
| 2 | 2,2 วงแหวน | o_hedgering |
| 2 | 2,3 ทรงลูกบาศก์ | o_hedgecube |
| 2 | 2,4 ต้นไม้กระถาง | o_pottree |
| 2 | 3,1 เฟิร์น | x_fern |
| 2 | 3,2 เฟิร์นใหญ่ | xl_fern |
| 2 | 3,3 กอเฟิร์น | x_ferns |
| 2 | 3,4 กอหญ้า | o_grass |

ไม่มีตอไม้/ขอนไม้ (เอาออกจากเกมแล้ว)
