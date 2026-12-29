'use strict';
// 🗺️ big map list: branches / bus stops share one card (nearest one), and the first tab is short, ordered and has no repeats
const assert = require('node:assert/strict'), vm = require('node:vm');
const src = require('node:fs').readFileSync(require.resolve('../public/bigmap.js'), 'utf8'), ctx = { localStorage: { getItem: () => '[]' } };
vm.runInNewContext(src.slice(src.indexOf('const MAP_DAILY'), src.indexOf('// 🗂️ place groups')) + ';this.mapGroup = mapGroup; this.mapFav = mapFav;', ctx);
const P = (key, label, x, o) => ({ key, label, x, y: 0, kind: 'bld', cat: 'shop', sub: '', ...o });
const list = [P('door_cstore', 'ร้านสะดวกซื้อ 24 ชม. · สาขาถนนเหนือ', 90), P('door_cstore3', 'ร้านสะดวกซื้อ 24 ชม. · สาขาซอยใต้', 10), P('pet1', 'ร้านสัตว์เลี้ยง', 5), P('pet2', 'ร้านสัตว์เลี้ยง สาขา 2', 50),
  P('t1', 'ป้ายรถเมล์ 99 · ตลาดกลาง', 30), P('t2', 'ป้ายรถเมล์ 99 · หน้าวัด', 20), P('door_bank', 'ธนาคาร', 40), P('h1', 'บ้าน #1', 1, { kind: 'home', hl: true }), P('h2', 'บ้าน #2', 2, { kind: 'home' }), P('door_office', 'บริษัท ไทยเทค', 70)];
const g = ctx.mapGroup(list, 0, 0), by = k => g.find(c => c.keys.includes(k));
assert.equal(g.length, 7);
assert.equal(by('door_cstore').key, 'door_cstore3', 'the nearest branch is the one you walk to');
assert.equal(by('door_cstore').n2, 2); assert.equal(by('t1').key, 't2'); assert.equal(by('pet2').name, 'ร้านสัตว์เลี้ยง');
assert.match(by('door_cstore').all, /ถนนเหนือ.*ซอยใต้/, 'search still finds every branch name');
assert.notEqual(by('h1'), by('h2'), 'homes stay separate');
{ const D = require('../server/data'), b = D.BUILDINGS.find(b => b.id === 'sweets'); assert.ok(b.st, 'the sweets shop has a counter'); assert.ok(!/if \(b\.deco[^)]*\) \{ if \(b\.label/.test(src), 'a shop you can use is on the map, even one whose building is only a picture (sweets, 29 Dec)'); }
const f = ctx.mapFav(g, ['door_office'], ['door_bank', 'door_cstore3'], ['pet1'], 6);
assert.deepEqual(Array.from(f, c => c.key), ['h1', 'door_office', 'door_bank', 'door_cstore3', 'pet1', 't2']);
assert.deepEqual(Array.from(f, c => c.tag).slice(0, 5), ['ของฉัน', 'งานของฉัน', 'เควสต์', 'เควสต์', 'เพิ่งไป']);
assert.ok(!ctx.mapFav(g, [], [], [], 12).some(c => c.key === 'h2'), "other people's homes are not suggested");
console.log('ok   big map: merged branches, short first tab');
