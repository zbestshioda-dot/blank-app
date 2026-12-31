# ของในร้านต้นไม้ วาดใหม่ 35 ชิ้น (31 ธ.ค. · เจ้าของสั่งให้ Codex วาดด้วย Agent Sprite Forge)

**ทำไม:** ของในร้านมาจากหลายชุด ต้นไม้ พุ่มไม้ รั้วขาว น้ำพุใหญ่เป็นชุดใหม่ที่สดและคม แต่ 35 ชิ้นนี้หมอง ขอบดำหนา หรือพิกเซลหยาบ บางชิ้นไม่ตรงชื่อ (กระบะตัวแอลไม่เป็นตัวแอล กุหลาบหินเป็นพุ่มกุหลาบ แจกันสามใบเป็นช่อดอกไม้สี่ช่อ)
**ผู้เล่นที่ซื้อไปแล้ว:** ของยังอยู่ครบ ชื่อ ราคา ขนาด ที่วางเดิม เปลี่ยนแค่ภาพ (เจ้าของสั่งเอง เป็นข้อยกเว้นของกฎ "ไม่เปลี่ยนรูปของที่ซื้อไปแล้ว" ใน `docs/TASTE.md`)
**ไม่แตะ:** ของชุดใหม่ที่สวยแล้ว ของรางวัล ของประมูล ของเทศกาล ของคริสตัล ของที่หมุนได้ แปลงดิน และสปริงเกลอร์

## Codex ทำอะไร
1. ใช้สกิล **Agent Sprite Forge** (`generate2dsprite`, prop sheet 3x3) วาด 4 แผ่นตามกล่องข้างล่าง แต่ละแผ่นแนบภาพอ้างอิงของตัวเอง เริ่มแผ่น a ก่อน แล้วแนบแผ่น a ที่เสร็จแล้วเพิ่มในแผ่น b c d ให้ลายมือเดียวกัน
2. ลบพื้นด้วย `soft_matte` ใน `generate2dsprite/scripts/forge_matte.py`: แผ่น a b d `key=(0,255,255)` แผ่น c `key=(255,0,255)` ดูผลบนพื้นเขียวและพื้นขาว ต้องไม่มีขอบฟ้าหรือชมพู
3. ชิ้นไหนไม่ผ่าน "ดูก่อนรับ" วาดชิ้นนั้นใหม่ ไม่ต้องวาดทั้งแผ่น
4. บันทึกพื้นใส 4 ไฟล์: `tools/sheets/garden_a.png` … `garden_d.png` **ไม่แก้ไฟล์อื่นของเกม**
5. commit 4 ไฟล์นี้ แล้ว push ไปที่ branch `codex/garden` เท่านั้น ห้าม push `main` · Claude จะใส่เกมต่อ

## แผ่น a: พุ่มไม้ กอหญ้า ตอไม้ ฟาง กระบะ → `garden_a.png` · แนบ `tools/sheets/ref_garden_a.png`
```
One sprite sheet for a cozy 2D pixel art Thai town game: garden things sold in the plant shop.
The attached board: the TOP ROW is the STYLE to match exactly: bright warm colours, rich leaf and wood shading, small light spots, thin dark brown outline, the same pixel size. The numbered pictures below are the OLD ones: keep each subject, its proportions and its cell number, but redraw it fresh so it looks made by the same artist as the top row. Do not copy the dull colours, thick black rims or blurry pixels of the old ones.
SHEET: square picture, 3 columns x 3 rows, equal cells, numbered positions as on the board, left to right, top to bottom. One thing per cell, centered, fully visible, at least 10 percent empty space on every side, nothing crosses into another cell. No grid lines, no numbers.
CAMERA: elevated 3/4 top-down RPG view from the front, zero yaw, straight front edge, never turned left or right.
1 a neat square clipped hedge block: fresh green leaves, a lighter flat top and a darker front, a few tiny white flowers.
2 a spiral topiary in three rising turns with a round ball on top, on a short trunk, in a low terracotta pot.
3 a round ring of clipped hedge with an empty hole in the middle (background visible through the hole), small red and yellow flowers here and there.
4 a full clump of tall ornamental grass, bright green blades with soft golden feather tips, bending gently.
5 a tree stump with clear warm rings on top, thick roots, a little moss, two small orange mushrooms and one tiny leaf shoot.
6 one straw bale, golden, visible straw ends, tied with two red-brown ropes, a few loose straws.
7 a wide wooden planter box full of white flowers and green leaves, light carved wood like the top row.
8 an L-shaped wooden planter seen from above at an angle that shows the L clearly: a long front arm and a short arm going back on the left side, full of mixed yellow, red and white flowers. Wider than tall.
9 a low round grey stone pot full of plump stone-rose succulents: rosettes in soft green, blue-green and peach.
Clean crisp pixel art, hard edges, one pixel size in all cells, light from the top left. Each thing reads clearly when it is only 50 to 100 pixels wide: few big shapes, no tiny clutter.
Flat solid cyan #00FFFF background in every cell. Nothing cyan or bright sky blue in the things. No shadow on the ground, no grass patch, no text, no letters, no people, no watermark.
```

## แผ่น b: ไม้กระถาง → `garden_b.png` · แนบ `tools/sheets/ref_garden_b.png`
```
One sprite sheet for a cozy 2D pixel art Thai town game: garden things sold in the plant shop.
The attached board: the TOP ROW is the STYLE to match exactly: bright warm colours, rich leaf and wood shading, small light spots, thin dark brown outline, the same pixel size. The numbered pictures below are the OLD ones: keep each subject, its proportions and its cell number, but redraw it fresh so it looks made by the same artist as the top row. Do not copy the dull colours, thick black rims or blurry pixels of the old ones.
SHEET: square picture, 3 columns x 3 rows, equal cells, numbered positions as on the board, left to right, top to bottom. One thing per cell, centered, fully visible, at least 10 percent empty space on every side, nothing crosses into another cell. No grid lines, no numbers.
CAMERA: elevated 3/4 top-down RPG view from the front, zero yaw, straight front edge, never turned left or right.
1 a small terracotta flower pot with a cheerful bunch of yellow and white daisies.
2 a lush fern with arching bright green fronds in a round terracotta pot.
3 a bonsai pine with three leaf clouds and a curved trunk in a flat glazed teal-green tray pot, a little moss and one pebble.
4 a small olive tree with a round crown of silver-green leaves and a few dark olives, slim trunk, terracotta pot.
5 a rubber fig: big glossy dark green leaves with a red-tinted new shoot, cream glazed pot.
6 three small glazed vases side by side in one row, each with its own flowers: red, yellow, white. About twice as wide as tall.
7 a small wooden flower stand with two shelves, pots of colourful flowers on both. About as wide as tall.
8 a big potted palm with full arching leaves, woven rattan basket pot.
9 a tall potted tree with a thick round leafy crown, visible trunk, wooden barrel pot with two brass bands.
Clean crisp pixel art, hard edges, one pixel size in all cells, light from the top left. Each thing reads clearly when it is only 50 to 100 pixels wide: few big shapes, no tiny clutter.
Flat solid cyan #00FFFF background in every cell. Nothing cyan or bright sky blue in the things. No shadow on the ground, no grass patch, no text, no letters, no people, no watermark.
```

## แผ่น c: น้ำพุ บ่อ รูปปั้น → `garden_c.png` · แนบ `tools/sheets/ref_garden_c.png`
```
One sprite sheet for a cozy 2D pixel art Thai town game: garden things sold in the plant shop.
The attached board: the TOP ROW is the STYLE to match exactly: bright warm colours, rich leaf and wood shading, small light spots, thin dark brown outline, the same pixel size. The numbered pictures below are the OLD ones: keep each subject, its proportions and its cell number, but redraw it fresh so it looks made by the same artist as the top row. Do not copy the dull colours, thick black rims or blurry pixels of the old ones.
SHEET: square picture, 3 columns x 3 rows, equal cells, numbered positions as on the board, left to right, top to bottom. One thing per cell, centered, fully visible, at least 10 percent empty space on every side, nothing crosses into another cell. No grid lines, no numbers.
CAMERA: elevated 3/4 top-down RPG view from the front, zero yaw, straight front edge, never turned left or right.
1 a round stone fountain with three basins, warm cream stone with small gold trims, turquoise water and thin falling streams.
2 a small stone fountain with one basin on a round pool, a little water jet, warm cream stone, turquoise water.
3 a fish pond seen from above at an angle, ring of warm grey and sand stones with small plants between them, clear turquoise water, lily pads, one white lotus, two orange koi. About one and a half times as wide as tall.
4 a stone bird statue on a short carved pillar, light warm stone, a little moss. Tall and slim.
5 a sitting cat statue in light warm stone on a flat base, gentle smile, a marigold garland round the neck.
6 a garden tap: a small brick wall niche with a tiny tiled roof, brass tap, a glazed bowl below.
7 a wide stone bowl pot full of broad bright green leaves with small yellow flowers.
8 a friendly round cactus with two arms and one yellow flower, small terracotta pot.
9 a children's slide seen from the front at the old picture's side angle: red ladder, sunny yellow slide with cream edges, wooden posts. This one keeps the old picture's direction.
Clean crisp pixel art, hard edges, one pixel size in all cells, light from the top left. Each thing reads clearly when it is only 50 to 100 pixels wide: few big shapes, no tiny clutter.
Flat solid magenta #FF00FF background in every cell. Nothing pink, purple or magenta in the things. No shadow on the ground, no grass patch, no text, no letters, no people, no watermark.
```

## แผ่น d: รั้ว ม้านั่ง โต๊ะ ซุ้ม → `garden_d.png` · แนบ `tools/sheets/ref_garden_d.png`
```
One sprite sheet for a cozy 2D pixel art Thai town game: garden things sold in the plant shop.
The attached board: the TOP ROW is the STYLE to match exactly: bright warm colours, rich leaf and wood shading, small light spots, thin dark brown outline, the same pixel size. The numbered pictures below are the OLD ones: keep each subject, its proportions and its cell number, but redraw it fresh so it looks made by the same artist as the top row. Do not copy the dull colours, thick black rims or blurry pixels of the old ones.
SHEET: square picture, 3 columns x 3 rows, equal cells, numbered positions as on the board, left to right, top to bottom. One thing per cell, centered, fully visible, at least 10 percent empty space on every side, nothing crosses into another cell. No grid lines, no numbers.
CAMERA: elevated 3/4 top-down RPG view from the front, zero yaw, straight front edge, never turned left or right.
1 a wooden garden gate, closed, two posts with round caps, warm cream and honey wood like the white fence in the top row, small brass latch.
2 a straight piece of bamboo fence, golden green bamboo tied with rope. The left and right ends are cut straight at the same height, so pieces laid side by side join.
3 a long low piece of wrought iron fence, dark iron with small gold tips, almost four times as wide as tall. Left and right ends cut straight so pieces join.
4 a wooden garden bench with a back, honey wood, dark curved iron arms.
5 a round wooden garden table on one sturdy leg, warm wood, a small flower vase on top.
6 a garden arch full of climbing red and cream roses with green leaves, white wooden frame, the way through is empty (background visible).
7 a wooden pergola with four posts, open beams on top, green vines and small yellow flowers hanging, empty inside (background visible).
8 a letter box on a post: small wooden house shape, red tiled roof, a little flag. No letters on it.
Cell 9 stays empty: only the background.
Clean crisp pixel art, hard edges, one pixel size in all cells, light from the top left. Each thing reads clearly when it is only 50 to 100 pixels wide: few big shapes, no tiny clutter.
Flat solid cyan #00FFFF background in every cell. Nothing cyan or bright sky blue in the things. No shadow on the ground, no grass patch, no text, no letters, no people, no watermark.
```

## ดูก่อนรับ
ครบทุกช่องตรงเลข · หน้าตรง (ยกเว้นสไลเดอร์) · ย่อเหลือกว้าง 60 จุดแล้วยังรู้ว่าเป็นอะไร · วางข้างแถว STYLE แล้วเหมือนคนเดียวกันวาด · รูในวงพุ่มไม้และซุ้มเป็นพื้นใส · รั้วต่อกันได้

## ใส่เกมแล้ว (1 ม.ค.) · `python3 tools/cut_garden.py`
ช่องเรียงตามเลข ชื่อไฟล์ใน `public/assets/bld/`:
- a: `o_hedgecube o_topiary o_hedgering o_grass stump hay o_planter o_lplanter o_roses`
- b: `o_potflower x_fern x_bonsai x_tree x_plant x_vases x_flowers o_potpalm o_pottree`
- c: `o_fountain2 o_fountain3 pond o_birdstatue o_catstatue o_tap o_bowlpot o_cactus o_slide`
- d: `o_gate fence_bamboo fence_iron o_bench o_woodtable o_rosearch o_pergola o_mailbox`

- แต่ละชิ้นลงกรอบเดิมของตัวเอง ของที่วางไว้ในสวนจึงไม่ขยับ ใช้ขอบบางของภาพเอง (ลองขอบเมือง 5 จุดแล้วหนากว่าพุ่มไม้กับต้นไม้ข้างๆ)
- แผ่นรวม atlas ไม่ถูกแตะ: `GARDEN_NEW` ใน `atlaspics.js` รอไฟล์ใหม่แทนการโชว์ภาพเก่า และเงาใช้ภาพใหม่ (`gardenPic`) · แก้ภาพอีก = ขยับ `GARDEN_V`
- ในห้องของร้านค้าใช้ชุด `assets/indoor/` ของตัวเอง ไม่ได้เปลี่ยน · ตู้จดหมายหน้าบ้านมีภาพหิมะด้วย (`season/w/o_mailbox.webp`)
