# ไอคอนสมุดชีวิต และไอคอนที่ตรวจเจอว่าไม่เข้าชุด (1 ม.ค. · เจ้าของสั่งให้ Codex วาดด้วย Agent Sprite Forge)

ใบสั่งที่สาม ต่อจาก `profile_icons_prompts.md` และ `hud_emoji_prompts.md` · 1 แผ่น 36 ช่อง · ลายมือเดียวกับ `hud_a.png` ที่เสร็จแล้ว

## ผลตรวจไอคอนที่เกมเรียกใช้
| กลุ่ม | ผล |
|---|---|
| ของในกระเป๋า ร้าน สูตร (`items2/` 354 รูป) อุปกรณ์อาชีพ 12 ขั้น (`gr_*`) ปลา | เข้าชุดแล้ว ไม่ต้องวาด |
| ปุ่มงาน (`nlt/act/` 104 รูป) ไอคอน 100 อันของเจ้าของ แอปมือถือ (`phapp2/`) | เข้าชุดแล้ว |
| HUD โปรไฟล์ ไรเดอร์ กาชา อีโมจิ | สั่งไปแล้วในใบ 1–2 |
| สมุดชีวิต 12 | แผ่นนี้ ช่อง 1–12 |
| อาการป่วยบน HUD 5 + ตะเกียง (`ui/i_*.png`) ภาพเล็กจนเบลอ | แผ่นนี้ ช่อง 13–18 |
| คู่รัก ครอบครัว เลือกตั้ง ดาบ (`phapp/` ชุดเก่าสีหมอง) | แผ่นนี้ ช่อง 19–22 · ที่เหลือของ `phapp/` ใช้ `phapp2/` แทนได้ |
| ร้านคริสตัล 6 กาชา 2 บัตรเดือน | แผ่นนี้ ช่อง 24–32 |
| อีโมจิที่ยังเป็นรูปเฟอร์นิเจอร์หรือต้นในแปลง (🌽🌶🍅🍓🍉🎃🌻🍩🍫🍿🐚) | ใช้ภาพใน `items2/` แทนได้เลย ไม่ต้องวาด |
| กรอบ แท็บ และปุ่มของสมุด ตราครั่ง ของงานผี ไข่ฟัก | เข้ากับหน้าต่างของตัวเอง ไม่แตะ |

## Codex ทำอะไร
1. ใช้สกิล **Agent Sprite Forge** วาด 1 แผ่นตามกล่องข้างล่าง แนบ `tools/sheets/ref_book_a.png` + `hud_a.png`
2. ลบพื้นด้วย `soft_matte` `key=(255,0,255)` ดูผลบนพื้นครีมและพื้นน้ำตาลเข้ม · ช่องไหนไม่ผ่านวาดเฉพาะช่องนั้นใหม่
3. บันทึกพื้นใส `tools/sheets/book_a.png` ไม่แก้ไฟล์อื่นของเกม แล้ว push ไปที่ branch `codex/icons` เท่านั้น ห้าม push `main`

```
One icon sheet for a cozy 2D pixel art Thai town game: the pictures of the player's scrapbook, small health signs and the crystal shop.
The attached board: the TOP ROW is the STYLE to match exactly: bright warm colours, chunky rounded shapes, one dark brown-purple outline of the same thickness all round, a small white shine, light from the top left, the same pixel size. The numbered pictures below are the OLD ones from several different artists: use them only for the cell number and the rough subject. Where the text below names another subject, the text wins. All icons must look drawn by one artist, the one of the top row and of hud_a.png.
SHEET: square picture, 6 columns x 6 rows, 36 equal cells, left to right, top to bottom, same numbers as on the board. One icon per cell, centered, fully visible, filling about 80 percent of the cell, all icons about equally big and heavy. Nothing crosses into another cell. No grid lines, no cell numbers.
1 an identity card with a round-headed bust and grey lines, a small gold lotus seal in its corner.
2 an orange and white koi fish leaping, one small splash.
3 the faces of a brown puppy and an orange kitten side by side.
4 a red Thai style dress on a wooden hanger.
5 a half rolled parchment scroll with a red ribbon and a small map mark.
6 a wooden rubber stamp with a round handle, a red star print beside it.
7 a large pet egg, left half mint green with dots, right half violet with stripes, one small gold heart on it.
8 a brown teddy bear with a red bow, sitting.
9 a thick dark violet spell book with gold corners and a gold eye on the cover.
10 a magnifying glass over two dark footprints on a scrap of paper.
11 an old red and cream town bus from the front with glowing yellow lamps and a little pale mist.
12 a closed iron padlock on a round cream paper seal.
13 a sick stomach: a round red-orange stomach shape with a small green swirl.
14 a glass thermometer with a red tip and one big white snowflake.
15 an almost empty battery with one small red bar.
16 an empty white bowl with a small crack and a crossed spoon.
17 a tired yellow round face with one eye open and dark rings under the eyes.
18 an old iron oil lantern with a warm yellow light.
19 two happy round faces, a boy and a girl, cheek to cheek with one red heart above.
20 three happy round faces close together: father, mother and a small child.
21 a wooden ballot box with a folded white paper going in.
22 two crossed steel swords with gold handles in front of a round red shield.
23 a small cream computer keyboard with dark keys, no letters.
24 three royal blue diamonds on a folded cream cloth.
25 a brown leather pouch, open, full of royal blue diamonds.
26 a round wooden basket heaped with royal blue diamonds.
27 an open treasure chest with gold bands, overflowing with royal blue diamonds.
28 an open red gift box with a gold bow, royal blue diamonds jumping out.
29 an open cream gift box with a red ribbon holding two dotted pet eggs and three royal blue diamonds.
30 a gold ticket with cut corners and a star in the middle.
31 a thick round gold token with a raised star.
32 a green card with a gold rim, a small calendar page and a diamond on it, no numbers.
33 a baby bottle with white milk and a yellow top.
34 a pair of steel handcuffs.
35 two fresh green leaves blown by the wind.
36 three tulips, red, yellow and orange, with green leaves.
Clean crisp pixel art, hard edges, one pixel size in all cells. Each icon must be clear at 24 pixels wide: one big thing, at most two parts, thick shapes, no thin lines, no tiny clutter.
Flat solid magenta #FF00FF background in every cell. Nothing pink, purple-pink or magenta in the icons (violet = deep blue-violet). No shadow on the ground, no frame or tile behind the icon, no text, no letters, no numbers, no whole people, no watermark.
```

## ตอนใส่เกม (Claude)
ช่องเรียงตามเลข: `lb_id lb_fish lb_pet lb_outfit lb_story lb_stamp lb_mix lb_toy lb_tome lb_secret lb_end lb_lock dz_belly dz_cold dz_tired dz_hungry dz_sleepless lantern couple family vote swords keyboard gem_p50 gem_p100 gem_p300 gem_p1000 gem_first gem_starter gacha_ticket gacha_star month bottle cuffs leaf tulips`
- สมุด: ไอคอนใน `LB_TABS`, `title()` และรายการหมวดของ `public/lbook.js` · `dz_*` = `DZ_IC` ใน `public/hud.js` · `lantern` = `public/paper.js` · `gem_*` = `gemshop/` (`topup.js`, `profile.js`) · `month` = `ui/c_month` · ที่เหลือ = อีโมจิผ่าน `tools/emoji_pics.py`
- `phIc` ใน `public/farmhud.js` ยังใช้ `phapp/` ชุดเก่า: เปลี่ยนไปใช้ `phapp2/`
