// หมู่บ้านจัดสรร (GDD 14.1): ล้อมรั้ว ประตูทางเข้าปิดได้ บ้าน 6 หลังล็อกหมดและมีสัญญาณกันขโมยตราบที่ยังมีไฟ · ไม่มี DOM · วิธีวางอยู่ใน site.js
// เข้าได้ 4 ทาง: กุญแจในป้อมยาม · กุญแจใต้กระถาง · งัดหรือทุบแล้วรับเสียงไป · รอให้ไฟดับก่อน
(root => {
const N = typeof module !== 'undefined', ST = N ? require('./site.js') : root.SITE, SU = () => N ? require('./solar.js') : root.SOLAR, hyp = Math.hypot;
const RECT = [51, 216, 110, 251], NAME = 'บ้านสุขใจ', GX = [89, 92], GY = 216;
const T = {
  villa1: ['####D###W###', '#k...f#bb..#', '#k....#bb..#', '#..tt.#...c#', '#..tt.##d###', '#..........#', '#s.......hh#', '#s..tt.....#', '##WWW##D#W##'],
  villa2: ['###W###D####', '#bb..#....f#', '#bb..#....k#', '#....d....k#', '#c...#.tt..#', '###d####...#', '#.........s#', '#.hh......s#', '##W#D##WWW##'],
  villa3: ['###W####D###', '#bb..#....k#', '#bb..#....k#', '#....d....f#', '#c...#.tt..#', '###d##.tt..#', '#..........#', '#####d##...#', '#bb...c#..s#', '#bb...c#..s#', '##WW####D#W#'],
  guard: ['#####', '#o.c#', '#o..W', '###D#'],
};
// [แบบ, x, y, หันขึ้น, กลับซ้ายขวา]
const PUT = [['villa3', 74, 221, 0, 0], ['villa3', 96, 221, 0, 1], ['villa2', 53, 240, 1, 0], ['villa1', 66, 240, 1, 0], ['villa2', 79, 240, 1, 1], ['villa1', 92, 240, 1, 0]];
// ของในบ้านคนมีเงิน: ของใช้มากกว่าของกิน
const LOOT = {
  'villa.c': { n: [1, 3], of: [['cloth', 4, 1, 3], ['aid', 2, 1, 2], ['fever', 1.2], ['batt', 2, 1, 2], ['needle', 1.2], ['comm', .8], ['pic', 1], ['school', .8], ['bulb', 1.5]] }, 'villa.s': { n: [0, 1], of: [['batt', 2], ['snack', 1.5], ['lighter', 1], ['tape', 1]] },
  'villa.k': { n: [0, 2], of: [['can', 2], ['curry', 1.5], ['rice', 2], ['oil', 1.5], ['salt', 1.5], ['knife', 1.4], ['pot', 1.5], ['lighter', 1.5], ['water', 1.5], ['bottle', 1.5]] }, 'villa.f': { n: [1, 2], of: [['water', 3], ['sweet', 2], ['coffee', 2], ['egg', 1.5, 1, 2], ['veg', 1.5]] },
  'villa.h': { n: [1, 2], of: [['clock', 1.5], ['batt', 2, 1, 2], ['pic', 1.5], ['wire', 1.5], ['tape', 1.5], ['bulb', 1.5]] }, 'guard.o': { n: [0, 1], of: [['batt', 2], ['coffee', 1.5], ['snack', 1]] }, 'guard.c': { n: [1, 2], of: [['rope', 1.5], ['tape', 1.5], ['batt', 2], ['aid', 1]] },
};
const STORY = { estate: { n: 'ป้อมยาม', p: ['สมุดเข้าออก: "บ้าน 6 หลังไปกันหมดแล้ว ทุกหลังเปิดสัญญาณกันขโมยทิ้งไว้ ไฟยังไม่ดับอย่าไปงัดเล่น ดังลั่นทั้งซอย"', 'ข้างล่างเขียนด้วยปากกาแดง: "พวงกุญแจสำรองอยู่ใต้เคาน์เตอร์ ใครอยู่ต่อก็ปิดประตูหมู่บ้านด้วย รั้วเราแข็งแรง"'] } };
const LABEL = { h: 'ตู้โชว์', c: 'ตู้เสื้อผ้า' };
// HP ประตูทางเข้าบานละเท่าไร · RING ดังกี่วินาที · FAR ไกลกี่ช่อง
const HP = 1200, RING = 20, FAR = 34;

const build = (K, prev) => ({ est: ST.grab(K, RECT, prev, n => {
  const { so, fl, prop, box, put, L } = K, late = k => L[k].slice(n[k]), cut = L.props.filter((p, i) => i < n.props && ['tree', 'palm'].includes(p.k) && p.x >= 51 && p.x <= 109 && p.y >= (p.x < 72 ? 233 : 216) && p.y <= 251); for (const p of cut) so(p.x, p.y, p.x, p.y, 0);
  // รั้วรูปตัวแอล ซอย ทางเท้าหน้าบ้าน
  const wall = (x0, y0, x1, y1) => { so(x0, y0, x1, y1, 1); for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { K.floor[K.at(x, y)] = 'slab'; K.tint[K.at(x, y)] = 8; } };
  for (const w of [[72, 216, 109, 216], [109, 216, 109, 251], [51, 251, 109, 251], [51, 233, 51, 251], [51, 233, 72, 233], [72, 216, 72, 233]]) wall(...w); fl(GX[0], 215, GX[1], 237, 'road'); fl(52, 234, 108, 237, 'road'); so(GX[0], GY, GX[1], GY, 0); fl(93, 217, 93, 233, 'walk'); fl(88, 221, 88, 233, 'walk');
  const b = put('guard', 84, 217, { n: 'ป้อมยาม', loot: 'guard', fl: 'tileG', col: 4, story: 'estate' }), H = PUT.map(([t, x, y, up, fx], i) => put(t, x, y, { n: NAME, loot: 'villa', fl: i % 2 ? 'tileW' : 'tileR', col: i, up, fx })); for (const q of [b, ...H]) q.cop = 1;
  for (const d of late('doors')) { if (d.b === b.id) { d.lock = 0; continue; } if (d.out) d.lock = 1; } for (const p of late('props')) so(p.x, p.y, p.x + p.w - 1, p.y + p.h - 1, p.v); for (const q of late('boxes')) if (q.b !== b.id && LABEL[q.loot]) q.name = LABEL[q.loot]; for (const t of late('taps')) t.gas = 8;
  for (const q of H) { const d = L.doors.find(d => d.b === q.id && d.front && !d.win), up = d.y === q.y; fl(d.x, up ? 238 : q.y + q.h, d.x, up ? 239 : 233, 'slab'); const x = q.id === H[1].id ? d.x - 3 : d.x + 2, y = up ? q.y - 1 : q.y + q.h; prop('pots', x, y, 2, 1, 3, { box: box('กระถาง', x, y, 2, 1, 'pots', q.id).id }); }
  for (let x = GX[0]; x <= GX[1]; x++) L.doors.push({ x, y: GY, open: 1, hp: HP, max: HP, broken: 0, bd: 0, b: b.id, side: 0, out: 0, front: 0, lock: 0, gate: 1, name: 'ประตูหมู่บ้าน' });
  for (const [x, y, c] of [[61, 238, '#6b7f8c'], [81, 238, '#a8402e'], [75, 232, '#a39a80'], [102, 232, '#8a8f86']]) prop('sedan', x, y, 4, 2, 3, { c, box: box('ท้ายรถ', x, y, 4, 2, 'car').id });
  prop('pool', 98, 217, 8, 3, 3); L.taps.push({ x: 102, y: 219, k: 'jar', b: -1, left: 40 }); prop('slide', 74, 218, 3, 1, 3); prop('swing', 78, 218, 3, 1, 3); prop('bin', 94, 233, 1, 1, 3, { box: box('ถังขยะ', 94, 233, 1, 1, 'bin').id });
  L.signs.push({ x: 95, y: 216, w: 9, t: 'หมู่บ้านสุขใจ', i: 1, up: 1 }); for (const [x, y] of [[94, 219], [73, 233], [65, 238], [91, 238], [107, 238]]) { prop('pole', x, y, 1, 1, 3); L.lamps.push({ x: x + .5, y: y + .5, r: 7, st: 1 }); }
  return { b, cut, all: [b, ...H].map(q => ({ x: q.x, y: q.y, w: q.w, h: q.h })), homes: H.map(q => q.id), gate: { x: 91, y: GY + .5 } };
}) });
const land = g => ST.land(g, g.m.est, { x: g.m.est.x + 3.5, y: g.m.est.y + 1.5, s: 'estate' });

// ---------- ของกับคนข้างใน ----------
// al บ้านไหนยังมีสัญญาณ · t ดังอีกกี่วินาที · b หลังที่กำลังดัง
const fresh = () => ({ al: PUT.map(() => 1), t: 0, k: 0, b: -1 }), h = (n, s) => { let v = Math.imul(n * 7919 ^ s * 5741, 1274126177); v ^= v >>> 15; return (Math.imul(v, 2246822519) >>> 0) / 4294967296; };
// ครั้งเดียวต่อเมือง · old = เมืองที่เริ่มก่อนมีหมู่บ้าน
function seed(g, s, old) {
  const m = g.m, c = m.est, B = m.boxes.filter(b => b.b === c.id || c.homes.includes(b.b)), put = (b, L) => { g.arms[b.id] = (g.arms[b.id] || []).concat(L); }; if (old) ST.clearOut(g, c); g.est = fresh();
  put(B.find(b => b.b === c.id && b.loot === 'o'), [['vkey', 1]]); const pick = (l, i) => { const L = B.filter(b => c.homes.includes(b.b) && b.loot === l); return L[Math.floor(h(i, s) * L.length)]; }; put(pick('c', 1), [['hike', 1]]); put(pick('c', 2), [['kit', 1], ['aid', 2]]); put(pick('h', 3), [['wire', 4]]); { const L = m.boxes.filter(b => b.x >= 51 && b.y >= 232 && b.y <= 239 && b.x <= 109 && b.name === 'ท้ายรถ'); put(L[Math.floor(h(4, s) * L.length)], [['cell', 1]]); }
  for (const b of B) if (b.loot === 'pots') b.key = h(b.id, s) < .34 ? b.b : undefined;
  // แผงโซลาร์หลังบ้านสองหลัง
  for (const [X, Y] of [[82, 219], [62, 250]]) { let at = null; for (let r = 0; r < 5 && !at; r++) for (let i = -r; i <= r && !at; i++) { const x = X + i + .5, y = Y + .5; if (g.free(x, y, .45) && g.inside(x, y) < 0 && !g.things.some(t => hyp(t.x - x, t.y - y) < 1)) at = [x, y]; } if (at) g.things.push({ ...SU().fresh(), id: g.tid++, k: 'sun', x: at[0], y: at[1], cd: 0, left: 0, n: 6, cl: X === 82 ? 1 : 0 }); }
  const add = (x, y) => { x += .5; y += .5; return g.free(x, y, .3) && !(old && g.ps.some(p => hyp(p.x - x, p.y - y) < 10)) ? g.addZ(x, y) : null; };
  for (const [x, y] of [[87, 219], [82, 227], [104, 227], [98, 223], [60, 246], [73, 245], [70, 241], [84, 246], [99, 245], [90, 226], [91, 235], [60, 235], [76, 236], [100, 235], [105, 241], [86, 222]]) add(x, y);
}

// ---------- ประตูทางเข้า ----------
const side = (g, d) => g.m.doors.filter(o => o.gate);
function swing(g, p, d) {
  const L = side(g, d), on = d.open ? 0 : 1, in1 = (o, r) => o.x > GX[0] - r && o.x < GX[1] + 1 + r && Math.abs(o.y - GY - .5) < .5 + r; if (!on && (g.ps.some(q => !q.away && in1(q, .3)) || g.z.some(z => z.st !== 'dead' && in1(z, .3)) || g.piles.some(q => q.bike && in1(q, q.bike > 1 ? 1.2 : .6)))) return g.no('มีอะไรขวางประตูอยู่');
  for (const o of L) if (!o.broken) o.open = on; g.fields.clear(); g.gen++; g.noise(GX[0] + 2, GY + .5, 7, 'p'); g.emit({ k: 'vgate', open: on, x: GX[0] + 2, y: GY + .5 }); return 1;
}

// ---------- กุญแจกับสัญญาณกันขโมย ----------
const mine = (g, b) => g.m.est.homes.indexOf(b), key = (g, p, d) => d.lock && !d.win && mine(g, d.b) >= 0 && g.has(p, 'vkey') > 0;
// ไขด้วยพวงกุญแจ: ทั้งหลังปลดล็อก สัญญาณปิดไปด้วย
function turn(g, p, d) { if (!key(g, p, d)) return 0; const i = mine(g, d.b); for (const o of g.m.doors) if (o.b === d.b && !o.win) o.lock = 0; g.est.al[i] = 0; if (g.est.b === d.b) g.est.t = 0; if (!g.est.al.some(Boolean)) g.lose(p, 'vkey'); g.emit({ k: 'est1', a: 'key' }); return 1; }
// กุญแจของบ้านหลังนั้นเอง หรือเปิดจากข้างใน
function off(g, b) { const i = mine(g, b); if (i >= 0) g.est.al[i] = 0; }
// งัดหรือทุบกระจก
function trip(g, b) { const s = g.est, i = mine(g, b); if (i < 0 || !s.al[i] || !g.hot(b)) return; s.al[i] = 0; s.t = RING; s.k = 0; s.b = b; g.emit({ k: 'est1', a: 'ring' }); }
const box1 = (g, b) => { const d = g.m.doors.find(d => d.b === b && d.front && !d.win), q = g.m.builds[b]; return { x: d.x + .5, y: d.y === q.y ? d.y + 1.4 : d.y - .4 }; };
function near(g, p, add) { const s = g.est; if (!(s.t > 0) || g.inside(p.x, p.y) !== s.b) return; const o = box1(g, s.b); add('est', o.x, o.y, 'ปิดสัญญาณกันขโมย', 1.8, null, -1); }
function press(g, p) { p.act = { k: 'est', t: 0, d: 1.6, o: null, tick: 0 }; return 1; }
function done(g) { if (g.est.t > 0) { g.est.t = 0; g.emit({ k: 'est1', a: 'off' }); } }
function run(g, dt) { const s = g.est; if (!(s.t > 0)) return; if (!g.hot(s.b)) { s.t = 0; return; } s.t -= dt; if ((s.k -= dt) > 0) return; s.k = 1; const q = g.m.builds[s.b], x = q.x + q.w / 2, y = q.y + q.h / 2; g.noise(x, y, FAR, 'bottle', 1); g.ev[g.ev.length - 1].mute = 1; g.emit({ k: 'alarm', x, y }); }
const row = g => [g.est.al.reduce((n, v, i) => n | (v ? 1 << i : 0), 0), g.est.t > 0 ? 1 : 0, g.est.b], take = (g, r) => { if (r) Object.assign(g.est, { al: PUT.map((_, i) => r[0] >> i & 1), t: r[1] ? RING : 0, b: r[2] }); };
const EST = { T, LOOT, STORY, RECT, PUT, HP, RING, FAR, build, land, fresh, seed, swing, key, turn, off, trip, near, press, done, run, row, take }; if (N) module.exports = EST; else root.ESTATE = EST;
})(typeof window !== 'undefined' ? window : globalThis);
