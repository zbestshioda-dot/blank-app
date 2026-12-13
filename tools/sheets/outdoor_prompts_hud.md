# Prompts: ของนอกอาคาร ชุดใหม่ ธีม HUD ไม้ (13 ธ.ค.)

ทุกชุด = 1 ภาพ 4 คอลัมน์ x 3 แถว (12 ชิ้น) อัปโหลดเป็น `tools/sheets/props_hud_<ชุด>.jpg` (เช่น props_hud_A.jpg)
ช่องเรียงซ้าย→ขวา บน→ล่าง ตรงกับลำดับในแต่ละชุด

## ส่วนหัว (ใส่ก่อนทุกชุด)
```
A sprite sheet for a cozy top-down 2D life-sim RPG (3/4 top-down view, NOT a copy of any game),
hand-painted pixel-art look, clean 1px dark-brown outline, gentle top-left light, soft shading.
Muted warm palette that matches a wooden UI: honey wood, warm browns, cream, olive and sage greens,
dusty brick red, soft slate grey, muted teal. Low saturation, no neon, no pure black, no pure white.
Each object stands alone, centred in its cell, whole object visible, base at the bottom of the cell.
No shadow under objects, no glow halo. Plain flat magenta-red background (#b9375a) everywhere, wide gaps, no ground, no text, no labels, no frames.
Layout: 4 columns x 3 rows, square cells, same scale for every object.
```

## ชุด A: รั้ว + ไฟ (มีเยอะสุดบนแมพ)
```
Row 1: white wooden picket fence section, straight, ends cut clean so it repeats left-right; rustic ranch fence rail section (two horizontal logs), repeats left-right; single white wooden fence post; slim dark-iron fence post.
Row 2: short black wrought-iron fence section, repeats left-right; low grey stone garden wall section, repeats left-right; double wrought-iron garden gate (closed); street lamp post with one round glowing globe on top.
Row 3: classic Victorian street lamp with a lantern head; wall lantern on an iron bracket, warm glow; short stone bollard; small traffic light on a pole.
```
| ช่อง | ชื่อในเกม |
|---|---|
| 1 | fence_white · 2 rf_h · 3 rf_post · 4 fence_post |
| 5 | fence_iron · 6 wall_stone · 7 gate_iron · 8 o_lampball |
| 9 | o_lamp · 10 o_lantern · 11 o_bollard · 12 trafficlight |

## ชุด B: ของริมถนน
```
Row 1: yellow street litter bin; blue recycling bin; green wheelie bin with lid; dark metal round street bin.
Row 2: red pillar post box; wooden mailbox on a post; wooden signpost with two arrow boards; red fire hydrant.
Row 3: red telephone booth; blue newspaper vending box; round iron manhole cover (seen from above); orange traffic cone.
```
| 1 i_bin_yellow · 2 i_bin_blue · 3 o_bin_green · 4 o_bin · 5 postbox · 6 o_mailbox · 7 signpost · 8 o_hydrant · 9 o_phonebooth · 10 o_newsbox · 11 manhole · 12 i_cone |

## ชุด C: ดอกไม้ + กระถาง
```
Row 1: long wooden flower bed full of mixed flowers; big wooden planter box overflowing with flowers and leaves; small wooden window flower box; low wooden planter with young sprouts.
Row 2: low stone planter with lavender; small terracotta pot with one red flower; terracotta pot of tulips; round rose bush with small red roses.
Row 3: big terracotta pot with a palm; hanging flower basket; small potted cactus; bonsai tree in a shallow pot.
```
| 1 o_flowerbed · 2 flowerbed · 3 flowerbox · 4 o_planter · 5 o_lplanter · 6 o_potflower · 7 o_tulips · 8 o_roses · 9 o_potpalm · 10 o_hangbasket · 11 o_cactus · 12 x_bonsai |

## ชุด D: ที่นั่ง + สวน
```
Row 1: wooden park bench with iron legs; carved stone bench; small square wooden table; round café table with two chairs.
Row 2: open patio umbrella, soft pink stripes; open beach umbrella, muted multi-colour; small wooden gazebo / pavilion; wooden pergola frame.
Row 3: iron garden arch covered with roses; wedding arch with cream drapes and flowers; wooden notice board with pinned papers; metal bicycle rack.
```
| 1 o_bench · 2 o_stonebench · 3 o_woodtable · 4 x_cafeset · 5 o_parasol · 6 o_parasol2 · 7 o_shelter2 · 8 o_pergola · 9 o_rosearch · 10 o_wedarch · 11 o_noticeboard · 12 o_bikerack |

## ชุด E: ร้านรถเข็น + น้ำพุ
```
Row 1: wooden market kiosk with striped awning; small wooden food cart with green-white awning and wheels; cream food truck with a serving window; ice-cream van with a big cone on the roof.
Row 2: wooden flower cart full of flowers; blue drink vending machine; dark snack vending machine; big three-tier stone fountain with water.
Row 3: round two-tier stone fountain; small stone bird-bath fountain; stone drinking fountain; small stone bird statue on a pedestal.
```
| 1 kiosk · 2 cartstall · 3 foodtruck · 4 icecream · 5 o_flowercart · 6 vending · 7 x_vending · 8 o_fountain · 9 o_fountain2 · 10 o_fountain3 · 11 o_drinkfount · 12 o_birdstatue |

## ชุด F: ฟาร์มสัตว์ + เบ็ดเตล็ด
```
Row 1: red wooden barn with a white X door; small wooden chicken coop with a ramp; wooden pig sty with a muddy pen; long wooden feeding trough.
Row 2: square hay bale; wooden wheelbarrow; grey boulder rock; small grass tuft.
Row 3: garden gnome with red hat; striped lighthouse (pink and cream); wooden sign board on two posts; hanging wooden shop sign on an iron bracket.
```
| 1 rb_barn · 2 rb_coop · 3 rb_sty · 4 rp_trough · 5 rp_hay · 6 wheelbarrow · 7 rock · 8 tuft · 9 gnome · 10 xb_lighthouse · 11 o_signboard · 12 i_shopsign |

## ชุด G: วัด + บ้านผี + ลอยกระทง (พื้นสีน้ำเงิน เพราะมีดอกบัวชมพู)
ใช้ส่วนหัวเดิม แต่เปลี่ยนประโยคพื้นหลังเป็น: `Plain flat bright blue background (#2a6fdb) everywhere` และห้ามมีสีน้ำเงินสดในตัวของ
```
Row 1: Thai spirit house on a pillar, gold and cream with a small roof; pink lotus flower with two lily pads; small closed pink lotus bud with one lily pad; banana-leaf krathong float with a candle and marigolds.
Row 2: small floating paper lantern, warm glow; dry banana plant with brown torn leaves; banana plant with a bunch of green bananas and a purple flower; clump of three banana plants.
Row 3: young banana sapling; a few fallen dry banana leaves lying flat; old Thai wooden stilt house, dark and a little spooky, front view; white funeral tent (canopy on four poles) with folding chairs.
No bright blue anywhere in the objects.
```
| 1 xt_spirit · 2 w_lotus · 3 w_lotus2 · 4 w_krathong · 5 w_lantern · 6 hb_dry · 7 hb_fruit · 8 hb_clump · 9 hb_young · 10 hb_leaves · 11 hh_house · 12 hy_tent |

## ชุด H: ป้าย + ประตูคอก + ภาพวาดผนัง (พื้นแดง)
```
Row 1: small hanging wooden "open" sign with a hand icon; chalkboard A-frame sign with a wooden frame; tall chalkboard A-frame menu sign; small bicycle in muted teal.
Row 2: wooden signpost with four arrow boards and a small potted plant at its foot; double white ranch gate with X braces, closed; single white ranch gate door swung open to the left; single white ranch gate door swung open to the right.
Row 3: wooden gate post with two rails pointing right; wooden gate post with two rails pointing left; wide painted wall mural of a sunset beach with palm trees on brick; wide painted wall mural of cats playing under a sky with a hot-air balloon on brick.
No pink or magenta anywhere (the background is magenta-red).
```
| 1 i_open · 2 o_aboard · 3 x_aboard2 · 4 i_bike · 5 o_signpost4 · 6 rf_gate · 7 rf_open_l · 8 rf_open_r · 9 gate_wood_l · 10 gate_wood_r · 11 o_mural_sea · 12 o_mural_cat |

## ชุด I: ของฟาร์ม + ถัง + โต๊ะช่าง (พื้นแดง)
```
Row 1: woven basket of brown eggs; metal water bucket; metal milk can; long metal water trough with water.
Row 2: flat brown mud puddle seen from above; wooden ranch sign board on a post; wooden crate; wooden barrel.
Row 3: second wooden barrel with iron hoops, a little darker; wooden workbench with a vice and tools; dark brick-red rolling tool chest with drawers; teal cool box with a white lid.
No pink or magenta anywhere (the background is magenta-red).
```
| 1 rp_eggs · 2 rp_bucket · 3 rp_milkcan · 4 rp_water · 5 rp_mud · 6 rp_sign · 7 crate · 8 barrel · 9 br_barrel2 · 10 x_workbench · 11 x_toolbox · 12 hy_cooler |

## ชุด J: งานศพ + ของจร (พื้นน้ำเงิน #2a6fdb, 10 ช่อง: แถวล่างมีแค่ 2 ช่องซ้าย)
```
Row 1: three folding chairs covered with white cloth, side by side; old brown clay water jar; cracked old clay jar; small red and gold Thai spirit house on a wooden post.
Row 2: dark muddy water puddle seen from above; hanging paper lantern on a bent bamboo pole; white funeral flower wreath on a wooden stand; low wooden tray with three potted purple orchids.
Row 3: garden gnome with a green hat holding a small lantern; wide painted wall mural of colourful flowers on brick (red, yellow, orange, purple flowers); (leave the last two cells empty).
No bright blue anywhere in the objects.
```
| 1 hy_chairs · 2 hy_jar · 3 hy_jar2 · 4 hy_spirit · 5 hy_puddle · 6 hy_lantern · 7 hy_wreath · 8 x_orchids · 9 gnome2 · 10 o_mural_flower |

## ชุด K: ป่าพิษ (พื้นน้ำเงิน #2a6fdb, 4 คอลัมน์ x 2 แถว)
```
Layout: 4 columns x 2 rows.
Row 1: dark dead thorny bush; old cracked skull; cluster of glowing toxic mushrooms in muted dusty violet; flat puddle of bubbling toxic green slime seen from above.
Row 2: broken old wooden mine cart; wooden warning sign with a skull; spooky arch gate of twisted dark wood with a skull and two small green lanterns; twisted dead tree with dusty violet-grey bark.
No bright blue and no bright purple anywhere in the objects.
```
| 1 tx_bush · 2 tx_skull · 3 tx_mush · 4 tx_puddle · 5 tx_cart · 6 tx_sign · 7 tx_gate · 8 tx_tree |

---
# รอบ 2 (13 ธ.ค.): ของนอกอาคารที่ยังเก่า · ใช้ส่วนหัวเดิม (พื้นแดง #b9375a)

## ชุด P: ของจรที่เหลือ (4x3)
```
Row 1: two brass posts with a red velvet rope between them; small glowing neon sign board with a game controller picture (muted teal and gold, no text); small grey stone cat statue sitting on a base; rocky cave entrance with a dark opening and moss on top.
Row 2: small wooden crate full of red apples; small wooden crate full of carrots; little folded price card stand (blank); young banana plant with a cloth sash tied round its trunk.
Row 3: wooden A-frame sign board (blank); wooden hand cart with two wheels, seen from the back with handles up; golden teddy bear prize statue; old tree stump with a few roots.
```
| 1 cz_rope · 2 ad_neon · 3 o_catstatue · 4 o_cave · 5 i_crate_apple · 6 i_crate_carrot · 7 i_pricestand · 8 hb_sash · 9 l_sign · 10 cart · 11 py_gold · 12 stump |

## ชุด Q: ม้านั่งชื่อผู้สนับสนุน (4 คอลัมน์ x 2 แถว)
```
Layout: 4 columns x 2 rows.
Row 1: wooden park bench seen from the front; the same wooden bench seen from the back; the same wooden bench seen from its left end, so it runs up-down as a long narrow shape; the same seen from its right end, long narrow up-down.
Row 2: grey stone bench seen from the front; the same stone bench seen from the back; the same stone bench from its left end, long narrow up-down; from its right end, long narrow up-down.
```
| 1 bn_wood_f · 2 bn_wood_b · 3 bn_wood_l · 4 bn_wood_r · 5 bn_stone_f · 6 bn_stone_b · 7 bn_stone_l · 8 bn_stone_r |

## ชุด R: รถวิ่งบนถนน 1 (4x3) · ทุกคันหันขวาเมื่อมองด้านข้าง
```
Row 1: small dusty-red sports car seen from the side facing right; the same car seen from the front; the same car seen from the back; chunky blue bumper car seen from the front.
Row 2: dusty-blue family sedan seen from the side facing right; the same car from the front; the same car from the back; chunky green bumper car seen from the front.
Row 3: yellow taxi with a roof sign (no letters) seen from the side facing right; the same taxi from the front; the same taxi from the back; the same taxi seen from the front-left corner, a bit bigger.
Cars seen slightly from above, simple and readable at small size.
```
| 1 v_red_side · 2 v_red_front · 3 v_red_back · 4 car_blue · 5 v_blue_side · 6 (ข้าม) · 7 v_blue_back · 8 car_green · 9 v_taxi_side · 10 (ข้าม) · 11 v_taxi_back · 12 taxi |

## ชุด S: รถวิ่งบนถนน 2 (4x3) · ทุกคันหันขวาเมื่อมองด้านข้าง
```
Row 1: mustard-yellow hatchback seen from the side facing right; the same car from the front; the same car from the back; long cream and brick-red city bus seen from the side facing right.
Row 2: white and navy police car with a light bar seen from the side facing right; the same police car from the front; from the back; the same city bus seen from the front.
Row 3: white ambulance van with a red cross seen from the side facing right; the same ambulance from the front; from the back; the same city bus seen from the back.
Cars seen slightly from above, simple and readable at small size.
```
| 1 v_yellow_side · 2 v_yellow_front · 3 v_yellow_back · 4 v_bus_side · 5 v_police_side · 6 v_police_front · 7 v_police_back · 8 v_bus_front · 9 v_amb_side · 10 v_amb_front · 11 v_amb_back · 12 v_bus_back |

ยังไม่ทำ: ไก่ หมู วัว (มีท่าเดินหลายเฟรม ต้องทำแบบสไปรท์แยก) · พื้นป่าพิษ 3 ลาย · ของเทศกาล (ของขวัญ เลื่อน บอล โคม เค้ก)
