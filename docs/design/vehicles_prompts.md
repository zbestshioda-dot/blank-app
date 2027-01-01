# ยานพาหนะทั้ง 47 คัน วาดใหม่ มุม 3/4 จากด้านบน พร้อมแผนที่ชิ้นส่วนไว้แต่งรถ (1 ม.ค. · เจ้าของสั่งให้ Codex วาดด้วย Agent Sprite Forge)

**ทำไม:** รถตอนนี้เห็นแค่ด้านข้างแบนๆ ไม่เข้ากับตึกที่มองจากด้านบน · เจ้าของอยากต่อยอดเป็นทำสี เปลี่ยนล้อ สีเบรก เปลี่ยนกระจก และแต่งส่วนอื่นในอนาคต
**กฎหลัก:** สีและรูปร่างใกล้เคียงเดิม คนที่ซื้อไปแล้วต้องจำรถตัวเองได้ทันที · มุมกล้องเดียวกับตึกในเมือง · ทุกคันดูเป็นชุดเดียวกัน
**วาด:** รถที่ขาย รถของนายก รถตำรวจ และของแอดมิน (เฮลิคอปเตอร์ 2 ลำ, UFO) รวม 47 คัน คันละ 3 มุม = 16 แผ่น + แผนที่ชิ้นส่วนอีก 13 แผ่น
**ไม่วาด:** รถของเมืองที่วิ่งเองบนถนน (`v_*`) · แสงออร่ารอบรถ · คนขับ · ล้อและของแต่งแบบอื่น (สั่งรอบหน้า หลังรถชุดนี้ผ่าน)

## Codex ทำอะไร
1. `git fetch origin claude/wonderful-tesla-sk62mh` แล้วแตก branch `codex/vehicles` จากตรงนั้น
2. `python3 tools/ref_veh.py` ได้ภาพอ้างอิงใน `tools/sheets/ref_veh/` (ไม่ต้อง commit): `veh_01…16.png` = รถตอนนี้ วางช่องเดียวกับแผ่นที่ต้องวาด · `style.png` = ตึกในเมือง ใช้ดูมุมกล้องและลายเส้น
3. ใช้สกิล **Agent Sprite Forge** (`generate2dsprite`) วาดทีละแผ่นด้วยกล่อง A แนบภาพอ้างอิงของแผ่นนั้นกับ `style.png` ทุกครั้ง
4. แผ่น 01–12 และ 16: วาดแผนที่ชิ้นส่วนด้วยกล่อง B โดย **แก้จากภาพที่เสร็จแล้วของแผ่นเดียวกัน** (image edit) ห้ามวาดใหม่จากศูนย์ เส้นต้องทับกันพอดี
5. ลบพื้นของแผ่นรถด้วย `soft_matte` ใน `generate2dsprite/scripts/forge_matte.py` ตามสีของแผ่น: magenta `(255,0,255)` · cyan `(0,255,255)` · green `(0,255,0)` ตรวจว่ากระจกและไฟไม่ทะลุ ไม่มีขอบสีพื้น · แผ่นแผนที่ไม่ต้องลบพื้น (พื้นขาว)
6. บันทึก `tools/sheets/new/veh_01.png` … `veh_16.png` (พื้นใส) และ `veh_01_parts.png` … (ขนาดเท่าแผ่นรถของมันทุกจุด) **ไม่แก้ไฟล์อื่นของเกม**
7. **ทำแผ่น 01 กับ `veh_01_parts` ก่อน แล้วหยุดส่งให้เจ้าของดู** ผ่านแล้วค่อยทำที่เหลือ ใช้แผ่น 01 เป็นแบบอย่างของลายเส้นและมุม · commit และ push ไปที่ branch `codex/vehicles` เท่านั้น ห้าม push `main` · Claude จะใส่เกมต่อ

## แผ่นและช่อง (3 x 3 ช่อง อย่างน้อย 1536x1152)
แถวละ 1 คัน · ช่อง 1 ด้านข้าง หัวรถไปทางซ้าย · ช่อง 2 ด้านหน้า · ช่อง 3 ด้านหลัง

| แผ่น | สีพื้น | แถว 1 | แถว 2 | แถว 3 |
|---|---|---|---|---|
| 01 | magenta | `sedan` รถเก๋งซีดาน | `cafe` คาเฟ่เรเซอร์ | `tuktuk` ตุ๊กตุ๊ก |
| 02 | cyan | `mini` มินิคูเปอร์ | `samlor` สามล้อถีบ | `suv` SUV ออฟโรด |
| 03 | cyan | `van` รถตู้ | `songthaew` รถสองแถวแดง | `foodtruck` ฟู้ดทรัค |
| 04 | cyan | `taxi` แท็กซี่ | `kei` รถจิ๋วชมพู | `sports` ซูเปอร์คาร์เปิดประทุน |
| 05 | magenta | `police` รถสายตรวจ | `golf` รถกอล์ฟ | `pickup` กระบะ |
| 06 | cyan | `lambo` ซูเปอร์คาร์แดงเพลิง | `mclaren` ไฮเปอร์คาร์ส้มสายฟ้า | `spider` สไปเดอร์ขาวทองคำ |
| 07 | magenta | `porsche` คลาสสิกเงินยวง | `jag` คลาสสิกเขียวมรกต | `limo` ลีมูซีนดำ |
| 08 | cyan | `mlimo` ลิมูซีนนายกเมือง | `phantom` แฟนธอมดำ | `saleng` ซาเล้งพ่วงข้าง |
| 09 | magenta | `cub` มอเตอร์ไซค์คับ | `vespa` เวสป้าวินเทจ | `bicycle` จักรยานตะกร้า |
| 10 | cyan | `delivery` มอไซค์ส่งอาหาร | `dirt` วิบากออฟโรด | `sport` บิ๊กไบค์สปอร์ต |
| 11 | magenta | `escoot` สกู๊ตเตอร์ไฟฟ้า | `cruiser` ครุยเซอร์ฮาร์เลย์ | `etaen` รถอีแต๋น |
| 12 | cyan | `atv` ATV ออฟโรด | `sleigh` รถเลื่อนซานต้า | `mduck` เป็ดเหลืองยักษ์ใส่มงกุฎ |
| 13 | magenta | `mbroom` ไม้กวาดเวทมนตร์ | `mstaff` กระบองทองหงอคง | `mhover` โฮเวอร์บอร์ดนีออน |
| 14 | cyan | `mcarpet` พรมวิเศษลอยฟ้า | `mlotus` ดอกบัวทองลอยฟ้า | `mcloud` ก้อนเมฆสีทอง |
| 15 | green | `msaucer` จานบิน UFO จิ๋ว | `ufo` ยาน UFO | `msword` กระบี่บินเซียน |
| 16 | magenta | `heli` เฮลิคอปเตอร์ส่วนตัว | `heli2` เฮลิคอปเตอร์ VIP น้ำเงิน | - |

`-` = ปล่อยว่าง มีแต่สีพื้น

## กล่อง A: ภาพรถ → `veh_NN.png`
ใส่ `[KEY]` = สีพื้นของแผ่น และ `[RIDES]` = ชื่อกับหน้าตาของรถ 3 แถว จากรายการท้ายไฟล์
```
One sprite sheet of rides for a cozy 2D pixel art Thai town game. The FIRST attached picture is the board: the rides as they are now, seen flat. The SECOND attached picture shows buildings of the same town: use it ONLY for the camera and the drawing style, never draw buildings.
Redraw every ride fresh: the SAME ride, the SAME colours, the SAME proportions and recognisable details, but seen by the camera of the buildings.
SHEET: 3 columns x 3 rows, equal cells, exactly the layout of the board. One ride a row, top to bottom: [RIDES]. Column 1: side view, the nose points LEFT. Column 2: front view, driving toward the viewer. Column 3: rear view, driving away.
CAMERA, the same in every cell: elevated 3/4 top-down RPG view, about 35 degrees above the ground, zero yaw. Never turned diagonally, never isometric. Side view: the whole side AND the top surfaces above it (roof, hood, trunk, seats). Front view: the front face, above it the hood, the windscreen and the roof. Rear view: the rear face, above it the trunk or bed, the rear window and the roof. Front and rear views are symmetrical.
MADE OF CLEAR PARTS, because players will change them later: body panels, wheel rims, tyres, brakes, windows, lamps, bumpers, mirrors and seats are separate closed shapes, each with its own dark outline, and no colour runs from one part into the next. The body paint is one plain colour with two or three tones, no dirt, no reflections of other things. In the side view both wheels are fully visible true circles of the same size, with a plain simple rim. Every wheel of every motor vehicle shows a grey brake disc and one small RED brake caliper on it: on cars it is clearly visible through the gaps between the spokes, on both wheels. Windows are closed shapes of flat blue-grey glass with one soft light streak, never see-through.
The ride has the same size, colours and details in its three views, the wheels stand on the same line in a row. At least 6 percent empty space on every side, nothing crosses into another cell. No driver, no passengers.
One even dark brown outline, clear tones, light from the upper left. Clean crisp pixel art, hard edges, one pixel size in the whole sheet.
Flat solid [KEY] background. Nothing of that colour in the rides. No shadow on the ground, no road, no grid lines, no text, no letters, no numbers, no brand logos, no watermark. Number plates are blank.
```

## กล่อง B: แผนที่ชิ้นส่วน → `veh_NN_parts.png` (แผ่น 01–12 และ 16)
แนบ `veh_NN.png` ที่เสร็จแล้ว แล้วสั่งแก้ภาพนั้น
```
Edit the attached sprite sheet into a flat parts map. Keep every outline, every shape, every size and every position EXACTLY where it is, so that both pictures lie on top of each other pixel for pixel. Only replace the colours: fill each part completely with ONE flat pure colour, no shading, no light, no gradient, no texture.
Main body paint: red #FF0000. Second body colour (stripe, two-tone half, coloured roof or canopy): orange #FF8000. Wheel rims: green #00FF00. Tyres: dark green #006000. Only the small brake calipers: blue #0000FF (the brake disc behind them is grey #808080). Window glass and windscreens: cyan #00FFFF. Front lamps: yellow #FFFF00. Rear lamps and turn signals: violet #8000FF. Seats and baskets: brown #804000. Grille, chrome, engine and pipes: grey #808080. Mirrors, door handles and bumpers that have the colour of the body belong to the body: red. Number plates: pink #FF80C0.
Everything else of the ride and all outlines: black #000000. The background: white #FFFFFF. A part a ride does not have is simply missing. Hard edges, no blending between colours, no text, no letters.
```

## หน้าตาของแต่ละคัน (ใส่ใน `[RIDES]`)
- sedan: blue four-door sedan
- cafe: dark green cafe racer motorcycle, brown seat, chrome engine and pipes
- tuktuk: Thai tuk-tuk, blue body, yellow roof, open sides, three wheels
- mini: small red hatchback, rounded roof
- samlor: Thai pedal tricycle, black bicycle frame in front, red passenger seat with a red folding hood behind, big spoked wheels
- suv: dark grey off-road SUV, black bumpers, roof rails, spare wheel at the back
- van: silver passenger van, long side windows
- songthaew: red Thai songthaew pickup bus, roof rack, open rear cabin with benches and a back step
- foodtruck: pale yellow food truck, serving window with a red and white awning on the side
- taxi: Thai taxi, pink upper half, green lower half, small taxi lamp on the roof, no letters
- kei: tiny white car with pink stripes, very short nose
- sports: red open-top roadster, low windscreen, black seats
- police: blue and white patrol car, red and blue light bar on the roof, a plain shield without letters on the door
- golf: white four-seat golf cart, red and white striped canopy, tan seats, open sides
- pickup: green pickup truck, open bed
- lambo: low red supercar, wedge shape
- mclaren: low orange hypercar, round flowing shape
- spider: low ivory supercar with a black stripe along the middle, blue-grey wheels
- porsche: silver classic coupe, round headlights
- jag: dark green classic luxury car, big chrome grille, long hood
- limo: black luxury limousine, big chrome grille
- mlimo: long black town mayor's limousine, gold trim, gold grille, two small gold flags on the front fenders
- phantom: matte black angular supercar, dark violet shine, thin violet lamps
- saleng: dark red small motorcycle with a wooden sidecar tray
- cub: cream and black small step-through motorcycle, basket in front
- vespa: mint green vintage scooter, round lamp, mirrors
- bicycle: mint green city bicycle, brown basket, brown seat
- delivery: red scooter with a big red delivery box at the back
- dirt: orange off-road motorcycle, tall, knobbly tyres
- sport: red and white sport motorcycle with a full fairing
- escoot: black electric kick scooter, standing deck
- cruiser: dark blue cruiser motorcycle, high handlebar, chrome engine
- etaen: Thai farm truck, open front engine, teal and blue cab without doors, wooden slatted bed
- atv: orange four-wheel ATV, big knobbly tyres
- sleigh: red and gold Santa sleigh, presents in the side view; from the front and behind a red seat with gold posts and NO rider, the sack of presents behind
- mduck: giant yellow rubber duck, gold crown, red saddle
- mbroom: magic straw broom, red ribbon, hanging lantern
- mstaff: red and gold magic staff with dragon carving
- mhover: dark blue hover board, handle, glowing light-blue jets
- mcarpet: red flying carpet, gold patterns, four gold tassels
- mlotus: big coral pink lotus flower with a yellow heart on a green leaf
- mcloud: cream golden swirling cloud
- msaucer: small silver flying saucer, violet glass dome, one grey seat inside, yellow lamps
- ufo: bigger silver UFO, violet glass dome with a grey seat, lights round the rim, WITHOUT any light beam under it
- msword: light-blue magic sword, gold hilt, gold tassels
- heli: yellow private helicopter, round glass nose
- heli2: dark blue VIP helicopter, white belly, orange-red stripe

## ดูก่อนรับ
- วางข้างภาพอ้างอิงแล้วบอกได้ทันทีว่าคันเดียวกัน สีเดียวกัน · เห็นหลังคาและฝากระโปรงจากด้านบนทุกมุม รถไม่หมุนเฉียง
- ด้านข้างหันซ้ายทุกคัน ล้อกลมเต็มวงไม่โดนบัง สองล้อเท่ากัน · 3 มุมเป็นคันเดียวกัน ล้ออยู่เส้นเดียวกัน
- รถเปิดโล่ง (ตุ๊กตุ๊ก สามล้อถีบ รถกอล์ฟ อีแต๋น ซูเปอร์คาร์เปิดประทุน) และจานบิน: ที่นั่งต้องว่างและมองเห็น เกมวางคนขับลงไปเอง
- วางแผนที่ทับภาพรถแล้วขอบตรงกัน สีในแผนที่มีแค่สีที่กำหนด · ไม่มีตัวหนังสือ เลข หรือโลโก้ยี่ห้อ

## ตอนใส่เกม (Claude)
- ลองกับแผ่น 01 แล้ว (1 ม.ค.): แผนที่ทับภาพพอดีทุกจุด ทำสีตัวถัง หลังคา ล้อ คาลิเปอร์ กระจก เบาะได้ · วิธี: จุดที่เป็นเส้นดำในแผนที่ใช้สีของส่วนที่ใกล้ที่สุด · สีใหม่ x (ความสว่างของจุด / ค่ากลางของส่วนนั้นในรถคันเดียวกัน) · เก็บจุดที่เหลือสีเดิมตามเส้นและกระจกมองข้างด้วยการดูเฉดสีเดียวกับตัวถัง · แผ่น 01 จานเบรกเป็นสีน้ำเงินด้วย ให้ลงสีเฉพาะจุดที่สีสด (คาลิเปอร์)
- ตัดเป็น `assets/bld/w_<key>_{s,f,b}.webp` 3 เท่า แล้วขยับ `VEH_V` (atlaspics.js) · เกมวาดตามช่องใน atlas.json สัดส่วนใหม่สูงขึ้นเพราะเห็นหลังคา ต้องแก้ช่องหรือวิธีวัดขนาดให้ความยาวรถเท่าเดิม แล้วจูน `VEH_SCALE` `SEAT_IN` ท่าขี่ และที่นั่งสัตว์ใน vehicles.js
- แผนที่: ขอบอาจเคลื่อนนิดหน่อย ให้แบ่งภาพรถเป็นพื้นที่ตามเส้นขอบ แล้วให้แต่ละพื้นที่ใช้สีที่เจอมากที่สุดในแผนที่ เก็บเป็นไฟล์เล็ก `w_<key>_{s,f,b}_p.webp` โหลดเฉพาะตอนรถคันนั้นแต่งไว้
- `carpaint.js` เปลี่ยนจากเดาสีตัวถังเป็นอ่านแผนที่ (`CP_MODE` หายไป) สีที่ผู้เล่นทำไว้ใน `a.vpaint` ต้องยังใช้ได้ · ต่อไปเพิ่มสีล้อ สีเบรก ฟิล์มกระจก ด้วยแผนที่เดียวกัน · ล้อแบบใหม่ = หาวงล้อจากสีเขียวแล้ววางทับ
- ไฟส่องใต้ UFO ต้องวาดในเกม (ภาพใหม่ไม่มี) · ภาพรถในร้าน อู่ โปรไฟล์ และเรื่องของฉันใช้ชื่อเดิม ต้องเช็คว่าไม่ถูกบีบ
