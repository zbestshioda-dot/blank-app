'use strict';
// node tools/comments.test.js — catches code swallowed by a `//` comment on the same line
// (e.g. `x = 1;   // note y = 2;` → y = 2 never runs). Happened 6 times: free dungeon items, lost XP, no daily cap.
const fs = require('fs'), path = require('path');
const files = ['server', 'public'].flatMap(d => fs.readdirSync(path.join(__dirname, '..', d)).filter(f => /\.js$/.test(f) && !/\.test\.js$|^lang_en\.js$/.test(f)).map(f => path.join(__dirname, '..', d, f)));
const code = /(\b(return|if|const|let|for)\b[^;]*;|\b[a-zA-Z_.]+\([^()]*\);|\b[a-z]\.[a-zA-Z]+\s*=[^=][^;]*;)/;
const OK = ['sub.endpoint.length > 600', 'preview a festival for 10 minutes'];   // checked by hand: the regex inside / the words in the comment only look like code
const bad = [];
for (const f of files) fs.readFileSync(f, 'utf8').split('\n').forEach((line, n) => {
  let q = null, cut = -1;
  for (let i = 0; i < line.length - 1; i++) {
    const c = line[i];
    if (q) { if (c === '\\') i++; else if (c === q) q = null; }
    else if (c === "'" || c === '"' || c === '`') q = c;
    else if (c === '/' && line[i + 1] === '/' && line[i - 1] !== ':') { cut = i; break; }
  }
  if (cut < 0 || !line.slice(0, cut).trim()) return;
  const com = line.slice(cut + 2), key = `${path.basename(f)}:${n + 1}`;
  if (code.test(com) && /[;})]\s*$/.test(com) && !OK.some(k => line.includes(k))) bad.push(`${key}: …${com.trim().slice(-90)}`);
});
if (bad.length) { console.log('FAIL code after a // comment never runs:\n  ' + bad.join('\n  ')); process.exitCode = 1; }
else console.log('ok   no code hidden behind // comments');
