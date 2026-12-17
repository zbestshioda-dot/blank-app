# Prompts: ตัวอาคาร สไตล์หมู่บ้านยุคกลางพิกเซล (แนว Graveyard Keeper 2) (17 ธ.ค.) — คู่กับพื้น/ต้นไม้ rustic

4 ชุด (L, M, N, O) อัปโหลดเป็น `tools/sheets/props_hud_<ชุด>.jpg` (ทับของเดิม) · ช่องเรียงซ้าย→ขวา บน→ล่าง · ผังเหมือนชุด 13 ธ.ค. ตัดด้วยเครื่องมือเดิมได้
ทำทีละชุด: วางส่วนหัว แล้วต่อท้ายด้วยรายการของชุดนั้น

## ส่วนหัว (ใส่ก่อนทุกชุด)
```
A sprite sheet of buildings for a 2D village life-sim RPG town (original art, not a copy of any game).
Each building is drawn as a straight front facade seen from slightly above, so a little of the roof top shows.
Detailed hand-crafted pixel art (crisp pixels, no blur), rustic old-European village feel mixed with a modern small town:
weathered timber, plaster, stone and brick, mossy roof tiles, small details like lanterns, barrels, flower boxes.
Muted earthy palette: oak and walnut browns, ochre, warm grey stone, slate roofs, rust-red brick, moss and olive greens,
dark teal, dusty navy. Slightly desaturated, soft overcast light from the top-left, gentle dithering,
1px dark brown outline (no pure black), no neon, no pure white. Warm yellow light in some windows.
Each building stands alone, centred in its cell, whole building visible, door at the front, base flat at the bottom of the cell.
Signs use simple pictures only: no words, no letters, no numbers anywhere.
No ground, no shadow, no glow halo, no frames. Plain flat magenta-red background (#b9375a) everywhere, wide gaps. No pink or magenta in the buildings.
Same scale for every building.
```

## ชุด L (4 คอลัมน์ x 3 แถว)
```
Row 1: hardware tool shop with a wrench sign and an orange striped awning, tools and a wheelbarrow by the door; car showroom with a big glass front and two small cars inside; small town university with a clock tower and front steps; bank with stone columns, a gold coin sign and a cash machine at the side.
Row 2: open market hall with a striped awning and crates of fruit and vegetables; white clinic hospital with a red cross sign and an ambulance parked at the side; plant shop greenhouse full of potted plants; police station in white and navy with a gold star badge sign.
Row 3: red brick fire station with an open garage and a fire truck inside, a bell on top; two-storey furniture shop with a sofa in the big window and a chair sign; hair salon with a scissors-and-comb sign and a barber pole; old brick town library with tall arched windows and ivy.
```
| 1 b_toolshop_f · 2 b_showroom_f · 3 b_school2_f · 4 b_bank2_f · 5 b_market2_f · 6 b_hospital2_f · 7 b_flower2_f · 8 b_police2_f · 9 b_fire2_f · 10 b_furnshop_f · 11 b_salon_f · 12 b_library_f |

## ชุด M (4 คอลัมน์ x 3 แถว)
```
Row 1: grey metal auction warehouse with a gavel sign and a roll-up door, crates and barrels outside; Thai noodle restaurant with a noodle-bowl sign and red paper lanterns along the eaves; big kitchen building with a chef-hat sign and a steaming chimney; delivery rider centre with a scooter sign, a garage door and scooters parked in a row.
Row 2: fish stall with a blue-white striped awning, a fish sign and fish on ice; grand Thai-style mayor's mansion with layered golden roofs, cream walls and front steps; fashion boutique with a coat-hanger sign and dresses in the window; grand casino with a playing-card-and-dice sign, dusty navy walls and warm marquee lights.
Row 3: wide low convenience store with glass doors and a cash machine; tall corner convenience store with a glass front and a newspaper stand; car paint garage with tyres and tools; petrol station with a canopy, two fuel pumps and a small shop.
```
| 1 b_factory_f · 2 b_cafe2_f · 3 b_kitchen_f · 4 b_rider2_f · 5 b_fishstall_f · 6 b_mayorhome · 7 b_boutique_f · 8 b_casino_f · 9 b_cs1_f · 10 b_cs2_f · 11 b_garage · 12 b_gas_f |

## ชุด N (4 คอลัมน์ x 3 แถว)
```
Row 1: small log cabin house with a round window and a chimney; two-storey cream house with a brick-red gable roof; two-storey pale-blue house with a dusty navy gable roof; small low cottage with an orange tiled roof and a little fence.
Row 2: wide cottage with a green tiled roof and hanging plant pots on the porch; mint-green cottage with a curved roof and a small balcony; wooden village convenience store with a bicycle parked outside; pet shop with a big bone sign and a dog kennel by the door.
Row 3: gym with a dumbbell sign and big windows; yellow pet shop with a paw-print sign and puppies and kittens in the window; bakery with a cupcake on the roof and a striped awning; dark wood night bar with a cocktail-glass sign and warm lit windows.
```
| 1 h_cottage1_f · 2 h_gable_red_f · 3 h_gable_blue_f · 4 h_cottage3_f · 5 h_cottage2_f · 6 h_cottage4_f · 7 b_cs4_f · 8 b_pet1_f · 9 b_gym1_f · 10 b_pet2_f · 11 b_bakery · 12 b_bar_f |

## ชุด O (4 คอลัมน์ x 2 แถว, ช่องสูง)
```
Layout: 4 columns x 2 rows, tall cells.
Row 1: tall glass office tower with many floors and a revolving door; tall condo building with balconies and plants; fortune teller's dusty purple tent with a moon-and-eye sign and a crystal ball inside; game centre with a giant joystick and buttons on the roof.
Row 2: kids' ball-pit playhouse with a muted rainbow of colours, a yellow slide and balls on the roof; claw machine booth with a glass front full of plush toys; small photo booth with a camera on top and a curtain door; (leave the last cell empty).
```
| 1 b_tower_f · 2 b_condo · 3 b_fortune_f · 4 b_arcade_f · 5 b_playland_f · 6 b_clawbooth_f · 7 b_photobooth_f |
