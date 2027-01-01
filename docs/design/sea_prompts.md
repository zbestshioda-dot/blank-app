# 🛖 ภาพหมู่บ้านกลางน้ำ (สั่ง 2 ม.ค. · เจ้าของให้ Codex วาดทั้งหมด · **ไม่ต้องทำแล้ว** เจ้าของให้ Claude แต่งเอง 2 ม.ค. ใน `tools/sea_art.py` เก็บไว้เผื่ออยากได้ภาพวาดใหม่ทีหลัง)

แผน: [sea_village](sea_village.md) · แมพสร้างแล้วใน `server/seaplan.js` ภาพที่ใช้อยู่ = `public/assets/sea.webp`
**พื้นไม้ เสาใต้สะพาน ทะเล ไม่ต้องวาด** เกมวาดเองแล้ว

## Codex ทำอะไร
1. `git fetch origin claude/wonderful-tesla-sk62mh` แล้วแตก branch `codex/sea` จากตรงนั้น
2. ใช้สกิล **Agent Sprite Forge** วาดทีละแผ่นตามข้างล่าง แนบ `tools/sheets/ref_sea.jpg` (แมพตอนนี้) กับ `tools/sheets/ref_shops.jpg` (ลายมือของเกม) ทุกครั้ง
3. ลบพื้นด้วย `soft_matte` ให้พื้นใส ไม่มีขอบชมพู แล้วบันทึกที่ `tools/sheets/new/` ตามชื่อแผ่น **ไม่แก้ไฟล์อื่นของเกม**
4. ทำ `sv_homes` ก่อนแผ่นเดียว แล้วหยุดให้เจ้าของดู ผ่านแล้วค่อยทำต่อ · push ไปที่ `codex/sea` เท่านั้น ห้าม push `main` · Claude ใส่เกมต่อ

## ส่วนที่ใช้ทุกแผ่น (ต่อท้ายคำสั่งทุกครั้ง)
```
STYLE: cozy 2D pixel art Thai town game. The attached pictures are references for camera, pixel size, dark brown outline, shading and light only; match them exactly.
CAMERA: elevated 3/4 top-down RPG view, camera centered in front, zero yaw. Fronts face straight toward the bottom of the picture, horizontal lines stay perfectly horizontal. Not angled, not isometric.
MATERIALS: weathered warm brown wood, woven palm leaf roofs, rope, fishing net, pearl shells, faded teal and orange cloth. Bright and friendly, never spooky.
No text, no letters, no numbers, no logo, no people unless asked, no frames, no grid lines. Crisp pixel edges, no blur.
Background: 100 percent flat solid magenta #FF00FF. No sea, no deck, no ground, no shadow, no gradient. No pink, purple or magenta on the objects.
```

## 1. บ้าน 4 หลัง → `sv_homes.png` (1536x1536, 2x2 ช่องเท่ากัน)
ในเกมกว้าง 6 ช่อง สูงราว 6 ช่อง (288 พิกเซล) · ขาบ้านอยู่ในน้ำ ประตูอยู่กลาง บันไดลงมาชนสะพานด้านล่างพอดี
```
A sheet of 4 small sea folk houses on wooden stilts, 2 columns x 2 rows, same scale, each fully inside the middle 80 percent of its cell, bases on one line per row. Each stands on 4 to 6 visible stilts with a small ring of white foam round each foot (foam only, no water). Door in the exact middle, 3 wooden steps down to the bottom edge.
1. Market aunt's house: palm leaf roof, hanging shells and baskets, orange cloth awning.
2. Old carpenter's house: patched plank walls of different woods, tools on the wall, small workbench.
3. Shell girl's house: small, round window, strings of shells and starfish, teal shutters.
4. The shut house: older and greyer wood, planks nailed across the door, one dark window, a single unlit lantern by the steps. Sad and quiet, not scary.
```
ช่อง: sv_home1 · sv_home2 / sv_home3 · sv_shut

## 2. เรือร้าน 4 ลำ → `sv_boats.png` (1536x1024, 2x2)
ในเกมกว้าง 4 ช่อง สูงราว 2.5 ช่อง
```
A sheet of 4 Thai wooden market boats, 2 columns x 2 rows, same scale and same hull shape, long side toward the viewer, bow on the left with cloth ribbons, a thin line of white foam along the waterline. Each has a small cloth roof and an empty seat in the middle for a seller. Goods lie clearly visible in front:
1. vegetables and fruit, green cloth roof. 2. fresh fish on leaves and ice, teal cloth roof. 3. metal bars, ropes and tools, orange cloth roof. 4. pots of cooked food and bowls, cream cloth roof.
```
ช่อง: sv_boat1 ผัก · sv_boat2 ปลา / sv_boat3 แร่ · sv_boat4 อาหาร

## 3. หอตะเกียง ป้าย และของเล็ก → `sv_things.png` (1536x1024, 4x2)
```
A sheet of 8 things of a sea folk village, 4 columns x 2 rows, equal cells.
Row 1: 1. tall wooden lantern tower, four legs, ladder, big glowing pearl shell lantern on top. 2. the same tower broken: leaning beam, missing planks, lantern dark. 3. wooden notice board with a small palm leaf roof and blank papers. 4. lamp post made of driftwood with a glowing shell lantern.
Row 2: 5. a broken end of a wooden bridge seen from the front: snapped planks, two leaning posts, loose rope. 6. a floating fish pen: square bamboo frame with net and small floats. 7. a stone ring camp fire with a fish grilling on sticks. 8. a stack of crab traps with a coil of rope.
```
ช่อง: sv_tower · sv_tower0 · sv_board · sv_lamp / sv_broken · sv_pen · sv_fire · sv_traps (หอสูงราว 5.5 ช่อง ป้าย 1.5 ช่อง โคม 3 ช่อง กระชัง 3 ช่อง)

## 4. ของชาวเลสำหรับบ้านผู้เล่น → `sv_gifts.png` (1536x1024, 4x2)
```
A sheet of 7 pieces of home furniture made by sea folk, 4 columns x 2 rows, equal cells, last cell empty.
Row 1: 1. low round wooden tray table with a small Thai seafood meal under a woven cover pushed aside. 2. bamboo fish drying rack, empty. 3. the same rack with 3 fish drying. 4. square bamboo fish cage with net, floats and two small fish.
Row 2: 5. woven beach basket, empty. 6. the same basket full of shells, driftwood and one pale blue crystal. 7. small standing lamp made of a big glowing pearl shell on driftwood.
```
ช่อง: sv_meal · sv_rack0 · sv_rack1 · sv_cage / sv_basket0 · sv_basket1 · sv_shell

## 5. ชาวเล 4 คนเดิน → `sv_walk_<ชื่อ>.png` คนละแผ่น (3x3 ช่อง ช่องละ 96x112 ตามหัวข้อ Walking NPC ใน `.claude/ART_STYLE.md`) แนบ `public/assets/monk.webp` เป็นสัดส่วนตัว
แถวบนหันหน้า แถวกลางหันข้าง แถวล่างหันหลัง
- `smo` ป้าสมอ 50 ปี ท้วม ยิ้มกว้าง ผ้าโพกหัวส้ม ผ้ากันเปื้อนลายคลื่น ถือตะกร้า
- `tun` ตาทุ่น 70 ปี ผอมหลังงอ หนวดขาว เสื้อกล้ามครีม กางเกงเลสีคราม ค้อนเหน็บเอว
- `phai` น้าพาย 40 ปี ผิวแดดเผา หมวกสาน เสื้อสีฟ้าน้ำทะเลพับแขน ถือไม้พาย
- `men` น้องเม่น 10 ขวบ ผมตั้งชี้เหมือนเม่นทะเล เสื้อเหลือง กางเกงขาสั้น สะพายถุงหอย

## 6. หน้าคุยของ 4 คน → `sv_face_<ชื่อ>_n.png` (ปกติ) และ `_h.png` (ยิ้ม)
ครึ่งตัว ท่าเดียวกันสองภาพ ต่างแค่สีหน้า ขนาดและมุมเดียวกับ `public/assets/folk/joe_n.webp` กับ `joe_h.webp` (แนบสองภาพนี้)

## ดูก่อนรับ
เส้นหนาเท่ากันทุกแผ่น · หน้าตรงไม่เอียง · ไม่มีตัวหนังสือ · ไม่มีขอบชมพู · บ้าน 3 หลังดูเป็นบ้านคนละคน · หลังที่ปิดไว้ดูเศร้า ไม่น่ากลัว
