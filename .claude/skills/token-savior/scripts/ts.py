"""Run one token-savior query. Usage: ts.py <method> [arg ...]  (e.g. find_symbol sendMsg)"""
import json, os, sys
from token_savior.project_indexer import ProjectIndexer
from token_savior.query_api import ProjectQueryEngine
root = os.environ.get("CLAUDE_PROJECT_DIR", os.getcwd())
q = ProjectQueryEngine(ProjectIndexer(root, max_file_size_bytes=4_000_000).index()).as_dict()
if len(sys.argv) < 2 or sys.argv[1] not in q:
    sys.exit("methods: " + " ".join(sorted(q)))
r = q[sys.argv[1]](*sys.argv[2:])
if isinstance(r, list) and r and "lines" in r[0]:  # compact: name line
    r = "\n".join(f"{x['name']} {x['lines'][0]}" for x in r)
print(r if isinstance(r, str) else json.dumps(r, ensure_ascii=False, indent=1))
