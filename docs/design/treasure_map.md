# 🗺️ ลายแทงสมบัติ (แผน 26 ธ.ค. ยังไม่ลงมือทำ)

## เป้าหมาย
ให้ผู้เล่นได้รู้สึกเหมือนนักล่าสมบัติ: อ่านภาพใบ้เอง เดินสำรวจเมือง แล้วลุ้นตอนเปิดหีบ
คนเล่น: ทุกกลุ่ม คนใหม่ได้รู้จักเมือง ขาประจำได้ของสะสมนอกจากปลา

## วงจรการเล่น
1. ทำอะไรที่ทำอยู่แล้ว (ภารกิจ เข้ากะ ตกปลา เก็บผัก) → ได้เศษแผนที่ ครบ 4 ชิ้น = ลายแทง 1 ใบ
2. ดูภาพใบ้: ภาพมุมหนึ่งของเมือง + คำใบ้ 1 บรรทัด ไม่มีลูกศร → เดินไปให้ถูกที่ → เข้าใกล้แล้วบอก "อุ่น / ร้อน"
3. ขุดให้ตรงจังหวะ 3 ที → หีบโผล่ → เปิดลุ้น → ได้ของเก่าเข้าตู้ → อยากต่อใบหน้าให้ครบชุด

**เล่นกับเพื่อน:** คนละ 2 เศษรวมเป็นใบเดียวได้ เดินหาด้วยกัน ขุดคนละที แล้วได้หีบคนละใบ (ใช้เศษแค่ครึ่งเดียว = เหตุผลที่จะชวนเพื่อน)

## ตัวเลข (ค่าตั้งต้น ปรับหลังลองเล่น)
- งานอาชีพ Lv 1 เดินปกติได้ราว 85–170 LC/นาที (`tools/career_balance.js`) → ลายแทงใช้ราว 4 นาที ได้เฉลี่ยราว 300 LC = 75 LC/นาที ตั้งใจให้ต่ำกว่างาน เพราะรางวัลหลักคือของสะสม
- เศษ: โอกาส 1 ใน 3 ต่อภารกิจ พลาด 3 ครั้งติด ครั้งที่ 4 ได้แน่ · จบกะเกรด A ได้ 1 ชิ้น · ตกปลา/เก็บผัก โอกาสน้อย · วันละไม่เกิน 8 ชิ้น
- เปิดหีบได้วันละ 2 ใบต่อคน (นับรวมหีบที่ได้จากเพื่อน) ใบที่เหลือเก็บไว้ได้ ไม่หมดอายุ
- หีบไม้ 70% (200 LC + วัสดุ) · หีบเงิน 25% (450 LC + วัสดุมากขึ้น) · หีบทอง 5% (1,000 LC) เปิดครบ 15 ใบต้องได้ทองสักครั้ง
- ของเก่า 12 ชิ้น 3 ชุด โอกาส 40% ต่อหีบ ไม่ออกซ้ำ → ครบราว 30 หีบ (เล่นทุกวัน ~15 วัน)
- ครบชุด (4 ชิ้น) = ของแต่งบ้าน 1 ชิ้น · ครบ 12 = ฉายา "นักล่าสมบัติ" + ตู้โชว์

## ของที่ดูดเงินออก
ขัดของเก่าก่อนตั้งโชว์ ชิ้นละ 500 LC (รวม 6,000) · ซื้อคำใบ้เพิ่ม 100 LC ถ้าหาไม่เจอ (คนที่หาเกิน 5 นาทีได้ฟรี)

## หน้าจอ/ปุ่ม
- กระเป๋า → ลายแทง: กระดาษเก่า 4 ช่อง ครบแล้วกด "ออกล่า" · ระหว่างล่ามีป้ายเล็กป้ายเดียว แตะเพื่อดูภาพซ้ำ ปิดได้
- ปุ่มใหญ่เดิมกลายเป็น "ขุด" เมื่อยืนใกล้พอ ไม่เพิ่มปุ่มใหม่บนจอ · ไม่มีป้ายเด้งทุกครั้งที่ได้เศษ (ขึ้นบรรทัดซ้ายเหมือน EXP)
- ตู้ของเก่า = หน้าใหม่ในสมุดชีวิต ชิ้นที่ยังไม่ได้เป็นเงาดำ

## โค้ด
- `server/treasure.js` กติกาล้วน (เศษ จุด อุ่น/ร้อน หีบ ชุด) + `server/treasure.test.js` · ต่อกับเกมใน `server/town_treasure.js`
- `public/treasure.js` ป้าย หน้าต่าง ฉากขุด + `public/css/treasure.css` · ใช้ท่าขุดของ `toolgrip.js`
- จุดซ่อน 36 จุด: เมือง 24 หมู่บ้าน 6 วัด 6 (ไม่มีป่าพิษ เพราะต้องใส่ชุดกันพิษ) เทสต์ว่าเดินถึงทุกจุด ไม่ทับประตู ถนน และที่ดินฐานแก๊ง
- ภาพใบ้ตัดจากแผนที่เมืองล่วงหน้าด้วย `tools/cut_treasure.py` แล้วโหลดทีละภาพ
- ช่องบันทึกใหม่ช่องเดียว `a.trs` ผู้เล่นเก่าที่ไม่มี = เริ่มจากศูนย์

## กันโกง/ข้อมูลผู้เล่น
เซิร์ฟเวอร์เป็นคนสุ่มจุด วัดระยะ และเปิดหีบ หน้าเว็บได้แค่เลขภาพ ไม่ได้พิกัด · เฉลยในโซเชียลยังเป็นไปได้ แต่จำกัดวันละ 2 หีบ · เศษกับของเก่าขาย/โอนไม่ได้ กันไอดีเสริม · ไม่แตะของเดิมของผู้เล่น

## ภาพ/เสียง
รูปใหม่ 2 แผ่น (prompt ด้านล่าง) ที่เหลือใช้ของเดิม: จอบ ท่าขุด ดินกระเด็น แผนที่เมือง · เสียงใหม่ 3 เสียง ทำด้วยโค้ด: จอบกระทบหีบ หีบเปิด ได้ของเก่า

## NEWS
- 🗺️ ลายแทงสมบัติมาแล้ว! ทำงาน ตกปลา เก็บผัก ได้เศษแผนที่ ครบ 4 ชิ้นออกล่าได้เลย
- 👫 ชวนเพื่อนรวมเศษคนละครึ่ง ขุดด้วยกัน ได้หีบคนละใบ
- 🏺 สะสมของเก่า 12 ชิ้น ครบชุดได้ของแต่งบ้าน

## ความเสี่ยง + ตัดอะไรได้
- ภาพใบ้ยากหรือง่ายไป → เก็บเวลาที่ใช้ต่อจุด แล้วเปลี่ยนจุดที่คนหาไม่เจอ
- **รอบ 1 (ปล่อยได้เลย):** เศษ → ภาพใบ้ → ขุด → หีบ → ของเก่า 12 ชิ้น เล่นคนเดียว
- **รอบ 2:** รวมเศษกับเพื่อน ของแต่งบ้านครบชุด ฉายา · **ตัดได้:** ขัดของเก่า ซื้อคำใบ้

## prompt รูป (แนบ `tools/sheets/shift/ref_brahmin.png` ทั้ง 2 แผ่น)
**1. `treasure_things` หีบ แผนที่ 12 ชิ้น**
```
Use the attached picture as the exact style reference: same outline, same colours, same pixel size.
A sprite sheet for a cozy 2D life-sim RPG set in a small Thai town, hand-painted pixel art, crisp 2px dark-brown outline (#2a1d14), gentle top-left light, soft shading. Low saturation, no neon, no pure black, no pure white. Treasure hunt things. Bold shapes, very easy to tell apart when shown small.
Every piece stands alone in the middle of its cell, whole piece visible, wide gaps between them, nothing touches the edge of its cell. No people, no hands, no ground, no shadow, no glow, no text, no letters, no numbers, no labels, no frames, no grid lines.
Plain flat magenta (#ff00ff) background everywhere, none of it on the pieces. Nothing is see-through.
Layout: landscape, 4 columns x 3 rows, equal square cells. Closed and open chests have the same size and are seen from the front and a little from above.
Row 1: closed wooden chest with iron bands; the same wooden chest open and empty; closed silver chest with blue gems; the same silver chest open and empty.
Row 2: closed golden chest with a red gem; the same golden chest open and empty; small mound of dug earth with a dark hole; rolled-up old map tied with a red string.
Row 3: one old square treasure map, blank worn parchment with burnt edges, torn into four pieces, one piece in each cell: top-left piece, top-right piece, bottom-left piece, bottom-right piece.
```
**2. `treasure_relics` ของเก่า 12 ชิ้น** (แถวละชุด: ครัวโบราณ · ท่าเรือเก่า · ของเล่นวันวาน)
```
Use the attached picture as the exact style reference: same outline, same colours, same pixel size.
A sprite sheet for a cozy 2D life-sim RPG set in a small Thai town, hand-painted pixel art, crisp 2px dark-brown outline (#2a1d14), gentle top-left light, soft shading. Low saturation, no neon, no pure black, no pure white. Charming old Thai everyday things found in the ground, clean and pretty, slightly worn. Bold shapes, very easy to tell apart when shown small.
Every piece stands alone in the middle of its cell, whole piece visible, wide gaps between them, nothing touches the edge of its cell. No people, no hands, no religious objects, no statues, no weapons, no ground, no shadow, no glow, no text, no letters, no numbers, no labels, no frames, no grid lines.
Plain flat magenta (#ff00ff) background everywhere, none of it on the pieces. Nothing is see-through.
Layout: landscape, 4 columns x 3 rows, equal square cells.
Row 1, old kitchen: painted clay water jar with a lid; enamel food carrier with three stacked tins; brass mortar and pestle; blue-and-white porcelain bowl.
Row 2, old pier: brass ship compass; brass hand bell; old oil lantern; short brass telescope.
Row 3, old toys: tin wind-up boat; wooden spinning top with string; coconut-shell horse on a rope; small wooden music box.
```
