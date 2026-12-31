# พาสเมือง ม.ค. 2570: งานวัดปีใหม่ (31 ธ.ค. 2569)

## ออร่าชุด ม.ค. (`fair_fx.png`, `fair_ring.png`)
1. พลุ: พื้นดำล้วน 8 ช่อง x 3 แถว (ทอง เขียวหัวเป็ด ชมพู) ใช้แทน `fairBurst` ใน `public/fairfx.js`
2. พวงมาลัยกับโคมลอย: พื้นชมพู ใช้แทน `fairGold` `fairJas` `fairLamp`


ชุด = ขั้น 30 พรีเมียม (`passjan`, หญิง `fpassjan` ผ่าน `FEM_ART`) · สัตว์ = แพะมงคลปีมะแม (`luckygoat`) เสนอไว้ขั้น 20 พรีเมียม รอเจ้าของยืนยัน (`PASS.prem` ยังให้สัตว์ไม่ได้ ต้องเพิ่มใน `server/town_pass.js`)

## 1) ชุดชาย: แนบ `tools/art_src/newchar/body.jpg` → ได้ภาพชื่อ `passjan.jpg`
```
Use the attached sprite sheet as the EXACT body template: the same chibi body, same size and proportions, same poses, same layout of 3 columns x 6 rows (row 1 walk down, row 2 walk up, row 3 walk left, row 4 arms raised walking down, row 5 arms raised walking up, row 6 arms raised walking left; 3 frames per row). Only dress it.
Outfit: Thai New Year temple fair, young man: deep teal Thai silk short-sleeve shirt with a mandarin collar, gold trim and small gold firework embroidery, wide gold sash at the waist, cream traditional trousers, brown sandals, a garland of white jasmine and yellow marigold around the neck.
Keep the head BALD and the face BLANK (no eyes, no mouth, no hair): the face and hair are added in the game.
The outfit is identical in every frame. No red, pink or purple anywhere on the outfit.
Pixel art, cozy top-down life-sim RPG style, 1px dark outline, soft warm muted colours, portrait 3:4 image, flat solid magenta background (#C51658), no text, no labels, no shadow, nothing touching the cell edges.
```

## 2) ชุดหญิง: แนบ `tools/art_src/newchar/body.jpg` → ได้ภาพชื่อ `fpassjan.jpg`
```
Use the attached sprite sheet as the EXACT body template: the same chibi body, same size and proportions, same poses, same layout of 3 columns x 6 rows (row 1 walk down, row 2 walk up, row 3 walk left, row 4 arms raised walking down, row 5 arms raised walking up, row 6 arms raised walking left; 3 frames per row). Only dress it.
Outfit: Thai New Year temple fair, young woman: deep teal Thai silk short-sleeve blouse with gold trim and small gold firework embroidery, wide gold belt, knee-length cream and gold Thai silk skirt with a patterned hem, brown sandals, a garland of white jasmine and yellow marigold around the neck.
Keep the head BALD and the face BLANK (no eyes, no mouth, no hair): the face and hair are added in the game.
The outfit is identical in every frame. No red, pink or purple anywhere on the outfit.
Pixel art, cozy top-down life-sim RPG style, 1px dark outline, soft warm muted colours, portrait 3:4 image, flat solid magenta background (#C51658), no text, no labels, no shadow, nothing touching the cell edges.
```

## 3) แพะมงคลปีมะแม: ไม่ต้องแนบอะไร → ได้ภาพชื่อ `pet_luckygoat.jpg`
```
Pixel art pet sprite sheet, ONE single row of 12 frames, evenly spaced, the same small animal at the same size in every frame: frames 1-4 walking toward the viewer (front view), frames 5-8 walking away (back view), frames 9-12 walking to the RIGHT (side view).
A cute chibi baby goat, lucky charm of the Thai Year of the Goat: fluffy cream-white wool, two small golden curled horns, big friendly dark eyes, a garland of yellow marigold and white jasmine around the neck with one small golden bell, tiny golden hooves, short fluffy tail.
The garland, bell and horns are the same in every frame, the legs change step in every frame.
Cozy top-down life-sim RPG style, big head, 1px dark brown outline, flat shading with one highlight and one shadow tone, soft warm colours, wide landscape image, flat solid magenta background (#FF00FF), no pink or purple on the goat, no text, no labels, no shadow, frames never touch each other.
```

---

# พรอมต์ gen รูป: พาสเมือง + แพ็กมือใหม่

ได้รูปแล้ว อัปโหลดผ่าน GitHub ตามชื่อไฟล์ด้านล่าง แล้วพิมพ์บอกว่า "ชุดใหม่ พาสธันวา" ระบบจะใส่ชุดให้เป็นรางวัลขั้น 30 ของสายพรีเมียมเอง

## 1) ชุดพาสเดือนธันวา (ผู้ชาย) → `tools/sheets/fashion_passdec.jpg`
```
Pixel art chibi character sprite sheet, 3x3 grid: row 1 front walk 3 frames, row 2 back walk 3 frames, row 3 side walk facing right 3 frames,
plain beige background, cozy top-down life-sim RPG style, big head about 40% of height, 1px dark brown outline,
flat shading with one highlight and one shadow tone, no anti-aliasing, soft warm colours, same size and proportions in every frame,
no text, no shadow. A young man in a luxurious winter festival outfit: long royal-blue coat with white fluffy fur trim and gold buttons,
small golden star badge on the chest, red knitted scarf, white gloves, dark blue trousers, brown winter boots, tiny snowflake sparkles on the coat.
```

## 2) ชุดพาสเดือนธันวา (ผู้หญิง) → `tools/sheets/fashion_fpassdec.jpg`
```
Pixel art chibi character sprite sheet, 3x3 grid: row 1 front walk 3 frames, row 2 back walk 3 frames, row 3 side walk facing right 3 frames,
plain beige background, cozy top-down life-sim RPG style, big head about 40% of height, 1px dark brown outline,
flat shading with one highlight and one shadow tone, no anti-aliasing, soft warm colours, same size and proportions in every frame,
no text, no shadow. A young woman in a luxurious winter festival outfit: knee-length royal-blue coat dress with white fluffy fur trim
and gold buttons, small golden star badge, red knitted scarf, white earmuffs, white gloves, white tights, brown winter boots,
tiny snowflake sparkles on the dress.
```

## 3) ไอคอนปุ่มพาส (ถ้าอยากเปลี่ยนจากอีโมจิ 🎟️) → `public/assets/ui/b_pass.png`
```
Pixel art game UI icon, single object centered, transparent background, cozy life-sim RPG style, 1px dark brown outline,
flat shading with one highlight, soft warm colours, no text, no shadow. A golden ticket with a small crown on top,
red ribbon, little sparkles around it, 128x128.
```

## 4) ภาพแบนเนอร์แพ็กมือใหม่ (ไม่บังคับ) → `public/assets/ui/starter.png`
```
Pixel art game item illustration, transparent background, cozy life-sim RPG style, 1px dark brown outline, soft warm colours,
no text, no shadow. An open pastel gift box with a pink ribbon, a pile of shiny blue diamonds spilling out,
and two speckled mystery pet eggs (one cream with brown spots, one mint with white spots) sitting beside it, small sparkles.
```

เคล็ดลับ: ถ้า AI ทำพื้นหลังเป็นตารางหมากรุกปลอม ไม่เป็นไร เครื่องมือของเกมลบให้เอง ขอแค่ทุกช่องตัวละครมีขนาดเท่ากัน
