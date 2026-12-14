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
| 8 | M1/M2: CSS clean-up | 🟡 round 1 done 14 Dec: `tools/css_dedupe.js` removed 722 declarations that could never win (same selector, same context, overridden later) and 103 empty rules, −24 KB, `!important` 3,982 → 3,758. Proof: the computed style of every element was compared before vs after (~12k elements, 2 sizes); only noise differed. Next rounds (merging colours, dropping `!important`) need a per-area screenshot check. |
| 9 | M5: test-only way past the anti-bot check | ✅ done 14 Dec (OK given): `play.js --uitest` sets `LT_UITEST=1` on its scratch server only. The server ignores it when `FLY_APP_NAME` is set or `NODE_ENV=production` (the Dockerfile sets it), so the live site never skips the check. |

## Risks
- **Bigger buttons make rows taller.** Long lists (bag, plant shop) now scroll a bit more.
- **The `--tapZ` value is measured when a menu opens.** If the text size is changed while a menu is open, it updates on the next redraw.
- **Notices at the bottom can sit over a bottom tab row for a few seconds.** Taps still go through them (`pointer-events:none`).
