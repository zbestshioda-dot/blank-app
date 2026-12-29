'use strict';
// node server/furnrot.test.js — turning furniture
const assert = require('node:assert/strict');
const { turnOf } = require('./furnrot');
const T = (name, fn) => { try { fn(); console.log('ok  ', name); } catch (e) { console.log('FAIL', name, '\n', e.message); process.exitCode = 1; } };
T('plain piece: mirror on/off', () => { assert.equal(turnOf({}, 3), 1); assert.equal(turnOf({}, 0), 0); assert.equal(turnOf(null, true), 1); });
T('piece with views: 4 ways', () => { const f = { rot: ['a', 'b'] }; assert.equal(turnOf(f, 2), 2); assert.equal(turnOf(f, 3), 3); });
T('junk is cleaned', () => { const f = { rot: ['a'] }; assert.equal(turnOf(f, 7), 3); assert.equal(turnOf(f, 'x'), 0); assert.equal(turnOf(f, -1), 3); });
function checkCollection(prefix, count, total, min, max, low, high) {
  const { FURNITURE } = require('./data_furniture')();
  const atlas = require('../public/assets/atlas.json');
  const pieces = Object.values(FURNITURE).filter(f => f.spr?.startsWith(prefix));
  assert.equal(pieces.length, count);
  assert.equal(pieces.reduce((sum, f) => sum + f.price, 0), total);
  for (const f of pieces) {
    assert.ok(!f.gem && f.price >= min && f.price <= max);
    assert.ok(f.comfort >= low && f.comfort <= high);
    assert.deepEqual([0, 1, 2, 3, 4].map(v => turnOf(f, v)), [0, 1, 2, 3, 0]);
    assert.equal(new Set(f.rot).size, 3);
    assert.equal(f.rot[0], f.spr);
    for (const name of f.rot) {
      assert.ok(atlas.sprites[name] && atlas.hd.includes(name), name);
      require('node:fs').accessSync(require.resolve('../public/assets/bld/' + name + '.webp'));
    }
  }
}
T('Luxury collection: LC prices and complete rotation art', () =>
  checkCollection('xlu_', 24, 10400000, 100000, 800000, 3, 5));
T('Everyday furniture: LC prices and complete rotation art', () =>
  checkCollection('xed_', 20, 85500, 1500, 9000, 1, 2));
T('Room dividers: repeatable solid walls with four views', () => {
  checkCollection('xdiv_', 30, 82500, 1500, 4000, 0, 0);
  const { FURNITURE } = require('./data_furniture')();
  for (const f of Object.values(FURNITURE).filter(f => f.spr?.startsWith('xdiv_'))) {
    assert.equal(f.cat, 'wall');
    assert.ok(f.multi && f.solid && f.span === 2);
  }
});
T('Yard preview and saved position use the same four views for new furniture', () => {
  const read = file => require('node:fs').readFileSync(require.resolve('../public/' + file), 'utf8');
  const furniture = require('./data_furniture')().FURNITURE;
  const helpers = read('interiors.js').split('\n').filter(line => /^const (fbase|furnView|furnPos|dividerDepth) =/.test(line)).join('\n');
  const layout = read('garden.js').match(/function addWall[\s\S]*?function layoutFurniture[\s\S]*?\n}/)[0];
  const h = { 2: [], 7: {} }, G = { shop: { furniture }, areas: [{ yard: true, house: 0, x: 0, y: 0 }] };
  const render = new Function('G', 'wd', 'placing', 'atlas', `let roomFurniture, roomWalls, myFurnHit; const plOpt = () => null, yX = A => A.x, yY = A => A.y; const me = {house:0};
    ${helpers}
    ${layout}
    layoutFurniture(); return [roomFurniture[0][0],roomFurniture[0][5]];`);
  const atlas = require('../public/assets/atlas.json');
  for (const [id, f] of Object.entries(furniture)) {
    if (!/^x(lu|ed|div)_/.test(f.spr)) continue;
    const k = f.multi ? id + '#2' : id;
    h[2] = [k];
    for (const [flip, view] of [[0,[f.rot[0],false]], [1,[f.rot[1],false]], [2,[f.rot[2],false]], [3,[f.rot[1],true]]]) {
      h[7][k] = [9, 13, 15, turnOf(f, flip)];
      for (const placing of [null, { k, house: 0, fl: 9, x: 13, y: 15, flip }])
        assert.deepEqual(render(G, { houses: [h] }, placing, atlas), view, k + ' turn ' + flip);
    }
  }
});
