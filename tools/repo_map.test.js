'use strict';
// 🗺️ REPO_MAP.md (the map every person and AI reads first) names every file of server/ and public/, and none that is gone
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..'), rows = fs.readFileSync(path.join(R, 'REPO_MAP.md'), 'utf8').split('## 3.')[1].split('\n## 4.')[0].split('\n').filter(l => /^\| /.test(l)).map(l => l.split('|'));
let bad = 0;
for (const [dir, col] of [['server', 3], ['public', 4]]) {
  const named = rows.flatMap(r => (r[col] || '').match(/[\w.]+\.js/g) || []), real = fs.readdirSync(path.join(R, dir)).filter(f => f.endsWith('.js') && !f.endsWith('.test.js'));
  for (const f of real) if (!named.includes(f)) { bad++; console.log(`FAIL ${dir}/${f} is not in REPO_MAP.md: add it to the row of its system (part 3)`); }
  for (const f of named) if (!real.includes(f)) { bad++; console.log(`FAIL REPO_MAP.md names ${dir}/${f}, which does not exist`); }
  for (const f of new Set(named)) if (named.filter(x => x === f).length > 1) { bad++; console.log(`FAIL ${dir}/${f} stands in two rows of REPO_MAP.md`); }
}
{ const map = fs.readFileSync(path.join(R, 'REPO_MAP.md'), 'utf8').split('## 6.')[1] || '', named = new Set(map.match(/[\w-]+\.css/g)); named.delete('style.css'); const real = fs.readdirSync(path.join(R, 'public/css'));
  for (const f of real) if (!named.has(f)) { bad++; console.log(`FAIL public/css/${f} is not in REPO_MAP.md part 6`); } for (const f of named) if (!real.includes(f)) { bad++; console.log(`FAIL REPO_MAP.md part 6 names public/css/${f}, which does not exist`); } }
{ const n = fs.statSync(path.join(R, 'CLAUDE.md')).size; if (n > 14336) { bad++; console.log(`FAIL CLAUDE.md is ${n} bytes, 14 KB at most: move the detail to docs/SYSTEMS.md or docs/HOWTO.md`); } }   // read at the start of every session: short, or its rules get lost
if (bad) process.exit(1);
console.log('ok   REPO_MAP.md names every file of server/, public/ and public/css/');
