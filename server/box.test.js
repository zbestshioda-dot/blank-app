'use strict';
const assert = require('assert'), B = require('./box');
const D = { ITEMS: { rice: { name: 'ข้าว', icon: '🌾' }, g: { kind: 'gear' } } };
let ok = 0; const T = (n, f) => { f(); ok++; };
T('put + take', () => { const a = { inv: { rice: 5 } }; assert.ok(B.move(a, 'put', 'rice', 3, D).ok); assert.deepStrictEqual([a.inv.rice, a.box.rice], [2, 3]); B.move(a, 'take', 'rice', 9, D); assert.deepStrictEqual([a.inv.rice, a.box.rice], [5, undefined]); });
T('cap', () => { const a = { inv: { rice: 600 } }; assert.strictEqual(B.move(a, 'put', 'rice', 600, D).n, B.CAP); assert.ok(!B.move(a, 'put', 'rice', 1, D).ok); });
T('no gear / nothing', () => { const a = { inv: { g: 1 } }; assert.ok(!B.move(a, 'put', 'g', 1, D).ok); assert.ok(!B.move(a, 'take', 'rice', 1, D).ok); });
console.log(`box: ${ok} ok`);
