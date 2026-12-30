// ฉากขั้น A: ห้องแถว ซอยหลังบ้าน ถนน ตลาด ร้านชำ · 60 x 60 ช่อง 1 ช่อง = 1 เมตร · มีแต่ข้อมูล ไม่มีภาพ
// solid: 0 ว่าง · 1 กำแพง/ตึก · 2 กระจกหรือรั้ว (มองทะลุ) · 3 ของเตี้ย (มองข้าม) · 4 ของสูง (บัง) · 5 น้ำ
(root => {
const W = 60, H = 60;
const make = () => {
  const solid = new Uint8Array(W * H), floor = Array(W * H).fill('grass'), props = [], doors = [], boxes = [], roofs = [];
  const at = (x, y) => y * W + x, fill = (x0, y0, x1, y1, f) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) f(at(x, y), x, y); };
  const fl = (x0, y0, x1, y1, k) => fill(x0, y0, x1, y1, i => { floor[i] = k; }), so = (x0, y0, x1, y1, v) => fill(x0, y0, x1, y1, i => { solid[i] = v; });
  const wall = (x0, y0, x1, y1) => fill(x0, y0, x1, y1, (i, x, y) => { if (x === x0 || x === x1 || y === y0 || y === y1) solid[i] = 1; });
  const prop = (k, x, y, w, h, v, o) => { if (v) so(x, y, x + w - 1, y + h - 1, v); props.push({ k, x, y, w, h, ...o }); };
  const door = (x, y, o = {}) => { solid[at(x, y)] = 0; doors.push({ x, y, open: 0, hp: 200, max: 200, broken: 0, ...o }); };
  const box = (name, x, y, loot) => boxes.push({ name, x, y, loot, done: 0 });

  fl(0, 1, 59, 8, 'grass'); fl(1, 9, 58, 13, 'dirt'); fl(1, 14, 58, 27, 'yard'); fl(1, 28, 58, 28, 'walk'); fl(1, 29, 58, 37, 'road'); fl(1, 38, 58, 39, 'walk'); fl(1, 40, 58, 58, 'alley');
  so(1, 2, 58, 6, 5); fl(1, 2, 58, 6, 'water');

  // ห้องแถว 6 ห้อง เข้าได้ 2 ห้อง: บ้านเรา (ห้องที่ 3) กับบ้านข้างๆ (ห้องที่ 4)
  for (let i = 0; i < 6; i++) { const x = 3 + i * 8; if (i === 2 || i === 3) continue; so(x, 40, x + 8, 52, 1); roofs.push({ x, y: 40, w: 9, h: 13, i }); }
  wall(19, 40, 27, 52); wall(27, 40, 35, 52); fl(20, 41, 26, 51, 'tileG'); fl(28, 41, 34, 51, 'tileR');
  so(20, 46, 24, 46, 1); so(26, 46, 26, 46, 1); so(28, 46, 28, 46, 1); so(30, 46, 34, 46, 1);
  props.push({ k: 'shutter', x: 21, y: 40, w: 5, h: 1 });
  door(23, 52, { name: 'ประตูหลังบ้าน', home: 1 }); door(31, 52, { name: 'ประตูหลัง' }); door(31, 40, { name: 'ประตูหน้า', open: 1 });
  prop('sofa', 20, 42, 1, 3, 3); prop('table', 23, 43, 2, 1, 3); prop('cab', 26, 42, 1, 2, 4); prop('stairs', 20, 47, 2, 3, 0); prop('sink', 26, 48, 1, 2, 3); prop('fridge', 26, 51, 1, 1, 4); prop('altar', 22, 47, 2, 1, 4);
  prop('sofa', 34, 42, 1, 3, 3); prop('table', 29, 43, 2, 1, 3); prop('sink', 34, 48, 1, 3, 3); prop('cab', 28, 50, 1, 2, 4);
  box('ตู้ในห้อง', 26, 42, 'home1'); box('ครัว', 26, 48, 'home2'); box('ครัวข้างบ้าน', 34, 49, 'near');

  // ซอยหลังบ้าน
  prop('bin', 14, 53, 1, 1, 3); prop('bin', 39, 53, 1, 1, 3); prop('pots', 28, 53, 2, 1, 3); prop('crate', 44, 56, 2, 2, 4); prop('crate', 9, 55, 2, 2, 4); prop('wash', 34, 56, 3, 1, 3); prop('bike', 19, 56, 2, 1, 3);
  prop('ctrl', 52, 46, 1, 1, 0); prop('fence', 57, 40, 1, 12, 2);

  // ถนน
  prop('car', 9, 31, 4, 2, 3, { c: '#6b7f8c' }); prop('pickup', 27, 34, 5, 2, 4, { c: '#7a3a30' }); prop('car', 45, 32, 4, 2, 3, { c: '#a39a80' }); prop('bike', 36, 30, 2, 1, 3); prop('bike', 17, 35, 2, 1, 3); prop('tuk', 20, 29, 3, 2, 3); prop('cone', 38, 34, 1, 1, 0); prop('cone', 40, 35, 1, 1, 0);

  // ตลาด
  for (const y of [16, 20, 24]) for (const x of [8, 13, 18, 23]) prop('stall', x, y, 3, 1, 3, { i: (x + y) % 5 });
  prop('crate', 6, 21, 1, 2, 4); prop('crate', 27, 18, 1, 2, 4); box('แผงของแห้ง', 19, 20, 'market');

  // ร้านชำ: หน้าร้าน + ห้องเก็บของ
  wall(34, 14, 49, 27); fl(35, 15, 48, 26, 'tileW'); so(35, 19, 48, 19, 1); so(36, 27, 39, 27, 2); so(43, 27, 47, 27, 2);
  door(41, 27, { name: 'ประตูร้าน', lock: 1 }); door(37, 19, { name: 'ห้องเก็บของ' }); door(47, 14, { name: 'ประตูหลังร้าน' });
  prop('shelf', 36, 22, 4, 1, 4); prop('shelf', 43, 22, 4, 1, 4); prop('shelf', 36, 24, 4, 1, 4); prop('shelf', 44, 24, 4, 1, 4); prop('counter', 44, 26, 3, 1, 3); prop('fridge', 48, 20, 1, 2, 4); prop('crate', 40, 15, 2, 1, 4); prop('crate', 40, 18, 3, 1, 4); prop('rack', 35, 15, 1, 3, 4); prop('table', 44, 15, 2, 1, 3);
  box('ชั้นขนม', 45, 22, 'shop1'); box('ชั้นเก็บของ', 35, 16, 'shop2');

  // ต้นไม้ เสา
  for (const [x, y] of [[4, 11], [15, 8], [25, 8], [32, 11], [44, 8], [55, 9], [57, 22], [2, 25]]) prop('tree', x, y, 1, 1, 4);
  for (const x of [6, 22, 42, 56]) prop('pole', x, 39, 1, 1, 3);
  prop('speaker', 4, 18, 1, 1, 3);
  so(0, 0, 59, 0, 1); so(0, 59, 59, 59, 1); so(0, 0, 0, 59, 1); so(59, 0, 59, 59, 1);
  return { W, H, solid, floor, props, doors, boxes, roofs,
    lamps: [{ x: 14.5, y: 38.5, r: 6.5 }, { x: 38.5, y: 28.6, r: 6.5, flick: 1 }, { x: 54.5, y: 38.5, r: 6 }, { x: 23.5, y: 49.5, r: 3.6, warm: 1 }, { x: 42, y: 21, r: 4.2, flick: 1 }],
    start: { x: 22.5, y: 44.6 }, stairs: { x: 21, y: 48.5 }, radio: { x: 45, y: 15.5 }, ctrl: { x: 52.5, y: 46.5 }, speaker: { x: 4.5, y: 18.5 },
    // [จำนวน, x0, y0, x1, y1]
    zones: [[5, 3, 29, 24, 37], [4, 33, 28, 56, 37], [6, 6, 15, 28, 27], [1, 38, 54, 46, 57], [1, 3, 53, 13, 57], [2, 28, 41, 33, 45], [1, 36, 20, 47, 26], [1, 38, 16, 43, 18], [2, 6, 9, 40, 13], [1, 50, 15, 57, 24], [1, 52, 41, 56, 45]] };
};
const MAP = { make, W, H }; if (typeof module !== 'undefined') module.exports = MAP; else root.MAP = MAP;
})(typeof window !== 'undefined' ? window : globalThis);
