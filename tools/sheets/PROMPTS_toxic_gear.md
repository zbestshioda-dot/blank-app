# รูปที่ต้องใช้: ป่าพิษ + อุปกรณ์ + แร่ (2 ธ.ค.)

วิธีส่ง: อัปโหลดรูปไว้ที่ `tools/sheets/` ตามชื่อไฟล์ในแต่ละข้อ แล้วบอก Claude ให้ "ใส่รูป ป่าพิษ"
(โค้ดจะหาชื่อ sprite ตามวงเล็บ: ถ้ามีรูปจะใช้รูป ถ้าไม่มีจะวาดแบบง่ายแทนอยู่แล้ว)

ทุก prompt ขึ้นต้นด้วยข้อความกลางนี้ (copy ต่อหน้าได้เลย):

> Pixel art, cozy top-down life-sim RPG style, 1px dark brown outline, flat shading with one highlight and one shadow tone, no anti-aliasing, plain beige background, no text, no drop shadow, every object separated with empty space,

---

## 1. ป่าพิษ: หิน แร่ ต้นไม้ตาย — `tools/sheets/toxic_props.jpg`
sprite: `tx_rock`, `tx_cu`, `tx_ag`, `tx_au`, `tx_di`, `tx_tree` (+ ตกแต่ง `tx_puddle`, `tx_mush`, `tx_skull`, `tx_bush`)

> ...sprite sheet 4 columns x 3 rows of props for a toxic poisoned forest, viewed from slightly above, each about 1 tile wide (48px tile):
> row 1: a plain grey boulder; a grey boulder with orange-brown copper ore veins; a grey boulder with shiny silver ore crystals; a grey boulder with gold nuggets;
> row 2: a dark boulder with glowing cyan diamond crystals; a dead leafless twisted tree with purple-grey bark (2 tiles tall); a bubbling green toxic puddle; a cluster of glowing purple poison mushrooms;
> row 3: an old cracked skull with moss; a withered spiky dark-green bush; a broken mining cart; a wooden warning sign with a skull symbol (no letters)

## 2. พื้นป่าพิษ (ไม่บังคับ) — `tools/sheets/toxic_ground.jpg`
> ...seamless tileable ground textures, 3 squares side by side: sickly yellow-green dead grass with dark spots; cracked grey-purple soil; dark mud with small green glowing specks

## 3. ไอคอนแร่ 8 อัน — `tools/sheets/ore_icons.jpg`
sprite: `or_cu`, `or_ag`, `or_au`, `or_di` (เศษแร่) · `in_cu`, `in_ag`, `in_au`, `in_di` (แร่ถลุงแล้ว)

> ...inventory item icons, 4 columns x 2 rows, each centred in its own square:
> row 1 (raw ore chips): rough copper ore chunk (orange-brown), rough silver ore chunk, rough gold ore chunk, rough raw diamond crystal chunk (cyan);
> row 2 (smelted bars): shiny copper ingot bar, shiny silver ingot bar, shiny gold ingot bar, a cut sparkling diamond gem

## 4. ชิ้นส่วนอุปกรณ์ 4 สี — `tools/sheets/part_icons.jpg`
sprite: `pt_g`, `pt_y`, `pt_p`, `pt_r`

> ...inventory item icons, 4 in a row, the same small pile of machine parts (a gear, a bolt, a spring and a small metal plate) in four rarity colours: grey steel; yellow-gold glow; purple glow; red glowing with tiny sparks

## 5. อีเต้อ ชุด PPE รอกเบ็ด 3 ระดับ — `tools/sheets/mine_gear.jpg`
ไฟล์ปลายทาง: `public/assets/tools/pick1-3.webp`, `ppe1-3.webp`, `reel1-3.webp` (แบบเดียวกับรูปอุปกรณ์อาชีพเดิม)

> ...item icons, 3 columns x 3 rows, columns = upgrade level 1 plain / level 2 better / level 3 golden glowing:
> row 1: a mining pickaxe (wooden handle iron head → steel head → gold head with glow);
> row 2: a PPE hazmat protective suit with gas mask, folded/front view (yellow suit → orange reinforced suit → high-tech suit with glowing visor);
> row 3: a fishing reel (plastic → metal → gold)

## 6. ดาวระดับอัปเกรด — `tools/sheets/upgrade_stars.jpg`
sprite: `st_y`, `st_p`, `st_r`

> ...3 small star badges in a row: yellow star, purple star, red flaming star, each with a soft glow

## 7. ป้ายทางเข้า + ประตูป่า — `tools/sheets/toxic_gate.jpg`
sprite: `tx_gate`

> ...a spooky wooden forest gate arch (3 tiles wide, 3 tiles tall) wrapped in thorny vines with a skull-and-crossbones plate and two hanging green lanterns, viewed from the front

## 8. ซอมบี้ป่าพิษ (ไม่บังคับ ใช้ซอมบี้เดิมได้) — `tools/sheets/toxic_zombie.jpg`
> Pixel art chibi zombie sprite sheet, 3x3 grid: row 1 front walk 3 frames, row 2 back walk, row 3 side facing right, plain beige background, cozy top-down life-sim RPG style, 1px dark outline, same size in every frame, no text, no shadow. A miner zombie: torn orange miner overalls, cracked yellow hard hat, green-grey skin, glowing green eyes, holding a broken pickaxe

## 9. เตาถลุงแร่ที่โรงช่างคราฟ — `tools/sheets/smelter.jpg`
sprite: `x_smelter`

> ...one prop: a stone brick smelting furnace with glowing orange fire inside, a small chimney with smoke, a crucible pouring molten metal into a mould, about 2 tiles wide and 2 tiles tall

## 10. ตัวละครใส่ชุด PPE 3 ระดับ ถืออีเต้อ: ยืน เดิน ตีแร่ — `tools/sheets/ppe_char1.jpg`, `ppe_char2.jpg`, `ppe_char3.jpg`
1 รูปต่อ 1 ระดับ ตาราง 3 คอลัมน์ x 4 แถว (แถว 1-3 = แบบชุดเดิม, แถว 4 = ท่าตีแร่)

ข้อความกลาง (ทั้ง 3 รูป):
> Pixel art chibi character sprite sheet, 3 columns x 4 rows grid, plain beige background, cozy top-down life-sim RPG style, 1px dark brown outline, flat shading with one highlight and one shadow tone, no anti-aliasing, big head about 40% of height, same size and proportions in every frame, every frame separated with empty space, no text, no shadow.
> row 1 facing the viewer: standing still, walking left foot forward, walking right foot forward;
> row 2 seen from the back: standing still, walking left foot forward, walking right foot forward;
> row 3 side view facing right: standing still, walking left foot forward, walking right foot forward;
> row 4 side view facing right, mining a rock with a pickaxe: pickaxe raised high over the head, swinging down, pickaxe hitting the ground with small rock chips flying.
> The character holds a mining pickaxe in the right hand in every frame. Outfit:

ต่อท้ายแต่ละระดับ:
- **ระดับ 1** `ppe_char1.jpg`
  > a simple yellow hazmat protective suit with hood, round black gas mask with two filters, black rubber gloves and boots; plain pickaxe with wooden handle and iron head
- **ระดับ 2** `ppe_char2.jpg`
  > a reinforced orange hazmat suit with grey armour pads on shoulders and knees, reflective silver stripes, a yellow hard hat with a headlamp, full-face gas mask, utility belt with pouches; steel pickaxe
- **ระดับ 3** `ppe_char3.jpg`
  > a sleek high-tech white and teal sealed suit with a round helmet and glowing cyan visor, small glowing lines on the arms and legs, a small air tank on the back; golden pickaxe with a soft glow
