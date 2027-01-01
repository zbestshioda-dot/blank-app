'use strict';
// node server/rerkdee.test.js: the page at /rerkdee/ gets every file it asks for, and nothing else of the folder can be read
const a = require('assert'), fs = require('fs'), path = require('path'), R = require('./rerkdee'), DIR = path.join(__dirname, '../rerkdee');
const open = u => { let c = 0, h; const mine = R.handle({}, { writeHead: (x, y) => { c = x; h = y; }, end() {} }, u); if (mine) return [c, h]; const r = R.root(u); return r ? [fs.existsSync(path.join(r.dir, r.rel)) ? 200 : 0] : null; };
const html = fs.readFileSync(DIR + '/index.html', 'utf8'), css = fs.readFileSync(DIR + '/style.css', 'utf8'), need = [...html.matchAll(/(?:src|href)="([\w./-]+\.\w+)"/g), ...css.matchAll(/url\(([\w./-]+\.\w+)\)/g)].map(m => m[1]);
a.ok(need.length > 12); for (const f of need) a.equal(open('/rerkdee/' + f)?.[0], 200, f);
a.equal(open('/rerkdee/')[0], 200); a.deepEqual(open('/rerkdee'), [301, { Location: '/rerkdee/' }]); a.equal(open('/rerkdeex/a'), null); a.equal(open('/index.html'), null);
for (const f of ['server.js', 'README.md', 'chat.js', 'ask.html', 'reading.test.js', 'art/leaf.py', '../server/index.js', 'fonts/../server.js', '%2e%2e/package.json', 'fly.toml']) a.equal(open('/rerkdee/' + f)[0], 404, f);
a.ok(!/(?:src|srcset)="(?:https?:)?\/\/|url\((?:https?:)?\/\//.test(html + css), 'nothing from outside'); a.equal(open('/rerkdee/share.jpg')[0], 200); a.ok(html.includes('<!--ask-->'));
for (const t of ['reading', 'suriya', 'shop']) require('child_process').execFileSync(process.execPath, [`${DIR}/${t}.test.js`]);   // the almanac and the readings, before anything goes live
console.log('ok');
