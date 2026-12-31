// เมืองเดิม 256 ช่องแรก (OW) + ฝั่งตะวันออก (east.js): ต่อจากแบบห้องสำเร็จ · มีแต่ข้อมูล ไม่มีภาพ · solid ใช้เลขเดียวกับ ../map.js
// แบบห้องเขียนเป็นตัวอักษร แถวล่างสุด = หน้าบ้าน · ตัวอักษรเดียวกันที่ติดกัน = ของชิ้นเดียว
(root => {
const RM = typeof module !== 'undefined' ? require('./rooms.js') : root.ROOMS, SO = typeof module !== 'undefined' ? require('./south.js') : root.SOUTH, LO = typeof module !== 'undefined' ? require('./upper.js') : root.LOFT, CP = typeof module !== 'undefined' ? require('./cop.js') : root.COP, SC = typeof module !== 'undefined' ? require('./school.js') : root.SCHOOL, ET = typeof module !== 'undefined' ? require('./estate.js') : root.ESTATE, FU = typeof module !== 'undefined' ? require('./fuel.js') : root.FUEL, PY = typeof module !== 'undefined' ? require('./paddy.js') : root.PADDY, EA = typeof module !== 'undefined' ? require('./east.js') : root.EAST, W = 512, H = 384, OW = 256;
// ตัวอักษร: [ภาพ, solid, ชื่อตู้ (มี = ค้นได้)]
const PIECE = { s: ['sofa', 3, 'ใต้โซฟา'], t: ['table', 3], c: ['cab', 4, 'ตู้'], b: ['bed', 3], k: ['sink', 3, 'ครัว'], f: ['fridge', 4, 'ตู้เย็น'], a: ['altar', 4], h: ['shelf', 4, 'ชั้นวางของ'], o: ['counter', 3, 'หลังเคาน์เตอร์'], r: ['rack', 4, 'ชั้นเหล็ก'], x: ['crate', 4, 'ลังไม้'], j: ['jar', 3], u: ['chair', 3], e: ['bench', 3, 'โต๊ะช่าง'], l: ['pew', 3], v: ['stairs', 3], g: ['ctrl', 3], i: ['bars', 3], n: ['sdesk', 3] };
const T = {
  // ห้องแถว 9 x 13
  row1: ['####D####', '#k.....j#', '#k.....f#', '#......t#', '#.......#', '###d#####', '#bb....c#', '#bb....c#', '#.......#', '#s......#', '#s..tt..#', '#s......#', '##WWDWW##'],
  row2: ['####D####', '#j.....k#', '#.t....k#', '#......f#', '#####d###', '#c....bb#', '#c....bb#', '#.......#', '####.####', '#......s#', '#.tt...s#', '#......s#', '##WWDWW##'],
  shop: ['####D####', '#r.xx..k#', '#r.....k#', '#r......#', '###d#####', '#hhhh.f.#', '#.....f.#', '#.......#', '#hhhh...#', '#.......#', '#ooo....#', '#.......#', '##WWDWW##'],
  barber: ['####D####', '#k....bb#', '#k....bb#', '#f......#', '###d#####', '#c.....u#', '#c......#', '#......u#', '#.......#', '#s......#', '#s....oo#', '#s......#', '##WWDWW##'],
  // บ้านไม้
  wood1: ['####W###D###', '#bb..#....j#', '#bb..#....k#', '#....d....k#', '#c...#....f#', '#c...###.###', '###d##.....#', '#......tt..#', '#s.........#', '#s...a.....#', '#s.........#', '###W##D##W##'],
  wood2: ['##W###D####', '#bb#.....j#', '#bb#.....k#', '#..#.....k#', '#..d....f.#', '#c.#......#', '#c.#..tt..#', '####......#', '#........s#', '#........s#', '#..aa....s#', '##WW##D#W##'],
  big: ['###W##D###W####', '#bb..#...#..bb#', '#bb..d...d..bb#', '#....#...#....#', '#c...#...#...c#', '#c...#...#...c#', '######...######', '#k............#', '#k..ttt......s#', '#f...........s#', '#j...ttt.....s#', '#......aa.....#', '##WW##D##WWW###'],
  // ร้านกว้าง
  mart: ['######D########', '#r.xx....#...k#', '#r.......d...k#', '#r..xx...#.bb.#', '#####d####.bb.#', '#.........#####', '#.hhhh.hhhh...#', '#.............#', '#.hhhh.hhhh.f.#', '#...........f.#', '#.hhhh........#', '#.........ooo.#', '#WWW##DD##WWW##'],
  garage: ['#####D##########', '#ee....#.r....r#', '#......d.r....r#', '#......#.r....r#', '########.......#', '#eee...........#', '#..........xx..#', '#..........xx..#', '#..............#', '#r.............#', '#r.............#', '#r.........ooo.#', '##W####DDD###W##'],
  food: ['######D####', '#k.xx....f#', '#k.......f#', '#........j#', '####d######', '#ooo......#', '#.........#', '#.tt...tt.#', '#.........#', '#.tt...tt.#', '#.........#', '##WW#D#WW##'],
  clinic: ['#####D#####', '#bb.#..r..#', '#bb.d..r..#', '#...#..r..#', '#####d#####', '#c........#', '#c..ooo...#', '#.........#', '#ll....ll.#', '#.........#', '##WW#D#WW##'],
  store: ['#######D########', '#xx..xx..xx..rr#', '#xx..xx..xx....#', '#..............#', '#..............#', '#xx..xx..xx..r.#', '#xx..xx..xx..r.#', '#............r.#', '#..............#', '#..............#', '#e.............#', '#######DD#######'],
  hall: ['######D######', '#g..c#.....k#', '#...c#.....k#', '#.t..#.....f#', '###d####d####', '#...........#', '#.ll.ll.ll..#', '#...........#', '#.ll.ll.ll..#', '#...........#', '##WW##D##WW##'],
  // วัด
  vihara: ['#######D#######', '#.............#', '#.x...aaa...x.#', '#.............#', '#.............#', 'W.............W', '#.............#', '#.............#', 'W.............W', '#.............#', '#.............#', 'W.............W', '#.............#', '#.............#', '######DDD######'],
  // บนน้ำ: เรือนแพ แพขายน้ำมัน
  raft: ['###W###W###', '#c..#....h#', '#c..d....h#', '#...#..t..#', '#s..#....j#', '#s..#..x..#', '##W###D##W#'],
  pump: ['#######', '#r...x#', '#r...x#', '#oo...#', '##WDW##'],
  kuti: ['##W###D##', '#bb....j#', '#bb.....#', '#......k#', '#c.....k#', '#c......#', '###D##W##'],
};
Object.assign(T, SO.T, LO.T, CP.T, SC.T, ET.T, FU.T, PY.T, EA.T);
// lay = ชุดผังในบ้าน: 1 ชุดเดิม (เมืองที่เริ่มก่อน 30 ธ.ค.) · 2 หลายแบบ (rooms.js) · ฝั่งตะวันออกใช้หลายแบบเสมอ
const make = (lay = 1) => {
  const fam = {};
  const solid = new Uint8Array(W * H), tint = new Uint8Array(W * H), floor = Array(W * H).fill('grass'), props = [], doors = [], boxes = [], roofs = [], signs = [], lamps = [], builds = [], beds = [], taps = [], wires = [], fish = [];
  let edge = OW; const at = (x, y) => y * W + x, fill = (x0, y0, x1, y1, f) => { for (let y = Math.max(0, y0); y <= Math.min(H - 1, y1); y++) for (let x = Math.max(0, x0); x <= Math.min(edge - 1, x1); x++) f(at(x, y), x, y); };
  const fl = (x0, y0, x1, y1, k) => fill(x0, y0, x1, y1, i => { floor[i] = k; }), so = (x0, y0, x1, y1, v) => fill(x0, y0, x1, y1, i => { solid[i] = v; });
  const prop = (k, x, y, w, h, v, o) => { if (v) so(x, y, x + w - 1, y + h - 1, v); const p = { k, x, y, w, h, v, ...o }; props.push(p); return p; };
  const box = (name, x, y, w, h, loot, b = -1) => { const o = { id: boxes.length, name, x, y, w, h, loot, b, items: null, n: 0 }; boxes.push(o); return o; };
  const h2 = (x, y, s = 0) => { let n = Math.imul(x * 374761393 + y * 668265263 + s * 974711, 1274126177); n ^= n >>> 15; return ((Math.imul(n, 2246822519) ^ n >>> 13) >>> 0) / 4294967296; };
  // วางอาคาร: t แบบ · n ชื่อ · loot ชนิดของ · up = หันหน้าขึ้นเหนือ
  const put = (t, x, y, o = {}) => {
    const fk = t === 'row2' ? 'row1' : t, nth = fam[fk] = (fam[fk] ?? -1) + 1; let g = (lay > 1 || x >= OW) && RM.grid(T, t, nth) || T[t]; if (o.up) g = g.slice().reverse(); if (o.fx) g = g.map(r => [...r].reverse().join('')); const w = g[0].length, h = g.length, id = builds.length, b = { id, t, n: o.n || 'บ้าน', loot: o.loot || 'home', x, y, w, h, col: o.col ?? id % 6, wood: /^wood|^big|^kuti/.test(t) ? 1 : 0, story: o.story || '' }; Object.defineProperty(b, 'g', { value: g }); builds.push(b); const seen = new Set();
    const F = o.fl || (b.wood ? 'tileP' : t === 'vihara' ? 'tileR' : t === 'store' || t === 'garage' ? 'tileC' : id % 3 === 1 ? 'tileR' : id % 3 ? 'tileW' : 'tileG');
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const c = g[j][i], X = x + i, Y = y + j, k = at(X, Y); floor[k] = F; solid[k] = 0; tint[k] = b.wood ? 7 : t === 'vihara' ? 8 : 1 + b.col; if (c === '#') { solid[k] = 1; continue; } if (c === '.') continue;
      const out = j === 0 || j === h - 1 || i === 0 || i === w - 1, front = o.up ? j === 0 : j === h - 1, side = i === 0 || i === w - 1 || g[j][i - 1] !== '#' && g[j][i + 1] !== '#' && !'DdW'.includes(g[j][i - 1]) ? 1 : 0;
      if (c === 'D' || c === 'd') { doors.push({ x: X, y: Y, open: 0, hp: 200, max: 200, broken: 0, bd: 0, b: id, side, out: out ? 1 : 0, front: front ? 1 : 0, name: out ? front ? 'ประตูหน้า' : 'ประตูหลัง' : 'ประตู' }); continue; }
      if (c === 'W') { doors.push({ x: X, y: Y, open: 0, hp: 30, max: 30, broken: 0, bd: 0, b: id, side, out: 1, win: 1, name: 'หน้าต่าง' }); continue; }
      if (seen.has(j * 99 + i)) continue; let pw = 1, ph = 1; while (g[j][i + pw] === c) pw++; while (g[j + ph] && g[j + ph].slice(i, i + pw) === c.repeat(pw)) ph++; for (let q = 0; q < ph; q++) for (let r = 0; r < pw; r++) seen.add((j + q) * 99 + i + r);
      const [art, v, name] = PIECE[c], p = prop(art, X, Y, pw, ph, v, { fx: X - x > w / 2 ? 1 : 0, b: id }); if (name) p.box = box(name, X, Y, pw, ph, c, id).id;
      if (c === 'b') beds.push({ x: X + pw / 2, y: Y + ph / 2, b: id }); if (c === 'k' || c === 'j') taps.push({ x: X + .5, y: Y + .5, k: c === 'k' ? 'tap' : 'jar', b: id, left: c === 'j' ? 5 : 0 });
    }
    roofs.push({ x, y, w, h, b: id, col: b.col, wood: b.wood, t }); if (o.sign) signs.push({ x: x + 1, y: o.up ? y : y + h - 1, w: w - 2, t: o.sign, i: id, up: o.up ? 1 : 0 });
    return b;
  };
  const row = (x, y, up, L) => { for (const o of L) { const b = put(o.t, x, y, { ...o, up }); x += b.w - 1; } };

  // ---------- พื้น ถนน คลอง ----------
  fl(0, 0, OW - 1, 4, 'grass'); fl(0, 6, OW - 1, 19, 'water'); so(0, 6, OW - 1, 19, 5); fl(4, 20, 171, 21, 'walk');
  for (const [x0, y0, x1, y1] of [[49, 22, 171, 64], [49, 75, 171, 136]]) fl(x0, y0, x1, y1, 'yard');
  fl(49, 147, 111, 163, 'yard'); fl(121, 147, 171, 170, 'dirt'); fl(181, 22, 251, 64, 'dirt');
  fl(172, 20, 179, 238, 'water'); so(172, 20, 179, 238, 5); fl(150, 239, 200, 250, 'water'); so(150, 239, 200, 250, 5);
  const roads = []; const road = (x0, y0, x1, y1) => { fl(x0, y0, x1, y1, 'road'); so(x0, y0, x1, y1, 0); roads.push([x0, y0, x1, y1]); };
  for (const y of [65, 137, 205]) { fl(4, y, 251, y, 'walk'); fl(4, y + 9, 251, y + 9, 'walk'); } for (const x of [39, 111, 215]) { const y0 = x === 215 ? 66 : 22; fl(x, y0, x, 251, 'walk'); fl(x + 9, y0, x + 9, 251, 'walk'); }
  so(172, 65, 179, 74, 0); so(172, 137, 179, 146, 0); so(172, 205, 179, 214, 0); for (const y of [65, 137, 205]) { prop('rail', 172, y, 8, 1, 2); prop('rail', 172, y + 9, 8, 1, 2); }
  for (const y of [66, 138, 206]) road(4, y, 251, y + 7); for (const x of [40, 112]) road(x, 22, x + 7, 251); road(216, 66, 223, 251);

  // ---------- ตลาดริมคลอง ----------
  for (const y of [26, 31, 36, 41]) for (let x = 52; x <= 96; x += 6) { const p = prop('stall', x, y, 4, 1, 3, { i: (x + y) % 5 }); if (h2(x, y) < .6) p.box = box('แผงตลาด', x, y, 4, 1, 'stall').id; }
  signs.push({ x: 66, y: 23, w: 16, t: 'ตลาดเช้าท่าน้ำ', i: 2, free: 1 }); prop('crate', 101, 25, 2, 2, 4, { box: box('ลังไม้', 101, 25, 2, 2, 'x').id }); prop('crate', 103, 34, 2, 2, 4, { box: box('ลังไม้', 103, 34, 2, 2, 'x').id });
  put('store', 122, 24, { n: 'โกดังตลาด', loot: 'store', up: 0, sign: 'โกดังตลาด' }); put('food', 144, 25, { n: 'ร้านก๋วยเตี๋ยวเรือ', loot: 'food', up: 1, sign: 'ก๋วยเตี๋ยวเรือ' }); put('food', 158, 25, { n: 'ร้านข้าวต้ม', loot: 'food', up: 1, sign: 'ข้าวต้มโต้รุ่ง' });
  // ---------- ห้องแถวริมถนน ----------
  row(50, 52, 0, [{ t: 'row1' }, { t: 'shop', n: 'ร้านขนมจีน', loot: 'grocery', sign: 'ขนมจีนป้าน้อย' }, { t: 'row2' }, { t: 'row1' }, { t: 'shop', n: 'ร้านผ้า', loot: 'cloth', sign: 'ผ้าม้วน ผ้าตัด' }, { t: 'row2' }, { t: 'row1' }]);
  row(122, 52, 0, [{ t: 'row2' }, { t: 'shop', n: 'ร้านวัสดุก่อสร้าง', loot: 'tools', sign: 'วัสดุก่อสร้าง' }, { t: 'row1' }, { t: 'row2' }]);
  row(50, 75, 1, [{ t: 'row1' }, { t: 'shop', n: 'ร้านชำป้าแดง', loot: 'grocery', sign: 'ร้านชำ ป้าแดง', story: 'grocer' }, { t: 'row2', n: 'บ้านเรา', col: 2 }, { t: 'row1' }, { t: 'barber', n: 'ร้านตัดผม', loot: 'home', sign: 'ตัดผมชาย', story: 'barber' }, { t: 'row2' }, { t: 'shop', n: 'ร้านยา', loot: 'drug', sign: 'ร้านขายยา' }]);
  row(50, 124, 0, [{ t: 'row2' }, { t: 'row1' }, { t: 'shop', n: 'ร้านเครื่องครัว', loot: 'kitchen', sign: 'หม้อ กระทะ ถัง' }, { t: 'row2' }, { t: 'row1' }]);
  put('garage', 122, 124, { n: 'อู่ช่างหมึก', loot: 'garage', sign: 'อู่ช่างหมึก' }); put('clinic', 146, 126, { n: 'คลินิกหมออ้อย', loot: 'clinic', sign: 'คลินิก' }); put('mart', 122, 75, { n: 'มินิมาร์ต', loot: 'grocery', up: 1, sign: 'มินิมาร์ต 24 ชม.' }); put('food', 146, 75, { n: 'ร้านข้าวแกง', loot: 'food', up: 1, sign: 'ข้าวแกง' });
  row(50, 147, 1, [{ t: 'row1' }, { t: 'row2' }, { t: 'shop', n: 'ร้านซ่อมจักรยาน', loot: 'garage', sign: 'ปะยาง ซ่อมจักรยาน' }]); put('hall', 90, 147, { n: 'ศาลาประชาคม', loot: 'hall', up: 1, sign: 'ศาลาประชาคม' }); put('store', 130, 147, { n: 'โรงสีข้าว', loot: 'mill', up: 1, sign: 'โรงสี' });
  // ---------- บ้านไม้ ----------
  for (const [t, x, y, o] of [['wood1', 8, 24], ['wood2', 24, 40, { fx: 1 }], ['wood2', 9, 80, { up: 1 }], ['wood1', 24, 96], ['wood1', 8, 118, { fx: 1 }], ['big', 14, 160, { n: 'บ้านงานแต่ง', story: 'wedding' }], ['wood2', 10, 184], ['wood1', 186, 80, { up: 1 }], ['wood2', 200, 104, { fx: 1 }], ['wood1', 185, 122], ['wood1', 230, 84, { up: 1 }], ['wood2', 232, 116], ['wood2', 188, 156, { up: 1 }], ['wood1', 232, 160, { fx: 1 }], ['wood1', 60, 220, { up: 1 }], ['wood2', 130, 222, { up: 1 }], ['wood1', 228, 222, { up: 1 }]]) put(t, x, y, { n: 'บ้านไม้', ...o });
  // ---------- วัด ----------
  const vh = put('vihara', 206, 34, { n: 'วิหาร', loot: 'temple', sign: '' }); fl(200, 50, 226, 62, 'walk'); prop('chedi', 211, 24, 5, 5, 1); for (const [x, y] of [[186, 26], [186, 40], [238, 28]]) put('kuti', x, y, { n: 'กุฏิ', loot: 'temple' }); prop('well', 230, 44, 2, 2, 3); taps.push({ x: 231, y: 45, k: 'jar', b: -1, left: 999 });
  prop('bell', 200, 56, 1, 1, 3); prop('shrine', 246, 60, 1, 1, 3); fl(230, 50, 244, 58, 'tileP'); for (const [x, y] of [[230, 50], [244, 50], [230, 58], [244, 58]]) so(x, y, x, y, 3); prop('pew', 233, 52, 3, 1, 3); prop('pew', 239, 52, 3, 1, 3); prop('pew', 233, 56, 3, 1, 3); void vh;

  // ---------- ของนอกบ้าน ----------
  const clear = (x, y, w, h) => { for (let j = y - 1; j <= y + h; j++) for (let i = x - 1; i <= x + w; i++) if (solid[at(i, j)]) return false; return !props.some(p => p.x < x + w && p.x + p.w > x && p.y < y + h && p.y + p.h > y); };
  for (const [k, x, y, c] of [['car', 56, 68, '#6b7f8c'], ['pickup', 74, 71, '#7a3a30'], ['tuk', 92, 67], ['car', 128, 70, '#a39a80'], ['pickup', 150, 67, '#3f5f6b'], ['car', 190, 71, '#7d5a94'], ['car', 20, 68, '#8a8f86'], ['car', 60, 140, '#a8402e'], ['tuk', 84, 143], ['pickup', 103, 139, '#4e6b45'], ['car', 140, 143, '#6b7f8c'], ['pickup', 196, 140, '#7a3a30'], ['car', 28, 142, '#a39a80'], ['car', 80, 208, '#34608a'], ['pickup', 160, 211, '#8a8f86'], ['car', 236, 208, '#a8402e']]) { const w = k === 'pickup' ? 5 : k === 'car' ? 4 : 3; if (clear(x, y, w, 2)) prop(k, x, y, w, 2, k === 'pickup' ? 4 : 3, { c, box: box('ท้ายรถ', x, y, w, 2, 'car').id }); }
  for (const b of builds) { const f = doors.find(d => d.b === b.id && d.front && !d.win), up = f && f.y === b.y; if (!f) continue; const y = up ? b.y - 1 : b.y + b.h; for (const x of [f.x + 2, f.x - 3]) if (h2(x, y, 5) < .55 && clear(x, y, 2, 1) === false && !solid[at(x, y)] && !solid[at(x + 1, y)] && 'walk yard dirt grass'.includes(floor[at(x, y)])) { prop('pots', x, y, 2, 1, 3, { box: box('กระถาง', x, y, 2, 1, 'pots', b.id).id }); break; } }
  for (let x = 52; x < 110; x += 9) { if (clear(x, 90, 1, 1)) prop('bin', x, 90, 1, 1, 3, { box: box('ถังขยะ', x, 90, 1, 1, 'bin').id }); if (clear(x + 3, 120, 1, 1)) prop('bin', x + 3, 120, 1, 1, 3, { box: box('ถังขยะ', x + 3, 120, 1, 1, 'bin').id }); }
  prop('wash', 66, 96, 3, 1, 3); prop('wash', 84, 112, 3, 1, 3); prop('crate', 95, 100, 2, 2, 4, { box: box('ลังไม้', 95, 100, 2, 2, 'x').id }); prop('bike', 72, 102, 2, 1, 3); prop('bike', 128, 92, 2, 1, 3);
  for (let x = 54; x < 108; x += 11) if (clear(x, 105, 3, 1)) prop('stall', x, 105, 3, 1, 3, { i: x % 5, box: box('แผงขายของ', x, 105, 3, 1, 'stall').id });
  // สมุนไพรและผักริมรั้ว โผล่ใหม่ทุกวัน
  for (const [x, y] of [[12, 44], [22, 60], [18, 100], [32, 116], [10, 140], [30, 180], [14, 200], [190, 98], [204, 122], [236, 100], [246, 134], [192, 176], [240, 180], [70, 238], [140, 236], [236, 240], [194, 60], [248, 40], [90, 190], [150, 190]]) if (!solid[at(x, y)]) box('แปลงผักสวนครัว', x, y, 2, 1, 'herb').grow = 1, props.push({ k: 'herb', x, y, w: 2, h: 1, v: 0, box: boxes.length - 1 });
  for (const x of [20, 76, 100, 160]) { fl(x, 17, x + 3, 21, 'tileP'); so(x, 17, x + 3, 21, 0); fish.push({ x: x + 1.5, y: 17.6, n: 4 }); }
  // เสา สายไฟ ไฟถนน
  const pole = (x, y) => { if (!solid[at(x, y)]) { prop('pole', x, y, 1, 1, 3); lamps.push({ x: x + .5, y: y + .5, r: 7.5, st: 1, flick: h2(x, y) < .2 ? 1 : 0 }); return 1; } return 0; };
  for (const y of [65, 137, 205]) { let o = null; for (let x = 12; x < 250; x += 17) { if (x > 170 && x < 181) continue; if (pole(x, y)) { if (o != null) wires.push([o + .5, y + .5, x + .5, y + .5]); o = x; } } }
  for (const x of [39, 111]) { let o = null; for (let y = 30; y < 250; y += 18) if (pole(x, y)) { if (o != null) wires.push([x + .5, o + .5, x + .5, y + .5]); o = y; } }
  prop('speaker', 110, 138, 1, 1, 3); lamps.push({ x: 213.5, y: 42, r: 6, warm: 1 }, { x: 65, y: 33, r: 6, st: 1, flick: 1 }, { x: 86, y: 33, r: 6, st: 1 });
  // ต้นไม้: ริมคลอง สวน รอบวัด และแนวป่าปิดขอบแผนที่
  const near = (x, y) => { for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) if ((floor[at(x + i, y + j)] || '')[0] === 't') return true; return false; };
  const tree = (x, y, k = 'tree') => { if (clear(x, y, 1, 1) && !near(x, y) && !'road walk water'.includes(floor[at(x, y)]) && floor[at(x, y)][0] !== 't') prop(k, x, y, 1, 1, 4); };
  for (let y = 24; y < 250; y += 5) for (let x = 6; x < 250; x += 5) { const f = floor[at(x, y)]; if (f !== 'grass' && f !== 'dirt') continue; const q = h2(x, y, 9), X = x + Math.floor(h2(x, y, 3) * 4), Y = y + Math.floor(h2(x, y, 4) * 4); if (q < (f === 'grass' ? .3 : .1)) tree(X, Y, h2(x, y, 6) < .35 ? 'palm' : 'tree'); }
  for (let i = 0; i < 256; i++) for (const [x, y] of [[i, 0], [i, 1], ...((i > 38 && i < 49) || (i > 110 && i < 121) || (i > 214 && i < 225) ? [] : [[i, 254], [i, 255]]), [0, i], [1, i], [254, i], [255, i]]) { if (floor[at(x, y)] !== 'water') { solid[at(x, y)] = 4; if ((x + y) % 3 === 0) props.push({ k: 'tree', x, y, w: 1, h: 1, v: 4 }); } }
  for (const y of [66, 138, 206]) for (const x of [3, 252]) prop('block', x, y, 1, 8, 4);
  so(0, 2, 3, 253, 4); so(252, 2, 253, 253, 4);

  // ---------- ที่ที่ไปได้ทางน้ำเท่านั้น (ต้องอยู่ท้ายสุด เลขตู้และเลขบ้านในเซฟเก่าจะได้ไม่เลื่อน) ----------
  const decks = [65, 137, 205].map(y => [172, y, 179, y + 9]), isles = [], isle = (x0, y0, x1, y1, n) => { isles.push([x0, y0, x1, y1, n]); fl(x0, y0, x1, y1, 'tileP'); so(x0, y0, x1, y1, 0); }, chest = (name, art, x, y, w, h, loot) => prop(art, x, y, w, h, art === 'drum' ? 3 : 4, { box: box(name, x, y, w, h, loot).id });
  isle(38, 6, 53, 14, 2); put('raft', 40, 7, { n: 'เรือนแพ', loot: 'raft', fl: 'tileP', story: 'raft' }).raft = 1; prop('pots', 50, 14, 2, 1, 0); prop('wash', 39, 14, 3, 1, 0);
  isle(122, 6, 137, 13, 1); put('pump', 124, 6, { n: 'แพน้ำมัน', loot: 'pump', fl: 'tileP', sign: 'น้ำมันเรือ' }).raft = 1; for (const [x, y] of [[133, 7], [135, 9], [133, 11]]) chest('ถังน้ำมัน', 'drum', x, y, 1, 1, 'drum');
  isle(212, 9, 230, 13, 2); prop('barge', 210, 8, 23, 7, 0); for (const [x, y] of [[214, 9], [217, 9], [220, 9], [214, 12], [220, 12], [224, 9]]) chest('ลังข้าว', 'crate', x, y, 2, 2, 'sack');
  { const n = isles.length; isle(184, 242, 194, 247, 1); void n; for (let y = 241; y <= 248; y++) for (let x = 182; x <= 196; x++) { const i = at(x, y), on = ((x + .5 - 189.5) / 6.6) ** 2 + ((y + .5 - 245) / 3.9) ** 2 < 1; floor[i] = on ? 'grass' : 'water'; solid[i] = on ? 0 : 5; } isles[n] = [182, 241, 196, 248, 1]; }
  prop('shrine', 189, 243, 1, 1, 3); prop('tree', 185, 244, 1, 1, 4); prop('palm', 193, 246, 1, 1, 4); chest('หีบไม้', 'crate', 191, 243, 2, 2, 'isle'); { const b = box('แปลงผักสวนครัว', 186, 246, 2, 1, 'herb'); b.grow = 1; prop('herb', 186, 246, 2, 1, 0, { box: b.id }); }
  // กลางน้ำปลาชุม ต้องพายเรือไป
  for (const [x, y] of [[64.5, 12.5], [112.5, 11.5], [200.5, 12.5], [176, 104.5], [176, 178.5], [166.5, 244.5]]) fish.push({ x, y, n: 6, deep: 1 });

  // เมืองล่าง
  const south = SO.build({ W: OW, H, floor, solid, at, fl, so, fill, prop, box, put, row, road, clear, tree, pole, signs, wires, lamps, h2, props, south: builds.length });
  // ชั้น 2 ของห้องแถว (ต่อท้ายสุดเสมอ)
  const upper = builds.length, loft = LO.build({ fl, so, prop, box, put, builds, taps, lay }, south.steps);

  // โรงพัก โรงเรียน: เตรียมไว้ก่อน วางลงจริงตอนท้ายของการสร้างเมือง (site.js land)
  edge = W; fl(OW, 342, W - 1, H - 1, 'void'); so(OW, 0, W - 1, H - 1, 4); const K = { W, at, floor, solid, tint, fl, so, prop, box, put, L: { props, doors, boxes, roofs, signs, lamps, builds, beds, taps, wires } }, cop = CP.build(K), school = SC.build(K, [cop.cop]), estate = ET.build(K, [cop.cop, school.sch]), fuel = FU.build(K, [cop.cop, school.sch, estate.est]), paddy = PY.build(K, [cop.cop, school.sch, estate.est, fuel.gs]), east = EA.build({ ...K, clear, h2 }, [cop.cop, school.sch, estate.est, fuel.gs, paddy.pd]);

  const home = builds.find(b => b.n === 'บ้านเรา');
  return { W, H, lay, solid, tint, floor, props, doors, boxes, roofs, signs, lamps, builds, beds, taps, wires, fish, roads, decks, isles, home: home.id, ...south, ...loft, ...cop, ...school, ...estate, ...fuel, ...paddy, ...east, upper, siren: null, radio: { x: -9, y: -9 },
    start: { x: home.x + 4.5, y: home.y + 6.5 }, starts: [[214, 47], [15, 34], [237, 122], [66, 226], [193, 163]], stairs: { x: -9, y: -9 }, ctrl: { x: 91.5, y: 156 }, speaker: { x: 110.5, y: 138.5 },
    // ผู้ติดเชื้อกลางแจ้ง [จำนวน, x0, y0, x1, y1]
    zones: [[26, 50, 23, 108, 48], [8, 120, 40, 168, 50], [12, 42, 65, 170, 74], [10, 50, 89, 110, 122], [6, 122, 90, 168, 122], [12, 42, 137, 170, 146], [5, 121, 160, 168, 200], [6, 50, 162, 110, 202], [3, 6, 22, 36, 62], [3, 6, 78, 36, 134], [3, 6, 150, 36, 203], [3, 182, 76, 214, 135], [3, 226, 76, 248, 136], [2, 182, 22, 250, 62], [3, 182, 148, 248, 203], [4, 6, 206, 250, 250], ...south.zones] };
};
const TMAP = { make, W, H }; if (typeof module !== 'undefined') module.exports = TMAP; else root.TMAP = TMAP;
})(typeof window !== 'undefined' ? window : globalThis);
