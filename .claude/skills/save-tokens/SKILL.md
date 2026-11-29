---
name: save-tokens
description: Max token saving for every task in this repo. Use always, at task start, before reading code or replying.
---
# save-tokens

## Read
- `jump` skill first (tools/map.sh), then `grep -n`, then `sed -n A,Bp` ≤60 lines. Never cat big files (game.js, server/index.js).
- Never re-read a file already in context or just edited.
- Broad search (>3 greps) → Explore subagent, model haiku; take only its conclusion.
- Pipe noisy output: `| tail -20`, `| head -30`, `-q` flags, `--jq`.

## Model
- Text/number tweak → haiku. Normal update → sonnet. Big feature / hard bug → opus.
- Delegate mechanical edits, searches, checks to haiku/sonnet subagents.

## Work
- Smallest diff that works (ponytail). No refactors, no extras, no comments unless needed.
- Batch independent tool calls in one turn.
- One test run; rerun only the failing part.
- Long session → strategic-compact skill, then `/compact` keep: goal, files touched, open issues.
- Coding → karpathy-guidelines + ponytail. Load deferred tools only when needed.

## Reply
- Caveman ultra, Thai. Answer first, ≤3 bullets. No recap of what tools showed.
- No plans/options narration; just do, then report.
