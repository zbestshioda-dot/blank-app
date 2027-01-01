# 🎡 วงล้อธรรมดาในหน้าต่างกาชา (1 ม.ค. · เจ้าของสั่งให้ Codex วาด)

**ทำไม:** วงล้อใช้งานได้แล้ว แต่ภาพตอนนี้วาดด้วยโค้ด ยังเรียบไป อยากให้สวยเข้าชุดกับตู้กาชาและเมือง **ไม่ลอกภาพของเกมอื่น**
ของรางวัล ตัวเลข และคำว่า "หมุน" เกมใส่เอง ในภาพห้ามมี

## Codex ทำอะไร
1. `git fetch origin claude/wonderful-tesla-sk62mh` แล้วแตก branch `codex/wheel` จากตรงนั้น
2. ใช้สกิล **Agent Sprite Forge** (`generate2dsprite`) วาด 4 ภาพตามกล่องข้างล่าง ทุกภาพแนบ `tools/sheets/ref_wheel.png` · ภาพที่ 4 แนบ `public/assets/paper/fair.webp` เพิ่ม
3. ภาพ 1–3 ลบพื้นด้วย `soft_matte` ใน `generate2dsprite/scripts/forge_matte.py` `key=(0,255,255)` ดูผลบนพื้นครีมและพื้นเข้ม ต้องไม่มีขอบฟ้า
4. ตรวจตาม "ดูก่อนรับ" ไม่ผ่านภาพไหน วาดใหม่เฉพาะภาพนั้น
5. บันทึกใน `tools/sheets/`: `wheel_disc.png` `wheel_hub.png` `wheel_pointer.png` (พื้นใส) `wheel_scene.png` (เต็มภาพ) **ไม่แก้ไฟล์อื่น**
6. commit 4 ไฟล์ แล้ว push ไปที่ branch `codex/wheel` เท่านั้น ห้าม push `main` · Claude จะใส่เกมต่อ

## 1. ตัววงล้อ (ส่วนที่หมุน) → `wheel_disc.png` · 1536x1536
```
One prize wheel for a cozy 2D pixel art Thai town game. The attached board: the left picture is the OLD wheel, use it only for the layout; the gumball machine and the icons beside it are the STYLE to match: warm colours, chunky shapes, dark brown outline, light from the top left, the same pixel size.
Seen exactly from the front, a perfect circle, no tilt, no perspective, centered, filling 94 percent of the square picture.
RIM: a wide carved teak wood ring, warm brown, with a thin gold line inside and outside. On the rim exactly 8 round gold studs, one at each line between two fields, and between them small carved Thai lotus petals in the wood.
FIELDS: exactly 8 equal fields, every one 45 degrees wide. One field is centered at the very top (12 o'clock), so the lines between the fields stand at 22.5, 67.5, 112.5 ... degrees. Colours take turns: warm cream, deep sea blue-teal, cream, teal ... The top field is cream. Thin gold lines with a dark edge between the fields. Inside each field only a soft darker shade near the rim and a faint thin gold ornament near the middle; the rest of every field is plain and EMPTY: the game puts the prizes there.
MIDDLE: a flat dark brown round hole with a gold ring, 30 percent of the wheel's width, empty: the button covers it.
The wheel looks the same when turned by 90 degrees. Even light without one big highlight, because it turns.
Clean crisp pixel art, hard edges. Flat solid cyan #00FFFF background. No pointer, no stand, no prizes, no text, no letters, no numbers, no people, no shadow on the ground, no watermark.
```

## 2. ปุ่มกลางวง (ไม่หมุน) → `wheel_hub.png` · 1024x1024
```
One big round push button for the middle of the wheel, same artist and same style as the attached board.
Seen exactly from the front, a perfect circle, centered, filling 92 percent of the square. A gold ring with 8 tiny lotus petals carved around it, inside it a glossy deep red lacquer dome, lighter at the top left, darker at the bottom. The middle 70 percent of the dome is calm and EMPTY: the game writes a word on it.
Clean crisp pixel art, hard edges, dark brown outline. Flat solid cyan #00FFFF background. No text, no letters, no icon, no shadow on the ground, no watermark.
```

## 3. ตัวชี้ (ไม่หมุน) → `wheel_pointer.png` · 1024x1024
```
One pointer that sits on the top edge of the prize wheel, same artist and same style as the attached board.
Seen from the front, upright, its sharp tip pointing straight DOWN, centered, the same on the left and the right side, about 7 wide to 8 high, filling 88 percent of the height. A chunky gold drop shaped like an upside-down lotus bud, one round red gem in its middle.
Clean crisp pixel art, hard edges, dark brown outline. Flat solid cyan #00FFFF background. No text, no shadow, no wheel, no watermark.
```

## 4. ฉากหลังวงล้อ → `wheel_scene.png` · 1536x1536 เต็มภาพ
```
A background picture for a game window: a small Thai temple fair in the evening, same town and same style as the attached picture of the fair.
Warm orange and violet sky just after sunset, strings of round paper lanterns and little flags across the top corners, wooden stalls with striped cloth roofs on the left and right edges, soft lights, some palm trees far away, a clean wooden stage floor along the bottom.
The whole middle (a circle of 75 percent of the width) is calm, soft and a little darker, with no objects and no bright spots: a big wheel stands there. The interesting things are only at the edges and corners. The bottom 20 percent is simple dark wood, so light words can be read on it.
Clean pixel art, one pixel size in the whole picture. No wheel, no people, no animals, no text, no letters, no signs with words, no logo, no frame, no watermark.
```

## ดูก่อนรับ
- [ ] วงล้อกลมจริง อยู่กลางภาพ **8 ช่องเท่ากัน** ช่องบนสุดสีครีมอยู่ตรง 12 นาฬิกาพอดี (หมุนภาพ 90 องศาทับกันแล้วเส้นต้องตรง คลาดไม่เกิน 1 องศา)
- [ ] ในช่องว่างจริง ไม่มีของ ตัวเลข หรือตัวหนังสือปลอม
- [ ] ปุ่มกับตัวชี้ลายมือเดียวกับวงล้อ ปลายตัวชี้ชี้ลงตรงกลาง
- [ ] ย่อวงล้อเหลือกว้าง 300 พิกเซลแล้วยังคม ไม่รก
- [ ] ฉากหลังตรงกลางเรียบ วางวงล้อทับแล้ววงล้อเด่นกว่าฉาก

## ตอนใส่เกม (Claude)
**ใส่แล้ว 2 ม.ค. ผ่านทั้ง 4 ภาพ** ตัดด้วย `python3 tools/wheel_art.py` · ด้านล่างคือแผนเดิม
ขนาดบนจอ: วงล้อ 300 · ปุ่ม 88 · ตัวชี้ 40x46 (css px) `tools/pixel_set.py fit` ชุดสี `tools/palette.png` → ทับ `public/assets/gacha/{wheel,hub,pointer}.webp` + `scene.webp` เป็นพื้นของ `.gwBox` · ขึ้นเลข `?v=` ใน `public/gwheel.js` · ช่องเบี้ยว = ใช้ขอบไม้ของ Codex แล้ววาดช่องด้วย `tools/wheel_art.py`
