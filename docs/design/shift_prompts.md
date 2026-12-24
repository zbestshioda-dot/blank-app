# 🎨 prompt รูป: เข้ากะ (9 รูป)

แผน: `shift.md` · 1 กล่อง = 1 รูป ก็อปทั้งกล่อง แนบรูปที่บอกทุกครั้ง · บันทึกชื่อไฟล์ตามที่เขียน (.png หรือ .jpg) แล้วอัปเข้า `tools/sheets/shift/`
**ไม่ต้องวาด:** คน (ใช้ตัวละครในเกม) · รถ · อาหาร 23 เมนู · วัตถุดิบ · ตัวหนังสือบนบัตรและตัวอักษรเกรด (เขียนด้วยโค้ด ภาษาไทยจะได้ไม่เพี้ยน)
**เช็กก่อนอัป:** ฉากต้องไม่มีคน และขอบบนของโต๊ะเป็นเส้นตรงยาวเต็มภาพ · แผ่นของต้องครบ 12 ช่อง ไม่มีตัวหนังสือ พื้นชมพูล้วน

## ชุดแรก: ตำรวจ (3 รูป) ได้ครบแล้วเริ่มทำได้เลย

**1. `shift_ui` ชุดกลาง ใช้ทุกอาชีพ** · แนบ `tools/sheets/style_ref.png`
```
Use the attached picture as the exact style reference: same outline, same colours, same pixel size.
A sprite sheet for a cozy 2D life-sim RPG town, hand-painted pixel art, crisp 2px dark-brown outline (#2a1d14), gentle top-left light, soft shading. Low saturation, no neon, no pure black, no pure white. Things for a "work shift" score screen, simple and bold, easy to read when shown small.
Every piece stands alone in the middle of its cell, whole piece visible, about the same size as the others, wide gaps between them.
No people, no hands, no ground, no shadow, no glow, no text, no letters, no numbers, no labels, no frames.
Plain flat magenta (#ff00ff) background everywhere, none of it on the pieces. Nothing is see-through: glass is drawn in solid pale blue.
Layout: landscape, 4 columns x 3 rows, equal square cells.
Row 1, four round medals of the same size with a completely smooth empty centre: shiny gold medal with a laurel wreath and a short red ribbon; silver medal with a short blue ribbon; bronze medal with a short green ribbon; plain wooden medal with no ribbon.
Row 2: brass counter bell; round stopwatch with an empty cream face and no hands; wooden board hanging on two short ropes, empty; cream paper order ticket with a torn lower edge, empty.
Row 3, the same glass tip jar three times at the same size, then a flame: jar empty; jar with a few gold coins; jar full to the top with gold coins; small orange flame with a yellow heart.
```

**2. `shift_police_bg` ฉากด่านตรวจ** · แนบ `tools/sheets/shift/ref_police.png`
```
Use the attached picture as the exact style reference: same outline, same colours, same way of drawing furniture.
An empty background scene for a cozy 2D life-sim RPG set in a small Thai town, hand-painted pixel art, crisp 2px dark-brown outline (#2a1d14), gentle top-left light, soft shading. Low saturation, no neon, no pure black, no pure white. Seen from the front at eye level, landscape 4:3 picture, full bleed, no frame.
A friendly police checkpoint at the entrance of the town on a bright morning. Background, upper half: a quiet street with low shop houses, green trees and pale sky, soft and a little lighter than the front. Middle: an empty paved spot where one visitor will stand, a red-and-white barrier arm raised at the right edge, two orange traffic cones at the left edge, the front of a parked blue-and-white police car just visible far left. Foreground: a wide wooden officer's desk seen from behind, its flat top almost empty, only a small desk lamp at the far left end and a pen cup at the far right end.
Very important: the back edge of the desk top is one straight horizontal line across the whole width, at 66% of the picture height, and the desk fills everything below it. The middle of the picture above the desk stays calm and empty, 40% of the width, because a character is placed there.
Nobody is in the picture: no people, no animals. No text, no letters, no numbers, no logo, no signs with writing (every sign and paper is blank).
```

**3. `shift_police_things` ของบนโต๊ะตรวจ** · แนบ `tools/sheets/shift/ref_police.png`
```
Use the attached picture as the exact style reference: same outline, same colours, same pixel size.
A sprite sheet for a cozy 2D life-sim RPG town, hand-painted pixel art, crisp 2px dark-brown outline (#2a1d14), gentle top-left light, soft shading. Low saturation, no neon, no pure black, no pure white. Things on the desk of a police checkpoint, seen from slightly above.
Every piece stands alone in the middle of its cell, whole piece visible, about the same size as the others, wide gaps between them.
No people, no hands, no ground, no shadow, no glow, no text, no letters, no numbers, no labels, no frames.
Plain flat magenta (#ff00ff) background everywhere, none of it on the pieces. Nothing is see-through: glass is drawn in solid pale blue.
Layout: landscape, 4 columns x 3 rows, equal square cells.
Row 1, papers and tools: cream identity card, landscape, rounded corners, a thin blue band along the top, an empty light-grey photo square at the left and the rest empty; old yellowish poster paper, portrait, with four small nails and an empty square in the middle; folded travel permit paper in pale green, empty; magnifying glass with a wooden handle.
Row 2: rubber stamp with a wooden handle and a green base; rubber stamp with a wooden handle and a red base; open brown handbag seen from above, empty inside; flat grey inspection tray, empty.
Row 3, suspicious things: iron crowbar; black cloth eye mask of a cartoon burglar; ring with a bunch of odd old keys and lock picks; small cloth sack with gold necklaces spilling out.
```

## ชุดสอง: เชฟ (2 รูป)

**4. `shift_chef_bg` ฉากหน้าเคาน์เตอร์ร้าน** · แนบ `tools/sheets/shift/ref_chef.png`
```
Use the attached picture as the exact style reference: same outline, same colours, same way of drawing furniture.
An empty background scene for a cozy 2D life-sim RPG set in a small Thai town, hand-painted pixel art, crisp 2px dark-brown outline (#2a1d14), gentle top-left light, soft shading. Low saturation, no neon, no pure black, no pure white. Seen from the front at eye level, landscape 4:3 picture, full bleed, no frame.
A small cozy Thai open-kitchen restaurant in the evening, seen from the cook's side. Background, upper half: warm cream wall with a wide window to a dusky street, two round paper lamps, a shelf with jars, a few potted plants, an empty chalkboard. Middle: the empty space behind the counter where guests will sit. Foreground: the cook's own long counter with a clean light-grey steel top.
Very important: the back edge of the counter top is one straight horizontal line across the whole width, at 62% of the picture height, and the counter fills everything below it. The counter top is completely empty. The band just above the counter stays calm and empty across the whole width, because three guests are placed there side by side.
Nobody is in the picture: no people, no animals. No text, no letters, no numbers, no logo, no signs with writing (every sign and paper is blank).
```

**5. `shift_chef_things` อุปกรณ์ครัว** · แนบ `tools/sheets/shift/ref_chef.png`
```
Use the attached picture as the exact style reference: same outline, same colours, same pixel size.
A sprite sheet for a cozy 2D life-sim RPG town, hand-painted pixel art, crisp 2px dark-brown outline (#2a1d14), gentle top-left light, soft shading. Low saturation, no neon, no pure black, no pure white. Kitchen tools seen from slightly above, all empty and clean.
Every piece stands alone in the middle of its cell, whole piece visible, about the same size as the others, wide gaps between them.
No people, no hands, no ground, no shadow, no glow, no text, no letters, no numbers, no labels, no frames.
Plain flat magenta (#ff00ff) background everywhere, none of it on the pieces. Nothing is see-through: glass is drawn in solid pale blue.
Layout: landscape, 4 columns x 3 rows, equal square cells.
Row 1, cooking ware, empty: black frying pan with the handle to the lower right; steel soup pot without a lid; small charcoal grill with a metal grid and faint orange coals; Thai clay mortar with a wooden pestle.
Row 2: wooden chopping board; round white plate; deep blue-and-white bowl; tall drinking glass.
Row 3: single black gas burner with a low blue flame; kitchen knife with a wooden handle; the same black frying pan with burnt black food and grey smoke; round wooden serving tray.
```

## ชุดสาม: ช่าง (2 รูป)

**6. `shift_mech_bg` ฉากในอู่** · แนบ `tools/sheets/shift/ref_mechanic.png`
```
Use the attached picture as the exact style reference: same outline, same colours, same way of drawing furniture.
An empty background scene for a cozy 2D life-sim RPG set in a small Thai town, hand-painted pixel art, crisp 2px dark-brown outline (#2a1d14), gentle top-left light, soft shading. Low saturation, no neon, no pure black, no pure white. Seen from the front at eye level, landscape 4:3 picture, full bleed, no frame.
The inside of a small friendly car repair garage in daylight. Background: brick and cream wall with a pegboard full of tools in the middle, a rack of tyres at the far left, a red tool cabinet at the far right, two high windows with soft light. Lower part: a clean light-grey concrete floor with a few faint oil spots.
Very important: the floor starts at one straight horizontal line at 55% of the picture height. On the floor are two empty parking bays side by side, each marked by a thin pale-yellow painted outline, the left bay fills the left half and the right bay fills the right half. The bays are completely empty, because cars are placed there. No car, no car lift in the picture.
Nobody is in the picture: no people, no animals. No text, no letters, no numbers, no logo, no signs with writing (every sign and paper is blank).
```

**7. `shift_mech_things` อะไหล่และเครื่องมือ** · แนบ `tools/sheets/shift/ref_mechanic.png`
```
Use the attached picture as the exact style reference: same outline, same colours, same pixel size.
A sprite sheet for a cozy 2D life-sim RPG town, hand-painted pixel art, crisp 2px dark-brown outline (#2a1d14), gentle top-left light, soft shading. Low saturation, no neon, no pure black, no pure white. Car parts and tools for a repair garage, very easy to tell apart when shown small.
Every piece stands alone in the middle of its cell, whole piece visible, about the same size as the others, wide gaps between them.
No people, no hands, no ground, no shadow, no glow, no text, no letters, no numbers, no labels, no frames.
Plain flat magenta (#ff00ff) background everywhere, none of it on the pieces. Nothing is see-through: glass is drawn in solid pale blue.
Layout: landscape, 4 columns x 3 rows, equal square cells.
Row 1: car tyre with a silver rim; red-and-black car battery with two terminals; yellow oil can with a spout; round headlight bulb with a metal base.
Row 2: blue bottle of coolant with an empty white label; silver brake disc with a red caliper; spark plug; black fan belt loop.
Row 3: steel spanner; red floor car jack; car wiper blade; closed red toolbox.
```

## ชุดสี่: หมอ (2 รูป)

**8. `shift_doctor_bg` ฉากห้องตรวจ** · แนบ `tools/sheets/shift/ref_doctor.png`
```
Use the attached picture as the exact style reference: same outline, same colours, same way of drawing furniture.
An empty background scene for a cozy 2D life-sim RPG set in a small Thai town, hand-painted pixel art, crisp 2px dark-brown outline (#2a1d14), gentle top-left light, soft shading. Low saturation, no neon, no pure black, no pure white. Seen from the front at eye level, landscape 4:3 picture, full bleed, no frame.
A calm, clean examination room of a small town hospital in the morning. Background, upper two thirds: pale mint and cream wall, a wide window with light curtains, a wooden medicine cabinet at the far left, a lit x-ray screen at the far right, a green plant. Middle: empty floor where patients will stand in a queue. Foreground: the doctor's own long light-wood desk seen from behind.
Very important: the back edge of the desk top is one straight horizontal line across the whole width, at 66% of the picture height, and the desk fills everything below it. The desk top is completely empty. The band just above the desk stays calm and empty across the whole width, because three patients are placed there side by side.
Nobody is in the picture: no people, no animals. No text, no letters, no numbers, no logo, no signs with writing (every sign and paper is blank).
```

**9. `shift_doctor_things` ป้ายคัดกรองและยา** · แนบ `tools/sheets/shift/ref_doctor.png`
```
Use the attached picture as the exact style reference: same outline, same colours, same pixel size.
A sprite sheet for a cozy 2D life-sim RPG town, hand-painted pixel art, crisp 2px dark-brown outline (#2a1d14), gentle top-left light, soft shading. Low saturation, no neon, no pure black, no pure white. Things on the desk of a friendly town doctor, very easy to tell apart when shown small.
Every piece stands alone in the middle of its cell, whole piece visible, about the same size as the others, wide gaps between them.
No people, no hands, no ground, no shadow, no glow, no text, no letters, no numbers, no labels, no frames.
Plain flat magenta (#ff00ff) background everywhere, none of it on the pieces. Nothing is see-through: glass is drawn in solid pale blue.
Layout: landscape, 4 columns x 3 rows, equal square cells.
Row 1: hanging paper tag in red with a string; the same tag in yellow; the same tag in green; wooden clipboard with an empty cream sheet.
Row 2: stethoscope; glass thermometer with a red tip; brown syrup bottle with a spoon beside it; white pill bottle with an empty label and two pills beside it.
Row 3: clear fluid bag hanging from a small hook with a short tube; rolled white bandage with a sticking plaster; paper sachet of salt powder beside a glass of water; dark-blue sleeping mask beside a warm cup of herbal tea.
```

## ได้รูปแล้ว
วางใน `tools/sheets/shift/` → `tools/cut_shift.py` (เขียนตอนเริ่มทำ) ตัดเป็น `public/assets/shift/*.webp` → ฉากย่อเหลือ 1200×900 → ดูผลบนพื้นเขียวก่อนใส่เกม
