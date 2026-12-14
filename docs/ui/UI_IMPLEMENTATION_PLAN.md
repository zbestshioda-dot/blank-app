# UI implementation plan

Small steps, one commit each, with the sweep run after each one.

| Step | What | Status |
|---|---|---|
| 1 | Shared tokens `--sp-1..6`, `--tap`, `--tapX` | ✅ done 14 Dec |
| 2 | H1: menu buttons ≥40 px on screen, close ✕ ≥42 px (menus only, HUD untouched) | ✅ done 14 Dec |
| 3 | H2: notices move to the bottom, one at a time, while a menu is open | ✅ done 14 Dec |
| 4 | M3: phone app pages "cut icons" | ✅ checked: false alarm. Those apps sit on other swipe pages; a direct check found no icon cut at the edge. |
| 5 | M4: menus tied to a spot close quietly if the spot is gone (`PANEL_CTX` in `panels.js`) | ✅ done 14 Dec |
| 6 | L1: sideways tab rows fade at the edge that has more | ✅ done 14 Dec |
| 7 | `tools/ui_sweep.js`: every menu × 23 sizes, fails on off-screen / clipped / small buttons / render errors | ✅ done 14 Dec |
| 8 | M1/M2: CSS clean-up, one area per task (shops → bag → phone → social → settings → admin) | ⏳ ongoing: needs a before/after screenshot per area |
| 9 | M5: a test-only way past the anti-bot check for long automated runs | ⏸ not done: it touches anti-cheat, so it needs your OK |

## Risks
- **Bigger buttons make rows taller.** Long lists (bag, plant shop) now scroll a bit more.
- **The `--tapZ` value is measured when a menu opens.** If the text size is changed while a menu is open, it updates on the next redraw.
- **Notices at the bottom can sit over a bottom tab row for a few seconds.** Taps still go through them (`pointer-events:none`).
