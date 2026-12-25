# รูปที่ต้องใช้ในช่วงที่ 1 (ทุ่งนา)

ไฟล์นี้สร้างจาก `../tools/prompts.py` อย่าแก้ที่นี่ · หน้ากดคัดลอก: `prompts/index.html` · กติกาภาพ: `ART.md`

ทั้งหมด 39 แผ่น ลายสีอื่นใช้ prompt เดิม เปลี่ยนแค่บรรทัด CHARACTER

1. ทำ "แบบตัวละคร" ของตัวนั้นก่อน 1 รูป โดยแนบ `../art/banner.png`
2. ชอบแล้ว ทำแผ่นท่า โดยแนบแบนเนอร์กับแบบตัวละครทุกครั้ง
3. วางรูปใน `origins/art/` ชื่อไฟล์ตามหัวข้อ ลายอื่นต่อท้ายชื่อ เช่น `cat_1_idle_ดำ.png`

## แมว

### cat_0_design.png · แบบตัวละคร
รูปนี้คือแบบหลัก ชอบแล้วค่อยทำแผ่นอื่น และแนบรูปนี้ทุกครั้ง
```
I attached the game banner: follow its style.

STYLE: 32-bit era comic-book pixel art, like a late-1990s 2D arcade brawler on a 32-bit console. Cute rounded chibi shape: a big head and a short body. Bold near-black ink outline (#1B0F12) around the whole silhouette, thicker outside and thinner inside, like an inked comic panel. Hard-edged cel shading with exactly 3 tones per colour (light, mid, dark) plus one small highlight. Light always comes from the upper left. A few short ink strokes for folds, fur and muscle. Big, exaggerated, easy-to-read comic expressions and strong poses. Rich saturated palette, about 32 colours. Crisp square pixels, all the same size. No blur, no soft gradients, no smooth painted texture, no 3D render, no halftone dots.

CHARACTER: a small chubby orange tabby cat with white belly, white muzzle and white paws, dark orange stripes, big round dark eyes, pink inner ears, a long thick striped tail with a white tip, red collar with a round golden bell.

PICTURE: one square image with this one character only, full body, standing relaxed, three-quarter side view facing RIGHT, eyes open, friendly confident face, hands or paws empty, filling 75% of the height. This is the master design for all later animation sheets, so every detail of face, clothes, fur pattern and colours must be clear.

BACKGROUND: one flat solid magenta #FF00FF. No magenta or hot pink on the character.
DO NOT DRAW: text, ground, shadow, weapon, extra views, extra characters.
```

### cat_1_idle.png · นั่ง กระพริบตา ส่ายหาง
แถว 1 กระพริบตา · แถว 2 ส่ายหาง · แถว 3 ยืนหายใจ · แถว 4 มองรอบๆ หาว
```
I attached two pictures: the game banner (follow its style) and the approved design of this character (copy it exactly).

STYLE: 32-bit era comic-book pixel art, like a late-1990s 2D arcade brawler on a 32-bit console. Cute rounded chibi shape: a big head and a short body. Bold near-black ink outline (#1B0F12) around the whole silhouette, thicker outside and thinner inside, like an inked comic panel. Hard-edged cel shading with exactly 3 tones per colour (light, mid, dark) plus one small highlight. Light always comes from the upper left. A few short ink strokes for folds, fur and muscle. Big, exaggerated, easy-to-read comic expressions and strong poses. Rich saturated palette, about 32 colours. Crisp square pixels, all the same size. No blur, no soft gradients, no smooth painted texture, no 3D render, no halftone dots.

CHARACTER: a small chubby orange tabby cat with white belly, white muzzle and white paws, dark orange stripes, big round dark eyes, pink inner ears, a long thick striped tail with a white tip, red collar with a round golden bell.

SPRITE SHEET, 16 frames of animation:
Row 1: Sitting and blinking, body and tail do not move at all: eyes open, eyes half closed, eyes fully closed, eyes half open.
Row 2: Sitting, only the tail moves, slow and wide: tail curved far to the left, tail straight up, tail curved far to the right, tail straight up with a curled tip.
Row 3: Standing on four legs, breathing very gently, eyes open, same size in all frames: chest low, chest rising, chest full, chest falling; the tail is up and its tip moves a little each frame.
Row 4: Curious idle: one ear twitches, looks back over its shoulder, huge yawn showing small teeth, stretches with the front down and the rear up.

It is a normal four-legged cat: it never stands like a person and never holds things in its paws.

LAYOUT: one square image, exactly 4 columns x 4 rows = 16 equal cells. One pose per cell, 16 poses in total. Each row is one animation, played left to right, frame 1 to frame 4, and frame 4 must lead smoothly back to frame 1 or to rest.
CONSISTENCY: the same character in all 16 cells: same face, same colours, same clothes, same body size. Three-quarter side view facing RIGHT in every cell. In walk and run rows the legs must be clearly different in all 4 frames, and the head stays at the same height and place. Unless a row says otherwise, the eyes stay open with the same calm face and the body never grows or shrinks between frames. An item used in a row (bowl, ball) stays in all 4 frames of that row. The feet stand on the same invisible line in every row, near the bottom of the cell. The character fills about 60% of the cell height; every hair, tail, hand and foot stays fully inside its own cell with an empty margin all around.
BACKGROUND: one flat solid magenta #FF00FF everywhere, also between arms and legs. No magenta or hot pink on the character itself.
DO NOT DRAW: text, letters, numbers, grid lines, frames, ground, shadows, speed lines, dust, sparks, slash effects, motion lines, white scribbles, speech bubbles, extra characters.
```

### cat_2_move.png · เดิน วิ่ง กระโดด
แถว 1 เดิน · แถว 2 วิ่ง · แถว 3 กระโดด · แถว 4 ย่องเบาๆ
```
I attached two pictures: the game banner (follow its style) and the approved design of this character (copy it exactly).

STYLE: 32-bit era comic-book pixel art, like a late-1990s 2D arcade brawler on a 32-bit console. Cute rounded chibi shape: a big head and a short body. Bold near-black ink outline (#1B0F12) around the whole silhouette, thicker outside and thinner inside, like an inked comic panel. Hard-edged cel shading with exactly 3 tones per colour (light, mid, dark) plus one small highlight. Light always comes from the upper left. A few short ink strokes for folds, fur and muscle. Big, exaggerated, easy-to-read comic expressions and strong poses. Rich saturated palette, about 32 colours. Crisp square pixels, all the same size. No blur, no soft gradients, no smooth painted texture, no 3D render, no halftone dots.

CHARACTER: a small chubby orange tabby cat with white belly, white muzzle and white paws, dark orange stripes, big round dark eyes, pink inner ears, a long thick striped tail with a white tip, red collar with a round golden bell.

SPRITE SHEET, 16 frames of animation:
Row 1: Walk cycle on four legs, big clear steps: (1) near front leg reaching far forward and near back leg far back, (2) all legs under the body with the far front paw lifted, (3) near front leg far back and near back leg reaching far forward, (4) all legs under the body with the near front paw lifted; the head bobs and the tail sways.
Row 2: Gallop cycle: all four legs gathered under the belly, back legs push off, fully stretched in the air, front paws land.
Row 3: Jump: crouches with the rear up, springs up, top of the jump with paws tucked, lands softly with bent legs.
Row 4: Sneaking low: belly near the ground front right paw forward, freezes with wide eyes, front left paw forward, wiggles its rear ready to pounce.

It is a normal four-legged cat: it never stands like a person and never holds things in its paws.

LAYOUT: one square image, exactly 4 columns x 4 rows = 16 equal cells. One pose per cell, 16 poses in total. Each row is one animation, played left to right, frame 1 to frame 4, and frame 4 must lead smoothly back to frame 1 or to rest.
CONSISTENCY: the same character in all 16 cells: same face, same colours, same clothes, same body size. Three-quarter side view facing RIGHT in every cell. In walk and run rows the legs must be clearly different in all 4 frames, and the head stays at the same height and place. Unless a row says otherwise, the eyes stay open with the same calm face and the body never grows or shrinks between frames. An item used in a row (bowl, ball) stays in all 4 frames of that row. The feet stand on the same invisible line in every row, near the bottom of the cell. The character fills about 60% of the cell height; every hair, tail, hand and foot stays fully inside its own cell with an empty margin all around.
BACKGROUND: one flat solid magenta #FF00FF everywhere, also between arms and legs. No magenta or hot pink on the character itself.
DO NOT DRAW: text, letters, numbers, grid lines, frames, ground, shadows, speed lines, dust, sparks, slash effects, motion lines, white scribbles, speech bubbles, extra characters.
```

### cat_3_fight.png · ท่าต่อสู้
แถว 1 ตั้งท่าสู้ พองขน · แถว 2 พุ่งข่วน · แถว 3 ตบรัว · แถว 4 โดนตี ล้ม ลุก
```
I attached two pictures: the game banner (follow its style) and the approved design of this character (copy it exactly).

STYLE: 32-bit era comic-book pixel art, like a late-1990s 2D arcade brawler on a 32-bit console. Cute rounded chibi shape: a big head and a short body. Bold near-black ink outline (#1B0F12) around the whole silhouette, thicker outside and thinner inside, like an inked comic panel. Hard-edged cel shading with exactly 3 tones per colour (light, mid, dark) plus one small highlight. Light always comes from the upper left. A few short ink strokes for folds, fur and muscle. Big, exaggerated, easy-to-read comic expressions and strong poses. Rich saturated palette, about 32 colours. Crisp square pixels, all the same size. No blur, no soft gradients, no smooth painted texture, no 3D render, no halftone dots.

CHARACTER: a small chubby orange tabby cat with white belly, white muzzle and white paws, dark orange stripes, big round dark eyes, pink inner ears, a long thick striped tail with a white tip, red collar with a round golden bell.

SPRITE SHEET, 16 frames of animation:
Row 1: Fight stance: back arched with fur puffed up, hissing with ears flat, tail thick like a brush, rocks back ready to strike.
Row 2: Pounce attack: crouches with the rear wiggling, launches with claws out, stretched flat in the air with both front paws forward, slams down with claws.
Row 3: Fast paw swipes, standing on three legs: right paw raised, right paw slashes down, left paw raised, left paw slashes down.
Row 4: Hurt: flinches with eyes squeezed shut, tumbles backwards, lies on its side with dizzy eyes, gets back up shaking its head.

It is a normal four-legged cat: it never stands like a person and never holds things in its paws. It looks fierce but still cute. No blood.

LAYOUT: one square image, exactly 4 columns x 4 rows = 16 equal cells. One pose per cell, 16 poses in total. Each row is one animation, played left to right, frame 1 to frame 4, and frame 4 must lead smoothly back to frame 1 or to rest.
CONSISTENCY: the same character in all 16 cells: same face, same colours, same clothes, same body size. Three-quarter side view facing RIGHT in every cell. In walk and run rows the legs must be clearly different in all 4 frames, and the head stays at the same height and place. Unless a row says otherwise, the eyes stay open with the same calm face and the body never grows or shrinks between frames. An item used in a row (bowl, ball) stays in all 4 frames of that row. The feet stand on the same invisible line in every row, near the bottom of the cell. The character fills about 60% of the cell height; every hair, tail, hand and foot stays fully inside its own cell with an empty margin all around.
BACKGROUND: one flat solid magenta #FF00FF everywhere, also between arms and legs. No magenta or hot pink on the character itself.
DO NOT DRAW: text, letters, numbers, grid lines, frames, ground, shadows, speed lines, dust, sparks, slash effects, motion lines, white scribbles, speech bubbles, extra characters.
```

### cat_4_life.png · กิน อาบน้ำ นอน อ้อน
แถว 1 กิน · แถว 2 เลียขน · แถว 3 นอน · แถว 4 ให้ลูบ
```
I attached two pictures: the game banner (follow its style) and the approved design of this character (copy it exactly).

STYLE: 32-bit era comic-book pixel art, like a late-1990s 2D arcade brawler on a 32-bit console. Cute rounded chibi shape: a big head and a short body. Bold near-black ink outline (#1B0F12) around the whole silhouette, thicker outside and thinner inside, like an inked comic panel. Hard-edged cel shading with exactly 3 tones per colour (light, mid, dark) plus one small highlight. Light always comes from the upper left. A few short ink strokes for folds, fur and muscle. Big, exaggerated, easy-to-read comic expressions and strong poses. Rich saturated palette, about 32 colours. Crisp square pixels, all the same size. No blur, no soft gradients, no smooth painted texture, no 3D render, no halftone dots.

CHARACTER: a small chubby orange tabby cat with white belly, white muzzle and white paws, dark orange stripes, big round dark eyes, pink inner ears, a long thick striped tail with a white tip, red collar with a round golden bell.

SPRITE SHEET, 16 frames of animation:
Row 1: Eats a small grilled fish from a wooden bowl: sniffs it, bites, chews with full cheeks, licks its lips with closed eyes.
Row 2: Washing itself: licks a raised front paw, rubs the paw over its ear, licks its shoulder, sits fresh and proud.
Row 3: Sleeping curled up, eyes closed in all four frames: breathing in, body round and full, breathing out, an ear and a paw twitch in a dream.
Row 4: Being loved: rubs its cheek forward with closed eyes, falls on its back, shows its belly with paws in the air, purrs with a big smile.

It is a normal four-legged cat: it never stands like a person and never holds things in its paws.

LAYOUT: one square image, exactly 4 columns x 4 rows = 16 equal cells. One pose per cell, 16 poses in total. Each row is one animation, played left to right, frame 1 to frame 4, and frame 4 must lead smoothly back to frame 1 or to rest.
CONSISTENCY: the same character in all 16 cells: same face, same colours, same clothes, same body size. Three-quarter side view facing RIGHT in every cell. In walk and run rows the legs must be clearly different in all 4 frames, and the head stays at the same height and place. Unless a row says otherwise, the eyes stay open with the same calm face and the body never grows or shrinks between frames. An item used in a row (bowl, ball) stays in all 4 frames of that row. The feet stand on the same invisible line in every row, near the bottom of the cell. The character fills about 60% of the cell height; every hair, tail, hand and foot stays fully inside its own cell with an empty margin all around.
BACKGROUND: one flat solid magenta #FF00FF everywhere, also between arms and legs. No magenta or hot pink on the character itself.
DO NOT DRAW: text, letters, numbers, grid lines, frames, ground, shadows, speed lines, dust, sparks, slash effects, motion lines, white scribbles, speech bubbles, extra characters.
```

### cat_5_mood.png · อารมณ์และเล่น
แถว 1 คาบของกลับมา · แถว 2 งอน · แถว 3 หิว อ้อนขอกิน · แถว 4 เล่นลูกบอล
```
I attached two pictures: the game banner (follow its style) and the approved design of this character (copy it exactly).

STYLE: 32-bit era comic-book pixel art, like a late-1990s 2D arcade brawler on a 32-bit console. Cute rounded chibi shape: a big head and a short body. Bold near-black ink outline (#1B0F12) around the whole silhouette, thicker outside and thinner inside, like an inked comic panel. Hard-edged cel shading with exactly 3 tones per colour (light, mid, dark) plus one small highlight. Light always comes from the upper left. A few short ink strokes for folds, fur and muscle. Big, exaggerated, easy-to-read comic expressions and strong poses. Rich saturated palette, about 32 colours. Crisp square pixels, all the same size. No blur, no soft gradients, no smooth painted texture, no 3D render, no halftone dots.

CHARACTER: a small chubby orange tabby cat with white belly, white muzzle and white paws, dark orange stripes, big round dark eyes, pink inner ears, a long thick striped tail with a white tip, red collar with a round golden bell.

SPRITE SHEET, 16 frames of animation:
Row 1: Trotting proudly with one golden coin in its mouth, head high: four frames of a walk cycle.
Row 2: Sulking: turns its back, sits with its back to the viewer and the tail thumping left, tail thumping right, peeks over its shoulder with half-closed eyes.
Row 3: Hungry: looks up with huge shiny eyes, opens the mouth to cry, lowers a drooping head with a sad face, looks up again hopefully.
Row 4: Playing with a small red ball: taps it, chases it, jumps on it, rolls on its back hugging it.

It is a normal four-legged cat: it never stands like a person and never holds things in its paws. The coin and the ball are the only items allowed.

LAYOUT: one square image, exactly 4 columns x 4 rows = 16 equal cells. One pose per cell, 16 poses in total. Each row is one animation, played left to right, frame 1 to frame 4, and frame 4 must lead smoothly back to frame 1 or to rest.
CONSISTENCY: the same character in all 16 cells: same face, same colours, same clothes, same body size. Three-quarter side view facing RIGHT in every cell. In walk and run rows the legs must be clearly different in all 4 frames, and the head stays at the same height and place. Unless a row says otherwise, the eyes stay open with the same calm face and the body never grows or shrinks between frames. An item used in a row (bowl, ball) stays in all 4 frames of that row. The feet stand on the same invisible line in every row, near the bottom of the cell. The character fills about 60% of the cell height; every hair, tail, hand and foot stays fully inside its own cell with an empty margin all around.
BACKGROUND: one flat solid magenta #FF00FF everywhere, also between arms and legs. No magenta or hot pink on the character itself.
DO NOT DRAW: text, letters, numbers, grid lines, frames, ground, shadows, speed lines, dust, sparks, slash effects, motion lines, white scribbles, speech bubbles, extra characters.
```

### cat_6_baby.png · ตอนแรกเกิด
แถว 1 กระพริบตา ส่ายหาง · แถว 2 เดินเตาะแตะ · แถว 3 กินนม · แถว 4 นอนขดหลับ
```
I attached two pictures: the game banner (follow its style) and the approved design of this character (copy it exactly).

STYLE: 32-bit era comic-book pixel art, like a late-1990s 2D arcade brawler on a 32-bit console. Cute rounded chibi shape: a big head and a short body. Bold near-black ink outline (#1B0F12) around the whole silhouette, thicker outside and thinner inside, like an inked comic panel. Hard-edged cel shading with exactly 3 tones per colour (light, mid, dark) plus one small highlight. Light always comes from the upper left. A few short ink strokes for folds, fur and muscle. Big, exaggerated, easy-to-read comic expressions and strong poses. Rich saturated palette, about 32 colours. Crisp square pixels, all the same size. No blur, no soft gradients, no smooth painted texture, no 3D render, no halftone dots.

CHARACTER: a small chubby orange tabby cat with white belly, white muzzle and white paws, dark orange stripes, big round dark eyes, pink inner ears, a long thick striped tail with a white tip, red collar with a round golden bell.

SPRITE SHEET, 16 frames of animation:
Row 1: Sitting: eyes open tail left, eyes half closed tail middle, eyes closed tail right, eyes open tail middle.
Row 2: Wobbly first steps: steps forward, tips to one side, steps forward, sits down by surprise.
Row 3: Drinks from a small white bowl of milk: looks at it, laps, laps with eyes closed, looks up with milk on its nose.
Row 4: Asleep in a tiny ball: breathing in, round and full, breathing out, a tiny yawn with closed eyes.

It is a normal four-legged cat: it never stands like a person and never holds things in its paws. BABY VERSION: a newborn cat, half the usual body length, an extra big head, tiny legs, fluffy fur, the bell is almost as big as its chin.

LAYOUT: one square image, exactly 4 columns x 4 rows = 16 equal cells. One pose per cell, 16 poses in total. Each row is one animation, played left to right, frame 1 to frame 4, and frame 4 must lead smoothly back to frame 1 or to rest.
CONSISTENCY: the same character in all 16 cells: same face, same colours, same clothes, same body size. Three-quarter side view facing RIGHT in every cell. In walk and run rows the legs must be clearly different in all 4 frames, and the head stays at the same height and place. Unless a row says otherwise, the eyes stay open with the same calm face and the body never grows or shrinks between frames. An item used in a row (bowl, ball) stays in all 4 frames of that row. The feet stand on the same invisible line in every row, near the bottom of the cell. The character fills about 60% of the cell height; every hair, tail, hand and foot stays fully inside its own cell with an empty margin all around.
BACKGROUND: one flat solid magenta #FF00FF everywhere, also between arms and legs. No magenta or hot pink on the character itself.
DO NOT DRAW: text, letters, numbers, grid lines, frames, ground, shadows, speed lines, dust, sparks, slash effects, motion lines, white scribbles, speech bubbles, extra characters.
```

**ลายอื่น** (เปลี่ยนบรรทัด CHARACTER)

- วิเชียรมาศ: `a small chubby Siamese cat with cream fur, dark brown face mask, ears, paws and tail, big round bright blue eyes, a long thick dark brown tail, red collar with a round golden bell`
- ดำ: `a small chubby black cat with blue-grey highlights so its shape stays readable, big round yellow eyes, pink inner ears, a long thick black tail, red collar with a round golden bell`

## หมา

### dog_0_design.png · แบบตัวละคร
รูปนี้คือแบบหลัก ชอบแล้วค่อยทำแผ่นอื่น และแนบรูปนี้ทุกครั้ง
```
I attached the game banner: follow its style.

STYLE: 32-bit era comic-book pixel art, like a late-1990s 2D arcade brawler on a 32-bit console. Cute rounded chibi shape: a big head and a short body. Bold near-black ink outline (#1B0F12) around the whole silhouette, thicker outside and thinner inside, like an inked comic panel. Hard-edged cel shading with exactly 3 tones per colour (light, mid, dark) plus one small highlight. Light always comes from the upper left. A few short ink strokes for folds, fur and muscle. Big, exaggerated, easy-to-read comic expressions and strong poses. Rich saturated palette, about 32 colours. Crisp square pixels, all the same size. No blur, no soft gradients, no smooth painted texture, no 3D render, no halftone dots.

CHARACTER: a small sturdy red-brown Thai Ridgeback puppy with a darker ridge of fur along its back, black muzzle, pointed upright ears, big round dark eyes, a curved sickle tail, blue collar with a round golden bell.

PICTURE: one square image with this one character only, full body, standing relaxed, three-quarter side view facing RIGHT, eyes open, friendly confident face, hands or paws empty, filling 75% of the height. This is the master design for all later animation sheets, so every detail of face, clothes, fur pattern and colours must be clear.

BACKGROUND: one flat solid magenta #FF00FF. No magenta or hot pink on the character.
DO NOT DRAW: text, ground, shadow, weapon, extra views, extra characters.
```

### dog_1_idle.png · นั่ง กระพริบตา ส่ายหาง
แถว 1 กระพริบตา · แถว 2 ส่ายหาง · แถว 3 ยืนหายใจ · แถว 4 มองรอบๆ เกาหู
```
I attached two pictures: the game banner (follow its style) and the approved design of this character (copy it exactly).

STYLE: 32-bit era comic-book pixel art, like a late-1990s 2D arcade brawler on a 32-bit console. Cute rounded chibi shape: a big head and a short body. Bold near-black ink outline (#1B0F12) around the whole silhouette, thicker outside and thinner inside, like an inked comic panel. Hard-edged cel shading with exactly 3 tones per colour (light, mid, dark) plus one small highlight. Light always comes from the upper left. A few short ink strokes for folds, fur and muscle. Big, exaggerated, easy-to-read comic expressions and strong poses. Rich saturated palette, about 32 colours. Crisp square pixels, all the same size. No blur, no soft gradients, no smooth painted texture, no 3D render, no halftone dots.

CHARACTER: a small sturdy red-brown Thai Ridgeback puppy with a darker ridge of fur along its back, black muzzle, pointed upright ears, big round dark eyes, a curved sickle tail, blue collar with a round golden bell.

SPRITE SHEET, 16 frames of animation:
Row 1: Sitting and blinking, body and tail do not move at all: eyes open, eyes half closed, eyes fully closed, eyes half open.
Row 2: Sitting, only the tail and tongue move, fast and happy: tail far to the left, tail in the middle with the tongue out, tail far to the right, tail in the middle with the mouth closed.
Row 3: Standing on four legs, breathing very gently, eyes open, same size in all frames: chest low, chest rising, chest full, chest falling; the tail is up and its tip moves a little each frame.
Row 4: Curious idle: tilts its head to one side, tilts it to the other side, scratches its ear with a back leg, shakes its whole body.

It is a normal four-legged dog: it never stands like a person and never holds things in its paws.

LAYOUT: one square image, exactly 4 columns x 4 rows = 16 equal cells. One pose per cell, 16 poses in total. Each row is one animation, played left to right, frame 1 to frame 4, and frame 4 must lead smoothly back to frame 1 or to rest.
CONSISTENCY: the same character in all 16 cells: same face, same colours, same clothes, same body size. Three-quarter side view facing RIGHT in every cell. In walk and run rows the legs must be clearly different in all 4 frames, and the head stays at the same height and place. Unless a row says otherwise, the eyes stay open with the same calm face and the body never grows or shrinks between frames. An item used in a row (bowl, ball) stays in all 4 frames of that row. The feet stand on the same invisible line in every row, near the bottom of the cell. The character fills about 60% of the cell height; every hair, tail, hand and foot stays fully inside its own cell with an empty margin all around.
BACKGROUND: one flat solid magenta #FF00FF everywhere, also between arms and legs. No magenta or hot pink on the character itself.
DO NOT DRAW: text, letters, numbers, grid lines, frames, ground, shadows, speed lines, dust, sparks, slash effects, motion lines, white scribbles, speech bubbles, extra characters.
```

### dog_2_move.png · เดิน วิ่ง กระโดด
แถว 1 เดิน · แถว 2 วิ่ง · แถว 3 กระโดด · แถว 4 ดมกลิ่น
```
I attached two pictures: the game banner (follow its style) and the approved design of this character (copy it exactly).

STYLE: 32-bit era comic-book pixel art, like a late-1990s 2D arcade brawler on a 32-bit console. Cute rounded chibi shape: a big head and a short body. Bold near-black ink outline (#1B0F12) around the whole silhouette, thicker outside and thinner inside, like an inked comic panel. Hard-edged cel shading with exactly 3 tones per colour (light, mid, dark) plus one small highlight. Light always comes from the upper left. A few short ink strokes for folds, fur and muscle. Big, exaggerated, easy-to-read comic expressions and strong poses. Rich saturated palette, about 32 colours. Crisp square pixels, all the same size. No blur, no soft gradients, no smooth painted texture, no 3D render, no halftone dots.

CHARACTER: a small sturdy red-brown Thai Ridgeback puppy with a darker ridge of fur along its back, black muzzle, pointed upright ears, big round dark eyes, a curved sickle tail, blue collar with a round golden bell.

SPRITE SHEET, 16 frames of animation:
Row 1: Walk cycle on four legs, big clear steps: (1) near front leg reaching far forward and near back leg far back, (2) all legs under the body with the far front paw lifted, (3) near front leg far back and near back leg reaching far forward, (4) all legs under the body with the near front paw lifted; the head bobs and the tail sways.
Row 2: Gallop cycle: all four legs gathered under the belly, back legs push off, fully stretched in the air, front paws land.
Row 3: Jump: crouches with the rear up, springs up, top of the jump with paws tucked, lands softly with bent legs.
Row 4: Sniffing a trail: nose to the ground front right paw forward, nose to the ground front left paw forward, lifts its head with ears up, points forward with one front paw raised and the tail stiff.

It is a normal four-legged dog: it never stands like a person and never holds things in its paws.

LAYOUT: one square image, exactly 4 columns x 4 rows = 16 equal cells. One pose per cell, 16 poses in total. Each row is one animation, played left to right, frame 1 to frame 4, and frame 4 must lead smoothly back to frame 1 or to rest.
CONSISTENCY: the same character in all 16 cells: same face, same colours, same clothes, same body size. Three-quarter side view facing RIGHT in every cell. In walk and run rows the legs must be clearly different in all 4 frames, and the head stays at the same height and place. Unless a row says otherwise, the eyes stay open with the same calm face and the body never grows or shrinks between frames. An item used in a row (bowl, ball) stays in all 4 frames of that row. The feet stand on the same invisible line in every row, near the bottom of the cell. The character fills about 60% of the cell height; every hair, tail, hand and foot stays fully inside its own cell with an empty margin all around.
BACKGROUND: one flat solid magenta #FF00FF everywhere, also between arms and legs. No magenta or hot pink on the character itself.
DO NOT DRAW: text, letters, numbers, grid lines, frames, ground, shadows, speed lines, dust, sparks, slash effects, motion lines, white scribbles, speech bubbles, extra characters.
```

### dog_3_fight.png · ท่าต่อสู้
แถว 1 ตั้งท่าสู้ เห่าเตือน · แถว 2 พุ่งกัด · แถว 3 กัดขวางไว้ · แถว 4 โดนตี ล้ม ลุก
```
I attached two pictures: the game banner (follow its style) and the approved design of this character (copy it exactly).

STYLE: 32-bit era comic-book pixel art, like a late-1990s 2D arcade brawler on a 32-bit console. Cute rounded chibi shape: a big head and a short body. Bold near-black ink outline (#1B0F12) around the whole silhouette, thicker outside and thinner inside, like an inked comic panel. Hard-edged cel shading with exactly 3 tones per colour (light, mid, dark) plus one small highlight. Light always comes from the upper left. A few short ink strokes for folds, fur and muscle. Big, exaggerated, easy-to-read comic expressions and strong poses. Rich saturated palette, about 32 colours. Crisp square pixels, all the same size. No blur, no soft gradients, no smooth painted texture, no 3D render, no halftone dots.

CHARACTER: a small sturdy red-brown Thai Ridgeback puppy with a darker ridge of fur along its back, black muzzle, pointed upright ears, big round dark eyes, a curved sickle tail, blue collar with a round golden bell.

SPRITE SHEET, 16 frames of animation:
Row 1: Fight stance and warning bark: growls low with teeth showing, front legs spread, barks with the mouth wide open and the body jerked forward, mouth closes with ears up.
Row 2: Bite attack: crouches with teeth showing, leaps forward, jaws wide open in the air, jaws snap shut on landing.
Row 3: Holding an enemy that is not drawn: jaws clenched and leaning back, pulls left with paws digging in, pulls right with paws digging in, lets go and jumps back.
Row 4: Hurt: flinches with eyes squeezed shut, tumbles backwards, lies on its side with dizzy eyes, gets back up shaking its head.

It is a normal four-legged dog: it never stands like a person and never holds things in its paws. It looks fierce but still cute. No blood.

LAYOUT: one square image, exactly 4 columns x 4 rows = 16 equal cells. One pose per cell, 16 poses in total. Each row is one animation, played left to right, frame 1 to frame 4, and frame 4 must lead smoothly back to frame 1 or to rest.
CONSISTENCY: the same character in all 16 cells: same face, same colours, same clothes, same body size. Three-quarter side view facing RIGHT in every cell. In walk and run rows the legs must be clearly different in all 4 frames, and the head stays at the same height and place. Unless a row says otherwise, the eyes stay open with the same calm face and the body never grows or shrinks between frames. An item used in a row (bowl, ball) stays in all 4 frames of that row. The feet stand on the same invisible line in every row, near the bottom of the cell. The character fills about 60% of the cell height; every hair, tail, hand and foot stays fully inside its own cell with an empty margin all around.
BACKGROUND: one flat solid magenta #FF00FF everywhere, also between arms and legs. No magenta or hot pink on the character itself.
DO NOT DRAW: text, letters, numbers, grid lines, frames, ground, shadows, speed lines, dust, sparks, slash effects, motion lines, white scribbles, speech bubbles, extra characters.
```

### dog_4_life.png · กิน อาบน้ำ นอน อ้อน
แถว 1 กิน · แถว 2 สะบัดน้ำ · แถว 3 นอน · แถว 4 ให้ลูบ
```
I attached two pictures: the game banner (follow its style) and the approved design of this character (copy it exactly).

STYLE: 32-bit era comic-book pixel art, like a late-1990s 2D arcade brawler on a 32-bit console. Cute rounded chibi shape: a big head and a short body. Bold near-black ink outline (#1B0F12) around the whole silhouette, thicker outside and thinner inside, like an inked comic panel. Hard-edged cel shading with exactly 3 tones per colour (light, mid, dark) plus one small highlight. Light always comes from the upper left. A few short ink strokes for folds, fur and muscle. Big, exaggerated, easy-to-read comic expressions and strong poses. Rich saturated palette, about 32 colours. Crisp square pixels, all the same size. No blur, no soft gradients, no smooth painted texture, no 3D render, no halftone dots.

CHARACTER: a small sturdy red-brown Thai Ridgeback puppy with a darker ridge of fur along its back, black muzzle, pointed upright ears, big round dark eyes, a curved sickle tail, blue collar with a round golden bell.

SPRITE SHEET, 16 frames of animation:
Row 1: Eats a meaty bone from a wooden bowl: sniffs it with the tail up, bites, gnaws with full cheeks, licks its nose with closed eyes.
Row 2: After a bath: stands dripping with flat wet fur, shakes to the left, shakes to the right, stands extra fluffy and proud.
Row 3: Sleeping curled up, eyes closed in all four frames: breathing in, body round and full, breathing out, an ear and a paw twitch in a dream.
Row 4: Being loved: leans forward with closed eyes and ears back, falls on its back, shows its belly with one leg kicking, sits up with a big smile and the tongue out.

It is a normal four-legged dog: it never stands like a person and never holds things in its paws.

LAYOUT: one square image, exactly 4 columns x 4 rows = 16 equal cells. One pose per cell, 16 poses in total. Each row is one animation, played left to right, frame 1 to frame 4, and frame 4 must lead smoothly back to frame 1 or to rest.
CONSISTENCY: the same character in all 16 cells: same face, same colours, same clothes, same body size. Three-quarter side view facing RIGHT in every cell. In walk and run rows the legs must be clearly different in all 4 frames, and the head stays at the same height and place. Unless a row says otherwise, the eyes stay open with the same calm face and the body never grows or shrinks between frames. An item used in a row (bowl, ball) stays in all 4 frames of that row. The feet stand on the same invisible line in every row, near the bottom of the cell. The character fills about 60% of the cell height; every hair, tail, hand and foot stays fully inside its own cell with an empty margin all around.
BACKGROUND: one flat solid magenta #FF00FF everywhere, also between arms and legs. No magenta or hot pink on the character itself.
DO NOT DRAW: text, letters, numbers, grid lines, frames, ground, shadows, speed lines, dust, sparks, slash effects, motion lines, white scribbles, speech bubbles, extra characters.
```

### dog_5_mood.png · อารมณ์และเล่น
แถว 1 คาบของกลับมา · แถว 2 งอน · แถว 3 หิว อ้อนขอกิน · แถว 4 เล่นลูกบอล
```
I attached two pictures: the game banner (follow its style) and the approved design of this character (copy it exactly).

STYLE: 32-bit era comic-book pixel art, like a late-1990s 2D arcade brawler on a 32-bit console. Cute rounded chibi shape: a big head and a short body. Bold near-black ink outline (#1B0F12) around the whole silhouette, thicker outside and thinner inside, like an inked comic panel. Hard-edged cel shading with exactly 3 tones per colour (light, mid, dark) plus one small highlight. Light always comes from the upper left. A few short ink strokes for folds, fur and muscle. Big, exaggerated, easy-to-read comic expressions and strong poses. Rich saturated palette, about 32 colours. Crisp square pixels, all the same size. No blur, no soft gradients, no smooth painted texture, no 3D render, no halftone dots.

CHARACTER: a small sturdy red-brown Thai Ridgeback puppy with a darker ridge of fur along its back, black muzzle, pointed upright ears, big round dark eyes, a curved sickle tail, blue collar with a round golden bell.

SPRITE SHEET, 16 frames of animation:
Row 1: Trotting proudly with one golden coin in its mouth, head high: four frames of a walk cycle.
Row 2: Sulking: turns its back, lies down with its back to the viewer, ears drooping and a big sigh, peeks over its shoulder with sad eyes.
Row 3: Hungry: looks up with huge shiny eyes, opens the mouth to cry, lowers a drooping head with a sad face, looks up again hopefully.
Row 4: Playing with a small red ball: play bow with the rear up, chases it, catches it in its mouth, drops it and waits with the tail up.

It is a normal four-legged dog: it never stands like a person and never holds things in its paws. The coin and the ball are the only items allowed.

LAYOUT: one square image, exactly 4 columns x 4 rows = 16 equal cells. One pose per cell, 16 poses in total. Each row is one animation, played left to right, frame 1 to frame 4, and frame 4 must lead smoothly back to frame 1 or to rest.
CONSISTENCY: the same character in all 16 cells: same face, same colours, same clothes, same body size. Three-quarter side view facing RIGHT in every cell. In walk and run rows the legs must be clearly different in all 4 frames, and the head stays at the same height and place. Unless a row says otherwise, the eyes stay open with the same calm face and the body never grows or shrinks between frames. An item used in a row (bowl, ball) stays in all 4 frames of that row. The feet stand on the same invisible line in every row, near the bottom of the cell. The character fills about 60% of the cell height; every hair, tail, hand and foot stays fully inside its own cell with an empty margin all around.
BACKGROUND: one flat solid magenta #FF00FF everywhere, also between arms and legs. No magenta or hot pink on the character itself.
DO NOT DRAW: text, letters, numbers, grid lines, frames, ground, shadows, speed lines, dust, sparks, slash effects, motion lines, white scribbles, speech bubbles, extra characters.
```

### dog_6_baby.png · ตอนแรกเกิด
แถว 1 กระพริบตา ส่ายหาง · แถว 2 เดินเตาะแตะ · แถว 3 กินนม · แถว 4 นอนหงายหลับ
```
I attached two pictures: the game banner (follow its style) and the approved design of this character (copy it exactly).

STYLE: 32-bit era comic-book pixel art, like a late-1990s 2D arcade brawler on a 32-bit console. Cute rounded chibi shape: a big head and a short body. Bold near-black ink outline (#1B0F12) around the whole silhouette, thicker outside and thinner inside, like an inked comic panel. Hard-edged cel shading with exactly 3 tones per colour (light, mid, dark) plus one small highlight. Light always comes from the upper left. A few short ink strokes for folds, fur and muscle. Big, exaggerated, easy-to-read comic expressions and strong poses. Rich saturated palette, about 32 colours. Crisp square pixels, all the same size. No blur, no soft gradients, no smooth painted texture, no 3D render, no halftone dots.

CHARACTER: a small sturdy red-brown Thai Ridgeback puppy with a darker ridge of fur along its back, black muzzle, pointed upright ears, big round dark eyes, a curved sickle tail, blue collar with a round golden bell.

SPRITE SHEET, 16 frames of animation:
Row 1: Sitting: eyes open tail left, eyes half closed tail middle, eyes closed tail right, eyes open tail middle.
Row 2: Wobbly first steps: steps forward, tips to one side, steps forward, sits down by surprise.
Row 3: Drinks from a small white bowl of milk: looks at it, laps, laps with eyes closed, looks up with milk on its nose.
Row 4: Asleep on its back with paws in the air: breathing in, belly round and full, breathing out, a tiny leg kick.

It is a normal four-legged dog: it never stands like a person and never holds things in its paws. BABY VERSION: a newborn dog, half the usual body length, an extra big head, tiny legs, fluffy fur, the bell is almost as big as its chin.

LAYOUT: one square image, exactly 4 columns x 4 rows = 16 equal cells. One pose per cell, 16 poses in total. Each row is one animation, played left to right, frame 1 to frame 4, and frame 4 must lead smoothly back to frame 1 or to rest.
CONSISTENCY: the same character in all 16 cells: same face, same colours, same clothes, same body size. Three-quarter side view facing RIGHT in every cell. In walk and run rows the legs must be clearly different in all 4 frames, and the head stays at the same height and place. Unless a row says otherwise, the eyes stay open with the same calm face and the body never grows or shrinks between frames. An item used in a row (bowl, ball) stays in all 4 frames of that row. The feet stand on the same invisible line in every row, near the bottom of the cell. The character fills about 60% of the cell height; every hair, tail, hand and foot stays fully inside its own cell with an empty margin all around.
BACKGROUND: one flat solid magenta #FF00FF everywhere, also between arms and legs. No magenta or hot pink on the character itself.
DO NOT DRAW: text, letters, numbers, grid lines, frames, ground, shadows, speed lines, dust, sparks, slash effects, motion lines, white scribbles, speech bubbles, extra characters.
```

**ลายอื่น** (เปลี่ยนบรรทัด CHARACTER)

- บางแก้ว: `a small fluffy Bangkaew puppy, white with large brown patches, thick mane around the neck, small pointed ears, big round dark eyes, a bushy plumed tail, blue collar with a round golden bell`
- ด่าง: `a small white puppy with black spots and one black ear, floppy ears, big round dark eyes, a thin lively tail, blue collar with a round golden bell`

## ผู้เล่น

### hero_0_design.png · แบบตัวละคร
รูปนี้คือแบบหลัก ชอบแล้วค่อยทำแผ่นอื่น และแนบรูปนี้ทุกครั้ง
```
I attached the game banner: follow its style.

STYLE: 32-bit era comic-book pixel art, like a late-1990s 2D arcade brawler on a 32-bit console. Chibi proportions: head about 40% of the height, short body, big hands and feet. Bold near-black ink outline (#1B0F12) around the whole silhouette, thicker outside and thinner inside, like an inked comic panel. Hard-edged cel shading with exactly 3 tones per colour (light, mid, dark) plus one small highlight. Light always comes from the upper left. A few short ink strokes for folds, fur and muscle. Big, exaggerated, easy-to-read comic expressions and strong poses. Rich saturated palette, about 32 colours. Crisp square pixels, all the same size. No blur, no soft gradients, no smooth painted texture, no 3D render, no halftone dots.

CHARACTER: a young Thai village adventurer, a cheerful brave young man: spiky dark brown hair, long red headband with two tails flying behind, big dark eyes, navy blue short-sleeved farmer shirt, red scarf, red cloth sash, dark brown wrist wraps, brown knee-length fisherman trousers, leather sandals.

PICTURE: one square image with this one character only, full body, standing relaxed, three-quarter side view facing RIGHT, eyes open, friendly confident face, hands or paws empty, filling 75% of the height. This is the master design for all later animation sheets, so every detail of face, clothes, fur pattern and colours must be clear.

BACKGROUND: one flat solid magenta #FF00FF. No magenta or hot pink on the character.
DO NOT DRAW: text, ground, shadow, weapon, extra views, extra characters.
```

### hero_1_idle.png · ยืนและเดิน
แถว 1 ยืนหายใจ · แถว 2 กระพริบตา · แถว 3 เดิน · แถว 4 ยืนนานๆ
```
I attached two pictures: the game banner (follow its style) and the approved design of this character (copy it exactly).

STYLE: 32-bit era comic-book pixel art, like a late-1990s 2D arcade brawler on a 32-bit console. Chibi proportions: head about 40% of the height, short body, big hands and feet. Bold near-black ink outline (#1B0F12) around the whole silhouette, thicker outside and thinner inside, like an inked comic panel. Hard-edged cel shading with exactly 3 tones per colour (light, mid, dark) plus one small highlight. Light always comes from the upper left. A few short ink strokes for folds, fur and muscle. Big, exaggerated, easy-to-read comic expressions and strong poses. Rich saturated palette, about 32 colours. Crisp square pixels, all the same size. No blur, no soft gradients, no smooth painted texture, no 3D render, no halftone dots.

CHARACTER: a young Thai village adventurer, a cheerful brave young man: spiky dark brown hair, long red headband with two tails flying behind, big dark eyes, navy blue short-sleeved farmer shirt, red scarf, red cloth sash, dark brown wrist wraps, brown knee-length fisherman trousers, leather sandals.

SPRITE SHEET, 16 frames of animation:
Row 1: Idle breathing: chest down, chest rising, chest up, chest falling; the headband tails sway a little more each frame.
Row 2: Idle blink, the body does not move at all: eyes open, eyes half closed, eyes fully closed, eyes half open.
Row 3: Walk cycle: right foot forward, feet passing, left foot forward, feet passing; arms swing opposite to the legs.
Row 4: Bored idle: looks over the shoulder, scratches the head, big yawn with closed eyes, shakes it off and smiles.

HANDS: always EMPTY. Do not draw any weapon, tool or item. When a pose says "grip", the fist is closed around an invisible handle; the game puts the weapon there later. Keep that fist clearly visible, never hidden behind the body.

LAYOUT: one square image, exactly 4 columns x 4 rows = 16 equal cells. One pose per cell, 16 poses in total. Each row is one animation, played left to right, frame 1 to frame 4, and frame 4 must lead smoothly back to frame 1 or to rest.
CONSISTENCY: the same character in all 16 cells: same face, same colours, same clothes, same body size. Three-quarter side view facing RIGHT in every cell. In walk and run rows the legs must be clearly different in all 4 frames, and the head stays at the same height and place. Unless a row says otherwise, the eyes stay open with the same calm face and the body never grows or shrinks between frames. An item used in a row (bowl, ball) stays in all 4 frames of that row. The feet stand on the same invisible line in every row, near the bottom of the cell. The character fills about 60% of the cell height; every hair, tail, hand and foot stays fully inside its own cell with an empty margin all around.
BACKGROUND: one flat solid magenta #FF00FF everywhere, also between arms and legs. No magenta or hot pink on the character itself.
DO NOT DRAW: text, letters, numbers, grid lines, frames, ground, shadows, speed lines, dust, sparks, slash effects, motion lines, white scribbles, speech bubbles, extra characters.
```

### hero_2_run.png · วิ่งและหลบ
แถว 1 วิ่ง 1–4 · แถว 2 วิ่ง 5–8 · แถว 3 กลิ้งหลบ · แถว 4 เบรก หันกลับ
```
I attached two pictures: the game banner (follow its style) and the approved design of this character (copy it exactly).

STYLE: 32-bit era comic-book pixel art, like a late-1990s 2D arcade brawler on a 32-bit console. Chibi proportions: head about 40% of the height, short body, big hands and feet. Bold near-black ink outline (#1B0F12) around the whole silhouette, thicker outside and thinner inside, like an inked comic panel. Hard-edged cel shading with exactly 3 tones per colour (light, mid, dark) plus one small highlight. Light always comes from the upper left. A few short ink strokes for folds, fur and muscle. Big, exaggerated, easy-to-read comic expressions and strong poses. Rich saturated palette, about 32 colours. Crisp square pixels, all the same size. No blur, no soft gradients, no smooth painted texture, no 3D render, no halftone dots.

CHARACTER: a young Thai village adventurer, a cheerful brave young man: spiky dark brown hair, long red headband with two tails flying behind, big dark eyes, navy blue short-sleeved farmer shirt, red scarf, red cloth sash, dark brown wrist wraps, brown knee-length fisherman trousers, leather sandals.

SPRITE SHEET, 16 frames of animation:
Row 1: Run cycle, first half of 8 frames: right foot lands, body sinks, push off, both feet in the air.
Row 2: Run cycle, second half of the same 8 frames: left foot lands, body sinks, push off, both feet in the air. Body leans forward, headband tails stream straight back.
Row 3: Dodge roll to the right: dives low, curled in a ball upside down, curled in a ball the right way up, comes up on one knee.
Row 4: Skid and stop: heels dig in leaning back, slides low with one hand down, body starts to turn, stands ready.

HANDS: always EMPTY. Do not draw any weapon, tool or item. When a pose says "grip", the fist is closed around an invisible handle; the game puts the weapon there later. Keep that fist clearly visible, never hidden behind the body.

LAYOUT: one square image, exactly 4 columns x 4 rows = 16 equal cells. One pose per cell, 16 poses in total. Each row is one animation, played left to right, frame 1 to frame 4, and frame 4 must lead smoothly back to frame 1 or to rest.
CONSISTENCY: the same character in all 16 cells: same face, same colours, same clothes, same body size. Three-quarter side view facing RIGHT in every cell. In walk and run rows the legs must be clearly different in all 4 frames, and the head stays at the same height and place. Unless a row says otherwise, the eyes stay open with the same calm face and the body never grows or shrinks between frames. An item used in a row (bowl, ball) stays in all 4 frames of that row. The feet stand on the same invisible line in every row, near the bottom of the cell. The character fills about 60% of the cell height; every hair, tail, hand and foot stays fully inside its own cell with an empty margin all around.
BACKGROUND: one flat solid magenta #FF00FF everywhere, also between arms and legs. No magenta or hot pink on the character itself.
DO NOT DRAW: text, letters, numbers, grid lines, frames, ground, shadows, speed lines, dust, sparks, slash effects, motion lines, white scribbles, speech bubbles, extra characters.
```

### hero_9_run.png · วิ่งและเดินแบบสลับขา (แทนแถววิ่งและเดินเดิม ขอ 25 ธ.ค.)
แถว 1–2 วิ่ง 8 ภาพ · แถว 3–4 เดิน 8 ภาพ · ผู้ชายใช้ได้ เปลี่ยนแค่บรรทัด CHARACTER
```
I attached two pictures: the game banner (follow its style) and the approved design of this character (copy it exactly).

STYLE: 32-bit era comic-book pixel art, like a late-1990s 2D arcade brawler. Chibi proportions: head about 40% of the height, short body, big hands and feet. Bold near-black ink outline (#1B0F12), thicker outside and thinner inside. Hard-edged cel shading with exactly 3 tones per colour plus one small highlight. Light from the upper left. Crisp square pixels, all the same size. No blur, no soft gradients, no 3D render.

CHARACTER: a young Thai village adventurer, a cheerful brave young woman: long dark brown hair in a high ponytail, long red headband with two tails flying behind, big dark eyes, navy blue short-sleeved farmer shirt, red scarf, red cloth sash, dark brown wrist wraps, brown knee-length fisherman trousers, leather sandals.

SPRITE SHEET: one square image, 4 columns x 4 rows = 16 equal cells, one pose per cell. Side view facing RIGHT in every cell.

THE MOST IMPORTANT RULE - THE TWO LEGS TAKE TURNS:
NEAR LEG = the leg closer to the viewer, drawn in front, normal colours.
FAR LEG = the leg behind it, partly covered by the near leg, trouser and skin painted ONE TONE DARKER in every cell, so the two legs are easy to tell apart.
In rows 1 and 3 the NEAR leg reaches forward. In rows 2 and 4 the FAR leg reaches forward. Row 2 is NOT a copy of row 1. Row 4 is NOT a copy of row 3.

Row 1, RUN frames 1-4:
1. NEAR leg stretched forward, heel touching the ground; FAR leg stretched far back, foot off the ground.
2. NEAR leg under the body with the knee slightly bent, taking the weight; FAR leg folded, its knee passing beside the near knee.
3. NEAR leg pushing off behind her on its toes; FAR knee lifted high in front.
4. Both feet in the air: FAR leg reaching forward, NEAR leg stretched back.
Row 2, RUN frames 5-8:
5. FAR leg stretched forward, heel touching the ground; NEAR leg stretched far back, foot off the ground.
6. FAR leg under the body with the knee slightly bent, taking the weight; NEAR leg folded, its knee passing in front of the far knee.
7. FAR leg pushing off behind her on its toes; NEAR knee lifted high in front.
8. Both feet in the air: NEAR leg reaching forward, FAR leg stretched back.
Row 3, WALK frames 1-4 (calm, short steps, body upright):
1. NEAR leg forward on its heel, FAR leg behind on its toes.
2. Weight on the NEAR leg, FAR foot leaving the ground behind.
3. NEAR leg straight under the body, FAR foot lifted and passing beside it.
4. NEAR leg behind, FAR leg swinging forward, not yet down.
Row 4, WALK frames 5-8:
5. FAR leg forward on its heel, NEAR leg behind on its toes.
6. Weight on the FAR leg, NEAR foot leaving the ground behind.
7. FAR leg straight under the body, NEAR foot lifted and passing in front of it.
8. FAR leg behind, NEAR leg swinging forward, not yet down.

BODY: in the run she leans forward a little and never kneels or squats; the lowest frame is only slightly lower than the others. The head stays at the same size, height and place in every cell. Same calm brave face, eyes open.
ARMS: the near fist is always closed around an invisible handle, held low beside or just behind her hip, clearly visible, moving only a little. The far arm swings opposite to the far leg. Ponytail and headband tails stream back and wave a little differently in each frame.
HANDS: always EMPTY. No weapon, tool or item.

CONSISTENCY: the same face, colours, clothes and body size in all 16 cells. The feet that touch the ground stand on the same invisible line, near the bottom of the cell. The character fills about 75% of the cell height; hair, headband, hands and feet stay fully inside their own cell with an empty margin all around.
BACKGROUND: one flat solid magenta #FF00FF everywhere, also between arms and legs.
DO NOT DRAW: text, numbers, grid lines, ground, shadows, speed lines, dust, motion lines, extra characters.
```

### hero_3_combo.png · ตีดาบ 3 จังหวะ
แถว 1 ตีที่ 1 ฟันลง · แถว 2 ตีที่ 2 ฟันกลับ · แถว 3 ตีที่ 3 ปิดท้าย · แถว 4 ตั้งท่าสู้ ปัดอาวุธ
```
I attached two pictures: the game banner (follow its style) and the approved design of this character (copy it exactly).

STYLE: 32-bit era comic-book pixel art, like a late-1990s 2D arcade brawler on a 32-bit console. Chibi proportions: head about 40% of the height, short body, big hands and feet. Bold near-black ink outline (#1B0F12) around the whole silhouette, thicker outside and thinner inside, like an inked comic panel. Hard-edged cel shading with exactly 3 tones per colour (light, mid, dark) plus one small highlight. Light always comes from the upper left. A few short ink strokes for folds, fur and muscle. Big, exaggerated, easy-to-read comic expressions and strong poses. Rich saturated palette, about 32 colours. Crisp square pixels, all the same size. No blur, no soft gradients, no smooth painted texture, no 3D render, no halftone dots.

CHARACTER: a young Thai village adventurer, a cheerful brave young man: spiky dark brown hair, long red headband with two tails flying behind, big dark eyes, navy blue short-sleeved farmer shirt, red scarf, red cloth sash, dark brown wrist wraps, brown knee-length fisherman trousers, leather sandals.

SPRITE SHEET, 16 frames of animation:
Row 1: Attack one, downward cut, right fist grips: fist raised high behind the head, arm swinging down fast, fist low in front with the body lunging, short recovery.
Row 2: Attack two, rising backhand cut, right fist grips: fist low by the left hip, arm sweeping up across the body, fist high in front with the chest open, short recovery.
Row 3: Attack three, heavy finisher, both fists grip together: leaps up with both fists overhead, body arched in the air, slams down with both fists at knee height and a shouting face, kneeling recovery.
Row 4: Fight stance and parry, right fist grips in front of the chest: ready stance knees bent, ready stance bobbing lower, fist raised across the face to block with gritted teeth, pushes forward and away.

HANDS: always EMPTY. Do not draw any weapon, tool or item. When a pose says "grip", the fist is closed around an invisible handle; the game puts the weapon there later. Keep that fist clearly visible, never hidden behind the body.

LAYOUT: one square image, exactly 4 columns x 4 rows = 16 equal cells. One pose per cell, 16 poses in total. Each row is one animation, played left to right, frame 1 to frame 4, and frame 4 must lead smoothly back to frame 1 or to rest.
CONSISTENCY: the same character in all 16 cells: same face, same colours, same clothes, same body size. Three-quarter side view facing RIGHT in every cell. In walk and run rows the legs must be clearly different in all 4 frames, and the head stays at the same height and place. Unless a row says otherwise, the eyes stay open with the same calm face and the body never grows or shrinks between frames. An item used in a row (bowl, ball) stays in all 4 frames of that row. The feet stand on the same invisible line in every row, near the bottom of the cell. The character fills about 60% of the cell height; every hair, tail, hand and foot stays fully inside its own cell with an empty margin all around.
BACKGROUND: one flat solid magenta #FF00FF everywhere, also between arms and legs. No magenta or hot pink on the character itself.
DO NOT DRAW: text, letters, numbers, grid lines, frames, ground, shadows, speed lines, dust, sparks, slash effects, motion lines, white scribbles, speech bubbles, extra characters.
```

### hero_4_skill.png · ท่าพิเศษและดีใจ
แถว 1 ฟันหมุน · แถว 2 พุ่งแทง · แถว 3 รวมพลัง · แถว 4 ชนะ
```
I attached two pictures: the game banner (follow its style) and the approved design of this character (copy it exactly).

STYLE: 32-bit era comic-book pixel art, like a late-1990s 2D arcade brawler on a 32-bit console. Chibi proportions: head about 40% of the height, short body, big hands and feet. Bold near-black ink outline (#1B0F12) around the whole silhouette, thicker outside and thinner inside, like an inked comic panel. Hard-edged cel shading with exactly 3 tones per colour (light, mid, dark) plus one small highlight. Light always comes from the upper left. A few short ink strokes for folds, fur and muscle. Big, exaggerated, easy-to-read comic expressions and strong poses. Rich saturated palette, about 32 colours. Crisp square pixels, all the same size. No blur, no soft gradients, no smooth painted texture, no 3D render, no halftone dots.

CHARACTER: a young Thai village adventurer, a cheerful brave young man: spiky dark brown hair, long red headband with two tails flying behind, big dark eyes, navy blue short-sleeved farmer shirt, red scarf, red cloth sash, dark brown wrist wraps, brown knee-length fisherman trousers, leather sandals.

SPRITE SHEET, 16 frames of animation:
Row 1: Spinning slash, right fist grips, arm stretched straight out: twists back to wind up, spinning with the back to the viewer, spinning to face the viewer, finishes facing right on wide feet.
Row 2: Lunge thrust, right fist grips: crouches low with the fist pulled back to the hip, launches forward, body stretched flat like an arrow with the arm fully straight, lands sliding on the front foot.
Row 3: Charging power, both fists grip in front of the chest: feet planted, trembling with teeth gritted, hair and headband blown upward, eyes wide and roaring.
Row 4: Victory: small jump, fist punched to the sky at the top of the jump with a huge grin, lands, proud pose with fists on the hips.

HANDS: always EMPTY. Do not draw any weapon, tool or item. When a pose says "grip", the fist is closed around an invisible handle; the game puts the weapon there later. Keep that fist clearly visible, never hidden behind the body.

LAYOUT: one square image, exactly 4 columns x 4 rows = 16 equal cells. One pose per cell, 16 poses in total. Each row is one animation, played left to right, frame 1 to frame 4, and frame 4 must lead smoothly back to frame 1 or to rest.
CONSISTENCY: the same character in all 16 cells: same face, same colours, same clothes, same body size. Three-quarter side view facing RIGHT in every cell. In walk and run rows the legs must be clearly different in all 4 frames, and the head stays at the same height and place. Unless a row says otherwise, the eyes stay open with the same calm face and the body never grows or shrinks between frames. An item used in a row (bowl, ball) stays in all 4 frames of that row. The feet stand on the same invisible line in every row, near the bottom of the cell. The character fills about 60% of the cell height; every hair, tail, hand and foot stays fully inside its own cell with an empty margin all around.
BACKGROUND: one flat solid magenta #FF00FF everywhere, also between arms and legs. No magenta or hot pink on the character itself.
DO NOT DRAW: text, letters, numbers, grid lines, frames, ground, shadows, speed lines, dust, sparks, slash effects, motion lines, white scribbles, speech bubbles, extra characters.
```

### hero_5_hurt.png · โดนตีและล้ม
แถว 1 โดนตีเบา · แถว 2 โดนตีหนัก · แถว 3 ลุกขึ้น · แถว 4 หมดแรง รอเพื่อนช่วย
```
I attached two pictures: the game banner (follow its style) and the approved design of this character (copy it exactly).

STYLE: 32-bit era comic-book pixel art, like a late-1990s 2D arcade brawler on a 32-bit console. Chibi proportions: head about 40% of the height, short body, big hands and feet. Bold near-black ink outline (#1B0F12) around the whole silhouette, thicker outside and thinner inside, like an inked comic panel. Hard-edged cel shading with exactly 3 tones per colour (light, mid, dark) plus one small highlight. Light always comes from the upper left. A few short ink strokes for folds, fur and muscle. Big, exaggerated, easy-to-read comic expressions and strong poses. Rich saturated palette, about 32 colours. Crisp square pixels, all the same size. No blur, no soft gradients, no smooth painted texture, no 3D render, no halftone dots.

CHARACTER: a young Thai village adventurer, a cheerful brave young man: spiky dark brown hair, long red headband with two tails flying behind, big dark eyes, navy blue short-sleeved farmer shirt, red scarf, red cloth sash, dark brown wrist wraps, brown knee-length fisherman trousers, leather sandals.

SPRITE SHEET, 16 frames of animation:
Row 1: Light hit: head snaps back with one eye shut, body bent backwards, wobbles, regains balance.
Row 2: Heavy hit: folded in half with a shocked open mouth, thrown up and backwards in the air, flying flat on the back, crashes down.
Row 3: Getting up: lying on the back, sits up holding the head, pushes up from one knee, stands and shakes the head.
Row 4: Out of strength: falls to the knees, falls forward, lies face down, lies face down raising one weak hand for help.

HANDS: always EMPTY. Do not draw any weapon, tool or item. When a pose says "grip", the fist is closed around an invisible handle; the game puts the weapon there later. Keep that fist clearly visible, never hidden behind the body.

LAYOUT: one square image, exactly 4 columns x 4 rows = 16 equal cells. One pose per cell, 16 poses in total. Each row is one animation, played left to right, frame 1 to frame 4, and frame 4 must lead smoothly back to frame 1 or to rest.
CONSISTENCY: the same character in all 16 cells: same face, same colours, same clothes, same body size. Three-quarter side view facing RIGHT in every cell. In walk and run rows the legs must be clearly different in all 4 frames, and the head stays at the same height and place. Unless a row says otherwise, the eyes stay open with the same calm face and the body never grows or shrinks between frames. An item used in a row (bowl, ball) stays in all 4 frames of that row. The feet stand on the same invisible line in every row, near the bottom of the cell. The character fills about 60% of the cell height; every hair, tail, hand and foot stays fully inside its own cell with an empty margin all around.
BACKGROUND: one flat solid magenta #FF00FF everywhere, also between arms and legs. No magenta or hot pink on the character itself.
DO NOT DRAW: text, letters, numbers, grid lines, frames, ground, shadows, speed lines, dust, sparks, slash effects, motion lines, white scribbles, speech bubbles, extra characters.
```

### hero_6_eat.png · เก็บ กิน ทำกับข้าว
แถว 1 เก็บของ · แถว 2 กิน · แถว 3 ดื่มยา · แถว 4 ผัดกับข้าว
```
I attached two pictures: the game banner (follow its style) and the approved design of this character (copy it exactly).

STYLE: 32-bit era comic-book pixel art, like a late-1990s 2D arcade brawler on a 32-bit console. Chibi proportions: head about 40% of the height, short body, big hands and feet. Bold near-black ink outline (#1B0F12) around the whole silhouette, thicker outside and thinner inside, like an inked comic panel. Hard-edged cel shading with exactly 3 tones per colour (light, mid, dark) plus one small highlight. Light always comes from the upper left. A few short ink strokes for folds, fur and muscle. Big, exaggerated, easy-to-read comic expressions and strong poses. Rich saturated palette, about 32 colours. Crisp square pixels, all the same size. No blur, no soft gradients, no smooth painted texture, no 3D render, no halftone dots.

CHARACTER: a young Thai village adventurer, a cheerful brave young man: spiky dark brown hair, long red headband with two tails flying behind, big dark eyes, navy blue short-sleeved farmer shirt, red scarf, red cloth sash, dark brown wrist wraps, brown knee-length fisherman trousers, leather sandals.

SPRITE SHEET, 16 frames of animation:
Row 1: Picking up: bends down, hand touches the ground, rises with a cupped hand, holds the hand up high with sparkling happy eyes.
Row 2: Eating: both cupped hands held at the chest, hands to the open mouth, cheeks stuffed and chewing, blissful face with closed eyes.
Row 3: Drinking: right fist grips at the chest, head thrown back with the fist at the mouth, gulping, wipes the mouth and flexes one arm.
Row 4: Cooking, seen as standing at a stove that is not drawn, both fists grip: stirs left, stirs right, tosses upward looking up, tastes from one finger and nods.

HANDS: always EMPTY. Do not draw any weapon, tool or item. When a pose says "grip", the fist is closed around an invisible handle; the game puts the weapon there later. Keep that fist clearly visible, never hidden behind the body.

LAYOUT: one square image, exactly 4 columns x 4 rows = 16 equal cells. One pose per cell, 16 poses in total. Each row is one animation, played left to right, frame 1 to frame 4, and frame 4 must lead smoothly back to frame 1 or to rest.
CONSISTENCY: the same character in all 16 cells: same face, same colours, same clothes, same body size. Three-quarter side view facing RIGHT in every cell. In walk and run rows the legs must be clearly different in all 4 frames, and the head stays at the same height and place. Unless a row says otherwise, the eyes stay open with the same calm face and the body never grows or shrinks between frames. An item used in a row (bowl, ball) stays in all 4 frames of that row. The feet stand on the same invisible line in every row, near the bottom of the cell. The character fills about 60% of the cell height; every hair, tail, hand and foot stays fully inside its own cell with an empty margin all around.
BACKGROUND: one flat solid magenta #FF00FF everywhere, also between arms and legs. No magenta or hot pink on the character itself.
DO NOT DRAW: text, letters, numbers, grid lines, frames, ground, shadows, speed lines, dust, sparks, slash effects, motion lines, white scribbles, speech bubbles, extra characters.
```

### hero_7_work.png · ทำสวนและสร้างบ้าน
แถว 1 ขุดดิน · แถว 2 หว่านเมล็ด · แถว 3 รดน้ำ · แถว 4 ตอกบ้าน
```
I attached two pictures: the game banner (follow its style) and the approved design of this character (copy it exactly).

STYLE: 32-bit era comic-book pixel art, like a late-1990s 2D arcade brawler on a 32-bit console. Chibi proportions: head about 40% of the height, short body, big hands and feet. Bold near-black ink outline (#1B0F12) around the whole silhouette, thicker outside and thinner inside, like an inked comic panel. Hard-edged cel shading with exactly 3 tones per colour (light, mid, dark) plus one small highlight. Light always comes from the upper left. A few short ink strokes for folds, fur and muscle. Big, exaggerated, easy-to-read comic expressions and strong poses. Rich saturated palette, about 32 colours. Crisp square pixels, all the same size. No blur, no soft gradients, no smooth painted texture, no 3D render, no halftone dots.

CHARACTER: a young Thai village adventurer, a cheerful brave young man: spiky dark brown hair, long red headband with two tails flying behind, big dark eyes, navy blue short-sleeved farmer shirt, red scarf, red cloth sash, dark brown wrist wraps, brown knee-length fisherman trousers, leather sandals.

SPRITE SHEET, 16 frames of animation:
Row 1: Digging, both fists grip one above the other as on a long handle: fists raised over the head, swinging down, fists at shin height with the back bent, pulls back.
Row 2: Sowing: scoops from a waist pouch, arm swings out, open hand scattering low, straightens up.
Row 3: Watering, right fist grips at waist height, left hand supports: lifts, tilts forward, leans further forward looking down, tilts back.
Row 4: Hammering, right fist grips: fist raised by the ear, swinging down, fist hits at chest height with squinting eyes, wipes the brow.

HANDS: always EMPTY. Do not draw any weapon, tool or item. When a pose says "grip", the fist is closed around an invisible handle; the game puts the weapon there later. Keep that fist clearly visible, never hidden behind the body.

LAYOUT: one square image, exactly 4 columns x 4 rows = 16 equal cells. One pose per cell, 16 poses in total. Each row is one animation, played left to right, frame 1 to frame 4, and frame 4 must lead smoothly back to frame 1 or to rest.
CONSISTENCY: the same character in all 16 cells: same face, same colours, same clothes, same body size. Three-quarter side view facing RIGHT in every cell. In walk and run rows the legs must be clearly different in all 4 frames, and the head stays at the same height and place. Unless a row says otherwise, the eyes stay open with the same calm face and the body never grows or shrinks between frames. An item used in a row (bowl, ball) stays in all 4 frames of that row. The feet stand on the same invisible line in every row, near the bottom of the cell. The character fills about 60% of the cell height; every hair, tail, hand and foot stays fully inside its own cell with an empty margin all around.
BACKGROUND: one flat solid magenta #FF00FF everywhere, also between arms and legs. No magenta or hot pink on the character itself.
DO NOT DRAW: text, letters, numbers, grid lines, frames, ground, shadows, speed lines, dust, sparks, slash effects, motion lines, white scribbles, speech bubbles, extra characters.
```

### hero_8_life.png · นั่ง นอน ทักทาย
แถว 1 นั่ง · แถว 2 นอน · แถว 3 ทักทาย คุย · แถว 4 ลูบสัตว์เลี้ยง
```
I attached two pictures: the game banner (follow its style) and the approved design of this character (copy it exactly).

STYLE: 32-bit era comic-book pixel art, like a late-1990s 2D arcade brawler on a 32-bit console. Chibi proportions: head about 40% of the height, short body, big hands and feet. Bold near-black ink outline (#1B0F12) around the whole silhouette, thicker outside and thinner inside, like an inked comic panel. Hard-edged cel shading with exactly 3 tones per colour (light, mid, dark) plus one small highlight. Light always comes from the upper left. A few short ink strokes for folds, fur and muscle. Big, exaggerated, easy-to-read comic expressions and strong poses. Rich saturated palette, about 32 colours. Crisp square pixels, all the same size. No blur, no soft gradients, no smooth painted texture, no 3D render, no halftone dots.

CHARACTER: a young Thai village adventurer, a cheerful brave young man: spiky dark brown hair, long red headband with two tails flying behind, big dark eyes, navy blue short-sleeved farmer shirt, red scarf, red cloth sash, dark brown wrist wraps, brown knee-length fisherman trousers, leather sandals.

SPRITE SHEET, 16 frames of animation:
Row 1: Sitting on the ground: sits cross-legged calm, blinks with closed eyes, looks up at the sky, stretches both arms.
Row 2: Sleeping lying on one side with the head to the right, eyes closed in all four frames: breathing in, chest full with the mouth a little open, breathing out, small twitch and a smile.
Row 3: Talking: waves one open hand high, waves it the other way, talks with one palm out, laughs with closed eyes.
Row 4: Petting a small animal that is not drawn: crouches, reaches a hand out low to the right, strokes left, strokes right with a warm smile.

HANDS: always EMPTY. Do not draw any weapon, tool or item. When a pose says "grip", the fist is closed around an invisible handle; the game puts the weapon there later. Keep that fist clearly visible, never hidden behind the body.

LAYOUT: one square image, exactly 4 columns x 4 rows = 16 equal cells. One pose per cell, 16 poses in total. Each row is one animation, played left to right, frame 1 to frame 4, and frame 4 must lead smoothly back to frame 1 or to rest.
CONSISTENCY: the same character in all 16 cells: same face, same colours, same clothes, same body size. Three-quarter side view facing RIGHT in every cell. In walk and run rows the legs must be clearly different in all 4 frames, and the head stays at the same height and place. Unless a row says otherwise, the eyes stay open with the same calm face and the body never grows or shrinks between frames. An item used in a row (bowl, ball) stays in all 4 frames of that row. The feet stand on the same invisible line in every row, near the bottom of the cell. The character fills about 60% of the cell height; every hair, tail, hand and foot stays fully inside its own cell with an empty margin all around.
BACKGROUND: one flat solid magenta #FF00FF everywhere, also between arms and legs. No magenta or hot pink on the character itself.
DO NOT DRAW: text, letters, numbers, grid lines, frames, ground, shadows, speed lines, dust, sparks, slash effects, motion lines, white scribbles, speech bubbles, extra characters.
```

**ลายอื่น** (เปลี่ยนบรรทัด CHARACTER)

- หญิง: `a young Thai village adventurer, a cheerful brave young woman: long dark brown hair in a high ponytail, long red headband with two tails flying behind, big dark eyes, navy blue short-sleeved farmer shirt, red scarf, red cloth sash, dark brown wrist wraps, brown knee-length fisherman trousers, leather sandals`

## มอนสเตอร์

### mon_rat.png · หนูนา
แถว 1 ยืน กระพริบตา ส่ายหาง · แถว 2 เดิน · แถว 3 เตือนแล้วกัด · แถว 4 โดนตี มึน แพ้
```
I attached the game banner: follow its style.

STYLE: 32-bit era comic-book pixel art, like a late-1990s 2D arcade brawler on a 32-bit console. Chibi proportions: head about 40% of the height, short body, big hands and feet. Bold near-black ink outline (#1B0F12) around the whole silhouette, thicker outside and thinner inside, like an inked comic panel. Hard-edged cel shading with exactly 3 tones per colour (light, mid, dark) plus one small highlight. Light always comes from the upper left. A few short ink strokes for folds, fur and muscle. Big, exaggerated, easy-to-read comic expressions and strong poses. Rich saturated palette, about 32 colours. Crisp square pixels, all the same size. No blur, no soft gradients, no smooth painted texture, no 3D render, no halftone dots.

CHARACTER: an angry little field rat walking on two legs, grey-brown fur, cream belly, big round ears, two big front teeth, long pink-brown tail, a torn straw farmer hat and a rope belt.

SPRITE SHEET, 16 frames of animation:
Row 1: Idle: eyes open tail left, eyes half closed tail middle, eyes closed tail right, eyes open whiskers twitching.
Row 2: Sneaky walk cycle: right foot forward, passing, left foot forward, passing; hands held in front like claws.
Row 3: Bite attack with a very clear warning: leans far back with the mouth opening, freezes shaking with the mouth huge and eyes glaring, lunges forward biting, stumbles after the bite.
Row 4: Hit with a squashed face, thrown backwards with the hat flying off, sits dizzy with swirly eyes, lies flat on its back with X-shaped eyes and the tongue out.

It is a funny grumpy comic villain, not scary, no blood. 

LAYOUT: one square image, exactly 4 columns x 4 rows = 16 equal cells. One pose per cell, 16 poses in total. Each row is one animation, played left to right, frame 1 to frame 4, and frame 4 must lead smoothly back to frame 1 or to rest.
CONSISTENCY: the same character in all 16 cells: same face, same colours, same clothes, same body size. Three-quarter side view facing RIGHT in every cell. In walk and run rows the legs must be clearly different in all 4 frames, and the head stays at the same height and place. Unless a row says otherwise, the eyes stay open with the same calm face and the body never grows or shrinks between frames. An item used in a row (bowl, ball) stays in all 4 frames of that row. The feet stand on the same invisible line in every row, near the bottom of the cell. The character fills about 60% of the cell height; every hair, tail, hand and foot stays fully inside its own cell with an empty margin all around.
BACKGROUND: one flat solid magenta #FF00FF everywhere, also between arms and legs. No magenta or hot pink on the character itself.
DO NOT DRAW: text, letters, numbers, grid lines, frames, ground, shadows, speed lines, dust, sparks, slash effects, motion lines, white scribbles, speech bubbles, extra characters.
```

### mon_crab.png · ปูโกรธ
แถว 1 ยืน กระพริบตา · แถว 2 เดิน · แถว 3 เตือนแล้วทุบ · แถว 4 โดนตี มึน แพ้
```
I attached the game banner: follow its style.

STYLE: 32-bit era comic-book pixel art, like a late-1990s 2D arcade brawler on a 32-bit console. Chibi proportions: head about 40% of the height, short body, big hands and feet. Bold near-black ink outline (#1B0F12) around the whole silhouette, thicker outside and thinner inside, like an inked comic panel. Hard-edged cel shading with exactly 3 tones per colour (light, mid, dark) plus one small highlight. Light always comes from the upper left. A few short ink strokes for folds, fur and muscle. Big, exaggerated, easy-to-read comic expressions and strong poses. Rich saturated palette, about 32 colours. Crisp square pixels, all the same size. No blur, no soft gradients, no smooth painted texture, no 3D render, no halftone dots.

CHARACTER: a grumpy round rice-field crab, dark purple-brown shell, orange belly, angry eyebrows above two eyes on short stalks, one huge red-orange claw on its right and one small claw, six short legs.

SPRITE SHEET, 16 frames of animation:
Row 1: Idle: eyes open, eyes half closed, eyes closed, eyes open with little bubbles at its mouth; the small claw snaps.
Row 2: Sideways scuttle cycle: legs spread wide, legs gathered, legs spread the other way, legs gathered; the body bobs.
Row 3: Claw smash with a very clear warning: lifts the huge claw overhead, freezes shaking with the claw at its highest and wide open, smashes the claw down in front, claw stuck low and pulling it free.
Row 4: Hit with its eyes popping out, flips up into the air, spins on its shell with swirly eyes, lies upside down with curled legs and X-shaped eyes.

It is a funny grumpy comic villain, not scary, no blood. 

LAYOUT: one square image, exactly 4 columns x 4 rows = 16 equal cells. One pose per cell, 16 poses in total. Each row is one animation, played left to right, frame 1 to frame 4, and frame 4 must lead smoothly back to frame 1 or to rest.
CONSISTENCY: the same character in all 16 cells: same face, same colours, same clothes, same body size. Three-quarter side view facing RIGHT in every cell. In walk and run rows the legs must be clearly different in all 4 frames, and the head stays at the same height and place. Unless a row says otherwise, the eyes stay open with the same calm face and the body never grows or shrinks between frames. An item used in a row (bowl, ball) stays in all 4 frames of that row. The feet stand on the same invisible line in every row, near the bottom of the cell. The character fills about 60% of the cell height; every hair, tail, hand and foot stays fully inside its own cell with an empty margin all around.
BACKGROUND: one flat solid magenta #FF00FF everywhere, also between arms and legs. No magenta or hot pink on the character itself.
DO NOT DRAW: text, letters, numbers, grid lines, frames, ground, shadows, speed lines, dust, sparks, slash effects, motion lines, white scribbles, speech bubbles, extra characters.
```

### mon_scarecrow.png · หุ่นไล่กาผีสิง
แถว 1 ยืน กระพริบแสงตา · แถว 2 กระโดดขาเดียว · แถว 3 เตือนแล้วหมุน · แถว 4 โดนตี มึน แพ้
```
I attached the game banner: follow its style.

STYLE: 32-bit era comic-book pixel art, like a late-1990s 2D arcade brawler on a 32-bit console. Chibi proportions: head about 40% of the height, short body, big hands and feet. Bold near-black ink outline (#1B0F12) around the whole silhouette, thicker outside and thinner inside, like an inked comic panel. Hard-edged cel shading with exactly 3 tones per colour (light, mid, dark) plus one small highlight. Light always comes from the upper left. A few short ink strokes for folds, fur and muscle. Big, exaggerated, easy-to-read comic expressions and strong poses. Rich saturated palette, about 32 colours. Crisp square pixels, all the same size. No blur, no soft gradients, no smooth painted texture, no 3D render, no halftone dots.

CHARACTER: a haunted scarecrow, a burlap sack head with stitched angry mouth and two glowing pale-blue eyes, torn indigo farmer shirt stuffed with straw, wide old straw hat, straw hands, one single wooden pole instead of legs.

SPRITE SHEET, 16 frames of animation:
Row 1: Idle: eyes glowing bright, eyes dim, eyes dark, eyes bright again; straw sways left and right.
Row 2: Hopping on its pole: pole bent low, springs up, top of the hop leaning forward with loose arms, lands tilting.
Row 3: Spin attack with a very clear warning: twists its arms far back around its body, freezes shaking with eyes at their brightest, spins with arms straight out and the hat brim flying, stops dizzy leaning on one side.
Row 4: Hit with straw bursting from its chest, bent backwards with the hat flying, head hanging upside down on its neck, collapsed into a heap of straw, shirt and hat with the light in its eyes gone.

It is a funny grumpy comic villain, not scary, no blood. 

LAYOUT: one square image, exactly 4 columns x 4 rows = 16 equal cells. One pose per cell, 16 poses in total. Each row is one animation, played left to right, frame 1 to frame 4, and frame 4 must lead smoothly back to frame 1 or to rest.
CONSISTENCY: the same character in all 16 cells: same face, same colours, same clothes, same body size. Three-quarter side view facing RIGHT in every cell. In walk and run rows the legs must be clearly different in all 4 frames, and the head stays at the same height and place. Unless a row says otherwise, the eyes stay open with the same calm face and the body never grows or shrinks between frames. An item used in a row (bowl, ball) stays in all 4 frames of that row. The feet stand on the same invisible line in every row, near the bottom of the cell. The character fills about 60% of the cell height; every hair, tail, hand and foot stays fully inside its own cell with an empty margin all around.
BACKGROUND: one flat solid magenta #FF00FF everywhere, also between arms and legs. No magenta or hot pink on the character itself.
DO NOT DRAW: text, letters, numbers, grid lines, frames, ground, shadows, speed lines, dust, sparks, slash effects, motion lines, white scribbles, speech bubbles, extra characters.
```

## บอสพญาหนู

### boss_0_design.png · แบบตัวละคร
รูปนี้คือแบบหลัก ชอบแล้วค่อยทำแผ่นอื่น และแนบรูปนี้ทุกครั้ง
```
I attached the game banner: follow its style.

STYLE: 32-bit era comic-book pixel art, like a late-1990s 2D arcade brawler on a 32-bit console. Cute rounded chibi shape: a big head and a short body. Bold near-black ink outline (#1B0F12) around the whole silhouette, thicker outside and thinner inside, like an inked comic panel. Hard-edged cel shading with exactly 3 tones per colour (light, mid, dark) plus one small highlight. Light always comes from the upper left. A few short ink strokes for folds, fur and muscle. Big, exaggerated, easy-to-read comic expressions and strong poses. Rich saturated palette, about 32 colours. Crisp square pixels, all the same size. No blur, no soft gradients, no smooth painted texture, no 3D render, no halftone dots.

CHARACTER: the Rat King, a giant very fat rat, dark grey fur, huge cream belly, big torn ears, two giant front teeth, one gold tooth, small golden Thai crown with a pointed top, a royal red Thai cloth over one shoulder, golden arm rings, a big bulging rice sack in his left hand. He is three times as big as a normal rat and very heavy.

PICTURE: one square image with this one character only, full body, standing relaxed, three-quarter side view facing RIGHT, eyes open, friendly confident face, hands or paws empty, filling 75% of the height. This is the master design for all later animation sheets, so every detail of face, clothes, fur pattern and colours must be clear.

BACKGROUND: one flat solid magenta #FF00FF. No magenta or hot pink on the character.
DO NOT DRAW: text, ground, shadow, weapon, extra views, extra characters.
```

### boss_1_move.png · ยืน เดิน คำราม
แถว 1 ยืน หายใจ · แถว 2 กระพริบตา กินข้าว · แถว 3 เดินหนักๆ · แถว 4 คำราม
```
I attached two pictures: the game banner (follow its style) and the approved design of this character (copy it exactly).

STYLE: 32-bit era comic-book pixel art, like a late-1990s 2D arcade brawler on a 32-bit console. Chibi proportions: head about 40% of the height, short body, big hands and feet. Bold near-black ink outline (#1B0F12) around the whole silhouette, thicker outside and thinner inside, like an inked comic panel. Hard-edged cel shading with exactly 3 tones per colour (light, mid, dark) plus one small highlight. Light always comes from the upper left. A few short ink strokes for folds, fur and muscle. Big, exaggerated, easy-to-read comic expressions and strong poses. Rich saturated palette, about 32 colours. Crisp square pixels, all the same size. No blur, no soft gradients, no smooth painted texture, no 3D render, no halftone dots.

CHARACTER: the Rat King, a giant very fat rat, dark grey fur, huge cream belly, big torn ears, two giant front teeth, one gold tooth, small golden Thai crown with a pointed top, a royal red Thai cloth over one shoulder, golden arm rings, a big bulging rice sack in his left hand. He is three times as big as a normal rat and very heavy.

SPRITE SHEET, 16 frames of animation:
Row 1: Idle breathing: huge belly down, belly rising, belly full, belly falling; the tail sways left to right.
Row 2: Idle blink and snack: eyes open, eyes closed, throws a handful of rice into his mouth, chews with full cheeks.
Row 3: Heavy walk cycle: right foot stomps, passing, left foot stomps, passing; the belly bounces and the crown slips.
Row 4: Entrance roar: breathes in with the belly growing, throws his arms wide, roars with the mouth enormous, straightens his crown proudly.

Comic boss: proud, greedy and funny, not scary, no blood. In this sheet the body may fill 75% of the cell height.

LAYOUT: one square image, exactly 4 columns x 4 rows = 16 equal cells. One pose per cell, 16 poses in total. Each row is one animation, played left to right, frame 1 to frame 4, and frame 4 must lead smoothly back to frame 1 or to rest.
CONSISTENCY: the same character in all 16 cells: same face, same colours, same clothes, same body size. Three-quarter side view facing RIGHT in every cell. In walk and run rows the legs must be clearly different in all 4 frames, and the head stays at the same height and place. Unless a row says otherwise, the eyes stay open with the same calm face and the body never grows or shrinks between frames. An item used in a row (bowl, ball) stays in all 4 frames of that row. The feet stand on the same invisible line in every row, near the bottom of the cell. The character fills about 60% of the cell height; every hair, tail, hand and foot stays fully inside its own cell with an empty margin all around.
BACKGROUND: one flat solid magenta #FF00FF everywhere, also between arms and legs. No magenta or hot pink on the character itself.
DO NOT DRAW: text, letters, numbers, grid lines, frames, ground, shadows, speed lines, dust, sparks, slash effects, motion lines, white scribbles, speech bubbles, extra characters.
```

### boss_2_attack.png · ท่าโจมตี
แถว 1 กระโดดทับ · แถว 2 เหวี่ยงกระสอบ · แถว 3 วิ่งชน · แถว 4 เป่าปากเรียกลูกน้อง
```
I attached two pictures: the game banner (follow its style) and the approved design of this character (copy it exactly).

STYLE: 32-bit era comic-book pixel art, like a late-1990s 2D arcade brawler on a 32-bit console. Chibi proportions: head about 40% of the height, short body, big hands and feet. Bold near-black ink outline (#1B0F12) around the whole silhouette, thicker outside and thinner inside, like an inked comic panel. Hard-edged cel shading with exactly 3 tones per colour (light, mid, dark) plus one small highlight. Light always comes from the upper left. A few short ink strokes for folds, fur and muscle. Big, exaggerated, easy-to-read comic expressions and strong poses. Rich saturated palette, about 32 colours. Crisp square pixels, all the same size. No blur, no soft gradients, no smooth painted texture, no 3D render, no halftone dots.

CHARACTER: the Rat King, a giant very fat rat, dark grey fur, huge cream belly, big torn ears, two giant front teeth, one gold tooth, small golden Thai crown with a pointed top, a royal red Thai cloth over one shoulder, golden arm rings, a big bulging rice sack in his left hand. He is three times as big as a normal rat and very heavy.

SPRITE SHEET, 16 frames of animation:
Row 1: Belly slam with a clear warning: crouches very low looking up, jumps high with arms spread, falls belly first, flat on his belly on the ground.
Row 2: Rice sack swing with a clear warning: pulls the sack far behind him, freezes shaking with glaring eyes, swings the sack forward at full stretch, spins a little off balance.
Row 3: Charge with a clear warning: scrapes one foot backwards with his head down, runs with his head down right foot forward, runs left foot forward, skids to a stop.
Row 4: Calls his gang: puts two fingers in his mouth, whistles with puffed cheeks, points forward, laughs holding his belly.

Comic boss: proud, greedy and funny, not scary, no blood. In this sheet the body may fill 75% of the cell height.

LAYOUT: one square image, exactly 4 columns x 4 rows = 16 equal cells. One pose per cell, 16 poses in total. Each row is one animation, played left to right, frame 1 to frame 4, and frame 4 must lead smoothly back to frame 1 or to rest.
CONSISTENCY: the same character in all 16 cells: same face, same colours, same clothes, same body size. Three-quarter side view facing RIGHT in every cell. In walk and run rows the legs must be clearly different in all 4 frames, and the head stays at the same height and place. Unless a row says otherwise, the eyes stay open with the same calm face and the body never grows or shrinks between frames. An item used in a row (bowl, ball) stays in all 4 frames of that row. The feet stand on the same invisible line in every row, near the bottom of the cell. The character fills about 60% of the cell height; every hair, tail, hand and foot stays fully inside its own cell with an empty margin all around.
BACKGROUND: one flat solid magenta #FF00FF everywhere, also between arms and legs. No magenta or hot pink on the character itself.
DO NOT DRAW: text, letters, numbers, grid lines, frames, ground, shadows, speed lines, dust, sparks, slash effects, motion lines, white scribbles, speech bubbles, extra characters.
```

### boss_3_end.png · โดนตี โมโห ยอมแพ้
แถว 1 โดนตี · แถว 2 โมโห เลือดน้อย · แถว 3 มึน · แถว 4 ยอมแพ้
```
I attached two pictures: the game banner (follow its style) and the approved design of this character (copy it exactly).

STYLE: 32-bit era comic-book pixel art, like a late-1990s 2D arcade brawler on a 32-bit console. Chibi proportions: head about 40% of the height, short body, big hands and feet. Bold near-black ink outline (#1B0F12) around the whole silhouette, thicker outside and thinner inside, like an inked comic panel. Hard-edged cel shading with exactly 3 tones per colour (light, mid, dark) plus one small highlight. Light always comes from the upper left. A few short ink strokes for folds, fur and muscle. Big, exaggerated, easy-to-read comic expressions and strong poses. Rich saturated palette, about 32 colours. Crisp square pixels, all the same size. No blur, no soft gradients, no smooth painted texture, no 3D render, no halftone dots.

CHARACTER: the Rat King, a giant very fat rat, dark grey fur, huge cream belly, big torn ears, two giant front teeth, one gold tooth, small golden Thai crown with a pointed top, a royal red Thai cloth over one shoulder, golden arm rings, a big bulging rice sack in his left hand. He is three times as big as a normal rat and very heavy.

SPRITE SHEET, 16 frames of animation:
Row 1: Hit: face squashed sideways, belly wobbling, stumbles back on one foot, shakes it off angrily.
Row 2: Rage: face turning red, stamps his feet, tears the red cloth from his shoulder, fists up with fiery eyes.
Row 3: Dizzy, open to attack: sits down hard, head circling left with swirly eyes, head circling right, tries to stand up.
Row 4: Defeat: falls on his bottom with the crown over his eyes, cries with big comic tears, hugs his rice sack trembling and looking fearfully down at the ground, bows with both hands together.

Comic boss: proud, greedy and funny, not scary, no blood. In this sheet the body may fill 75% of the cell height.

LAYOUT: one square image, exactly 4 columns x 4 rows = 16 equal cells. One pose per cell, 16 poses in total. Each row is one animation, played left to right, frame 1 to frame 4, and frame 4 must lead smoothly back to frame 1 or to rest.
CONSISTENCY: the same character in all 16 cells: same face, same colours, same clothes, same body size. Three-quarter side view facing RIGHT in every cell. In walk and run rows the legs must be clearly different in all 4 frames, and the head stays at the same height and place. Unless a row says otherwise, the eyes stay open with the same calm face and the body never grows or shrinks between frames. An item used in a row (bowl, ball) stays in all 4 frames of that row. The feet stand on the same invisible line in every row, near the bottom of the cell. The character fills about 60% of the cell height; every hair, tail, hand and foot stays fully inside its own cell with an empty margin all around.
BACKGROUND: one flat solid magenta #FF00FF everywhere, also between arms and legs. No magenta or hot pink on the character itself.
DO NOT DRAW: text, letters, numbers, grid lines, frames, ground, shadows, speed lines, dust, sparks, slash effects, motion lines, white scribbles, speech bubbles, extra characters.
```

## ของและเอฟเฟกต์

### fx_1_hit.png · เอฟเฟกต์การตี
แถว 1 รอยฟันดาบ · แถว 2 แรงกระแทก · แถว 3 ฝุ่น · แถว 4 วงฟันหมุน
```
I attached the game banner: follow its style.

STYLE: 32-bit era comic-book pixel art, like a late-1990s 2D arcade brawler on a 32-bit console. Bold near-black ink outline (#1B0F12) around the whole silhouette, thicker outside and thinner inside, like an inked comic panel. Hard-edged cel shading with exactly 3 tones per colour (light, mid, dark) plus one small highlight. Light always comes from the upper left. A few short ink strokes for folds, fur and muscle. Big, exaggerated, easy-to-read comic expressions and strong poses. Rich saturated palette, about 32 colours. Crisp square pixels, all the same size. No blur, no soft gradients, no smooth painted texture, no 3D render, no halftone dots.

SHEET, 16 pictures:
Row 1: A curved crescent sword slash, white with a pale yellow inner edge: thin start, wide full crescent, crescent breaking into pieces, last thin scraps.
Row 2: Comic impact burst: small white star, big jagged yellow and white star burst with an ink outline, burst splitting into spikes, a few loose spikes.
Row 3: Cream-coloured cartoon dust puff: one small ball, three round balls, balls drifting apart, tiny last balls.
Row 4: A flat ring-shaped slash seen from the side, white and pale yellow: quarter ring, full oval ring, ring breaking up, last scraps.

LAYOUT: one square image, exactly 4 columns x 4 rows = 16 equal cells. Each row is one effect, played left to right, frame 1 to frame 4. Every shape is centred in its own cell and stays fully inside it.
BACKGROUND: one flat solid magenta #FF00FF. Solid shapes with hard edges only: no glow, no transparency, no fading, because the game cuts them out.
DO NOT DRAW: text, letters, numbers, grid lines, characters, weapons.
```

### fx_2_world.png · เอฟเฟกต์ของรางวัลและเตือน
แถว 1 เหรียญหมุน · แถว 2 ประกายของดี · แถว 3 ใบไม้ฟื้นเลือด · แถว 4 อารมณ์เหนือหัว
```
I attached the game banner: follow its style.

STYLE: 32-bit era comic-book pixel art, like a late-1990s 2D arcade brawler on a 32-bit console. Bold near-black ink outline (#1B0F12) around the whole silhouette, thicker outside and thinner inside, like an inked comic panel. Hard-edged cel shading with exactly 3 tones per colour (light, mid, dark) plus one small highlight. Light always comes from the upper left. A few short ink strokes for folds, fur and muscle. Big, exaggerated, easy-to-read comic expressions and strong poses. Rich saturated palette, about 32 colours. Crisp square pixels, all the same size. No blur, no soft gradients, no smooth painted texture, no 3D render, no halftone dots.

SHEET, 16 pictures:
Row 1: A golden coin with a square hole, turning: front, three-quarter, thin edge, three-quarter from the other side.
Row 2: A golden four-point sparkle: dot, small star, big star, small star turned a little.
Row 3: Healing: one green leaf rising, three green leaves in a swirl, five leaves in a wide swirl, leaves scattering.
Row 4: Comic mood marks, one per cell: jagged red and white alarm starburst, two blue sweat drops, dark red anger vein mark, plump red heart.

LAYOUT: one square image, exactly 4 columns x 4 rows = 16 equal cells. Each row is one effect, played left to right, frame 1 to frame 4. Every shape is centred in its own cell and stays fully inside it.
BACKGROUND: one flat solid magenta #FF00FF. Solid shapes with hard edges only: no glow, no transparency, no fading, because the game cuts them out.
DO NOT DRAW: text, letters, numbers, grid lines, characters, weapons.
```

### item_1_food.png · วัตถุดิบ กับข้าว ยา
แถว 1 วัตถุดิบ 1 · แถว 2 วัตถุดิบ 2 · แถว 3 กับข้าว · แถว 4 ยาและน้ำ
```
I attached the game banner: follow its style.

STYLE: 32-bit era comic-book pixel art, like a late-1990s 2D arcade brawler on a 32-bit console. Bold near-black ink outline (#1B0F12) around the whole silhouette, thicker outside and thinner inside, like an inked comic panel. Hard-edged cel shading with exactly 3 tones per colour (light, mid, dark) plus one small highlight. Light always comes from the upper left. A few short ink strokes for folds, fur and muscle. Big, exaggerated, easy-to-read comic expressions and strong poses. Rich saturated palette, about 32 colours. Crisp square pixels, all the same size. No blur, no soft gradients, no smooth painted texture, no 3D render, no halftone dots.

SHEET, 16 pictures:
Row 1: Sheaf of golden rice, red chilli, lemongrass stalks, river prawn.
Row 2: Brown egg, bunch of small bananas, piece of raw pork on a leaf, bundle of green herbs.
Row 3: Clay bowl of red tom yum soup with a prawn, grilled pork skewers with sticky rice on a banana leaf, bowl of bananas in coconut milk, plate of fried rice with an egg.
Row 4: Small brown herbal pills in a paper twist, clay medicine jar with a cloth lid, glass of green herbal drink, bamboo cup of sugarcane juice.

LAYOUT: one square image, exactly 4 columns x 4 rows = 16 equal cells, one item per cell, 16 items in total, in the order given, left to right and top to bottom. Every item is centred, seen from a slight angle, about the same size, filling 70% of its cell.
BACKGROUND: one flat solid magenta #FF00FF. No magenta or hot pink on the items.
DO NOT DRAW: text, letters, numbers, grid lines, boxes around the items, hands, shadows.
```

### item_2_drop.png · ของดรอปและชิ้นส่วน
แถว 1 จากหนู · แถว 2 จากปูและหุ่น · แถว 3 วัสดุ · แถว 4 ของล้ำค่า
```
I attached the game banner: follow its style.

STYLE: 32-bit era comic-book pixel art, like a late-1990s 2D arcade brawler on a 32-bit console. Bold near-black ink outline (#1B0F12) around the whole silhouette, thicker outside and thinner inside, like an inked comic panel. Hard-edged cel shading with exactly 3 tones per colour (light, mid, dark) plus one small highlight. Light always comes from the upper left. A few short ink strokes for folds, fur and muscle. Big, exaggerated, easy-to-read comic expressions and strong poses. Rich saturated palette, about 32 colours. Crisp square pixels, all the same size. No blur, no soft gradients, no smooth painted texture, no 3D render, no halftone dots.

SHEET, 16 pictures:
Row 1: Big white rat tooth, folded grey rat hide, white rat tail tied with a string, small golden Thai rat crown.
Row 2: Brown crab claw, bright red crab claw, bundle of straw with a pale-blue glow painted as solid colour, a heart shape woven from straw.
Row 3: Wooden log, bamboo pieces, grey iron ore, roll of indigo cloth.
Row 4: Golden rice grains in a small bag, pile of golden coins with square holes, wooden treasure chest closed, the same treasure chest open and full of gold.

LAYOUT: one square image, exactly 4 columns x 4 rows = 16 equal cells, one item per cell, 16 items in total, in the order given, left to right and top to bottom. Every item is centred, seen from a slight angle, about the same size, filling 70% of its cell.
BACKGROUND: one flat solid magenta #FF00FF. No magenta or hot pink on the items.
DO NOT DRAW: text, letters, numbers, grid lines, boxes around the items, hands, shadows.
```

### item_3_gear.png · อาวุธและของที่ใส่มือ
แถว 1 ดาบ · แถว 2 เครื่องมือ · แถว 3 ของแต่งตัว · แถว 4 ของสัตว์เลี้ยง
```
I attached the game banner: follow its style.

STYLE: 32-bit era comic-book pixel art, like a late-1990s 2D arcade brawler on a 32-bit console. Bold near-black ink outline (#1B0F12) around the whole silhouette, thicker outside and thinner inside, like an inked comic panel. Hard-edged cel shading with exactly 3 tones per colour (light, mid, dark) plus one small highlight. Light always comes from the upper left. A few short ink strokes for folds, fur and muscle. Big, exaggerated, easy-to-read comic expressions and strong poses. Rich saturated palette, about 32 colours. Crisp square pixels, all the same size. No blur, no soft gradients, no smooth painted texture, no 3D render, no halftone dots.

SHEET, 16 pictures:
Row 1: Plain wooden practice sword, simple curved Thai farm sword with a wooden handle, fine curved Thai sword with a golden guard, the Rat King sword with a tooth-shaped blade and a crown-shaped guard.
Row 2: Farm hoe, metal watering can, wooden hammer, iron wok spatula.
Row 3: Red headband, navy farmer shirt, pair of leather sandals, round amulet on a string.
Row 4: Red collar with a golden bell, small red ball, wooden food bowl, round cushion bed.

LAYOUT: one square image, exactly 4 columns x 4 rows = 16 equal cells, one item per cell, 16 items in total, in the order given, left to right and top to bottom. Every item is centred, seen from a slight angle, about the same size, filling 70% of its cell.
BACKGROUND: one flat solid magenta #FF00FF. No magenta or hot pink on the items.
DO NOT DRAW: text, letters, numbers, grid lines, boxes around the items, hands, shadows.
IMPORTANT for rows 1 and 2: draw each weapon and tool perfectly flat and horizontal, handle at the LEFT, tip or head at the RIGHT, seen exactly from the side, because the game puts it into the character's fist and turns it.
```

## ฉากทุ่งนา

### bg_1_far.png · ฉากไกล: ฟ้า ภูเขา
```
STYLE: 32-bit era comic pixel art background for a side-scrolling game, matching the attached banner but SOFTER: colours about 35% paler and less saturated than the banner, getting paler with distance, NO black outlines, flat cel-shaded shapes with 3 tones, crisp square pixels, no blur, no gradients. The bright characters must stand out in front of it. Do not use strong red or bright gold on large areas.

PICTURE: one very wide image, 3:1. Pale morning sky with big comic clouds in the top half, three layers of pale blue-green limestone mountains, a tiny Thai temple with a pointed roof on one hill, a thin line of misty trees along the bottom. The left and right edges must match exactly so the picture can repeat forever.
DO NOT DRAW: characters, animals, text, any ground path in front.
```

### bg_2_mid.png · ฉากกลาง: ทุ่งนา บ้าน
```
STYLE: 32-bit era comic pixel art background for a side-scrolling game, matching the attached banner but SOFTER: colours about 35% paler and less saturated than the banner, getting paler with distance, NO black outlines, flat cel-shaded shapes with 3 tones, crisp square pixels, no blur, no gradients. The bright characters must stand out in front of it. Do not use strong red or bright gold on large areas.

PICTURE: one very wide image, 3:1. The lower half shows a rice field in strips of soft green and pale straw yellow, low earth dykes, two wooden Thai stilt houses, a hay stack, four sugar palms, a resting water buffalo far away. The upper half above the roofs and trees is one flat solid magenta #FF00FF (the game shows the sky there). The left and right edges must match exactly so the picture can repeat forever.
DO NOT DRAW: people, text, a path in front.
```

### bg_3_ground.png · พื้นทางเดิน
```
STYLE: 32-bit era comic pixel art background for a side-scrolling game, matching the attached banner but SOFTER: colours about 35% paler and less saturated than the banner, getting paler with distance, NO black outlines, flat cel-shaded shapes with 3 tones, crisp square pixels, no blur, no gradients. The bright characters must stand out in front of it. Do not use strong red or bright gold on large areas.

PICTURE: one very wide image, 4:1, seen from the side and slightly from above. A flat light-brown earth path fills the whole width with small stones, dry grass and faint cart tracks, a thin green grass edge along the top and a thicker grass edge along the bottom. Calm and even, because characters walk on it. The left and right edges must match exactly so it can repeat forever. Above the top grass edge: flat solid magenta #FF00FF.
DO NOT DRAW: characters, objects, big plants, text, red spots.
```

### bg_4_props.png · ของวางในฉาก
แถว 1 ของตีแตกได้ · แถว 2 ของในทุ่ง · แถว 3 จุดพักและทาง · แถว 4 ของหน้าจอ
ชุดนี้มีขอบดำ เพราะเป็นของที่กดหรือตีได้
```
I attached the game banner: follow its style.

STYLE: 32-bit era comic-book pixel art, like a late-1990s 2D arcade brawler on a 32-bit console. Bold near-black ink outline (#1B0F12) around the whole silhouette, thicker outside and thinner inside, like an inked comic panel. Hard-edged cel shading with exactly 3 tones per colour (light, mid, dark) plus one small highlight. Light always comes from the upper left. A few short ink strokes for folds, fur and muscle. Big, exaggerated, easy-to-read comic expressions and strong poses. Rich saturated palette, about 32 colours. Crisp square pixels, all the same size. No blur, no soft gradients, no smooth painted texture, no 3D render, no halftone dots.

SHEET, 16 pictures:
Row 1: Clay water jar, the same jar broken, wooden crate, the same crate broken.
Row 2: Hay pile, clump of ripe rice, bamboo fence piece, blank wooden signpost.
Row 3: Small camp fire with a clay pot, bamboo resting hut without walls, wooden gate closed, the same gate open.
Row 4: Tall tropical bush, hibiscus bush with red flowers, big rock with moss, banana tree.

LAYOUT: one square image, exactly 4 columns x 4 rows = 16 equal cells, one item per cell, 16 items in total, in the order given, left to right and top to bottom. Every item is centred, seen from a slight angle, standing on the same bottom line, filling up to 85% of its cell.
BACKGROUND: one flat solid magenta #FF00FF. No magenta or hot pink on the items.
DO NOT DRAW: text, letters, numbers, grid lines, boxes around the items, hands, shadows.
```

## บ้านและสวน (ช่วงที่ 2)
แนบแบนเนอร์เกมรูปเดียว

### home_1_build.png · บ้านสร้างทีละชิ้น
แถว 1 ห้องนอน · แถว 2 ครัว · แถว 3 โรงช่าง · แถว 4 บ้านสัตว์ (เสา → พื้น → ฝา → หลังคา)
```
I attached the game banner: follow its style.

STYLE: 32-bit era comic-book pixel art, like a late-1990s 2D arcade brawler. Bold near-black ink outline (#1B0F12) around the whole shape, thicker outside and thinner inside. Hard-edged cel shading with exactly 3 tones per colour plus one small highlight. Light from the upper left. Rich warm palette, about 32 colours. Crisp square pixels, all the same size. No blur, no soft gradients, no 3D render.

SHEET: one square image, exactly 4 columns x 4 rows = 16 equal cells. Each row is ONE small Thai countryside building being built in 4 steps, left to right. The building stands on exactly the same place in all 4 cells of its row and only gains parts: 1 = wooden posts only; 2 = posts + raised floor; 3 = posts + floor + walls; 4 = finished, with the roof.
All made of bamboo and wood with a straw roof. Seen straight from the side at a slight angle from the front right, the open side facing the viewer, so a person can stand in front of it.
Row 1: SLEEPING ROOM. A raised one-room house on short stilts, 3-step ladder, woven bamboo walls, one window with a blue cloth curtain.
Row 2: KITCHEN. An open cooking shed with a clay stove, hanging pans, garlic and dried chillies under the roof (they appear in step 4).
Row 3: WORKSHOP. An open shed with a strong workbench, a hammer, a saw and an anvil (they appear in step 4).
Row 4: PET HOUSE. A small low pet house with a round door, a red cushion inside and a bone-and-fish sign without letters (they appear in step 4).

SIZE: rows 1 to 3 finished = 85% of the cell height, row 4 finished = 60%. The posts stand on the same invisible line near the bottom of the cell, centred, with an empty margin all around. Same size and colours in all 4 steps.
BACKGROUND: one flat solid magenta #FF00FF everywhere, also seen through gaps. No magenta or hot pink on the things.
DO NOT DRAW: text, letters, numbers, grid lines, people, animals, ground, soil, shadows.
```

### crop_1.png · ผักโต 4 ระยะ
แถว 1 ตะไคร้ · แถว 2 พริก · แถว 3 ข้าว · แถว 4 ผักบุ้ง
```
I attached the game banner: follow its style.

STYLE: 32-bit era comic-book pixel art, like a late-1990s 2D arcade brawler. Bold near-black ink outline (#1B0F12) around the whole shape, thicker outside and thinner inside. Hard-edged cel shading with exactly 3 tones per colour plus one small highlight. Light from the upper left. Rich warm palette, about 32 colours. Crisp square pixels, all the same size. No blur, no soft gradients, no 3D render.

SHEET: one square image, exactly 4 columns x 4 rows = 16 equal cells. Each row is ONE vegetable growing from left to right: 1 tiny sprout, 2 young plant, 3 full green plant without fruit, 4 ripe and ready to pick. Seen from the side, slightly from above.
Row 1: LEMONGRASS. 4 = a thick clump of long green blades with pale purple-white stalks.
Row 2: RED CHILLI. 4 = a small round bush full of shiny red chillies.
Row 3: RICE. 4 = a golden clump with heavy hanging ears.
Row 4: THAI MORNING GLORY (water spinach). 4 = a dense clump of long green leaves with small white flowers.

SIZE: sprout 20% of the cell height, young plant 40%, full plant 65%, ripe plant 75%. All plants stand on the same invisible line near the bottom of the cell, centred left to right, with an empty margin all around.
BACKGROUND: one flat solid magenta #FF00FF everywhere, also seen through gaps. No magenta or hot pink on the things.
DO NOT DRAW: text, letters, numbers, grid lines, people, animals, ground, soil, shadows.
```
