'use strict';
// 📚 the page loads only the newest updates (public/news.js); the older ones move to public/news_old.js, which comes when a player reads that far.
// node tools/news_split.js   (tools/done.js runs it too: nothing happens until there are 90 entries, then 60 stay)
const fs = require('fs'), path = require('path'), F = path.join(__dirname, '../public/news.js'), O = path.join(__dirname, '../public/news_old.js'), KEEP = 60, FROM = 90, TOP = 'window.NEWS_OLD = [\n';
function split() {
  const s = fs.readFileSync(F, 'utf8'), at = require('./names').read(s).ast.body.find(n => n.type === 'VariableDeclaration').declarations[0].init, L = at.elements; if (L.length < FROM) return 0;
  const cut = s.lastIndexOf('\n', L[KEEP].start) + 1, end = at.end - 1, old = fs.existsSync(O) ? fs.readFileSync(O, 'utf8').split(TOP)[1] : '];\n';
  fs.writeFileSync(O, `'use strict';\n// 📚 older updates, made by tools/news_split.js out of news.js: never edit by hand\n${TOP}${s.slice(cut, end)}${old}`);
  fs.writeFileSync(F, s.slice(0, cut) + s.slice(end)); return L.length - KEEP;
}
module.exports = { split };
if (require.main === module) console.log(`moved ${split()} entries`);
