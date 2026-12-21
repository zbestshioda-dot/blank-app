'use strict';
// 🌷 town dressing (13 Dec): a LOOK-ONLY layer over the outdoor maps. Nothing here touches the server's tiles, props,
// stations or buildings, so walking, cars, NPCs, jobs and every placement rule stay exactly as they were.
//  - look: [x, y, ch, …] ground the client paints instead of plain grass ('.' only, and only with another walkable ground)
//  - props: extra decorations the client draws with the others (none of them blocks anyone)
// Buildings stay where they are: shops get a paved forecourt with pots and a lamp, houses a front path, flowers and a mailbox,
// empty lawns get a small scene (a bench by a flowerbed, a picnic table, a tree group, a little fountain).

const WALK = new Set(['.', 'c', 'k', 'm', ',']);
const h32 = (x, y, s = 0) => { let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

function build({ W, H, TILES, BUILDINGS, STATIONS, PROPS, TREES, areas, avoid = [] }) {
  const look = new Map(), props = [];
  const at = (x, y) => (y >= 0 && y < H && x >= 0 && x < W ? TILES[y][x] : '#');
  const inRect = (r, x, y) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
  const ok = (x, y) => areas.some(r => inRect(r, x, y)) && !avoid.some(r => inRect(r, x, y));
  // busy: anything already there (or a place people use) keeps a little room round it
  const busy = new Uint8Array(W * H), mark = (x, y, r) => { for (let j = Math.floor(y - r); j <= y + r; j++) for (let i = Math.floor(x - r); i <= x + r; i++) if (i >= 0 && j >= 0 && i < W && j < H) busy[j * W + i] = 1; };
  for (const b of BUILDINGS) for (let j = b.y; j < b.y + b.h; j++) for (let i = b.x; i < b.x + b.w; i++) mark(i, j, 0);
  for (const s of STATIONS) if (s.x > 0) mark(s.x, s.y, (s.r || 1) + 1);
  for (const p of PROPS) mark(p.x, p.y - .5, .5);
  for (const t of TREES) mark(t[0], t[1], 0);
  const free = (x, y) => ok(x, y) && at(x, y) === '.' && !busy[y * W + x] && !look.has(x + ',' + y);
  const STN = STATIONS.filter(q => q.x > 0);
  const put = (s, x, y, sc) => { if (STN.some(q => Math.hypot(q.x - x, q.y - y) < 1.2)) return; props.push(sc ? { s, x: +x.toFixed(2), y: +y.toFixed(2), sc } : { s, x: +x.toFixed(2), y: +y.toFixed(2) }); mark(x, y - .5, .6); };
  const paint = (x, y, ch) => { if (ok(x, y) && at(x, y) === '.' && WALK.has(ch)) look.set(x + ',' + y, ch); };

  for (const b of BUILDINGS) {
    if (!b.sprite || !ok(b.x + (b.w >> 1), b.y + b.h - 1)) continue;
    const yF = b.y + b.h, cx = b.x + b.w / 2, house = /^h_/.test(b.sprite);
    if (!house) {
      // 🏪 shops: a paved forecourt as wide as the front, down to the pavement if it is close
      let depth = 0; while (depth < 3 && at(Math.floor(cx), yF + depth) === '.') depth++;
      const reach = depth < 3 && ',=kc'.includes(at(Math.floor(cx), yF + depth)) ? depth : Math.min(depth, 1);
      for (let d = 0; d < reach; d++) for (let x = b.x; x < b.x + b.w; x++) if (!busy[(yF + d) * W + x] || d === 0) paint(x, yF + d, 'k');
      if (free(b.x, yF) || look.has(b.x + ',' + yF)) put(b.w >= 6 ? 'o_planter' : 'o_potflower', b.x + .5, yF + .85);
      if (free(b.x + b.w - 1, yF) || look.has(b.x + b.w - 1 + ',' + yF)) put(b.w >= 6 ? 'o_planter' : 'o_potflower', b.x + b.w - .5, yF + .85);
      if (b.w >= 6 && free(b.x - 1, yF)) put('o_lamp', b.x - .5, yF + .9);
    } else {
      // 🏡 houses: a stone path from the door to the street, flowers each side of the door, a mailbox at the gate
      const px = Math.floor(cx); let n = 0;
      while (n < 6 && at(px, yF + n) === '.') { paint(px, yF + n, 'c'); n++; }
      const fl = ['o_tulips', 'o_roses', 'flowerbox', 'o_flowerbed'][Math.floor(h32(b.x, b.y, 1) * 4)];
      if (free(b.x, yF)) put(fl, b.x + .6, yF + .8);
      if (free(b.x + b.w - 1, yF)) put(fl, b.x + b.w - .6, yF + .8);
      if (n >= 2 && free(px + 1, yF + n - 1)) put('o_mailbox', px + 1.5, yF + n - .15);
    }
  }
  // 🧱 shop rows: the grass gaps between two shops near the pavement are paved, with a pot or a bin in the gap
  const shops = BUILDINGS.filter(b => b.sprite && !/^h_/.test(b.sprite) && ok(b.x, b.y + b.h - 1));
  for (const b of shops) {
    const yF = b.y + b.h; if (at(b.x + 1, yF) !== ',') continue;
    let gx = b.x + b.w, g = 0; while (g < 4 && at(gx + g, yF - 1) === '.') g++;
    if (g === 0 || g > 3 || at(gx + g, yF - 1) !== 'B') continue;
    for (let y = yF - 2; y < yF; y++) for (let x = gx; x < gx + g; x++) paint(x, y, 'k');
    if (!busy[(yF - 1) * W + gx]) put(h32(gx, yF, 5) < .5 ? 'o_potflower' : 'x_bonsai', gx + g / 2, yF - .15);
  }
  // 🌳 street trees: the grass verge beside a pavement gets a tree every 4 tiles, one kind per street (like a real avenue)
  const AVE = ['tree_oak', 'tree', 'tree_cone', 'tree_pink', 'tree_twin', 'tree_white'];
  const near = (x, y) => props.some(p => Math.abs(p.x - x) < 1.6 && Math.abs(p.y - y) < 1.6) || PROPS.some(p => Math.abs(p.x - x) < 1.3 && Math.abs(p.y - y) < 1.3);
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    if (!free(x, y)) continue;
    const hz = at(x, y - 1) === ',' || at(x, y + 1) === ',', vt = at(x - 1, y) === ',' || at(x + 1, y) === ',';
    if (!(hz && x % 4 === 0) && !(vt && !hz && y % 4 === 0)) continue;
    const k = AVE[Math.floor(h32(hz ? 0 : x, hz ? y : 0, 9) * AVE.length)], tx = x + .5, ty = y + .95;
    if (near(tx, ty)) continue;
    put(k, tx, ty, .8); mark(x, y, 1);
  }
  // 🚶 walking paths: a long open lawn band gets a 2-tile stone path along its middle, with lamps and benches beside it
  const town = areas.find(r => r.id === 'town'), open2 = (x, y) => ok(x, y) && !(town && inRect(town, x, y)) && at(x, y) === '.' && !look.has(x + ',' + y) && !STATIONS.some(q => q.x > 0 && Math.abs(q.x - x - .5) < 2 && Math.abs(q.y - y - .5) < 2);
  const up = new Uint16Array(W * H), dn = new Uint16Array(W * H);
  for (let x = 0; x < W; x++) { for (let y = 0; y < H; y++) up[y * W + x] = open2(x, y) ? (y ? up[(y - 1) * W + x] : 0) + 1 : 0; for (let y = H - 1; y >= 0; y--) dn[y * W + x] = open2(x, y) ? (y < H - 1 ? dn[(y + 1) * W + x] : 0) + 1 : 0; }
  const mid = (x, y) => { const u = up[y * W + x], d = dn[y * W + x]; return u && u + d - 1 >= 7 && Math.abs(u - d) <= 2 && open2(x, y + 1) && ![1, 2, 3, 4].some(k => look.get(x + ',' + (y - k)) === 'c'); };
  for (let y = 2; y < H - 2; y++) {
    let x = 0;
    while (x < W) {
      if (!mid(x, y)) { x++; continue; }
      let e = x; while (e < W && mid(e, y)) e++;
      if (e - x >= 12) {
        for (let i = x; i < e; i++) { paint(i, y, 'c'); paint(i, y + 1, 'c'); }
        for (let i = x + 3; i < e - 2; i += 8) { if (free(i, y - 1)) put('o_lamp', i + .5, y - .1); if (i + 4 < e - 2 && free(i + 4, y - 1)) put('bn_wood_f', i + 4.5, y - .05); }
        for (let i = x; i < e; i++) for (let j = y - 2; j <= y + 3; j++) if (i >= 0 && j >= 0 && j < H) busy[j * W + i] = busy[j * W + i] || (j === y - 1 || j === y + 2 ? 1 : 0);
      }
      x = e;
    }
  }
  // 🌸 lake shores: a tidy ring of blossom trees and lamps round each pond's stone edge (evenly spaced, nothing random)
  const wetNear = (x, y) => { for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) if ('sw'.includes(at(x + i, y + j))) return true; return false; };
  const shore = [];
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) if (free(x, y) && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([i, j]) => at(x + i, y + j) === 'c') && wetNear(x, y)) shore.push([x, y]);
  let si = 0;
  for (const [x, y] of shore) {
    if (shore.some(q => q.used && Math.hypot(q[0] - x, q[1] - y) < 4.5) || near(x + .5, y + .95)) continue;
    const k = si++ % 3 === 2 ? 'o_lamp' : (si % 2 ? 'tree_pink' : 'tree_white');
    put(k, x + .5, y + .95, k === 'o_lamp' ? 0 : .85); mark(x, y, 1); shore.find(q => q[0] === x && q[1] === y).used = 1;
  }
  // 🌳 empty lawns: one small scene per open 5x5 patch (about every other patch, so the grass still breathes)
  const SCENES = [
    [['bn_wood_f', 0, 0], ['o_flowerbed', 1.6, -.2], ['o_lamp', -1.3, -.3]],
    [['o_woodtable', 0, 0], ['o_parasol', 0, -.15], ['bush2', 1.8, -.6]],
    [['tree_oak', 0, 0], ['tree_pink', 1.7, .8], ['bush', -1.2, .9]],
    [['o_fountain3', 0, 0], ['o_potflower', -1.4, .2], ['o_potflower', 1.4, .2]],
    [['tree', 0, 0], ['bn_stone_f', 1.5, 1], ['o_grass', -1.1, .6]],
    [['o_flowerbed', 0, 0], ['o_flowerbed', 1.9, 0], ['o_birdstatue', .95, -.9]],
    [['tree_white', 0, 0], ['tree_cone', 1.6, .5], ['rock', .6, 1.4]],
  ];
  for (const r of areas.filter(r => r.id !== 'town')) for (let gy = r.y + 1; gy + 5 <= r.y + r.h - 1; gy += 6) for (let gx = r.x + 1; gx + 5 <= r.x + r.w - 1; gx += 6) {
    if (h32(gx, gy, 7) < .35) continue;
    let open = true; for (let j = gy; j < gy + 5 && open; j++) for (let i = gx; i < gx + 5; i++) if (!free(i, j)) { open = false; break; }
    if (!open) continue;
    const sc = SCENES[Math.floor(h32(gx, gy, 3) * SCENES.length)], ox = gx + 2.5, oy = gy + 3;
    for (const [s, dx, dy] of sc) put(s, ox + dx, oy + dy);
  }
  const lk = []; for (const [k, ch] of look) { const [x, y] = k.split(',').map(Number); lk.push(x, y, ch); }
  return { look: lk, props };
}

module.exports = { build, WALK };
