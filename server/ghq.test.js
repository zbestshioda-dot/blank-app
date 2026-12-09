'use strict';
const assert = require('assert'), Q = require('./ghq'), { HQ } = Q;
const ok = (c, m) => { assert.ok(c, m); console.log('ok  ', m); };
const tiles = ['..........', '..........', '....T.....', '..........', '===.......', 'www.......'], all = () => true;
ok(Q.why(tiles, 1, 0, [], [], all) === null, 'grass with a tree on it is fine');
ok(Q.why(tiles, 0, 3, [], [], all) === 'ทับถนน น้ำ หรืออาคาร', 'not over a road or water');
ok(Q.why(tiles, 8, 0, [], [], all) !== null, 'not off the map');
ok(Q.why(tiles, 1, 0, [], [], (x) => x < 5) === 'ต้องอยู่ในย่านที่แก๊งยึดได้', 'only inside a held district');
ok(Q.why(tiles, 1, 0, [{ x: 3.5, y: 3.2 }], [], all) === 'ทับประตูหรือจุดสำคัญ' && Q.why(tiles, 1, 0, [{ x: 9.5, y: 4 }], [], all) === null, 'keeps doors/NPC spots in front free');
ok(Q.why(tiles, 1, 0, [], [Q.rect(3, 2)], all) === 'ชิดฐานแก๊งอื่นเกินไป', 'not on another HQ');
ok(HQ.styles.length === 6 && HQ.w === 6, '6 building styles, 6 tiles wide');
// stepping out: a rock just in front of the door (tile 6,53) used to wedge the player at 7,54 → nearest free spot instead
{ const rock = (x, y) => [[6, 53]].concat([[4, 50], [5, 50]]).some(([tx, ty]) => [[x - .3, y - .3], [x + .3, y - .3], [x - .3, y + .3], [x + .3, y + .3]].some(([px, py]) => Math.floor(px) === tx && Math.floor(py) === ty));
  const e = Q.exitAt(4, 50, rock); ok(e && !rock(e.x, e.y) && Math.hypot(e.x - 7, e.y - 54) <= 1, 'exit avoids the rock, stays by the door');
  ok(JSON.stringify(Q.exitAt(4, 50, () => false)) === '{"x":7,"y":54}', 'clear front: same spot as before'); ok(Q.exitAt(4, 50, () => true) === null, 'nowhere free: null'); }
