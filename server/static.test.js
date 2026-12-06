'use strict';
const assert = require('assert'), zlib = require('zlib'), S = require('./static');
const ent = (file, buf) => new Promise(r => S.entry(file, buf, r));
(async () => {
  const f = await ent('a.js', Buffer.from('x'.repeat(5000)));
  assert.strictEqual(zlib.gunzipSync(f.gz).toString(), 'x'.repeat(5000)); assert.match(f.etag, /^".{16}"$/); console.log('ok   text gets a gzip that unpacks to the same bytes');
  assert.strictEqual((await ent('a.webp', Buffer.from('abc'))).gz, null); console.log('ok   images are not gzipped');
  assert.ok(S.keep(Buffer.alloc(1000), 0) && !S.keep(Buffer.alloc(S.KEEP_MAX + 1), 0) && !S.keep(Buffer.alloc(1000), S.BUDGET)); console.log('ok   RAM kept under the budget');
})().catch(e => { console.error('not ok', e.message); process.exit(1); });
