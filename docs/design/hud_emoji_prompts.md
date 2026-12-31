# ไอคอนทั้งหมดบน HUD และอีโมจิในเกม (1 ม.ค. · เจ้าของสั่งให้ Codex วาดด้วย Agent Sprite Forge)

**ทำไม:** ไอคอนของเกมมาจากหลายชุด ชุด 100 อันที่เจ้าของทำ (31 ธ.ค.: กล้อง กล่องของขวัญ กระดิ่ง หีบ หน้ายิ้ม) สดและคม แต่ที่เหลือยังหมอง ขอบบาง หรือพิกเซลหยาบ พอมาอยู่บรรทัดเดียวกันจึงไม่เข้ากัน
**วาด:** ไอคอน HUD 36 อัน + อีโมจิ 180 อันที่เกมใช้บ่อย = 6 แผ่น แผ่นละ 36
**ไม่วาด:** 100 อันของเจ้าของ (รวมหน้าอีโมจิท่าทาง 24 หน้า) เพราะเป็นแบบที่ให้อันอื่นตาม · กรอบ ปุ่มกากบาท ปุ่มพับ และแถบไม้ของ HUD (เจ้าของไม่เอาธีม HUD ใหม่) · รูปสัตว์เลี้ยง ปลา ของกิน และเฟอร์นิเจอร์จริงในเกม
**คู่กับ** `docs/design/profile_icons_prompts.md` (โปรไฟล์ ไรเดอร์ กาชา ของสวน) ลายมือเดียวกัน

## Codex ทำอะไร
1. ใช้สกิล **Agent Sprite Forge** (`generate2dsprite`) วาด 6 แผ่นตามกล่องข้างล่าง เริ่ม `hud_a` ก่อน แล้วแนบ `hud_a` ที่เสร็จแล้วเพิ่มในแผ่นอื่นให้ลายมือเดียวกัน
2. ลบพื้นด้วย `soft_matte` ใน `generate2dsprite/scripts/forge_matte.py`: `emo_c` `emo_d` `key=(0,255,255)` แผ่นอื่น `key=(255,0,255)` ดูผลบนพื้นครีมและพื้นน้ำตาลเข้ม ต้องไม่มีขอบฟ้าหรือชมพู
3. ช่องไหนไม่ผ่าน "ดูก่อนรับ" วาดช่องนั้นใหม่ ไม่ต้องวาดทั้งแผ่น
4. บันทึกพื้นใส อย่างน้อย 1254x1254: `tools/sheets/hud_a.png` `emo_a.png` `emo_b.png` `emo_c.png` `emo_d.png` `emo_e.png` **ไม่แก้ไฟล์อื่นของเกม**
5. commit ไฟล์ภาพ แล้ว push ไปที่ branch `codex/icons` เท่านั้น ห้าม push `main` · เสร็จแผ่นไหน push แผ่นนั้นได้เลย · Claude จะใส่เกมต่อ

## 1. HUD → `hud_a.png` · แนบ `tools/sheets/ref_hud_a.png`
```
One icon sheet for a cozy 2D pixel art Thai town game: the small pictures of the game screen: money, energy, bag, phone, buttons.
The attached board: the TOP ROW is the STYLE to match exactly: bright warm colours, chunky rounded shapes, one dark brown-purple outline of the same thickness all round, a small white shine, light from the top left, the same pixel size. The numbered pictures below are the OLD ones from several different artists: use them only for the cell number and the rough subject. Where the text below names another subject, the text wins. All icons must look drawn by one artist, the one of the top row.
SHEET: square picture, 6 columns x 6 rows, 36 equal cells, left to right, top to bottom, same numbers as on the board. One icon per cell, centered, fully visible, filling about 80 percent of the cell, all icons about equally big and heavy. Nothing crosses into another cell. No grid lines, no cell numbers.
1 a thick shiny gold coin with a rice-leaf mark on it.
2 one tall cut crystal, bright royal blue with light facets.
3 a fat yellow lightning bolt.
4 a white bowl heaped with rice, two chopsticks.
5 a glossy red heart with one white shine.
6 a plump gold star with a slightly raised edge.
7 a warm brown backpack with a front pocket and gold buckle.
8 a smartphone seen from the front, dark frame, bright royal blue screen with two white app squares.
9 a brown leather briefcase with a gold lock.
10 a closed red story book with a gold clasp and bookmark.
11 a wooden bus stop sign on a post with a small bus shape on it.
12 an open book with cream pages and a red bookmark.
13 an open book with a small camp fire rising from its pages.
14 a rolled out newspaper, grey lines only, one small picture block.
15 a Thai krathong: green banana-leaf petals, yellow and orange flowers, one lit candle.
16 an old Thai town bus from the front, red and cream.
17 a cream and red motorbike taxi scooter seen from the side, facing right, no rider.
18 two happy round children faces side by side, a green plus sign in the corner.
19 the round face of an orange cat, happy closed eyes.
20 a wooden wardrobe, one door open, two shirts inside.
21 a brown money sack tied with rope, three gold coins in front.
22 a thin yellow crescent moon with one small star, no face.
23 one simple cartoon eye, brown iris, thick upper lid, no realistic skin.
24 a chunky grey steel gear with a round hole.
25 a grey metal trash can with its lid.
26 a round red ladybug with black dots seen from above.
27 a friendly green alien face with big black eyes.
28 a pointing hand with one finger up, warm skin, white cuff, a small yellow tap ring.
29 a gold crown with three red stones.
30 a garden hoe, steel blade, wooden handle, lying diagonal.
31 a green metal watering can.
32 a red scooter seen from the side, facing left, no rider.
33 a small red sofa with two cushions.
34 a yellow crescent moon with closed sleepy eyes and two small Z letters (allowed).
35 a pair of white wings with gold tips.
36 three thick cream dots in a row, dark outline, nothing behind them.
Clean crisp pixel art, hard edges, one pixel size in all cells. Each icon must be clear at 20 pixels wide: one big thing, at most two parts, thick shapes, no thin lines, no tiny clutter.
Flat solid magenta #FF00FF background in every cell. Nothing pink, purple-pink or magenta in the icons. No shadow on the ground, no frame or tile behind the icon, no text, no letters or numbers except where the list allows one, no whole people, no watermark.
```

## 2. เครื่องหมายและอากาศ → `emo_a.png` · แนบ `tools/sheets/ref_emo_a.png` + `hud_a.png`
```
One icon sheet for a cozy 2D pixel art Thai town game: signs, marks and weather.
The attached board: the TOP ROW is the STYLE to match exactly: bright warm colours, chunky rounded shapes, one dark brown-purple outline of the same thickness all round, a small white shine, light from the top left, the same pixel size. The numbered pictures below are the OLD ones from several different artists: use them only for the cell number and the rough subject. Where the text below names another subject, the text wins. All icons must look drawn by one artist, the one of the top row.
SHEET: square picture, 6 columns x 6 rows, 36 equal cells, left to right, top to bottom, same numbers as on the board. One icon per cell, centered, fully visible, filling about 80 percent of the cell, all icons about equally big and heavy. Nothing crosses into another cell. No grid lines, no cell numbers.
1 a plump gold star.
2 a gold crown with red stones.
3 a round white wall clock with dark hands.
4 a wooden hourglass with yellow sand.
5 a white calendar page with a red top and grey squares, no numbers.
6 three Z letters going up, royal blue (this is the only letter allowed).
7 a grey loudspeaker cone with two sound waves.
8 a pair of violet music notes.
9 a fat green check mark.
10 a fat red cross.
11 a fat green plus sign.
12 a fat red minus sign.
13 a fat arrow pointing up, royal blue.
14 three green arrows in a recycling triangle.
15 a round royal blue button with a white letter i (allowed).
16 a fat yellow question mark with dark outline.
17 a yellow warning triangle with a dark exclamation mark.
18 a red siren light on a dark base, two light rays.
19 a folded paper map with a red dotted path.
20 a red telephone handset with two sound waves.
21 a red round stop sign with a white bar.
22 four signal bars growing, green.
23 a simple round-headed person bust, orange shirt, no face.
24 two simple busts side by side, orange and green shirt, no faces.
25 a fat red exclamation mark.
26 a flame, red outside and yellow inside.
27 a party popper cone with coloured confetti.
28 a red heart broken in two by a zigzag crack.
29 one big royal blue water drop with a shine.
30 one puffy white cloud with a soft grey underside.
31 a grey storm cloud with a yellow lightning bolt.
32 a short thick rainbow standing on two small clouds, no pink band.
33 three growing bars with a green arrow going up.
34 three shrinking bars with a red arrow going down.
35 a royal blue shield with a gold rim.
36 a red and white target with an arrow in the middle.
Clean crisp pixel art, hard edges, one pixel size in all cells. Each icon must be clear at 20 pixels wide: one big thing, at most two parts, thick shapes, no thin lines, no tiny clutter.
Flat solid magenta #FF00FF background in every cell. Nothing pink, purple-pink or magenta in the icons. No shadow on the ground, no frame or tile behind the icon, no text, no letters or numbers except where the list allows one, no whole people, no watermark.
```

## 3. เอกสาร เงิน ตึก รถ → `emo_b.png` · แนบ `tools/sheets/ref_emo_b.png` + `hud_a.png`
```
One icon sheet for a cozy 2D pixel art Thai town game: papers, money, houses and vehicles.
The attached board: the TOP ROW is the STYLE to match exactly: bright warm colours, chunky rounded shapes, one dark brown-purple outline of the same thickness all round, a small white shine, light from the top left, the same pixel size. The numbered pictures below are the OLD ones from several different artists: use them only for the cell number and the rough subject. Where the text below names another subject, the text wins. All icons must look drawn by one artist, the one of the top row.
SHEET: square picture, 6 columns x 6 rows, 36 equal cells, left to right, top to bottom, same numbers as on the board. One icon per cell, centered, fully visible, filling about 80 percent of the cell, all icons about equally big and heavy. Nothing crosses into another cell. No grid lines, no cell numbers.
1 an identity card with a little bust and grey lines.
2 a white paper receipt with a zigzag end and grey lines.
3 a royal blue bank card with a gold chip.
4 a bundle of green bank notes with a paper band.
5 a bank building with columns and a triangle roof, gold coin mark.
6 a gold trophy cup with two handles.
7 a gold medal on a red ribbon with a big number 1 (number allowed).
8 a silver medal on a blue ribbon with a big number 2 (number allowed).
9 a bronze medal on a green ribbon with a big number 3 (number allowed).
10 a wooden clipboard with paper and three green ticks.
11 a small cream house with a red roof.
12 a Thai wooden house with a red roof and one green tree.
13 a small convenience store with an orange and green awning, no words.
14 a white hospital building with a red cross.
15 one tall office tower with yellow windows.
16 a city skyline of three towers of different height.
17 a Thai temple with a stepped red and gold roof.
18 a white wedding chapel with a red roof and a heart window.
19 a white ambulance with a red cross, seen from the side.
20 a red car seen from the side.
21 an orange helicopter seen from the side.
22 an orange and white traffic cone.
23 a brown wooden door with a gold knob.
24 two crossed beige bandages.
25 a red and white capsule pill.
26 a round leafy green tree.
27 one big curling royal blue wave with white foam.
28 a tiny sand island with one palm tree.
29 a wooden ladder.
30 a grey lift with its two doors half open, yellow light inside.
31 a red petrol pump with a hose.
32 a yellow building crane with a hook.
33 a hammer, steel head, wooden handle.
34 a royal blue floppy disk.
35 a black graduation cap with a gold tassel.
36 a red metal tool box.
Clean crisp pixel art, hard edges, one pixel size in all cells. Each icon must be clear at 20 pixels wide: one big thing, at most two parts, thick shapes, no thin lines, no tiny clutter.
Flat solid magenta #FF00FF background in every cell. Nothing pink, purple-pink or magenta in the icons. No shadow on the ground, no frame or tile behind the icon, no text, no letters or numbers except where the list allows one, no whole people, no watermark.
```

## 4. ของกินและต้นไม้ → `emo_c.png` · แนบ `tools/sheets/ref_emo_c.png` + `hud_a.png`
```
One icon sheet for a cozy 2D pixel art Thai town game: food and plants.
The attached board: the TOP ROW is the STYLE to match exactly: bright warm colours, chunky rounded shapes, one dark brown-purple outline of the same thickness all round, a small white shine, light from the top left, the same pixel size. The numbered pictures below are the OLD ones from several different artists: use them only for the cell number and the rough subject. Where the text below names another subject, the text wins. All icons must look drawn by one artist, the one of the top row.
SHEET: square picture, 6 columns x 6 rows, 36 equal cells, left to right, top to bottom, same numbers as on the board. One icon per cell, centered, fully visible, filling about 80 percent of the cell, all icons about equally big and heavy. Nothing crosses into another cell. No grid lines, no cell numbers.
1 a roasted chicken leg.
2 an orange carrot with green leaves.
3 an orange fish seen from the side.
4 a slate grey shark seen from the side.
5 a green sprout with two leaves in a little soil.
6 a green lettuce head.
7 a bunch of golden rice ears.
8 a square patch of ploughed brown soil with three rows.
9 a red bowl of noodles with chopsticks and half an egg.
10 a plate of curry and rice.
11 a red lunch box with rice, egg and vegetables.
12 a brown paper food bag with a leaf mark.
13 a cup of milk tea with a straw and dark pearls.
14 a black frying pan with a fried egg.
15 a white plate with a fork and a spoon.
16 a loaf of bread.
17 a golden croissant.
18 a slice of cream cake with a strawberry.
19 a cupcake with pink cream and a cherry.
20 a round birthday cake with three lit candles.
21 a round woven basket with folded cloth in it.
22 a glass mug of golden beer with white foam.
23 a green glass soda bottle with a red cap.
24 a cocktail glass with an orange drink and a lime slice.
25 a glass bottle of white milk.
26 a yellow lemon and one half.
27 a red apple, a banana and grapes together.
28 one white egg with a soft shadow side.
29 a sprig of green mint leaves.
30 a bouquet of red and yellow flowers wrapped in cream paper.
31 one open lotus flower, soft pink and white, on a green leaf.
32 three small shiny Thai fruit-shaped sweets (red, orange, green) on a banana leaf.
33 a glass of amber longan drink with a straw.
34 a red cloth lucky charm with a gold cord.
35 one white daisy with a yellow middle and two leaves.
36 a small Christmas tree with coloured balls and a gold star.
Clean crisp pixel art, hard edges, one pixel size in all cells. Each icon must be clear at 20 pixels wide: one big thing, at most two parts, thick shapes, no thin lines, no tiny clutter.
Flat solid cyan #00FFFF background in every cell. Nothing cyan or bright sky blue in the icons (blue = deep royal blue). No shadow on the ground, no frame or tile behind the icon, no text, no letters or numbers except where the list allows one, no whole people, no watermark.
```

## 5. ของใช้ ของเล่น สัตว์ → `emo_d.png` · แนบ `tools/sheets/ref_emo_d.png` + `hud_a.png`
```
One icon sheet for a cozy 2D pixel art Thai town game: things, toys and animals.
The attached board: the TOP ROW is the STYLE to match exactly: bright warm colours, chunky rounded shapes, one dark brown-purple outline of the same thickness all round, a small white shine, light from the top left, the same pixel size. The numbered pictures below are the OLD ones from several different artists: use them only for the cell number and the rough subject. Where the text below names another subject, the text wins. All icons must look drawn by one artist, the one of the top row.
SHEET: square picture, 6 columns x 6 rows, 36 equal cells, left to right, top to bottom, same numbers as on the board. One icon per cell, centered, fully visible, filling about 80 percent of the cell, all icons about equally big and heavy. Nothing crosses into another cell. No grid lines, no cell numbers.
1 a fishing rod with a line and a red float.
2 a closed brown cardboard box with tape.
3 a cream shopping bag with a red ribbon handle.
4 an orange price tag with a hole and string.
5 a wooden signpost with one empty board.
6 a royal blue T-shirt.
7 a pair of black sunglasses.
8 a red sofa with two cushions.
9 a wooden bed with a white pillow and a blue blanket.
10 a table lamp with a warm yellow shade.
11 a brown teddy bear, sitting.
12 a brown paw print.
13 the round face of a brown puppy, tongue out.
14 the round face of an orange cat.
15 a dark dumbbell with red ends.
16 one red rose with two green leaves.
17 a short sword with a gold handle.
18 one plain round red button, glossy, dark outline.
19 a red and gold slot machine with three red cherries.
20 a colourful Ferris wheel.
21 a joystick with a red ball on a dark base.
22 two white dice with dark dots.
23 a silver microphone with a dark handle.
24 a red balloon on a string.
25 a round red paper lantern with gold ends.
26 a red racing car seen from the side.
27 an orange basketball.
28 a white hen seen from the side, red comb.
29 the round face of a pink pig.
30 a lit white candle in a small brass holder.
31 a gold ring with a white diamond.
32 a wooden window with four pale yellow panes.
33 three stacked logs of firewood.
34 a small landscape painting in a gold frame.
35 a red round-topped post box.
36 a grey filing cabinet with three drawers.
Clean crisp pixel art, hard edges, one pixel size in all cells. Each icon must be clear at 20 pixels wide: one big thing, at most two parts, thick shapes, no thin lines, no tiny clutter.
Flat solid cyan #00FFFF background in every cell. Nothing cyan or bright sky blue in the icons (blue = deep royal blue). No shadow on the ground, no frame or tile behind the icon, no text, no letters or numbers except where the list allows one, no whole people, no watermark.
```

## 6. หน้า มือ และของอื่น → `emo_e.png` · แนบ `tools/sheets/ref_emo_e.png` + `hud_a.png`
```
One icon sheet for a cozy 2D pixel art Thai town game: faces, hands and more things.
The attached board: the TOP ROW is the STYLE to match exactly: bright warm colours, chunky rounded shapes, one dark brown-purple outline of the same thickness all round, a small white shine, light from the top left, the same pixel size. The numbered pictures below are the OLD ones from several different artists: use them only for the cell number and the rough subject. Where the text below names another subject, the text wins. All icons must look drawn by one artist, the one of the top row.
SHEET: square picture, 6 columns x 6 rows, 36 equal cells, left to right, top to bottom, same numbers as on the board. One icon per cell, centered, fully visible, filling about 80 percent of the cell, all icons about equally big and heavy. Nothing crosses into another cell. No grid lines, no cell numbers.
Faces and hands: exactly the round yellow face, the thick eyes and the warm yellow hands of the top row.
1 a round yellow face with a wide open grin showing teeth.
2 a round orange-red hot face, sweating, tongue slightly out.
3 a round yellow sick face with a thermometer in the mouth.
4 a round green sick face with puffed cheeks.
5 a round yellow hungry face with a little drool.
6 a round yellow sad face looking down.
7 a round yellow neutral face, straight mouth.
8 a brass water tap with one royal blue drop.
9 a flexed strong arm.
10 a fist seen from the front.
11 an open raised palm (stop).
12 the round face of a baby with one curl.
13 a cute white ghost with a small smile.
14 an open red umbrella.
15 a grey bucket with a yellow sponge.
16 an earth globe, royal blue sea and green land.
17 a tall wooden grandfather clock.
18 a black and white police car from the front with red and blue lights.
19 a round hand mirror with a gold rim.
20 a glass flask with green liquid and bubbles.
21 two bursts of fireworks, red and gold.
22 a silver shower head with blue drops.
23 two clear pale blue ice cubes.
24 a painted Thai clay vase, blue and white.
25 a black car tyre with a grey rim.
26 a black top hat with a red band.
27 a red flag on a wooden pole.
28 a red and gold theatre mask, smiling.
29 a white and black football.
30 a round gacha capsule, red upper half, white lower half, a small gold star showing through.
31 an ice cream cone with two scoops, cream and brown.
32 a grilled steak with grill marks on a wooden plate.
33 a white bath tub full of foam.
34 a brown clay teapot with steam.
35 a wooden acoustic guitar.
36 a glass of red wine.
Clean crisp pixel art, hard edges, one pixel size in all cells. Each icon must be clear at 20 pixels wide: one big thing, at most two parts, thick shapes, no thin lines, no tiny clutter.
Flat solid magenta #FF00FF background in every cell. Nothing pink, purple-pink or magenta in the icons. No shadow on the ground, no frame or tile behind the icon, no text, no letters or numbers except where the list allows one, no whole people, no watermark.
```

## ดูก่อนรับ
ครบ 36 ช่องตรงเลข · ย่อเหลือ 20 จุดแล้วยังรู้ว่าเป็นอะไร (ขนาดจริงข้างตัวหนังสือและบนแถบ HUD) · ขอบหนาเท่ากันทุกอัน · วางข้างแถว STYLE แล้วเหมือนคนเดียวกันวาด · ชัดทั้งบนพื้นครีมและพื้นน้ำตาลเข้ม · ไม่มีคนเต็มตัว ไม่มีตัวหนังสือนอกจากที่ระบุ

## ตอนใส่เกม (Claude)
ช่องเรียงตามเลข · ชื่อไฟล์อยู่ใต้ `public/assets/` · อีโมจิตามด้วยเลขช่องใน `assets/icons.webp` (16 ช่องต่อแถว ช่องละ 64)
- `hud_a`: hud/coin hud/gem hud/energy hud/rice hud/heart hud/exp hud/bag hud/phone hud/work hud/qbook hud/home hud/story hud/tales hud/news hud/krathong hud/bus hud/taxi hud/invite hud/pet hud/wardrobe hud/money hud/moon hud/eye hud/settings hud/trash hud/bug hud/alien hud/tap ui/pi_crown ui/pi_hoe ui/pi_can ui/pi_ride ui/pi_sofa ui/pi_sleep ui/pi_wing ui/pi_dots
- `emo_a`: ⭐6 👑7 ⏰8 ⏳9 📅10 💤13 🔊15 🎵16 ✅20 ❌21 ➕22 ➖23 ⬆️24 ♻️30 ℹ️32 ❓157 ⚠️34 🚨35 🗺️37 📞42 🚫43 📶44 👤45 👥46 ❗156 🔥150 🎉152 💔154 💧155 ☁️163 ⛈️165 🌈168 📈170 📉171 🛡️180 🎯62
- `emo_b`: 🪪48 🧾49 💳50 💵51 🏦53 🏆54 🥇56 🥈57 🥉58 📋61 🏠63 🏡64 🏪68 🏥69 🏢75 🏙️200 🛕225 💒197 🚑70 🚗106 🚁107 🚧108 🚪109 🩹103 💊104 🌳110 🌊111 🏝️112 🪜203 🛗218 ⛽235 🏗️234 🔨198 💾238 🎓73 🧰118
- `emo_c`: 🍗4 🥕67 🐟80 🦈81 🌱82 🥬83 🌾84 🟫86 🍜96 🍛97 🍱98 🥡99 🥤100 🍳95 🍽️202 🍞189 🥐190 🍰193 🧁192 🎂324 🧺120 🍺451 🍾450 🍸216 🥛392 🍋435 🍊448 🥚322 🌿319 💐404 🪷188 🍡185 🍯186 🧧187 🌼325 🎄236
- `emo_d`: 🎣79 📦121 🛍️76 🏷️77 🪧78 👕88 🕶️90 🛋️91 🛏️93 🪔94 🧸205 🐾113 🐶114 🐱115 🏋️116 🌹403 🗡️181 🔴176 🎰206 🎡207 🕹️210 🎲209 🎤217 🎈224 🏮231 🏎️211 🏀212 🐔228 🐷229 🕯374 💍373 🪟426 🪵395 🖼381 📮355 🗄377
- `emo_e`: 😁127 😓131 🤒132 🤢133 🤤139 😞140 😐141 🚰465 💪147 👊148 ✋396 👶378 👻279 ☂329 🧽420 🌐535 🕰428 🚔417 🪞407 🧪341 🎆445 🚿431 🧊421 🏺491 🛞492 🎩468 🚩415 🎭442 ⚽437 🎱433 🍨316 🍖565 🛁467 🍵488 🎸460 🍷449
- อีโมจิ: เพิ่มชื่อในตัวตัดของ `tools/own_icons.py` แล้วใช้ `own:<ชื่อ>` / `OWN` ใน `tools/emoji_pics.py` ให้แผ่นสร้างใหม่ได้เสมอ แล้วขยับ `?v=` ของ `icons.webp` / `icons.json`
- ใช้ภาพร่วมแทนการวาดซ้ำ: 🪙💎⚡❤️🌙⚙️🗑🎒💼📱🚌 = `hud_a` · 🔍📝🏅💰🩺🛠️✨🌠🔮📚⚱️📤📘🏴👮🛵🐄 = แผ่นโปรไฟล์ · 🕵👨‍🍳👩‍🏫🧒 (ตอนนี้เป็นรูปคน) = ไอคอนอาชีพ `prof_c` · ลูกศรซ้าย ขวา ลง = หมุนจากลูกศรขึ้น · จุดสีอื่น = ย้อมจากปุ่มแดง
- `hud/gem` ใหม่ใช้กับ `gemshop/gem` บนปุ่มเติมเงินด้วย จะได้เป็นคริสตัลเดียวกันทั้งจอ
