'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const O = require('./outfitsea'), D = require('./data');
const ours = Object.entries(D.OUTFITS).filter(([, o]) => o.sea);
assert.deepStrictEqual([...new Set(ours.map(([, o]) => o.sea))].sort(), ['a', 'h', 'r', 'w'], 'one outfit per look of the town (dyed ones follow)');
for (let month = 0; month < 12; month++) assert.strictEqual(ours.filter(([, o]) => !O.closed(o, { month })).length, 1, 'exactly one on sale in month ' + month);
assert.strictEqual(O.closed(D.OUTFITS.hoodie, { month: 3 }), '', 'other outfits are never shut');
for (const [id, o] of ours) { assert(o.price > 0 && !o.nosale, id); for (const g of ['', 'f']) assert(fs.existsSync(path.join(__dirname, '../public/assets/pchar', g + id + '.webp')), g + id); }
// the page says the same as the server, and counts down to the first day of the season
const src = fs.readFileSync(path.join(__dirname, '../public/season.js'), 'utf8'), pick = n => src.match(new RegExp('^const ' + n + ' = .*$', 'm'))[0];
const C = vm.runInNewContext(`let me; ${pick('seaOf')}\n${pick('SEA_EM')}\n${pick('seaWait')}\n(k, date) => { me = { date }; return [seaOf(date.month), seaWait(k)]; }`);
for (let month = 0; month < 12; month++) for (const [, o] of ours) {
  const [k, w] = C(o.sea, { month, day: 11 }); assert.strictEqual(k, O.lookOf(month)); assert.strictEqual(w > 0, !!O.closed(o, { month })); if (!w) continue;
  const at = (month * 30 + 10 + Math.round(w / .4)) % 360; assert.strictEqual(O.lookOf(Math.floor(at / 30)), o.sea); assert.notStrictEqual(O.lookOf(Math.floor((at + 359) % 360 / 30)), o.sea);
}
console.log('ok   season outfits: one on sale at a time, page and server agree');
