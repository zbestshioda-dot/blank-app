---
name: deploy
description: Prepare a safe release of the game to fly.io (app newlifetownth) and give the user the exact command. Use when the user says "deploy", "อัปเดตเว็บจริง", "ขึ้นเว็บ".
---

# Deploy checklist

`fly` is not installed in the cloud session. Every push to `main` deploys by itself (GitHub Action fly-deploy.yml); the Fly dashboard has no deploy button.
The user gave standing permission to push the working branch to `main` when they ask to deploy.

2. Run /check (syntax + boot + page load) and `npm test` if server/money/save code changed. Always run skill `save-guard` (`node tools/savekeys.test.js`): no saved field removed or reset. Stop on any failure.
2. Run /check (syntax + boot + page load) and `npm test` if server/money/save code changed. Stop on any failure.
3. Confirm the latest `NEWS` entry matches what's shipping, and that no player data files or secrets are in the diff (`git diff origin/main --stat`).
4. Note anything risky for live data (save-format change, storage change) and how it's migrated. Players are on the volume `/data` (STORAGE=file).
5. `git fetch origin main` then `git push origin <branch>:main` (fast-forward; if main has commits the branch lacks, merge them into the branch first, never force).
6. Check the Action run succeeded (GitHub MCP `actions_list` → list_workflow_runs); on failure read the job log and fix. Reply in Thai, a few lines: it is live.
   If server code changed, mention a brief restart (players reconnect by themselves). Fallback on a computer: `git pull && fly deploy`.
