// เมืองล่าง: โรงพยาบาล หอพัก และห้องแถวหน้าโรงพยาบาล (แถว 252 ลงไป) · ต่อท้ายแมพเดิม พิกัดกับเลขของเดิมไม่เลื่อน เซฟเก่าจึงใช้ได้ · มีแต่ข้อมูล ไม่มีภาพ
// ชั้น 2 ชั้น 3 และดาดฟ้าวางไว้ใต้แมพ (แถว 356 ลงไป) ห่างกันเกินหนึ่งจอ เดินถึงกันด้วยบันได (m.steps) เท่านั้น
(root => {
const TOWN = 342, HOSP = 'โรงพยาบาลบางเงียบ';   // แถวสุดท้ายของเมือง ต่ำกว่านี้เป็นชั้นบนของตึก
const F = s => { const L = s.trim().split('\n').map(r => r.trim()); for (const r of L) if (r.length !== L[0].length) throw new Error('แบบห้องกว้างไม่เท่ากัน: ' + r); return L; };
const T = {
  hosp1: F(`
    ####D####W##W######WW###WW#######D##
    #ee....xx#r.r..r.c#bb..bb..c#.vv...#
    #......xx#r.r..r.c#bb..bb..c#.vv...#
    #........#r.r..r..#.........#.vv...#
    #r.......#r.r..r..#bb..bb..c#......#
    #r.......#........#bb..bb..c#......#
    #........#oooo....#.........#......#
    ####d#########d#######d#######dd####
    #..ll......ll..........ll......ll..#
    #..................................#
    ###d########d#####................##
    #bb.....c#bb.....c#.ll.ll.ll.......#
    #bb.....c#bb.....c#................#
    #....tt..#....tt..#.ll.ll.ll...oooo#
    #.u......#.u......#................#
    ###################.ll.ll.ll......c#
    #.................d................#
    #.tt...tt...tt...f#.ll.ll.ll.......#
    #................f#................#
    #.tt...tt...tt...k#.............hhh#
    #................k#................#
    ##WWWW##WWWW##WWWW##WW##DDDD##WWWW##`),
  hosp2: F(`
    ####################################
    #bb..bb..bb..bb..#bb..bb..bb#.vv...#
    #bb..bb..bb..bb..#bb..bb..bb#.vv...#
    #................#..........#.vv...#
    #..............u.#......u...#......#
    #bb..bb..bb..bb..#bb..bb...c#......#
    #bb..bb..bb..bb..#bb..bb...c#......#
    ########d###############d#####dd####
    #..ll..........ll..........ll......#
    #..................................#
    #####d####....oooooo......####d#####
    #vv......#....o....o......#r.r..r.c#
    #vv......#................#r.r..r.c#
    #vv......#....c.....c.....#r.r..r..#
    #........#................#........#
    #......xx#bb..bb..bb..bb..#bb....bb#
    #......xx#bb..bb..bb..bb..#bb....bb#
    ##########................##########
    #kj......d................d........#
    #k.......#bb..bb..bb..bb..#bb....bb#
    #f.......#bb..bb..bb..bb..#bb....bb#
    ####################################`),
  hosp3: F(`
    ####################################
    #bb.r.bb.r.bb.r..#ee.ee.ee.c#.vv...#
    #bb.r.bb.r.bb.r..#.........c#.vv...#
    #................#..........#.vv...#
    #................#ee.ee.ee..#......#
    #bb.r.bb.r.bb.r..#.........r#......#
    #bb.r.bb.r.bb.r..#.........r#......#
    ##########d############d######dd####
    #......xx............xx............#
    #..................................#
    ######d###########d###########d#####
    #vv......#.......tt......c#c..tt..c#
    #vv......#.......tt......c#c..tt..c#
    #vv......#................#........#
    #........#r..............r#hhh..hhh#
    #.......c#r..............r#........#
    #################d##################
    #..................................#
    #..................................#
    #s..tt......hhh.....tt....s......k.#
    #s........................s......k.#
    ####################################`),
  shaft: F(`
    ########
    #.vv...#
    #.vv...#
    #.vv...#
    #......#
    #......#
    ###DD###`),
  shaft2: F(`
    ######
    #....#
    #....#
    ##DD##`),
  dorm: F(`
    ####W###W###D###W###W####
    #bb..c#bb..c#.#bb..c#bb.#
    #bb..c#bb..c#.#bb..c#bb.#
    #....d.....#..#.....d..c#
    #k.t.#k.t..d..d.t..k#..k#
    ############..###########
    #......................u#
    ####d####d##..##d####d###
    #bb..c#bb..c#.#c..bb#c..#
    #bb..c#bb..c#.#c..bb#c..#
    #.....#.....#.#.....#...#
    #k.t..#k.t..#.#..t.k#t.k#
    ##W#####W##WDDW##W####W##`),
};
// ตู้ของเมืองล่าง (ชนิดของ) ต่อเข้า L ใน items.js
const LOOT = {
  'hosp.c': { n: [1, 3], of: [['aid', 4, 1, 2], ['alcohol', 2.5], ['fever', 2.5], ['cloth', 2, 1, 2], ['batt', 1]] }, 'hosp.r': { n: [1, 3], of: [['aid', 4, 1, 3], ['alcohol', 3], ['fever', 3, 1, 2], ['splint', 1], ['kit', .6]] }, 'hosp.h': { n: [1, 2], of: [['cloth', 3, 1, 3], ['batt', 2], ['snack', 1.5], ['tape', 1.5]] },
  'hosp.e': { n: [2, 3], of: [['wire', 3, 1, 2], ['tape', 3], ['tube', 2], ['alcohol', 2], ['batt', 2]] }, 'hosp.x': { n: [1, 2], of: [['water', 3, 1, 2], ['cloth', 2, 1, 3], ['aid', 2, 1, 2], ['rope', 1]] }, 'hosp.o': { n: [1, 2], of: [['batt', 2], ['snack', 2], ['coffee', 2], ['comm', .8], ['tape', 1]] }, 'hosp.f': { n: [1, 3], of: [['water', 4, 1, 2], ['sweet', 2], ['banana', 1]] },
  ambu: { n: [2, 3], of: [['aid', 4, 1, 2], ['alcohol', 2], ['splint', 2], ['fever', 1], ['batt', 1.5], ['cell', 1.6]] }, locker: { n: [1, 2], of: [['cloth', 2], ['snack', 2], ['batt', 2], ['coffee', 1.5], ['school', .8]] },
};
const FL2 = [6, 357], FL3 = [62, 357], ROOF = [130, 358, 46, 24];
function build(K) {
  // เลขบ้านหลังแรกของเมืองล่าง: เซฟเก่าใช้แยกว่าอะไรเพิ่งมี
  const { W, H, floor, solid, at, fl, so, fill, prop, box, put, row, road, clear, tree, pole, signs, wires, lamps, h2, props } = K;
  // ถนนสามสายทะลุลงมา ถนนโรงพยาบาลกับถนนท้ายเมืองตัดขวาง
  for (const x of [40, 112, 216]) { fl(x - 1, 252, x - 1, 334, 'walk'); fl(x + 8, 252, x + 8, 334, 'walk'); so(x - 1, 250, x + 8, 256, 0); }
  fl(49, 256, 110, 268, 'yard'); fl(121, 256, 214, 268, 'yard'); fl(49, 279, 110, 324, 'yard'); fl(121, 279, 214, 324, 'yard'); fl(225, 279, 250, 324, 'dirt');
  for (const y of [269, 325]) { fl(4, y, 251, y, 'walk'); fl(4, y + 9, 251, y + 9, 'walk'); } for (const y of [270, 326]) road(4, y, 251, y + 7); for (const x of [40, 112, 216]) road(x, 252, x + 7, 333);
  // ห้องแถวหน้าโรงพยาบาล
  row(50, 256, 0, [{ t: 'shop', n: 'ร้านดอกไม้', loot: 'home', sign: 'ดอกไม้เยี่ยมไข้' }, { t: 'row1' }, { t: 'shop', n: 'ร้านยาหน้าโรงพยาบาล', loot: 'drug', sign: 'ยา 24 ชั่วโมง' }, { t: 'row2' }, { t: 'shop', n: 'ร้านถ่ายเอกสาร', loot: 'locker', sign: 'ถ่ายเอกสาร' }, { t: 'row1' }, { t: 'row2' }]);
  row(122, 256, 0, [{ t: 'row1' }, { t: 'shop', n: 'ร้านไฟฟ้า', loot: 'tools', sign: 'อุปกรณ์ไฟฟ้า' }, { t: 'row2' }, { t: 'barber', n: 'ร้านตัดผมหญิง', sign: 'เสริมสวย' }, { t: 'row1' }]); put('mart', 172, 256, { n: 'มินิมาร์ตโรงพยาบาล', loot: 'grocery', sign: 'มินิมาร์ต' }); put('garage', 194, 256, { n: 'อู่ท้ายเมือง', loot: 'garage', sign: 'ซ่อมรถ เปลี่ยนแบต' });
  // โรงพยาบาล: ชั้นล่างอยู่กลางลาน หน้าตึกหันขึ้นเหนือ
  const south = K.south; const h1 = put('hosp1', 62, 289, { n: HOSP, loot: 'hosp', up: 1, sign: HOSP, fl: 'tileW', col: 5 }), h2f = put('hosp2', FL2[0], FL2[1], { n: 'โรงพยาบาล ชั้น 2', loot: 'hosp', up: 1, fl: 'tileW', col: 5 }), h3 = put('hosp3', FL3[0], FL3[1], { n: 'โรงพยาบาล ชั้น 3', loot: 'hosp', up: 1, fl: 'tileW', col: 5 });
  fl(62, 279, 97, 288, 'slab'); fl(84, 279, 91, 288, 'walk'); for (const [x, y] of [[64, 281], [71, 281], [99, 284]]) prop('ambu', x, y, 5, 2, 3, { box: box('ท้ายรถพยาบาล', x, y, 5, 2, 'ambu').id }); prop('car', 52, 282, 4, 2, 3, { c: '#8a8f86', box: box('ท้ายรถ', 52, 282, 4, 2, 'car').id }); prop('car', 52, 286, 4, 2, 3, { c: '#34608a', box: box('ท้ายรถ', 52, 286, 4, 2, 'car').id }); prop('pickup', 102, 290, 5, 2, 4, { c: '#4e6b45', box: box('ท้ายรถ', 102, 290, 5, 2, 'car').id });
  for (let x = 66; x < 96; x += 9) prop('wash', x, 317, 3, 1, 3); prop('shrine', 100, 280, 1, 1, 3); for (const y of [296, 301, 306]) prop('pots', 57, y, 2, 1, 3, { box: box('กระถาง', 57, y, 2, 1, 'pots').id });
  // หอพัก บ้านพักหมอ ร้านข้าว
  put('dorm', 126, 283, { n: 'หอพักพยาบาล', loot: 'locker', up: 1, sign: 'หอพักพยาบาล' }); put('dorm', 160, 283, { n: 'หอพักท้ายซอย', loot: 'home', up: 1, sign: 'ห้องว่าง รายเดือน' }); put('food', 192, 283, { n: 'ร้านข้าวต้มกะดึก', loot: 'food', up: 1, sign: 'ข้าวต้มกะดึก' }); put('store', 126, 311, { n: 'โกดังเวชภัณฑ์', loot: 'store', sign: 'คลังเวชภัณฑ์' });
  put('wood1', 152, 311, { n: 'บ้านพักหมอ' }); put('wood2', 172, 312, { n: 'บ้านพักหมอ' }); put('wood1', 192, 311, { n: 'บ้านไม้', fx: 1 });
  for (const [t, x, y, o] of [['wood1', 10, 254, {}], ['wood2', 14, 283, { up: 1 }], ['wood1', 12, 308, { fx: 1 }], ['wood2', 231, 256, {}], ['wood1', 232, 284, { up: 1 }], ['big', 231, 308, {}]]) put(t, x, y, { n: 'บ้านไม้', ...o });
  for (const [k, x, y, c] of [['car', 60, 272, '#a39a80'], ['pickup', 94, 275, '#7a3a30'], ['tuk', 130, 271], ['car', 158, 274, '#6b7f8c'], ['car', 200, 271, '#7d5a94'], ['car', 22, 274, '#a8402e'], ['pickup', 142, 328, '#3f5f6b'], ['car', 76, 330, '#8a8f86'], ['car', 236, 329, '#34608a']]) { const w = k === 'pickup' ? 5 : k === 'car' ? 4 : 3; prop(k, x, y, w, 2, k === 'pickup' ? 4 : 3, { c, box: box('ท้ายรถ', x, y, w, 2, 'car').id }); }
  for (const x of [54, 104, 124, 150, 188]) if (clear(x, 279, 1, 1)) prop('bin', x, 279, 1, 1, 3, { box: box('ถังขยะ', x, 279, 1, 1, 'bin').id });
  for (const [x, y] of [[28, 262], [30, 296], [20, 322], [246, 270], [228, 302], [184, 322], [54, 318]]) if (!solid[at(x, y)] && !solid[at(x + 1, y)]) { const b = box('แปลงผักสวนครัว', x, y, 2, 1, 'herb'); b.grow = 1; prop('herb', x, y, 2, 1, 0, { box: b.id }); }
  for (const y of [269, 325]) { let o = null; for (let x = 12; x < 250; x += 17) if (pole(x, y)) { if (o != null) wires.push([o + .5, y + .5, x + .5, y + .5]); o = x; } }
  for (let y = 256; y < 336; y += 5) for (let x = 6; x < 250; x += 5) { const f = floor[at(x, y)]; if (f !== 'grass' && f !== 'dirt') continue; const q = h2(x, y, 9); if (q < (f === 'grass' ? .3 : .1)) tree(x + Math.floor(h2(x, y, 3) * 4), y + Math.floor(h2(x, y, 4) * 4), h2(x, y, 6) < .35 ? 'palm' : 'tree'); }
  // แนวป่าปิดขอบล่าง ปลายถนนมีแผงกั้น
  fill(0, 336, W - 1, 341, (i, x, y) => { solid[i] = 4; if ((x + y * 2) % 4 === 0) props.push({ k: 'tree', x, y, w: 1, h: 1, v: 4 }); }); fill(0, 252, 3, 341, i => { solid[i] = 4; }); fill(252, 252, W - 1, 341, i => { solid[i] = 4; }); for (let y = 252; y < 336; y += 3) for (const x of [0, 2, 252, 254]) props.push({ k: 'tree', x, y, w: 1, h: 1, v: 4 });
  for (const y of [270, 326]) for (const x of [3, 252]) prop('block', x, y, 1, 8, 4); so(0, 335, W - 1, 335, 0); so(0, 335, 3, 335, 4); so(252, 335, W - 1, 335, 4);

  // ---------- ใต้แมพ: ชั้นบนกับดาดฟ้า ----------
  const up = [h2f, h3]; fill(0, TOWN, W - 1, H - 1, (i, x, y) => { if (up.some(b => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h)) return; floor[i] = 'void'; solid[i] = 4; });
  const [rx, ry, rw, rh] = ROOF; fl(rx, ry, rx + rw - 1, ry + rh - 1, 'slab'); so(rx, ry, rx + rw - 1, ry + rh - 1, 0); for (const [x0, y0, x1, y1] of [[rx, ry, rx + rw - 1, ry], [rx, ry + rh - 1, rx + rw - 1, ry + rh - 1], [rx, ry, rx, ry + rh - 1], [rx + rw - 1, ry, rx + rw - 1, ry + rh - 1]]) so(x0, y0, x1, y1, 1);
  const s1 = put('shaft', rx + 2, ry + 2, { n: 'ห้องบันไดดาดฟ้า', loot: 'hosp', fl: 'tileC', col: 3 }), s2 = put('shaft2', rx + 2, ry + 18, { n: 'บันไดหนีไฟ', loot: 'hosp', fl: 'tileC', up: 1, col: 3 });
  for (const [x, y] of [[144, 360], [147, 360], [143, 377], [148, 377]]) prop('ac', x, y, 2, 2, 3); prop('tank', 153, 360, 3, 3, 4); prop('mast', 169, 361, 3, 3, 3); prop('txbox', 166, 361, 2, 1, 3); prop('crate', 171, 377, 2, 2, 4, { box: box('ลังไม้', 171, 377, 2, 2, 'hosp.x').id });
  // บันได: ยืนตรง x,y กดแล้วไปโผล่ที่ to
  const st = b => props.filter(p => p.k === 'stairs' && p.b === b.id).sort((a, b) => b.x - a.x), foot = (b, s) => [s.x + 1, s.y - .6], pair = (A, a, B, b, nu, nd) => { const p = foot(A, a), q = foot(B, b); return [{ x: p[0], y: p[1], to: q, n: nu, up: 1 }, { x: q[0], y: q[1], to: p, n: nd, up: 0 }]; };
  const a1 = st(h1)[0], [b1, b2] = st(h2f), [c1, c2] = st(h3), d1 = st(s1)[0], sd = [d1.x + 1, d1.y + d1.h + .6], c1f = foot(h3, c1);
  const steps = [...pair(h1, a1, h2f, b1, 'ขึ้นชั้น 2', 'ลงชั้นล่าง'), ...pair(h2f, b2, h3, c2, 'ขึ้นชั้น 3', 'ลงชั้น 2'), { x: c1f[0], y: c1f[1], to: sd, n: 'ขึ้นดาดฟ้า', up: 1 }, { x: sd[0], y: sd[1], to: c1f, n: 'ลงชั้น 3', up: 0 }]; steps.forEach((s, i) => { s.i = i; });
  void s2; void lamps; void signs;
  return { town: TOWN, steps, hosp: h1.id, ward: [h1.id, h2f.id, h3.id, s1.id, s2.id], lab: h3.id, south, roof: { x: rx, y: ry, w: rw, h: rh }, tx: { x: 167, y: 362.6 }, pad: { x: 160.5, y: 371 },
    // ผู้ติดเชื้อ: กลางแจ้ง แล้วในตึกทีละชั้น
    zones: [[9, 50, 270, 110, 278], [8, 121, 270, 214, 278], [8, 50, 279, 110, 288], [5, 121, 298, 214, 310], [3, 226, 270, 250, 332], [3, 6, 270, 38, 332], [4, 50, 313, 110, 332], [14, 63, 290, 96, 309], [12, FL2[0] + 1, FL2[1] + 1, FL2[0] + 34, FL2[1] + 20], [9, FL3[0] + 1, FL3[1] + 1, FL3[0] + 34, FL3[1] + 20]] };
}
const SOUTH = { T, LOOT, TOWN, HOSP, build }; if (typeof module !== 'undefined') module.exports = SOUTH; else root.SOUTH = SOUTH;
})(typeof window !== 'undefined' ? window : globalThis);
