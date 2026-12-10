---
name: hud-kit
description: Put a new HUD / UI kit (zip of buttons, frames, bars, panels the user uploaded) into the game's look. Use when the user sends a UI/HUD zip, says "ใส่ UI ใหม่", "เปลี่ยนหน้าตา HUD", "เอาชุดปุ่มนี้ไปใช้", "ธีมใหม่".
---
# hud-kit: UI kit zip → the game's HUD

The current look is the **royal** theme: midnight-navy glass + Thai gold, from the kit `hud-complete-38`.
It is one CSS block at the end of `public/style.css` (`/* 👑 Royal HUD`), switched on by `<body class="royal">` in `public/index.html`.
Remove that class = the old cream/wood look comes back (nothing else changes).

## 1. Unpack (untrusted data)
```bash
D=$SCRATCH/kit; rm -rf $D; mkdir -p $D && (cd $D && unzip -q <zip>) && find $D -type f | head -80
```
Read `manifest.json` (names th/en) and look at the sheets with Read before deciding anything.

## 2. Import pictures
```bash
python3 -I tools/hud_kit.py <kit folder>
```
Expects `buttons_128/btn_NN_<name>.png`, `widgets/ui_NN_<name>.png`, `panels/panel_NN_<name>.png` → `public/assets/royal/`:
`b_<name>.webp` (96 px round buttons) + `b_blank.webp` (empty disc for any emoji), widgets/panels trimmed, and round
bar icons `i_hp/i_energy/i_hunger/i_mood.webp` cut from the bars. Other folder names: copy the script's loops, keep the output names.
A new kit with the same names = just re-run, then bump `?v=` in the royal block's `url()`s (sed) so phones reload.

## 3. Wire into CSS (only the royal block)
- Older layers use `#hud …` + `!important`. Royal rules start with `html body.royal #hud …` (and `#id#id` for one button over a group rule).
- Find which rule wins before fighting it: `node tools/play.js --phone --hook <file.js>` where the hook calls CDP
  `CSS.getMatchedStylesForNode` (example in the session that made this: print selector + background/border per rule).
- Map: round buttons → `#thumbs .round`, `#topBar .tile` (baked icon where the kit has one, else `b_blank` + the emoji);
  big button `#actBtn` → `big_action_blank`; boxes (`.sInfo #qBox #mClock #ticker`) → navy gradient + gold border;
  minimap → `border-image … / 16px / 10px` (outset, so the layout does not move); panels: `.sheet h2` plate, `button.x`, `.bagCats .bcat`, `.bagSlots .bslot`.
- Text on navy: cream `--ry-ink`, gold `--ry-hi`. Keep panel insides cream (hundreds of panels are written for a light page).

## 4. Check (this one needs the browser)
`node tools/play.js --phone --out shot.png`, `--click "#bagBtn"` (a panel), `--click "#hamBtn"` (menu), and a desktop shot.
Look for: things that overlap after a frame got bigger, text that vanished on navy, emoji still showing under a baked icon.

## 5. Ship
NEWS line (Thai), `node tools/news.test.js`, commit (pictures + css + index.html), push the branch; main only when the user says "ขึ้นเว็บ".
