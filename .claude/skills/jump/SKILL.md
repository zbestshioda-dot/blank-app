---
name: jump
description: Go straight to the code spot without reading files. Use first on any code task in this repo, before grep or Read.
---
# jump
0. Need context on recent work? `tools/recent.sh [N]` → last N commits + top NEWS only. Never scan old history.
1. `tools/map.sh <keyword>` → `file:line name` of matching functions/consts/socket handlers/routes (Thai task → guess English word: bank, job, shop, house, pet…).
2. `sed -n L,L+40p file` around the hit. Need more → widen only that range.
3. Not found → one `grep -n "<word>" public/game.js server/index.js | head -20`.
4. Edit. Never read a whole file. Never re-read what is in context.
