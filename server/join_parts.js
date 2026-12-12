// 🧩 deploy step (Dockerfile): put the //#part files back into public/game.js BEFORE it is minified
// (the minifier drops comments, so the server could no longer find the //#part lines: the page stuck on loading, 12 Dec)
const fs = require('fs'), path = require('path'), STA = require('./static.js');
const f = path.join(__dirname, '../public/game.js'), dir = path.dirname(f);
const out = STA.parts(f, fs.readFileSync(f), n => fs.readFileSync(path.join(dir, n), 'utf8'));
const s = String(out); if (/^\s*\/\/#part /m.test(s)) { console.error('join_parts: a part was left out'); process.exit(1); }
fs.writeFileSync(f, s); console.log('join_parts: game.js', s.length, 'chars');
