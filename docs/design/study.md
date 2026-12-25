# 🎓 เรียนแบบลงมือทำ · ทำแล้ว 25 ธ.ค.

แบบเก่า: นั่งโต๊ะรอคาบละ 105 วินาที มีคำถามเด้งเป็นระยะ · ม.6 4 คาบ ปริญญาตรี 6 คาบ นายสิบ 3 คาบ = 13 คาบ ราว 23 นาที

## แผน
- 1 คาบ = 1 เกม 40–60 วินาที ไม่ซ้ำกันทั้ง 13 คาบ และไม่ซ้ำเกมของอาชีพ
- จบเกมได้คาบเสมอ เล่นดีได้ EXP เพิ่ม ไม่มีสอบตก · คนที่เรียนค้างไว้ คาบเดิมอยู่ครบ
- ไม่มีแบบนั่งรอแล้ว (ผู้ใช้สั่ง) · ใครค้างครึ่งคาบ ได้คืนเป็น EXP เพิ่มในคาบถัดไป
- EXP คาบ = ฐาน + ดาว 2/3 = 15/30% + เพื่อนในห้อง 15% คนอื่น 10% (รวมไม่เกิน 30%) + อาจารย์ช่วย 20% + ตอบคำถามท้ายคาบ 10% (`server/study.js`)
- เกม = `public/classgames.js` `classgames2.js` `classgames3.js` · หน้าโต๊ะ + สรุป = `public/classroom.js` · ลองเล่นเอง: `tools/class_bot.js`

| หลักสูตร | คาบ | เล่นยังไง |
|---|---|---|
| ม.6 | วิทย์: จรวดขวดน้ำ | สูบลม ตั้งมุม ยิงให้ลงเป้า |
| | สังคม: แผนที่เมือง | ปักหมุดสถานที่บนแผนที่เมืองจริง |
| | คณิต: แบ่งเค้ก | ลากมีดตัดให้ได้เศษส่วนตามโจทย์ |
| | พละ: กระโดดหนังยาง | กดให้พอดีจังหวะ ยางสูงขึ้นเรื่อยๆ |
| ปริญญาตรี | ชีวะ: กล้องจุลทรรศน์ | เลื่อนแผ่นแก้ว หมุนให้ชัด หาเซลล์ตามโจทย์ |
| | โบราณคดี: ไหโบราณ | ปัดทราย แล้วต่อเศษไหให้ครบใบ |
| | วิศวะ: สร้างสะพาน | วางไม้ให้รถข้ามได้โดยไม่พัง |
| | คอมฯ: สั่งหุ่นยนต์ | เรียงคำสั่งเดินให้หุ่นไปถึงแบตเตอรี่ |
| | ดาราศาสตร์: ลงจอดดวงจันทร์ | คุมแรงขับให้ยานลงเบาๆ |
| | วันจบ: พรีเซนต์หน้าห้อง | เลือกสไลด์ให้ตรงเรื่อง ปลุกคนฟังที่เริ่มหลับ |
| เตรียมนายสิบ | โบกรถสี่แยก | ปล่อยรถทีละทาง อย่าให้ชน |
| | สนามฝึก | โหนเชือก ปีนกำแพง ปล่อยมือให้ถูกจังหวะ |
| | ลายนิ้วมือ | หมุนวงให้เส้นต่อกันเป็นลายเดียว |

## รูปที่ต้องใช้ 4 รูป
1 กล่อง = 1 รูป ก็อปทั้งกล่อง · แนบ `tools/sheets/shift/ref_teacher.png` ทุกครั้ง · ส่งรูปกลับมาตามเลข
**ไม่ต้องวาด:** คน ครู แผนที่เมือง รถบนถนน แบตเตอรี่ หนังยาง ดวงจันทร์ ดาว (มีแล้วหรือวาดในโค้ด)

### 1. `study_a_things` จรวด เค้ก หุ่นยนต์ สะพาน 12 ชิ้น
```
Use the attached picture as the exact style reference: same outline, same colours, same pixel size.
A sprite sheet for a cozy 2D life-sim RPG set in a small Thai town, hand-painted pixel art, crisp 2px dark-brown outline (#2a1d14), gentle top-left light, soft shading. Low saturation, no neon, no pure black, no pure white. Things of science, maths, computer and engineering lessons. Bold shapes, very easy to tell apart when shown small.
Every piece stands alone in the middle of its cell, whole piece visible, wide gaps between them, nothing touches the edge of its cell.
No people, no hands, no ground, no shadow, no glow, no text, no letters, no numbers, no labels with writing, no frames, no grid lines.
Plain flat magenta (#ff00ff) background everywhere, none of it on the pieces. Nothing is see-through: glass is drawn in solid pale colours.
Layout: landscape, 4 columns x 3 rows, equal square cells.
Row 1, water rocket lesson: rocket made from a plastic drink bottle with a red paper nose and three cardboard fins, upright, nose pointing straight up; small wooden launch stand seen from the side, empty; hand bicycle pump with a T handle, upright; round straw archery target lying flat on the ground seen from the side at a low angle, plain red and cream rings.
Row 2: one whole round cream cake seen from STRAIGHT ABOVE, a perfect circle, plain cream top with a thin ring of small strawberries on the rim, not cut; cake knife seen flat from the side, blade pointing right; small friendly boxy robot seen from STRAIGHT ABOVE, its front pointing to the top; wooden crate seen from STRAIGHT ABOVE.
Row 3: small moon landing craft seen from the front, upright, four thin legs, no flame; one long straight wooden ice-cream stick lying perfectly horizontal; small cream delivery truck seen exactly from the side, facing right, plain sides; round steel bolt seen flat from the front.
```

### 2. `study_b_things` โบราณคดี กล้อง นายสิบ 12 ชิ้น
```
Use the attached picture as the exact style reference: same outline, same colours, same pixel size.
A sprite sheet for a cozy 2D life-sim RPG set in a small Thai town, hand-painted pixel art, crisp 2px dark-brown outline (#2a1d14), gentle top-left light, soft shading. Low saturation, no neon, no pure black, no pure white. Things of archaeology, biology and police school lessons. Bold shapes, very easy to tell apart when shown small.
Every piece stands alone in the middle of its cell, whole piece visible, wide gaps between them, nothing touches the edge of its cell.
No people, no hands, no ground, no shadow, no glow, no text, no letters, no numbers, no labels with writing, no frames, no grid lines.
Plain flat magenta (#ff00ff) background everywhere, none of it on the pieces. Nothing is see-through: glass is drawn in solid pale colours.
Layout: landscape, 4 columns x 3 rows, equal square cells.
Row 1, archaeology: ancient round clay jar seen from the front, cream clay with dark red swirl patterns, whole, filling most of its cell; soft wide dusting brush seen flat, bristles pointing down; old stone axe head; old green bronze bangle, a plain ring.
Row 2, four round microscope views, each one a perfect flat disc of the same size filling most of its cell: onion skin, pale violet brick-like cells; leaf, green cells full of small green dots; blood, many small red round cells on pale pink; pond water, two blue slipper-shaped creatures on pale blue.
Row 3, police school: one large fingerprint, dark ink lines on a perfect round cream disc; traffic baton with an orange lit tube, upright; empty white projector screen on a thin stand seen from the front; orange traffic cone with one white band.
```

### 3. `study_a_bg` สนามโรงเรียน (จรวด + หนังยาง + สนามฝึก)
```
Use the attached picture as the exact style reference: same outline, same colours, same way of drawing.
An empty background scene for a cozy 2D life-sim RPG set in a small Thai town, hand-painted pixel art, crisp 2px dark-brown outline (#2a1d14), gentle top-left light, soft shading. Low saturation, no neon, no pure black, no pure white. Seen straight from the side. Landscape 4:3 picture, full bleed, no frame.
The sports field of a Thai school on a bright morning: the upper 62% is a soft pale blue sky with two or three small clouds, low far trees and the long low roof of a wooden school building far away on the left. The lower 38% is a flat, plain, short-mown green field that runs level from the left edge to the right edge.
The sky and the field are calm and plain: no flagpole, no goal, no bench, no fence, nothing standing on the field.
No people. No text, no letters, no numbers, no logo.
```

### 4. `study_b_bg` หุบเหว (สร้างสะพาน)
```
Use the attached picture as the exact style reference: same outline, same colours, same way of drawing.
An empty background scene for a cozy 2D life-sim RPG set in a small Thai town, hand-painted pixel art, crisp 2px dark-brown outline (#2a1d14), gentle top-left light, soft shading. Low saturation, no neon, no pure black, no pure white. Seen straight from the side, flat. Landscape 4:3 picture, full bleed, no frame.
A deep green valley between two cliffs. Left cliff: from the left edge to 20% of the width. Right cliff: from 80% of the width to the right edge. Both cliffs have flat grassy tops at exactly the same height, 45% down from the top of the picture, and straight brown rock walls going down. Between them is an open empty gap with a small calm river at the very bottom.
Above is a pale sky with soft far hills. The gap is completely empty: no bridge, no rope, no wood, no tree.
No people. No text, no letters, no numbers, no logo.
```
