---
name: deploy
description: Prepare a safe release of the game to fly.io (app newlifetownth) and give the user the exact command. Use when the user says "deploy", "อัปเดตเว็บจริง", "ขึ้นเว็บ".
---

# Deploy checklist

`fly` is not installed in the cloud session. The user deploys from the phone: Fly dashboard → Deployments → Deploy, which builds GitHub `main`.
The user gave standing permission to push the working branch to `main` when they ask to deploy.

1. `git pull -q`; make sure everything is committed and pushed on the working branch.
2. Run /check (syntax + boot + page load) and `npm test` if server/money/save code changed. Stop on any failure.
3. Confirm the latest `NEWS` entry matches what's shipping, and that no player data files or secrets are in the diff (`git diff origin/main --stat`).
4. Note anything risky for live data (save-format change, storage change) and how it's migrated. Players are on the volume `/data` (STORAGE=file).
5. `git fetch origin main` then `git push origin <branch>:main` (fast-forward; if main has commits the branch lacks, merge them into the branch first, never force).
6. Reply in Thai, a few lines: main updated → open Fly in the phone → Deployments → Deploy; after it finishes check Logs for `loaded ... players`.
   If server code changed, mention a brief restart (players reconnect by themselves). Fallback on a computer: `git pull && fly deploy`.
