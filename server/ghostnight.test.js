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
T('werewolf night 2-4 h after each zombie night, never on top of the next', () => {
  for (let b = 100000; b < 100400; b++) {
    const w = Z.wolfAt(b), z0 = Z.slot(b * Z.BLOCK - 7 * 3600e3).at, z1 = Z.slot((b + 1) * Z.BLOCK - 7 * 3600e3).at;
    assert.ok(w - z0 >= 2 * 3600e3 - 1 || w - z0 === Math.round((z1 - z0) / 2), 'b' + b);
    assert.ok(w - z0 <= 4 * 3600e3 && w < z1);
    if (z1 - z0 >= 4 * 3600e3) assert.ok(z1 - w >= 2 * 3600e3 - 1);
  }
});
T('wolf(t) finds the next one', () => { const t = Date.UTC(2026, 11, 2, 5), w = Z.wolf(t); assert.ok(w.at > t - 30 * 60e3 && w.at < t + 12 * 3600e3); assert.deepEqual(Z.wolf(w.at + 60e3), w); });
