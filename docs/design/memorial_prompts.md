# อนุสรณ์รถเมล์สาย 99 ใหม่ (31 ธ.ค. · เจ้าของสั่งให้ Codex วาดด้วย Agent Sprite Forge)

**ทำไม:** ของเดิม (ช่อง D ใน `tools/sheets/ref_memorial99.png`) ซีดและเอียง มีตัวหนังสือปลอมบนแผ่นหิน ดูไม่ออกว่าเกี่ยวกับรถเมล์ และไม่มีภาพหิมะ วางข้างร้านในเมืองแล้วเหมือนมาจากคนละเกม (ช่อง E)
**ไม่กระทบผู้เล่น:** เป็นของส่วนรวมของเมือง ที่ตั้ง ยอดบริจาค การวางพวงมาลัย และรถสาย 99 คงเดิม เปลี่ยนแค่ภาพ

## Codex ทำอะไร
1. ใช้สกิล **Agent Sprite Forge** (`generate2dsprite`) วาด 2 ภาพตามกล่องข้างล่าง แนบ `tools/sheets/ref_memorial99.png` ทุกครั้ง ภาพที่ 2 แนบภาพที่ 1 ด้วย
2. ลบพื้นฟ้าด้วย `soft_matte(rgb, key=(0,255,255))` ใน `generate2dsprite/scripts/forge_matte.py` ดูผลบนพื้นเขียวและพื้นขาว ต้องไม่มีขอบฟ้า
3. บันทึกแบบพื้นใส 2 ไฟล์: `tools/sheets/memorial99.png` และ `tools/sheets/memorial99_snow.png` **ไม่แก้ไฟล์อื่นของเกม**
4. commit 2 ไฟล์นี้ แล้ว push ไปที่ branch `codex/memorial99` เท่านั้น ห้าม push `main` · Claude จะใส่เกมต่อ

## ภาพที่ 1: ปกติ → `memorial99.png`
```
One single building for a cozy 2D pixel art Thai town game: a memorial to bus line 99, whose 12 passengers never came home. Calm, warm and respectful, not scary.
The attached board shows: A and B = STYLE and CAMERA to match exactly (pixel size, dark brown outline, rich warm shading, gold details, stone steps). C = the front of the bus, only for its shape. D = the old memorial, only for the idea: do NOT copy its pale colours or its slanted base. E = where it stands in the town, next to a sweet shop.
CAMERA: elevated 3/4 top-down RPG view, camera centered above the front, zero yaw. Facade facing straight toward the bottom of the picture, horizontal eaves and steps, visible roof surface, floor and stair treads. Perfectly symmetrical base with straight horizontal front edge, never turned left or right.
THE BUILDING: a small open Thai pavilion that is also a bus stop. Low white marble base with three wide steps in the middle. Four white marble pillars with thin gold bands. One Thai gable roof in deep teal green tiles with cream edges and small gold finials. In the gable, a small round clock without numbers: short hand just past 3, long hand just past 3.
INSIDE, in the middle and easy to read at small size: the front of a vintage Thai city bus carved in dark bronze, about half as wide as the pavilion, with two softly glowing warm headlights and a small destination board that says exactly 99. Under it a dark stone slab with 12 small blank brass plates in two rows of 6.
AROUND: a marble bench on the left with one empty seat space, a round bus stop pole on the right with a plain blank disc, yellow marigold and white jasmine garlands on the bus and the pillars, a few candles in small glass cups on the steps, two brass bowls of white lotus. Few big clear shapes, no clutter: in the game the whole picture is only 216 pixels wide.
Warm soft daylight, light from the top left. Clean crisp pixel art, hard edges, one pixel size everywhere, dark brown outline.
The whole building is visible and centered with empty space on all sides. Width to height about 9 to 8. Flat solid cyan #00FFFF background. Nothing cyan or bright sky blue in the building.
No people, no ghosts, no letters except 99, no other numbers, no shadow on the background, no ground, no grass, no watermark.
```

## ภาพที่ 2: หิมะ → `memorial99_snow.png` · แนบภาพที่ 1 ด้วย
```
Edit the finished memorial picture: the same building, same size, same position in the picture, same camera, same pixels, only in winter.
Add soft white snow with pale blue-grey shading on the roof (some teal tiles still show), on the finials, the front edge of the base, the sides of the steps, the bench and the top of the bus stop pole, plus a few short icicles under the eaves, the same way as the snowy sweet shop in part E of the board. The middle of the steps, the bus, the candles, the garlands and the clock stay free of snow.
Do not move, add or remove anything else. Flat solid cyan #00FFFF background, no shadow, no ground, no letters except 99.
```

## ดูก่อนรับ
หน้าตรง ฐานขนานขอบล่าง · ย่อเหลือกว้าง 216 จุดแล้วยังรู้ว่าเป็นรถเมล์ · มีแค่เลข 99 ไม่มีตัวหนังสือปลอม · สองภาพวางซ้อนกันแล้วตรงกัน · ไม่มีขอบฟ้า

## ตอนใส่เกม (Claude)
- `tools/add_projects.py` อ่าน `memorial99.png` + `_snow` → `public/assets/proj/memorial_main.webp` + `memorial_main_s.webp` กว้าง 216 จุด (ชุดสี `tools/palette.png` ขอบตาม `tools/bld_edge.py`) แล้วเปลี่ยน `?v=` ของ `proj` ใน `projart.js`
- `drawProj` เลือกภาพหิมะตอนเมืองมีหิมะ · ฐานล่างโดนหลังคาร้านขนมบัง ให้ขยับ `by` ของ `PROJ_PLACE.memorial` ขึ้นเล็กน้อยแล้วรัน `server/townplan.test.js`
- ติดป้ายชื่อ + บรรทัดเล็กว่าใช้ทำอะไร (`docs/TASTE.md`) · ตรวจหน้าต่าง "สร้างเมืองด้วยกัน" ที่ใช้ภาพเดียวกัน
