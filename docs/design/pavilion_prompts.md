# ศาลาตลาดริมน้ำ ภาพระหว่างสร้าง 4 ขั้น (1 ม.ค. · เจ้าของสั่งให้ Codex วาด)

**ทำไม:** ศาลาสร้างจากของที่ผู้เล่นส่ง ตึกต้องเปลี่ยนให้เห็นทุกขั้น ตอนนี้เกมใช้ภาพศาลาเสร็จแล้วค่อยๆ โผล่จากล่างขึ้นบนไปก่อน เล่นได้ครบ แต่ยังไม่ดูเหมือนกำลังก่อสร้าง
**ขั้นที่ 5 (เสร็จแล้ว) ไม่ต้องวาด:** ใช้ภาพเดิม `public/assets/bld/b_market.webp` และหน้าหิมะ `public/assets/season/w/b_market.webp`

## Codex ทำอะไร
1. `git fetch origin claude/wonderful-tesla-sk62mh` แล้วแตก branch `codex/pavilion` จากตรงนั้น
2. ใช้สกิล **Agent Sprite Forge** (`generate2dsprite`) วาด 2 แผ่นตามกล่องข้างล่าง แนบ `tools/sheets/ref_pavilion.png` ทุกครั้ง แผ่นที่ 2 แนบแผ่นที่ 1 ที่เสร็จแล้วด้วย
3. ลบพื้นด้วย `soft_matte` ใน `generate2dsprite/scripts/forge_matte.py` `key=(0,255,255)` ดูผลบนพื้นเขียวและพื้นขาว ต้องไม่มีขอบฟ้า
4. บันทึกพื้นใส 2 ไฟล์: `tools/sheets/pavilion.png` และ `tools/sheets/pavilion_snow.png` **ไม่แก้ไฟล์อื่นของเกม**
5. commit 2 ไฟล์นี้ แล้ว push ไปที่ branch `codex/pavilion` เท่านั้น ห้าม push `main` · Claude จะใส่เกมต่อ

## แผ่นที่ 1: ปกติ → `pavilion.png`
```
One sprite sheet for a cozy 2D pixel art Thai town game: the SAME wooden Thai market pavilion at four moments while it is being built.
The attached board: A = the finished pavilion, the exact STYLE, CAMERA, size, floor plan, post positions, wood colour and pixel size to match. B = the same building in winter, only for information. Do not draw the finished building.
SHEET: square picture, 2 columns x 2 rows, equal cells, left to right, top to bottom. One building per cell. In all four cells the base has exactly the same width and stands on exactly the same place in its cell, so the four pictures can be laid on top of each other and only the building grows. At least 8 percent empty space on every side. No grid lines, no numbers.
CAMERA: elevated 3/4 top-down RPG view from the front, zero yaw, front edge and steps horizontal, symmetrical, never turned left or right.
1 THE PLOT: no building yet. Short wooden stakes joined with rope mark the outline of the base, a neat pile of logs on the left, a stack of sawn planks on the right, one blank wooden sign board on a post in the middle.
2 THE FOUNDATION: the raised wooden floor on its short stilts and the front steps of A are finished in new, lighter wood. No railing, no posts, no roof. A pile of planks and a wooden toolbox on the floor.
3 THE POSTS: the floor and steps, all the upright posts and the front railing of A, and the bare roof beams and rafters with the gable outline, open to the sky. A bamboo ladder leans on the front left, a rolled red and white cloth lies on the floor.
4 THE ROOF: like 3, now the lower half of the roof has its teal tiles and the upper half still shows bare rafters, the gold finials are not up yet, the red and white awning hangs on the left side only, the counters stand empty with no fruit and no flowers. Bamboo scaffolding on the right side.
Warm daylight, light from the top left. Clean crisp pixel art, hard edges, one pixel size in all cells, thin dark brown outline. In the game each building is only 240 pixels wide: few big clear shapes, no tiny clutter.
Flat solid cyan #00FFFF background in every cell, also visible between the posts and rafters. Nothing cyan or bright sky blue in the building. No people, no text, no letters, no ground, no grass, no shadow on the ground, no watermark.
```

## แผ่นที่ 2: หิมะ → `pavilion_snow.png` · แนบแผ่นที่ 1 ด้วย
```
Edit the finished sheet: the same four buildings, same sizes, same positions, same camera, only in winter.
Add soft white snow with pale blue-grey shading the same way as in B of the board: on the tops of the log and plank piles, the stakes and the sign, the edges of the floor and the sides of the steps, the tops of the beams, and the finished roof tiles (some teal still shows). The middle of the steps stays free of snow.
Do not move, add or remove anything else. Flat solid cyan #00FFFF background in every cell, no ground, no shadow, no text.
```

## ดูก่อนรับ
หน้าตรง ฐานขนานขอบล่าง · วางสี่ช่องซ้อนกัน ฐานต้องตรงกันและกว้างเท่ากัน · ย่อเหลือกว้าง 240 จุดแล้วบอกได้ว่าอยู่ขั้นไหน · มองทะลุช่องระหว่างเสาได้ · ไม่มีตัวหนังสือปลอม ไม่มีขอบฟ้า · แผ่นหิมะวางทับแผ่นแรกแล้วตรงกัน

## ตอนใส่เกม (Claude)
ตัด 4 ช่องด้วยกรอบเดียวกันเป็น `public/assets/proj/pavilion_0…3.webp` (หิมะ `season/w/`) แล้วให้ `worksEnts` กับ `worksHtml` ใน `public/worksview.js` วาดตาม `WORKV.cur.stage` (0 ต่ำกว่า 10% · 1 ถึง 40% · 2 ถึง 70% · 3 จนครบ ส่งมาจากเซิร์ฟเวอร์อยู่แล้ว) แทนการโผล่จากล่างขึ้นบน
