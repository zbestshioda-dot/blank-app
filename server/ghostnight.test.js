// node server/ghostnight.test.js — zombie night once per 6-hour block, at a random time inside it
const assert = require('assert'), Z = require('./ghostnight');
const T = (n, f) => { f(); console.log('ok  ', n); };
T('inside its own block, 1h..5.5h in, same answer all block', () => {
  for (let i = 0; i < 200; i++) {
    const t = Date.UTC(2026, 11, 1) + i * 37 * 60e3, s = Z.slot(t), b0 = Math.floor((t + 7 * 3600e3) / Z.BLOCK) * Z.BLOCK - 7 * 3600e3;
    assert.ok(s.at >= b0 + 3600e3 && s.at <= b0 + 5.5 * 3600e3);
    assert.deepEqual(Z.slot(b0 + 1), s);
  }
});
T('times differ between blocks', () => { const s = new Set(); for (let i = 0; i < 20; i++) s.add((Z.slot(i * Z.BLOCK).at - i * Z.BLOCK)); assert.ok(s.size > 5); });
T('hhmm in Bangkok time', () => assert.equal(Z.hhmm(Date.UTC(2026, 0, 1, 13, 5)), '20:05'));
