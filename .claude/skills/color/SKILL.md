---
name: color
description: Pick or fix colours for Lifetown ชีวิตนี้ปั้นได้ (a page, panel, button, theme, HUD) with one fixed brief — role, users, mood, 60-30-10 split, brand reference, contrast ≥ 4.5:1 — and give 3 palettes with HEX, the reason, and CSS variables. Use when the user says "จัดสี", "เลือกสี", "โทนสี", "สีไม่สวย", "สีอ่านยาก", "ธีมสี", "palette", "เปลี่ยนสี".
---

# Colour brief → 3 palettes (60-30-10, checked contrast)

Fill this brief from the request + the code (don't ask; fill the gaps with the defaults):

| field | default for Lifetown |
|---|---|
| บทบาท | you are the game's UI designer |
| หน้า/ส่วน | what the user named (login, HUD, a panel, a button set…) |
| ผู้ใช้ | Thai players, mostly on phones, teens–working adults |
| อารมณ์ | warm, cute, cosy, friendly (cream + wood, like the cute kit in `public/assets/kit/`) |
| สัดส่วน | 60 % base (page/panel bg) · 30 % secondary (cards, frames, bars) · 10 % accent (main button, highlights, badges) |
| อ้างอิง | brand: cream `#f6e7c8`, wood `#93603a`, dark wood `#5b3a1f`, ink `#4a2c10`; read current tokens first: `grep -rn ":root\|--k-\|--ry-" public/css \| head` |
| ตรวจ | text contrast ≥ 4.5:1 (big text ≥ 3:1) on every text/bg pair; run `node tools/contrast.js <fg> <bg> …` |
| ผลลัพธ์ | 3 palettes, each with HEX, one-line reason, CSS variables |

## Steps
1. Find the spot: `grep -rn` the selector/area in `public/css/` (and `public/index.html` for inline styles). Note the colours it uses now.
2. Make 3 palettes, each different in feel (e.g. ① classic cream-wood ② fresher mint/sky accent ③ cosy dusk). Each: base (60), secondary (30), accent (10), text, text-on-accent, plus ok/bad if the area shows them.
3. Check every text pair with `node tools/contrast.js`. Fix any pair under 4.5:1 before showing it (darken text / lighten bg), never ship a fail.
4. Show the user, in short Thai: a table per palette — role · HEX · swatch emoji — one reason line, and the CSS block:
   ```css
   :root{--c-base:#…;--c-2nd:#…;--c-acc:#…;--c-ink:#…;--c-on-acc:#…}
   ```
   Say which one you recommend and why (1 line).
5. If the user picks one (or said "ทำเลย"), apply it: add the variables + rules as one block at the END of the last file of that area in `public/css/` (order = the list in `public/style.css`), scoped to the area (e.g. `#login …`), `!important` only where older rules win. Don't recolour the whole game unless asked.
6. Check: screenshot only that area (`node tools/play.js --phone --out …` or the login shot), look for text that vanished. NEWS line (Thai) + `node tools/news.test.js`, commit, push the branch.

## Rules
- 60-30-10 means area, not count of colours: one accent only, used on the one action that matters most.
- Thai text is thin: prefer ≥ 5:1 for body text on phones.
- Never put light text on cream, or dark text on dark wood.
- Keep game-art colours (sprites, map) as they are; this skill is for UI.
