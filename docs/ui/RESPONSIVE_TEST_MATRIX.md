# Responsive test matrix

Run: `node tools/ui_sweep.js`, 14 Dec 2026, Chromium (Playwright). Phone sizes use phone emulation. **No real phones.**

| Size | Menus | Off screen | Sideways scroll | Clipped text | Buttons < 34 px | Render errors | Result |
|---|---|---|---|---|---|---|---|
| 320x568 | 121 | 0 | 0 | 0 | 0 | 0 | ✔ PASS |
| 360x640 | 121 | 0 | 0 | 0 | 0 | 0 | ✔ PASS |
| 360x800 | 121 | 0 | 0 | 0 | 0 | 0 | ✔ PASS |
| 375x667 | 121 | 0 | 0 | 0 | 0 | 0 | ✔ PASS |
| 390x844 | 121 | 0 | 0 | 0 | 0 | 0 | ✔ PASS |
| 393x852 | 121 | 0 | 0 | 0 | 0 | 0 | ✔ PASS |
| 412x915 | 121 | 0 | 0 | 0 | 0 | 0 | ✔ PASS |
| 430x932 | 121 | 0 | 0 | 0 | 0 | 0 | ✔ PASS |
| 568x320 | 121 | 0 | 0 | 0 | 0 | 0 | ✔ PASS |
| 640x360 | 121 | 0 | 0 | 0 | 0 | 0 | ✔ PASS |
| 800x360 | 121 | 0 | 0 | 0 | 0 | 0 | ✔ PASS |
| 844x390 | 121 | 0 | 0 | 0 | 0 | 0 | ✔ PASS |
| 915x412 | 121 | 0 | 0 | 0 | 0 | 0 | ✔ PASS |
| 932x430 | 121 | 0 | 0 | 0 | 0 | 0 | ✔ PASS |
| 1280x720 | 121 | 0 | 0 | 0 | 0 | 0 | ✔ PASS |
| 768x1024 | 121 | 0 | 0 | 0 | 0 | 0 | ✔ PASS |
| 1024x768 | 121 | 0 | 0 | 0 | 0 | 0 | ✔ PASS |
| 820x1180 | 121 | 0 | 0 | 0 | 0 | 0 | ✔ PASS |
| 1180x820 | 121 | 0 | 0 | 0 | 0 | 0 | ✔ PASS |
| 1366x768 | 121 | 0 | 0 | 0 | 0 | 0 | ✔ PASS |
| 1440x900 | 121 | 0 | 0 | 0 | 0 | 0 | ✔ PASS |
| 1920x1080 | 121 | 0 | 0 | 0 | 0 | 0 | ✔ PASS |
| 2560x1440 | 121 | 0 | 0 | 0 | 0 | 0 | ✔ PASS |

## NOT TESTED
- iOS Safari/WebKit, Firefox, real Android/iPhone devices.
- Device pixel ratios other than the emulated ones; live rotation while a menu is open; on-screen keyboard over inputs.
- 16 menus that need a spot in town (`PANEL_CTX`): they now close quietly when opened without one.
- Sub-tabs other than each menu's first tab, English mode, admin/God screens, login/create/loading screens.
