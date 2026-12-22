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
// 🗺️ the map changed under an HQ: it steps aside to the nearest free lawn of its district, or stays
{ const map = ['..............', '..............', '..............', '..............', 'BBBBBBBBBBBBBB', '..............', '..............', '..............', '..............', '..............'].map(r => [...r]), here = (x, y) => y > 4;
  ok(Q.refit(map, { tx: 2, ty: 0 }, [], [], all) === null, 'refit: free ground = it stays');
  ok(Q.refit(map, { tx: 2, ty: 0 }, [{ x: 0.9, y: 1 }], [], all) === null, 'refit: a bench beside it does not push it away');
  ok(JSON.stringify(Q.refit(map, { tx: 2, ty: 3 }, [], [], here)) === '[2,5]', 'refit: a shop on its ground = the nearest lawn in its district');
  ok(JSON.stringify(Q.refit(map, { tx: 2, ty: 3 }, [{ x: 3, y: 6 }], [], here)) === '[5,5]', 'refit: keeps clear of doors');
  ok(Q.refit(map, { tx: 2, ty: 3 }, [], [[0, 5, 13, 9]], here) === null, 'refit: nowhere to go = it stays (never taken down)'); }
{ const D = require('./data'), P = require('./townplan'), S = D.STATIONS.filter(s => s.area === 'town'), DS = require('./district').DS.list.filter(d => d.r);
  const at = (x, y) => D.areaAt(x, y)?.id === 'town';
  for (const [tx, ty] of P.GHQ_LOTS) ok(Q.refit(D.TILES, { tx, ty }, S, [], at) === null && Q.exitAt(tx, ty, D.blocked), `players' HQ at ${tx}, ${ty} keeps its place in the town plan`);
  for (const d of DS) { const got = []; for (let y = d.r[1]; y < d.r[3]; y++) for (let x = d.r[0]; x < d.r[2]; x++) if (!Q.why(D.TILES, x, y, S, got, (a, b) => at(a, b) && a >= d.r[0] && a < d.r[2] && b >= d.r[1] && b < d.r[3])) got.push(Q.rect(x, y));
    ok(got.length >= 3, `room for ${got.length} HQs in ${d.n}`); } }
