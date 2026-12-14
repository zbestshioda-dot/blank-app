# UI QA report: 14 Dec 2026

## Numbers
- **Menus found:** 137 kinds in `renderPanel`.
- **Checked automatically at 23 sizes:** 121.
- **Skipped:** 16 that need a spot in town. They now close quietly instead of erroring.
- **Fixed:** 2 High (H1 tap size, H2 notices over menus), 1 Medium (M4 render errors), 1 Low (L1 scroll hint).
- **False alarm:** 1 (M3).
- **Sweep:** `node tools/ui_sweep.js` → **all 23 sizes passed** (0 problems).

## Evidence
- Browser DOM measurements: buy buttons were 17–18 px tall, now ≥40 px on screen; the close ✕ was 26 px, now 42 px.
- Screenshots before/after (scratchpad, not in the repo):
  - before: `s320_career.png`, `small.js` numbers;
  - after: `a_career.png`, `a_furnshop.png`, `a_settings.png`.

## Files changed
- `public/style.css`: tap size, notices, edge fade, spacing tokens.
- `public/panels.js`: `--tapZ`, `PANEL_CTX` guard, edge fade.
- `public/news.js`
- `tools/ui_sweep.js`, `tools/ui_sweep_page.js`
- `docs/ui/*`

## Still open
| # | Level | What |
|---|---|---|
| M1/M2 | Medium | CSS debt (3,982 `!important`, 1,143 colours). Clean up one area per task. |
| M5 | Medium | The anti-bot check stops long automated runs. Fixing it touches anti-cheat, so it needs your OK. |

## NOT TESTED
- Real phones, iOS Safari, Firefox.
- Every sub-tab and state (empty/full bag, long names, English mode, admin).
- Keyboard, back button, slow network/reconnect, rotation while open.
- Listener leaks.

## GO / NO-GO
**GO on the website for this batch:**
- the 2 High problems are fixed;
- the sweep is clean at all 23 sizes in emulation;
- `npm test` passes.

**Not "perfect":** the CSS debt and the NOT TESTED list above remain. A real-phone check by you is advised after the deploy.
