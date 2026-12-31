// ฝั่งตะวันออก (GDD 14.1): x 256–511 ต่อจากเมืองเดิม ถนนห้าสายกับคลองวิ่งต่อมา · ตลาดใหม่ โกดังริมน้ำ ที่ว่าการอำเภอ โรงน้ำแข็ง สวนยาง บ้านสวน อ่างเก็บน้ำ · ไม่มี DOM
// ลงดินทีหลังทุกย่าน (site.js) เลขบ้าน เลขตู้ และที่สุ่มไว้ของเมืองเดิมจึงไม่เลื่อน
// g.ea = { b: ป้ายที่อ่านแล้ว, r: บ้านที่ทะเบียนปืนบอก, d: ค้นทะเบียนแล้ว, x: บ้านที่มีคนค้นไปก่อน }
(root => {
const N = typeof module !== 'undefined', ST = N ? require('./site.js') : root.SITE, MT = () => N ? require('./motor.js') : root.MOTOR, BK = () => N ? require('./bike.js') : root.BIKE, KD = () => N ? require('./kinds.js') : root.KINDS, hyp = Math.hypot, RECT = [250, 0, 511, 341], X0 = 256;
const h = (n, s) => { let v = Math.imul(n * 5003 ^ s * 7177, 1274126177); v ^= v >>> 15; return (Math.imul(v, 2246822519) >>> 0) / 4294967296; };
const wall = (w, L) => { const r = Array(w).fill('#'); for (const [c, a, b] of L) for (let i = a; i <= b; i++) r[i] = c; return r.join(''); }, pad = (s, w) => '#' + s.padEnd(w - 2, '.') + '#';
const T = {
  // ที่ว่าการ: แถวบน ห้องทะเบียน ห้องปลัด ห้องแผนที่ ครัว · แถวล่าง โถงรับเรื่อง
  amphoe: [
    wall(43, [['W', 4, 5], ['W', 15, 16], ['D', 35, 35]]),
    '#h.hh.hh.hh#h........c#ee....ee#k....f..bb#', '#..........#h...ee...c#........#k.......bb#', '#h.hh.hh.hh#..........#........#..........#', '#..........#.....tt...#..tt....#..........#', '#...ee.....#s.........#..tt....#j........c#', '#..........#s........x#........#.........c#',
    wall(43, [['d', 5, 5], ['d', 16, 16], ['d', 26, 26], ['d', 37, 37]]),
    pad('', 43), pad('', 43), pad('.oooooo...oooooo...oooooo...oooooo', 43), pad('', 43), pad('..ll.ll.ll................ll.ll.ll..ll', 43), pad('', 43), wall(43, [['W', 3, 5], ['W', 10, 12], ['D', 20, 22], ['W', 30, 32], ['W', 37, 39]])],
  post: ['#####D######', '#xx.....k.f#', '#xx.......j#', '#....rr....#', '#....rr....#', '####d#######', '#ooooooo...#', '#..........#', '#......ll..#', '#..ll......#', '##WW#DD#WW##'],
  bank: ['######D#######', '#r.r.#.....ee#', '#r.r.#.......#', '#....d.....c.#', '#x...#.....c.#', '######..######', '#............#', '#oooooooo....#', '#............#', '#..ll..ll..ll#', '#............#', '##WWW#DD#WWW##'],
  ice: ['###D################', '#.....#..xx..xx..rr#', '#.....d..xx..xx..rr#', '#ee...#............#', '#ee...#..xx..xx....#', '#######..xx..xx..r.#', '#................r.#', '#................r.#', '#..ooo.............#', '#..................#', '####WW###DDDD##WW###'],
};
// ของกินน้อยกว่าเมืองเดิม: มาฝั่งนี้เพื่อเอกสาร เครื่องมือ และที่กว้าง
const LOOT = {
  'gov.h': { n: [0, 1], of: [['tape', 2], ['pic', 1], ['cloth', 1], ['batt', 1]] }, 'gov.e': { n: [0, 2], of: [['tape', 2], ['batt', 2], ['lighter', 1], ['coffee', 1], ['clock', 1]] }, 'gov.c': { n: [1, 2], of: [['cloth', 2, 1, 2], ['batt', 2], ['bulb', 1.5], ['rope', 1], ['comm', .6]] }, 'gov.o': { n: [0, 2], of: [['tape', 2], ['batt', 1.5], ['needle', 1], ['lighter', 1]] }, 'gov.x': { n: [1, 2], of: [['tape', 2, 1, 2], ['rope', 2], ['cloth', 2, 1, 3], ['wire', 1]] },
  'gov.k': { n: [0, 1], of: [['bottle', 3, 1, 2], ['lighter', 1]] }, 'gov.f': { n: [0, 1], of: [['water', 2]] }, 'gov.r': { n: [0, 2], of: [['rope', 2], ['tape', 2], ['cloth', 2, 1, 2]] }, 'gov.s': { n: [0, 1], of: [['batt', 1], ['lighter', 1]] },
  'ice.x': { n: [0, 2], of: [['rope', 2], ['cloth', 2, 1, 2], ['bottle', 2, 1, 2], ['plank', 1.5]] }, 'ice.r': { n: [1, 2], of: [['nail', 3, 4, 10], ['wire', 2], ['tape', 2], ['rope', 1.5]] }, 'ice.e': { n: [1, 2], of: [['wire', 2, 1, 2], ['tape', 2], ['batt', 1.5]] }, 'ice.o': { n: [0, 1], of: [['batt', 1], ['bottle', 2]] },
};
const STORY = { amphoe: { n: 'ที่ว่าการอำเภอ', p: ['กระดาษที่ช่องรับเรื่อง: "งดทุกบริการ ยกเว้นแจ้งคนหาย" บัตรคิวใบสุดท้ายคือเลข 318', 'ปากกาเขียนต่อข้างล่าง: "แผนที่ทั้งอำเภออยู่บนผนังห้องกลาง สำเนาทะเบียนปืนอยู่ห้องซ้ายสุด ใครต้องใช้ก็ค้นเอา ไม่เหลือคนเซ็นอนุญาตแล้ว"'] } };
const V = [296, 372, 448], HR = [66, 138, 206, 270, 326], TIME = { read: 1.2, map: 3, reg: 18 };
// ป้ายหมู่บ้าน: [x, y, ชื่อ, เปิดแผนที่ถึงไหน]
const BOARD = [[257, 74, 'บ้านท่าญวน', [252, 18, 304, 136]], [305, 65, 'ตลาดใหม่', [296, 18, 380, 74]], [381, 74, 'ห้องแถวตะวันออก', [372, 18, 455, 146]], [305, 146, 'สวนสาธารณะ', [296, 138, 380, 214]], [381, 214, 'อ่างเก็บน้ำ', [372, 140, 510, 278]], [305, 214, 'บ้านสวนยาง', [252, 206, 380, 278]], [305, 334, 'ท้ายเมืองตะวันออก', [252, 268, 380, 336]], [457, 334, 'บ้านนอก', [372, 268, 510, 336]]];

const build = (K, prev) => { const roads = [], fish = [], zones = []; const ea = ST.grab(K, RECT, prev, n => {
  const { at, floor, solid, so, fl, prop, box, put, clear, h2, L } = K, late = k => L[k].slice(n[k]), road = (x0, y0, x1, y1) => { fl(x0, y0, x1, y1, 'road'); so(x0, y0, x1, y1, 0); roads.push([x0, y0, x1, y1]); };
  // เปิดแนวป่าริมขอบเดิมตรงถนนกับคลอง
  const cut = L.props.filter((p, i) => i < n.props && p.x >= 252 && (p.k === 'block' || HR.some(y => p.y >= y - 1 && p.y <= y + 8)));
  fl(X0, 0, 511, 341, 'grass'); so(X0, 2, 507, 335, 0); fl(252, 6, 511, 19, 'water'); so(252, 6, 507, 19, 5); so(X0, 0, 511, 1, 4);
  for (const [x0, y0, x1, y1, k] of [[304, 20, 371, 64, 'yard'], [380, 20, 447, 64, 'dirt'], [380, 75, 447, 136, 'yard'], [304, 75, 371, 136, 'grass'], [256, 147, 295, 204, 'yard'], [380, 147, 447, 204, 'dirt'], [304, 215, 371, 268, 'dirt'], [256, 279, 295, 324, 'yard'], [304, 279, 371, 324, 'yard']]) fl(x0, y0, x1, y1, k);
  for (const y of HR) { fl(252, y - 1, 507, y - 1, 'walk'); fl(252, y + 8, 507, y + 8, 'walk'); so(252, y - 1, X0, y + 8, 0); } for (const x of V) { const y0 = x === 296 ? 22 : x === 372 ? 66 : 138; fl(x - 1, y0, x - 1, 333, 'walk'); fl(x + 8, y0, x + 8, 333, 'walk'); }
  for (const y of HR) road(252, y, 507, y + 7); for (const x of V) road(x, x === 296 ? 22 : x === 372 ? 66 : 138, x + 7, 333); fl(X0, 20, 447, 21, 'walk');
  const row = (x, y, up, A) => { for (const o of A) { const b = put(o.t, x, y, { ...o, up }); x += b.w - 1; } }, r1 = { t: 'row1' }, r2 = { t: 'row2' }, shop = (nm, loot, sign = nm) => ({ t: 'shop', n: nm, loot, sign }), wood = L => { for (const [t, x, y, o] of L) put(t, x, y, { n: 'บ้านไม้', ...o }); };
  const car = L => { for (const [k, x, y, c] of L) { const w = k === 'pickup' ? 5 : k === 'car' ? 4 : 3; prop(k, x, y, w, 2, k === 'pickup' ? 4 : 3, { c, box: box('ท้ายรถ', x, y, w, 2, 'car').id }); } }, crate = (x, y, l = 'x') => prop('crate', x, y, 2, 2, 4, { box: box('ลังไม้', x, y, 2, 2, l).id });

  // ---------- แถวริมคลอง ----------
  wood([['wood1', 259, 26, { up: 1 }], ['wood2', 277, 27, { up: 1 }], ['wood2', 260, 46, {}], ['wood1', 278, 48, { fx: 1 }]]);
  for (const x of [268, 332, 400]) { fl(x, 17, x + 3, 21, 'tileP'); so(x, 17, x + 3, 21, 0); fish.push({ x: x + 1.5, y: 17.6, n: 4 }); } for (const [x, y] of [[300.5, 12.5], [430.5, 11.5], [486.5, 12.5]]) fish.push({ x, y, n: 6, deep: 1 });
  for (const y of [26, 31, 36, 41]) for (let x = 308; x <= 344; x += 6) { const p = prop('stall', x, y, 4, 1, 3, { i: (x + y) % 5 }); if (h2(x, y) < .45) p.box = box('แผงตลาด', x, y, 4, 1, 'stall').id; }
  L.signs.push({ x: 318, y: 23, w: 16, t: 'ตลาดใหม่ริมคลอง', i: 1, free: 1 }); crate(353, 26); crate(356, 26); crate(353, 40); put('hall', 356, 31, { n: 'สำนักงานตลาด', loot: 'gov', sign: 'สำนักงานตลาด' });
  row(306, 52, 0, [r1, shop('ร้านปลาทู', 'food'), r2, shop('ร้านตาชั่ง', 'tools', 'ตาชั่ง มีด เขียง'), r1, shop('ร้านกระสอบ', 'cloth', 'กระสอบ เชือก ผ้าใบ'), r2]);
  put('store', 382, 24, { n: 'โกดังข้าวสาร', loot: 'mill', up: 1, sign: 'โกดัง 1' }); put('store', 404, 24, { n: 'โกดังไม้', loot: 'ice', up: 1, sign: 'โกดัง 2' }); put('store', 426, 24, { n: 'โกดังเครื่องมือ', loot: 'tools', up: 1, sign: 'โกดัง 3' });
  for (const [x, y] of [[384, 40], [387, 40], [400, 39], [421, 40], [424, 43], [442, 38]]) crate(x, y); put('garage', 382, 52, { n: 'อู่รถบรรทุก', loot: 'garage', sign: 'อู่รถบรรทุก' }); put('garage', 402, 52, { n: 'อู่ต่อเรือ', loot: 'garage', sign: 'ต่อเรือ ซ่อมเครื่อง' }); row(422, 52, 0, [r1, r2, r1]);
  wood([['wood1', 472, 34, { fx: 1 }], ['kuti', 492, 50, { n: 'กระท่อมในป่า' }]]); fl(478, 46, 479, 64, 'dirt');

  // ---------- ที่ว่าการอำเภอ ----------
  const b = put('amphoe', 316, 82, { n: 'ที่ว่าการอำเภอ', loot: 'gov', fl: 'tileW', col: 4, sign: 'ที่ว่าการอำเภอบางเงียบ', story: 'amphoe' }); { const s = L.signs[L.signs.length - 1]; s.x += 13; s.w -= 26; s.i = 3; }
  for (const p of late('props')) if (p.b === b.id) { if (p.k === 'bench') p.k = 'desk'; if (p.k === 'shelf') p.k = 'books'; } for (const q of L.boxes) if (q.b === b.id) q.name = { h: 'แฟ้มเอกสาร', e: 'โต๊ะทำงาน', x: 'ตู้เซฟ' }[q.loot] || q.name;
  fl(308, 97, 367, 101, 'slab'); fl(334, 102, 340, 136, 'walk'); fl(308, 118, 367, 119, 'walk'); prop('amap', b.x + 24, b.y + 1, 5, 1, 0); prop('flag', 337, 108, 1, 1, 3); for (const x of [331, 342]) for (const y of [104, 112, 124, 130]) prop('pots', x, y, 2, 1, 3);
  put('hall', 306, 104, { n: 'หอประชุมอำเภอ', loot: 'gov', sign: 'หอประชุม' }); put('clinic', 358, 104, { n: 'สาธารณสุขอำเภอ', loot: 'clinic', sign: 'สาธารณสุขอำเภอ' }); put('post', 306, 125, { n: 'ที่ทำการไปรษณีย์', loot: 'gov', sign: 'ไปรษณีย์' }); put('bank', 356, 124, { n: 'ธนาคารสาขาอำเภอ', loot: 'gov', sign: 'ธนาคาร' }); car([['car', 321, 98, '#34608a'], ['pickup', 346, 98, '#4e6b45'], ['car', 310, 98, '#a39a80']]);
  for (const x of [322, 329, 343, 350]) prop('pew', x, 115, 3, 1, 3); L.lamps.push({ x: 337.5, y: 99.5, r: 7, st: 1 });
  // สวนมะม่วงหลังบ้านท่าญวน
  wood([['wood2', 262, 80, { up: 1 }], ['wood1', 278, 79, { up: 1, fx: 1 }], ['big', 262, 123, { n: 'บ้านสวนมะม่วง' }]]); for (let y = 97; y <= 117; y += 5) for (let x = 261; x <= 292; x += 5) prop('tree', x, y, 1, 1, 4);
  // ห้องแถวตะวันออก
  row(382, 75, 1, [r1, shop('ร้านเครื่องเขียน', 'gov', 'เครื่องเขียน ถ่ายเอกสาร'), r2, r1, { t: 'barber', n: 'ร้านตัดผมลุงเปีย', sign: 'ตัดผม' }, r2, r1]); row(382, 124, 0, [r2, shop('ร้านจักรยานยนต์', 'garage', 'ซ่อมมอเตอร์ไซค์'), r1, shop('ร้านขายส่ง', 'grocery', 'ขายส่ง'), r2, r1, r2]);
  wood([['wood1', 384, 99, {}], ['wood2', 402, 100, {}], ['wood2', 432, 99, { fx: 1 }]]); prop('slide', 418, 98, 3, 2, 3); prop('swing', 418, 104, 4, 2, 3); for (const [x, y] of [[396, 93], [426, 117], [386, 118]]) prop('wash', x, y, 3, 1, 3); crate(441, 92); for (const [x, y] of [[388, 94], [410, 95], [428, 94]]) prop('stall', x, y, 3, 1, 3, { i: x % 5, box: box('แผงขายของ', x, y, 3, 1, 'stall').id });
  put('dorm', 462, 76, { n: 'แฟลตข้าราชการ', loot: 'locker', up: 1, sign: 'แฟลต 1' }); put('dorm', 462, 124, { n: 'แฟลตข้าราชการ', loot: 'home', sign: 'แฟลต 2' }); fl(458, 90, 490, 122, 'yard'); prop('goal', 459, 100, 1, 5, 3); prop('goal', 488, 100, 1, 5, 3, { fx: 1 }); prop('pitch', 460, 96, 28, 13, 0);

  // ---------- กลางฝั่งตะวันออก ----------
  row(259, 147, 1, [r1, shop('ร้านกาแฟโบราณ', 'food', 'กาแฟโบราณ'), r2, r1]); row(259, 192, 0, [r2, r1, shop('ร้านซ่อมทีวี', 'tools', 'ซ่อมทีวี วิทยุ'), r2]); wood([['wood2', 260, 168, {}], ['wood1', 279, 167, { fx: 1 }]]); prop('wash', 273, 163, 3, 1, 3);
  // สวนสาธารณะ: บึงกลาง ทางเดินรอบ
  fl(304, 147, 371, 204, 'grass'); for (let y = 160; y <= 190; y++) for (let x = 320; x <= 356; x++) { const q = ((x + .5 - 338) / 17.5) ** 2 + ((y + .5 - 175) / 14.5) ** 2; if (q < 1.22) fl(x, y, x, y, 'walk'); if (q < 1) { fl(x, y, x, y, 'water'); so(x, y, x, y, 5); } }
  fl(337, 147, 339, 158, 'walk'); fl(337, 191, 339, 204, 'walk'); fish.push({ x: 338, y: 160.6, n: 6 }); for (const [x, y] of [[314, 160], [314, 186], [360, 160], [360, 188]]) prop('pew', x, y, 3, 1, 3); prop('slide', 309, 172, 3, 2, 3); prop('swing', 308, 178, 4, 2, 3); put('food', 358, 170, { n: 'ร้านข้างบึง', loot: 'food', sign: 'ส้มตำริมบึง' }); put('hall', 306, 191, { n: 'ศูนย์เด็กเล็ก', loot: 'gov', sign: 'ศูนย์เด็กเล็ก' });
  // โรงน้ำแข็งกับลานโกดัง
  put('ice', 384, 149, { n: 'โรงน้ำแข็ง', loot: 'ice', up: 1, sign: 'โรงน้ำแข็งหลอด' }); put('store', 412, 148, { n: 'โรงเลื่อย', loot: 'tools', up: 1, sign: 'โรงเลื่อย' }); put('garage', 430, 148, { n: 'อู่สิบล้อ', loot: 'garage', up: 1, sign: 'อู่สิบล้อ' }); put('store', 384, 193, { n: 'โกดังปุ๋ย', loot: 'mill', sign: 'ปุ๋ย เมล็ดพันธุ์' }); put('store', 406, 193, { n: 'โกดังร้าง', loot: 'ice' }); put('food', 430, 193, { n: 'โรงอาหารคนงาน', loot: 'food', sign: 'ข้าวราดแกง' });
  for (const [x, y] of [[446, 160], [404, 168], [424, 170], [412, 188]]) prop('drum', x, y, 1, 1, 3); prop('wash', 392, 178, 3, 1, 3); for (const [x, y] of [[388, 168], [391, 168], [388, 171], [406, 176], [409, 176], [430, 170], [440, 182], [396, 184], [418, 186]]) crate(x, y); car([['pickup', 398, 170, '#7a3a30'], ['pickup', 420, 176, '#3f5f6b'], ['tuk', 436, 176]]);
  wood([['wood1', 460, 150, { up: 1 }], ['wood2', 480, 151, { up: 1 }], ['wood2', 462, 174, {}], ['big', 484, 172, {}], ['wood1', 470, 192, { fx: 1 }]]);

  // ---------- สวนยาง หมู่บ้าน อ่างเก็บน้ำ ----------
  wood([['wood2', 280, 216, { up: 1 }], ['wood1', 259, 256, {}]]); for (let y = 218; y <= 252; y += 4) for (let x = 258; x <= 292; x += 4) if (y > 230 || x < 276) prop('tree', x, y, 1, 1, 4);
  wood([['wood1', 306, 217, { up: 1 }], ['wood2', 324, 218, { up: 1 }], ['wood1', 344, 216, { up: 1, fx: 1 }], ['wood2', 359, 219, { up: 1 }], ['big', 308, 237, {}], ['wood2', 330, 239, {}], ['wood1', 350, 238, {}], ['wood1', 316, 256, { fx: 1 }], ['wood2', 336, 257, {}], ['wood1', 356, 256, {}]]);
  for (let y = 221; y <= 262; y++) for (let x = 384; x <= 443; x++) { const q = ((x + .5 - 414) / 28) ** 2 + ((y + .5 - 241) / 19) ** 2, w = h2(x >> 2, y >> 2, 5) * .1; if (q < 1.1 + w) fl(x, y, x, y, 'dirt'); if (q < .96) { fl(x, y, x, y, 'water'); so(x, y, x, y, 5); } }
  fl(412, 215, 415, 226, 'tileP'); so(412, 215, 415, 226, 0); fish.push({ x: 413.5, y: 226.4, n: 8 }); put('pump', 384, 216, { n: 'โรงสูบน้ำ', loot: 'tools', up: 1, fl: 'tileC', sign: 'สูบน้ำ' });
  wood([['kuti', 490, 224, { n: 'กระท่อมในป่า' }], ['wood1', 462, 253, {}]]); fl(456, 238, 492, 239, 'dirt'); fl(456, 229, 457, 240, 'dirt'); fl(494, 233, 495, 239, 'dirt');

  // ---------- ท้ายเมืองตะวันออก ----------
  row(259, 279, 1, [r1, shop('ร้านอะไหล่', 'garage', 'อะไหล่เก่า'), r2, r1]); wood([['wood2', 260, 300, {}], ['wood1', 278, 311, {}], ['wood2', 260, 313, { fx: 1 }]]);
  row(306, 279, 1, [r2, r1, shop('ร้านสังฆภัณฑ์', 'cloth', 'สังฆภัณฑ์'), r2, { t: 'barber', n: 'ร้านเสริมสวยน้องหญิง', sign: 'เสริมสวย' }, r1, r2]); row(306, 312, 0, [r1, r2, shop('ร้านของชำท้ายเมือง', 'grocery', 'ของชำ'), r1, r2, shop('ร้านเครื่องนอน', 'cloth', 'ที่นอน หมอน มุ้ง'), r1]); for (const [x, y] of [[312, 297], [330, 301], [350, 298]]) prop('wash', x, y, 3, 1, 3); crate(364, 300);
  for (const [t, x, y, o] of [['villa3', 384, 281, {}], ['villa1', 402, 282, {}], ['villa2', 420, 282, { fx: 1 }], ['villa1', 384, 313, {}], ['villa3', 402, 313, { fx: 1 }], ['villa2', 422, 314, {}]]) put(t, x, y, { n: 'บ้านเดี่ยว', loot: 'villa', fl: 'tileW', ...o });
  wood([['wood2', 460, 281, { up: 1 }], ['big', 480, 282, {}], ['wood1', 462, 312, {}], ['woodyu', 484, 316, { n: 'ยุ้งข้าว', loot: 'yung' }]]);

  // ---------- ของนอกบ้าน ----------
  car([['car', 270, 69, '#8a8f86'], ['pickup', 322, 71, '#3f5f6b'], ['car', 356, 67, '#a8402e'], ['tuk', 396, 70], ['car', 432, 68, '#6b7f8c'], ['pickup', 480, 71, '#7a3a30'], ['car', 284, 141, '#7d5a94'], ['car', 366, 143, '#a39a80'], ['car', 410, 139, '#34608a'], ['car', 470, 142, '#8a8f86'], ['pickup', 276, 209, '#4e6b45'], ['car', 340, 211, '#6b7f8c'], ['car', 424, 208, '#a8402e'], ['car', 318, 273, '#a39a80'], ['tuk', 392, 271], ['car', 440, 274, '#7d5a94'], ['car', 288, 329, '#34608a'], ['pickup', 356, 331, '#8a8f86'], ['car', 476, 328, '#6b7f8c']]);
  for (const [x, y] of BOARD) prop('vboard', x, y, 2, 1, 0);
  for (const b of L.builds.slice(n.builds)) { const f = L.doors.find(d => d.b === b.id && d.front && !d.win), up = f && f.y === b.y; if (!f) continue; const y = up ? b.y - 1 : b.y + b.h; for (const x of [f.x + 2, f.x - 3]) if (h2(x, y, 5) < .5 && clear(x, y, 2, 1) === false && !solid[at(x, y)] && !solid[at(x + 1, y)] && 'walk yard dirt grass'.includes(floor[at(x, y)]) && !BOARD.some(q => q[1] === y && Math.abs(q[0] - x) < 3) && !L.doors.some(d => d.out && !d.win && (d.x === x || d.x === x + 1) && Math.abs(d.y - y) === 1)) { prop('pots', x, y, 2, 1, 3, { box: box('กระถาง', x, y, 2, 1, 'pots', b.id).id }); break; } }
  for (const [x, y] of [[318, 90], [366, 90], [308, 112], [390, 90], [410, 90], [430, 120], [268, 163], [290, 188], [392, 189], [270, 296], [320, 296], [350, 309]]) if (clear(x, y, 1, 1)) prop('bin', x, y, 1, 1, 3, { box: box('ถังขยะ', x, y, 1, 1, 'bin').id });
  for (const [x, y] of [[264, 42], [288, 42], [270, 94], [486, 60], [500, 90], [312, 166], [364, 198], [300, 230], [340, 233], [470, 230], [498, 262], [380, 262], [478, 168], [500, 190], [270, 308], [454, 300], [500, 310], [480, 334]]) if (!solid[at(x, y)] && !solid[at(x + 1, y)] && 'grass dirt yard'.includes(floor[at(x, y)])) { const q = box('แปลงผักสวนครัว', x, y, 2, 1, 'herb'); q.grow = 1; prop('herb', x, y, 2, 1, 0, { box: q.id }); }
  const pole = (x, y) => { if (solid[at(x, y)] || L.doors.some(d => d.out && !d.win && d.x === x && Math.abs(d.y - y) < 3) || BOARD.some(q => q[1] === y && Math.abs(q[0] + 1 - x) < 3)) return 0; prop('pole', x, y, 1, 1, 3); L.lamps.push({ x: x + .5, y: y + .5, r: 7.5, st: 1, flick: h2(x, y) < .25 ? 1 : 0 }); return 1; };
  for (const y of HR) { let o = null; for (let x = 262; x < 506; x += 17) if (!V.some(v => x >= v - 1 && x <= v + 8) && pole(x, y - 1)) { if (o != null) L.wires.push([o + .5, y - .5, x + .5, y - .5]); o = x; } }
  // ต้นไม้: ป่าแน่นมุมขวา โปร่งที่อื่น แล้วปิดขอบ
  const near = (x, y) => { for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) if ((floor[at(x + i, y + j)] || '')[0] === 't') return 1; return 0; }, flat = L.props.slice(n.props).filter(p => !p.v), over = (x, y) => flat.some(p => x >= p.x && x < p.x + p.w && y >= p.y && y < p.y + p.h), tree = (x, y, k) => { if (floor[at(x, y)] !== 'grass' && floor[at(x, y)] !== 'dirt' || solid[at(x, y)] || near(x, y) || over(x, y)) return; prop(k, x, y, 1, 1, 4); };
  const wild = (x, y) => x > 454 && (y < 64 || y > 214 && y < 268) ? 1 : x > 494 ? .8 : 0; for (let y = 23; y < 334; y += 5) for (let x = 257; x < 506; x += 5) { const w = wild(x, y), f = floor[at(x, y)], q = h2(x, y, 9); if (q < (w ? .75 * w : f === 'grass' ? .3 : .08)) tree(x + Math.floor(h2(x, y, 3) * 4), y + Math.floor(h2(x, y, 4) * 4), h2(x, y, 6) < .3 ? 'palm' : 'tree'); if (w && q > .4) tree(x + 2, y + 2, 'tree'); }
  const rim = (x, y) => { solid[at(x, y)] = 4; if ((x + y) % 3 === 0) L.props.push({ k: 'tree', x, y, w: 1, h: 1, v: 4 }); }; for (let x = X0; x < 512; x++) { rim(x, 0); for (let y = 336; y < 342; y++) if ((x + y * 2) % 4 === 0) L.props.push({ k: 'tree', x, y, w: 1, h: 1, v: 4 }); } so(X0, 336, 511, 341, 4); for (let y = 0; y < 336; y++) for (let x = 508; x < 512; x++) if (floor[at(x, y)] !== 'water') rim(x, y); so(508, 2, 511, 341, 4); for (const y of HR) prop('block', 507, y, 1, 8, 4);
  zones.push([18, 305, 23, 370, 50], [6, 380, 38, 446, 51], [14, 258, 65, 506, 74], [12, 306, 97, 370, 136], [9, 382, 90, 446, 122], [6, 458, 90, 492, 122], [5, 258, 90, 294, 135], [14, 258, 137, 506, 146], [6, 258, 160, 294, 190], [6, 305, 147, 370, 204], [10, 382, 165, 446, 190], [4, 458, 165, 505, 204], [9, 258, 205, 506, 214], [5, 305, 230, 370, 256], [3, 258, 230, 294, 254], [3, 456, 216, 505, 266], [9, 258, 269, 506, 278], [6, 305, 294, 370, 310], [4, 382, 292, 446, 311], [3, 458, 296, 505, 324], [6, 258, 325, 506, 334], [2, 460, 24, 504, 62]);
  return { b, cut, all: L.builds.slice(n.builds).map(q => ({ x: q.x, y: q.y, w: q.w, h: q.h })), n0: n.builds, n1: L.builds.length, map: { x: b.x + 26.5, y: b.y + 1.6 }, reg: { x: b.x + 6.5, y: b.y + 4.5 } };
}); return { ea: Object.assign(ea, { roads, fish, zones }) }; };
const CAR = ['car', 'pickup', 'tuk'];
function land(g) {
  const m = g.m, c = m.ea; m.cars.push(...c.parts.props.filter(p => CAR.includes(p.k)).map((o, i) => ({ x: o.x, y: o.y, w: o.w, h: o.h, k: 'car', left: 2 + Math.floor(h(i + 31, g.sd || 1) * 6) })));
  ST.land(g, c, { x: c.x + 21.5, y: c.y + 9.5, s: 'amphoe' }); m.roads.push(...c.roads); m.fish.push(...c.fish); m.zones.push(...c.zones); m.bank = m.haunts = m.radios = null;
}

// ---------- ของกับคน ----------
const fresh = () => ({ b: [], r: [], d: 0, x: [] }), mine = (g, b) => b.id !== g.m.home && b.id >= g.m.ea.n0 && b.id < g.m.ea.n1;
// ครั้งเดียวต่อเมือง · old = เมืองที่เริ่มก่อนมีฝั่งตะวันออก
function seed(g, s, old) {
  const sd = g.sd, m = g.m, c = m.ea, B = m.builds.filter(b => mine(g, b)), Q = m.boxes.filter(b => b.x >= X0), put = (b, L) => { if (b) g.arms[b.id] = (g.arms[b.id] || []).concat(L); }, any = (A, i) => A[Math.floor(h(i, s) * A.length)]; g.ea = fresh();
  m.doors.forEach((d, i) => { if (!d.out || d.b === m.home || d.b < c.n0 || d.b >= c.n1) return; const shop = !m.builds[d.b].wood, q = h(i, s); d.lock = q < (d.win ? .6 : d.front ? shop ? .65 : .5 : .35) ? 1 : 0; d.open = !d.lock && !d.win && h(i + 7, s + 3) < .18 ? 1 : 0; }); for (const t of m.taps) if (t.x >= X0 && t.k === 'tap') t.gas = 5 + Math.floor(h(t.x * 7 + t.y, s) * 6); for (const b of Q) if (b.loot === 'pots' && h(b.id + 5, s) < .5) b.key = b.b;
  // บ้านที่คนค้นไปก่อน: พ่นกากบาทไว้หน้าประตู ในตู้เหลือแต่เศษ
  g.ea.x = B.filter(b => b.id !== c.id && b.loot !== 'gov' && h(b.id + 61, s) < .3).map(b => b.id); for (const i of g.ea.x) { Q.filter(q => q.b === i && q.loot !== 'pots').forEach((q, j) => { q.items = j % 4 ? [] : [g.mk(['cloth', 'bottle', 'glass'][Math.floor(h(q.id, s) * 3)])]; q.n = 0; }); for (const d of m.doors) if (d.b === i && d.front && !d.win) d.lock = 0; }
  const home = Q.filter(q => q.b >= 0 && !q.items && m.builds[q.b].loot === 'home'), at = Q.filter(q => q.b === c.id); put(at.find(q => q.loot === 'x'), [['pistol', 4], ['round', 6]]); put(any(home.filter(q => q.loot === 'c' && q.y > 214), 3), [['shotgun', 1]]); put(any(Q.filter(q => q.loot === 'car'), 5), [['shell', 5]]); put(any(home.filter(q => 'cs'.includes(q.loot)), 7), [['round', 5]]);
  MT().park(g, s, [[2, 330, 137, 0, 2, 2], [3, 426, 168, 0, 3, 8]], 40); BK().carts(g, s, [[352, 45, 0], [404, 142], [340, 296]], 40); BK().spawn(g, s, [[314, 102.5], [420, 112], [282, 142], [366, 262], [470, 210]], 40);
  g.piles.push({ id: 'p' + g.tid++, x: 336.7, y: 18.1, items: [], n: 999, bike: 4, by: -1, fl: 16, gas: 0, hp: 80, key: 1, on: 0, c: 1, a: -1.57, u: 0, name: BK().CLASS[4].name });
  const far = z => z && (g.ps.some(p => hyp(p.x - z.x, p.y - z.y) < 12) ? (g.z.splice(g.z.indexOf(z), 1), null) : z), K = KD(); let i = 0; for (const [n, x0, y0, x1, y1] of c.zones) for (let k = 0; k < n; k++) { const z = far(g.drop1(x0, y0, x1, y1, m.start, 0)); if (z && ++i % 14 === 5) K.turn(z, K.FRESH); }
  for (const b of B) { const n = b.id === c.id ? 9 : h(b.id + 17, s) < .5 ? h(b.id + 18, s) < .35 ? 2 : 1 : 0; for (let k = 0; k < n; k++) { const z = far(g.drop1(b.x + 1, b.y + 1, b.x + b.w - 2, b.y + b.h - 2, m.start, 0)); if (z && b.id === c.id && k < 2) K.turn(z, K.GEAR); } }
  g.sd = sd; if (old) ST.clearOut(g, c);
}

// ---------- ป้าย แผนที่ ทะเบียน ----------
const all = (g, b) => g.ea.b.includes(b), armed = g => { const s = []; for (const i in g.arms || {}) if (g.arms[i].some(e => e[0] === 'pistol' || e[0] === 'shotgun')) { const b = g.m.boxes[i]; if (b && b.b >= 0 && !b.items && !s.includes(b.b)) s.push(b.b); } return s; };
const view = g => g.ev1 || { b: g.ea.b, r: g.ea.d ? armed(g).filter(i => g.ea.r.includes(i)) : [], d: g.ea.d, x: g.ea.x };
function near(g, p, add) {
  if (p.x < 250) return; const v = view(g), c = g.m.ea; BOARD.forEach(([x, y, n], i) => { if (!v.b.includes(i) && Math.abs(p.x - x - 1) < 3 && Math.abs(p.y - y) < 3) add('east', x + 1, y + .5, 'อ่านป้าย' + n, 1.7, { a: 'read', i }, .2); });
  if (p.y < c.y || p.y > c.y + c.h) return; if (!v.b.includes(99)) add('east', c.map.x, c.map.y, 'ลอกแผนที่ทั้งอำเภอ', 1.9, { a: 'map' }, -.3); if (!v.d) add('east', c.reg.x, c.reg.y, 'ค้นทะเบียนปืน', 1.9, { a: 'reg' }, -1);
}
const press = (p, o) => { p.act = { k: 'east', t: 0, d: TIME[o.a], o: { a: o.a, i: o.i || 0 }, tick: 0 }; return 1; };
function show(g, [x0, y0, x1, y1]) { const C = g.m.W >> 2; for (let y = y0 >> 2; y <= y1 >> 2; y++) for (let x = x0 >> 2; x <= Math.min(C - 1, x1 >> 2); x++) g.map[y * C + x] = 1; }
function done(g, p, c) {
  const e = g.ea, { a, i } = c.o, say = n => g.emit({ k: 'east1', a, n });
  if (a === 'read') { if (all(g, i) || !BOARD[i]) return; e.b.push(i); show(g, BOARD[i][3]); return say(BOARD[i][2]); } if (a === 'map') { if (all(g, 99)) return; e.b.push(99); show(g, [0, 0, 511, 341]); return say(''); }
  if (a === 'reg') { if (e.d) return; e.d = 1; e.r = armed(g); return say(e.r.length); }
}
const marks = g => view(g).r.map(i => { const b = g.m.builds[i]; return [b.x + b.w / 2, b.y + b.h / 2]; }), take = (g, v) => { if (v) g.ev1 = v; };
const EAST = { T, LOOT, STORY, RECT, X0, BOARD, V, HR, TIME, build, land, fresh, seed, view, near, press, done, marks, row: view, take }; if (N) module.exports = EAST; else root.EAST = EAST;
})(typeof window !== 'undefined' ? window : globalThis);
