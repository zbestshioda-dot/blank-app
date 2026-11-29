---
name: token-savior
description: Find a function/symbol in the big files (server/index.js, public/game.js) without reading them — exact source of one function, list of functions in a file, text search. Use when grep -n gives too many hits or you need a whole function body.
---
# token-savior (on demand, no MCP)

Run one query (index built fresh each call, ~1.5 s, nothing cached):
```bash
uvx -q --from token-savior==1.0.0 python .claude/skills/token-savior/scripts/ts.py <method> [args]
```
Most used:
- `find_symbol <name>` → file + line (+ ~20-line preview)
- `get_function_source <name>` → only that function
- `get_functions <file>` → names + lines in one file

Other methods / limits: read `references/methods.md` only if the three above don't fit.
