#!/usr/bin/env bash
# Run a noninteractive check, retaining its exit status and a bounded summary.
set -o pipefail
if (( $# == 0 )); then echo "usage: bash tools/brief-log.sh command [args...]" >&2; exit 2; fi
"$@" 2>&1 | awk '
{
  tail[NR % 10] = $0
  if (tolower($0) !~ /error|exception|fail|panic|fatal|not ok|assertion|✖/) next
  if ($0 in hits) { hits[$0]++; next }
  if (n >= 29) { skipped++; next }
  lines[++n] = $0
  hits[$0] = 1
}
END {
  if (!n) for (i = (NR > 10 ? NR-9 : 1); i <= NR; i++) print substr(tail[i % 10],1,300)
  for (i=1; i<=n; i++) print hits[lines[i]] "x " substr(lines[i],1,300)
  if (skipped) print skipped " additional matching lines omitted"
}'
