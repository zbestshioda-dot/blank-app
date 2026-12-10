'use strict';
const assert = require('assert'), fs = require('fs'), os = require('os'), path = require('path');
const T = require('./tts');

assert.strictEqual(T.clean('  สวัสดี \n ครับ '), 'สวัสดี ครับ');
assert.strictEqual(T.clean('x'.repeat(300)).length, T.MAX);
assert.notStrictEqual(T.key('a', 'v1', 'm'), T.key('a', 'v2', 'm'));

// limits: per IP per minute + daily chars
const lim = { ip: new Map(), day: '', used: 0 };
for (let i = 0; i < 20; i++) assert.strictEqual(T.allow(lim, '1', 1000 + i, 1, 1e6), '');
assert.strictEqual(T.allow(lim, '1', 1100, 1, 1e6), 'ip');
assert.strictEqual(T.allow(lim, '2', 1100, 1, 1e6), '');
assert.strictEqual(T.allow(lim, '3', 1100, 1e6, 1e6), 'day');
assert.strictEqual(T.allow(lim, '3', 1100 + 86400e3, 10, 1e6), '');   // new day resets

// handle: off without key, makes once then serves from disk
const fake = () => { const r = { code: 0, body: null, writeHead(c) { r.code = c; }, end(b) { r.body = b; r.done(); } }; r.p = new Promise(ok => { r.done = ok; }); return r; };
(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tts-'));
  let calls = 0;
  const o = { apiKey: 'k', voices: { m: 'v', f: 'v' }, model: 'm', dir, cap: 1e6, lim: { ip: new Map(), day: '', used: 0 }, ip: '9', now: () => 5e12,
    fetch: async (u, init) => { calls++; assert.ok(u.includes('/text-to-speech/v')); assert.strictEqual(init.headers['xi-api-key'], 'k'); return { ok: true, arrayBuffer: async () => Buffer.from('MP3') }; } };
  let r = fake(); assert.ok(T.handle({ method: 'GET', url: '/api/tts?t=hi' }, r, '/api/tts', { ...o, apiKey: '' })); await r.p; assert.strictEqual(r.code, 404);
  assert.strictEqual(T.handle({ method: 'GET', url: '/x' }, fake(), '/x', o), false);
  r = fake(); T.handle({ method: 'GET', url: '/api/tts?t=' }, r, '/api/tts', o); await r.p; assert.strictEqual(r.code, 400);
  r = fake(); T.handle({ method: 'GET', url: '/api/tts?t=' + encodeURIComponent('สวัสดี') }, r, '/api/tts', o); await r.p;
  assert.strictEqual(r.code, 200); assert.strictEqual(String(r.body), 'MP3');
  r = fake(); T.handle({ method: 'GET', url: '/api/tts?t=' + encodeURIComponent('สวัสดี') }, r, '/api/tts', o); await r.p;
  assert.strictEqual(r.code, 200); assert.strictEqual(calls, 1);   // second time from disk
  let vu = ''; r = fake(); T.handle({ method: 'GET', url: '/api/tts?g=f&t=x' }, r, '/api/tts', { ...o, voices: { m: 'v', f: 'FV' }, fetch: async u => { vu = u; return { ok: true, arrayBuffer: async () => Buffer.from('F') }; } }); await r.p;
  assert.ok(vu.includes('/text-to-speech/FV'));   // female NPC → female voice
  r = fake(); T.handle({ method: 'GET', url: '/api/tts?g=mo&t=y' }, r, '/api/tts', { ...o, voices: { m: 'v', f: 'FV', mo: 'OLD' }, fetch: async u => { vu = u; return { ok: true, arrayBuffer: async () => Buffer.from('O') }; } }); await r.p;
  assert.ok(vu.includes('/text-to-speech/OLD'));   // old man → old voice
  r = fake(); T.handle({ method: 'GET', url: '/api/tts?g=fo&t=z' }, r, '/api/tts', { ...o, voices: { m: 'v', f: 'FV' }, fetch: async u => { vu = u; return { ok: true, arrayBuffer: async () => Buffer.from('O') }; } }); await r.p;
  assert.ok(vu.includes('/text-to-speech/FV'));   // no old-woman voice set → woman voice
  r = fake(); T.handle({ method: 'GET', url: '/api/tts?g=mo&c=monk&t=w' }, r, '/api/tts', { ...o, voices: { m: 'v', mo: 'OLD', c_monk: 'MONK' }, fetch: async u => { vu = u; return { ok: true, arrayBuffer: async () => Buffer.from('M') }; } }); await r.p;
  assert.ok(vu.includes('/text-to-speech/MONK'));   // locked character voice
  const got = []; for (const n of [0, 1, 2]) { r = fake(); T.handle({ method: 'GET', url: `/api/tts?g=m&n=${n}&t=p${n}` }, r, '/api/tts', { ...o, voices: { m: ['A', 'B'] }, fetch: async u => { got.push(u.split('/').pop().split('?')[0]); return { ok: true, arrayBuffer: async () => Buffer.from('P') }; } }); await r.p; }
  assert.deepStrictEqual(got, ['A', 'B', 'A']);   // pool hands out voices in turn
  r = fake(); T.handle({ method: 'GET', url: '/api/tts?t=bad' }, r, '/api/tts', { ...o, fetch: async () => ({ ok: false, status: 401 }) }); await r.p;
  assert.strictEqual(r.code, 502);
  fs.rmSync(dir, { recursive: true });
  console.log('tts ok');
})().catch(e => { console.error(e); process.exit(1); });
