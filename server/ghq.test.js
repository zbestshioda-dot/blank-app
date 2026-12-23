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
// 🗺️ the house goes with the gang, not with one district: it comes down only when the gang holds none any more
ok(Q.home({ market: 'a', lake: 'b' }, 'a', 'market') === 'market' && Q.home({ market: 'a', lake: 'b' }, 'a', 'lake') === 'market' && Q.home({ market: 'b' }, 'a', 'market') === null && Q.home({}, 'a', null) === null, 'home: its own district, else another one the gang holds, else none');
ok(Q.lost({ gd: ['gw01'] }, 'gw01') && !Q.lost({ gd: ['gw01'], hq: {} }, 'gw01') && !Q.lost({ gd: ['gw01'], hqf: 1 }, 'gw01') && !Q.lost({ gd: ['gi05'] }, 'gw01') && !Q.lost({}, 'gw01'), 'lost: only a gang that had a house and has none now builds free, once');
{ const D = require('./data'), P = require('./townplan'), S = D.STATIONS.filter(s => s.area === 'town'), DI = require('./district');
  const at = (x, y) => D.areaAt(x, y)?.id === 'town';
  const L = P.GHQ_LOTS, free = (tx, ty, got) => Q.why(D.TILES, tx, ty, S, got, at);
  ok(L.length > DI.DS.list.length && new Set(L.map(l => l[2])).size === L.length, 'more lots than gangs that can hold a district, each with its own name');
  L.forEach(([tx, ty, n], i) => ok(free(tx, ty, L.filter((_, k) => k !== i).map(l => Q.rect(l[0], l[1]))) === null && Q.exitAt(tx, ty, D.blocked), `lot ${tx}, ${ty} ${n}: free with every other lot built on, the way out is open`));
  const own = (x, y) => D.BUILDINGS.some(b => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h), wall = []; for (let y = 0; y < 125; y++) for (let x = 97; x < 110; x++) if (D.TILES[y][x] === 'B' && !own(x, y)) wall.push(x + ',' + y);
  ok(!wall.length, 'no invisible wall on the beach ' + wall.join(' '));
  // free ground a gang can also walk to: only counted here, the lots above are the place that is always there
  for (const d of DI.DS.list) { let n = 0; for (let y = 0; y < 125; y++) for (let x = 0; x < 110; x++) if (!Q.why(D.TILES, x, y, S, [], (a, b) => DI.at('town', a, b) === d.id)) n++; console.log('     ', d.n, n, 'free places'); } }
