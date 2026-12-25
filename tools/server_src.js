'use strict';
// The server's glue is split: server/index.js + the parts of the town (server/town_*.js, each stands where index.js has the line
// `// … → server/town_x.js`). Tests that look for a piece of it use src(): one text, every part in its place, `town.name` written as plain `name`.
const fs = require('fs'), path = require('path'), R = f => path.join(__dirname, '../server', f), rd = f => fs.readFileSync(R(f), 'utf8');
const MARK = /^\/\/ .*→ server\/(town_\w+\.js)$/gm;
const files = () => ['index.js', ...[...rd('index.js').matchAll(MARK)].map(m => m[1])];
const body = f => { const t = rd(f), a = t.indexOf('\n} = town;\n'), b = t.lastIndexOf('\nreturn {\n'); if (a < 0 || b < a) throw Error(f + ' is not written like the other parts'); return t.slice(a + 11, b).replace(/(?<![\w.$])town\.(?=\w)/g, ''); };
const src = () => rd('index.js').replace(MARK, (_, f) => body(f));
module.exports = { files, src };
