# Prompt ที่เหลือ (ของนอกอาคาร + รถ + วัด) · แนวหมู่บ้านพิกเซล rustic
ใส่ส่วนหัวก่อนทุกชุด (ยกเว้นพื้นป่าพิษ กับ W2) · ตั้งชื่อไฟล์ props_hud_<ชุด>.jpg (เช่น props_hud_G.jpg, props_hud_V1.jpg)

## ส่วนหัว (ใส่ก่อนทุกชุด)
```
A sprite sheet for a top-down 2D village life-sim RPG (3/4 top-down view, original art, not a copy of any game),
detailed hand-crafted pixel art (crisp pixels, no blur), rustic old-European village feel mixed with a modern small town.
Muted earthy palette: weathered oak and walnut browns, ochre, warm grey stone, wrought iron, rust-red, moss and olive greens,
dark teal, dusty navy. Slightly desaturated, soft overcast light from the top-left, gentle dithering,
1px dark brown outline (no pure black), no neon, no pure white. Small signs of age: moss, chipped paint, rust.
Each object stands alone, centred in its cell, whole object visible, base at the bottom of the cell.
No shadow under objects, no glow halo. Plain flat magenta-red background (#b9375a) everywhere, wide gaps, no ground, no text, no labels, no frames.
No pink or magenta in the objects. Layout: 4 columns x 3 rows, square cells, same scale for every object.
```

## ชุด G: วัด + บ้านผี + ลอยกระทง (พื้นสีน้ำเงิน เพราะมีดอกบัวชมพู)
ใช้ส่วนหัวเดิม แต่เปลี่ยนประโยคพื้นหลังเป็น: `Plain flat bright blue background (#2a6fdb) everywhere` และห้ามมีสีน้ำเงินสดในตัวของ
```
Row 1: Thai spirit house on a pillar, gold and cream with a small roof; pink lotus flower with two lily pads; small closed pink lotus bud with one lily pad; banana-leaf krathong float with a candle and marigolds.
Row 2: small floating paper lantern, warm glow; dry banana plant with brown torn leaves; banana plant with a bunch of green bananas and a purple flower; clump of three banana plants.
Row 3: young banana sapling; a few fallen dry banana leaves lying flat; old Thai wooden stilt house, dark and a little spooky, front view; white funeral tent (canopy on four poles) with folding chairs.
No bright blue anywhere in the objects.
```
| 1 xt_spirit · 2 w_lotus · 3 w_lotus2 · 4 w_krathong · 5 w_lantern · 6 hb_dry · 7 hb_fruit · 8 hb_clump · 9 hb_young · 10 hb_leaves · 11 hh_house · 12 hy_tent |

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


## ชุด T: หินแร่ป่าพิษ + ของเทศกาล (4x3)
```
Row 1: plain grey boulder; boulder with copper-brown ore veins; boulder with silver crystals; boulder with gold nuggets.
Row 2: dark boulder with teal diamond crystals; small wrapped gift box with a gold ribbon (blue paper); small wrapped gift box with a red ribbon (green paper); colourful beach ball.
Row 3: small red paper lantern; small cream birthday cake with a cherry; red Santa sleigh full of gifts, side view facing right; (leave the last cell empty).
```
| tx_rock · tx_cu · tx_ag · tx_au · tx_di · i_gift1 · i_gift2 · i_ball · i_lantern · i_cake · w_sleigh_s |

## พื้นป่าพิษ 3 ลาย (แผ่นลายพื้นแบบเดียวกับ ground_prompt_hud.md, ช่องละ 1 ลาย ต่อกันได้ไร้รอยต่อ)
```
Three seamless square ground textures for a cozy top-down forest, muted palette, same style as the town ground sheet:
1) sickly olive-green moss grass with tiny dark specks; 2) dry cracked grey mud; 3) dark murky toxic water with faint green glints.
Every texture must tile left-right and top-bottom with no visible seam.
```

## ชุด V1
```
Layout: 3 columns x 4 rows. Every row is one vehicle, empty seat (no rider), seen slightly from above.
Row 1: grey electric kick scooter — side view facing right; the same from the front; the same from the back.
Row 2: mint-green classic Vespa-style scooter — side view facing right; the same from the front; the same from the back.
Row 3: cream and black small step-through motorbike — side view facing right; the same from the front; the same from the back.
Row 4: red delivery scooter with a box on the back — side view facing right; the same from the front; the same from the back.
```
| escoot · vespa · cub · delivery |

## ชุด V2
```
Layout: 3 columns x 4 rows. Every row is one vehicle, empty seat (no rider), seen slightly from above.
Row 1: orange dirt bike — side view facing right; the same from the front; the same from the back.
Row 2: dark green cafe-racer motorbike — side view facing right; the same from the front; the same from the back.
Row 3: navy chopper cruiser motorbike — side view facing right; the same from the front; the same from the back.
Row 4: red and white sport motorbike — side view facing right; the same from the front; the same from the back.
```
| dirt · cafe · cruiser · sport |

## ชุด V3
```
Layout: 3 columns x 4 rows. Every row is one vehicle, empty seat (no rider), seen slightly from above.
Row 1: red small hatchback car — side view facing right; the same from the front; the same from the back.
Row 2: blue family sedan — side view facing right; the same from the front; the same from the back.
Row 3: green pickup truck — side view facing right; the same from the front; the same from the back.
Row 4: silver minivan — side view facing right; the same from the front; the same from the back.
```
| mini · sedan · pickup · van |

## ชุด V4
ชุดนี้พื้นสีน้ำเงิน: ในส่วนหัวเปลี่ยนเป็น `Plain flat bright blue background (#2a6fdb) everywhere` และ `No bright blue in the objects`
```
Layout: 3 columns x 4 rows. Every row is one vehicle, empty seat (no rider), seen slightly from above.
Row 1: dark grey boxy SUV — side view facing right; the same from the front; the same from the back.
Row 2: red open-top roadster — side view facing right; the same from the front; the same from the back.
Row 3: pink and green Bangkok taxi — side view facing right; the same from the front; the same from the back.
Row 4: white and navy police car — side view facing right; the same from the front; the same from the back.
```
| suv · sports · taxi · police |

## ชุด V5
```
Layout: 3 columns x 4 rows. Every row is one vehicle, empty seat (no rider), seen slightly from above.
Row 1: red wedge supercar — side view facing right; the same from the front; the same from the back.
Row 2: orange supercar — side view facing right; the same from the front; the same from the back.
Row 3: black stealth supercar — side view facing right; the same from the front; the same from the back.
Row 4: silver classic round sports car — side view facing right; the same from the front; the same from the back.
```
| lambo · mclaren · phantom · porsche |

## ชุด V6
```
Layout: 3 columns x 4 rows. Every row is one vehicle, empty seat (no rider), seen slightly from above.
Row 1: dark green classic saloon car — side view facing right; the same from the front; the same from the back.
Row 2: pearl-white supercar — side view facing right; the same from the front; the same from the back.
Row 3: yellow small helicopter — side view facing right; the same from the front; the same from the back.
Row 4: navy police helicopter — side view facing right; the same from the front; the same from the back.
```
| jag · spider · heli · heli2 |

## ชุด V7
```
Layout: 3 columns x 4 rows. Every row is one vehicle, empty seat (no rider), seen slightly from above.
Row 1: red Santa sleigh — side view facing right; the same from the front; the same from the back.
Row 2: black stretch limousine — side view facing right; the same from the front; the same from the back.
Row 3: silver flying saucer with a glass dome and a soft green beam — side view facing right; the same from the front; the same from the back.
Row 4: mint city bicycle with a basket — side view facing right; the same from the front; the same from the back.
```
| sleigh · limo · ufo · bicycle |

## ชุด V8
```
Layout: 3 columns x 4 rows. Every row is one vehicle, empty seat (no rider), seen slightly from above.
Row 1: blue Thai tuk-tuk with a yellow roof — side view facing right; the same from the front; the same from the back.
Row 2: Thai cycle rickshaw (samlor) with a red hood — side view facing right; the same from the front; the same from the back.
Row 3: dark red motorbike with a side cart (saleng) — side view facing right; the same from the front; the same from the back.
Row 4: red Thai songthaew pickup with a roof rack — side view facing right; the same from the front; the same from the back.
```
| tuktuk · samlor · saleng · songthaew |

## ชุด V9
```
Layout: 3 columns x 4 rows. Every row is one vehicle, empty seat (no rider), seen slightly from above.
Row 1: Thai farm truck (e-taen) with a wooden cargo bed — side view facing right; the same from the front; the same from the back.
Row 2: white golf cart with a striped roof — side view facing right; the same from the front; the same from the back.
Row 3: orange quad bike ATV — side view facing right; the same from the front; the same from the back.
Row 4: cream food truck with a striped awning — side view facing right; the same from the front; the same from the back.
```
| etaen · golf · atv · foodtruck |

## ชุด V10
```
Layout: 3 columns x 4 rows. Every row is one vehicle, empty seat (no rider), seen slightly from above.
Row 1: pearl-mint tiny kei car — side view facing right; the same from the front; the same from the back.
Row 2: black vintage limousine — side view facing right; the same from the front; the same from the back.
Row 3: giant flying sword, steel blade and gold hilt — side view facing right; the same from the front; the same from the back.
Row 4: flying magic wooden staff with red bands — side view facing right; the same from the front; the same from the back.
```
| kei · mlimo · msword · mstaff |

## ชุด V11
ชุดนี้พื้นสีน้ำเงิน: ในส่วนหัวเปลี่ยนเป็น `Plain flat bright blue background (#2a6fdb) everywhere` และ `No bright blue in the objects`
```
Layout: 3 columns x 4 rows. Every row is one vehicle, empty seat (no rider), seen slightly from above.
Row 1: fluffy cream magic flying cloud — side view facing right; the same from the front; the same from the back.
Row 2: red flying magic carpet with tassels — side view facing right; the same from the front; the same from the back.
Row 3: flying witch broom with a small lantern — side view facing right; the same from the front; the same from the back.
Row 4: big pink flying lotus flower on a leaf — side view facing right; the same from the front; the same from the back.
```
| mcloud · mcarpet · mbroom · mlotus |

## ชุด V12
```
Layout: 3 columns x 3 rows. Every row is one vehicle, empty seat (no rider), seen slightly from above.
Row 1: teal hoverboard with two jets — side view facing right; the same from the front; the same from the back.
Row 2: small silver one-seat flying saucer — side view facing right; the same from the front; the same from the back.
Row 3: giant yellow rubber duck with a crown and a saddle — side view facing right; the same from the front; the same from the back.
```
| mhover · msaucer · mduck |

## ชุด W: วัด (ส่วนหัวเดิม แต่เปลี่ยนบรรทัด Layout เป็นด้านล่าง) → อัปโหลดเป็น `tools/sheets/props_hud_W.jpg`
```
Layout: 3 columns x 2 rows, wide cells, same scale for every building, each seen from the front (slightly from above).
Row 1: Thai Buddhist ordination hall (ubosot) — white walls, tiered red-and-green roof with gold chofa horns and naga eaves, gold doors, wide front steps;
       tall white-and-gold Thai bell-shaped chedi (stupa) on a square tiered base, gold spire;
       small Thai bell tower — red pillars, little tiered roof, a big bronze bell hanging inside.
Row 2: small Thai temple shop stall — teak wood, orange tiered roof, counter with candles, incense, flowers and offerings;
       grand Thai temple entrance arch (gate) — white with gold trim, tiered roof on top, two naga serpents along the sides, wide opening;
       open Thai sala pavilion — teak pillars, tiered roof, raised wooden floor, no walls.
```
| bot · chedi · bell · shop · entrance · sala |

## ชุด W2: หน้าวัดที่เห็นจากในเมือง (ภาพเดียว กว้าง) → `tools/sheets/watgate_hud.jpg`
```
One wide picture (about 17:10), not a grid: the front of a Thai temple complex seen from the street, slightly from above —
two white ordination halls with tiered orange-and-green roofs and gold chofa horns, a tall golden bell-shaped chedi in the middle,
low white wall with gold trim and front steps along the bottom. Same muted palette and outline as the other sheets.
```
