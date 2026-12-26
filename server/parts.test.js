'use strict';
// node server/parts.test.js — game.js parts are put back in place, nothing else is touched
const assert = require('assert'), STA = require('./static.js'), fs = require('fs'), path = require('path');
const read = n => ({ 'a.js': "'use strict';\nconst A = 1;\n", 'b.js': 'const B = 2;\n' })[n];
const g = Buffer.from("(() => {\nx();\n//#part a.js\n//#part b.js\ny();\n})();\n");
assert.strictEqual(STA.parts('public/game.js', g, read).toString(), "(() => {\nx();\nconst A = 1;\n\nconst B = 2;\n\ny();\n})();\n");
assert.strictEqual(STA.parts('public/other.js', g, read), g);            // only game.js
assert.deepStrictEqual(STA.partNames(g.toString()), ['a.js', 'b.js']);
// the real game.js: every part it names exists, and the whole thing is valid code
const R = p => path.join(__dirname, '..', p), src = fs.readFileSync(R('public/game.js'), 'utf8');
for (const n of STA.partNames(src)) assert.ok(fs.existsSync(R('public/' + n)), 'missing part ' + n);
new Function(require('../tools/client_src.js').src());   // throws on a syntax error (parse only, not run)
// 🎨 style.css: a list of files of public/css/, every file in it once, each one whole by itself (a rule cut in two would swallow the next file)
assert.strictEqual(STA.parts('public/style.css', Buffer.from('/* x */\n/*#part css/a.css*/\n/*#part css/b.css*/\n'), n => n + '{}\n').toString(), '/* x */\ncss/a.css{}\ncss/b.css{}\n');
const look = fs.readFileSync(R('public/style.css'), 'utf8'), names = STA.partNames(look);
assert.deepStrictEqual([...names].sort(), fs.readdirSync(R('public/css')).map(f => 'css/' + f).sort(), 'style.css lists every file of public/css/ once');
assert.strictEqual(look.replace(/^\/\*[^]*?\*\/\n/, '').replace(/^\/\*#part css\/[\w-]+\.css\*\/\n/gm, ''), '', 'style.css holds only the list: rules belong in public/css/');
for (const n of names) {
  const t = fs.readFileSync(R('public/' + n), 'utf8'), bare = t.replace(/\/\*[^]*?\*\/|"(?:\\[^]|[^"\\])*"|'(?:\\[^]|[^'\\])*'/g, ''); let d = 0;
  for (const c of bare) { d += c === '{' ? 1 : c === '}' ? -1 : 0; assert.ok(d >= 0, n + ': a } too many'); } assert.strictEqual(d, 0, n + ': a { is not closed'); assert.ok(!/\/\*|["']/.test(bare), n + ': a comment or a text is not closed'); assert.ok(t.endsWith('\n'), n + ' ends with an empty line');
}
assert.ok(!/#part /.test(require('../tools/client_src.js').css()));
console.log(`ok   game.js parts: put back in place, all present, whole page code parses; style.css = ${names.length} files, each one whole`);
// server/data.js runs every server/data_*.js once
const dj = fs.readFileSync(R('server/data.js'), 'utf8'), calls = [...dj.matchAll(/require\('\.\/(data_\w+)'\)\(/g)].map(m => m[1] + '.js');
assert.deepStrictEqual([...calls].sort(), fs.readdirSync(R('server')).filter(f => /^data_\w+\.js$/.test(f)).sort(), 'server/data.js runs every server/data_*.js once');
{ // one window's style name must not be another window's too (26 Dec: the job board, the workshop): a short name laid out in two files of public/css/
  const fs = require('fs'), dir = __dirname + '/../public/', by = {}, OK = new Set('ctcF ev7Cell fkChips good grid2 gvK item jgCan jobbox mgAns primary reqX rowf rtag secT sub tag'.split(' '));   // layers on purpose, or both the same window
  for (const [, f] of fs.readFileSync(dir + 'style.css', 'utf8').matchAll(/#part (css\/[\w.]+)/g)) {
    const s = fs.readFileSync(dir + f, 'utf8').replace(/\/\*[^]*?\*\//g, '').replace(/url\("[^"]*"\)/g, '').replace(/@keyframes[^{]*\{(?:[^{}]*\{[^}]*\})*[^}]*\}/g, '');
    for (const [, sel, body] of s.matchAll(/([^{}]+)\{([^{}]*)\}/g)) if (body.length > 25) for (const q of sel.split(',')) { const m = q.trim().match(/^\.([A-Za-z][\w-]*)$/); if (m) (by[m[1]] ??= new Set()).add(f); }
  }
  const js = fs.readdirSync(dir).filter(f => f.endsWith('.js') && !/news|lang/.test(f)).map(f => fs.readFileSync(dir + f, 'utf8'));
  const twice = Object.keys(by).filter(c => by[c].size > 1 && !OK.has(c) && js.filter(t => new RegExp('class(?:Name)?\\s*=\\s*["\'`][^"\'`>]{0,80}(?<![\\w-])' + c + '(?![\\w-])').test(t)).length > 1);
  require('assert').deepStrictEqual(twice.map(c => c + ': ' + [...by[c]].join(' + ')), [], 'the same style name in two windows'); console.log('ok   no style name is shared by two windows');
}
