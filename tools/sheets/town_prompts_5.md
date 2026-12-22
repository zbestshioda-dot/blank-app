# Prompts รอบ 5: สวนสนุก น้ำ ชายหาด ไอคอน (22 ธ.ค.)

เพลเทสทั้งเมืองแล้ว ที่ยังไม่สวยเหลือ 4 ภาพนี้ · 1 กล่อง = 1 ภาพ ก็อปทั้งกล่อง · ข้อ 1–3 แนบ `style_ref.png` · ข้อ 4 แนบ `ref_icons.png` (อยู่ใน `tools/sheets/`)

## 1. สระว่ายน้ำ + ลานรถบั๊ม → `park_floor`
```
Use the attached picture as the exact style reference: same outline, same colours, same pixel size.
A sprite sheet for a cozy 2D life-sim RPG town, seen from the front and slightly from above, hand-painted pixel art, crisp 2px dark-brown outline (#2a1d14), gentle top-left light, soft shading.
Colours: cream concrete, terracotta red, slate grey, muted teal, brass, soft pool blue. Low saturation, no neon, no pure black, no pure white. Clean, tidy, real-world proportions.
No people, no cars, no umbrellas, no chairs, no ground around the pieces, no shadow under them, no glow, no text, no letters, no numbers, no labels, no frames.
Plain flat magenta (#ff00ff) background everywhere.
Layout: square picture, 2 rows, one wide flat piece in each row, a wide gap between them. Both pieces are exact rectangles with straight horizontal and vertical edges, almost twice as wide as tall (11:6), whole piece visible.
Row 1: public swimming pool. Narrow cream tiled rim with a line of small teal tiles on the inside, calm light-blue water a little deeper in the middle, three red and cream lane ropes running from left to right, four low cream starting blocks on the left rim, a metal ladder on the top rim.
Row 2: bumper-car arena. Floor of slate-grey steel plates with small rivets and soft scuff marks, a low padded wall all around in cream and terracotta blocks, a small brass lamp post on each corner.
```
ช่อง: pool (11×6 ช่อง) / bumper arena (10×6 ช่อง)

## 2. ปลา เป็ด ในน้ำ → `water_life`
```
Use the attached picture as the exact style reference: same outline, same colours, same pixel size.
A sprite sheet for a cozy 2D life-sim RPG town, hand-painted pixel art, crisp 2px dark-brown outline (#2a1d14), gentle top-left light, soft shading.
Colours: cream white, warm orange, soft gold, sage and olive green, warm brown. Low saturation, no neon, no pure black, no pure white. Clean, tidy, real-world proportions.
Every animal or plant stands alone in the middle of its cell, whole body visible, wide gaps between them.
No water, no ripples, no ground, no shadow, no glow, no text, no letters, no numbers, no labels, no frames.
Plain flat magenta (#ff00ff) background everywhere.
Layout: landscape, 4 columns x 2 rows, equal square cells.
Row 1, fish seen straight from above, all swimming to the left: orange and white koi; white koi with red spots; golden koi; group of three small koi.
Row 2, seen from the side and slightly from above, all facing left: white duck floating; mother duck with three ducklings behind her; small turtle resting on a floating log; clump of green reeds with brown cattails.
```
ช่อง: koi1 · koi2 · koi3 · koi_group / duck · duck_family · turtle · reeds

## 3. ชายหาด + ประตูบอล → `sport_beach`
```
Use the attached picture as the exact style reference: same outline, same colours, same pixel size.
A sprite sheet for a cozy 2D life-sim RPG town, 3/4 top-down view, hand-painted pixel art, crisp 2px dark-brown outline (#2a1d14), gentle top-left light, soft shading.
Colours: cream and off-white, terracotta red, warm wood, muted teal, sage and olive green, brass. Low saturation, no neon, no pure black, no pure white. Clean, tidy, real-world proportions.
Every object stands alone in the middle of its cell, whole object visible, base at the bottom of the cell, wide gaps between objects.
No people, no umbrellas, no chairs, no sand, no grass field, no ground, no shadow under objects, no glow, no text, no letters, no numbers, no labels, no frames.
Plain flat magenta (#ff00ff) background everywhere.
Layout: landscape, 4 columns x 2 rows, equal square cells.
Row 1: football goal for the left end of a pitch, seen from the side and slightly from above, the goal mouth faces right, two white posts and a white crossbar, white net sloping back to the left; beach volleyball net between two wooden poles, seen from the front; small wooden longtail fishing boat pulled up on the beach, seen from the side; wooden rack with three upright surfboards in cream, teal and terracotta.
Row 2: clump of dry beach grass; three fallen coconuts with one palm leaf; pile of fishing nets with a woven basket and two small buoys; small red crab.
```
ช่อง: goal (อีกฝั่งกลับด้านให้เอง) · volleyball · beach_boat · surf_rack / beach_grass · coconuts · nets · crab

## 4. ไอคอนลอยเหนือร้านและจุดกด → `place_icons` (แนบ `ref_icons.png`)
```
Use the attached picture as the exact style reference: same outline, same colours, same pixel size, same icon size.
A sheet of small game icons, hand-painted pixel art, one dark outline around every icon, gentle top-left light, simple shapes that are easy to read at a very small size.
Every icon stands alone in the middle of its cell and fills most of it, all icons the same size, clear gaps between them.
No shadow, no glow, no text, no letters, no numbers, no labels, no frames, no tiles behind the icons.
Plain flat magenta (#ff00ff) background everywhere, no pink or magenta on the icons.
Layout: landscape, 8 columns x 5 rows, equal square cells, 40 icons.
Row 1: white wedding chapel; wooden hammer; cream and red bus; city skyline; kitchen knife; plate with fork and spoon; wooden ladder; crystal ball on a stand.
Row 2: brown teddy bear; slot machine; Ferris wheel; two playing cards with a heart; two dice; joystick; red racing car; basketball.
Row 3: red dancing shoe; hockey stick with a puck; stack of three books; cocktail glass; microphone; elevator doors; black flag on a pole; carousel horse.
Row 4: roller coaster car on a track; swimmer in water; popcorn box; red balloon; Thai temple; cup of wooden fortune sticks; gold funeral urn; white hen.
Row 5: peach-coloured pig face; cow face; orange paper lantern; old haunted house; skull with crossbones; construction crane; fuel pump; Christmas tree.
```
ช่อง: 💒 🔨 🚌 🏙️ 🔪 🍽️ 🪜 🔮 / 🧸 🎰 🎡 🃏 🎲 🕹️ 🏎️ 🏀 / 💃 🏒 📚 🍸 🎤 🛗 🏴 🎠 / 🎢 🏊 🍿 🎈 🛕 🎋 ⚱️ 🐔 / 🐷 🐄 🏮 🏚️ ☠️ 🏗️ ⛽ 🎄

## ยังไม่รีบ
- ร้านงานวัด/ลอยกระทง (`fair`, `loykrathong`) ภาพเก่าสีพาสเทลมุมเอียง ใช้อีกทีปีหน้า ค่อยทำก่อนงาน
