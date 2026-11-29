#!/bin/sh
# Latest only: last N commits (files changed) + top NEWS entries. Usage: tools/recent.sh [N=5]
N=${1:-5}
git log -"$N" --format='%h %ad %s' --date=short --stat=100,20 | grep -v '^$'
L=$(grep -n "const NEWS" public/game.js | cut -d: -f1)
echo "--- NEWS (top) @ public/game.js:$L"
sed -n "$((L+1)),$((L+8))p" public/game.js | cut -c1-160
