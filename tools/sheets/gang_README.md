# Gang HQ interior + garden (next step, not built yet)

User's spec (7 Dec):
- The gang HQ on the map (`server/ghq.js`, built) gets an inside like a player house: an indoor room + a garden.
- Decor is bought **only from the gang bank** (inside the gang), placed like house furniture.
- Art: `gang_interior/` (36 indoor pieces) and `gang_garden/` (36 garden pieces), 256x256 transparent PNGs each,
  names + sizes in each `manifest.json`. Garden pieces can only be bought for the gang garden.

Plan (from a survey of the house system):
- Rooms: add ~12 gang rooms below the house rooms (`bigSlot` ≥ 114 → raise `H` in `server/data.js`, nothing old moves),
  + 12 gang yards like `YARDS` (data.js ~L870). Entry = the HQ door on the town map → its room.
- Furniture: new FURNITURE entries (`cat: 'gang'` / `'ggarden'`), sprites into the atlas with a small script modelled on
  `tools/add_sheet_furn.py` (tile 48 px), then `node tools/build_snow_atlas.js` + `python3 tools/build_half_atlas.py` + bump atlas `?v=`.
- Store placed pieces on the gang (`g.furn`, `g.fpos`), not on accounts; boss/vice may place (`hplace`-like op), checks beside `inOwnHome`.
- Client: reuse `layoutFurniture` / `startPlace` / `placeMode` in public/game.js with a gang branch; send gang rooms in the world sync (index.js ~L6977).
- Risk: player houses (1,420 players). Keep house code paths unchanged; run `npm test` + a browser check of a normal house.
