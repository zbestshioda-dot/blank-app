# 🎨 prompt รูป: ใบหน้าชาวเมืองที่ยังไม่มีรูป (11 คน)

**ใส่ในเกมครบ 11 คนแล้ว 24 ธ.ค.** · คนใส่ฮู้ดโชว์เป็นเงาดำจนกว่าเนื้อเรื่องจะเฉลย (กฎ `hooded_` ใน `public/css/`) (รูปต้นฉบับ `tools/sheets/portraits/portrait_*.jpg`, ชื่อในเกมอยู่ใน `PICS` ของ `public/dialogbox.js`)

ตรวจจากโค้ด 24 ธ.ค.: ชาวเมือง 57 คนมีรูปครึ่งตัวแล้ว เหลือ 11 คนนี้ที่ตอนนี้โชว์เป็นตัวพิกเซล · 1 กล่อง = 1 รูป = 1 คน 4 อารมณ์ (ปกติ ยิ้ม ตกใจ ดุ) · ลายเส้นแบบพี่ฟ้ากับคุณเมย์ · ตัดด้วย `python3 tools/green_tachie.py <รูป> <โฟลเดอร์>/<id> <id> 1 2 3 4` แล้ว `tools/build_tachie.py`
ก็อปทั้งกล่อง แนบรูปที่บอกทุกครั้ง (อยู่ใน `tools/sheets/portraits/`) · บันทึกตามชื่อไฟล์แล้วส่งในแชท หรืออัปเข้าโฟลเดอร์เดียวกัน
**เช็กก่อนส่ง:** คนเดียวกันทั้ง 4 ช่อง หัวเท่ากัน · หัวกับไหล่ไม่โดนตัด · พื้นเขียวสดล้วน · ไม่มีตัวหนังสือ
**ไม่ต้องวาด:** ผู้โดยสารรถเมล์สาย 99 (มีแล้ว) · คนไข้ ผู้ต้องสงสัย และผี (สุ่มหน้าใหม่ทุกครั้ง)

## 1. 👩‍⚕️ พยาบาลแก้ว
คนแรกที่ผู้เล่นใหม่เจอตอนฟื้นในโรงพยาบาล · ไฟล์ `portrait_nurse_kaew` · แนบ `tools/sheets/portraits/ref_style.png`
```
Use the attached picture as the exact style reference: draw the new person as if the same artist drew them on the same day. Copy its style only, not its people or their clothes: clean confident dark line art, thicker on the outside and thin inside; glossy hair in big locks with soft highlights; large expressive eyes with fine lashes; a soft blush on the cheeks; smooth skin with gentle two-step shading; crisp cloth folds; warm natural colours.
A character sheet for a cozy life-sim game set in a small Thai town: ONE person, shown four times in a 2 x 2 grid, square picture. Modern Korean webtoon style, attractive and full of charm at any age, half body from the top of the hair to just below the waist. Lively acting: every cell has its own pose, with a clear tilt of the head, moving shoulders and well-drawn hands, like the woman with the map in the reference.
The person: a kind Thai nurse, a woman of 28, black hair in a neat low bun with a soft fringe, light warm skin, gentle brown eyes, a clean white nurse uniform with short sleeves and a pale mint cardigan, a small watch pinned to the chest.
Exactly the same person in all four cells: same face, same hair, same clothes, same size, head at the same height. Only the expression and the pose change:
top left = calm and caring, holding a clipboard to her chest
top right = relieved happy smile, one hand on her heart
bottom left = startled, eyes wide, one hand near her mouth
bottom right = worried and firm, one finger raised as if telling a patient to rest
The whole head and both shoulders fit inside the cell with a clear gap above the hair and at both sides; the body is cut off straight by the bottom edge of the cell. Nothing crosses into the next cell.
Fully dressed, natural and friendly. No weapons. Plain flat bright green (#00ff00) background everywhere, no green light on the person, any green clothes are a dark muted green, no outline glow, no shadow behind, no frame, no grid lines, no text, no letters, no numbers, no logo, badges and papers are blank.
```

## 2. 💼 คุณเก่ง (พนักงาน)
พนักงานที่นั่งทำงานในบริษัท · ไฟล์ `portrait_office_keng` · แนบ `tools/sheets/portraits/ref_style.png`
```
Use the attached picture as the exact style reference: draw the new person as if the same artist drew them on the same day. Copy its style only, not its people or their clothes: clean confident dark line art, thicker on the outside and thin inside; glossy hair in big locks with soft highlights; large expressive eyes with fine lashes; a soft blush on the cheeks; smooth skin with gentle two-step shading; crisp cloth folds; warm natural colours.
A character sheet for a cozy life-sim game set in a small Thai town: ONE person, shown four times in a 2 x 2 grid, square picture. Modern Korean webtoon style, attractive and full of charm at any age, half body from the top of the hair to just below the waist. Lively acting: every cell has its own pose, with a clear tilt of the head, moving shoulders and well-drawn hands, like the woman with the map in the reference.
The person: a hard-working Thai office worker, a man of 30, short tidy black hair parted at the side, thin rectangular glasses, light skin, slightly tired eyes, a white shirt with rolled-up sleeves, a loosened navy tie, a plain staff card on a grey ribbon.
Exactly the same person in all four cells: same face, same hair, same clothes, same size, head at the same height. Only the expression and the pose change:
top left = polite small smile, holding a laptop under one arm
top right = proud laugh, thumb up
bottom left = shocked, glasses slipping down his nose, one hand on his head
bottom right = stressed and tired, sighing, rubbing the back of his neck
The whole head and both shoulders fit inside the cell with a clear gap above the hair and at both sides; the body is cut off straight by the bottom edge of the cell. Nothing crosses into the next cell.
Fully dressed, natural and friendly. No weapons. Plain flat bright green (#00ff00) background everywhere, no green light on the person, any green clothes are a dark muted green, no outline glow, no shadow behind, no frame, no grid lines, no text, no letters, no numbers, no logo, badges and papers are blank.
```

## 3. 🛵 พี่บอย (ไรเดอร์)
ไรเดอร์ที่วิ่งส่งอาหารทั่วเมือง · ไฟล์ `portrait_rider_boy` · แนบ `tools/sheets/portraits/ref_style.png`
```
Use the attached picture as the exact style reference: draw the new person as if the same artist drew them on the same day. Copy its style only, not its people or their clothes: clean confident dark line art, thicker on the outside and thin inside; glossy hair in big locks with soft highlights; large expressive eyes with fine lashes; a soft blush on the cheeks; smooth skin with gentle two-step shading; crisp cloth folds; warm natural colours.
A character sheet for a cozy life-sim game set in a small Thai town: ONE person, shown four times in a 2 x 2 grid, square picture. Modern Korean webtoon style, attractive and full of charm at any age, half body from the top of the hair to just below the waist. Lively acting: every cell has its own pose, with a clear tilt of the head, moving shoulders and well-drawn hands, like the woman with the map in the reference.
The person: a cheerful Thai food-delivery rider, a man of 25, messy dark-brown hair a little flattened by a helmet, tanned warm skin, a green and dark-grey rider jacket with a high collar, half-finger gloves, a plain green helmet held under one arm.
Exactly the same person in all four cells: same face, same hair, same clothes, same size, head at the same height. Only the expression and the pose change:
top left = easy friendly grin, helmet under his arm
top right = big happy laugh, waving with his free hand
bottom left = surprised, mouth open, looking at the phone in his hand
bottom right = in a hurry and a little annoyed, brows down, pointing to the side with his thumb
The whole head and both shoulders fit inside the cell with a clear gap above the hair and at both sides; the body is cut off straight by the bottom edge of the cell. Nothing crosses into the next cell.
Fully dressed, natural and friendly. No weapons. Plain flat bright green (#00ff00) background everywhere, no green light on the person, any green clothes are a dark muted green, no outline glow, no shadow behind, no frame, no grid lines, no text, no letters, no numbers, no logo, badges and papers are blank.
```

## 4. 🥣 ตาผล (ขอทาน)
คุณตาที่นั่งอยู่แถวจัตุรัส · ไฟล์ `portrait_beggar_phon` · แนบ `tools/sheets/portraits/ref_style.png`
```
Use the attached picture as the exact style reference: draw the new person as if the same artist drew them on the same day. Copy its style only, not its people or their clothes: clean confident dark line art, thicker on the outside and thin inside; glossy hair in big locks with soft highlights; large expressive eyes with fine lashes; a soft blush on the cheeks; smooth skin with gentle two-step shading; crisp cloth folds; warm natural colours.
A character sheet for a cozy life-sim game set in a small Thai town: ONE person, shown four times in a 2 x 2 grid, square picture. Modern Korean webtoon style, attractive and full of charm at any age, half body from the top of the hair to just below the waist. Lively acting: every cell has its own pose, with a clear tilt of the head, moving shoulders and well-drawn hands, like the woman with the map in the reference.
The person: a gentle old Thai man of 70 who lives on the street, thin, long untidy grey hair and a short grey beard, sun-browned wrinkled skin, warm bright eyes, a faded brown shirt with neat patches, an old checked cloth (Thai pha khao ma) over one shoulder.
Exactly the same person in all four cells: same face, same hair, same clothes, same size, head at the same height. Only the expression and the pose change:
top left = quiet kind smile, holding an empty tin bowl in both hands
top right = touched and grateful, eyes almost closed, palms together
bottom left = surprised, eyebrows high, looking into his bowl
bottom right = grumpy old-man pout, arms folded over the bowl
The whole head and both shoulders fit inside the cell with a clear gap above the hair and at both sides; the body is cut off straight by the bottom edge of the cell. Nothing crosses into the next cell.
Fully dressed, natural and friendly. No weapons. Plain flat bright green (#00ff00) background everywhere, no green light on the person, any green clothes are a dark muted green, no outline glow, no shadow behind, no frame, no grid lines, no text, no letters, no numbers, no logo, badges and papers are blank.
```

## 5. 👮 ดาบชัย (สายตรวจเมือง)
ตำรวจรุ่นใหญ่ เดินตรวจในเมือง · ไฟล์ `portrait_police_chai` · แนบ `tools/sheets/portraits/ref_police.png`
```
Use the attached picture as the exact style reference: draw the new person as if the same artist drew them on the same day. Copy its style only, not its people or their clothes: clean confident dark line art, thicker on the outside and thin inside; glossy hair in big locks with soft highlights; large expressive eyes with fine lashes; a soft blush on the cheeks; smooth skin with gentle two-step shading; crisp cloth folds; warm natural colours.
A character sheet for a cozy life-sim game set in a small Thai town: ONE person, shown four times in a 2 x 2 grid, square picture. Modern Korean webtoon style, attractive and full of charm at any age, half body from the top of the hair to just below the waist. Lively acting: every cell has its own pose, with a clear tilt of the head, moving shoulders and well-drawn hands, like the woman with the map in the reference.
The person: an experienced Thai patrol policeman of 50, sturdy, short black hair going grey at the temples, a thick black moustache, tanned skin, the same brown Thai police uniform as the two officers in the reference, a radio on the shoulder, no cap.
Exactly the same person in all four cells: same face, same hair, same clothes, same size, head at the same height. Only the expression and the pose change:
top left = calm steady look, one hand on his belt
top right = hearty laugh, eyes closed, hand on his belly
bottom left = alert and surprised, talking into the shoulder radio
bottom right = strict stare, arms folded
The whole head and both shoulders fit inside the cell with a clear gap above the hair and at both sides; the body is cut off straight by the bottom edge of the cell. Nothing crosses into the next cell.
Fully dressed, natural and friendly. No weapons. Plain flat bright green (#00ff00) background everywhere, no green light on the person, any green clothes are a dark muted green, no outline glow, no shadow behind, no frame, no grid lines, no text, no letters, no numbers, no logo, badges and papers are blank.
```

## 6. 👮 จ่าแดง (สายตรวจ)
ตำรวจหนุ่มไฟแรง เดินตรวจในเมือง · ไฟล์ `portrait_police_daeng` · แนบ `tools/sheets/portraits/ref_police.png`
```
Use the attached picture as the exact style reference: draw the new person as if the same artist drew them on the same day. Copy its style only, not its people or their clothes: clean confident dark line art, thicker on the outside and thin inside; glossy hair in big locks with soft highlights; large expressive eyes with fine lashes; a soft blush on the cheeks; smooth skin with gentle two-step shading; crisp cloth folds; warm natural colours.
A character sheet for a cozy life-sim game set in a small Thai town: ONE person, shown four times in a 2 x 2 grid, square picture. Modern Korean webtoon style, attractive and full of charm at any age, half body from the top of the hair to just below the waist. Lively acting: every cell has its own pose, with a clear tilt of the head, moving shoulders and well-drawn hands, like the woman with the map in the reference.
The person: an eager young Thai patrol policeman of 27, slim and fit, very short black hair, clean-shaven, warm skin, bright eyes, the same brown Thai police uniform as the two officers in the reference, a plain red whistle cord on the shoulder, a brown police cap.
Exactly the same person in all four cells: same face, same hair, same clothes, same size, head at the same height. Only the expression and the pose change:
top left = bright confident smile, standing straight
top right = happy salute with a wide smile
bottom left = shocked, holding his cap with one hand
bottom right = serious, whistle held near his mouth, other palm out as if saying stop
The whole head and both shoulders fit inside the cell with a clear gap above the hair and at both sides; the body is cut off straight by the bottom edge of the cell. Nothing crosses into the next cell.
Fully dressed, natural and friendly. No weapons. Plain flat bright green (#00ff00) background everywhere, no green light on the person, any green clothes are a dark muted green, no outline glow, no shadow behind, no frame, no grid lines, no text, no letters, no numbers, no logo, badges and papers are blank.
```

## 7. 👮 จ่าต้น (สายตรวจหมู่บ้าน)
ตำรวจใจดีของหมู่บ้าน · ไฟล์ `portrait_police_ton` · แนบ `tools/sheets/portraits/ref_police.png`
```
Use the attached picture as the exact style reference: draw the new person as if the same artist drew them on the same day. Copy its style only, not its people or their clothes: clean confident dark line art, thicker on the outside and thin inside; glossy hair in big locks with soft highlights; large expressive eyes with fine lashes; a soft blush on the cheeks; smooth skin with gentle two-step shading; crisp cloth folds; warm natural colours.
A character sheet for a cozy life-sim game set in a small Thai town: ONE person, shown four times in a 2 x 2 grid, square picture. Modern Korean webtoon style, attractive and full of charm at any age, half body from the top of the hair to just below the waist. Lively acting: every cell has its own pose, with a clear tilt of the head, moving shoulders and well-drawn hands, like the woman with the map in the reference.
The person: a soft-hearted Thai village policeman of 38, round face and round belly, short black hair under no cap, light warm skin, rosy cheeks, the same brown Thai police uniform as the two officers in the reference with the sleeves rolled up, a plain green neck scarf.
Exactly the same person in all four cells: same face, same hair, same clothes, same size, head at the same height. Only the expression and the pose change:
top left = friendly sleepy smile, holding a small torch
top right = delighted, holding a small bag of Thai sweets
bottom left = surprised, dropping his jaw, torch raised
bottom right = trying to look strict but still soft, hands on his hips
The whole head and both shoulders fit inside the cell with a clear gap above the hair and at both sides; the body is cut off straight by the bottom edge of the cell. Nothing crosses into the next cell.
Fully dressed, natural and friendly. No weapons. Plain flat bright green (#00ff00) background everywhere, no green light on the person, any green clothes are a dark muted green, no outline glow, no shadow behind, no frame, no grid lines, no text, no letters, no numbers, no logo, badges and papers are blank.
```

## 8. 🍽️ น้องฝน (เด็กเสิร์ฟ)
เดินเสิร์ฟในร้านอาหาร (คนละคนกับน้องฝนร้านสะดวกซื้อ) · ไฟล์ `portrait_waiter_fon` · แนบ `tools/sheets/portraits/ref_style.png`
```
Use the attached picture as the exact style reference: draw the new person as if the same artist drew them on the same day. Copy its style only, not its people or their clothes: clean confident dark line art, thicker on the outside and thin inside; glossy hair in big locks with soft highlights; large expressive eyes with fine lashes; a soft blush on the cheeks; smooth skin with gentle two-step shading; crisp cloth folds; warm natural colours.
A character sheet for a cozy life-sim game set in a small Thai town: ONE person, shown four times in a 2 x 2 grid, square picture. Modern Korean webtoon style, attractive and full of charm at any age, half body from the top of the hair to just below the waist. Lively acting: every cell has its own pose, with a clear tilt of the head, moving shoulders and well-drawn hands, like the woman with the map in the reference.
The person: a lively young Thai waitress, a woman of 22, black hair in a high ponytail with a red hair tie, light warm skin, freckles, a white short-sleeved shirt buttoned up, a black apron, a small plain notepad in the apron pocket.
Exactly the same person in all four cells: same face, same hair, same clothes, same size, head at the same height. Only the expression and the pose change:
top left = welcoming smile, holding a round empty tray against her chest
top right = cheerful wink, carrying a bowl of noodles on the tray
bottom left = panicking, the tray tilting, eyes wide
bottom right = pouting, tray under her arm, one hand on her hip
The whole head and both shoulders fit inside the cell with a clear gap above the hair and at both sides; the body is cut off straight by the bottom edge of the cell. Nothing crosses into the next cell.
Fully dressed, natural and friendly. No weapons. Plain flat bright green (#00ff00) background everywhere, no green light on the person, any green clothes are a dark muted green, no outline glow, no shadow behind, no frame, no grid lines, no text, no letters, no numbers, no logo, badges and papers are blank.
```

## 9. 🎫 คนขายลอตเตอรี่
เดินรอบน้ำพุ มีแต่ตัวเล็กในเกม · ไฟล์ `portrait_lotto_seller` · แนบ `tools/sheets/portraits/ref_lotto_seller.png`
```
Use the attached picture as the exact style reference: draw the new person as if the same artist drew them on the same day. Copy its style only, not its people or their clothes: clean confident dark line art, thicker on the outside and thin inside; glossy hair in big locks with soft highlights; large expressive eyes with fine lashes; a soft blush on the cheeks; smooth skin with gentle two-step shading; crisp cloth folds; warm natural colours. The small pixel figure on the left shows this person's clothes: keep the same hat, hair and colours, but draw the person in the style of the pictures on the right.
A character sheet for a cozy life-sim game set in a small Thai town: ONE person, shown four times in a 2 x 2 grid, square picture. Modern Korean webtoon style, attractive and full of charm at any age, half body from the top of the hair to just below the waist. Lively acting: every cell has its own pose, with a clear tilt of the head, moving shoulders and well-drawn hands, like the woman with the map in the reference.
The person: a friendly Thai lottery-ticket seller, a woman of 45, long dark-brown hair, tanned skin, a wide camouflage sun hat, a green face cloth pulled down under her chin so the whole face is seen, a long-sleeved blue checked shirt, an orange and yellow vest, a wooden tray of plain coloured paper slips hanging from her neck.
Exactly the same person in all four cells: same face, same hair, same clothes, same size, head at the same height. Only the expression and the pose change:
top left = warm inviting smile, both hands on the tray
top right = excited, holding up one plain paper slip
bottom left = amazed, hand on her cheek
bottom right = teasing doubtful look, one eyebrow up, wagging a finger
The whole head and both shoulders fit inside the cell with a clear gap above the hair and at both sides; the body is cut off straight by the bottom edge of the cell. Nothing crosses into the next cell.
Fully dressed, natural and friendly. No weapons. Plain flat bright green (#00ff00) background everywhere, no green light on the person, any green clothes are a dark muted green, no outline glow, no shadow behind, no frame, no grid lines, no text, no letters, no numbers, no logo, badges and papers are blank.
```

## 10. 🧿 หมอผีสายดำ
คนลึกลับที่รับศิษย์หมอผี · ไฟล์ `portrait_shaman_black` · แนบ `tools/sheets/portraits/ref_shaman_black.png`
```
Use the attached picture as the exact style reference: draw the new person as if the same artist drew them on the same day. Copy its style only, not its people or their clothes: clean confident dark line art, thicker on the outside and thin inside; glossy hair in big locks with soft highlights; large expressive eyes with fine lashes; a soft blush on the cheeks; smooth skin with gentle two-step shading; crisp cloth folds; warm natural colours. The small pixel figure on the left shows this person's clothes: keep the same hair and colours, but draw the person in the style of the pictures on the right.
A character sheet for a cozy life-sim game set in a small Thai town: ONE person, shown four times in a 2 x 2 grid, square picture. Modern Korean webtoon style, attractive and full of charm at any age, half body from the top of the hair to just below the waist. Lively acting: every cell has its own pose, with a clear tilt of the head, moving shoulders and well-drawn hands, like the woman with the map in the reference.
The person: a mysterious Thai folk shaman, a man of 60 who looks strong for his age, short spiky silver-white hair, a short white beard, brown skin, deep-set sharp dark eyes, a black collarless traditional shirt with a dark-red sash and a dark-red shoulder strap, a string of dark wooden beads around his neck.
Exactly the same person in all four cells: same face, same hair, same clothes, same size, head at the same height. Only the expression and the pose change:
top left = unreadable cool stare, beads in one hand
top right = crooked knowing smile, chin up
bottom left = one eyebrow raised high, leaning back a little
bottom right = dark frown, one open hand reaching out towards us
The whole head and both shoulders fit inside the cell with a clear gap above the hair and at both sides; the body is cut off straight by the bottom edge of the cell. Nothing crosses into the next cell.
Fully dressed, natural and friendly. No weapons. Plain flat bright green (#00ff00) background everywhere, no green light on the person, any green clothes are a dark muted green, no outline glow, no shadow behind, no frame, no grid lines, no text, no letters, no numbers, no logo, badges and papers are blank.
```

## 11. 🕯️ คนใส่ฮู้ด (❓ ไม่ระบุชื่อ)
ยืนรอที่ทางเข้าวัดวันที่ 2 ของผู้เล่นใหม่ · ไฟล์ `portrait_hooded` · แนบ `tools/sheets/portraits/ref_hooded.png`
```
Use the attached picture as the exact style reference: draw the new person as if the same artist drew them on the same day. Copy its style only, not its people or their clothes: clean confident dark line art, thicker on the outside and thin inside; glossy hair in big locks with soft highlights; large expressive eyes with fine lashes; a soft blush on the cheeks; smooth skin with gentle two-step shading; crisp cloth folds; warm natural colours. The small pixel figure on the left shows this person's clothes: keep the same hair and colours, but draw the person in the style of the pictures on the right.
A character sheet for a cozy life-sim game set in a small Thai town: ONE person, shown four times in a 2 x 2 grid, square picture. Modern Korean webtoon style, attractive and full of charm at any age, half body from the top of the hair to just below the waist. Lively acting: every cell has its own pose, with a clear tilt of the head, moving shoulders and well-drawn hands, like the woman with the map in the reference.
The person: a mysterious stranger, a slim young man of about 25, pale light skin, messy dark-brown fringe falling over the forehead, calm tired brown eyes, a deep dark-grey hood pulled up over the head, a loose worn dark-grey hooded cloak-coat down to the hips, closed at the front with two pale cords, one small plain paper patch sewn on the chest pocket, an old iron lantern with a small warm candle flame. The hood throws a soft shadow over the brow, but both eyes and the whole face stay clearly visible. The hood is up in all four cells.
Exactly the same person in all four cells: same face, same hair, same clothes, same size, head at the same height. Only the expression and the pose change:
top left = quiet unreadable look, lantern held up at chest height
top right = a faint secret half-smile, one finger to his lips as if keeping a secret
bottom left = startled, eyes wide, looking to the side, the lantern swinging and its flame blown out
bottom right = grave and sad warning look, brows drawn together, one hand holding the edge of the hood
The whole head and both shoulders fit inside the cell with a clear gap above the hair and at both sides; the body is cut off straight by the bottom edge of the cell. Nothing crosses into the next cell.
Fully dressed, mysterious but gentle, not scary. The only light on him from the lantern is a soft warm touch on the hand and cloak, no glow in the air. No weapons. Plain flat bright green (#00ff00) background everywhere, no green light on the person, any green clothes are a dark muted green, no outline glow, no shadow behind, no frame, no grid lines, no text, no letters, no numbers, no logo, badges and papers are blank.
```

## 12. 🌊 ตัวละครใหม่: หนุ่มไลฟ์การ์ด (บทในอนาคต)
ชื่อชั่วคราว "พี่คลื่น" · ไฟล์ `portrait_newman` · แนบ `tools/sheets/portraits/ref_newman.png` · **ได้รูปและใส่ในเกมแล้ว 24 ธ.ค.** (`server/klun.js`)
```
Use the attached picture as the exact style reference: draw the new person as if the same artist drew them on the same day. Copy its style only, not its people or their clothes: clean confident dark line art, thicker on the outside and thin inside; glossy hair in big locks with soft highlights; large expressive eyes with fine lashes; a soft blush on the cheeks; smooth skin with gentle two-step shading; crisp cloth folds; warm natural colours.
A character sheet for a cozy life-sim game set in a small Thai town: ONE person, shown four times in a 2 x 2 grid, square picture. Modern Korean webtoon style, attractive and full of charm at any age, half body from the top of the hair to just below the waist. Lively acting: every cell has its own pose, with a clear tilt of the head, moving shoulders and well-drawn hands, like the woman with the map in the reference.
The person: a very handsome Thai man of 28, a beach lifeguard, tall with broad shoulders and a lean athletic body, clearly defined chest and six-pack abs, sun-tanned skin, strong jaw, straight nose, warm deep-set brown eyes, thick dark eyebrows, short black hair swept back and a little wet with a few loose strands on the forehead, a small scar through the left eyebrow. He wears a plain sand-coloured short-sleeved beach shirt, open at the front, navy knee-length swim shorts with a plain white drawstring, a plain whistle on a red cord around his neck.
Exactly the same person in all four cells: same face, same hair, same clothes, same size, head at the same height. Only the expression and the pose change:
top left = calm confident half-smile, one thumb hooked in the open shirt, the other arm relaxed
top right = bright laughing smile, one hand running through his hair
bottom left = surprised and alert, eyes wide, looking to the side, one hand catching the whistle
bottom right = serious protective look, brows down, arms folded below the chest
The whole head and both shoulders fit inside the cell with a clear gap above the hair and at both sides; the body is cut off straight by the bottom edge of the cell. Nothing crosses into the next cell.
Sporty and natural like the hero of a sports webtoon, a healthy adult athlete, tasteful, not posing seductively. No weapons. Plain flat bright green (#00ff00) background everywhere, no green light on the person, any green clothes are a dark muted green, no outline glow, no shadow behind, no frame, no grid lines, no text, no letters, no numbers, no logo, badges and papers are blank.
```
