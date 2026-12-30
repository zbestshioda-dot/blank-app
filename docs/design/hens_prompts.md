# 🎨 prompt รูป: ไก่บ้าน โอ่งดอง และฟาร์มใหม่ (5 รูป)

1 กล่อง = 1 รูป ก็อปทั้งกล่อง · **แนบ `tools/sheets/hens/ref_hens.png` ทุกรูป** · บันทึกชื่อไฟล์ตามที่เขียน แล้วส่งในแชท หรืออัปเข้า `tools/sheets/hens/`
รูป 1–3 สำคัญสุด (สวนบ้าน) · รูป 4 = ตึกฟาร์มในเมือง · รูป 5 = ฉากในหน้าต่าง
**เช็กก่อนส่ง:** พื้นชมพูล้วน (รูป 1–4) · ไก่ทุกช่องหันขวา ตัวเท่ากัน · อาคารหน้าตรง ไม่เฉียง · ไม่มีตัวหนังสือ

**1. `hens` ไก่ 3 สี เดิน จิก นอน**
```
Use the attached picture as the exact style reference: same outline, same colours, same way of drawing.
A sprite sheet of three plump, round, very cute hens for a cozy 2D life-sim RPG set in a small Thai town, hand-painted pixel art, crisp 2px dark-brown outline (#2a1d14), gentle top-left light, soft flat shading. Low saturation, no neon, no pure black, no pure white. Rounder and cuter than the hen in the attached picture: big round body, small head, tiny orange beak, short legs, small upright tail, friendly dot eye.
Plain flat magenta (#ff00ff) background everywhere, none of it on the hens. No ground, no shadow, no grass, no text, no letters, no numbers, no labels, no frames, no grid lines.
Layout: landscape, 5 columns x 3 rows, equal square cells, wide gaps, nothing touches the edge of its cell. Every hen is seen from the side and faces RIGHT. Exactly the same size, the same colours and the same height of the feet in every cell of a row.
Columns, the same in every row: 1 standing still with both feet on the ground; 2 walking, front leg forward; 3 walking, back leg forward; 4 head down pecking at the ground, no seeds drawn; 5 sitting down, sleeping, eyes closed, feathers fluffed up, legs hidden.
Row 1: cream-white hen with a red comb.
Row 2: warm golden-brown hen with a red comb and a darker tail.
Row 3: dark charcoal hen with small cream speckles and a red comb.
```

**2. `hen_coops` เล้าไก่ 3 ขนาด (อัปเกรดได้)**
```
Use the attached picture as the exact style reference: same outline, same colours, same way of drawing.
Three wooden chicken coops for the garden of a home in a cozy 2D life-sim RPG set in a small Thai town, hand-painted pixel art, crisp 2px dark-brown outline (#2a1d14), gentle top-left light, soft shading. Low saturation, no neon, no pure black, no pure white.
Camera for every coop: elevated 3/4 top-down RPG view, camera centered above the front, zero yaw. The front faces straight toward the bottom of the picture, horizontal eaves and steps, visible roof surface. Not turned to the left or to the right.
Plain flat magenta (#ff00ff) background everywhere, also in every opening you can see through. No animals, no people, no ground, no grass, no shadow, no text, no letters, no signs.
Layout: landscape, one row of 3, wide gaps, all standing on the same base line, drawn at the same scale, so that each one is clearly bigger than the one before.
Left, small: a simple low bamboo and wood coop with a woven palm-leaf roof, one little round-topped door with straw inside, a short wooden ramp. Width : height about 1 : 1.
Middle, medium: a neat wooden coop on short legs with an orange clay-tile roof, two little doors with straw inside, a ramp, a nest box on the right side. Width : height about 5 : 4.
Right, large: a lovely two-floor wooden hen house with a dark teal tile roof with small Thai-style curved gable ends, three little doors with straw inside, a balcony with a rail, flower pots, a wide ramp. Width : height about 5 : 4.
```

**3. `hen_things` รังไข่ โอ่งดอง ของในเล้า 12 ชิ้น**
```
Use the attached picture as the exact style reference: same outline, same colours, same pixel size.
A sprite sheet of things for a home chicken coop and Thai pickling jars, for a cozy 2D life-sim RPG, hand-painted pixel art, crisp 2px dark-brown outline (#2a1d14), gentle top-left light, soft shading. Low saturation, no neon, no pure black, no pure white. Seen from the front and a little from above. Bold shapes, very easy to tell apart when shown small.
Every piece stands alone in the middle of its cell, whole piece visible, wide gaps between them, nothing touches the edge of its cell. No animals, no people, no hands, no ground, no shadow, no glow, no text, no letters, no numbers, no labels, no frames, no grid lines.
Plain flat magenta (#ff00ff) background everywhere, none of it on the pieces. Nothing is see-through: glass and steam are drawn in solid pale colours.
Layout: landscape, 4 columns x 3 rows, equal square cells.
Row 1: round straw nest, empty; the same straw nest with two light-brown eggs in it; the same straw nest with one shiny golden egg in it; wooden bowl full of yellow corn grain.
Row 2, the same big round brown clay jar four times, same size and same place in the cell: open and empty; closed with a cream cloth tied with a red string and a flat stone on top; the same closed jar with small pale bubbles coming out under the cloth; open, full to the brim with pickled green mustard leaves and red chillies.
Row 3: glass jar of pickled vegetables in yellow brine; glass jar of pickled fish with toasted rice; glass jar of brown salted eggs; small fancy glass jar with a golden lid and a red ribbon, glowing orange pickles inside.
```

**4. `farm_new` ตึกฟาร์มในเมือง 3 หลัง (เล้าไก่ คอกหมู โรงวัว)**
```
Use the attached picture as the exact style reference: same outline, same colours, same way of drawing.
Three farm buildings for the small town ranch in a cozy 2D life-sim RPG set in Thailand, hand-painted pixel art, crisp 2px dark-brown outline (#2a1d14), gentle top-left light, soft shading. Low saturation, no neon, no pure black, no pure white. The three belong together: same warm wood, same white trim, same small brass lantern beside the door.
Camera for every building: elevated 3/4 top-down RPG view, camera centered above the front, zero yaw. The front faces straight toward the bottom of the picture, horizontal eaves and steps, visible roof surface. Not turned to the left or to the right.
Plain flat magenta (#ff00ff) background everywhere, also in every opening you can see through. No animals, no people, no ground, no grass, no shadow, no text, no letters, no signs.
Layout: landscape, one row of 3, wide gaps, all standing on the same base line, drawn at the same scale.
Left, width : height 3 : 4: a tall chicken house on legs, red tile roof, one door with straw inside, a wide ramp in the middle, a row of small nest windows.
Middle, width : height 6 : 5: an open pig shelter with a wooden roof, a low fence with a gate in front, straw floor, a feeding trough.
Right, width : height 1 : 1: a big cow barn with a curved dark-red roof, two wide wooden doors standing open, hay inside, a hay loft window above.
```

**5. `hen_bg` ฉากในหน้าต่าง: มุมไก่หลังบ้านยามเช้า** · แนวนอน 4:3
```
Use the attached picture as the exact style reference: same outline, same colours, same way of drawing.
An empty background scene for a cozy 2D life-sim RPG set in a small Thai town, hand-painted pixel art, crisp 2px dark-brown outline (#2a1d14), gentle morning light from the top left, soft shading. Low saturation, no neon, no pure black, no pure white. Seen from the front and a little from above, landscape 4:3 picture, full bleed, no frame.
A back garden of a Thai wooden house early in the morning: along the top a low bamboo fence, banana trees and soft green bushes, a pale warm sky with a little mist. On the left side stands a wide wooden shelf under a small palm-leaf roof, its long shelf board completely empty. On the right side a short flat stone floor against the house wall, completely empty. The whole lower half of the picture is one calm open yard of short grass and packed earth, completely empty and plain.
Very important: everything that stands is inside the top 45% of the picture. No coop, no jars, no baskets, no eggs: the game puts them there itself.
Nobody is in the picture: no people, no animals. No text, no letters, no numbers, no logo, no signs.
```
