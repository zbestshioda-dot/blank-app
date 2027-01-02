# 🛖 ภาพหมู่บ้านกลางน้ำ: ต้องวาดใหม่ทั้งชุด (เจ้าของสั่ง 2 ม.ค.)

**เจ้าของดูแล้ว ภาพที่ Claude แต่งเองไม่สวย** (`tools/sea_art.py` เอาชิ้นเดิมของเกมมาต่อกัน) → ภาพทุกชิ้นของเกาะนี้ต้องเป็นภาพวาดใหม่ ภาพตอนนี้ = ตัวแทนชั่วคราวให้ลองระบบได้เท่านั้น
**เปิดให้ผู้เล่นเข้าไม่ได้จนกว่าภาพใหม่ครบและเจ้าของผ่านแล้ว** · ระบบทำต่อได้ ไม่ต้องรอภาพ · สถานะ: รอเจ้าของสั่งเริ่ม (Codex วาด Claude ใส่เกม)
แผน: [sea_village](sea_village.md) · ที่ยืนของแต่ละชิ้น `server/seaplan.js` กับ `SEAV_SCENE` ใน `public/seaview.js`

**คืบหน้า 2 ม.ค.:** แบบที่ใช้ = **B** (หลังคาจั่วไทย `sea_mood_b.png` ใน branch `codex/sea`) · หัวข้อ 1 ถึง 4 เข้าเกมครบแล้ว (ฉาก + ของแต่งบ้าน 13 ชิ้น 4 ทิศ + ห้องในบ้านที่ปิดไว้ + เบี้ย + ปลาแห้ง, `tools/sea_art.py`) · **ต่อไป** หัวข้อ 5 ตัวเดิน `sv_walk_*` ท่านอนกับนั่ง `sv_pose_*` และ 6 หน้าคุย `sv_face_*`

## Codex ทำอะไร
1. `git fetch origin claude/wonderful-tesla-sk62mh` แล้วแตก branch `codex/sea` จากตรงนั้น
2. ใช้สกิล **Agent Sprite Forge** วาดทีละแผ่นตามข้างล่าง แนบ `tools/sheets/ref_shops.jpg` (ลายมือของเกม) ทุกครั้ง · `tools/sheets/ref_sea.jpg` ใช้ดูตำแหน่งอย่างเดียว **ห้ามเลียนหน้าตา**
3. ลบพื้นด้วย `soft_matte` ให้พื้นใส ไม่มีขอบชมพู แล้วบันทึกที่ `tools/sheets/new/` ตามชื่อแผ่น **ไม่แก้ไฟล์อื่นของเกม**
4. **ทำแผ่น 0 ก่อนแผ่นเดียว แล้วหยุดให้เจ้าของดู** ผ่านแล้วทำ 1 แล้วหยุดอีกครั้ง จากนั้นค่อยทำที่เหลือ โดยแนบแผ่น 0 ที่ผ่านแล้วทุกครั้ง · push ไปที่ `codex/sea` เท่านั้น ห้าม push `main`

## ส่วนที่ใช้ทุกแผ่นยกเว้นแผ่น 0 (ต่อท้ายคำสั่งทุกครั้ง)
```
STYLE: cozy 2D pixel art Thai town game. The attached pictures are references for camera, pixel size, dark brown outline, shading and light only; match them exactly.
CAMERA: elevated 3/4 top-down RPG view, camera centered in front, zero yaw. Fronts face straight toward the bottom of the picture, horizontal lines stay perfectly horizontal. Not angled, not isometric.
MATERIALS: weathered warm brown wood, woven palm leaf roofs, rope, fishing net, pearl shells, faded teal and orange cloth. Bright and friendly, never spooky.
No text, no letters, no numbers, no logo, no people unless asked, no frames, no grid lines. Crisp pixel edges, no blur.
Background: 100 percent flat solid magenta #FF00FF. No sea, no deck, no ground, no shadow, no gradient. No pink, purple or magenta on the objects.
```

## 0. ภาพรวมทั้งหมู่บ้าน → `sea_mood.png` (1536x1216) ให้เจ้าของเลือกแนวก่อน ไม่ได้ใช้ในเกมตรงๆ
```
One full view of a small Thai sea folk village standing on wooden decks over a calm turquoise sea, cozy 2D pixel art town game, elevated 3/4 top-down RPG view, zero yaw, not isometric. Follow the attached layout for where things stand, but not its look.
South: a narrow pier with a covered boat. Middle: a big square deck with a cooking fire, a round woven rug with a starfish, benches, clay jars, strings of paper lanterns between poles. East: four market boats moored at a wide pier, two above and two below. West: three palm roofed houses on stilts, each clearly another person's home, and floating fish pens. North: a tall lantern tower, behind it a narrow bridge to one old shut house.
Weathered warm wood, rope, nets, pearl shells, faded teal and orange cloth, soft late afternoon light. Bright, friendly, full of small lived-in details. No text, no people, no frame.
```
ทำ 2 แบบให้เลือก

## 1. บ้าน 4 หลัง → `sv_homes.png` (1536x1536, 2x2 ช่องเท่ากัน)
ในเกมกว้าง 6 ช่อง สูงราว 6 ช่อง (288 พิกเซล) · ขาบ้านอยู่ในน้ำ ประตูอยู่กลาง บันไดลงมาชนสะพานด้านล่างพอดี
```
A sheet of 4 small sea folk houses on wooden stilts, 2 columns x 2 rows, same scale, each fully inside the middle 80 percent of its cell, bases on one line per row. Each stands on 4 to 6 visible stilts with a small ring of white foam round each foot (foam only, no water). Door in the exact middle, 3 wooden steps down to the bottom edge.
1. Market aunt's house: palm leaf roof, hanging shells and baskets, orange cloth awning.
2. Old carpenter's house: patched plank walls of different woods, tools on the wall, small workbench.
3. Shell girl's house: small, round window, strings of shells and starfish, teal shutters.
4. The shut house: older and greyer wood, planks nailed across the door, one dark window, a single unlit lantern by the steps. Sad and quiet, not scary.
```
ช่อง: home1 · home2 / home3 · shut (ในเกมกว้าง 280 · 265 · 230 · 280 พิกเซล)
แผ่นที่สอง `sv_homes0.png` ใช้ขนาดและช่องเดียวกัน: `The same three houses (1 to 3) at the same size and place, empty for years: grey wood, holes in the roof, dark windows, a plank across the door, no cloth, no baskets. Cell 4 empty.` → home1_0 · home2_0 · home3_0 (ก่อนซ่อม)

## 2. เรือร้าน 4 ลำ → `sv_boats.png` (1536x1024, 2x2)
ในเกมกว้าง 4 ช่อง สูงราว 2.5 ช่อง
```
A sheet of 4 Thai wooden market boats, 2 columns x 2 rows, same scale and same hull shape, long side toward the viewer, bow on the left with cloth ribbons, a thin line of white foam along the waterline. Each has a small cloth roof and an empty seat in the middle for a seller. Goods lie clearly visible in front:
1. vegetables and fruit, green cloth roof. 2. fresh fish on leaves and ice, teal cloth roof. 3. metal bars, ropes and tools, orange cloth roof. 4. pots of cooked food and bowls, cream cloth roof.
```
ช่อง: boat1 ผัก · boat2 ปลา / boat3 แร่ · boat4 อาหาร (กว้าง 220 พิกเซล) · แยกอีกภาพ `sv_phaiboat.png`: เรือเล็กของน้าพาย หลังคาผ้าเก่า มีที่นอน อวน กับไม้พาย (กว้าง 125)

## 3. หอตะเกียง ป้าย และของเล็ก → `sv_things.png` (1536x1024, 4x2)
```
A sheet of 8 things of a sea folk village, 4 columns x 2 rows, equal cells.
Row 1: 1. tall wooden lantern tower, four legs, ladder, big glowing pearl shell lantern on top. 2. the same tower broken: leaning beam, missing planks, lantern dark. 3. wooden notice board with a small palm leaf roof and blank papers. 4. lamp post made of driftwood with a glowing shell lantern.
Row 2: 5. a broken end of a wooden bridge seen from the front: snapped planks, two leaning posts, loose rope. 6. a floating fish pen: square bamboo frame with net and small floats. 7. a black clay curry pot on a wooden tripod over a small stone ring fire. 8. a stack of crab traps with a coil of rope.
```
ช่อง: tower · tower_0 · board · lamp / broken · pen · pot · traps (หอสูงราว 330 พิกเซล ป้ายกว้าง 95 โคมสูง 85 กระชังกว้าง 150)
แผ่นที่สอง `sv_things2.png` (1536x1024, 4x2)
```
A sheet of 8 things of a sea folk village, 4 columns x 2 rows, equal cells.
Row 1: 1. round woven deck rug with a big starfish, seen from the same 3/4 view, lying flat. 2. bamboo rack with fish hung up to dry. 3. washing line between two poles with teal and orange cloth. 4. low carpenter's bench with tools and wood shavings.
Row 2: 5. tall bare wooden pole for a string of lanterns. 6. three small paper lanterns side by side: cream, orange, teal. 7. small woven basket of pearl shells. 8. two big clay water jars with lids.
```
ช่อง: rug (200x150) · rack (75) · wash (158) · bench (90) / pole (สูง 100) · lan0–2 (14x20) · basket (32) · jars

## 4. ของชาวเลสำหรับบ้านผู้เล่น (12 ชิ้น ทุกชิ้นหมุนได้ 4 ทิศ)
หนึ่งแผ่นต่อ 3 ชิ้น = 4 แผ่น `sv_gifts1.png` … `sv_gifts4.png` (1536x1152, 4x3: แถวละชิ้น ช่องเรียง หน้า · ขวา · หลัง · ซ้าย)
```
A sheet of 3 pieces of home furniture made by sea folk, 4 columns x 3 rows, equal cells. Each row is one piece turned in four directions: front, right side, back, left side, same size and same foot line.
```
1. สำรับชาวเล `sv_meal`: low round wooden tray table, small Thai seafood meal, woven cover pushed aside · แผงตากปลา `sv_dry`: bamboo drying table with 3 split fish · อ่างปลาน้าพาย `sv_pen`: round wooden tub, net and floats on the rim, two small fish in the water
2. ตะกร้าทะเลซัด `sv_tide`: woven beach basket with shells, driftwood, a bottle and one pale blue crystal · โคมเปลือกหอย `sv_shell`: big glowing pearl shell on driftwood · โคมเสา `sv_lamp`: driftwood lamp post with a shell lantern
3. ราวตากปลา `sv_rack` · ราวตากผ้า `sv_wash` · หม้อแกง `sv_pot`
4. ป้ายไม้หลังคาใบจาก `sv_board` · ลอบปู `sv_traps` · ตะกร้าหอย `sv_basket`
5. กรอบรูปตั้งโต๊ะ `sv_photo` (แผ่นเดี่ยว 4 ทิศ): small standing picture frame of driftwood with a shell on each corner, a faded brown photo of five people inside, no faces readable
- ห้องในบ้านที่ปิดไว้ `sv_room.png` (1536x864 ภาพฉาก มีพื้นหลัง): a small clean wooden room in warm lamp light, two made beds side by side, a table with a tagged shell and a photo lying face down, an open door with the sea outside. No people.
- พรมปลาดาว `sv_rug` ใช้ภาพจากแผ่น 3 (พรมไม่ต้องหมุน)
- ของเล็กในกระเป๋า `sv_small.png` (1024x512, 2x1): เบี้ย `cowrie` เปลือกหอยเบี้ยสีครีม · ปลาแห้ง `dryfish` ปลาแบนตากแห้งผูกเชือกที่หาง

**หัวข้อ 5 กับ 6 ใส่เกมแล้ว 2 ม.ค.** (`tools/sea_folk.py`) เหลือขอหน้าคุยไฟล์ใหญ่ ดูท้ายหัวข้อ 6

## 5. ชาวเล 4 คนเดิน → `sv_walk_<ชื่อ>.png` คนละแผ่น (3x3 ช่อง ช่องละ 96x112 ตามหัวข้อ Walking NPC ใน `.claude/ART_STYLE.md`) แนบ `public/assets/monk.webp` เป็นสัดส่วนตัว
แถวบนหันหน้า แถวกลางหันข้าง แถวล่างหันหลัง
- `samo` ป้าสมอ 50 ปี ท้วม ยิ้มกว้าง ผ้าโพกหัวส้ม ผ้ากันเปื้อนลายคลื่น ถือตะกร้า
- `tun` ตาทุ่น 70 ปี ผอมหลังงอ หนวดขาว เสื้อกล้ามครีม กางเกงเลสีคราม ค้อนเหน็บเอว
- `phai` น้าพาย 40 ปี ผิวแดดเผา หมวกสาน เสื้อสีฟ้าน้ำทะเลพับแขน ถือไม้พาย
- `men` น้องเม่น 10 ขวบ ผมตั้งชี้เหมือนเม่นทะเล เสื้อเหลือง กางเกงขาสั้น สะพายถุงหอย

## 6. หน้าคุยของ 4 คน → `sv_face_<ชื่อ>_n.png` (ปกติ) และ `_h.png` (ยิ้ม)
ครึ่งตัว ท่าเดียวกันสองภาพ ต่างแค่สีหน้า ขนาดและมุมเดียวกับ `public/assets/folk/joe_n.webp` กับ `joe_h.webp` (แนบสองภาพนี้)

ตอนนี้ 4 คนใช้ตัวละครแบบผู้เล่นใส่ชุดเดิมของเกม ถ้าวาดใหม่ต้องมีท่านอน (หลับตา) กับท่านั่งด้วย แผ่นละ 2 ท่า `sv_pose_<ชื่อ>.png` · ของในมือ (ไม้กวาด ค้อน เบ็ด อวน) เกมวาดทับให้ ให้มือว่างไว้

**ขอไฟล์ใหญ่:** ภาพหน้าคุยชุดที่ส่งมา (240x270) สวยแล้ว ไม่ต้องวาดใหม่ ขอภาพเดิมชุดเดียวกันขนาด 960x1080 ชื่อเดิมลงท้าย `_big` (`sv_face_samo_n_big.png` …) จะได้คมบนจอมือถือ

## 7. เรือชายฮู้ดตอนยังซ่อมไม่เสร็จ → `sv_hoodboat.png` (1536x1024, 3 ช่องเรียงกัน) แนบ `public/assets/bld/d_ferry0.webp` (เรือที่เสร็จแล้ว)
```
Three stages of the SAME small rowing boat as in the attached picture, one row of 3 equal cells: same camera (front facing, 3/4 top-down), same size, same wood colours, same hooded man sitting inside, same outline, same foot line. No lantern in any of them.
Cell 1, wrecked: the boat lies low and slightly tilted in the water, two holes in the bow with splintered planks, one board sticking out, no roof, the man sits and waits.
Cell 2, hull mended: the hull is whole, a few planks are newer and lighter, no roof, bare roof posts.
Cell 3, roof on: whole hull and the same cream cloth roof as in the attached picture, an empty iron hook where the lantern will hang.
Flat solid #FF00FF background, no water, no shadow, no text.
```
**ใส่เกมแล้ว 2 ม.ค.** (`tools/boat_art.py` ตัดจากแผ่นนี้ พร้อมฉบับหิมะ)

## ดูก่อนรับ
เส้นหนาเท่ากันทุกแผ่น · หน้าตรงไม่เอียง · ไม่มีตัวหนังสือ · ไม่มีขอบชมพู · บ้าน 3 หลังดูเป็นบ้านคนละคน · หลังที่ปิดไว้ดูเศร้า ไม่น่ากลัว

## ตอนใส่เกม (Claude)
สกิล `pixel-art` ทุกแผ่น → ย่อเป็นขนาดที่บอกไว้ → แทนใน `public/assets/sea.webp` + `sea.json` (ชื่อเดิม ใช้ฉากเดิมได้ทันที) และ `bld/sv_*.webp` → ทำฉบับหิมะ → เพิ่ม `?v=` → เลิกใช้ `tools/sea_art.py`
