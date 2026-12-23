# พรอมต์ปลาใหม่ 54 ตัว (4 แผ่น x 12 + แผ่นหิมพานต์ 6 ตัว) — 23 ธ.ค. · อยู่ในเกมแล้ว (กติกา: `server/rarefish.js`)

แนบภาพ `fish_ref.png` (ปลา 8 ตัวจากในเกม) ไปด้วยทุกแผ่น ให้ลายเส้นเข้ากัน
แผ่นจริงคือ `tools/sheets/pixel_fish8.jpg` ถึง `pixel_fish12.jpg` ตัดด้วย `python3 tools/cut_fish5.py` · รูปปั้น 6 ตัวทำด้วย `python3 tools/cut_fish_statues.py`

เวลาในเกม: 1 ชั่วโมง = 1 นาทีจริง · 1 วัน = 24 นาที · 1 ปี = 6 วันจริง (เดือนละ 12 ชั่วโมง)

## แผ่น 8: ปลาประจำฤดูกาล (`pixel_fish8.jpg`)
```
Detailed pixel art game item icons in exactly the same style as the attached reference picture: crisp pixels, thick dark navy outline around every creature, soft 4-tone shading, one clear highlight, rich natural colours, big expressive eye. One sheet with 12 different creatures in a neat grid of 4 columns x 3 rows. Every creature is seen from the side facing right, drawn large (about 80% of its cell), centered, with a wide empty gap to its neighbours; nothing touches or overlaps. Everything a creature wears or carries is attached to its body, no loose sparkles, bubbles or drops. Plain solid magenta background #FF00FF, no gradient. No pink or magenta on the creatures (purple must be a bluish violet). No text, no letters, no numbers, no labels, no frames, no grid lines, no shadows. Image size 2048 x 1536.
Row 1, hot season: (1) round watermelon fish, dark and light green striped rind on its back, juicy red belly with black seeds, leaf-shaped fins; (2) golden ripe mango fish, smooth mango-shaped body, brown stem and one green leaf as its back fin; (3) cheerful sky-blue fish wearing a bright flower-pattern summer shirt and swimming goggles, holding a small orange water pistol; (4) majestic sun lion fish, golden body, a big mane of orange and yellow flames around its head, tail of fire.
Row 2, rainy season: (5) little green fish carrying a big lotus leaf over its head like an umbrella; (6) chubby fish in a yellow raincoat with a hood and tiny green rubber boots; (7) pearl-white fish with small grey clouds as its fins and a long curved rainbow as its tail; (8) Thai naga serpent fish with dark indigo scales and a silver crest, coiled body, a glowing orange-red fireball held in its open mouth.
Row 3, cool season: (9) grey-blue fish wearing a knitted red scarf and a red wool hat with a white pom-pom; (10) fish that is a glowing cream paper sky lantern, ribbed paper body lit warm orange from inside, a little flame at its belly; (11) misty mountain fish, pale blue body, its back is a row of blue mountains with tiny pine trees and white fog; (12) ice queen koi, clear light-blue crystal body, long flowing fins with a snowflake pattern, a small crown of icicles.
```
ฤดูเปลี่ยนทุก 2 วันจริง (ตามเดือนในเกม): ร้อน ก.พ.–พ.ค. · ฝน มิ.ย.–ก.ย. · หนาว ต.ค.–ม.ค. · ตกได้ทุกบ่อ ยกเว้นวัดกับป่าพิษ
| # | id | ชื่อ | ★ | เงื่อนไขเพิ่ม |
|---|---|---|---|---|
| 1 | ss_melon | ปลาแตงโม | 2 | ร้อน |
| 2 | ss_mango | ปลามะม่วงน้ำดอกไม้ | 3 | ร้อน |
| 3 | ss_songkran | ปลาสงกรานต์ | 4 | ร้อน · กลางวัน |
| 4 | ss_sunlion | ปลาสิงห์ตะวัน | 5 | ร้อน · 12:00–14:00 |
| 5 | ss_lotusleaf | ปลากางร่มใบบัว | 2 | ฝน |
| 6 | ss_raincoat | ปลาเสื้อกันฝน | 3 | ฝน |
| 7 | ss_rainbow | ปลาสายรุ้งหลังฝน | 4 | ฝน · กลางวัน |
| 8 | ss_nagafire | พญานาคบั้งไฟ | 5 | ฝน · 19:00–21:00 |
| 9 | ss_scarf | ปลาผ้าพันคอ | 2 | หนาว |
| 10 | ss_lantern | ปลาโคมยี่เป็ง | 3 | หนาว · กลางคืน |
| 11 | ss_mist | ปลาทะเลหมอก | 4 | หนาว · 05:00–08:00 |
| 12 | ss_icequeen | ราชินีเหมันต์ | 5 | หนาว · 00:00–02:00 |

## แผ่น 9: ปลาป่าพิษ (`pixel_fish9.jpg`)
```
Detailed pixel art game item icons in exactly the same style as the attached reference picture: crisp pixels, thick dark navy outline around every creature, soft 4-tone shading, one clear highlight, big expressive eye, cute but creepy. One sheet with 12 different creatures from a poisoned swamp in a neat grid of 4 columns x 3 rows. Every creature is seen from the side facing right, drawn large (about 80% of its cell), centered, with a wide empty gap to its neighbours; nothing touches or overlaps. Everything a creature wears or carries is attached to its body, no loose sparkles, bubbles or drops. Colours: murky greens, rust orange, stone grey, toxic glowing green. Plain solid magenta background #FF00FF, no gradient. No pink or magenta on the creatures (purple must be a bluish violet). No text, no letters, no numbers, no warning signs, no labels, no frames, no grid lines, no shadows. Image size 2048 x 1536.
Row 1: (1) mud goby, lumpy brown-green body covered in green slime; (2) dull green fish with a cluster of bluish violet mushrooms with pale dots growing on its back; (3) yellow-green mutant fish with three big round eyes and a silly smile; (4) eel made of a twisted dead tree root, bark skin, thorny fins, two dry leaves at its tail.
Row 2: (5) fish living inside a dented rusty orange oil barrel, head out of the front, tail out of the back, green goo at the rim; (6) fat toad fish, warty olive skin, puffed cheeks, glowing acid-green throat; (7) grey fish wearing a black gas mask with two round filters and glass eyepieces; (8) venus flytrap fish, its mouth is a green flytrap with long teeth and a red inside, vine fins with small leaves.
Row 3: (9) zombie fish, torn grey-green skin with stitches, a few white ribs showing, one eye bigger than the other, funny not gory; (10) ghost fish made of dark violet-blue smoke, two glowing white eyes, tail curling into smoke; (11) rock fish, dark stone body with big glowing green crystals growing from its back and tail; (12) poison swamp dragon fish, long mossy dark-green body, antlers like dead branches, glowing toxic-green throat and eyes, ragged fins.
```
ตกได้ที่บ่อพิษ 3 บ่อในป่าพิษเท่านั้น · ท้าทายเพราะไม่ใส่ชุด PPE เลือดลดทุกวินาที และซอมบี้เข้ามากัดตอนกำลังสู้ปลา
| # | id | ชื่อ | ★ | เงื่อนไขเพิ่ม |
|---|---|---|---|---|
| 1 | tx_mud | ปลาบู่โคลนพิษ | 1 | – |
| 2 | tx_shroom | ปลาเห็ดพิษ | 2 | – |
| 3 | tx_threeeye | ปลาสามตา | 2 | – |
| 4 | tx_root | ปลาไหลรากไม้ | 2 | – |
| 5 | tx_barrel | ปลาถังสนิม | 3 | – |
| 6 | tx_toad | ปลาคางคกกรด | 3 | กลางวัน |
| 7 | tx_gasmask | ปลาหน้ากากกันแก๊ส | 3 | ต้องใส่ชุด PPE |
| 8 | tx_flytrap | ปลากาบหอยแครง | 3 | กลางวัน |
| 9 | tx_zombie | ปลาซอมบี้ | 4 | กลางคืน |
| 10 | tx_smoke | ปลาหมอกวิญญาณ | 4 | 00:00–03:00 |
| 11 | tx_ore | ปลาแก่นแร่ | 4 | บ่อล่างสุด |
| 12 | tx_dragon | พญามังกรบึงพิษ | 5 | 21:00–24:00 · บ่อขวาบน |

## แผ่น 10: ปลาหมู่บ้านจัดสรร (`pixel_fish10.jpg`)
```
Detailed pixel art game item icons in exactly the same style as the attached reference picture: crisp pixels, thick dark navy outline around every creature, soft 4-tone shading, one clear highlight, warm cheerful colours, big expressive eye, funny and cute. One sheet with 12 different fish that look like things from a cosy housing estate, in a neat grid of 4 columns x 3 rows. Every creature is seen from the side facing right, drawn large (about 80% of its cell), centered, with a wide empty gap to its neighbours; nothing touches or overlaps. Everything a creature wears or carries is attached to its body, no loose sparkles, bubbles or drops. Plain solid magenta background #FF00FF, no gradient. No pink or magenta on the creatures. No text, no letters, no numbers, no logos, no labels, no frames, no grid lines, no shadows. Image size 2048 x 1536.
Row 1: (1) fish shaped like a rubber flip-flop sandal, white sole as its body, blue straps as its fins; (2) cream-white fish with a white picket fence standing along its back as the dorsal fin; (3) fish whose body is a terracotta flower pot, a small green plant with a red flower growing out of the top; (4) shiny yellow rubber duck fish with an orange beak and a fish tail.
Row 2: (5) orange tabby cat fish with cat ears, whiskers and stripes, cheeky face, fish tail; (6) guard dog fish, brown and white dog face with floppy ears, red collar with a small gold bell, fish tail; (7) elegant white swan fish, long curved swan neck, orange beak, feather wings as its fins, fish tail; (8) red post box fish, rounded red letter box body, a white envelope held in its mouth.
Row 3: (9) barbecue fish, sturdy brown fish carrying a small round charcoal grill with two skewers on its back; (10) rich lady goldfish, plump orange goldfish with hair curlers, black sunglasses and a pearl necklace; (11) security guard fish, navy-blue fish with a guard cap, a silver whistle and a small flashlight strapped to its fin; (12) mansion fish, huge golden fish with a grand mansion with blue roofs and warm lit windows on its back.
```
ตกได้ที่บ่อในหมู่บ้านจัดสรรเท่านั้น · ชุดนี้ง่ายสุด เหมาะกับมือใหม่
| # | id | ชื่อ | ★ | เงื่อนไขเพิ่ม |
|---|---|---|---|---|
| 1 | vl_flipflop | ปลารองเท้าแตะ | 1 | – |
| 2 | vl_fence | ปลารั้วขาว | 1 | – |
| 3 | vl_pot | ปลากระถางต้นไม้ | 2 | – |
| 4 | vl_duck | ปลาเป็ดยาง | 2 | กลางวัน |
| 5 | vl_cat | ปลาแมวส้ม | 2 | – |
| 6 | vl_dog | ปลาหมาเฝ้าบ้าน | 3 | กลางคืน |
| 7 | vl_swan | ปลาหงส์ขาว | 3 | 06:00–10:00 |
| 8 | vl_post | ปลาตู้ไปรษณีย์ | 3 | กลางวัน |
| 9 | vl_bbq | ปลาปิ้งย่าง | 4 | 17:00–20:00 |
| 10 | vl_madam | คุณนายปลาทอง | 4 | 10:00–16:00 |
| 11 | vl_guard | ปลา รปภ. | 4 | 22:00–04:00 |
| 12 | vl_mansion | ปลาคฤหาสน์ | 5 | 20:00–21:00 · ยืนบนสะพานไม้ |

## แผ่น 11: ปลาถูกที่ถูกเวลา (`pixel_fish11.jpg`)
```
Detailed pixel art game item icons in exactly the same style as the attached reference picture: crisp pixels, thick dark navy outline around every creature, soft 4-tone shading, one clear highlight, rich magical colours, big expressive eye, each one looks rare and precious. One sheet with 12 different creatures in a neat grid of 4 columns x 3 rows. Every creature is seen from the side facing right, drawn large (about 80% of its cell), centered, with a wide empty gap to its neighbours; nothing touches or overlaps. Everything belonging to a creature is attached to its body, no loose sparkles, bubbles or drops. Plain solid magenta background #FF00FF, no gradient. No pink or magenta on the creatures (purple must be a bluish violet). No text, no letters, no numbers, no labels, no frames, no grid lines, no shadows. Image size 2048 x 1536.
Row 1: (1) dawn fish, slim body coloured like a sunrise, deep blue back fading to orange and a gold belly, tail shaped like sun rays; (2) rooster fish, red rooster comb and wattle, golden-brown head, long glossy green-black tail feathers as its tail; (3) golden temple bell fish, its body is an ornate Thai bronze bell with a band of lotus petals, fish head and tail; (4) lunch box fish, its body is a shiny stacked Thai metal tiffin carrier with clips and a handle, silver fish head and tail.
Row 2: (5) sunset fish, broad body painted like an evening sky from orange to violet-blue with black palm tree silhouettes; (6) firefly fish, small dark navy fish with two antennae, its tail bulb glows bright yellow-green, glowing dots along its side; (7) moon fish, silver crescent-moon shaped body with soft craters, sleepy eye, a tiny star on its tail tip; (8) glass slipper fish, transparent light-blue crystal fish shaped like an elegant high-heel glass shoe.
Row 3: (9) ghost bus fish, its body is an old cream city bus with warm lit windows and round headlights as eyes, fish fins and tail, faint pale-blue ghost glow; (10) grim reaper fish, small fish in a black hooded cloak holding a tiny silver scythe, glowing pale eyes; (11) meteor shower fish, midnight-blue body full of small stars, three glowing white-gold comet streaks as its long tail; (12) two small koi, one orange and one blue, curved nose to tail and touching each other so that together they form a heart.
```
ต้องยืนถูกจุด (ห่างไม่เกิน 3 ช่อง) และถูกเวลา · หน้าต่างเวลา 1 ชั่วโมงในเกม = 1 นาทีจริง วนมาใหม่ทุก 24 นาที · ในสมุดเห็นแค่เงากับคำใบ้
| # | id | ชื่อ | ★ | จุด | เวลา | คำใบ้ |
|---|---|---|---|---|---|---|
| 1 | tm_dawn | ปลารุ่งอรุณ | 3 | สุดสะพานปลา ใต้ประภาคาร | 05:00–06:00 | ตอนไฟของทะเลกำลังจะดับ |
| 2 | tm_rooster | ปลาไก่ขัน | 3 | บ่อขวาเมือง ฝั่งเล้าไก่ | 06:00–07:00 | ปลุกทั้งคอก ทั้งที่ไม่มีปีก |
| 3 | tm_bell | ปลาระฆังทอง | 4 | สระบัววัด (หลวงพ่อไล่!) | 07:00–08:00 | เสียงแรกของวัด อย่าให้หลวงพ่อเห็น |
| 4 | tm_pinto | ปลาปิ่นโต | 3 | บ่อขวาเมือง บนสะพานไม้ | 12:00–13:00 | หิวพร้อมคนทั้งเมือง |
| 5 | tm_sunset | ปลาตะวันลับฟ้า | 4 | ริมหาดฝั่งเหนือ | 18:00–19:00 | ท้องฟ้าลงมาว่ายน้ำ |
| 6 | tm_firefly | ปลาหิ่งห้อย | 3 | ทะเลสาบ ฝั่งใต้ | 20:00–21:00 | ไฟดวงเล็กที่น้ำดับไม่ได้ |
| 7 | tm_moon | ปลาจันทร์เสี้ยว | 4 | ทะเลสาบ ท่าขวา | 22:00–23:00 | พระจันทร์ตกน้ำตรงท่าที่สอง |
| 8 | tm_slipper | ปลารองเท้าแก้ว | 4 | สะพานไม้ในหมู่บ้าน | 00:00–01:00 | เที่ยงคืนแล้ว ใครทำหล่นไว้บนสะพาน |
| 9 | tm_bus | ปลารถเมล์ผี | 5 | ริมทะเลสาบ ฝั่งที่สาย 99 จอด | 03:00–04:00 | คันนี้ไม่รับผู้โดยสาร |
| 10 | tm_reaper | ปลายมทูต | 5 | บ่อพิษขวาบน ในป่าพิษ | 02:00–03:00 | มารับคนที่กลั้นหายใจไม่ไหว |
| 11 | tm_meteor | ปลาฝนดาวตก | 5 | สุดสะพานปลา ตอนฝนตกเท่านั้น | 21:00–24:00 | ขอพรให้ทัน ก่อนฝนหยุด |
| 12 | tm_pair | ปลาคู่รัก | 5 | ริมหาด ต้องยืนตกคู่กัน 2 คน | 19:00–20:00 | คนเดียวตกไม่ได้ |

## แผ่น 12: ปลาหิมพานต์ หายากที่สุดในเกม (`pixel_fish12.jpg`)
```
Detailed pixel art game creature icons in exactly the same style as the green and gold naga in the attached reference picture: crisp pixels, thick dark navy outline around every creature, soft 5-tone shading, ornate golden Thai temple-mural ornaments (kranok flame patterns), rich royal colours, noble and legendary. One sheet with 6 different mythical Himmapan water creatures in a neat grid of 3 columns x 2 rows. Every creature is seen from the side facing right, drawn very large (about 85% of its cell), centered, with a wide empty gap to its neighbours; nothing touches or overlaps. Everything belonging to a creature is attached to its body, no loose sparkles, bubbles or drops. Plain solid magenta background #FF00FF, no gradient. No pink or magenta on the creatures (purple must be a bluish violet). No text, no letters, no numbers, no labels, no frames, no grid lines, no shadows. Image size 2048 x 1536.
Row 1: (1) elephant fish, white elephant head with a golden Thai crown, trunk curled up, short ivory tusks, body and tail of a big royal-blue scaled fish with gold-edged fins; (2) horse fish, noble white horse head and two front hooves, mane flowing like sea-green waves, long turquoise fish body with a wide tail; (3) lion fish, fierce golden Thai singha lion head with a mane of flames, two front paws, fish body with red-orange scales and flame-shaped golden fins.
Row 2: (4) monkey fish warrior, small white monkey with a golden Thai crown and a short golden staff, its lower body is an emerald-green fish tail; (5) golden swan fish, Thai hamsa swan head on a long curved neck with a small tassel in its beak, golden feather wings, fish body with pearl-white and gold scales; (6) giant world fish, enormous ancient dark-blue fish with long whiskers and rows of glowing star dots along its side, carrying a small green mountain with a golden pagoda on its back.
```
★6 ชั้นใหม่ "หิมพานต์" · ต้องตรงทั้ง **ฤดู + สถานที่ + เวลา** ผิดข้อเดียวไม่โผล่ · คนละ 1 ตัวต่อฤดู
| # | id | ชื่อ | ฤดู | สถานที่ | เวลา |
|---|---|---|---|---|---|
| 1 | hm_elephant | กุญชรวารี | ฝน | ทะเลสาบ ท่าซ้าย | 05:00–06:00 |
| 2 | hm_horse | สินธพนที | ร้อน | สุดสะพานปลา ใต้ประภาคาร | 18:00–19:00 |
| 3 | hm_lion | ราชสีห์วารี | ร้อน | บ่อขวาเมือง | 12:00–13:00 |
| 4 | hm_machanu | มัจฉานุ | ฝน | บ่อพิษขวาบน ในป่าพิษ | 22:00–23:00 |
| 5 | hm_swan | เหมวาริน | หนาว | สระบัววัด (หลวงพ่อไล่!) | 06:00–07:00 |
| 6 | hm_anon | ปลาอานนท์ | หนาว | ทะเลสาบ ท่าขวา | 03:00–04:00 |

กติกาในเกม:
1. ถูกฤดู ถูกที่ ถูกเวลา แล้วเหวี่ยงเบ็ด = น้ำบอกเองว่ามีตัวใหญ่ลอดใต้ทุ่น (ที่กับเวลาถูกจดลงสมุดปลา)
2. กินเบ็ดยาก และสู้แรงที่สุดในเกม: ต้องเบ็ดทองคำขึ้นไปกับรอกดีๆ
3. จับได้ = ประกาศทั้งเมือง + ขึ้นหนังสือพิมพ์ + รูปปั้นวางบ้าน · ครบ 6 = ฉายา "ผู้พิชิตหิมพานต์"
4. ไม่มีระบบปลาว่ายหนีเบ็ด (ผู้ใช้สั่งตัดออก 23 ธ.ค.)
