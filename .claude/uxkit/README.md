# Design kit behind the web-design skills
From https://github.com/plugin87/ux-ui-agent-skills v3.1.1 (commit 615d3196, MIT, `LICENSE`), put in on 30 Dec 2026. Not part of the game: `.claude` never goes to the server.

- **Skills that use it** (`.claude/skills/`): a11y-audit apply-aesthetic brandkit critique data-dashboard design-code design-component design-doctrine design-qa design-review design-screen design-tokens figma-integration governance grill-me image-to-code migrate-design-system performance prototype redesign token-build ux-writing. Agent: `.claude/agents/design-critic.md`.
- **Left out on purpose:** the hooks (they block every edit of a page in this repo until it is measured), and gate / ship / observe / scaffold-project (they look after the kit itself or need the hooks).
- **Changed here:** paths (`../../../` → `../../uxkit/`), `scripts/_pw.mjs` (finds the machine's Playwright), `scripts/check_page.mjs <page.html>` = 8 checks of one page (in place of `accuracy_report.mjs`), axe-core 4.10.2 in `vendor/` (MPL-2.0).
- The 2,144 named design systems are fetched one at a time from GitHub: `node .claude/uxkit/scripts/library.mjs get stripe` (git-ignored).
- The game's own screens follow `docs/TASTE.md` and skill `game-ui-ux`; those win over this kit.
