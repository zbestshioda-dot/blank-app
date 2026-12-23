'use strict';
// 🛵 delivery price: the same on every map as before the split, and the phone shows exactly what the server takes
const assert = require('assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const D = require('./data.js'), DL = require('./delivery.js');
const from = D.ROOMS.find(r => r.bld === 'restaurant').outside, area = id => D.AREAS.find(a => a.id === id);
const old = (x, y) => {   // the rule as it was in index.js
  let a = D.areaAt(x, y)?.id || 'town'; if (a.startsWith('yard')) a = 'housing';
  const pos = a === 'town' ? { x, y } : a === 'housing' ? { x: 50, y: 4 } : a === 'farm' || a === 'field' ? { x: 3, y: 32 } : a === 'park' ? { x: 55, y: 56.6 } : a === 'temple' ? { x: 74, y: 73.8 } : D.ROOMS.find(r => r.id === a)?.outside || { x, y };
  return Math.round(D.RIDER.baseFee + (Math.hypot(pos.x - from.x, pos.y - from.y) + (['housing', 'farm', 'field', 'park', 'temple'].includes(a) ? 25 : 0)) * D.RIDER.perTile);
};
const src = fs.readFileSync(path.join(__dirname, '../public/phone.js'), 'utf8'), code = src.slice(src.indexOf('function phFee('), src.indexOf('\n}\n', src.indexOf('function phFee(')) + 2);
const box = { G: { dfee: JSON.parse(JSON.stringify(DL.info(from, D.RIDER))), areas: D.AREAS }, me: {}, wd: {}, Math };
box.areaOf = (x, y) => D.AREAS.find(r => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) || null;
vm.createContext(box); vm.runInContext(code + ';this.phFee = phFee', box);
let n = 0;
const spots = [[from.x, from.y], [40, 30], [12, 50], ...D.AREAS.filter(a => a.id !== 'town').map(a => [a.x + a.w / 2, a.y + a.h / 2])];
for (const [x, y] of spots) {
  const A = D.areaAt(x, y), f = DL.fee(from, D.RIDER, A, x, y); assert.strictEqual(f, old(x, y), `${A?.id} ${x},${y}`);
  Object.assign(box.me, { x, y }); box.wd.ev = null; assert.strictEqual(box.phFee(), f, 'phone ' + A?.id); assert.strictEqual(box.phFee(1), Math.round(f * .9), 'phone market ' + A?.id);
  box.wd.ev = { id: 'hungry' }; assert.strictEqual(box.phFee(), Math.round(f * 1.3)); n++;
}
assert(DL.fee(from, D.RIDER, area('housing'), 0, 0) > DL.fee(from, D.RIDER, null, from.x, from.y));
console.log(`ok   delivery price: ${n} places, the phone shows what the server takes`);
