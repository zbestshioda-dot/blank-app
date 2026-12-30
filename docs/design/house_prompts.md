# Prompt อาคาร Lifetown (29 ธ.ค.)

ร้านค้าในเมืองเข้าชุดกันแล้ว ที่ยังหลุดชุดคือบ้านในหมู่บ้าน 6 แบบ (`h_*`: บ้านฝรั่ง ขอบหนากว่า ภาพเล็กกว่า) จึงขอวาดใหม่ให้เข้ากับร้าน
โครง prompt มาจากสกิล agent-sprite-forge (prop sheet: ช่องเท่ากัน เว้นขอบ พื้นชมพูล้วน ภาพอ้างอิงแนบจริง) + มุมกล้องใน `.claude/ART_STYLE.md`
สีหลังคาและบุคลิกคงตามชื่อใน `HOME_STYLES` (server/data_homes.js) และ `RD_H` (public/shiftrider.js) เพราะผู้เล่นเลือกแบบบ้านไว้แล้ว

## 1. บ้าน 6 แบบ → `tools/sheets/houses_new.png` · แนบ `tools/sheets/ref_shops.jpg`
```
The attached picture is the STYLE reference only: match its camera, pixel size, dark brown outline, shading, light and level of detail exactly. Do not copy its buildings.
Create one landscape 3:2 picture: a sheet of 6 small family houses for a cozy 2D pixel art town game, 3 columns x 2 rows, equal cells.
CAMERA: elevated 3/4 top-down RPG view, camera centered above the front, zero yaw. Every facade faces straight toward the bottom of the picture, eaves and steps perfectly horizontal, front roof slope clearly visible. No side wall visible, not angled, not isometric.
These are homes, not shops: no awnings, no signs, no goods, one front door in the exact middle with 3 steps, warm light in the windows, a few potted green plants.
Row 1, left to right:
1. Thai teak wood cottage, one floor, warm brown wood walls, brown tile gable roof, small porch.
2. Two-floor house, cream walls with dark wood beams, bright red tile gable roof, small balcony.
3. Garden house, one floor, warm red brick walls, orange clay tile roof, arched door, white flower boxes.
Row 2, left to right:
4. One-floor wood house with a wide front veranda and railing, cream walls, green tile roof.
5. Two-floor house, white walls with dark wood beams, deep blue tile gable roof, small balcony.
6. Soft pastel yellow house, one floor, rounded golden yellow roof, round window, mint green door.
SIZE: all houses at the same scale, doors all the same height, one-floor houses lower than two-floor houses. Each house sits fully inside the middle 70 percent of its cell, base on one straight line in each row, wide empty space on all sides, nothing touching.
Flowers and plants only white, yellow, orange and green. No pink, no purple, no magenta on the houses.
Background: 100 percent flat solid magenta #FF00FF everywhere. No ground, no grass, no path, no shadow, no gradient.
No people, no text, no letters, no numbers, no logo, no watermark, no frames, no grid lines. Crisp pixel edges, no blur.
```
ช่อง: h_cottage1 · h_gable_red · h_cottage3 / h_cottage2 · h_gable_blue · h_cottage4

## 2. ชุดหิมะ → `tools/sheets/houses_new_snow.png` · แนบภาพที่ได้จากข้อ 1
```
Reproduce the attached picture exactly: the same 6 houses, same size, same position, same camera, same colours, same flat magenta #FF00FF background.
THE ONLY CHANGE: it is winter. Soft white snow with pale blue shade lies on the roofs, window ledges, railings, steps and plant pots, with a few small icicles under the eaves. Part of each roof colour still shows through the snow.
Do not move, resize or redraw anything else. No snow on the background, no falling snow, no ground, no shadow, no text.
```

## 3. แม่แบบ: อาคารใหม่หลังไหนก็ได้ · แนบ `tools/sheets/ref_shops.jpg`
แก้เฉพาะบรรทัด THE BUILDING และ COLOURS
```
The attached picture is the STYLE reference only: match its camera, pixel size, dark brown outline, shading, light and level of detail exactly. Do not copy its buildings.
Create one square picture with exactly ONE building for a cozy 2D pixel art town game.
THE BUILDING: [what it is, how many floors, roof shape, what stands at the front, what picture is on the sign].
COLOURS: [roof colour, wall colour, one accent colour].
CAMERA: elevated 3/4 top-down RPG view, camera centered above the front, zero yaw. The facade faces straight toward the bottom of the picture, eaves and steps perfectly horizontal, front roof slope clearly visible. No side wall visible, not angled, not isometric.
Door in the exact middle with 3 steps. The sign shows a picture only, no letters. The building is about as wide as it is tall and fills the middle 70 percent of the picture, empty space on all four sides.
No pink, no purple, no magenta on the building.
Background: 100 percent flat solid magenta #FF00FF everywhere. No ground, no grass, no shadow, no gradient.
No people, no text, no letters, no numbers, no logo, no watermark, no frames. Crisp pixel edges, no blur.
```

## ตอนใส่เกม
ทุกอย่างคงชื่อเดิม (ผู้เล่นไม่ต้องเลือกบ้านใหม่) · ขอบนอกทำใหม่ด้วย `tools/bld_edge.py` · ความกว้างบนแผนที่เท่าเดิม ตรวจตำแหน่งประตู
