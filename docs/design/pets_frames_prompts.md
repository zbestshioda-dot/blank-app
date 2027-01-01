# กรอบรูปโปรไฟล์ 37 แบบ และสัตว์ทุกตัวในเกม วาดใหม่ สไตล์เดิม สีเดิม (1 ม.ค. · เจ้าของสั่งให้ Codex วาดด้วย Agent Sprite Forge)

**ทำไม:** ภาพชุดแรกๆ เบลอ ขอบไม่เท่ากัน มีสีพื้นหลังติดขอบ และสัตว์บางตัวขาดบางทิศ วาดใหม่ให้คม **แต่ต้องยังเป็นตัวเดิม สีเดิม ท่าเดิม** คนที่เลี้ยงอยู่ต้องจำน้องของตัวเองได้ทันที
**วาด:** กรอบ 37 แบบ (5 แผ่น) · สัตว์เลี้ยง 134 ตัว ตัวละ 12 ท่า (34 แผ่น) · วัว หมู ไก่ของฟาร์มเมือง (1 แผ่น) · ไก่ในสวนบ้าน (1 แผ่น)
**เป็นชุดเดียวกันทั้งหมด (เจ้าของสั่ง 1 ม.ค.):** ไก่ในสวนบ้านต้องดูเป็นคนวาดคนเดียวกับ `tools/sheets/new/pets_01.png` เส้นขอบ แสงเงา ตา แบบเดียวกัน แต่แบบเดิมสีเดิมของตัวเอง
**ไม่วาด:** ปลาและสัตว์น้ำ (เจ้าของบอกว่าสวยแล้ว 1 ม.ค.) · แสงออร่ารอบตัว (เกมวาดเอง)

## Codex ทำอะไร
1. `git fetch origin claude/wonderful-tesla-sk62mh` แล้วแตก branch `codex/pets` จากตรงนั้น
2. `python3 tools/ref_art.py` ได้ภาพอ้างอิงครบทุกแผ่นใน `tools/sheets/ref_new/` (ไม่ต้อง commit) พื้นของภาพอ้างอิงคือสีพื้นที่ต้องใช้ในแผ่นนั้น
3. ใช้สกิล **Agent Sprite Forge** (`generate2dsprite`) วาดทีละแผ่นตามกล่องข้างล่าง แนบภาพอ้างอิงของแผ่นนั้นทุกครั้ง ห้ามวาดจากชื่ออย่างเดียว
4. ลบพื้นด้วย `soft_matte` ใน `generate2dsprite/scripts/forge_matte.py` ตามสีของแผ่น: magenta `(255,0,255)` · cyan `(0,255,255)` · green `(0,255,0)` ดูผลบนพื้นครีมและพื้นเขียวหญ้า ต้องไม่มีขอบสีพื้น และตากับสีในตัวต้องไม่ทะลุ
5. บันทึกพื้นใส: `tools/sheets/new/frames_1.png` ถึง `frames_5.png` · `tools/sheets/new/pets_01.png` ถึง `pets_34.png` · `tools/sheets/new/animals.png` · `tools/sheets/new/hens.png` (ชื่อเดียวกับภาพอ้างอิง) **ไม่แก้ไฟล์อื่นของเกม**
6. ลำดับ: `frames_1` `pets_01` `pets_02` `hens` ผ่านและใส่เกมแล้ว ไม่ต้องทำซ้ำ (`pets_02` คือแบบอย่างของท่าเดิน) · แผ่นที่เหลือส่งครบแล้ว 1 ม.ค. ไม่ต้องทำซ้ำ · ถ้าต้องแก้แผ่นไหน commit และ push แผ่นนั้นไปที่ branch `codex/pets` เท่านั้น ห้าม push `main` · Claude จะใส่เกมต่อ

## 1. กรอบรูปโปรไฟล์ → `frames_1…5.png` (จัตุรัส อย่างน้อย 1254x1254)
แนบ `ref_new/frames_N.png` · เปลี่ยนคำในวงเล็บเหลี่ยมตามตารางใต้กล่อง
```
One sprite sheet of round profile picture frames for a cozy 2D pixel art Thai town game. The attached board shows the frames as they are now. Redraw every one of them fresh: the SAME design, the SAME colours, the SAME size and place of the ring, the SAME decorations in the same places, only cleaner and sharper. A player must recognise their own frame at once. Do not invent new decorations, do not change a colour.
SHEET: square picture, [3 columns x 3 rows, equal cells], in the same order as the board. One frame per cell. No grid lines, no numbers.
EACH FRAME: a perfectly round ring seen straight from the front. The hole in the middle is a true circle, empty, as large as on the board and in the same place, because the player's photo sits in it. Nothing hangs into the hole [except the small spider]. Decorations stay inside the cell with at least 4 percent empty space on every side.
BETTER THAN BEFORE: one even dark brown outline inside and outside, clean round edge without bumps, two or three clear tones per material, one soft light from the upper left, and no blurry or half see-through pixels. Where the background colour shows through scratches in the old ring, close the ring with the colour named below.
[NOTES]
Clean crisp pixel art, hard edges, one pixel size in all cells. Each frame must be clear at 64 pixels wide.
Flat solid [KEY] background in every cell and inside every hole. Nothing of that colour in the frames. No shadow, no photo, no face, no text, no letters, no watermark.
```
| แผ่น | [KEY] | ช่อง | [NOTES] |
|---|---|---|---|
| 1 | magenta #FF00FF | 3x3 | `1 wood with grain, 2 copper-brown with round studs, 3 silver, 4 gold with fine engraving, 5 pale platinum with four small gems, 6 diamond ring with a big diamond on top, 7 rose gold with a ruby, 8 gold with an emerald, 9 sapphire blue with a sapphire.` |
| 2 | cyan #00FFFF | 3x3 | `1 amethyst: violet and light lavender marble with a violet crystal on top, 2 rose ring with ten pearls, 3 obsidian: near black with thin glowing lavender cracks, 4 brown with pink cherry blossoms, 5 cream gold ring with a small pink crown of light on top, 6 night blue with gold stars and a moon, 7 pink with hearts, 8 brown with cat ears and paw prints, 9 brown with white rabbit ears and a pink bow.` |
| 3 | cyan #00FFFF | 3x3 | `1 tan with brown dog ears and a small bone, 2 pink candy with sprinkles and two lollipops, 3 gold with a king's crown, 4 red with devil horns and small black bat wings, 5 brown with yellow lightning, 6 violet galaxy with white stars, lavender clouds and small diamonds round it, 7 red and gold Thai pattern, 8 brown with pink lotus petals, 9 dark violet with a silver spider web, a small spider hangs on a thread from the top into the hole.` |
| 4 | magenta #FF00FF | 3x3 | `1 sunflower petals, 2 brown with a green flowering vine, 3 white clouds, 4 green forest with red mushrooms, small trees and ladybirds, 5 cream ring with white angel wings and a gold halo above, 6 brown with orange flames rising on top, 7 light blue ice with crystals and snowflakes, 8 rainbow ring with two white clouds below, 9 brown with blue water splashes.` |
| 5 | green #00FF00 | 1 ช่องเต็มแผ่น | `One frame only: a white ring with a soft pink outer line and a glowing light blue neon line near the hole.` |

ใส่ `except the small spider` เฉพาะแผ่น 3 ช่อง 9 แผ่นอื่นตัดทิ้ง

## 2. สัตว์เลี้ยง 134 ตัว → `pets_01…34.png` (กว้าง 4 สูง 3 อย่างน้อย 1536x1152)
แนบ `ref_new/pets_NN.png` · ใส่ชื่อสัตว์จากตารางแทน [A] ถึง [D]
```
One sprite sheet of small pets that walk behind the player in a cozy 2D pixel art Thai town game. The attached board shows the pets as they are now. Redraw every picture fresh: the SAME animal, the SAME colours and markings, the SAME proportions with a big head and short legs, the SAME face and the same things it wears or carries, only cleaner and sharper. A player who owns this pet must recognise it at once. Do not invent, recolour or restyle anything.
SHEET: 8 columns x 6 rows, equal cells, exactly the layout of the board. Four pets, each in a block of 4 columns x 3 rows: [A] top left, [B] top right, [C] bottom left, [D] bottom right. In every block: row 1 from the front, row 2 from behind, row 3 from the side facing RIGHT. The 4 pictures of a row are 4 steps of one walk: left leg forward, legs together, right leg forward, legs together. Animals without legs bounce or float a little instead.
THE SAME PET IN ALL 12 PICTURES: same size, same colours, same markings on the correct side, same outline. The feet stand on the same line in every cell, the body stays in the middle of the cell, at least 5 percent empty space on every side, nothing crosses into another cell.
LEGS: a lifted foot is only a little higher than the other one and keeps its place under the body. Never show the sole or paw pads, no waving.
REAR VIEW: back of the head, back and tail, no face. SIDE VIEW: true side with one eye, head to the right.
BETTER THAN BEFORE: one even dark brown outline, two or three clear tones per colour, one small light in each eye, light from the upper left, no blurry pixels, no rim in the background colour.
Clean crisp pixel art, hard edges, one pixel size in the whole sheet. In the game each picture is only 64 pixels wide: few clear shapes, no tiny details.
Flat solid [KEY] background in every cell. Nothing of that colour in the pets. No shadow on the ground, no glow, no grass, no grid lines, no text, no letters, no numbers, no watermark.
```
**ของเดิมขาดทิศ ต้องวาดเพิ่มให้ครบ:** `blackcat` `whitecat` แถวข้างเป็นรูปหน้าตรง · `hedgehog` หลังกับข้างเป็นรูปหน้าตรง · `squirrel` หน้าตรงเป็นรูปข้าง · `oddeye` มีแต่หัว ให้มีตัวกับขาเล็กๆ ตาข้างทองข้างฟ้า · `flamingo` `snowowl` `seal` `axolotl` ช่องแรกของแถวหลังเป็นรูปหน้า · `slime` แถวหลังมีเงาพื้นติดมา ตัดออก

| แผ่น | [KEY] | A | B | C | D |
|---|---|---|---|---|---|
| 01 | magenta | shiba | golden | corgi | pug |
| 02 | magenta | husky | tabby | whitecat | siamese |
| 03 | magenta | britcat | oddeye | pom | chihuahua |
| 04 | magenta | lop | hamster | guinea | hedgehog |
| 05 | magenta | squirrel | duck | chick | redpanda |
| 06 | magenta | fox | penguin | turtle | capybara |
| 07 | magenta | dragon | runeturtle | goldcapy | skydragon |
| 08 | magenta | jadeturtle | gemcapy | icedragon | alienblob |
| 09 | magenta | robodog | moonjelly | doberman | samoyed |
| 10 | magenta | frenchie | beagle | bangkaew | mainecoon |
| 11 | magenta | scotfold | korat | khaomanee | buffalo |
| 12 | magenta | goat | lamb | rooster | koala |
| 13 | magenta | sloth | raccoon | otter | tigercub |
| 14 | magenta | lioncub | fawn | tanuki | parrot |
| 15 | magenta | snowowl | seal | frog | croc |
| 16 | magenta | chameleon | phoenix | griffin | kitsune |
| 17 | magenta | slime | cloudsheep | ghostcat | mushpup |
| 18 | magenta | kirin | pumpcat | snowpup | waterele |
| 19 | magenta | luckycat | liondance | mechacat | ufo |
| 20 | magenta | lavasala | thunderwolf | diamondham | catbun |
| 21 | magenta | woolgi | bunturtle | capyduck | pengcat |
| 22 | magenta | pandafox | buffacorn | roodragon | hedgeshib |
| 23 | magenta | quackfrog | chickcroc | slothtle | ottersquir |
| 24 | magenta | reddeer | owlcat | sealphant | paintdal |
| 25 | magenta | tigerkaew | cloudlion | pomcorn | liger |
| 26 | magenta | tanukoala | luckygoat | - | - |
| 27 | cyan | blackcat | calico | dalmatian | poodle |
| 28 | cyan | rabbit | panda | starpanda | moonpanda |
| 29 | cyan | nebulapanda | galaxypanda | reindeer | spacecat |
| 30 | cyan | sphynx | babyele | piglet | flamingo |
| 31 | cyan | axolotl | kratong | sakurabun | cyberfox |
| 32 | cyan | golem | shadowcat | parrotpig | dragoncat |
| 33 | green | unicorn | crystalfox | holopeng | starunicorn |
| 34 | green | featherfox | opalpeng | rainbowunicorn | candycorn |

`-` = ปล่อยว่าง มีแต่สีพื้น

## 3. สัตว์ในฟาร์มเมือง → `animals.png` (กว้าง 5 สูง 4 ช่อง แบบเดียวกับภาพอ้างอิง) · แนบ `ref_new/animals.png`
```
One sprite sheet of farm animals for a cozy 2D pixel art Thai town game. The attached board shows them as they are now. Redraw every picture fresh: the same animals, same colours and markings, same proportions, same poses, same size compared with each other, only cleaner and sharper.
SHEET: 5 columns x 4 rows, equal cells, exactly the layout of the board, all seen from the side facing RIGHT. Row 1: a black and white cow, 4 walking steps, then eating grass with the head down. Row 2: a pink pig, 5 walking steps. Row 3: the pig asleep in cell 1, a white hen pecking at the ground in cell 2, cells 3 to 5 stay empty. Row 4: the white hen, 5 walking steps.
The same animal has the same size, colours and markings in all its pictures, the feet stand on the same line. At least 5 percent empty space on every side, nothing crosses into another cell.
One even dark brown outline, two or three clear tones per colour, light from the upper left. Clean crisp pixel art, hard edges, one pixel size in the whole sheet.
Flat solid cyan #00FFFF background. Nothing of that colour in the animals. No shadow on the ground, no grass, no grid lines, no text, no letters, no watermark.
```

## 4. ไก่ในสวนบ้าน → `hens.png` (กว้าง 5 สูง 3 ช่อง อย่างน้อย 1440x1008)
แนบ `ref_new/hens.png` กับ `tools/sheets/new/pets_01.png` (ลายเส้นที่ต้องเหมือน)
```
One sprite sheet of hens for a cozy 2D pixel art Thai town game. The FIRST attached picture is the board: the hens as they are now. The SECOND attached picture shows the finished pets of the same game: use it ONLY for the drawing style, never draw dogs from it. Redraw every hen fresh: the SAME plump body, the SAME colours, comb, cheeks and markings, the SAME poses, but drawn in the style of the pets, as if one artist made both.
SHEET: 5 columns x 3 rows, equal cells, exactly the layout of the board, all seen from the side facing RIGHT. Row 1 a cream white hen, row 2 a brown hen, row 3 a dark grey hen with light speckles. Columns: 1 standing, 2 step with the front leg, 3 step with the other leg, 4 pecking at the ground, 5 asleep, sitting with closed eyes. The three hens have the same shape and size, only the colours differ. The feet stand on the same line in a row. At least 5 percent empty space on every side.
STYLE OF THE PETS: one even dark brown outline, rounded simple shapes, two or three clear flat tones per colour, one small light in a dark eye, light from the upper left, a few clear feather lines instead of noisy texture.
Clean crisp pixel art, hard edges, one pixel size in the whole sheet.
Flat solid cyan #00FFFF background. Nothing of that colour in the hens. No shadow on the ground, no grass, no grid lines, no text, no letters, no watermark.
```

## ดูก่อนรับ
วางข้างภาพอ้างอิงแล้วบอกได้ทันทีว่าตัวเดียวกัน กรอบเดียวกัน สีไม่เพี้ยน · 12 ท่าเป็นตัวเดียวกัน เท้าเส้นเดียวกัน ด้านข้างหันขวาหมด · ย่อ 64 จุดแล้วยังคม · รูของกรอบกลม อยู่ที่เดิม ขนาดเดิม · ไม่มีขอบสีพื้นหลัง ไม่มีตัวหนังสือ

## ตอนใส่เกม (Claude)
- กรอบ: ลำดับช่อง = `FRAMES` ใน `tools/ref_art.py` ตัดเป็นช่อง 192 ทับ `public/assets/frames.webp` ขนาดวงและรูเท่าเดิม แล้ววัด `holes` ใน `frames.json` ใหม่ ลำดับกรอบห้ามเปลี่ยน (ผู้เล่นซื้อด้วยเลข)
- สัตว์: ลำดับ = `pets()` ใน `tools/ref_art.py` (อย่าแก้รายการ `ON` ก่อนใส่เสร็จ) ตัดเป็น 12 ช่อง 64x64 ทับแถวเดิมใน `public/assets/pets.webp` `n` เป็น `[4, 4, 4]` ชื่อ แถว และ `sz` ห้ามเปลี่ยน แผ่นที่ยังไม่มาใช้ภาพเดิม · อีโมจิสัตว์มาจากแผ่นเดียวกัน รัน `tools/emoji_pics.py` ต่อ
- ไก่ในสวน: `assets/hens.webp` ช่อง 144x168 เท้าที่ y 164 แล้วขยับ `HN_V` ใน `henview.js`
- ฟาร์ม: `bld/an_*.webp` + `_s` ขนาดเดิมทุกไฟล์
- ตัดและใส่ทั้งกรอบและสัตว์ด้วย `python3 tools/cut_new_art.py` (ครบทุกแผ่น ใส่แล้ว 1 ม.ค. · หน้าตรงของ `croc` ในแผ่น 15 วาดมาเป็นกบ เกมใช้ท่าหันข้างแทน · สีฟ้าของ board ที่ติดมาใน spacecat galaxypanda starpanda nebulapanda ถูกเปลี่ยนเป็นม่วงตอนตัด · `animals()` = ไฟล์คม 2.5 เท่าใน assets/bld)
- ขยับ `?v=` ของ `pets.webp` `frames.webp` ทุกที่
