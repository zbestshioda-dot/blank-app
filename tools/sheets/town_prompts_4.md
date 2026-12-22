# Prompts รอบ 4: หมู่บ้าน วัด ป่าพิษ ทะเล พื้นหญ้า (22 ธ.ค.)

ตัวเมืองเข้าธีมแล้ว ที่ยังเป็นภาพเก่า/โล่ง = 7 ภาพนี้ · 1 กล่อง = 1 ภาพ ก็อปทั้งกล่อง · แนบรูปอ้างอิงตามที่บอกในแต่ละข้อ (อยู่ใน `tools/sheets/`)

ขนาดในเกมที่คิดไว้ (คน = 1.55 ช่อง): บ้านเลเวล 1 กว้าง ~5.5 ช่อง ไล่ถึง 8.5 ช่องที่เลเวล 10 (แปลงห่างกัน 9 ช่อง) · ประตูต้องสูงกว่าคน จึงกำชับเรื่องประตูใหญ่ไว้ใน prompt

## 1. บ้านผู้เล่น เลเวล 1–5 → `house_new1` (แนบ `ref_house1.jpg`)
```
The attached picture is the reference. The two shops at the top show the exact art style: same outline, same colours, same pixel size. The five houses below them are player homes: redraw each one in that style and keep its own design, wall colour and roof colour.
A sprite sheet for a cozy 2D life-sim RPG town, houses seen straight from the front and slightly from above, hand-painted pixel art, crisp 2px dark-brown outline (#2a1d14), gentle top-left light, soft shading.
Low saturation, no neon, no pure black, no pure white. Clean and tidy, a few big details instead of many tiny ones.
Big doors and big windows, the front door in the middle: on the first two houses the door is as tall as one third of the house's width, on the other three as tall as one quarter of the house's width.
Every house stands alone in the middle of its cell, whole house visible, flat base at the bottom of the cell, wide gaps between houses.
No shops, no people, no ground, no garden, no path, no fence, no smoke, no shadow under the houses, no glow, no text, no letters, no numbers, no labels, no frames.
Plain flat magenta (#ff00ff) background everywhere, no pink or magenta on the houses.
Layout: landscape, 3 columns x 2 rows, equal square cells, the last cell stays empty. Each house is a little bigger and richer than the one before.
Row 1: small log cabin; wooden house with a front veranda, flower boxes and a brick chimney; Tudor house, cream walls with dark timber and an orange tiled roof.
Row 2: stone house with a navy blue roof and a small balcony; manor with a small clock tower, cream walls and a wine-red roof; empty cell.
```
ช่อง: hu_1 · hu_2 · hu_3 / hu_4 · hu_5

## 2. บ้านผู้เล่น เลเวล 6–10 → `house_new2` (แนบ `ref_house2.jpg`)
```
The attached picture is the reference. The two shops at the top show the exact art style: same outline, same colours, same pixel size. The five houses below them are player homes: redraw each one in that style and keep its own design, wall colour and roof colour.
A sprite sheet for a cozy 2D life-sim RPG town, houses seen straight from the front and slightly from above, hand-painted pixel art, crisp 2px dark-brown outline (#2a1d14), gentle top-left light, soft shading.
Low saturation, no neon, no pure black, no pure white. Clean and tidy, a few big details instead of many tiny ones.
Big doors and big windows, the front door in the middle: every door is as tall as one quarter of the house's width.
Every house stands alone in the middle of its cell, whole house visible, flat base at the bottom of the cell, wide gaps between houses.
No shops, no people, no ground, no garden, no path, no fence, no smoke, no shadow under the houses, no glow, no text, no letters, no numbers, no labels, no frames.
Plain flat magenta (#ff00ff) background everywhere, no pink or magenta on the houses.
Layout: landscape, 3 columns x 2 rows, equal square cells, the last cell stays empty. Each house is a little bigger and richer than the one before.
Row 1: Victorian red-brick house with a teal roof, a corner turret and a covered porch; Mediterranean villa with cream walls, an ochre tiled roof and arches; chateau with cream stone walls, blue roofs and two round turrets.
Row 2: small castle with two square stone towers, a bell tower in the middle and wine-red roofs; crystal palace with cream stone walls, brass trim and pale aqua glass domes; empty cell.
```
ช่อง: hu_6 · hu_7 · hu_8 / hu_9 · hu_10

## 3. ของในหมู่บ้าน → `village` (แนบ `style_ref.png`)
```
Use the attached picture as the exact style reference: same outline, same colours, same pixel size.
A sprite sheet for a cozy 2D life-sim RPG town, 3/4 top-down view, hand-painted pixel art, crisp 2px dark-brown outline (#2a1d14), gentle top-left light, soft shading.
Colours: cream and off-white concrete, terracotta red, warm wood, sage and olive green, slate grey, muted teal, brass. Low saturation, no neon, no pure black, no pure white. Clean, tidy, real-world proportions.
Every object stands alone in the middle of its cell, whole object visible, base at the bottom of the cell, wide gaps between objects.
No ground, no shadow under objects, no glow, no text, no letters, no numbers, no labels, no frames.
Plain flat magenta (#ff00ff) background everywhere.
Layout: landscape, 4 columns x 2 rows, equal square cells. Pieces for a tidy housing estate.
Row 1: empty house plot seen from the same angle, a neat rectangle of light brown soil with a little grass, four short wooden corner stakes joined by one rope, a blank wooden sign standing in the middle (this is the only piece with ground); estate entrance gate seen from the front, two cream pillars with small lamps, a terracotta tiled arch between them with a blank board, open in the middle; cream picket fence section seen from the front that repeats left and right; the same picket fence running away from the viewer, a narrow vertical strip that repeats up and down.
Row 2: small cream picket garden gate, closed; wooden letterbox on a post with a small terracotta roof; house sales booth, a small cream kiosk with an open counter, a terracotta and cream striped awning and a little model house on the counter; clothes line between two wooden posts with cream, teal and yellow shirts and one towel.
```
ช่อง: plot · estate gate · fence_white · fence vertical / garden gate · letterbox · estate booth · clothes line

## 4. ในวัด → `temple_new` (แนบ `style_ref.png`)
```
Use the attached picture as the exact style reference: same outline, same colours, same pixel size.
A sprite sheet for a cozy 2D life-sim RPG town, 3/4 top-down view, hand-painted pixel art, crisp 2px dark-brown outline (#2a1d14), gentle top-left light, soft shading.
Colours: cream and off-white concrete, terracotta red, warm wood, sage and olive green, slate grey, muted teal, brass, temple gold. Low saturation, no neon, no pure black, no pure white. Clean, tidy, real-world proportions.
Every object stands alone in the middle of its cell, whole object visible, base at the bottom of the cell, wide gaps between objects.
No ground, no shadow under objects, no glow, no text, no letters, no numbers, no labels, no frames.
Plain flat magenta (#ff00ff) background everywhere.
Layout: landscape, 4 columns x 2 rows, equal square cells. Pieces for a Thai temple yard.
Row 1: temple boundary wall section seen from the front, cream plaster with a terracotta tiled cap, straight, repeats left and right; the same wall running away from the viewer, a narrow vertical strip that repeats up and down; square wall corner post with a gold lotus-bud top; temple gate seen from the front, cream pillars, a red and gold pointed Thai gable roof, two wooden doors standing open.
Row 2: small white chedi with a gold tip on a square cream base; naga guardian seen from the side facing right, gold and green scales, on a low cream base; big old Bodhi tree with yellow, red and white cloth tied round its trunk, standing in a low round cream stone ring; long low wooden table with a row of five dark bronze alms bowls.
```
ช่อง: wall · wall vertical · post · gate / small chedi · naga (mirrored in code) · bodhi tree · alms bowls

## 5. ป่าพิษ → `toxic_new` (แนบ `style_ref.png`)
```
Use the attached picture as the exact style reference: same outline, same colours, same pixel size.
A sprite sheet for a cozy 2D life-sim RPG town, 3/4 top-down view, hand-painted pixel art, crisp 2px dark-brown outline (#2a1d14), gentle top-left light, soft shading.
Colours: dead grey-brown wood, mossy olive green, murky slime green, dusty violet, old bone, rusty orange, slate grey. Low saturation, no neon, no pure black, no pure white. Eerie but clean and easy to read.
Every object stands alone in the middle of its cell, whole object visible, base at the bottom of the cell, wide gaps between objects.
No ground, no shadow under objects, no glow, no text, no letters, no numbers, no labels, no frames.
Plain flat cyan (#00ffff) background everywhere, no cyan on the objects.
Layout: landscape, 4 columns x 2 rows, equal square cells. Pieces for a poisoned forest.
Row 1: huge twisted dead tree with a dark hollow in its trunk; group of giant dusty-violet toadstools, the tallest as tall as a person; slime pool seen from the same angle, murky green with a few bubbles and an uneven muddy rim with small stones; ruined stone archway, half broken, dry vines hanging from it, open in the middle.
Row 2: thicket of thorny brambles; three old rusty barrels, one lying on its side with green slime running out; rib cage and skull of a big animal; fallen mossy log with small pale mushrooms.
```
ช่อง: big tree · giant toadstools · pool · arch / brambles · barrels · bones · log

## 6. กลางทะเล → `sea_far` (แนบ `style_ref.png`)
```
Use the attached picture as the exact style reference: same outline, same colours, same pixel size.
A sprite sheet for a cozy 2D life-sim RPG town, 3/4 top-down view, hand-painted pixel art, crisp 2px dark-brown outline (#2a1d14), gentle top-left light, soft shading.
Colours: cream and off-white concrete, terracotta red, warm wood, sage and olive green, slate grey, muted teal, brass. Low saturation, no neon, no pure black, no pure white. Clean, tidy, real-world proportions.
Every object stands alone in the middle of its cell, whole object visible, base at the bottom of the cell, wide gaps between objects.
No water around the objects, only a thin line of white foam at their base. No ground, no shadow under objects, no glow, no text, no letters, no numbers, no labels, no frames.
Plain flat magenta (#ff00ff) background everywhere.
Layout: landscape, 3 columns x 2 rows, equal square cells. Things far out on a calm sea.
Row 1: small rocky island with a strip of sand, two coconut palms and a few bushes; sailing boat with cream sails seen from the side; Thai fishing boat seen from the side, teal and terracotta wood, a small cabin and a row of lamps on poles.
Row 2: floating wooden raft house with a thatched roof and a little deck; group of three grey sea rocks; terracotta and cream buoy with a small lamp on top.
```
ช่อง: island · sail boat · fishing boat / raft house · rocks · buoy

## 7. พื้นหญ้า + ใต้ต้นไม้ → `lawn_flat` (แนบ `style_ref.png`)
```
Use the attached picture as the exact style reference: same outline, same colours, same pixel size.
A sprite sheet for a cozy 2D life-sim RPG town, hand-painted pixel art, soft shading, muted natural colours, no neon, no pure black, no pure white.
Every piece lies flat on the ground and is seen from straight above. Loose and thin, with gaps between the petals, leaves or flowers, an uneven soft edge, never a square patch.
Every piece stands alone in the middle of its cell, wide gaps between pieces.
No ground under them, no soil, no shadow, no glow, no text, no letters, no numbers, no labels, no frames.
Plain flat cyan (#00ffff) background everywhere, also in the gaps between the petals and leaves.
Layout: landscape, 3 columns x 2 rows, equal square cells.
Row 1: fallen soft-pink petals scattered in a loose oval; fallen green, yellow and brown leaves scattered in a loose oval; small white and yellow wildflowers growing in a loose oval.
Row 2: low clover and short grass tufts in a loose oval; three flat round grey stepping stones in a row; a few smooth grey pebbles with two tiny brown mushrooms.
```
ช่อง: petals · leaves · wildflowers / clover · stepping stones · pebbles
