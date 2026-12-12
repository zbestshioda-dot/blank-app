# Icons still off-theme — prompt (sheet 2, 12 Dec)

Same look as the farm HUD icons already in `public/assets/hud/` (smile, bag, run, coin, gem…).

## Prompt (copy as is)
```
Game UI icon sheet, 4 columns x 3 rows grid, 12 separate icons, each icon centered in its own equal square cell with empty space around it,
transparent background (real alpha, no checkerboard).
Style: handcrafted 32-bit pixel art for a cozy life-sim farming mobile game, uniform square pixel grid, crisp pixels with no blur or anti-aliasing,
1-2 px dark brown outline (#3f2410), warm saturated colours, flat shading with one highlight and one shadow tone, soft top-left light,
carved oak wood + cream parchment + brass accents where it fits, same size, line weight and perspective for every icon,
front view, no text, no letters, no numbers, no drop shadow, no frame or button behind the icon.

Row 1: wrapped gift box, cream paper with red ribbon and bow (daily login gift) | brown leather briefcase with brass clasp (go to work) | small wooden bus-stop sign on a post with a tiny bus shape on it (go home) | brass speaker horn with three curved sound waves (listen to voice)
Row 2: open storybook with a small campfire glow (story tales) | folded newspaper with a few grey lines, no letters (town news) | small yellow-and-red Thai bus seen from the front (bus line 99) | banana-leaf krathong float with a lit candle and flowers
Row 3: wooden down-arrow tab (fold) | wooden up-arrow tab (unfold) | round wooden button with a carved X (close) | small open wooden signpost pointing two ways (where to go)
```

## Redo one icon
```
Single game UI icon, [ICON DESCRIPTION], handcrafted 32-bit pixel art, cozy life-sim farming mobile game, uniform square pixel grid,
1-2 px dark brown outline (#3f2410), warm saturated colours, flat shading one highlight one shadow, front view, centered,
transparent background (real alpha), no text, no drop shadow, no frame, 256x256 canvas, icon fills about 80% of it.
```

## Where each one goes
| Cell | Now (off-theme) | New file |
|---|---|---|
| R1 C1 | 🎁 7-day login icon under the clock (navy royal gift) | assets/hud/gift.webp |
| R1 C2 | "กลับไปทำงาน" button (borrows the money bag) | assets/hud/work.webp |
| R1 C3 | "กลับบ้าน" button (borrows the scooter) | assets/hud/home.webp |
| R1 C4 | 🔊 emoji in the NPC talk box | assets/hud/voice.webp |
| R2 C1 | phone app เรื่องเล่า (emoji 📕, no picture) | assets/phapp/tales.webp |
| R2 C2 | phone tile ข่าว (📰 emoji, stripped = blank) | assets/hud/news.webp |
| R2 C3 | phone tile สาย 99 (🚌 emoji, stripped = blank) | assets/hud/bus.webp |
| R2 C4 | phone tile ลอยกระทง (🏮 emoji, stripped = blank) | assets/hud/krathong.webp |
| R3 C1 | ▾ fold tab on the hotbar (plain text arrow) | assets/hud/fold.webp |
| R3 C2 | ▴ unfold tab | assets/hud/unfold.webp |
| R3 C3 | ✕ close on the pop-up boards (text) | assets/hud/x.webp |
| R3 C4 | title of the "จะไปไหนดี?" board | assets/hud/where.webp |

Upload the sheet to `tools/sheets/` and say "ตัดไอคอนชุด 2": Claude cleans it (skill pixel-art) and wires each icon in.
