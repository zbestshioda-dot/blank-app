const assert = require('assert'), L = require('./loginhelp');
const clean = (s, n) => String(s ?? '').replace(/[\u0000-\u001f]/g, '').trim().slice(0, n);
const ok = (n, f) => { f(); console.log('ok  ', n); };

ok('needs a kind', () => assert(L.check({ contact: 'line abc' }, clean).err));
ok('forgot PIN needs an ID', () => assert(L.check({ kind: 'pin', contact: 'line abc' }, clean).err));
ok('needs a contact', () => assert(L.check({ kind: 'pin', id: 'somchai99' }, clean).err));
ok('bad ID refused', () => assert(L.check({ kind: 'pin', id: 'ส้ม', contact: 'line abc' }, clean).err));
ok('cannot get in needs details', () => assert(L.check({ kind: 'login', contact: 'line abc', text: 'x' }, clean).err));
ok('good forgot-PIN report', () => { const r = L.check({ kind: 'pin', id: 'SomChai99', contact: ' line: abc\n' }, clean); assert.deepStrictEqual(r, { kind: 'pin', id: 'somchai99', contact: 'line: abc', text: '' }); });
ok('3 per network per hour', () => {
  const lim = { ip: new Map(), all: [] };
  assert(L.allow(lim, 'a', 0) && L.allow(lim, 'a', 1) && L.allow(lim, 'a', 2)); assert(!L.allow(lim, 'a', 3));
  assert(L.allow(lim, 'b', 4)); assert(L.allow(lim, 'a', 3600e3 + 1));
});
ok('town-wide cap per hour', () => {
  const lim = { ip: new Map(), all: [] }; let n = 0;
  for (let i = 0; i < 100; i++) if (L.allow(lim, 'ip' + i, i)) n++;
  assert.strictEqual(n, 40);
});
ok('entry never names an account to mail', () => {
  const e = L.entry({ kind: 'pin', id: 'somchai99', contact: 'line abc', text: '' }, 'ua', 'b', 5, true);
  assert.strictEqual(e.login, ''); assert(e.lh); assert(/somchai99 \(มีบัญชีนี้\)/.test(e.text)); assert(/line abc/.test(e.text));
});
