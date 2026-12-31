'use strict';
// the deploy step of the whole site, without the minifier (it needs the net): every script is found, joined in order and still reads as code; AI readers are shut out
const A = require('assert'), fs = require('fs'), path = require('path'), P = require('./pack_site'), AI = require('./aibots'), root = path.join(__dirname, '..');
for (const at in P.ONE) for (const p in P.ONE[at]) {
  const dir = path.join(root, at), html = fs.readFileSync(path.join(dir, p), 'utf8'), L = P.list(html); A.equal(L.length, (html.match(/<script[^>]*src=/g) || []).length, p + ': a script written another way would be lost at deploy');
  A.ok(L.length > 5); new Function(P.join(dir, html)); const out = P.swap(html, 'x.js?v=1'); A.deepEqual(out.match(/<script[^>]*src=[^>]*>/g), ['<script src="x.js?v=1">']);
}
for (const f of P.RERK) A.ok(fs.existsSync(path.join(root, 'rerkdee', f)), f);
A.equal(P.bare('a<!-- x\ny -->b'), 'ab'); A.throws(() => P.pack(root), /working copy/); A.ok(fs.existsSync(path.join(root, 'public/ground.js')));
A.match(fs.readFileSync(path.join(root, 'Dockerfile'), 'utf8'), /^RUN node server\/pack_site\.js \.$/m);
const r = fs.readFileSync(path.join(root, 'public/robots.txt'), 'utf8'), ai = r.split(/\n\s*\n/)[0]; A.ok(/^User-agent: \*\nAllow: \/$/m.test(r)); A.ok(/^Disallow: \/$/m.test(ai));
for (const n of AI.NAMES) A.ok(ai.includes('User-agent: ' + n + '\n'), n);
for (const ua of [undefined, 'Mozilla/5.0 (Linux; Android 14) Chrome/140 Mobile Safari/537.36', 'Mozilla/5.0 (iPhone) Safari Line/14.0', 'Mozilla/5.0 (iPhone) [FBAN/FBIOS;FBAV/480]', 'Mozilla/5.0 musical_ly BytedanceWebview', 'facebookexternalhit/1.1', 'Mozilla/5.0 (compatible; Googlebot/2.1)', 'Mozilla/5.0 (compatible; bingbot/2.0)', 'Applebot/0.1', 'curl/8', 'Consul Health Check']) A.ok(!AI.is(ua), ua);
const go = (ua, url) => { let c = 0; const s = AI.stop({ headers: { 'user-agent': ua } }, { writeHead: x => { c = x; }, end() {} }, url); return [s, c]; };
A.deepEqual(go('Mozilla/5.0; compatible; GPTBot/1.2', '/game.js'), [true, 403]); A.deepEqual(go('ClaudeBot/1.0', '/robots.txt'), [false, 0]); A.deepEqual(go('Chrome', '/'), [false, 0]);
console.log('pack_site ok');
