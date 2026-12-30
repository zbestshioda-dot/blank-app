# LifeTown · island001–120
- ภาพวาด 120 ชุดจาก Agent Sprite Forge ปิดขายทั้งหมด ตัวสร้าง tools/island_collection.py ใช้ server/island.json ทดสอบ node server/island.test.js และ node tools/shopview.test.js ยังไม่ deploy

# NewLifeTown 2026-12-17 UTC
- Branch claude/gracious-goodall-9sn75v. Live = f777eca4e (17 Dec). Details: docs/CURRENT_STATUS.md (top section).
- Phase 0 done on the branch, not on main: deploy waits for npm test (fly-deploy.yml job `test`), ws 8.23.3 (audit 0), CLAUDE.md/AGENTS.md agree on commit rules.
- :has cleanup kept (owner): body.pnOn/dlgOn2/mgOn mirror #panel/#dlg/#mg open; bindPanel adds itDis/emSpr/hasBar/hasItem. Watch panels for missed styles.
- Next (owner picks): Phase 1 speed (drop the `:has(> #panelBody > .list > .qitem)` rules first, ~40% of rewards layout), Phase 2 economy (sinks, doctor bed 1,560 LC/min, office type 121), Phase 3 split index.js + save only changed players, Phase 4 bot coverage of 11 unopened menus, Android 9.3, two players 9.4.
- Not tested: real phones, two players over the internet, real payments. test:pay stays manual before money/save changes.
- Rules: short Thai replies; main only when owner says "ขึ้นเว็บ"; read-only rounds = no edits.

## Onboarding on 0b8949ec9 (release approved)
- Five goals via pier_l1, fish sale estimates/receipt, queued rewards and first job. See docs/CURRENT_STATUS.md.
- No economy or save migration. Recheck on physical phones before release.

## Audio on dd6d8281f (release approved)
- See docs/CURRENT_STATUS.md. Check device speakers and headphones before release.
