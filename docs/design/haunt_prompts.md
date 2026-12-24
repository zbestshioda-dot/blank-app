# 🖼️ Prompt รูปบ้านผีสิง (ก๊อปไปใช้ได้เลย)
ทุกรูป: พื้นหลังโปร่งใส (หรือพื้นเรียบสีเดียว), ไม่มีตัวหนังสือ, ไม่มีเงา · อัปโหลดเข้า `tools/sheets/`

## 1) ผี 5 ตัว — แถวเดียว 3 เฟรม ลอยขึ้นลง (ตัวละ 1 รูป → `haunt_<ชื่อ>.png`)
```
Pixel art chibi ghost sprite, 1 row x 3 frames floating animation, transparent background, cozy top-down life-sim RPG style,
1px navy outline, flat shading with 1 highlight and 1 shadow tone, no anti-aliasing, same size in every frame, no text, no shadow.
[DESCRIPTION]
```
- กระสือ: `Thai folklore Krasue: a floating woman's head with long black hair, glowing green-red dangling entrails below, pale face, eerie but cute chibi`
- ปอบ: `Thai folklore Phi Pop: hunched old villager ghost, grey skin, messy white hair, red glowing eyes, ragged dark sarong, hands reaching forward`
- ผีหญิงชุดไทย: `Thai ghost lady in old faded traditional Thai dress (chut thai, sabai shawl), very long black hair covering half the face, pale blue skin, feet hidden in mist`
- กุมารทอง: `Kuman Thong: small golden-skinned spirit child with topknot hair, red cloth wrap, giggling, faint gold glow`
- เปรต: `Thai Pret: very tall thin hungry ghost, tiny mouth, long neck, bony grey body, wispy loincloth, sad droopy eyes`

## 2) เรือนไม้ร้าง (ตึกในเมือง) → `tools/sheets/haunt_house.jpg`
```
Pixel art building, cozy top-down life-sim RPG style, 3/4 top-down view, plain beige background, 1px dark brown outline,
flat shading, no text, no shadow. An abandoned old Thai teak stilt house, dark weathered wood, broken shutters, sagging roof,
overgrown vines and banana trees, cobwebs, a dim red lantern by the door, a small neglected spirit house in front.
```

### 2ข) เรือนไม้ร้างแบบใหม่ (24 ธ.ค.: ตัวเดิมวาดเฉียง ขอบบาง ไม่เข้ากับตึกอื่น) → `hh_house` + `season/w/hh_house` ✅ ใส่แล้ว (`haunt()` ใน `tools/cut_season.py`)
ภาพอ้างอิง = บ้าน Lv.3, Lv.4 และร้านในวัดบนพื้นชมพู
```
Use the attached picture ONLY as the style reference: same straight front view, same pixel size, same thick dark brown outline (#2b1a10), same soft shading and colour depth. Do not copy those buildings.
Draw one NEW building: an abandoned haunted Thai wooden house for a cozy 2D pixel-art town game. Draw it TWICE side by side, exactly the same house in the same size: LEFT = normal, RIGHT = the same house in winter with snow on the roofs, ledges, railing and steps, and small icicles under the eaves.
VIEW: perfectly straight front view, symmetrical, flat to the camera like the reference houses. No side wall visible, not angled, not isometric.
THE HOUSE: old dark teak house on short thick posts, two-tier Thai gable roof with curved finials at the ends, one finial broken. Wide wooden steps in the exact middle lead up to a big old double door standing slightly open, black inside. One shuttered window on each side: one shutter hangs crooked, a faint eerie green glow comes through the gaps. Missing and slipped grey-purple roof tiles, moss, cobwebs in the corners, cracked and boarded planks, vines climbing the left posts, two dim red paper lanterns beside the door, one small black crow on the roof ridge. Spooky but cute, not gory.
COLOURS: weathered grey-brown wood, faded grey-purple roof, small accents of red lantern and pale green light. It must stand out clearly from a green lawn.
PROPORTIONS: each house about as wide as it is tall; the door about one quarter of the house height.
BACKGROUND: one flat solid magenta #FF00FF everywhere, also in the gaps under the house. Wide empty space between the two houses, nothing touching the picture edge. No ground, no grass, no shadow, no people, no ghosts, no text, no signs.
Crisp pixel-art edges, no blur. 2048x1024.
```

## 3) ของทำพิธี + กุญแจ (แผ่นเดียว 3x3) → `tools/sheets/haunt_items.jpg`
```
Pixel art item icons sheet, 3x3 grid, plain beige background, 1px dark brown outline, flat shading, no text, no shadow,
each icon centered in its cell, same scale. Items: old brass key, rusty iron key, red-ribbon golden key, bundle of 3 incense sticks,
white sacred thread spool (sai sin), silver bowl of holy water with floating jasmine, faded black-and-white portrait photo in wooden frame,
lit white candle on brass stand, small paper talisman (yant) with red ink.
```

## 4) เฟอร์นิเจอร์ในบ้าน (แผ่นเดียว) → `tools/sheets/haunt_furn.jpg`
```
Pixel art furniture sheet, top-down 3/4 view, cozy life-sim RPG style, plain beige background, 1px dark brown outline,
flat shading, no text, no shadow, items spaced apart. Haunted old Thai house props: dusty teak cabinet, broken wooden bed with
mosquito net, old Buddha altar shelf (empty, with wilted flowers), clay water jars, rattan chair rocking, torn folding screen,
cracked mirror, pile of old clay pots, coffin-shaped wooden box, cobweb corner pieces, floor of dark wooden planks (tileable 48px).
```

## 5) แบนเนอร์ตอนเริ่ม/ชนะ → `public/assets/haunt_banner.webp` (กว้าง ~1200x500)
```
Pixel art wide banner, cozy-spooky Thai village night, an old teak stilt house with glowing window, full moon,
three chibi friends holding flashlights at the door, faint ghost silhouettes inside, purple-navy palette, no text.
```
