#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
mode=${1:-install}
dir=tools/token
rtk=$dir/node_modules/.bin/rtk
deps() {
  (cd "$dir" && node -e "require('acorn');require('js-tiktoken')" 2>/dev/null)
}
if [[ $mode == install ]]; then
  if ! deps; then
    npm ci --prefix "$dir" --ignore-scripts --no-audit --no-fund
  fi
  if [[ $(uname -sm) == 'Linux x86_64' && ! -x $rtk ]]; then
    tmp=$(mktemp -d)
    trap 'rm -f "$tmp/rtk.tgz" "$tmp/rtk"; rmdir "$tmp"' EXIT
    curl --retry 3 -fsSL --max-time 90 https://github.com/rtk-ai/rtk/releases/download/v1.4.0/rtk-x86_64-unknown-linux-musl.tar.gz -o "$tmp/rtk.tgz"
    echo "de84bd34266d0bcf78b7a33c94e603611ad29df3eacf8cc24cec411466d141c9  $tmp/rtk.tgz" | sha256sum -c - --status
    tar xzf "$tmp/rtk.tgz" -C "$tmp" rtk
    install -Dm755 "$tmp/rtk" "$rtk"
  fi
fi
deps || { echo "Missing Acorn or js-tiktoken"; exit 1; }
node tools/function.cjs public/hud.js paintCardClock >/dev/null
test -s .agents/skills/token-saver/SKILL.md
test "$(printf 'Error X\nError X\n' | bash tools/brief-log.sh cat)" = '2x Error X'
if [[ $(uname -sm) == 'Linux x86_64' ]]; then
  "$rtk" --version
else
  echo "RTK skipped outside Linux x86_64"
fi
echo "Token tools OK"
if [[ $mode == --bench ]]; then
  node tools/function.cjs public/hud.js paintCardClock | node "$dir/benchmark.cjs"
fi
