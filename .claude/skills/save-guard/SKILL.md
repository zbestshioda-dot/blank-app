---
name: save-guard
description: Make sure an update never wipes or resets player progress (money, items, Life Book stamps, collections, houses…). Run on EVERY update/deploy of the game, and when the user asks "อัปเดตแล้วจะหายไหม", "ของหาย", "รีเซ็ต", "เซฟหาย", "ข้อมูลหาย".
---

# 🛡️ Save guard (player progress must survive every update)

Why things could vanish: the server saves only the fields named in `SAVE_KEYS` (`server/index.js`).
A field missing there is dropped at the next save. Code that sets a saved field to `{}`/`[]`/`0` on load also resets it.
Player data lives on the fly volume `/data`. A deploy never touches it; only code can.

## Every update (before commit / before pushing to main)
1. `node tools/savekeys.test.js` (also part of `npm test`). It must print `ok`.
   - `FAIL saved fields removed` → put the key back in `SAVE_KEYS`. Never delete a key players already have.
   - `FAIL new code blanks a saved field` → change it to keep old data (`a.x = a.x || {}`).
     Only a real, user-approved reset (e.g. a season) gets `// save-ok` on that line.
2. New saved field → add it to `SAVE_KEYS` (the test then records it in `tools/savekeys.json`; commit that file).
   Also send it to the player in the me-state if the page shows it.
3. Changed the *shape* of a saved field (number → object, array → object)? Read old saves too:
   handle the old shape on load, don't overwrite it. Add a case to the part's `server/<part>.test.js`.
4. Renamed a field → keep the old key in `SAVE_KEYS` and copy old → new on load.
5. Never run code that rewrites `/data/players.json` in bulk without a backup (`fly` snapshot / backup.yml).

## Tell the user (short Thai)
"เช็กเซฟแล้ว ✅ ไม่มีข้อมูลผู้เล่นหาย/รีเซ็ต" or what was fixed.
