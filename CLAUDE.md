# Notes for Claude

The town is **Lifetown**, Thai name **ชีวิตนี้เลือกได้** (use these names in anything players read).

**Every reply: short Thai, key point only (skill `short-reply`).**

- Every time you ship an update to the game, add a short Thai summary entry at the top of `NEWS` in `public/game.js`
  (new `v` id + date + one line per change, biggest first: the update pop-up shows only the top 3). Players see it once after the update, and under ⚙️ → 🆕 อัปเดต.
  The `v` id must be NEW (never reused anywhere in NEWS, or the pop-up never shows): check with `node tools/news.test.js`.
- **English mode (user-set 5 Dec):** players can switch ไทย/English (login page button, ⚙️ → 🌐). Keep writing new text in Thai; then run
  `node tools/lang_missing.js` and add English for every new text it lists to `public/lang_en.js` (Thai → English; short UI text can go in `EN` in `public/lang.js`),
  so it prints `ok`. Texts with values glued in (`${...}`) are listed as templates: key `"ได้ {} LC"` → English `"Got {0} LC"` ({0} {1}… = the values in order). NEWS lines stay Thai.
- Art: follow `.claude/ART_STYLE.md` (sheet layouts, frame sizes, how to clean AI pictures, prompt skeleton).
- Play-test in a real browser: `node tools/play.js --set career=police,virtue=1000 --out shot.png` (`--meta file.json` merges town data such as `{"gangs":[…]}`, "LOGIN" = test account) (the game ignores synthetic clicks: use `--click "css|css"` for real taps, `--hold "ArrowRight:1500" --shots 6` to walk and grab frames, `--js` to open a panel via `__lt.openPanel`) (scratch data dir, test account,
  clears the anti-bot check + tutorial with trusted clicks, prints page/server errors). Add `--phone` for a phone screen.
- Explorer bots (bug hunt, no AI, scratch town): `node tools/explore.js --min 5 --out <scratchpad>/ex` → read only `<out>/report.md` (errors, stuck, empty menus, dead buttons, spill, jank + one screenshot each). Jank is noisy here (4 browsers on a shared CPU).
- Character sprites: the game loads `public/assets/pchar/<sheet>.webp` (one per outfit). After any change to `pchar.webp` (add_fashion.py, dye_masks.py, …) run `python3 tools/split_pchar.py` and bump `CH_V` in `public/game.js`.
- Room interiors are laid out in slots in declaration order; buildings added later use `late` (1, 2, …) so existing rooms keep their place.

## Code structure rules (user-set)
- **Split `server/index.js` gradually.** Whenever a task changes a part of it, move that part into its own `server/<part>.js`
  (rules as plain functions, pass in what they need) with `server/<part>.test.js`; index.js keeps only the glue (toasts, sends, saving).
  One part per task, never a big rewrite. Done so far: `safety.js` (word filter, block, report), `furnrot.js` (turning furniture), `review.js` (admin reviews, vote 1–4), `misboost.js` (tap to speed up a mission work step), `gymbeat.js` (gym taps on the beat), `keeper.js` (football NPC goalkeepers), `haunt.js` (haunted house rules), `crime.js` (crooks: red name, fines, refunds, police rubbish quest), `refund.js` (admin refund of outfit/pet bought by mistake), `hop.js` (ride pillion with no asking, driver flings passengers off), `loginhelp.js` (🆘 can't get in / forgot PIN form on the login page → bug list)., `vip.js` (VIP tiers from total paid, renewal reminder + bonus), `money.js` (pay: whole-number check), `fly.js` (admin 🔥 flying), `bots.js` (AI players: names, lines, replies, energy/xp, what others see), `lk.js` (🏮 Loy Krathong: rewards, float together), `rbattle.js` (🛵 rider battle turns), `wauc.js` (🔨 warehouse auction lots + winner), `kitchen.js` (🍳 cooking battle stations + timers), `district.js` (🗺️ gang districts: influence, nightly holders), `ghq.js` (🏠 gang HQ on the map: where it may stand), `docfee.js` (🩺 hospital bed: doctor offers a fee, patient accepts first), `wwride.js` (🐺 werewolf night: nobody in the hunt rides), `mayorperk.js` (🏛️ elected mayor's limousine lent for the term)., `lbook.js` (📖 Life Book: what counts per section, 💎 for a full section), `gstyle.js` (🎨 gang HQ floor/wallpaper), `gdisband.js` (💥 disband: bank back to members by donations, 30-day copy), `jobxp.js` (📈 job level curve, office ladder speed, mission XP), `mayor.js` (🏛️ election: reputation, winner, who may run), `stocks.js` (📈 trade fees/tax + price model candles), `sherlock.js` (🔍 detective look: suspect traces, no-CCTV bonus), `shadow.js` (🔐 Shadow letters: per-player cipher case, mind palace judge), `culprit.js` (🕵️ ใครคือคนร้าย: roles, clues, vote, winner, prizes).
- Tests: `npm test` runs every `server/*.test.js` + `tools/*.test.js` (`server/pay.test.js` boots the real server against a fake Slip2Go, ~1.5 min).
  Run it before pushing anything that touches money, saves or a moved part.
- **Never wipe or reset player progress (user-set 9 Dec):** every update runs skill `save-guard` / `node tools/savekeys.test.js` (in `npm test`).
- **Hide / merge systems only from numbers**, never by guess: God mode → 📊 วัดผล → 🧭 (🔻 = under 5% of the week's players, 💤 = nobody in 7 days).
  Hiding a button/app must never strand a screen: `node tools/reach.test.js` (in `npm test`) fails if a hidden app or phone tab has no other way in.

## How to work with this user (save tokens, keep quality)
- Reply in short, plain Thai: the answer first, then at most 3–5 bullets. No jargon; if a command is needed, give it in one block with one line saying what it does.
- Don't ask before small, obvious fixes: just do them, test, commit, push, then report in a few lines.
- Read code narrowly: `grep -n` for the spot, then `sed -n` a small range. Never read all of `public/game.js` or `server/index.js` (thousands of lines).
- The user uploads files through the GitHub web page: `git pull` first every session.
- Before saying something is missing, check the code and `NEWS` — it may already be done.
- Live site is fly.io app `newlifetownth`. **Every push to `main` deploys itself** (GitHub Action `.github/workflows/fly-deploy.yml`, ~2 min;
  check the run with the GitHub MCP `actions_list`). Work on the session branch; when the work is checked (and tests pass where needed),
  **do NOT push to `main` until the user says so (user-set 1 Dec)**; when told, push fast-forward only, never force, and confirm the run succeeded. The Fly dashboard has no deploy button.
  Player data lives on the fly volume `data` at `/data` (STORAGE=file; 1,420 players imported from the old Neon Postgres on 29 Nov; fly snapshots it daily).
  Off-site: `.github/workflows/backup.yml` keeps a daily encrypted copy (key = FLY_API_TOKEN secret) as an Actions artifact for 30 days; `restore-drill.yml` (weekly + by hand) proves the newest one decrypts and holds the whole town. The repo is public: never commit player data or print it in Action logs.
- Model hint: at the start of a task, if it clearly fits a cheaper or stronger model, say so in one Thai line
  (Haiku = text/number tweaks; Sonnet = normal updates; Opus = big client+server features, lag, hard bugs, player data; Fable = only when Opus got stuck).
- Skills are chosen automatically: the user will just describe the job in Thai, never type `/...`. Pick the matching skill yourself
  (แก้บัค/แก้บั๊ก/ดูบัค → bugs (pull the live bug reports and fix them all); แก้/เพิ่ม/ปรับ → update; บั๊ก/กระตุก/ค้าง → fix; ชุดใหม่ → outfit; sprite/สไปรท์/sheet ใหม่/หนักเครื่อง → sprite; สมดุล/บาลานซ์/เลเวลเร็วช้า → balance; ตรวจ → check; รีวิว → review; ขึ้นเว็บ/deploy → deploy; คิดไอเดีย/ควรเพิ่มอะไร → idea; ออกแบบระบบ/GDD → game-design-doc; แผนที่/ห้อง/ด่าน → level-design; เพลย์เทส/ลองเล่น → game-playtest-review; เนื้อเรื่อง/บทพูด → story-writer; เสียง/เอฟเฟกต์ → sound-fx; โค้ดวาดภาพ → game-code-conventions; หน้าตา UI → frontend-design; ชุด UI/HUD zip ใหม่ → hud-kit)
  and mention which one you used in a few words.
- After code changes, verify without the browser: syntax check + `node tools/news.test.js` (+ `npm test` when money/saves/moved part). **Skip the browser playtest/screenshot on normal updates** (slow, and `openPanel` doesn't render in `tools/play.js`). Only playtest in a real browser for big UI work or image/visual bugs — and only when asked.

## Global rules (user-set)
- Output: strict caveman mode (anthropic-skills:caveman) — ultra-terse, zero fluff. Thai replies stay short.
- Coding: strict ponytail mode (anthropic-skills:ponytail) — minimal diffs, no bloat.
- Auto-invoke other skills (karpathy-guidelines, humanizer, impeccable, find-skills, last30days) when task fits.
- Save tokens: delegate simple/search work to smaller models (Haiku/Sonnet subagents); compress context, keep quality.
- Usage check: `npx ccusage@latest`.

## FluctlightDB (project memory)

This monorepo uses FluctlightDB (`blank-app`) for durable agent memory:

- Hub: `.fluctlight/project/` (shared decisions + handoffs)
- Spokes: `.fluctlight/agents/{cursor,claude,codex}/`

Use `from fluctlightdb import connect_project` and call `session_context()`, `recall()`, `remember()`, and `handoff()` when switching agents or resuming work. See `.claude/skills/fluctlight-memory/SKILL.md`.

## Global rules (user-set)
- All replies: caveman mode, ultra-terse, zero fluff (skill `anthropic-skills:caveman`, level ultra). Still Thai.
- Coding: ponytail mode, minimal diffs, no bloat (skill `anthropic-skills:ponytail`).
- Other skills: auto-invoke when task fits.
- Tokens: send grep/search/simple edits to cheaper subagents (Explore / model haiku or sonnet); keep context small.
- Token skills, use auto: `save-tokens` (always first), `jump` (code tasks: tools/recent.sh, tools/map.sh), caveman, ponytail (+ audit/debt/gain/review), strategic-compact (long sessions), karpathy-guidelines (coding).
