# 🏪 prompt รูป: 2 เกมร้านสะดวกซื้อ (4 รูป)

1 กล่อง = 1 รูป ก็อปทั้งกล่อง · แนบ `tools/sheets/shift/ref_cashier.png` ทุกครั้ง · ส่งรูปกลับมาตามเลข
**ไม่ต้องวาด:** ลูกค้า ธนบัตรเขียว แดง ม่วง เหรียญ 5 กับ 10 เครื่องสแกน ถุง ใบเสร็จ (มีแล้ว)

## เล่นยังไง
- **คิดเงินทอนลูกค้า:** ลูกค้าเดินมาวางของ ปาดของผ่านเครื่องสแกน แล้วหยิบแบงก์กับเหรียญจากลิ้นชักจริงให้พอดีเงินทอน (เดิมเลือกคำตอบ 4 ข้อ) ลูกค้ารีบ ลูกค้าใจดี และลูกค้าจ่ายเหรียญล้วนสลับกันมา
- **เติมของและจัดเรียงชั้น:** ของโผล่จากลังทีละชิ้น ปาดขึ้นชั้นให้ถูกแถว ครบแถวได้โบนัส เจอของบุบหรือรั่วให้โยนทิ้ง ลูกค้าหยิบของออกไปเรื่อยๆ ต้องเติมให้ทัน

## 1. `store_till_bg` ลิ้นชักเงิน
```
Use the attached picture as the exact style reference: same outline, same colours, same way of drawing.
An empty cash drawer for a cozy 2D life-sim RPG set in a small Thai town, hand-painted pixel art, crisp 2px dark-brown outline (#2a1d14), gentle top-left light, soft shading. Low saturation, no neon, no pure black, no pure white. Seen from straight above, flat, no perspective. Landscape 4:3 picture, full bleed, no frame.
One open wooden cash drawer fills the whole picture, warm brown wood with a dark green felt bottom, thin wooden dividers.
Very important, exact layout: the upper 56% of the picture is ONE row of 5 equal tall rectangular compartments for banknotes. The lower 44% is ONE row of 4 equal compartments for coins, each one a shallow round-cornered bowl. All dividers are perfectly straight, vertical or horizontal, all compartments in one row have the same width.
Every compartment is completely empty: no money, no coins, no paper, no clips.
No people, no hands. No text, no letters, no numbers, no logo.
```

## 2. `store_shelf_bg` ชั้นวางของเปล่า
```
Use the attached picture as the exact style reference: same outline, same colours, same way of drawing.
An empty background scene for a cozy 2D life-sim RPG set in a small Thai town, hand-painted pixel art, crisp 2px dark-brown outline (#2a1d14), gentle top-left light, soft shading. Low saturation, no neon, no pure black, no pure white. Seen from the front at eye level, flat, no perspective. Landscape 4:3 picture, full bleed, no frame.
One big shop shelf in a small convenience store fills the whole picture: cream back panel, warm wooden side posts at the far left and far right edge, three long shelf boards one above the other with a small green and white striped edge.
Very important: the three boards are perfectly straight horizontal lines from the left post to the right post, their top surfaces at 30%, 60% and 90% of the picture height. The space above every board is the same height. The back panel is plain and calm.
All shelves are completely empty: no goods, no price tags, no baskets.
No people, no animals. No text, no letters, no numbers, no logo.
```

## 3. `store_goods` สินค้า 12 ชิ้น
```
Use the attached picture as the exact style reference: same outline, same colours, same pixel size.
A sprite sheet for a cozy 2D life-sim RPG set in a small Thai town, hand-painted pixel art, crisp 2px dark-brown outline (#2a1d14), gentle top-left light, soft shading. Low saturation, no neon, no pure black, no pure white. Goods of a convenience store. Bold shapes, every piece has its own main colour, very easy to tell apart when shown small.
Every piece stands upright, seen straight from the front, alone in the middle of its cell, standing on the same line at 88% of the cell height, about the same height, whole piece visible, wide gaps between them, nothing touches the edge of its cell.
No people, no hands, no faces, no ground, no shadow, no glow, no text, no letters, no numbers, no labels with writing (every label is a plain colour shape), no frames, no grid lines.
Plain flat magenta (#ff00ff) background everywhere, none of it on the pieces. Nothing is see-through: glass and water are drawn in solid pale colours.
Layout: landscape, 4 columns x 3 rows, equal square cells.
Row 1, drinks: clear blue water bottle; small white milk carton with a blue wave; brown iced coffee cup with a lid and a straw; orange juice box.
Row 2, food: loaf of bread in a see-through yellow bag; red cup of instant noodles; green bag of potato chips; dark brown chocolate bar half in a gold wrapper.
Row 3, home things: pink bar of soap in a small box; purple shampoo bottle with a pump; white roll of toilet paper; turquoise toothpaste tube standing on its cap.
```

## 4. `store_things` เงิน ลัง ของเสีย 12 ชิ้น
```
Use the attached picture as the exact style reference: same outline, same colours, same pixel size.
A sprite sheet for a cozy 2D life-sim RPG set in a small Thai town, hand-painted pixel art, crisp 2px dark-brown outline (#2a1d14), gentle top-left light, soft shading. Low saturation, no neon, no pure black, no pure white. Things of a convenience store cashier. Bold shapes, very easy to tell apart when shown small.
Every piece stands alone in the middle of its cell, whole piece visible, wide gaps between them, nothing touches the edge of its cell.
No people, no hands, no ground, no shadow, no glow, no text, no letters, no numbers, no portraits on the money (a plain cream oval instead), no frames, no grid lines.
Plain flat magenta (#ff00ff) background everywhere, none of it on the pieces.
Layout: landscape, 4 columns x 3 rows, equal square cells.
Row 1, play money, seen flat from the front: light blue banknote with a plain cream oval in the middle; light brown banknote with the same plain cream oval, same size; small plain silver coin; small plain golden coin.
Row 2: open empty cardboard box seen from the front, flaps out; the same cardboard box closed with tape; green plastic shopping basket, empty; grey round trash bin with its lid open.
Row 3, spoiled goods: badly dented tin can with a plain red label; milk carton with a crack and a white puddle leaking out; torn chips bag with crumbs falling out; squashed bread bag with a green mould spot.
```
