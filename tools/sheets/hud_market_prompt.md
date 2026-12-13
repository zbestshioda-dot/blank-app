# 🏮 HUD ธีมตลาดไทย (ชุด MK)

## แนวคิด
HUD = แผงตลาดนัดตอนเย็น ของจริงที่คนไทยเห็นทุกวัน: ผ้าใบลายทางแดง-ขาว, ป้ายสังกะสีเคลือบมีหมุด, กระด้งไม้ไผ่สาน, ถาดสังกะสี, กระดาษผ้าดิบ
- **จุดเด่นเดียว:** แถบปุ่มลัดเป็น "แผงขายของ" มีผ้าใบลายทางแดง-ขาวคลุมด้านบน (ตาเห็นก่อน)
- ที่เหลือเงียบ เรียบ ไม่แย่งเกม: ปุ่มกลมเป็นกระด้งสาน, ป้ายเป็นสังกะสีเคลือบสีเดียว

## สี (อบลงในรูป ไม่ใช้ filter)
| ชื่อ | HEX | ใช้กับ |
|---|---|---|
| แดงชาดผ้าใบ | #B8322A | ลายทางผ้าใบ, ป้ายเงิน |
| ผ้าดิบ | #F2E3C2 | พื้นในกล่อง/ช่อง (ตัวหนังสือดำอ่านชัด) |
| ไม้สักเข้ม | #5A3420 | ขอบ, เส้นตัด 1px |
| ไผ่ | #C9A061 | กระด้ง, ปุ่มกลม |
| ขมิ้น | #E8B23A | ช่องที่เลือก, ไฮไลต์ |
| เขียวขวดยา | #2F6B4F | ป้ายนาฬิกา (สังกะสีเคลือบเขียว) |

## ชิ้นที่ต้องได้ (แทนชิ้นใน assets/farm ชื่อเดิม ขนาดใกล้เดิม)
| ชื่อไฟล์ | แทน | ใช้ทำอะไร |
|---|---|---|
| bar5 | แถบปุ่มลัด (444x122) | แผงไม้ยาว 5 ช่อง + ผ้าใบลายทางแดง-ขาวขอบหยักคลุมด้านบน |
| sq1 | ช่องในแผง/แถวล่าง (61x61) | ถาดสังกะสีสี่เหลี่ยมมุมมน พื้นผ้าดิบ |
| gold | ช่องที่เลือก (114x114) | ถาดเดียวกัน ขอบขมิ้นหนา |
| plate | พื้นแถวล่าง (342x128) | ชั้นไม้ระแนงยาว |
| ring | ปุ่มกลมเล็ก (154x156) | กระด้งไผ่สานกลม ตรงกลางโล่งสีผ้าดิบ |
| disc | ปุ่มแอ็กชันใหญ่ (204x204) | กระด้งไผ่ใบใหญ่ ขอบหนาสองชั้น ตรงกลางโล่ง |
| pill | ป้ายนาฬิกา (192x60) | ป้ายสังกะสีเคลือบเขียว มีหมุด 4 มุม ตรงกลางผ้าดิบ |
| sign2 | ป้ายเงิน (180x80) | ป้ายสังกะสีเคลือบแดง แขวนเชือก ตรงกลางผ้าดิบ |
| board | กล่องเควสต์ (260x184) | กระดานไม้ติดกระดาษผ้าดิบ หนีบไม้หนีบผ้า 2 ตัว |
| slot | กรอบรูปโปรไฟล์ (105x105) | กรอบไม้สักสี่เหลี่ยม มุมทองเหลือง ตรงกลางโล่ง |

## Prompt (วางในเครื่องสร้างรูป ได้ 1 แผ่น)
```
Pixel art game HUD kit sheet, Thai night-market theme, cozy top-down life-sim RPG style, 1px dark brown outline (#5A3420),
flat shading with 1 highlight + 1 shadow tone, no text, no letters, no numbers, no icons inside, no drop shadow,
plain flat beige background (#E9DCC0), every piece separated with wide empty space, laid out in a 4x3 grid:
row 1: [long wooden market stall shelf with 5 empty square tray slots and a red-and-white striped canvas awning with scalloped edge on top, wide 4:1]
       [one empty rounded-square tin tray, cream (#F2E3C2) inside]  [same tray with a thick turmeric-yellow (#E8B23A) rim]
row 2: [long low wooden slat shelf, wide 3:1]  [small round woven bamboo winnowing tray (#C9A061), empty cream centre]
       [big round woven bamboo winnowing tray, double thick rim, empty cream centre]
row 3: [bottle-green (#2F6B4F) enamel tin sign, wide 3:1, rounded corners, 4 rivets, cream centre]
       [red (#B8322A) enamel tin sign hanging from a string, wide 2:1, cream centre]
       [wooden board with a cream paper sheet held by 2 wooden clothes pegs, 4:3]
       [square teak picture frame with small brass corners, empty centre]
Warm evening market colours, soft and calm (not neon), same pixel size on every piece.
```

## พอได้รูปแล้ว
1. อัปโหลดเป็น `tools/sheets/hud_market.jpg`
2. ผมตัดเป็น `public/assets/market/*.webp` (ชื่อเดียวกับตารางบน)
3. ใส่เป็นธีมสลับได้ (`body.farm.mkt`) ⚙️ → ธีม HUD: ไม้ฟาร์ม / ตลาดไทย — ธีมเดิมยังอยู่ กดกลับได้
4. เช็กมือถือแนวตั้ง แนวนอน คอม: ไม่ทับกัน, ตัวหนังสืออ่านชัดบนผ้าดิบ, ไอคอนยังมีเงาเข้มใต้
