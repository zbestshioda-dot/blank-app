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
