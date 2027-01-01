const assert = require('assert'), zlib = require('zlib'), big = require('./bigsend');
class W { constructor(z) { this.z = z; this.readyState = 1; this.got = []; } send(x) { this.got.push(x); } }
const o = { t: 'init', map: 'ต'.repeat(50000) }, old = new W(0); big(old, o); assert.deepStrictEqual(JSON.parse(old.got[0]), o);   // an old page: plain, at once
const w = new W(1); big(w, o); w.send('me'); w.send('wd'); assert.strictEqual(w.got.length, 0);
const gone = new W(1); gone.readyState = 3; big(gone, o); assert.strictEqual(gone.got.length, 0);
setTimeout(() => {
  assert.strictEqual(w.got.length, 3); assert(Buffer.isBuffer(w.got[0]) && w.got[0].length < 5000); assert.deepStrictEqual(JSON.parse(zlib.gunzipSync(w.got[0])), o); assert.deepStrictEqual(w.got.slice(1), ['me', 'wd'], 'the rest after it, in order');
  w.send('later'); assert.strictEqual(w.got[3], 'later'); console.log('ok   the big first message: packed, in order, plain for an old page');
}, 300);
