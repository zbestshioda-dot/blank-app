'use strict';
// Every inventory entry and upgrade has its own item icon.
const fs = require('fs'), path = require('path'), assert = require('node:assert/strict');
const { ITEMS, RODS } = require('../server/data');
const ids = [...Object.keys(ITEMS), ...Object.keys(RODS).map(k => 'rod_' + k),
  ...Object.values(ITEMS).flatMap(it => (it.farmLevels || []).map(l => l.art)), 'seeds', 'fertilizer'];
for (const id of ids) {
  const buf = fs.readFileSync(path.join(__dirname, '../public/assets/items2', id + '.webp'));
  assert.equal(buf.toString('ascii', 8, 12), 'WEBP', id);
  assert.ok(buf.length > 200, id);
}
console.log('ok  ', ids.length, 'item icons');
