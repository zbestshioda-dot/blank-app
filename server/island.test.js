'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const outfits = require('./data').OUTFITS;
const action = require('./act_shop')({})['fashion.outfit'];
const player = { money: 9000000, gems: 999, outfits: [] };
const root = path.join(__dirname, '../public');
const src = fs.readFileSync(path.join(root, 'pchar.js'), 'utf8');
const atlas = JSON.parse(fs.readFileSync(path.join(root, 'assets/pchar/index.json')));
const ids = vm.runInNewContext(src.slice(src.indexOf('const islandSheets'), src.indexOf('getJson(`assets/pchar/index')) +
  'addIslandSheets(atlas); islandSheets', { atlas });
assert.equal(ids.length, 120);
assert.equal(new Set(ids.map(id => outfits[id].name)).size, 120);
const DROP = require('./outfitdrop'); DROP.clock.now = () => DROP.LIST[0].at - 1;   // the day before the first round: nothing is sold yet
for (const id of ids) {
  assert.equal(outfits[id].nosale, 1);
  assert.ok(outfits[id].price >= 50000 && outfits[id].price <= 2000000 && ['casual', 'thai', 'costume'].includes(outfits[id].cat), id + ': price or tab');
  for (const prefix of ['', 'f']) {
    action(player, { id, v: prefix || 'm' });
    assert.deepEqual(player, { money: 9000000, gems: 999, outfits: [] });
    const sheet = prefix + id;
    assert.equal(Object.values(atlas.at).filter(row => row[0] === sheet).length, 16);
    for (const dir of ['', 's']) assert.ok(fs.existsSync(path.join(root, 'assets/pchar', dir, sheet + '.webp')), sheet);
  }
}
