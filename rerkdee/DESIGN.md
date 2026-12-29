---
name: ฤกษ์ดี
description: The eastern horizon at the minute you were born, done as ลายรดน้ำ; gold leaf on a cinnabar cabinet, black sky, black folding book.
colors:
  chad: "#5a0f08"
  chad-deep: "#470a05"
  night: "#0f0805"
  line: "#8a3a1f"
  gold: "#d3a548"
  gold-high: "#ecc877"
  gold-low: "#8d6e30"
  ink-on-gold: "#15100a"
  text: "#f7ead2"
  text-soft: "#dcbd9f"
typography:
  display: { fontFamily: "Srisakdi", fontWeight: 700, lineHeight: 1.35 }
  body: { fontFamily: "Anuphan", fontSize: "1.0625rem", fontWeight: 400, lineHeight: 1.7 }
rounded:
  field: "10px"
  action: "99px"
---

# Design

**One idea:** a hard horizon, made the way Thai temple cabinets are: ลายรดน้ำ, gold leaf on lacquer. Gold is a material laid in sheets (`leaf.webp`, drawn by `art/leaf.py`), never a glow: no gradients, halos or glass.

- **Ornament:** three shapes only, all vector. เปลว (flames) round the two wheels, กลีบบัว (lotus petals) between and inside them, กรุยเชิง (`--fringe`) where lacquer hangs over gold. ประจำยาม (`--yam`) is the band above the full reading. Beads (ไข่ปลา) ring every planet. Cut lines inside a gold shape are always the lacquer colour.

- **Colour, three materials:** ชาด (red) is the cabinet wall, so the page. Black lacquer is only what you look into: the sky, the wheel, the time bars and the สมุดไทยดำ of the full reading. Gold leaf is what you press or have chosen. Text on gold is always ink.
- **The book:** the full reading is a black folding book pulled out of the cabinet to the right edge, one part a fold, two flat blacks in turn with a crease between. The flower band is its cover.
- **Type:** Srisakdi 700, the court scribe's hand, for headings and names of signs and planets, never under 1.4rem and never for running text. Anuphan for everything read or pressed and for all numerals (Srisakdi's have long tails that collide).
- **Sky:** real star and planet positions only; never decorative stars. East is left. The rising sign is the one filled wedge.
- **Chart:** เมษ on top, signs anticlockwise, planets as Thai numerals ๑–๙ ๐, ล for ลัคนา. The rising sign's band is bare lacquer; the chosen house is gold leaf, and so are its months in the two-year bars.
- **Controls:** 48px high, outlined fields on gold, one ink pill for the action. Topic pills on black fill with gold when chosen.
- **Chat:** no bubbles. The question is a thin display heading, the answer is indented body text, then one soft line of where it was read from.
- **Motion:** one moment, the sky turning back to the birth minute (2.2 s, ease-out). Reduced motion: it stands still.
- **Never look like horasard.com** (owner's rule): cinnabar ground, not black; no centred logo hero, price cards, review rows or folding question list. Notes stand open in two columns. The gold sheet, the sky and the wheel lead.
- **Wheel:** every house can be pressed; the six matters are chosen in the full reading only. Up to three planets stand along the arc, more stand upright in rows and get smaller.
- **Copy:** plain Thai, no claims of accuracy, users or reviews without evidence. Say what is not open yet.
