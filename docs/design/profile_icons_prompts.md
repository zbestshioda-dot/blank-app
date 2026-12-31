# ไอคอนในโปรไฟล์ผู้เล่น ไอคอนไรเดอร์กับกาชาในมือถือ และของสวน 6 ชิ้นที่เหลือ (1 ม.ค. · เจ้าของสั่งให้ Codex วาด)

**ทำไม:** ไอคอนในแท็บ ข้อมูล / อุปกรณ์ / อาชีพ ปนกัน 3 ลายมือ (พิกเซลหยาบ, การ์ตูนขอบหนา, ภาพวาดคน) และหลายอันไม่ตรงชื่อ: วิทยุสื่อสารเป็นโต๊ะ, รถเข็นพัสดุเป็นรถเก๋ง, บาตรพระเป็นชามซุป, ถังนมเป็นบัวรดน้ำ, พราหมณ์เป็นก้อนด้าย · ไอคอนไรเดอร์ในมือถือเป็นภาพเล็กบนพื้นไล่สี ไม่เหมือนแอปอื่น · ไอคอนกาชาตู้เล็ก ลูกบอลจิ๋วเยอะ เส้นบางกว่าแอปอื่น · ของสวน 6 ชิ้นยังหมองกว่าชุดใหม่
**ผู้เล่นที่ซื้อของสวนไปแล้ว:** ของอยู่ครบ ชื่อ ราคา ขนาด ที่วาง ทิศที่หมุน เท่าเดิม เปลี่ยนแค่ภาพ (เจ้าของสั่งเอง 1 ม.ค.)

## Codex ทำอะไร
1. ใช้สกิล **Agent Sprite Forge** (`generate2dsprite`) วาด 6 ภาพตามกล่องข้างล่าง แต่ละภาพแนบภาพอ้างอิงของตัวเอง เริ่ม `prof_a` ก่อน แล้วแนบ `prof_a` ที่เสร็จแล้วเพิ่มใน `prof_b` กับ `prof_c` ให้ลายมือเดียวกัน
2. ลบพื้นด้วย `soft_matte` ใน `generate2dsprite/scripts/forge_matte.py` `key=(0,255,255)` ทุกภาพ ดูผลบนพื้นครีมและพื้นเขียว ต้องไม่มีขอบฟ้า
3. ช่องไหนไม่ผ่าน "ดูก่อนรับ" วาดช่องนั้นใหม่ ไม่ต้องวาดทั้งแผ่น
4. บันทึกพื้นใส 6 ไฟล์ใน `tools/sheets/`: `prof_a.png` `prof_b.png` `prof_c.png` `app_rider.png` `app_gacha.png` `garden_e.png` **ไม่แก้ไฟล์อื่นของเกม**
5. commit 6 ไฟล์นี้ แล้ว push ไปที่ branch `codex/icons` เท่านั้น ห้าม push `main` · Claude จะใส่เกมต่อ

## 1. แท็บข้อมูล 15 อัน → `prof_a.png` · แนบ `tools/sheets/ref_prof_a.png`
```
One icon sheet for a cozy 2D pixel art Thai town game: icons of the player profile page.
The attached board: the TOP ROW is the STYLE to match exactly: bright warm colours, chunky rounded shapes, one dark brown-purple outline of the same thickness all round, a small white shine, light from the top left, the same pixel size. The numbered pictures below are the OLD ones from several different artists: use them only for the cell number and the rough subject. Where the text below names another subject, the text wins. All icons must look drawn by one artist, the one of the top row.
SHEET: square picture, 4 columns x 4 rows, equal cells, left to right, top to bottom, same numbers as on the board. One icon per cell, centered, fully visible, filling about 80 percent of the cell, all icons about equally big and heavy. Nothing crosses into another cell. No grid lines, no numbers.
1 a plump brown money pouch tied with a cord, two gold coins beside it, no sign on it.
2 one glossy red heart.
3 a dark navy gang flag on a wooden pole, waving, a plain gold star on it.
4 a small notebook page with a pencil across it (rename).
5 a gold medal with a star, on a red ribbon.
6 a round golden picture frame with small green laurel leaves at the bottom, empty in the middle (background visible).
7 a little landscape picture: orange sunset over water with one palm tree, in a rounded wooden frame.
8 an aura: one big golden four-point sparkle with two small ones.
9 a dream: a golden shooting star with a short warm orange tail.
10 a closed royal blue photo album with gold corners and a small picture on the cover.
11 a dark camera on a small wooden tripod (somebody takes your picture).
12 a cream picture card with a red arrow pointing up out of it (share).
13 a violet crystal ball on a gold stand, one star inside.
14 a magnifying glass with a gold rim and wooden handle, a small brown briefcase behind it (look for a job).
15 a round yellow smiling face with closed happy eyes and soft peach cheeks.
Cell 16 stays empty: only the background.
Clean crisp pixel art, hard edges, one pixel size in all cells. Each icon must be clear at 32 pixels wide: one big thing, at most two parts, no tiny clutter.
Flat solid cyan #00FFFF background in every cell. Nothing cyan or bright sky blue in the icons (blue = deep royal blue). No shadow on the ground, no frame or tile behind the icon, no text, no letters, no numbers, no whole people, no watermark.
```

## 2. แท็บอุปกรณ์ 25 อัน → `prof_b.png` · แนบ `tools/sheets/ref_prof_b.png` + `prof_a.png`
```
One icon sheet for a cozy 2D pixel art Thai town game: the work tools of 24 jobs, and the workshop.
The attached board: the TOP ROW is the STYLE to match exactly: bright warm colours, chunky rounded shapes, one dark brown-purple outline of the same thickness all round, a small white shine, light from the top left, the same pixel size. The numbered pictures below are the OLD ones from several different artists: use them only for the cell number and the rough subject. Where the text below names another subject, the text wins. All icons must look drawn by one artist, the one of the top row.
SHEET: square picture, 5 columns x 5 rows, equal cells, left to right, top to bottom, same numbers as on the board. One icon per cell, centered, fully visible, filling about 80 percent of the cell, all icons about equally big and heavy. Nothing crosses into another cell. No grid lines, no numbers.
1 a pickaxe, steel head, wooden handle.
2 an orange safety vest with yellow bands, a yellow hard hat on top.
3 a brass fishing reel on a short piece of red rod.
4 an open grey laptop with a deep blue screen.
5 a yellow shopping cart with two boxes in it.
6 a doctor's stethoscope, dark tube, silver disc, curled in a loop.
7 a black hand-held police radio with a short antenna and one small green light. NOT a table.
8 a piece of torn brown cardboard on a stick with a small red heart on it.
9 a Thai monk's alms bowl: round, dark polished metal, with a lid and an orange cloth band. NOT a soup bowl.
10 a hand-held barcode scanner gun, dark grey with a red light.
11 a Thai broom: golden straw head, bamboo handle.
12 a golden Thai urn with a pointed lid and two small white flowers.
13 a red tool box, open, with a wrench sticking out.
14 a thick gold chain necklace with a round pendant.
15 a dark camera with a big lens and a strap.
16 a magnifying glass with a brass rim and a dark wooden handle.
17 a two-wheel hand truck (sack barrow), red metal, carrying two brown parcels. NOT a car.
18 a chef's knife lying across a wooden cutting board.
19 a silver cocktail shaker with a slice of orange beside it. NOT a glass.
20 a small green chalkboard in a wooden frame with a white piece of chalk, no writing on it.
21 a metal milk bucket with white milk, two eggs in front. NOT a watering can.
22 a square orange delivery box for hot food with a shoulder strap and a small white steam sign.
23 a ball of white sacred thread on a small gold tray with stand.
24 a round clay potion pot with a red cloth cover and one eye charm, a wisp of violet smoke.
25 a wrench and a hammer crossed (the workshop).
Clean crisp pixel art, hard edges, one pixel size in all cells. Each icon must be clear at 32 pixels wide: one big thing, at most two parts, no tiny clutter.
Flat solid cyan #00FFFF background in every cell. Nothing cyan or bright sky blue in the icons (blue = deep royal blue). No shadow on the ground, no frame or tile behind the icon, no text, no letters, no numbers, no whole people, no watermark.
```

## 3. แท็บอาชีพ 14 อัน → `prof_c.png` · แนบ `tools/sheets/ref_prof_c.png` + `prof_a.png`
```
One icon sheet for a cozy 2D pixel art Thai town game: badges of jobs, each one an object of the job, never a person.
The attached board: the TOP ROW is the STYLE to match exactly: bright warm colours, chunky rounded shapes, one dark brown-purple outline of the same thickness all round, a small white shine, light from the top left, the same pixel size. The numbered pictures below are the OLD ones from several different artists: use them only for the cell number and the rough subject. Where the text below names another subject, the text wins. All icons must look drawn by one artist, the one of the top row.
SHEET: square picture, 4 columns x 4 rows, equal cells, left to right, top to bottom, same numbers as on the board. One icon per cell, centered, fully visible, filling about 80 percent of the cell, all icons about equally big and heavy. Nothing crosses into another cell. No grid lines, no numbers.
1 Brahmin priest: a white conch shell with gold bands on a small gold stand.
2 office worker: a white shirt collar with a deep blue tie.
3 police: a navy police cap with a gold badge.
4 beggar: a half coconut shell with three coins in it.
5 monk: two hands pressed together in a wai, a small orange robe sleeve on each.
6 supermarket cashier: a small red cash register with a paper slip.
7 temple boy: a stacked silver Thai food carrier (pinto) with a handle.
8 tough guy: black sunglasses above a gold chain, no face.
9 detective: a brown detective hat with a dark band.
10 parcel courier: one brown parcel with tape and a red map pin on top.
11 chef: a tall white chef's hat with a wooden spoon.
12 teacher: two stacked books, red and green, with a red apple on top.
13 rancher: a friendly brown and white cow's head from the front, small gold bell. Muzzle beige.
14 food rider: a red scooter seen from the side, facing right, an orange delivery box on the back, no rider.
Cells 15 and 16 stay empty: only the background.
Clean crisp pixel art, hard edges, one pixel size in all cells. Each icon must be clear at 32 pixels wide: one big thing, at most two parts, no tiny clutter.
Flat solid cyan #00FFFF background in every cell. Nothing cyan or bright sky blue in the icons (blue = deep royal blue). No shadow on the ground, no frame or tile behind the icon, no text, no letters, no numbers, no whole people, no watermark.
```

## 4. ไอคอนแอปไรเดอร์ 1 อัน → `app_rider.png` (สี่เหลี่ยมจัตุรัส อย่างน้อย 512x512) · แนบ `tools/sheets/ref_app_rider.png`
```
One phone app icon for a cozy 2D pixel art Thai town game: the food delivery rider app.
The attached board: the TOP ROW shows the other apps of the same phone. Match them exactly: the same rounded square tile, the same corner size, the same dark outline, the same light rim and glossy top, the same pixel size and the same amount of empty space round the picture. It must look like the eighth tile of that row.
THE TILE: warm orange-red, clearly different from the yellow and the orange tile of the row. On it, centered and big: a cream and red delivery scooter seen from the side, facing right, with a square cream food box on the back. No rider.
One tile only, filling the picture except for a thin margin. Clear at 48 pixels wide: few big shapes.
Clean crisp pixel art, hard edges. Flat solid cyan #00FFFF background outside the tile. Nothing cyan in the tile. No shadow outside the tile, no text, no letters, no watermark.
```

## 5. ของสวน 6 ชิ้นที่เหลือ 14 ช่อง → `garden_e.png` · แนบ `tools/sheets/ref_garden_e.png`
```
One sprite sheet for a cozy 2D pixel art Thai town game: garden things sold in the plant shop.
The attached board: the TOP ROW is the STYLE to match exactly: bright warm colours, rich wood, stone and leaf shading, small light spots, thin dark brown outline, the same pixel size. The numbered pictures below are the OLD ones: keep each subject, its proportions, its direction and its cell number, but redraw it fresh so it looks made by the same artist as the top row. Do not copy the dull colours, thick black rims or blurry pixels of the old ones.
SHEET: square picture, 4 columns x 4 rows, equal cells, left to right, top to bottom. One thing per cell, centered, fully visible, at least 10 percent empty space on every side, nothing crosses into another cell. No grid lines, no numbers.
CAMERA: elevated 3/4 top-down RPG view. Players turn cells 3 to 14 round in their garden, so each thing has three views: keep exactly the direction of the old picture in that cell, and keep the same colours, size and details in all views of one thing.
1 a copper garden sprinkler lying on the ground: a shiny copper cross with four nozzles and a round brass middle, seen from above. No water.
2 a small stone lantern: light warm stone, curved roof with a round knob, a soft yellow light in the window, a little moss.
3 a red letter box on a wooden post, the direction of the old picture. 4 the same letter box, second view. 5 the same letter box, third view. Bright cheerful red, small gold flag, honey wood post.
6 a wrought iron garden lamp post with a warm glowing lantern. 7 the same lamp, second view. 8 the same lamp, third view. Dark iron with small gold trims, not purple.
9 a green garden wheelbarrow with rich brown soil and a small shovel. 10 the same barrow, second view. 11 the same barrow, third view. Fresh leaf green metal, honey wood handles.
12 a raised wooden vegetable bed with carrots and cabbages. 13 the same bed, second view (end on). 14 the same bed, third view. Honey wood boards, bright green leaves, orange carrot tops showing.
Cells 15 and 16 stay empty: only the background.
Clean crisp pixel art, hard edges, one pixel size in all cells, light from the top left. Each thing reads clearly when it is only 50 to 100 pixels wide: few big shapes, no tiny clutter.
Flat solid cyan #00FFFF background in every cell. Nothing cyan or bright sky blue in the things. No shadow on the ground, no grass patch, no text, no letters, no people, no watermark.
```

## 6. ไอคอนแอปกาชา 1 อัน → `app_gacha.png` (สี่เหลี่ยมจัตุรัส อย่างน้อย 512x512) · แนบ `tools/sheets/ref_app_gacha.png`
```
One phone app icon for a cozy 2D pixel art Thai town game: the capsule machine (gacha) app.
The attached board: the TOP ROW shows the other apps of the same phone. Match them exactly: the same rounded square tile, the same corner size, the same dark outline, the same light rim and glossy top, the same thick outline round the picture and the same amount of empty space round it. It must look like the eighth tile of that row. The old picture below it is too small and too detailed: keep only its subject and its violet tile.
THE TILE: bright royal violet. On it, centered and big, filling about 75 percent of the tile: a short chubby red capsule machine with a gold rim, a round clear glass dome holding only four big two-colour capsules (red, yellow, green, blue, each with a white half), one gold knob in the middle, and one opened capsule with a small gold star popping out at the bottom.
One tile only, filling the picture except for a thin margin. Clear at 48 pixels wide: few big shapes, no tiny balls.
Clean crisp pixel art, hard edges. Flat solid cyan #00FFFF background outside the tile. Nothing cyan in the tile. No shadow outside the tile, no text, no letters, no watermark.
```

## ดูก่อนรับ
ครบทุกช่องตรงเลข · ย่อเหลือ 32 จุดแล้วยังรู้ว่าเป็นอะไร (ของสวน 60 จุด) · ขอบหนาเท่ากันทุกอัน · วางข้างแถว STYLE แล้วเหมือนคนเดียวกันวาด · ไม่มีคน ไม่มีตัวหนังสือ · ของสวนชิ้นเดียวกัน 3 ทิศต้องเป็นชิ้นเดียวกันจริง · ไอคอนไรเดอร์กับกาชาวางต่อท้ายแถวแอปแล้วกลืน

## ตอนใส่เกม (Claude)
- ช่องเรียงตามเลข · `prof_a`: `money like gang rename title frame scene aura dream album photo share persona findjob nojob`
- `prof_b` = `G.gear.types`: `pick ppe reel office merchant doctor police beggar monk cashier templeboy undertaker mechanic thug photographer detective courier chef bartender teacher rancher rider brahmin shaman` + `workshop`
- `prof_c` = `G.careers`: `brahmin office police beggar monk cashier templeboy thug detective courier chef teacher rancher rider` · อีก 7 อาชีพใช้ภาพอุปกรณ์ของตัวเอง (`merchant doctor undertaker mechanic photographer bartender shaman`)
- ใส่ผ่านชื่อของอาชีพ / อุปกรณ์ใน `public/profcard.js` ไม่ใช่ทับแผ่นอีโมจิ (อีโมจิตัวเดียวถูกใช้หลายเรื่อง เช่น 🥣 = บาตร ขอทาน และซุป)
- `app_rider` → `public/assets/phapp2/rider.webp` 128x128 + `'ไรเดอร์': 'rider'` ใน `PH_T` (`public/phone.js`)
- `app_gacha` → `public/assets/phapp2/gacha.webp` 128x128 ทับของเดิม + ขยับ `?v=` ใน `phIco` (และหยุดใช้ส่วนที่ `tools/cut_gacha.py` ทำไอคอนนี้)
- `garden_e` → `tools/cut_garden.py` + `GARDEN_NEW`: `y_sprk1 xj_lantern xh_hmal xh_hmal_s xh_hmal_b xh_hlmp xh_hlmp_s xh_hlmp_b xh_hbar xh_hbar_s xh_hbar_b xh_gpln xh_gpln_s xh_gpln_b` กรอบเดิมทุกชิ้น (สปริงเกลอร์ไฟล์เดิมเล็ก 48x48 ต้องดูขนาดบนพื้นให้เท่าเดิม)
