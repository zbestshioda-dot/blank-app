---
name: game-code-conventions
description: House coding + rendering rules for เมืองชีวิตนี้เลือกได้ (canvas 2D drawing, tiles/camera, sprites/atlas, effects, client-server split, save fields, perf on phones). Read before writing new draw code, a new entity, an effect, or any client+server feature.
---

# Code + rendering conventions

## Structure
- Server is the truth: rules/money/items in `server/<part>.js` as plain functions + `server/<part>.test.js`; `server/index.js` only glue (toast, send, save). Move one touched part out per task.
- Client `public/game.js` = drawing + UI only; never trust it for money/items.
- New save field: give a default when missing (old players), never delete/rename existing fields.

## Rendering (canvas 2D)
- Main loop: `frame(t)` (game.js) → one `requestAnimationFrame`. Don't add another loop or `setInterval` for drawing.
- World units are tiles; pixels = tiles × `TS` (whole pixels). Screen pos = world×TS − `camera()`.x/y.
- Draw helpers named `drawXxx(e, X, Y, t)` (X,Y = screen px, t = time ms). Animate from `t`, not from counters.
- `imageSmoothingEnabled = false`, round coordinates (no blurry pixel art / tile seams). Respect `DPR`.
- Sprites: from atlases (`public/assets/*.webp` + `.json`); character sheets `assets/pchar/` (run `tools/split_pchar.py`, bump `CH_V`). Art per `.claude/ART_STYLE.md`.
- Cache expensive composites into an offscreen canvas once (see `charLayer`), never `getImageData` per frame.
- Cull off-screen things before drawing; no allocations (new arrays/objects/strings) inside per-entity draw code when avoidable.
- Effects/sounds: `FX.play('name')`, `FX.burst/ring/float/sparkle` (public/fx.js). New sound → skill `sound-fx`.

## Phone perf
- Target smooth on mid Android: test `node tools/play.js --phone`; if adding many entities, cap count or LOD far ones.
- Text in Thai, UI touch targets ≥ 40px.

## Before done
`node --check` edited files, `npm test` if money/save/moved part, skill `check`.
