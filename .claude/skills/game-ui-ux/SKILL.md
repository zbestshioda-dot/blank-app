---
name: game-ui-ux
description: Game UI / UX rules for เมืองชีวิตนี้เลือกได้ (Lifetown) — HUD layout, button sizes, tap feel, readability, panels, theme pictures, phone portrait/landscape/desktop. Use when the user says "UI", "UX", "HUD", "ปุ่ม", "หน้าต่าง", "กดยาก", "มองไม่เห็น", "ตอบสนองช้า", "จัดหน้าจอ", "ออกแบบ HUD", or before any change to how the HUD or a panel looks or feels.
---
# game-ui-ux: how Lifetown's screens should look and feel

## 1. Where things live (farm HUD, `<body class="farm">`, code in `public/farmhud.js`, CSS block "Farm HUD" in `public/style.css`)
| Corner | What | Rule |
|---|---|---|
| top-left | portrait + name + 4 bars with % (energy, fullness, health, EXP) beside it, no background | bars never move elsewhere (user-set 13 Dec) |
| top-right | clock (+ weather disc), then a row of small icons under it: 📱 phone (plain icon, no round frame), 📜 quests, 📖 story, 🎁 | phone stays a plain icon (user-set 13 Dec) |
| bottom-left | hotbar (5 slots) + bottom row (bag, book, map, 💎) | bigger on portrait, same place; never full-width (user reverted that 13 Dec) |
| bottom-right | big action button + small ride button at its lower-left | action button keeps its size + place |
| left | joystick | must clear the hotbar |
Never move a block to another corner without the user asking. "ขนาดเท่าเดิม ที่เดิม" = revert exactly.

## 2. Sizes and touch
- Phone portrait is the main screen, but check all three: `--phone`, `--size 1280x720`, and a narrow phone `--size 360x740`.
- Tap targets ≥ 40 px (bottom row 48 px on portrait). Gap ≥ 6 px between neighbours.
- HUD scales with `--uik` (`window.UIK`): sizes are written for a 412 px wide phone; don't fight the zoom with vw maths unless needed.
- `%` padding resolves against the PARENT's width, not the element: use grid rows/columns in % (or px) inside fixed-ratio pictures.
- Every pressable: `touch-action: manipulation`, no tap highlight, and an instant `:active` sink (scale .88–.9) so a tap feels taken before the window opens.
- Nothing may cover another control: measure rects (hook with `getBoundingClientRect`, filter visible with `getClientRects().length`, NOT `offsetParent` — fixed elements have none).

## 3. Readability
- Dark text on cream paper inside boxes; contrast ≥ 4.5:1. No text baked into pictures.
- Every HUD icon gets the same dark drop shadow (CSS, not baked) — add new selectors to the `🌑 the same dark shadow under every icon` rule.
- Important notices keep the red frame (user-set).
- HUD colours are baked into the picture files; never recolour with CSS `filter`.

## 4. Themes / new pictures
- Theme pieces share names with `public/assets/farm/*.webp` (bar5 hotbar, sq1 tile, gold picked slot, plate floor, ring small round, disc action, pill clock, sign2 cash, board 9-slice box, slot portrait frame).
- A new theme = new folder + body class + CSS that only swaps the urls (generate it, like `tools/hud_market_css.js`); the old theme stays one tap away in ⚙️.
- 9-slice boxes (`border-image`) need plain edges: no pegs/ornaments mid-edge (mirror the clean half).
- Cut sheets with `tools/matte.py`; look at every piece on a dark colour before wiring.

## 5. Speed (phones lag easily)
- No per-frame DOM reads (`offsetHeight`, `getBoundingClientRect`) in loops; poll at ≥ 250 ms and only write when the value changed.
- Effects (fog, light, sky, glows) are off (`NOFX` in `public/drawing.js`, user-set 13 Dec): don't add full-screen overlays.
- Measure, don't guess: `node tools/play.js --phone --bench 8 --cpu 4` (fps, ms per draw part) and `--prof 8`.

## 6. Check + ship
1. `node tools/play.js --phone --out <scratch>/a.png` (+ desktop + 360x740), look at the shot.
2. NEWS line (Thai), `node tools/lang_missing.js` → ok, `npm test`.
3. Commit, push the session branch; main only when the user says "ขึ้นเว็บ".
4. Reply in short Thai.
