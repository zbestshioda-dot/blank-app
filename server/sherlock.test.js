const assert = require('assert'), S = require('./sherlock');
const places = Object.keys(S.SIGNS), sus = places.slice(0, 6).map(place => ({ place }));
for (let i = 0; i < 6; i++) if (i !== 2) assert.strictEqual(S.signPlace(sus, i, 2), sus[i].place);
console.log('ok   innocent trace fits the alibi');
for (let k = 0; k < 50; k++) { const p = S.signPlace(sus, 2, 2); assert.notStrictEqual(p, sus[2].place); assert.ok(!sus.some(s => s.place === p)); }
console.log('ok   culprit trace points to a place nobody named');
const all = places.map(place => ({ place }));
for (let k = 0; k < 20; k++) assert.notStrictEqual(S.signPlace(all, 0, 0), all[0].place);
console.log('ok   culprit trace still differs when every place is named');
assert.ok(S.eyeBonus([{ k: 'cctv', found: false }])); assert.ok(!S.eyeBonus([{ k: 'cctv', found: true }]));
console.log('ok   bonus only without the CCTV clue');
