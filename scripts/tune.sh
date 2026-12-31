#!/bin/bash
# Tune all eight regions, four at a time, and write src/content/moves.json. Usage: scripts/tune.sh [games]
set -e
cd "$(dirname "$0")/.."
t=$(mktemp -d)
for r in 1 2 3 4 5 6 7 8; do echo "$r"; done | xargs -P 4 -I{} sh -c "bun scripts/tune.ts {} ${1:-40} $t/{}.json > $t/{}.log 2>&1"
cat "$t"/*.log
bun -e "const fs=require('fs');const o={};for(const r of [1,2,3,4,5,6,7,8])Object.assign(o,JSON.parse(fs.readFileSync('$t/'+r+'.json')));fs.writeFileSync('src/content/moves.json','{\n'+Object.entries(o).map(([k,v])=>'  '+JSON.stringify(k)+': '+JSON.stringify(v)).join(',\n')+'\n}\n')"
rm -r "$t"
