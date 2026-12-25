// 🧩 deploy step (Dockerfile): put the //#part files back into public/game.js BEFORE it is minified
// (the minifier drops comments, so the server could no longer find the //#part lines: the page stuck on loading, 12 Dec); public/style.css the same way
const fs = require('fs'), path = require('path'), STA = require('./static.js'), dir = path.join(__dirname, '../public');
for (const n of ['game.js', 'style.css']) {
  const f = path.join(dir, n), s = String(STA.parts(f, fs.readFileSync(f), p => fs.readFileSync(path.join(dir, p), 'utf8')));
  if (/^\s*(\/\/|\/\*)#part /m.test(s)) { console.error('join_parts: a part of ' + n + ' was left out'); process.exit(1); }
  fs.writeFileSync(f, s); console.log('join_parts:', n, s.length, 'chars');
}
