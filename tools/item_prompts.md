# Prompt รูปไอคอนของที่ขายในเกม (73 ชิ้น)

วิธีใช้: ก๊อปทีละชุด (1 ชุด = 1 รูป ตาราง 4x2 = 8 ไอคอน) ไปวางใน AI วาดรูป
ได้รูปแล้วอัปโหลดเข้า `tools/sheets/items_<ชื่อชุด>.jpg` แล้วบอก Claude ให้ตัดใส่เกม

ส่วนหัว (ใส่ทุกชุด ตามด้วยรายการของชุดนั้น):
```
Pixel art game item icons, 4 columns x 2 rows grid, 8 separate objects, each centered in its own equal square cell,
plain flat beige background (#f3e6c8), no checkerboard, cozy life-sim RPG style, slightly top-down 3/4 view,
1px dark brown outline, soft warm colours, flat shading with 1 highlight + 1 shadow tone, no anti-aliasing,
no text, no labels, no shadow, same scale in every cell. Items, left to right, top to bottom:
```

## 1. ร้านสะดวกซื้อ ก (cstore_a)
1. น้ำดื่ม water — clear plastic water bottle with blue cap and blue label
2. ขนมปังไส้หมูหยอง bread — soft bread roll topped with fluffy shredded pork floss
3. กาแฟกระป๋อง coffee — brown canned iced coffee with a coffee bean on the label
4. ข้าวกล่องเวฟ bento — microwave rice box, clear lid, rice with basil pork and egg
5. ขนม snack — crinkly orange chip snack bag
6. เครื่องดื่มชูกำลัง drink — small brown glass energy drink bottle with yellow label
7. ก๋วยเตี๋ยว noodle — bowl of Thai noodle soup with meatballs and green onion
8. ไอศกรีมแท่ง icecream — vanilla ice cream bar on a wooden stick, one bite taken

## 2. ร้านสะดวกซื้อ ข + ยา (cstore_b)
1. กล่องช็อกโกแลตวาเลนไทน์ choco — red heart-shaped chocolate box with pink ribbon
2. ยาแก้ปวด/ยาบำรุง painkiller — white and red capsule next to a small pill blister pack
3. ชุดปฐมพยาบาล medkit — white first aid box with red cross
4. ร่มกันฝน umbrella — open blue umbrella with curved handle
5. ยาลดไข้ med_fever — pink fever syrup bottle with measuring cup
6. ยาต้านไวรัส med_flu — green and white capsule box
7. ผงเกลือแร่ med_ors — orange electrolyte powder sachet with a glass of water
8. ยานอนหลับ med_sleep — small purple pill bottle with a moon on the label

## 3. ร้านอาหาร ก (meal_a)
1. ข้าวผัด fried_rice — plate of Thai fried rice with lime wedge and cucumber
2. ซุปข้าวโพด corn_soup — bowl of creamy yellow corn soup
3. ปลาเผา grilled_fish — salt-crusted grilled fish on a plate with lemongrass
4. ต้มยำ tomyum — tom yum soup in a hot pot with shrimp and chili
5. ทุเรียนเชื่อม durian_sweet — golden candied durian pieces in a small bowl of syrup
6. ไข่เจียวฟู omelet — fluffy golden Thai omelet on rice
7. กะเพราหมูไข่ดาว kaprao_moo — basil pork on rice with a fried egg on top
8. พุดดิ้งนมสด milk_pudding — white milk pudding in a glass cup with caramel

## 4. ร้านอาหาร ข (meal_b)
1. สเต็กเนื้อย่าง steak — grilled beef steak on a sizzling plate with vegetables
2. น้ำตกเนื้อ beef_salad — spicy grilled beef salad with mint and chili
3. ข้าวผัดหมูใส่ไข่ pork_rice — pork and egg fried rice on a plate
4. ข้าวกะเพรา kaprao — Thai basil stir fry on rice
5. ส้มตำ somtam — green papaya salad in a clay mortar
6. ชุดชาบู shabu — shabu hot pot with sliced meat and vegetables
7. วิตามินรวม med_vit — vitamin bottle with a sports drink
8. เหยื่อแข่งตกปลา fcbait — small tin of fishing bait worms with a golden ribbon

## 5. ร้านเบเกอรี่ (bakery)
1. ขนมปังเนยสด bk_bread — sliced butter bread loaf with butter pat
2. ครัวซองต์ bk_croissant — golden flaky croissant
3. โดนัทเคลือบช็อกโกแลต bk_donut — chocolate glazed donut with sprinkles
4. คัพเค้กสตรอว์เบอร์รี bk_cupcake — pink frosted cupcake with a strawberry on top
5. เค้กช็อกโกแลต bk_choco — slice of soft chocolate cake
6. เค้กมะพร้าวอ่อน bk_coconut — slice of white coconut cake with coconut flakes
7. บลูเบอร์รีชีสเค้ก bk_cheese — slice of cheesecake with blueberry topping
8. เค้กวันเกิด bk_bday — whole birthday cake with candles and cream rosettes

## 6. สวนสนุก ก (park_a)
1. ป๊อปคอร์นคาราเมล popcorn — red striped popcorn bucket with caramel popcorn
2. สายไหมสีชมพู cottoncandy — pink cotton candy on a stick
3. น้ำอัดลมเย็น soda — red soda cup with straw and ice
4. ฮอตดอกจัมโบ้ hotdog — jumbo hot dog with mustard and ketchup
5. ลูกโป่ง balloon — shiny red heart balloon with string
6. ตุ๊กตาของฝาก parkplush — small souvenir plush with a carousel tag
7. ชาเย็น thaitea — orange Thai iced tea in a plastic cup with straw
8. ขนมครก kanomkrok — Thai coconut pancake bites in a banana leaf tray

## 7. สวนสนุก ข + วัด (park_b)
1. ไส้กรอกอีสาน sausage — Isan sausages on a skewer with ginger and chili
2. ลูกชิ้นปิ้ง meatball — grilled meatballs on bamboo skewers with sauce
3. ไข่นกกระทา quaileggs — fried quail eggs in a small tray
4. ไอติมกะทิมะพร้าว coconutice — coconut ice cream in a coconut shell
5. ลูกชุบ luukchup — tiny shiny fruit-shaped Thai sweets
6. ขนมไทย kanomthai — colourful layered Thai desserts on a banana leaf
7. ชุดธูปเทียนดอกไม้ offering — incense sticks, candle and lotus flower set
8. พวงมาลัยดอกมะลิ malai — white jasmine garland with red rose tassel

## 8. วัด + ของพิเศษ (temple)
1. ผ้ายันต์นำโชค amulet — small red cloth talisman with golden pattern (no letters)
2. ข้าวต้มมัด khaotom — sticky rice wrapped in banana leaf tied with string
3. น้ำลำไยเย็น namlamyai — glass of iced longan drink with longan fruit
4. ขนมแต่งงาน wedcake — white tiered wedding cake with pink flowers
5. ไข่สัตว์เลี้ยงปริศนา petegg — cream egg with pastel spots
6. ไข่หายาก petegg2 — blue egg with silver stars
7. ไข่เอพิก petegg3 — purple egg with golden swirls, glowing sparkle
8. ไข่อวกาศ petegg4 — dark navy egg with tiny planets and stars

## 9. ตุ๊กตาตู้คีบ (plush) — ตาราง 3x3
1. ตุ๊กตาเป็ดเหลือง py_duck — yellow rubber-duck plush
2. ตุ๊กตาหมีน้อย py_cub — tiny cream bear cub plush
3. ตุ๊กตากระต่าย py_bunny — white bunny plush holding a carrot
4. ตุ๊กตาแมวลาย py_cat — orange striped cat plush
5. ตุ๊กตาหมีสีน้ำตาล py_bear — brown teddy bear plush
6. ตุ๊กตาแพนด้า py_panda — panda plush
7. ตุ๊กตาไดโนเขียว py_dino — green dinosaur plush
8. ตุ๊กตาดาวยิ้ม py_star — smiling yellow star plush
9. ตุ๊กตาหมีทองคำ py_gold — shiny golden teddy bear plush with sparkles

(ชุด 9 เปลี่ยนส่วนหัวเป็น `3 columns x 3 rows grid, 9 separate objects`)
