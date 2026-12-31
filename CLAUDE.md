# Notes for Claude

The short rules, read every session. Details live elsewhere: open only what the task needs.

| Need | Where |
|---|---|
| What the user likes and never wants (**read before any idea, design, window or picture**) | `docs/TASTE.md` |
| **Work the user kept for later** ("ทำงานที่เก็บไว้", "ทำที่จดไว้", or a new chat that only says "ทำต่อ"): start the top free one, no questions; "เก็บไว้ก่อน" = add a row | `docs/WAITING.md` |
| Which file belongs to which system | `REPO_MAP.md` (`grep -n`) |
| The rules of one system | `grep -n "<file or word>" docs/SYSTEMS.md` **before changing it** |
| Browser checks, pictures and icons, code structure, saving, release, which skill | `docs/HOWTO.md` (one section) |
| Art: camera, sizes, cleaning, prompts | `.claude/ART_STYLE.md` |

**Keep this file short (user-set 28 Dec):** a note about one system goes to `docs/SYSTEMS.md`, a how-to to `docs/HOWTO.md`, a like / dislike of the user to `docs/TASTE.md` at once, with its reason. `tools/repo_map.test.js` fails when this file grows past 14 KB.

## Which game
- The town is **Lifetown**, Thai name **ชีวิตนี้ปั้นได้** (use these names in anything players read).
- **Four games in this repo: ask yourself first which one is meant.** Never share code or saves between them.
  1. **Lifetown**, live = `server/` + `public/`, all of this file. Anything not named below = this one.
  2. **LifeTown Origins ตำนานบ้านไทรทอง**, being designed = only `origins/` (`origins/README.md`, `origins/docs/GDD.md`; `done.js --game origins`). Words: "เกมใหม่ / Origins / บ้านไทรทอง / เกมล่าง". Stays "เร็วๆ นี้" until the user says so.
  3. **บางระจัน ไฟหลังจอหนัง**, click only, trial at `/bangrachan/`, no banner since 30 Dec (its place went to Last life; page, code and saves stay) = only `bangrachan/` (`bangrachan/README.md`; served by `server/bangrachan.js`, numbers in God → 📊 → บางระจัน). Words: "บางระจัน / เกมคลิก / เกมที่ 3".
  4. **Last life** (before: เมืองเงียบ), zombie survival, live 30 Dec at `/ngiap/town.html`, played alone = only `ngiap/` (`ngiap/README.md`, `ngiap/docs/GDD.md`; served by `server/ngiap.js`). With friends = test machine only (needs its own server). **Its updates are told only inside it** (user-set 30 Dec): `ngiap/public/js/town/news.js` (no emoji, no spoilers) + `done.js --game lastlife`, never `public/news.js`. Words: "Last life / ซอมบี้ / เอาชีวิตรอด / เกมที่ 4".
- **Not a game:** `rerkdee/` = **ฤกษ์ดี**, the user's fortune-telling website, live at `/rerkdee/` of the game's site (`server/rerkdee.js`, `rerkdee/README.md`). Words: "เว็บดูดวง / ฤกษ์ดี".
  The banners on the login page = `#lgPick` + `public/gamepick.js` (the Last life one: `ngiap/tools/bake_banner.js`).

## Talking with the user
- **Every reply: short, plain Thai, the answer first, at most 3–5 bullets.** No jargon. A command = one block + one line saying what it does.
- Small, obvious fixes they asked for: just do them, test, commit, push to the session branch, report in a few lines. "ตรวจอย่างเดียว" = no edits, commits or pushes at all. Same rule in `AGENTS.md`.
- They describe the job in Thai and never type `/...`: pick the skill yourself (list = last part of `docs/HOWTO.md`; "แก้บัค" = `bugs`) and name it in a few words.
- If a task clearly fits a cheaper or stronger model, say so in one Thai line (Haiku = text / numbers; Sonnet = normal updates; Opus = big client + server features, lag, hard bugs, player data; Fable = only when Opus got stuck).
- Before saying something is missing, check the code and `NEWS`: it may already be done.

## Never
- **Never push to `main` until the user says so (= live, deploys itself).** Fast-forward only, never force; then confirm the Action run succeeded. How: `docs/HOWTO.md` → Release.
- **Never wipe or reset player progress:** every update runs skill `save-guard` / `node tools/savekeys.test.js`.
- The repo is public: never commit player data, reports or secrets, never print them in Action logs.
- **Hide / merge systems only from numbers**, never by guess: God mode → 📊 วัดผล → การเล่น → ระบบที่คนใช้น้อย (under 5% of the week's players after 7 days counted; "คัดลอกตัวเลข" = all of it as text for the chat). Hiding a button / app must never strand a screen: `node tools/reach.test.js`.

## Every update
1. The user uploads files through the GitHub web page: `git pull` first every session.
2. Find the spot: `tools/map.sh <word>` (functions + the rules of that system), then `sed -n` a small range. Never read all of `public/game.js` or `server/index.js`.
3. Smallest change that works. Whenever a task changes a part of `server/index.js` or `public/game.js`, move that part to its own file (one part per task, never a big rewrite; `docs/HOWTO.md` → Code structure). A new file goes into the table of `REPO_MAP.md` (part 3; css = part 6).
4. **NEWS:** a short Thai entry at the top of `NEWS` in `public/news.js`: a NEW `v` id (never reused) + date + one line per change, biggest first (the pop-up shows only the top 3). Something to do or see = a "ลองเลย" button: `go: ['s:capsule', '', 'w:guests']` beside `items`, one word a line in order (`t:` stamp of the town book, `s:` station, `w:` window, `p:x,y` place; `goTo` in public/tour.js). A new thing in town also goes into `STAMPS` or `MORE` of `server/tour.js`, so the card "วันนี้ลองอันนี้" invites everybody. Check: `node tools/news.test.js`.
5. **English:** write in Thai, then `node tools/lang_missing.js` until it prints `ok`: every text it lists goes into `public/lang_en.js` (Thai → English; short UI text can go in `EN` in `public/lang.js`). Texts with values are templates: `"ได้ {} LC"` → `"Got {0} LC"` ({0} {1}… = the values in order). NEWS and admin texts stay Thai.
6. **No emoji on screen:** a new emoji needs its picture (`docs/HOWTO.md` → Pictures; `tools/emoji.test.js`).
7. **Every new picture, without being asked: skill `pixel-art`** (same pixel size and colours as its neighbours; `tools/pixel_set.py check` = ok; user-set 30 Dec). **Outfit, character, pet, thing:** every step of `docs/design/new_picture.md` without being asked, sitting / sleeping poses, shut eyes and tool poses too (`tools/ownshut.test.js`). Buildings on the map: [มุมสูง 3/4 top-down หน้าตรงแบบชุดวัด](.claude/ART_STYLE.md) ไม่หมุนเฉียงซ้ายขวา ใช้มุมเดียวกันทุกฤดู.
8. Check without the browser: syntax + `node tools/news.test.js`; `npm test` (all, four at once) before pushing anything that touches money, saves or a moved part. **No browser playtest on normal updates**: only for big UI work or picture bugs, or when asked.
9. **Work finished = write the update, before the last commit, without being asked:** `node tools/done.js --by claude "what was done, Thai" "what comes next"` (`--live` once it is on the real site); `tools/done.test.js` fails when the newest NEWS id is not written there.
10. Commit and push to the session branch.

## Saving tokens (user-set)
- Replies ultra-terse Thai (caveman), code minimal diffs (ponytail). Open a skill only when the task needs it; no screenshots unless asked; `/clear` between unrelated tasks.
