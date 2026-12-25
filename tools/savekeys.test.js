// 🛡️ save guard: every field players had saved must stay in SAVE_KEYS (server/index.js), or the next save wipes it.
// tools/savekeys.json = every key ever saved. A key gone from SAVE_KEYS fails; new keys are added to the list.
// Also fails on new lines that blank a whole saved field (a.<key> = {} / [] / 0 / null, delete a.<key>) unless marked `// save-ok`.
const fs = require('fs'), path = require('path'), { execSync } = require('child_process');
const src = require('./server_src').src();
const m = src.match(/const SAVE_KEYS = \[([\s\S]*?)\];/); if (!m) { console.error('FAIL SAVE_KEYS not found'); process.exit(1); }
const keys = [...m[1].matchAll(/'([^']+)'/g)].map(x => x[1]), F = path.join(__dirname, 'savekeys.json');
const base = fs.existsSync(F) ? JSON.parse(fs.readFileSync(F, 'utf8')) : [];
const gone = base.filter(k => !keys.includes(k)), added = keys.filter(k => !base.includes(k));
if (gone.length) { console.error(`FAIL saved fields removed from SAVE_KEYS (players would lose them): ${gone.join(', ')}`); process.exit(1); }
if (added.length || !base.length) { fs.writeFileSync(F, JSON.stringify([...base, ...added]) + '\n'); console.log(`ok   added to tools/savekeys.json: ${added.join(', ')}`); }
let diff = ''; try { diff = execSync('git diff -U0 origin/main -- server', { cwd: path.join(__dirname, '..'), encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); } catch { }
// a line that only moved to another file (the very same text goes out in this diff, as many times) is not new
// (code that moves to a part of the town writes `town.name` where it had `name`)
const flat = l => l.slice(1).trim().replace(/(?<![\w.$])town\.(?=\w)/g, '');
const left = {}; for (const l of diff.split('\n')) if (l[0] === '-' && !l.startsWith('---')) { const t = flat(l); left[t] = (left[t] || 0) + 1; }
const moved = l => { const t = flat(l); return left[t] > 0 && left[t]-- > 0; };
const bad = diff.split('\n').filter(l => l[0] !== '+' || !moved(l)).filter(l => l[0] === '+' && !l.startsWith('+++') && !/save-ok/.test(l) && !/test\.js/.test(l)).filter(l =>
  keys.some(k => new RegExp(`\\b(a|p|x|acc|pl)\\.${k}\\s*=\\s*(\\{\\}|\\[\\]|0|null|undefined|'')\\s*[;,)]|delete (a|p|x|acc|pl)\\.${k}\\b`).test(l)));
if (bad.length) { console.error('FAIL new code blanks a saved field (add `// save-ok` if it is meant):\n' + bad.join('\n')); process.exit(1); }
// 🗄️ the copy of the town every 15 minutes' check must really run (it stood behind a // from 13 to 23 Dec, unseen)
if (!src.split('\n').some(l => /setInterval\(\(\) => dailyBackup\(false\)/.test(l.split('//')[0]))) { console.error('FAIL the daily copy of the players is switched off: setInterval(() => dailyBackup(false), …) is missing or commented out in server/index.js'); process.exit(1); }
console.log(`ok   ${keys.length} saved fields kept`);
