# Prompt ฉากหลังตัวละคร 12 ฉาก (31 ธ.ค. · เจ้าของวาดด้วย Codex)

**ทำไม:** ฉากฟ้า เนิน ต้นไม้กลมๆ หลังตัวละคร วาดด้วยโค้ดใน `public/scenes.js` จึงเรียบและแบนกว่าตึก ไอคอน และตัวละคร เห็นในหน้าผู้เล่น เพื่อน LifeWork สัตว์เลี้ยง แข่งตกปลา และการ์ดชวนเพื่อน
**ไม่กระทบของผู้เล่น:** ทุกฉากเลือกได้ฟรี (`show.js`) ชื่อ ลำดับ และธีมคงเดิม ใครเลือกฉากไหนไว้ก็ยังเป็นฉากนั้น

แนบ 2 ภาพทุกครั้ง: `tools/sheets/ref_shops.jpg` (ลายมือ) + `tools/sheets/ref_scenes_now.png` (ฉากเดิม มีเลข 1–12)

## แผ่นที่ 1: ฉาก 1–6 → `tools/sheets/scenes_a.png`
```
Generate one image and save it as tools/sheets/scenes_a.png. Do not change any other file.
Two pictures are attached. Picture A (four shops) is the STYLE reference: match its pixel size, warm light, rich shading, colour family and level of detail. Do not copy its buildings or its magenta background. Picture B (12 numbered scenes) shows the CONTENT and layout to keep: same subject, same time of day, same main colours, but redrawn with the richness of picture A.
Create one landscape 3:2 picture: a sheet of 6 wide background scenes for a cozy 2D pixel art Thai town game, 2 columns x 3 rows, equal cells, separated by straight flat magenta #FF00FF bars, the same bar around the outside. Each scene fills its cell to the edges and is about 2.3 times as wide as it is tall.
SAME IN EVERY SCENE: side view, straight horizon. The ground starts at 70 percent of the height and is flat, calm and empty: a game character will stand there in the middle. The middle third of the scene stays quiet, interesting things stand left and right. Nothing important touches the top or side edges, they may be cropped.
Row 1, left: scene 1, a town park on a clear day, leafy trees with shaded crowns, soft hills, white clouds, small flowers, a light dirt path. Row 1, right: scene 2, a flower garden, pink sky, white wooden fence, full flower bushes, a pale path.
Row 2, left: scene 3, a Thai beach, turquoise sea with small waves, a wooden sailboat far away, a palm tree at the right, shells on the sand. Row 2, right: scene 4, snow, high mountains, snowy pine trees left and right, a small snowman at the right.
Row 3, left: scene 5, sunset over hills, a big low sun, glowing clouds, warm dry grass. Row 3, right: scene 6, the town at night, dark blue sky with a moon, lit windows, two street lamps with warm light left and right, a clean road.
Clean crisp pixel art, hard pixel edges, one pixel size everywhere, no blur, no painted brush strokes, no flat vector shapes.
No people, no animals, no text, no letters, no numbers, no logo, no watermark, no frames. No magenta or hot pink inside the scenes.
```

## แผ่นที่ 2: ฉาก 7–12 → `tools/sheets/scenes_b.png` · แนบ `scenes_a.png` เพิ่มเป็นภาพที่ 3
```
Generate one image and save it as tools/sheets/scenes_b.png. Do not change any other file.
Three pictures are attached. Picture A (four shops) and picture C (6 finished scenes) are the STYLE reference: match their pixel size, light, shading and level of detail exactly, as if the same artist drew this sheet on the same day. Picture B (12 numbered scenes) shows the CONTENT and layout to keep: same subject and same main colours, redrawn with the richness of picture C.
Create one landscape 3:2 picture: a sheet of 6 wide background scenes for a cozy 2D pixel art town game, 2 columns x 3 rows, equal cells, separated by straight flat magenta #FF00FF bars, the same bar around the outside. Each scene fills its cell to the edges and is about 2.3 times as wide as it is tall.
SAME IN EVERY SCENE: side view, straight horizon. The ground starts at 70 percent of the height and is flat, calm and empty: a game character will stand there in the middle. The middle third of the scene stays quiet, interesting things stand left and right. Nothing important touches the top or side edges, they may be cropped.
Row 1, left: scene 7, space, dark violet sky with stars and a soft nebula, an orange ringed planet at the right, a small blue planet at the left, purple moon ground with craters. Row 1, right: scene 8, a deep forest, layers of tall pine trees, soft light beams, red mushrooms and ferns, a dirt path.
Row 2, left: scene 9, a desert, warm orange sky, dunes, flat rock hills, one far pyramid, cactuses left and right. Row 2, right: scene 10, a volcano at night, glowing lava streams, a dark rock ground with thin glowing cracks.
Row 3, left: scene 11, two cherry blossom trees left and right, a far mountain with a snowy top, falling petals, soft pink sky, light green grass and a pale path. Row 3, right: scene 12, a golden winner's stage, golden light rays, a red carpet in the middle, piles of gold bars left and right.
Clean crisp pixel art, hard pixel edges, one pixel size everywhere, no blur, no painted brush strokes, no flat vector shapes.
No people, no animals, no text, no letters, no numbers, no logo, no watermark, no frames. No magenta or hot pink bars inside the scenes.
```

## ดูก่อนรับ
พื้นว่างตรงกลางและเริ่มราว 70% ของความสูง · ไม่มีคน ตัวหนังสือ หรือเลขติดมา · 6 ฉากในแผ่นพิกเซลเท่ากัน · วางข้างตึกในเกมแล้วเหมือนคนเดียวกันวาด

## ตอนใส่เกม
- ตัดตามแถบชมพู แล้วย่อเหลือ 320x138 ด้วย `reduce()` ใน `tools/pixel_set.py` (ชุดสีใหม่ 1 ไฟล์ เรียนรู้จากทั้ง 12 ฉากพร้อมกัน) → `public/assets/scene/0.webp` … `11.webp` (ฉาก 1 = 0)
- แก้จุดเดียว: `sceneArt(i)` ใน `public/scenes.js` ให้คืนภาพเมื่อโหลดแล้ว ระหว่างรอหรือโหลดไม่ได้ใช้ฉากโค้ดเดิม และวาดหน้าต่างซ้ำเมื่อภาพมาถึง โหลดเฉพาะฉากที่ใช้
- พื้นต้องตรง `SC_G` = 96 จาก 138 ไม่งั้นเท้าตัวละครลอย · ตรวจหน้าผู้เล่น เพื่อน สัตว์เลี้ยง แข่งตกปลา การ์ดชวนเพื่อน และหน้าเลือกฉาก
