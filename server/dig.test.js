'use strict';
// node server/dig.test.js — which yard cell the hoe hits
const assert = require('node:assert/strict');
const { frontCell, inYard } = require('./dig');
const T = (name, fn) => { try { fn(); console.log('ok  ', name); } catch (e) { console.log('FAIL', name, '\n', e.message); process.exitCode = 1; } };
T('facing down: the cell below', () => assert.deepEqual(frontCell(4.5, 6.9, 'down'), { cx: 4, cy: 7 }));
T('facing up: the cell above', () => assert.deepEqual(frontCell(4.5, 6.2, 'up'), { cx: 4, cy: 5 }));
T('facing left / right', () => { assert.deepEqual(frontCell(4.5, 6.5, 'left'), { cx: 3, cy: 6 }); assert.deepEqual(frontCell(4.5, 6.5, 'right'), { cx: 5, cy: 6 }); });
T('no direction (old app): the cell you stand on', () => assert.deepEqual(frontCell(4.5, 6.5, undefined), { cx: 4, cy: 6 }));
T('junk direction is ignored', () => assert.deepEqual(frontCell(4.5, 6.5, 'toString'), { cx: 4, cy: 6 }));
T('yard border is not diggable', () => { const Y = { w: 12, h: 10 }; assert.ok(inYard(3, 4, Y)); assert.ok(!inYard(0, 4, Y)); assert.ok(!inYard(11, 4, Y)); assert.ok(!inYard(3, 0, Y)); assert.ok(!inYard(3, 9, Y)); });
