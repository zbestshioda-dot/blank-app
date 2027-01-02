# ตัวละครทั้งเกม วาดใหม่ แบบเดิม สไตล์เดิม สีเดิม (2 ม.ค. · เจ้าของสั่งให้ Codex วาดด้วย Agent Sprite Forge)

**ทำไม:** เจ้าของอยากได้ตัวละครชุดใหม่ทั้งเกมที่คมและเนี้ยบกว่าเดิม · ภาพตอนนี้เป็นไฟล์ jpg ขอบเลอะสีพื้น เม็ดพิกเซลไม่เท่ากัน และรายละเอียดชุดแต่ละก้าวไม่ตรงกัน
**กฎหลัก:** ผู้เล่นเห็นแล้วต้องรู้ทันทีว่าเป็นชุดเดิมของตัวเอง · ห้ามออกแบบใหม่ ห้ามเปลี่ยนสี ห้ามเติมหรือตัดของ · ดีขึ้นที่เส้น เงา และความเนี้ยบเท่านั้น
**วาด:** 137 แผ่น (ชุดและคน 131 + หน้าและผม 6) ทำเป็นรอบ A ถึง H · รอบ I (ชุดเกาะ 120 แผ่น เพิ่งวาด 29 ธ.ค.) **ยังไม่ทำจนกว่าเจ้าของสั่ง**
**ไม่วาด:** ชุดเปลี่ยนสี (`hoodie_red` ฯลฯ โค้ดย้อมเอง) · ท่านั่ง ท่านอน ท่าถือของ (เกมสร้างเอง) · รูปใหญ่ตอนคุย · สัตว์เลี้ยง ปีก ออร่า

## Codex ทำอะไร
1. `git fetch origin claude/career-choice-multiplayer-game-jk4pzj` แล้วแตก branch `codex/characters` จากตรงนั้น
2. `python3 tools/ref_char.py` ได้ภาพอ้างอิงใน `tools/sheets/ref_char/<id>.png` (ไม่ต้อง commit) = ภาพตอนนี้ วางบนสีพื้นที่ต้องใช้กับแผ่นนั้นแล้ว
3. ใช้สกิล **Agent Sprite Forge** (`generate2dsprite`) วาดทีละแผ่นแบบ **แก้จากภาพอ้างอิงของแผ่นนั้น** (image edit) ห้ามวาดใหม่จากศูนย์ ใช้กล่อง 1 (ชุด) หรือกล่อง 2 (หน้า ผม) · แนบ `doctor` ที่เจ้าของผ่านแล้วเป็นแบบอย่างของลายเส้นทุกครั้ง
4. ลบสีพื้นด้วย `soft_matte` ใน `generate2dsprite/scripts/forge_matte.py` ตามสีของแผ่น: magenta `(255,0,255)` · cyan `(0,255,255)` · green `(0,255,0)` · **ไม่ใช้ขั้นตัดเฟรม จัดกลาง หรือย่อเฟรมของสกิล** เพราะทุกท่าต้องอยู่ที่เดิมบนแผ่น · ขอบต้องคม ไม่มีเงาจางรอบตัว เสื้อผ้าไม่ทะลุ
5. ย่อหรือขยายให้ได้ขนาดในตารางล่างพอดี แบบไม่เบลอ (nearest) แล้วบันทึก `tools/sheets/new/char/<id>.png` (PNG พื้นใส) **ไม่แก้ไฟล์อื่นของเกม** ห้ามทับ `tools/art_src/`
6. `python3 tools/ref_char.py check <id>` ต้องขึ้น `ok` ทุกแผ่น · ไม่ผ่าน = เลื่อนหรือวาดแผ่นนั้นใหม่ ห้ามแก้ตัวตรวจ
7. เปิดดูภาพจริงทั้ง 18 ท่าทุกแผ่น เทียบกับภาพอ้างอิง ตัวตรวจดูได้แค่ตำแหน่ง ขนาด สี และขอบ ไม่รู้ว่ากระดุมหรือกระเป๋าย้ายข้าง
8. **ทำรอบ A (4 แผ่น) ก่อน แล้วหยุดส่งให้เจ้าของดูเทียบเก่ากับใหม่** ผ่านแล้วค่อยทำ B ถึง H ทีละรอบ จบรอบ = commit และ push ไปที่ `codex/characters` เท่านั้น ห้าม push `main` · Claude ใส่เกมต่อ

## ขนาดและช่อง
| แผ่น | ขนาด | ช่อง |
|---|---|---|
| ชุดและคน | 1728 x 2304 | 3 ก้าว x 6 แถว: เดินลง, เดินขึ้น, เดินซ้าย, แล้วสามแถวเดิมแบบยกแขน |
| หน้าและผม | เท่าภาพอ้างอิง | ตามภาพอ้างอิงทุกจุด ตัวหนังสือบนแผ่น `face` ไม่ต้องวาด |
| ชุดเกาะ (รอบ I) | เท่าภาพอ้างอิง | 3 x 6 เหมือนชุด `<id>` = `island001` ถึง `island120` |

- เท้า กลางตัว และความสูงของทุกท่าต้องอยู่ที่เดิม (คลาดได้ 8 จุด) เพราะเกมวางหน้า ผม หมวก และของในมือตามตำแหน่งนี้
- หัวที่โล้นและหน้าที่ว่างในภาพอ้างอิง = **ปล่อยโล้นและว่างไว้** เกมใส่หน้าและผมของผู้เล่นเอง
- สีผิวต้องเป็นสีเดิม เกมย้อมสีผิวตามผู้เล่นจากสีนี้
- **เส้นขอบและสีผิวต้องเท่ากันทุกแผ่น** (รอบ A ยังไม่เท่ากัน: `plain` เส้นน้ำตาลแดง แต่ `doctor` `police` เกือบดำ) ใช้ `doctor` ของรอบ A เป็นมาตรฐาน: เส้นขอบ `#1A0A14` ผิว `#FECFB1` เปลี่ยนชุดแล้วหัวต้องไม่เปลี่ยนสี · ตัวที่ปิดทั้งตัวเช่น `bear` ใช้เส้นน้ำตาลเข้มได้
- ของอยู่ข้างไหน (ป้ายชื่อ กระเป๋า ดาบ กล้อง) ต้องอยู่ข้างนั้นทุกก้าว

## กล่อง 1: ชุดและคน (แนบ `ref_char/<id>.png` เป็นภาพที่จะแก้)
```
Redraw this exact sprite sheet with cleaner pixel art. Same character, same outfit, same colours, same style, same 18 poses in the same places: 3 steps x 6 rows (walk down, walk up, walk left, then the same three with both arms raised). Do not redesign, recolour, add or remove anything.
Improve only the craft: one even pixel size over the whole sheet, a crisp 1-pixel dark outline without gaps, flat shading with one highlight and one shadow tone, light from the upper left, clean folds and seams. Every detail (buttons, badges, bags, patterns, tails) is identical in all steps of a row and stays on the same side of the body.
Keep the proportions: big head, small body, feet on the same line, same height and width. Where the head is bald or the face is blank, keep it bald and blank. Skin is #FECFB1 and the outline is #1A0A14, the same on every sheet, exactly like the attached doctor sheet.
Hard edges, no blur, no glow, no shadow on the ground, no text, no labels, no grid lines. Keep the flat solid background exactly this colour, and never use it inside the character.
```

## กล่อง 2: หน้าและผม (แนบ `ref_char/<id>.png` เป็นภาพที่จะแก้)
```
Redraw this exact sheet with cleaner pixel art. Same faces or hairstyles, same order, same places, same sizes, same colours. Players have already chosen these looks, so each one must stay recognisable at once.
Improve only the craft: one even pixel size, crisp dark outline, smooth strand shapes, one highlight and one shadow tone. Hair stays neutral light grey (the game tints it) and its inner opening for the face stays empty and the same shape. Eyes, brows, mouths and cheeks keep their shape, colour and position.
Hard edges, no blur, no text, no labels. Keep the flat solid background exactly this colour, and never use it inside the drawing.
```

## รอบงาน
สีพื้น: ไม่มีอักษร = magenta `#FF00FF` · c = cyan `#00FFFF` · g = green `#00FF00`

| รอบ | แผ่น | id |
|---|---|---|
| A แบบอย่าง | 4 | `plain` g · `doctor` g · `police` g · `bear` c |
| B หน้าและผม | 6 | `face` g · `faces0` c · `faces1` c · `faces2` c · `hair` g · `hair2` g |
| C อาชีพ | 19 | `scrubs` · `chef` c · `mchef` c · `office` g · `farmer` c · `fisher` c · `merchant` c · `rider` g · `beggar` c · `detective` c · `thief` c · `bus99` g · `barista` c · `fireman` c · `captain` c · `pilot` c · `flightatt` c · `photog` c · `admin` c |
| D ลำลอง | 27 | `coat` g · `denim` g · `hiphop` c · `hoodie` c · `kstreet` c · `skater` c · `tanktop` g · `tracksuit` c · `student` g · `student_f` g · `swim` g · `surf` g · `raincoat` c · `winter` c · `pajama` g · `racer` g · `rockstar` c · `harajuku` g · `explorer` c · `scout` c · `bball` g · `idol` g · `fidol` g · `gala` c · `tuxedo` c · `wedding` g · `bride` g |
| E ไทยและเทศกาล | 27 | `thai` c · `fthai` g · `thairoyal` c · `fchakri` c · `fphasin` c · `lanna` g · `loykrathong` c · `lukthung` g · `muaythai` g · `songkran` g · `chinese` c · `qipao` c · `hanbok` g · `fhanbok` c · `autumnkim` c · `santa` g · `passdec` c · `passjan` c · `fpassjan` c · `kidstripe` g · `kinder` g · `mintkid` · `sailor` g · `ssummer` c · `sautumn` c · `swinter` c · `redcoat` c |
| F สัตว์และฮู้ด | 18 | `bearkid` g · `capyhood` c · `cathood` g · `catsuit` c · `chicken` c · `dino` c · `duckhood` c · `fbunny` c · `foxhood` c · `froghood` c · `frograin` c · `panda` c · `penghood` g · `pigpj` c · `tigerpj` c · `sharkhood` g · `sharkhood_f` g · `unihood` g |
| G แฟนตาซี | 28 | `alien` · `alien2` g · `angel` c · `astronaut` c · `cowboy` c · `cyber317` g · `darkknight` c · `devil` c · `dragonemp` c · `elf` c · `fortune` g · `kitsune` g · `knight` g · `magician` c · `maid` c · `martial` c · `pharaoh` g · `pirate` c · `reaper` g · `royalking` c · `sakurasam` c · `smilemask` g · `starmage` c · `vampire` c · `fvampire` c · `viking` g · `windgod` g · `witch` c |
| H คนในเรื่อง | 8 | `mnew` c · `ajdang` g · `jhong` g · `monk` c · `brahmin` g · `lotto` g · `hooded` c · `shamanb` c |
| I ชุดเกาะ (รอเจ้าของสั่ง) | 120 | `island001` ถึง `island120` สีพื้นดูจากที่ `ref_char.py` พิมพ์ |

**ตรวจรอบ D และ E แล้ว (2 ม.ค.):** 54 แผ่น ผ่าน 47 · แก้ 7 แผ่นก่อนเริ่มรอบ F
- **สร้างภาพต้นแบบใหม่ก่อนทุกครั้ง** (`python3 tools/ref_char.py`): ของเก่าเจาะชุดสีแดงเป็นรู (`santa` `gala` `skater` `winter` `rockstar` `fhanbok` และรอบ F ถึง H: `devil` `kitsune` `royalking` `chicken` `martial` `reaper`) ตอนนี้ภาพต้นแบบครบแล้ว
- `bride`: แถว 3 และ 6 ช่องกลาง (ยืนข้าง) ตัวสูงไปราว 25 จุด หัวชนเท้าแถวบน วาดใหม่ให้สูงและอยู่ที่เดิม
- `gala`: กระโปรงเป็นรู แถว 1 ช่อง 3, แถว 5 ช่อง 1 และ 2
- `santa`: หมวกและเสื้อแดงเป็นด่างชมพู ให้แดงเรียบเหมือนต้นแบบ ขอบเข้มเท่าแผ่นอื่น รองเท้าดำ
- `rockstar`: มุมข้าง เสื้อแดงข้างในหาย (แถว 3 และ 6)
- `redcoat` `fpassjan`: ท้ายทอยด่าง (แถว 2 และ 5) ให้เป็นเงาเรียบแบบแผ่นอื่น
- `lukthung`: เลื่อมที่เสื้อหายหมดเหลือขาวเรียบ ใส่จุดเลื่อมเทาอ่อนและขลิบทองข้างขากลับมา
- รอบ G `reaper`: ระหว่างเคียวกับตัวต้องโปร่งใส · รอบ H `hooded`: โคมไฟไม่มีวงแสงแดงรอบ

**รอบ H ระวัง:** `mnew` `ajdang` `jhong` เป็นคนที่มีหน้าของตัวเองและแจกผู้เล่นไปแล้ว หน้า หนวด ทรงผม ต้องเหมือนเดิม

## Claude ใส่เกม (หลังเจ้าของผ่านแต่ละรอบ)
- **เริ่มที่ `python3 tools/prep_char.py`** แปลงแผ่นใหม่เป็นไฟล์ที่ตัวตัดเดิมอ่านได้ และทำให้เท่ากันทุกแผ่น: สีผิว แสงวาวบนหัว (ไม่งั้นเป็นแต้มขาวใต้ผม และตาขาวหาย) สีตา (Codex วาดม่วงสว่างไป) แล้วค่อยรัน `build_newchar*.py` ตามเดิม · ลองแล้วกับรอบ A ถึง C ในเกมทดสอบ 2 ม.ค.
- `build_newchar_hair2.py`: `hair2` ใหม่ไม่มีเส้นหัวร่าง ให้หา `BANDS` กับ `anchors` จาก `hair2.jpg` เดิม แล้ววาดจากภาพใหม่ · `hair_m_spiky` ด้านหน้า ตัดปลายผมที่แก้มด้วยรูปร่างของไฟล์เดิม · `captain` มุมข้างมีเศษเส้นใต้หมวก ต้องเก็บ
- ให้ `build_newchar.py` / `compose_newchar.py` อ่าน PNG พื้นใส (ตอนนี้อ่าน jpg พื้นชมพูแดง) ใช้ขอบจากภาพแทนการเดาสี แล้วดูว่า `RED`, `CREAM`, `SKIN_AT` ยังต้องใช้ไหม
- ผมกับหน้า: `build_hairs.py`, `build_faces.py` · `lukthung` และ `swim` ของผู้หญิงมีสคริปต์ของตัวเอง ต้องรันต่อท้าย · เสื้อผ้าพี่คลื่น `klun_outfit.py` · ชุดเปลี่ยนสีย้อมใหม่จากภาพใหม่
- ดูท่านั่ง นอน หลับตา ถือของ ตาม [new_picture](new_picture.md) ข้อ 7 และ 8 · `cut_book.py` · ขยับ `CH_V` · `npm test`
- ใส่ทั้งชุดพร้อมกันหลังรอบ H ดีกว่าทยอย ไม่งั้นในเมืองจะมีสองแบบปนกัน
