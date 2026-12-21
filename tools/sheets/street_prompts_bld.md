# Prompts: ของแต่งถนน ชุดเข้าธีมตึกใหม่ (21 ธ.ค.)

ใช้กับตึกชุดใหม่ (หลังคาดาดฟ้า สีครีม ขอบน้ำตาลเข้ม). ทำภาพละ 1 ชุด แล้วอัปโหลดตามชื่อไฟล์ที่บอกไว้ในแต่ละชุด

## ส่วนหัว (ใส่ก่อนทุกชุด)
```
A sprite sheet for a cozy top-down 2D life-sim RPG town (3/4 top-down view, NOT a copy of any game),
same art style as modern Thai shophouses with flat rooftops: hand-painted pixel-art look, crisp 2px dark-brown outline (#2a1d14),
gentle top-left light, soft shading. Warm modern palette: cream and off-white concrete, terracotta red trim, warm wood,
sage and olive green, soft slate grey, muted teal, brass. Clean and tidy, real-world city street furniture, slightly chibi proportions.
Low saturation, no neon, no pure black, no pure white.
Each object stands alone, centred in its cell, whole object visible, base at the bottom of the cell.
No shadow under objects, no glow halo. Plain flat magenta background (#ff00ff) everywhere, wide gaps,
no ground, no text, no letters, no numbers, no labels, no frames.
```

## ชุด 1: รั้ว ไฟจราจร น้ำพุ ป้ายประกาศ ถังขยะ → `tools/sheets/props_hud_S1.jpg`
```
Layout: 4 columns x 3 rows, square cells, same scale for every object.
Row 1: cream-painted wooden picket fence section, straight, both ends cut clean so it repeats left-right;
low cream concrete garden wall with a terracotta brick cap, repeats left-right;
short black iron railing section with brass tips, repeats left-right; single cream fence post with terracotta cap.
Row 2: modern traffic light on a slim dark-grey pole, red amber green lamps facing the viewer;
large round two-tier stone fountain with clear blue water; small round stone fountain with one basin;
community notice board, wooden frame with a small tiled roof, a few blank pinned papers.
Row 3: yellow public trash bin with lid; blue public trash bin with lid; green public trash bin with lid; slim dark-grey metal street litter bin.
```
| ช่อง | ชื่อในเกม |
|---|---|
| 1 fence_white · 2 wall_stone · 3 fence_iron · 4 fence_post |
| 5 trafficlight · 6 o_fountain · 7 o_fountain3 · 8 o_noticeboard |
| 9 i_bin_yellow · 10 i_bin_blue · 11 o_bin_green · 12 o_bin |

## ชุด 2: ม้านั่ง 4 ทิศ → `tools/sheets/props_hud_S2.jpg`
```
Layout: 4 columns x 2 rows, square cells, same scale for every object.
Row 1: wooden park bench with dark iron legs and armrests, the same bench in 4 views:
seen from the front (seat facing the viewer); seen from the back (backrest toward the viewer);
side view facing right; side view facing left.
Row 2: cream stone bench with a wooden seat, the same 4 views: front; back; side facing right; side facing left.
```
| ช่อง | ชื่อในเกม |
|---|---|
| 1 bn_wood_f · 2 bn_wood_b · 3 bn_wood_r · 4 bn_wood_l |
| 5 bn_stone_f · 6 bn_stone_b · 7 bn_stone_r · 8 bn_stone_l |

## ชุด 3: วินมอเตอร์ไซค์ → `tools/sheets/tr_win.jpg` (ภาพเดียว)
```
One object only, wide picture (3:2). A Thai motorcycle-taxi stand on a street corner: a small shelter with a terracotta metal roof
on two posts, a wooden bench under it, a rack with three orange riders' vests hanging, one parked scooter beside it,
a blank sign board on the roof (no text). Plain flat magenta background (#ff00ff), no ground, no shadow.
```

## ชุด 4: ป้ายรถเมล์ → `tools/sheets/tr_bus.jpg` (ภาพเดียว)
```
One object only, wide picture (3:2). A modern city bus-stop shelter: slim dark-grey frame, clear glass back panels,
a cream roof with a terracotta edge, a long bench inside, a round bus-stop sign on a pole beside it with a blank face (no text),
a small blank map panel on the side. Plain flat magenta background (#ff00ff), no ground, no shadow.
```
