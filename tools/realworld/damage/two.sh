#!/bin/bash
# two.sh "<lane 1 tests; ...>" "<lane 2 tests; ...>": two muted test browsers side by side, never more. Each test = script + arguments.
cd /Users/ananseclaw/staging/gfgp-damage-1223
export RW_URL=http://127.0.0.1:11471/
curl -s -o /dev/null http://127.0.0.1:11471/ || { ROOT=$PWD/gp-app nohup /usr/bin/python3 -u tools/preview_server.py 11471 127.0.0.1 >/tmp/ps.log 2>&1 & sleep 1; }
lane() { echo "$1" | tr ';' '\n' | while read -r -a a; do timeout ${T:-110} node "tools/${a[0]}.js" "${a[@]:1}" 2>&1 </dev/null | cut -c1-${W:-900}; done; }
lane "$1" > /tmp/lane1.log & A=$!
lane "$2" > /tmp/lane2.log & B=$!
wait $A $B
cat /tmp/lane1.log; echo ------; cat /tmp/lane2.log
