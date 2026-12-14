# Lifetown design system (as it is now)

These are the values the game already uses, read from `public/style.css` on 14 Dec. The look is warm pixel art: wood + gold frames on cream paper. **Add to these values; don't invent new ones.**

## Colours
| Token | Value | Use |
|---|---|---|
| `--ink` | #3E2C1E / #4a2f1c | main text |
| `--wood` · `--woodDk` · `--woodLt` | #7A5C3E · #4E3A28 · #B08A5E | frames, dark headings |
| `--gold` | #E2A93B / #f2c14e | gold trim, money |
| `--coral` · `--coralDk` | #C8693A · #8E4522 | close ✕, warnings |
| cream paper | #fff7e8 · #f6ead2 (`--k-cream`, `--k-cream2`) | panel background |
| good / buy button | olive green (theme picture) | main action |

**Rarity backgrounds** `--rb1`…`--rb5`: grey → green → blue → purple → gold. Every item slot, card and achievement uses these.

## Type
| Token | Font | Use |
|---|---|---|
| `--f-ui` | Kodchasan + Noto Sans Thai | buttons, labels |
| `--f-read` | Noto Sans Thai | long reading text |
| `--f-num` | Silkscreen | pixel numbers on the HUD |
| `--f-head` | Kodchasan | titles |

Panel text scale is `--ts` (⚙️ ขนาดตัวหนังสือ). The HUD keeps its own size.

## Size and spacing
| Token | Value | Notes |
|---|---|---|
| `--sp-1`…`--sp-6` | 4 · 8 · 12 · 16 · 24 · 32 px | added 14 Dec; use in new rules |
| `--tap` | 40 px on screen | smallest button inside a menu. Set by `bindPanel` through `--tapZ`, because menus are zoomed (`.sheet` zoom .76–.86, `--uikp`, `--ts`). |
| `--tapX` | 42 px | the close ✕ |

Card grids:
- `.looks.cmp` = picture + name + price, hold for details;
- `.list.shopg` = item shops, 3 per row.

## Pieces
- **Panel:** `#panel > .sheet`, with a ribbon title (`h2`), a round ✕ top right, and `#panelBody` that scrolls.
- **Buttons:** `B(label, msg, cls)`. `primary` = main, `good` = buy/confirm, `warn` = danger, `big` = full width.
- **Tabs:** `.tabs` (gold/green). Long rows scroll sideways and fade at the edge (`.hsL`/`.hsR`).
- **Item slot:** `.bslot rN` (bag/market). Hold shows `.bagTip`.
- **Notices:** `#notices`, centre of the screen. While a menu is open they move to the bottom, one at a time.
- **Layers:** the game canvas, then the HUD, then the panel, then notices/requests (`#reqTop` over panels), then the dialog, then the anti-bot overlay.

## Screen sizes
The main breakpoints in use:
- `max-width:860px`
- `max-height:520px` in landscape (phone held sideways)
- `max-width:600px` in portrait

Safe areas use `env(safe-area-inset-*)`.

## Rules for new UI
1. Use the tokens above. Don't add new hex colours or one-off spacing.
2. Inside `#panel` only. Don't change the HUD unless asked (HUD Phase 2 is approved).
3. Nothing under `--tap`. Check with `node tools/ui_sweep.js --sizes 390x844,844x390`.
4. Avoid new `!important`. If the theme forces one, scope it to `#panel`.
5. Every new Thai text gets English in `public/lang_en.js`.

## Known debt
- 3,982 `!important`, 1,143 hex colours and 53 font sizes.
- Clean up one area per task (see UI_IMPLEMENTATION_PLAN.md).
