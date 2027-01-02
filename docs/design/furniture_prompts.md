# ร้านเฟอร์นิเจอร์ วาดใหม่ทั้งร้าน หมุนได้ 4 ทิศทุกชิ้น (2 ม.ค. · เจ้าของสั่งให้ Codex วาดด้วย Agent Sprite Forge)

**ทำไม:** ของในร้านมาจากหลายชุด ลายเส้นไม่เท่ากัน หลายชิ้นหยาบหรือหมอง และราวครึ่งร้านหมุนไม่ได้ · เจ้าของให้วาดใหม่ทับรูปเก่าเลย ให้เป็นสไตล์เดียวกับตึกและรถชุดใหม่
**กฎหลัก:** ของชิ้นเดิม สีเดิม รูปทรงและขนาดเดิม คนที่ซื้อไปแล้วต้องจำได้ทันที (ของยังอยู่ครบ เปลี่ยนแค่ภาพ เจ้าของสั่งเอง)
**4 ทิศ = วาด 3 มุม:** หน้า · ข้าง (หน้าของชิ้นนั้นหันไปทาง**ขวา** เหมือนของที่หมุนได้อยู่แล้วในแผ่นอ้างอิง พนักเก้าอี้และหัวเตียงอยู่ซ้าย) · หลัง ทิศที่ 4 เกมพลิกภาพด้านข้างให้เอง
**ไม่วาด:** สีพื้นกับสีผนังบ้าน · ของคราฟ ของรางวัล ของประมูล (ไม่มีขายในร้าน รอบหน้า) · แปลงดินกับสปริงเกลอร์

## Codex ทำอะไร
1. `git fetch origin claude/wonderful-tesla-sk62mh` แล้วแตก branch `codex/furniture` จากตรงนั้น
2. `python3 tools/ref_furn.py` ได้ของครบใน `tools/sheets/ref_furn/` (ไม่ต้อง commit): `fu_NNN.png` = ของตอนนี้วางช่องเดียวกับแผ่นที่ต้องวาด (มุมที่ยังไม่มี = ช่องว่าง) · `fu_NNN.txt` = **คำสั่งวาดของแผ่นนั้น พร้อมใช้ คัดลอกได้เลย** · `style.png` = ตึกกับรถในเมือง ใช้ดูมุมกล้องและลายเส้น
3. ใช้สกิล **Agent Sprite Forge** (`generate2dsprite`) วาดทีละแผ่นด้วย `fu_NNN.txt` แนบ `fu_NNN.png` กับ `style.png` ทุกครั้ง และตั้งแต่แผ่นที่สองแนบแผ่น 001 ที่ผ่านแล้วเพิ่มด้วย ให้ลายมือเดียวกันทั้งร้าน
4. ลบพื้นด้วย `soft_matte` ใน `generate2dsprite/scripts/forge_matte.py` ตามสีพื้นที่เขียนใน `.txt`: magenta `(255,0,255)` · cyan `(0,255,255)` · green `(0,255,0)` ดูผลบนพื้นเขียวและพื้นขาว ต้องไม่มีขอบสีพื้น กระจกและจอไม่ทะลุ
5. บันทึกพื้นใสขนาด 1536x1152 ที่ `tools/sheets/new/fu_NNN.png` ชื่อเดียวกับแผ่นอ้างอิง **ไม่แก้ไฟล์อื่นของเกม** (ห้ามรันแล้ว commit `tools/furn_sheets.json` ใหม่ ไฟล์นี้บอกว่าช่องไหนคือของชิ้นไหน)
6. **ทำแผ่นทดลอง 3 แผ่นก่อน: `fu_001`, `fu_008`, `fu_027` แล้วหยุดส่งให้เจ้าของดู** ผ่านแล้วค่อยทำต่อทีละหมวดตามตาราง จบหมวดหนึ่ง push หนึ่งครั้ง ใส่เกมได้ทีละหมวด ไม่ต้องรอครบทั้งร้าน
7. ชิ้นไหนไม่ผ่าน "ดูก่อนรับ" วาดชิ้นนั้นใหม่ ไม่ต้องวาดทั้งแผ่น · push ไปที่ branch `codex/furniture` เท่านั้น ห้าม push `main` · Claude จะใส่เกมต่อ

## หมวดและแผ่น (ทำตามลำดับนี้)
| หมวด | แผ่น | จำนวนแผ่น | ชิ้น |
|---|---|---|---|
| นั่งเล่น | fu_001–fu_026 | 26 | 106 |
| ห้องนอน | fu_027–fu_042 | 16 | 53 |
| ครัว | fu_043–fu_056 | 14 | 59 |
| ห้องน้ำ | fu_057–fu_063 | 7 | 31 |
| บันเทิง | fu_064–fu_074 | 11 | 45 |
| ของแต่ง | fu_075–fu_090 | 16 | 76 |
| พื้นฐาน | fu_091–fu_097 | 7 | 23 |
| กั้นห้อง | fu_098–fu_126 | 29 | 57 |
| สวน | fu_127–fu_146 | 20 | 56 |

ช่องในแผ่นมี 5 แบบตามขนาดของ (ของใน 1 แผ่นใหญ่ 3 เท่าของในเกมเท่ากันทุกแผ่น เส้นจึงหนาเท่ากันทั้งร้าน) · รายการครบอยู่ใน `tools/furn_sheets.json` เป็น `แผ่น: [คอลัมน์, แถว, [ชิ้น…]]`

## คำสั่งวาด (แม่แบบ ตัวสร้างเติมช่อง `[...]` ให้ใน `fu_NNN.txt`)
```prompt
One sprite sheet of furniture for a cozy 2D pixel art Thai town game. The FIRST attached picture is the board: the pieces as they are now, each in its own cells. The SECOND attached picture shows buildings and cars of the same town: use it ONLY for the camera and the drawing style, never draw buildings or cars.
Redraw every piece fresh: the SAME piece, the SAME colours, the SAME size and proportions and recognisable details as on the board, but made by one artist, in the style of the second picture. Do not copy dull colours, blurry edges or rough pixels of the old pictures.
SHEET: 1536 x 1152, [LAYOUT] Exactly the cells of the board.
[PIECES]
[MISSING]
THREE VIEWS of every piece, the same piece turned on the floor, same size, same colours, same details:
- front: its front faces the viewer, also when the board shows the piece turned to one side (a desk lamp then points its shade at the viewer). Front and side are never the same picture.
- side: turned a quarter, its front points to the RIGHT edge of the picture (the back of a chair, the headboard of a bed and the back of a cupboard are on the LEFT), you see its side and its top. The side views already on the board show this. A deep piece (bed, sofa, bathtub, table) is as long here as it really is deep.
- back: turned half round, you see its plain back (wood panel, back of the cushions, cables of a screen) and its top.
Round pieces (plants, vases, stools, lamps) are turned too: other leaves, other folds and the handle stand on another side, never three identical pictures, but they stand and hang perfectly straight in every view, never tilted. Rugs and mats lie flat on the floor: the side view is the rug turned a quarter, the back view is the rug turned half round. Things that hang on a wall: front as usual; side = the thin edge seen from the side, hanging at the same height; back = its plain back. Walls and dividers: the side view is the same wall running away from the viewer, narrow and long; the back is its other face.
CAMERA, the same in every cell: elevated 3/4 top-down RPG view, about 35 degrees above the ground, zero yaw. The top surfaces are visible. Never turned diagonally, never isometric, vertical edges stay vertical.
Every piece stands on the same line near the bottom of its cell, like on the board, centered, at least 5 percent empty space on every side, nothing crosses into another cell. Chairs, sofas, beds, bathtubs and toilets are EMPTY: no people, no animals, the seat is clearly visible. Screens are switched off and dark unless the board shows a picture on them. Lamps are drawn without a light cone or a glow.
One even dark brown outline, two or three clear tones a colour, light from the upper left in all three views. Clean crisp pixel art, hard edges, one pixel size in the whole sheet: the three views of a piece have the same fineness and exactly the same colours.
Flat solid [KEY] background. Nothing of that colour in the pieces. Where you look through a piece (the grille of a fan, a cage, the back of a chair, a shelf) every gap shows either the pure background colour or a plain dark grey, never a tint of the background. No shadow on the floor, no floor, no room, no grid lines, no text, no letters, no numbers, no brand logos, no watermark.
```

## ดูก่อนรับ
- วางข้างแผ่นอ้างอิงแล้วบอกได้ทันทีว่าชิ้นเดียวกัน สีเดียวกัน ขนาดใกล้เดิม · อยู่ถูกช่อง ไม่มีชิ้นไหนหายหรือสลับ
- 3 มุมเป็นของชิ้นเดียวกันจริง · **มุมข้างหันหน้าไปทางขวาทุกชิ้น พนักและหัวเตียงอยู่ซ้าย** · มุมหลังไม่มีหน้าจอ ลิ้นชัก หรือที่นั่งด้านหน้าโผล่มา
- ไม่หมุนเฉียง เห็นด้านบนของทุกชิ้น ฐานอยู่เส้นเดียวกัน · ที่นั่งและเตียงว่าง เกมวางคนลงไปเอง · ไม่มีตัวหนังสือ เลข โลโก้ หรือเงาบนพื้น

## ผลแผ่นทดลอง (ตรวจ 1 ม.ค.)
มุมกล้อง ลายเส้น ขนาด ช่อง และทิศของมุมข้างถูกต้องทั้ง 3 แผ่น · แก้ 4 ชิ้นแล้วใช้ได้: `fu_001` เครื่องเล่นแผ่นเสียงมุมข้าง (พิกเซลหยาบและสีแดงกว่าอีก 2 มุม) · โคมห้อยมุมข้าง (เอียง ต้องห้อยตรง) · พัดลมมุมหน้ากับหลัง (สีเขียวของพื้นติดในซี่ตะแกรง) · `fu_027` โคมตั้งโต๊ะมุมหน้า (เหมือนมุมข้าง ต้องหันหาคนดู)

## ผลแผ่น fu_001–fu_056 (ตรวจ 1 ม.ค. · นั่งเล่น ห้องนอน ครัว 218 ชิ้น)
**ใส่เกมแล้ว 2 ม.ค. ครบ 218 ชิ้น ไม่ต้องวาดแก้:** 17 ชิ้นในตารางนี้ Claude ซ่อมภาพเองตอนตัด (`MEND` ใน `tools/cut_furniture.py`) ตารางเก็บไว้เป็นตัวอย่างสิ่งที่ต้องระวังในแผ่นต่อไป

| แผ่น | ชิ้น | แก้อะไร |
|---|---|---|
| fu_002 | f4tsd, f4pbar | มุมข้าง: ไม้แดงเกิน ใช้สีเดียวกับมุมหน้า |
| fu_009 | lsofab | ทั้ง 3 มุม: ของเดิมเป็นโซฟา 2 ที่นั่ง ไม่ใช่ 3 |
| fu_011 | f4jtab | มุมข้างกับหลัง: เบาะมีแค่ 2 ใบ (ซ้ายกับขวาของโต๊ะ มุมข้าง = ใกล้กับไกล) โต๊ะใหญ่เท่ามุมหน้า |
| fu_017 | lconsole | มุมข้าง: เป็นโต๊ะคอนโซลเตี้ย สูงเท่ามุมหน้า ไม่มีพนัก ตอนนี้เหมือนเก้าอี้ |
| fu_021 | f4vgls, f4vsid | มุมข้าง: ไม้แดงเกิน ใช้สีเดียวกับมุมหน้า |
| fu_024 | g4qcrt | มุมข้าง: ไม้แดงเกิน ผ้าใบใช้ลายแดงครีมเหมือนมุมหน้า |
| fu_026 | lsofa | มุมข้าง: เล็กไป ให้สูงเท่ามุมหน้า |
| fu_026 | f4ppia | มุมหลัง: หันเฉียงอยู่ ให้เห็นหลังตรงๆ ฝาเปิดพลิกซ้ายขวาจากมุมหน้า ขาอยู่เส้นเดียวกัน |
| fu_036 | f4wor | มุมหลัง: ไม้แดงเกิน ใช้สีส้มเหมือนมุมหน้า |
| fu_038 | luxvanity | มุมหลัง: เอาเก้าอี้ออก (เก้าอี้อยู่ด้านหน้าโต๊ะ มองจากหลังไม่เห็น) |
| fu_045 | g4kcrt | มุมข้าง: กลายเป็นรถเข็นคนละคัน ให้เป็นคันเดิม หน้าไม้สีอ่อน ตัวไม้แดงเข้ม |
| fu_047 | g4kcof | มุมหลัง: ตู้เป็นส้ม ให้เป็นแดงเหมือนมุมหน้า |
| fu_049 | kcounter | มุมข้าง: ตู้สีขาวเทาเหมือนมุมหน้า ของบนโต๊ะเป็นเขียงกับผลไม้กองเดิม ไม่ใช่ชาม สูงเท่ามุมหน้า |
| fu_051 | g4kmarb | มุมหลัง: ตู้เป็นน้ำตาล ให้เป็นสีครีม |
| fu_052 | g4qtab | มุมหลัง: เอากระเป๋าออก ป้ายเมนูวางบนโต๊ะ ไม่ลอยพ้นขอบ |

**บทเรียนสำหรับแผ่นที่เหลือ:** ไม้ของ 3 มุมต้องสีเดียวกัน (ผิดบ่อยสุด) · นับชิ้นส่วนให้เท่ากันทุกมุม · มุมข้างกับหลังสูงเท่ามุมหน้า · ตู้ทึบมุมหลัง = สีเดิมของตู้
**Claude ทำเองตอนใส่เกม ไม่ต้องวาดใหม่:** พรม 6 ผืนมุมข้าง = หมุนมุมหน้า 90 องศา (lrugrd lruggr lrugor f4urr f4urg f4uro) · xmirror มุมข้าง = พลิกซ้ายขวา · มุมหลังที่กว้างกว่ามุมหน้า (โซฟา f4s* lsofab lsofa, โต๊ะ g4dlap g4dwrk, g4qbth) = ย่อให้กว้างเท่ากัน

## ผลแผ่น fu_057–fu_090 (ตรวจ 1 ม.ค. · ห้องน้ำ บันเทิง ของแต่ง 152 ชิ้น)
**ใส่เกมแล้วครบ 152 ชิ้น ไม่ต้องวาดแก้** · Claude ซ่อมภาพเองตอนตัด (`MEND`) สิ่งที่แผ่นต่อไปควรระวัง:
- **มุมหลังวาดเป็นมุมข้าง:** f4wdsk g4nflo · **มุมข้างเป็นภาพหน้าซ้ำ:** rtub g4bclw g4wirn · **มุมข้างหันซ้าย:** g4xcab daysink g4ssnk gbean f4dlam
- **สีคนละสีกับมุมหน้า:** g4wdry g4xtwl g4xcrt f4dglo g4sarc h4warc xmushroom xpatio · **ขนาดไม่เท่ามุมหน้า:** f4wcau f4tsnes g4pcla · **พื้นชมพูค้างหลังกระจก:** g4bsho

## ผลแผ่น fu_091–fu_146 (ตรวจ 2 ม.ค. · พื้นฐาน ผนัง ฉากกั้น ของสวน 136 ชิ้น)
**ใส่เกมแล้วครบ 136 ชิ้น = ครบทั้ง 146 แผ่น ไม่ต้องวาดแก้** · Claude ทำเองตอนตัด: ผนัง ฉากกั้น รั้วมุมข้างยืดให้ยาวเท่าของจริงบนพื้น (รั้วทำจากซี่เดียวเรียงต่อกัน) · มุมผนัง 2 ชิ้นหมุนเป็นมุมห้องได้ครบ 4 มุม · สีชมพูของผนังทุกชิ้นให้ตรงกัน · พรม rugb หมุน 90 องศา
ของสวนที่ตั้งอยู่ในเมืองด้วย (ต้นไม้ เสาไฟ น้ำพุ รั้ว) ใช้มุมหน้าเดิม เพิ่มมุมข้างกับหลังให้สีตรงกัน เพราะมีภาพตามฤดูอยู่แล้ว

## ตอนใส่เกม (Claude)
- **ทำแบบนี้ (ใช้ได้แล้ว):** เอาแผ่นใหม่ลง `tools/sheets/new/` → `python3 tools/cut_furniture.py look x.png` ดูชิ้นที่ซ่อม → `python3 tools/cut_furniture.py 91 97` (เฉพาะแผ่นใหม่) → เพิ่มคีย์ที่พิมพ์ออกมาใน `TURN_NEW` (server/furnrot.js) → บวก `FURN_V` กับตัวท้าย `atlas.json?v=` ใน atlaspics.js → `node server/furnrot.test.js`
- ตัดตาม `tools/furn_sheets.json` เป็น `assets/bld/<sprite>.webp` 3 เท่า สเกลเดียวต่อชิ้น (ความกว้างหน้าเท่าเดิม) ขนาดใหม่เก็บใน atlas.json แบบเดียวกับ `veh` · รูปใหม่ของมุมข้างกับหลังชื่อ `<sprite>_s` `_b`
- `server/data_furniture.js`: ใส่ `rot: [หน้า, ข้าง, หลัง]` ให้ทุกชิ้น (`furnView` ใน interiors.js พลิกทิศที่ 4 เอง) · ค่าหมุนที่ผู้เล่นเก็บไว้ (`pos[3]`) เดิม 1 = พลิกซ้ายขวา ของเก่าที่เคยพลิกไว้ต้องไม่กลายเป็นหันข้างเอง ต้องคิดทางย้ายค่าก่อน และรัน `tools/savekeys.test.js`
- ผนัง `pw_*`: หมุนแล้วใช้กติกากั้นทางของผนังแนวตั้ง (`vwall`) · ของแขวนผนังยังแขวนได้ที่เดิม
- จูนท่านั่ง ท่านอน จอทีวีที่ขยับ ไฟโคม และจุดกดของแต่ละชิ้นกับมุมใหม่ · รูปชุดเดียวกันบางชิ้นใช้ในร้านค้าและห้องอื่นของเมือง ต้องเปิดดูด้วย
