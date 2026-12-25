#!/bin/sh
# Jump map: list function/const defs (file:line name) matching a keyword. Usage: tools/map.sh <word>
grep -nE "^(async )?function |^(const|let) [A-Za-z_\$]+ ?= ?(\(|async|function|\{|\[)|^ *socket\.on\(|^ *app\.(get|post)\(" public/*.js server/index.js server/cmd_*.js \
 | grep -i -- "${1:-.}" | cut -c1-110
