const assert = require('assert'), F = require('./fortune');
const t = Date.UTC(2026, 11, 1, 3);   // Tue 1 Dec 2026 in Thailand
for (const topic of ['money', 'work', 'love']) { const s = F.lifeSees(3, topic, true, 'x', t); assert.strictEqual(s.length, 3); assert.ok(s[0].includes('พุธ')); }
assert.deepStrictEqual(F.lifeSees(9, 'money', true, 'x', t), []);
assert.ok(F.lifeSees(2, 'love', false, 'x', t)[2].includes('วันเกิด'));      // Tuesday-born on a Tuesday
assert.deepStrictEqual(F.lifeSees(1, 'work', 0, 'a', t), F.lifeSees(1, 'work', 0, 'a', t));   // same all day
const L = F.lifeLuck(0, 'x', t); assert.ok(L.num >= 10 && L.num < 100 && L.col === 'เขียว' && L.avoid === 'ฟ้า');
console.log('ok   fortune');
