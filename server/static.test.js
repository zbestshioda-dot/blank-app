'use strict';
const assert = require('assert'), zlib = require('zlib'), S = require('./static');
const ent = (file, buf) => new Promise(r => S.entry(file, buf, r));
(async () => {
  const f = await ent('a.js', Buffer.from('x'.repeat(5000)));
  assert.strictEqual(zlib.gunzipSync(f.gz).toString(), 'x'.repeat(5000)); assert.match(f.etag, /^".{16}"$/); console.log('ok   text gets a gzip that unpacks to the same bytes');
  assert.strictEqual((await ent('a.webp', Buffer.from('abc'))).gz, null); console.log('ok   images are not gzipped');
  await new Promise(r => setTimeout(r, 300)); assert.strictEqual(zlib.brotliDecompressSync(f.br).toString(), 'x'.repeat(5000));
  assert.strictEqual(S.pick(f, 'gzip, deflate, br').enc, 'br'); assert.strictEqual(S.pick(f, 'gzip').enc, 'gzip'); assert.strictEqual(S.pick(f, '').body, f.buf);
  console.log('ok   brotli made in the background, picked by Accept-Encoding');
  const words = Array.from({ length: 60000 }, (_, i) => 'w' + (i * 7919 % 10007)).join(' '), big = await Promise.all([...'abcdef'].map(n => ent(n + '.js', Buffer.from(n + words))));
  await new Promise((r, no) => require('fs').readFile(__filename, e => e ? no(e) : r())); assert.strictEqual(big.filter(f => f.br).length, 0); console.log('ok   packing big text files does not hold up reading a picture');
  assert.ok(S.keep(Buffer.alloc(1000), 0) && !S.keep(Buffer.alloc(S.KEEP_MAX + 1), 0) && !S.keep(Buffer.alloc(1000), S.BUDGET)); console.log('ok   RAM kept under the budget');
  const g = S.parts('/x/game.js', Buffer.from("const PAGE_B = '@BUILD@';\n//#part a.js\n"), () => 'let a;\n', 'abc123').toString(); assert.match(g, /PAGE_B = 'abc123'/); assert.match(g, /let a;/);
  assert.match(S.parts('/x/game.js', Buffer.from('const P="@BUILD@".replace(/^@.*/,"");'), null, 'abc123').toString(), /P='abc123'/); assert.match(S.parts('/x/game.js', Buffer.from("const PAGE_B = '@BUILD@';\n//#part a.js\n"), () => '').toString(), /@BUILD@/);   // as on the live site: joined without a build, minified, then served
  assert.match(require('fs').readFileSync(require('path').join(__dirname, '../public/game.js'), 'utf8'), /'@BUILD@'/); console.log('ok   the page knows its own build');
})().catch(e => { console.error('not ok', e.message); process.exit(1); });
