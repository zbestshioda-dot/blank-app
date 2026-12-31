'use strict';
// 📦 deploy step (Dockerfile): the whole site leaves for the players short: no notes, short names inside, and the readable files are deleted
// from the image, so nobody can open them on the site. `node server/pack_site.js <folder of the app>`
// A browser can only run code it receives, so this makes copying hard, never impossible.
// It deletes sources: refuses to run on a git checkout (try it on a copy).
const fs = require('fs'), path = require('path'), crypto = require('crypto'), { execFileSync } = require('child_process'), STA = require('./static');
const TAG = /<script src="([^"?]+\.js)"><\/script>/g;
const ONE = { 'ngiap/public': { 'index.html': 'js/a.js', 'town.html': 'js/t.js' }, 'bangrachan/public': { 'index.html': 'js/b.js' } };   // games with their own page: one file a page
const RERK = ['astro.js', 'suriya.js', 'data.js', 'reading.js', 'app.js', 'chat.js', 'style.css'];   // ฤกษ์ดี: same names, only short
const list = html => [...html.matchAll(TAG)].map(m => m[1]);
const join = (dir, html) => '(() => {\n' + list(html).map(f => fs.readFileSync(path.join(dir, f), 'utf8')).join('\n;\n') + '\n})();\n';
const swap = (html, src) => { let first = 1; return html.replace(TAG, () => first ? (first = 0, `<script src="${src}"></script>`) : ''); };
const bare = html => html.replace(/<!--[\s\S]*?-->/g, '');
const ends = (dir, ext) => fs.readdirSync(dir).filter(f => f.endsWith(ext)).map(f => path.join(dir, f));
const min = L => { for (const d of new Set(L.map(f => path.dirname(f)))) execFileSync('npx', ['-y', 'esbuild@0.24.0', ...L.filter(f => path.dirname(f) === d), '--minify', '--charset=utf8', '--legal-comments=none', '--log-level=error', '--allow-overwrite', '--outdir=' + d], { stdio: 'inherit' }); };
const edit = (f, fn) => fs.writeFileSync(f, fn(fs.readFileSync(f, 'utf8')));

function town(root) {   // Lifetown: parts back into game.js and style.css, then the parts go
  const dir = path.join(root, 'public'), parts = ['game.js', 'style.css'].flatMap(f => STA.partNames(fs.readFileSync(path.join(dir, f), 'utf8')));
  execFileSync(process.execPath, [path.join(root, 'server/join_parts.js')], { stdio: 'inherit' });
  for (const f of parts) fs.rmSync(path.join(dir, f));
  min([...ends(dir, '.js'), ...ends(dir, '.css')]); for (const f of ends(dir, '.html')) edit(f, bare);
}
function game(root, at) {
  const dir = path.join(root, at), P = ONE[at], out = {}; for (const p in P) out[p] = join(dir, fs.readFileSync(path.join(dir, p), 'utf8'));   // read everything before anything goes
  fs.rmSync(path.join(dir, 'js'), { recursive: true }); fs.mkdirSync(path.join(dir, 'js'));
  for (const p in P) fs.writeFileSync(path.join(dir, P[p]), out[p]);
  min([...ends(path.join(dir, 'js'), '.js'), ...ends(dir, '.css')]);
  const tag = f => f + '?v=' + crypto.createHash('sha1').update(fs.readFileSync(path.join(dir, f))).digest('hex').slice(0, 10);   // new code = new address: phones keep it for a year
  for (const p in P) edit(path.join(dir, p), h => bare(swap(h, tag(P[p]))).replace(/href="([\w-]+\.css)"/g, (_, c) => `href="${tag(c)}"`));
}
function pack(root) {
  for (let d = path.resolve(root); d !== path.dirname(d); d = path.dirname(d)) if (fs.existsSync(path.join(d, '.git'))) throw Error('pack_site: this is the working copy, its files would be deleted');
  town(root); for (const at in ONE) game(root, at); min(RERK.map(f => path.join(root, 'rerkdee', f))); edit(path.join(root, 'rerkdee/index.html'), bare);
  console.log('pack_site: ok');
}
module.exports = { ONE, RERK, list, join, swap, bare, pack };
if (require.main === module) { if (!process.argv[2]) throw Error('pack_site: which folder?'); pack(process.argv[2]); }
