# 🎬 ภาพประกอบเนื้อเรื่องหลักที่ยังไม่มี (22 ฉาก)

ตอนนี้ฉากเหล่านี้ใช้ภาพใกล้เคียงแทนไว้ก่อน ได้ภาพเมื่อไหร่ใส่แทนได้ทันที (โค้ดรอชื่อไฟล์ไว้แล้ว: `or('x_…', ภาพที่ใช้แทน)` ใน `server/storyscene.js`)

**วิธีใช้:** แนบ `tools/sheets/story_ref.jpg` ทุกครั้ง · วาง "สไตล์" นำหน้า แล้วตามด้วยข้อความของฉากนั้น · 1 prompt = 1 ภาพ แนวนอน 16:9
**ได้ภาพแล้ว:** บันทึกเป็น `public/assets/ms/<ชื่อ>.webp` (1280×714) → `python3 tools/cut_folks.py` → เพิ่ม 1 บรรทัดใน `SS_PIC` (`public/storyscene.js`) → `node tools/storyscene.test.js`

## สไตล์ (วางนำหน้าทุก prompt)
```
Painted anime / webtoon illustration, clean dark ink lines, soft cel shading, cinematic light, a small Thai seaside town. Use exactly the same characters, clothes and drawing style as in the attached reference sheet (names are written under the faces). Wide 16:9 picture, full bleed, no frame. Heads and faces stay in the upper half of the picture, each person fits into one third of the width; the bottom quarter is calm and dark because a text box covers it. No text, no letters, no numbers, no logo, no watermark.
```

## สำคัญสุด: ฉากไฟไหม้ ภาค 3 บท 25 (2 ฉาก · ตอนนี้ใช้ภาพย้อมแสงจาก `tools/fire_scenes.py`)

**A. `x_fire_in` ในบ้านที่เต็มไปด้วยควัน**
```
Inside a small Thai wooden house at night, thick dark smoke under the ceiling, warm orange light from behind two doors: one half open door on the left, one closed door on the right. PLAYER stands in the middle seen from behind, a wet cloth over his nose, looking from one door to the other. A purple paper star lies on the floor. No flames on people, nobody hurt, no blood. Tense, quiet.
```
**B. `x_fire_out` หน้าบ้านตอนตีสอง**
```
Night street in front of a small Thai wooden house with a potted plant shop beside it. Orange glow behind the windows, a column of dark smoke against the stars. JOE, white shirt with a torn sleeve, is held back by two neighbours and reaches out toward the door. Nobody hurt, no blood. Sad and dramatic.
```

**C. `x_love_fog` ท่าน้ำในหมอกตอน 03:17 (บท 28 · ตอนนี้ใช้ `n_stars`)**
```
A wooden pier at night in thick pale fog, one small warm lantern on the planks, a person's soft silhouette (no face, could be anyone) waiting at the far end. PLAYER seen from behind in front. Quiet, gentle, a little sad, not scary.
```

## ต้องมี (14 ฉาก)

**1. `x_ticket` ตั๋วเปล่าเริ่มมีแสง** (ภาค 1 จบบท 1 และ 4 · ภาค 3 บทเมืองที่เริ่มลืม)
```
Close-up at night: an old cream paper bus ticket lies on a white pillow in a dark bedroom. The ticket has a row of small empty date boxes; warm golden light comes out of the first box as if something was being written by light. Tiny dust motes of light float up. Blurred behind it a window with a blue night. Quiet, mysterious.
```
**2. `x_rain_room` ห้องนอนคืนฝนตก** (ภาค 1 บท 2)
```
Night, heavy rain. PLAYER sits up in bed in a small wooden bedroom and turns to the window on the right; rain runs down the glass, two round yellow bus headlights blur in the fog far outside. An old bus ticket on the bedside table glows warm gold and lights his face from below. Tense and quiet.
```
**3. `x_seat13` ที่นั่งเบอร์ 13** (ภาค 1 บท 3 กระโดดขึ้นรถ)
```
Inside an old cream city bus at night, view along the aisle. Twelve passengers sit in the rows asleep with closed eyes in pale blue light. In the middle one empty worn seat is lit by soft golden light, an old cream ticket lies on it. PLAYER stands in the aisle on the left, seen from behind, one hand on the pole. Fog behind the windows. Eerie, quiet, nothing gory.
```
**4. `x_mprang_hug` ปลอบมะปรางที่ท่าน้ำ** (ภาค 1 บท 3 วิ่งตามมะปราง)
```
Night on a small wooden pier by the sea, one lamp. PLAYER kneels and comforts little MAPRANG like a big brother: she holds on to his shoulder, a tear on her cheek, safe now. On the right, farther back beside the lamp, CHOEI watches them with tears in his eyes. Moonlit fog on the water. Warm and protective.
```
**5. `x_library` หนังสือพิมพ์เก่าในห้องสมุด** (ภาค 1 บท 4)
```
An old town library in the late afternoon, dust in the sun beams. PLAYER sits at a reading desk and leans over a yellowed newspaper, surprised. The newspaper shows one large black and white photo of a young smiling bus driver in uniform: CHOEI thirty years younger, same eyes, black hair. The text columns are only grey lines. Tall wooden shelves behind.
```
**6. `x_fountain_two` สองคนริมน้ำพุ** (ภาค 1 บท 5 ไปหาคนรัก)
```
Late evening at the round stone fountain of the town square. Two young people sit side by side on the rim, seen from behind as dark silhouettes against water that glitters with warm lamp light, a little space between them, two coins next to each other on the rim. No faces visible. Tender, calm.
```
**7. `x_reflection` เงาในน้ำพุที่ขยับช้ากว่า** (ภาค 1 จบบท 5)
```
Night at the same round stone fountain. PLAYER leans over the rim and looks down; his reflection in the water, large in the middle of the picture, looks back with a slightly different, sadder face and one hand raised although he does not raise his. Coins on the bottom, ripples, moonlight. Uncanny, quiet.
```
**8. `x_bridge` รถเมล์สาย 99 ตกสะพาน** (ภาค 1 บท 6 และ 7 · ภาค 3 บทเที่ยวกลับ)
```
Stormy night. An old cream city bus with lit windows skids through the broken railing of a low bridge above a dark lake, its front wheels already over the edge, headlights cutting through the rain, water spraying. Seen from a distance, no people visible. Dramatic, nothing gory.
```
**9. `x_hand` มือที่ดันเด็กขึ้นมา** (ภาค 1 บท 6)
```
Under water at night, deep blue. The arms of a young man in a white T-shirt, his face in shadow, push a small boy of seven (messy black hair, white school shirt) up to the light. From the surface a young bus driver in a khaki uniform (CHOEI thirty years younger, black hair) reaches down and has caught the boy's hand. Air bubbles, moonbeams. Hopeful and sad, nothing gory.
```
**10. `x_candy` ลูกอมให้เด็กที่ร้องไห้** (ภาค 1 บท 7)
```
Inside an old cream bus at night, rain on the windows, warm yellow lamps. PLAYER in a seat holds out a wrapped candy to a crying little boy of seven in the next seat (messy black hair, white school shirt, small backpack). The boy looks up, tears on his cheeks, about to smile.
```
**11. `x_choei_house` บ้านตาเฉยยามดึก** (ภาค 1 จบบท 6)
```
Night, an old Thai wooden house on stilts between palm trees, seen from the dirt road. One window glows warm yellow, on the porch an empty chair and a small table. Stars, fireflies, no people. Lonely but peaceful.
```
**12. `x_market_crack` ตลาดที่มีรอยแยก** (ภาค 2 บท 15)
```
The town's covered market at dusk, stalls with cloth awnings. A glowing violet crack runs across the ground through the middle of the market, purple light and mist rise from it. Market women in aprons hug each other and cry; the stalls are silent. PLAYER on the left, seen from behind, starts to run.
```
**13. `x_somjai_gate` ป้าสมใจหน้าหมู่บ้าน** (ภาค 2 บท 15)
```
At the gate of a small housing village in golden dusk. SOMJAI sits on a low bench beside the gate and holds an old framed photo to her chest, silent tears, a gentle smile. PLAYER, out of breath, kneels down in front of her.
```
**14. `x_light_bridge` สะพานแสง 03:17** (ภาค 2 ฉากจบปลดปล่อยพลัง)
```
Night over the seaside town seen from a hill. Violet and gold stardust rises from the town square into the sky and becomes a wide bridge of light that reaches to the horizon. Small groups of people walk along it toward the town, an old cream bus with soft headlights drives slowly on it. Wonder and hope.
```

## มีแล้วดีขึ้น (6 ฉาก)

**15. `x_mprang_sweet` มะปรางกินลูกชุบ** (ภาค 1 บท 3)
```
Daytime at a Thai sweets stall in the market. MAPRANG proudly holds up a small glossy fruit-shaped sweet (luk chup) like a hero, cheeks full, the other hand on her hip. PLAYER crouches beside her, laughing. Bright and funny.
```
**16. `x_save_dam` ดึงพี่ดำขึ้นเรือ** (ภาค 1 บท 7)
```
Night on a foggy lake, a small wooden fishing boat with an oil lamp. PLAYER, soaked, kneels in the boat and pulls DAM over the side by both arms; Dam coughs, hair dripping, a fishing line around his leg. Relief and friendship.
```
**17. `x_dam_bar` พี่ดำหน้าบาร์** (ภาค 2 บท 13)
```
Evening in front of a small seaside bar with a string of warm bulbs and wooden stools. DAM sits outside, scratches his head and grumbles, a glass of soda on the counter, a big flashlight beside it. PLAYER comes running from the left, out of breath.
```
**18. `x_dam_fish` ตกปลาด้วยกันยามเช้า** (ภาค 3 บทเที่ยวกลับ)
```
Early morning, seen from behind: DAM and PLAYER (grey T-shirt) sit side by side at the end of a wooden pier with fishing rods, a bucket between them, pink and gold sky above a calm sea. Dam looks to the side, half of his face visible, a shy smile.
```
**19. `x_stop0` ป้ายที่ 0** (บทที่ 9)
```
Windy dusk on an empty beach. A rusty old bus stop pole with a small round blank sign stands alone in the sand, no road in sight; a little iron box with four dials is bolted to the pole. CHOEI stands beside it with one hand on the pole and looks at PLAYER. Sea grass, grey and gold clouds.
```
**20. `x_notebook` สมุดของคนคลุมฮู้ด** (บทที่ 10)
```
Dusk on the same beach, close view. PLAYER holds a thick worn leather notebook open in both hands; the pages show small ink portraits of townspeople (an old man with silver hair, a little girl with pigtails, a man in an open shirt) and rows of grey squiggles. SOMJAI and DAM lean in from both sides to look. Far behind on the dunes a hooded figure walks away.
```
