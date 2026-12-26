'use strict';
// 🌐 Lists NEW Thai texts that have no English yet (English mode shows them in Thai).
// node tools/lang_missing.js          → print new untranslated texts
// node tools/lang_missing.js --json f → also write them to f as a JSON array (to translate, then add to public/lang_en.js)
// node tools/lang_missing.js --skip   → mark everything missing now as "known" (tools/lang_skip.json), so only newer texts show later
const fs = require('fs'), path = require('path'), R = p => path.join(__dirname, '..', p);
global.window = { LT_EN: {} }; require(R('public/lang_en.js'));
const have = new Set(Object.keys(window.LT_EN));
for (const m of fs.readFileSync(R('public/lang.js'), 'utf8').matchAll(/'([^']*[฀-๿][^']*)':/g)) have.add(m[1].replace(/\\'/g, "'"));
const SKIP = R('tools/lang_skip.json'), skip = new Set(fs.existsSync(SKIP) ? JSON.parse(fs.readFileSync(SKIP, 'utf8')) : []);
const TH = /[฀-๿]/, out = new Set();

// 1) texts in the page code (whole text pieces, not the ones glued to ${...})
const src = require('./client_src.js').src().split('\n').filter(l => !/^\s*\/\//.test(l) && !/^\s*\{ v: '/.test(l)).map(l => l.replace(/\s\/\/ .*$/, '')).join('\n');
for (const m of src.matchAll(/[^<>'"`{}\n]+/g)) {
  const r = m[0]; if (r.endsWith('$') || src[m.index - 1] === '}') continue;
  const t = r.trim(); if (!TH.test(t) || t.replace(/[^฀-๿]/g, '').length < 2 || t.length > 200 || /=>|\(\)|;\s|\|\||&&/.test(t)) continue;
  out.add(t);
}
// 2) names in the game data
const D = require(R('server/data.js'));
const walk = (o, k) => { if (typeof o === 'string') { const b = o.replace(/ \+\d+.*$/, ''); if (TH.test(b) && ['name', 'label', 'title', 'short', 'unit'].includes(k)) out.add(b); } else if (o && typeof o === 'object') for (const x in o) walk(o[x], Array.isArray(o) ? k : x); };
walk(D, '');
// 3) fixed notices from the server (index.js)
for (const f of fs.readdirSync(R('server')).filter(f => f.endsWith('.js') && !f.endsWith('.test.js')))
  for (const m of fs.readFileSync(R('server/' + f), 'utf8').matchAll(/toast\(a, '([^']*[฀-๿][^']*)'/g)) out.add(m[1].replace(/\\'/g, "'"));

// 4) story, quest and dialogue text in the other server parts
for (const f of fs.readdirSync(R('server')).filter(f => f.endsWith('.js') && !f.endsWith('.test.js') && !/^(index|Index|data(_\w+)?)\.js$/.test(f)))
  for (const m of fs.readFileSync(R('server/' + f), 'utf8').matchAll(/'((?:[^'\\\n]|\\.)*)'|"((?:[^"\\\n]|\\.)*)"|`([^`$\n]*)`/g)) {
    const t = (m[1] ?? m[2] ?? m[3]).replace(/\\'/g, "'").replace(/\\n/g, '\n').trim(); if (TH.test(t)) out.add(t);
  }
// 5) texts with values glued in, as templates ("ได้ {} LC"; English uses {0} {1}... for the values)
const TPLK = require('./lang_tpl.js').keys;
for (const f of [...require('./client_src.js').files(), ...fs.readdirSync(R('server')).filter(f => f.endsWith('.js') && !f.endsWith('.test.js') && !/^Index\.js$/.test(f)).map(f => 'server/' + f)])
  TPLK(fs.readFileSync(R(f), 'utf8')).forEach(k => out.add(k));
const miss = [...out].filter(t => !have.has(t) && !/\.test\(|^\] :|^const \w+ = \//.test(t));   // (pieces of program code caught by the simple patterns above)
if (process.argv.includes('--skip')) { fs.writeFileSync(SKIP, JSON.stringify(miss.sort(), null, 0).replace(/","/g, '",\n"') + '\n'); console.log(`marked ${miss.length} as known`); process.exit(0); }
const fresh = miss.filter(t => !skip.has(t));
const j = process.argv.indexOf('--json'); if (j > 0) fs.writeFileSync(process.argv[j + 1], JSON.stringify(fresh));
console.log(fresh.length ? fresh.join('\n') + `\n\n${fresh.length} new Thai texts have no English yet` : 'ok   every new Thai text has English');
