'use strict';
// 🙌 long hair stays whole when the arms go up (hairCol in public/pchar.js): from behind the gap between the shoulders, from the side what hangs below the shoulder; the front keeps the sheet's own cut
const assert = require('assert'), s = require('fs').readFileSync(require('path').join(__dirname, '../public/pchar.js'), 'utf8'), i = s.indexOf('const HAIR_UP'), j = s.indexOf('function hairLayer(');
const { HAIR_UP, hairCol } = new Function('CH_ATLAS', s.slice(i, j) + '; return { HAIR_UP, hairCol };')({ w: 126, h: 120 });
const run = r => { const L = [], g = { drawImage: (...a) => L.push(a.slice(1)), clearRect: (...a) => L.push(['clear', ...a]) }; hairCol(g, {}, r * 120, r, 7); return L; };
for (const r of [0, 3, 4, 5, 7, 8, 9, 10, 16, 17]) assert.strictEqual(run(r).length, 1, `row ${r} as it is`);
for (const r of [11, 12, 13, 14, 15]) { const L = run(r), u = HAIR_UP(r); assert.strictEqual(L.length, 3); assert.deepStrictEqual(L[2].slice(0, 4), [7 * 126 + u[0], (r - 8) * 120 + u[1], u[2], u[3]], 'filled from the same step, arms down'); assert(u[1] + u[3] <= 120 && u[0] + u[2] <= 126); }
console.log('ok   hair stays whole with the arms up');
