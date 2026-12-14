# Lifetown — UI audit, Phase 1 (read-only)

Date: 14 Dec 2026 · Branch: `claude/sharp-albattani-afom0t` · No game code was changed for this audit.

## How it was tested
- **Tool:** a real Chromium browser (Playwright, via `tools/play.js`) on a scratch server with the test account `tester1` and money set to 999,999,999.
- **Panels:** a script opened every panel kind in `renderPanel` (137 kinds) one by one. For each it measured, from the DOM:
  - horizontal scroll;
  - panel outside the screen;
  - buttons outside the panel;
  - clipped text (`overflow:hidden` with no ellipsis or line clamp);
  - buttons smaller than 30 px.
- **Screen sizes:**

  | Size | Device |
  |---|---|
  | 320×568 | phone |
  | 390×844 | phone |
  | 844×390 | phone, landscape |
  | 768×1024 | tablet, desktop browser |
  | 1366×768 | desktop |

- **Emulation only:** Chromium with phone emulation. **No real phone, no iOS Safari/WebKit, no Firefox.**

## Inventory
| Group | Count | Where |
|---|---|---|
| Panel kinds in `renderPanel` (shops, careers, buildings, social, settings, admin…) | 137 tried, 134 drew content | `public/gang.js` + `//#part` files |
| Panel sub-tabs (bag tabs, market buy/sell/bid, bank tabs, phone tabs…) | not counted one by one | same |
| Fixed screens and overlays in `index.html` (HUD, quest box, mini-map, map, chat, toasts, trade, login, loading, tutorial, crop…) | 197 ids | `public/index.html` |
| Phone apps | ~45 | `public/wallpaper.js` |
| Stylesheet | 1 file, 5,408 lines, 610 KB | `public/style.css` |

## Findings
**Critical:** none found.

### High
| # | Problem | Evidence |
|---|---|---|
| H1 | **Tap targets are too small.** In shops the price/buy buttons are **17–18 px tall**, and the panel close ✕ is **26×26**. Also small: settings toggles (26 px), casino bet chips (20–22 px), kitchen buttons (21 px). The aim is 44 px. 60–67 % of the measured tap elements are under 30 px at every size. | `small.js` run at 390×844: barber, toolshop, plantshop, fashion and craft price buttons are 17–18 px; roulette chips are 20 px. |
| H2 | **Toasts cover the top of panels.** Achievement toasts stack over the panel title and reach the close button area on a 320×568 phone. | `s320_career.png` |

### Medium
| # | Problem | Evidence |
|---|---|---|
| M1 | **CSS fights itself.** There are 3,982 `!important`, 24 `#panel#panel#panel` selectors, 44 different z-index values (up to 9999), 1,143 different hex colours and 53 font sizes. Every new look has to out-shout the theme, so regressions are likely. | stylesheet stats |
| M2 | **No shared spacing or size tokens.** There are 154 CSS variables, but spacing and button heights are set one rule at a time. | stylesheet |
| M3 | **The phone's horizontal pages end mid-icon.** At 320/390/844 width, app icons are cut at the page edge (checked against the swipe pages). | sweep: `phone` has buttons outside the panel |
| M4 | **13 panels crash when opened without their in-world context.** The affected panels are `bed`, `cbed`, `coop`, `door`, `fairgame`, `gate`, `gplot`, `hbed`, `hstair`, `lot`, `merit`, `staff` and `yzone`, with `TypeError … undefined`. They then show "โหลดหน้านี้ไม่สำเร็จ". In play they are opened with context, so this is low risk, but they have no guard. | page errors in every sweep |
| M5 | **The anti-bot check stops rapid testing.** It popped up during the landscape sweep. Automated visual QA needs a test switch for it. | `p844x390.png` |

### Low
| # | Problem |
|---|---|
| L1 | The bag, market, furniture and decoration tab rows scroll sideways. This is by design, but there is no hint that they scroll. |
| L2 | `mod`, `player` and `ride` opened empty without context. This is expected and can't be checked this way. |

## What was not found
At all 5 sizes, across 134 panels:
- no panel went off-screen;
- no clipped text with no ellipsis or line clamp;
- no buttons outside the panel, except the scrolling tab rows (L1) and the phone pages (M3).

## NOT TESTED
- Real phones, iOS Safari/WebKit, Firefox.
- 18 of the 23 requested sizes. Only 5 were run.
- Login, character creation, loading screen and tutorial at each size.
- Every sub-tab and every state:
  - empty, full or huge bags;
  - very long names;
  - English mode;
  - admin/God screens;
  - gang boss;
  - jail.
- Keyboard focus, back button, slow or broken network, reconnect, rotating while a panel is open.
- Listener leaks and layout shift.
- Panels that need a place in the world (M4 list, `player`, `ride`, `mod`).

## Roadmap (proposed: needs your OK before any code)
1. **Tokens (shared base):** add `--sp-1..6` (4/8/12/16/24/32), `--tap` (40 px on phones) and `--btn-h` to `:root`. No look change yet.
2. **H1:** give every panel button and the close ✕ a minimum height of `--tap`, but only inside `#panel` so the HUD stays the same (HUD Phase 2 kept). Check the shop cards and the bag after.
3. **H2:** when a panel is open, move toasts below the panel title or to the bottom on phones.
4. **M3:** snap the phone pages to whole icon columns.
5. **M4:** add guards so context panels close quietly instead of showing an error.
6. **M1/M2 clean-up:** one area per task (shops, then bag, then social…), removing `!important` where the theme allows.
7. **Regression test:** turn the sweep script into `tools/ui_sweep.js`, run it at the 23 sizes, and fail the test on panels off-screen, clipped text or buttons under `--tap`.
8. **Then:** write DESIGN_SYSTEM.md, UI_IMPLEMENTATION_PLAN.md, RESPONSIVE_TEST_MATRIX.md and UI_QA_REPORT.md as each phase is done, with before/after screenshots.

**Status: NO-GO for "production-ready UI"** until H1 and H2 are fixed and the full size list has been run.
