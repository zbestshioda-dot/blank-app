# All methods (`ts.py` with no args prints this list too)
find_symbol, get_function_source, get_class_source, get_functions, get_classes, get_imports,
get_lines <file> <start> <end>, search_codebase <regex>, list_files, get_structure_summary <file>,
get_project_summary, get_routes, get_env_usage <VAR>, get_feature_files <word>, get_entry_points,
get_dependencies / get_dependents / get_change_impact / get_call_chain / get_symbol_cluster.

## Limits in this repo (tested)
- Dependency graph methods (get_dependents, get_change_impact, call chain) find nothing for plain JS here → use `grep -n 'name('` instead.
- `find_symbol` preview is long; for just the body use `get_function_source`.
- Files over 4 MB are skipped (set in ts.py; game.js ≈ 1.6 MB is fine).
