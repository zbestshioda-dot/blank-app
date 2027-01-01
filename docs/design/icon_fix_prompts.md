# ไอคอนเที่ยวเมือง LifeWork และไอคอนที่ยังไม่เข้าชุด (1 ม.ค. · เจ้าของสั่งให้ Codex วาดด้วย Agent Sprite Forge)

ใบสั่งที่สี่ ต่อจาก `book_icons_prompts.md` · ไอคอนแอป 3 อัน + 1 แผ่น 36 ช่อง · ลายมือเดียวกับของที่ Codex ทำเสร็จแล้ว

## ผลตรวจไอคอนทั้งเกม
| กลุ่ม | ผล |
|---|---|
| แอปมือถือ (`phapp2/`) | **เที่ยวเมือง** ตราไปรษณีย์ลายละเอียดเล็กเกิน สีหมอง กรอบคนละแบบ · **LifeWork** กระเป๋าเล็ก สีจืด · **ไรเดอร์** พิกเซลหยาบกว่าเพื่อน กรอบไม่เงา = วาดใหม่ 3 อัน ที่เหลือเข้าชุด |
| อีโมจิในเกม (`icons.webp`) | 36 อันในแผ่นนี้: รูปคน 12 อันเป็นภาพตัวละครย่อจนดูไม่ออก อีก 24 อันหมอง เบลอ หรือเป็นของผิดอย่าง (ตรีศูลเป็นไหมพรม ลูกปัดตาเป็นหม้อ หมวกเป็นชั้นวาง โซ่เป็นถาดแว่น) |
| ผลไม้ อาหารทะเล และของที่มีรูปดีใน `items2/` `nlt/act/` `hud/` อยู่แล้ว | ไม่ต้องวาด Claude เปลี่ยนไปใช้รูปนั้น (รายการท้ายไฟล์) |
| HUD โปรไฟล์ สมุดชีวิต ร้านคริสตัล ปุ่มงาน ของในกระเป๋า | เข้าชุดแล้ว |
| สัตว์เลี้ยง เฟอร์นิเจอร์ กรอบ ปุ่มไม้ ตู้กาชาใบใหญ่ | เป็นภาพของระบบนั้นเอง ไม่แตะ |

## Codex ทำอะไร
1. `git fetch origin claude/wonderful-tesla-sk62mh` แล้วแตก branch `codex/icons2` จากตรงนั้น
2. ใช้สกิล **Agent Sprite Forge** (`generate2dsprite`) วาดตามกล่องข้างล่าง แนบภาพอ้างอิงที่บอกไว้ทุกครั้ง
3. ลบพื้นด้วย `soft_matte` ใน `generate2dsprite/scripts/forge_matte.py` `key=(255,0,255)` ดูผลบนพื้นครีมและพื้นน้ำตาลเข้ม ต้องไม่มีขอบชมพู · ช่องไหนไม่ผ่านวาดเฉพาะช่องนั้นใหม่
4. บันทึกพื้นใส 4 ไฟล์ใน `tools/sheets/`: `app_tour.png` `app_lifework.png` `app_rider2.png` `emo_f.png` **ไม่แก้ไฟล์อื่นของเกม**
5. commit ไฟล์ภาพ แล้ว push ไปที่ branch `codex/icons2` เท่านั้น ห้าม push `main` · Claude จะใส่เกมต่อ

## 1. แอปเที่ยวเมือง → `app_tour.png` (จัตุรัส อย่างน้อย 512x512) · แนบ `tools/sheets/ref_app_b.png`
```
One phone app icon for a cozy 2D pixel art Thai town game: the town book app, where players collect a stamp for every place they visit.
The attached board: the TOP ROW shows the other apps of the same phone. Match them exactly: the same rounded square tile, the same corner size, the same thin dark outline, the same light rim and glossy top, the same thick dark outline round the picture, the same pixel size, the same amount of empty space round it. It must look like the eighth tile of that row. Old tile A is too detailed and dull: keep only its idea and its sea green tile colour, but brighter.
THE TILE: bright sea green, clearly different from the blue and the green tiles. On it, centered and big, filling about 80 percent: one chubby cream postage stamp with a few big scalloped teeth, tilted a little. On the stamp a very simple ferris wheel: one thick red ring, four thick spokes, six big round cabins in yellow, blue and red, two thick legs, light sky behind it. At the lower right corner, overlapping the stamp, one round red ink seal with a big white check mark.
One tile only, filling the picture except for a thin margin. Clear at 48 pixels wide: few big shapes, no thin lines.
Clean crisp pixel art, hard edges. Flat solid magenta #FF00FF background outside the tile. Nothing pink or magenta in the tile. No shadow outside the tile, no text, no letters, no numbers, no watermark.
```

## 2. แอป LifeWork → `app_lifework.png` (จัตุรัส อย่างน้อย 512x512) · แนบ `tools/sheets/ref_app_b.png`
```
One phone app icon for a cozy 2D pixel art Thai town game: the LifeWork app, where players hire each other for small jobs.
The attached board: the TOP ROW shows the other apps of the same phone. Match them exactly: the same rounded square tile, the same corner size, the same thin dark outline, the same light rim and glossy top, the same thick dark outline round the picture, the same pixel size, the same amount of empty space round it. It must look like the eighth tile of that row. Old tile B is small, pale and flat: keep only its subject and its blue tile colour, but fresher.
THE TILE: bright azure blue. On it, centered and big, filling about 80 percent: a chubby warm orange-brown leather briefcase with a thick handle, a light shine on the upper left, a big gold clasp and gold corners. In front of its lower right corner one big round gold coin with a raised star. Two short yellow spark lines above the handle.
One tile only, filling the picture except for a thin margin. Clear at 48 pixels wide: few big shapes, no stitches, no thin lines.
Clean crisp pixel art, hard edges. Flat solid magenta #FF00FF background outside the tile. Nothing pink or magenta in the tile. No shadow outside the tile, no text, no letters, no numbers, no watermark.
```

## 3. แอปไรเดอร์ → `app_rider2.png` (จัตุรัส อย่างน้อย 512x512) · แนบ `tools/sheets/ref_app_b.png`
```
One phone app icon for a cozy 2D pixel art Thai town game: the food delivery rider app.
The attached board: the TOP ROW shows the other apps of the same phone. Match them exactly: the same rounded square tile, the same corner size, the same thin dark outline, the same light rim and glossy top, the same thick dark outline round the picture, the same fine pixel size, the same amount of empty space round it. It must look like the eighth tile of that row. Old tile C has much bigger pixels than the row and a flat tile without gloss: keep its subject, its direction and its orange-red tile, but draw it as finely and as rounded as the row.
THE TILE: glossy warm orange-red. On it, centered and big, filling about 80 percent: a chubby cream and red delivery scooter seen from the side, facing right, with a round headlight and a big square cream food box with a red lid on the back. No rider.
One tile only, filling the picture except for a thin margin. Clear at 48 pixels wide: few big shapes.
Clean crisp pixel art, hard edges. Flat solid magenta #FF00FF background outside the tile. Nothing pink or magenta in the tile. No shadow outside the tile, no text, no letters, no numbers, no watermark.
```

## 4. อีโมจิ 36 อัน → `emo_f.png` (อย่างน้อย 1254x1254) · แนบ `tools/sheets/ref_emo_f.png` + `tools/sheets/hud_a.png`
```
One sprite sheet of 36 small icons for a cozy 2D pixel art Thai town game.
The attached boards: the TOP ROW of the first board and the whole second board are the STYLE to match exactly: bright fresh colours, chubby rounded shapes, a thick dark brown outline of the same width everywhere, one light spot on the upper left, two or three tones per colour, the same pixel size. The numbered pictures are the OLD ones, shown only for their cell numbers: many of them are dull, blurry or show the wrong thing. Draw what the text says, not the old picture.
SHEET: square picture, 6 columns x 6 rows, equal cells, left to right, top to bottom. One icon per cell, centered, filling about 80 percent of the cell, at least 8 percent empty space on every side, nothing crosses into another cell. No grid lines, no numbers.
Cells 1 to 12 are HEADS only (hair, face, a little collar), from the front, in the same cute round style as the family and the baby in the STYLE row: big head, simple dark eyes, small smile, rosy cheeks. Only 12 heads, all the same size.
1 a kind Thai grandmother, grey hair in a bun, small smile lines.
2 an old man, white hair at the sides, bald on top, white eyebrows, small white moustache.
3 an uncle of about sixty, short grey hair, a red and white checked cloth round his neck.
4 a little boy, short messy black hair.
5 a little girl, black hair in two pigtails with yellow bands.
6 a young woman, long brown hair.
7 a man with short dark hair and a full brown beard.
8 a woman with a soft green headscarf round her face.
9 a young man with light brown hair.
10 a man with neat black hair, white collar and a black bow tie.
11 a nurse, black hair tied up, white nurse cap with a small red cross.
12 a hooded stranger: dark blue-grey hood, the face in shadow, two small light eyes.
13 a golden trident, upright, three thick points.
14 a round blue glass eye charm: dark blue ring, white ring, light blue, black middle, on a short gold loop.
15 a closed gold padlock with a big gold key in front of it.
16 a chubby glowing yellow star with short thick rays round it.
17 a white satellite dish on a short grey stand with two blue signal waves.
18 an upright battery, green body with a gold cap and a yellow lightning mark.
19 a dark grey electric plug with two gold pins and a short curled cord.
20 two thick silver chain links hooked into each other, diagonal.
21 a white flag waving on a brown wooden pole.
22 an orange-brown ledger book, closed, seen a little from the side, with a cream label, a red ribbon and cream pages.
23 a blue baseball cap, from the side.
24 a red knitted scarf with cream stripes, wrapped once, short fringes.
25 a white and light blue lotion bottle with a pump.
26 a mint green bar of soap with three round bubbles.
27 a white roll of toilet paper, one sheet hanging down.
28 red headphones with dark grey pads.
29 a small blue delivery truck with a cream box, from the side, facing right.
30 a Thai tuk-tuk, blue body, yellow roof frame, three wheels, from the side, facing right, nobody inside.
31 a traffic light: dark grey box with red, yellow and green round lamps.
32 a red and white life ring with a thin cream rope.
33 a flat television, dark frame on a short stand, a bright blue screen with one light stripe.
34 a cream white bone, diagonal.
35 one red roller coaster car on a short piece of curved blue track, nobody inside.
36 a swimming pool: a ladder with two silver handles going down into bright blue water with three white waves.
Clean crisp pixel art, hard edges, one pixel size in all cells. Each icon must be clear at 24 pixels wide: one big thing, at most two parts, thick shapes, no thin lines, no tiny clutter.
Flat solid magenta #FF00FF background in every cell. Nothing hot pink, purple-pink or magenta in the icons. No shadow on the ground, no frame or tile behind the icon, no text, no letters, no numbers, no watermark.
```

## ดูก่อนรับ
แอปใหม่ 3 อันวางต่อท้ายแถวบนของ `ref_app_b.png` แล้วกลืนเป็นชุดเดียว ย่อ 48 จุดยังรู้ว่าเป็นอะไร · 36 ช่องตรงเลข ย่อ 24 จุดยังรู้ว่าเป็นอะไร ขอบหนาเท่ากัน หัวคน 12 อันขนาดเท่ากัน · ไม่มีตัวหนังสือ ไม่มีขอบชมพู

## ตอนใส่เกม (Claude)
- แอป: ย่อเป็น 128x128 ทับ `public/assets/phapp2/tour.webp` `lifework.webp` `rider.webp` แล้วขยับ `?v=` ใน `phIco` (`public/phone.js`) กับ `phIc` (`public/farmhud.js`) · `tour.webp` ใช้ในรูปแบ่งหน้าหรือการ์ดอื่นด้วย ให้ grep ก่อน
- `emo_f` ตามเลข ใส่ผ่าน `tools/emoji_pics.py`: 👵 👴 🧓 🧒(👦) 👧 👩 🧔 🧕 👱 🧑‍💼(🤵) 👩‍⚕️(👨‍⚕️ 🧑‍⚕️) 🦹 · 🔱 🧿 🔐 🌟 📡 🔋 🔌 🔗 🏳️ 📒 🧢 🧣 🧴 🧼 🧻 🎧 🚚 🛺 🚦 🛟 📺 🦴 🎢 🏊
- **ใช้รูปที่มีอยู่แล้ว ไม่ต้องวาด:** 🍎 `items2/veg_apple` · 🍍 `veg_pineapple` · 🍇 `veg_grape` · 🍑 `veg_peach` · 🍆 `veg_eggplant` · 🥒 `veg_cucumber` · 🥥 `veg_coconut` · 🦐 `shrimp` · 🦑 `squid` · 🐙 `octopus` · 🦞 `lobster` · 🐬 `dolphin` · 🪲 `isopod` · 🍣 `salmon_steak` · 🍢 `meatball` · 🍥 `bk_coconut` · 🫐 `bk_cheese` · 🎋 `rod_bamboo` · 💃 `nlt/act/dance` · 🚏 `hud/home` · 🧍 `hud/walk` · 🌍 = 🌐 · 🪣 = 🧽 · 🫂 💑 = 👫 · 👨‍👩‍👧 = 👪 · 📻 📟 ใช้ภาพเฟอร์นิเจอร์เดิมได้ แต่ 📡 ต้องแยกออก
- หัวหน้าเหรียญ `kit/i_trophy` (`public/medals.js` `public/nearly.js`) = `nlt/act/trophy` · ไข่ `kit/i_egg` (`public/nextgoal.js`) = `items2/r_egg` · ม้วนกระดาษเควสต์ `ui/i_scroll.png` (`public/css/base.css`) = `hud/scroll`
