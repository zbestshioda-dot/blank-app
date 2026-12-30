// ชั้น 2 ของห้องแถวกลางเมือง (GDD 12.1, 15.1): สองแถวที่หันหน้าเข้าหากัน แต่ละแถวเดินถึงกันทางดาดฟ้าหลังบ้าน · ไม่มี DOM
// แปลนชั้นบนวางไว้ใต้แมพ (แถว 342 ลงไป) ขนาดเท่าชั้นล่างพอดี จึงแปลงพิกัดด้วยการบวกอย่างเดียว
// บันได (m.steps ที่มี k): lad บันไดลิงในบ้าน · jump โดดจากดาดฟ้าลงหลังบ้าน ขึ้นกลับไม่ได้ · sill หน้าต่างกับเรือที่จอดหน้าบ้าน
// g.loft.h = เลขบ้านที่ถอดกลอนฝาบันไดแล้ว (ที่เหลือลงกลอนจากข้างบน ต้องขึ้นทางอื่นก่อน) · m.over = ห้องชั้นบน → บ้านชั้นล่าง
(root => {
const hyp = Math.hypot, RM = typeof module !== 'undefined' ? require('./rooms.js') : root.ROOMS;
const F = s => s.trim().split('\n').map(r => r.trim());
// แถวบน = ฝั่งดาดฟ้า แถวล่าง = ฝั่งถนน
const T = {
  up1: F(`
    ######D##
    #bb....c#
    #bb....c#
    #.......#
    ###..####
    #......s#
    #.tt...s#
    #.......#
    #########`),
  up2: F(`
    ##D######
    #c....bb#
    #c....bb#
    #.......#
    #.......#
    #..##d###
    #x.....h#
    #x......#
    #########`),
  up3: F(`
    ######D##
    #rr...xx#
    #rr...xx#
    #.......#
    #.xx..r.#
    #.xx..r.#
    #.......#
    #oo.....#
    #########`),
};
// ของชั้นบนฝั่งที่เข้าได้ทางเรือ: ไม่มีใครขึ้นไปถึงตั้งแต่วันแรก
const LOOT = {
  'loft.c': { n: [2, 3], of: [['aid', 3, 1, 2], ['cloth', 3, 1, 3], ['batt', 2.5, 1, 2], ['fever', 2], ['needle', 1.5], ['hike', .7], ['clock', .8]] }, 'loft.x': { n: [2, 3], of: [['can', 1.6, 1, 2], ['water', 4, 1, 3], ['rice', 2, 1, 2], ['fuel', 2, 1, 2], ['rope', 2], ['plank', 2, 1, 2], ['oil', 1.5]] },
  'loft.r': { n: [2, 3], of: [['wire', 3, 1, 3], ['tube', 2, 1, 2], ['sheet', 2.5, 1, 2], ['tape', 2], ['cell', 1.1], ['nail', 2, 8, 16]] }, 'loft.h': { n: [2, 3], of: [['can', 1.5], ['noodle', 1.5, 1, 2], ['coffee', 2], ['seed', 2, 1, 2], ['bulb', 2, 1, 2], ['batt', 2]] }, 'loft.o': { n: [1, 2], of: [['comm', 1], ['batt', 3, 1, 2], ['lighter', 1.5], ['alcohol', 2]] },
  'attic.h': { n: [1, 2], of: [['cloth', 2, 1, 2], ['batt', 2], ['lighter', 1], ['needle', 1], ['snack', 1], ['pic', .8]] },
};
const STORY = { loft: { n: 'ชั้น 2 ฝั่งโน้น', p: ['ผ้าปูที่นอนผูกต่อกันสามผืน ปลายอยู่ที่หน้าต่าง ข้างๆ เขียนด้วยสีเทียน: "น้ำมาแล้ว เดี๋ยวเรือก็มา"', 'รอยขีดบนผนังนับได้ 19 วัน ข้างขีดสุดท้ายมีคนวาดเรือลำเล็กไว้ นั่งกันสามคน'] } };
// แถวห้อง: x y มุมชั้นล่าง · X Y มุมชั้นบน · up หันหน้าขึ้นเหนือ · t แบบห้องทีละหลัง · open บันไดที่ไม่ได้ลงกลอนตั้งแต่ต้น · hop ช่องที่โดดลงได้
// row = ของบนดาดฟ้า [ภาพ, ช่อง, แถวนับจากขอบ, กว้าง, solid, ชื่อตู้]
const DEEP = 13, ROWS = [
  { x: 50, y: 52, X: 198, Y: 344, up: 0, loot: 'loft', open: [], hop: [21, 45], story: 3, t: ['up1', 'up3', 'up2', 'up1', 'up3', 'up2', 'up1'], row: [['wash', 3, 1, 3, 3], ['jar', 9, 1, 1, 3], ['crate', 13, 1, 2, 4, 'ลังไม้'], ['pots', 25, 1, 2, 3], ['wash', 30, 1, 3, 3], ['crate', 37, 1, 2, 4, 'ลังไม้'], ['jar', 41, 1, 1, 3], ['pots', 50, 1, 2, 3]] },
  { x: 50, y: 75, X: 198, Y: 370, up: 1, loot: 'attic', open: [2, 5], hop: [20, 44], t: ['up2', 'up3', 'up1', 'up2', 'up1', 'up2', 'up3'], row: [['pots', 4, 1, 2, 3], ['crate', 10, 1, 2, 4, 'ลังไม้'], ['jar', 17, 1, 1, 3], ['wash', 24, 1, 3, 3], ['pots', 31, 1, 2, 3], ['jar', 36, 1, 1, 3], ['wash', 48, 1, 3, 3]] },
];
// ช่องที่ยืนปีนบันไดในบ้านชั้นล่าง ชิดผนังด้านเหนือเสมอ
const cell = (t, up) => up ? t === 'row2' ? [2, 5] : [7, 1] : t === 'row1' ? [5, 6] : t === 'row2' ? [2, 9] : [5, 5];
function build(K, steps) {
  const { fl, so, prop, box, put, builds, taps, lay } = K, over = {}, strips = [], ground = builds.slice(), add = o => steps.push({ ...o, i: steps.length });
  for (const [n, R] of ROWS.entries()) {
    const L = ground.filter(b => b.y === R.y && b.x >= R.x && b.x < R.x + 57), W = L.length * 8 + 1, dx = R.X - R.x, dy = R.Y - R.y, ry = (r, h = 1) => R.up ? R.Y + DEEP - r - h : R.Y + r; strips.push({ x: R.X, y: R.Y, w: W, h: DEEP, n, dx, dy });
    fl(R.X, R.Y, R.X + W - 1, R.Y + DEEP - 1, 'slab'); so(R.X, R.Y, R.X + W - 1, R.Y + DEEP - 1, 0);
    L.forEach((b, i) => {
      let t = R.t[i], at = null; if (lay > 1) for (const k of [t, 'up1', 'up2', 'up3']) { const q = RM.ladder(b, R.up ? T[k].slice().reverse() : T[k], R.up ? 0 : 4); if (q && !at) { at = q; t = k; } }
      const u = put(t, R.X + i * 8, R.up ? R.Y : R.Y + 4, { n: b.n + ' ชั้น 2', loot: R.loot, up: R.up, col: b.col, story: R.story === i ? 'loft' : '' }); u.top = 1; over[u.id] = b.id; const fy = R.up ? R.Y : R.Y + DEEP - 1; prop('pane', u.x + 3, fy, 3, 1, 0);
      const [cx, cy] = at || cell(b.t, R.up), a = [b.x + cx + .5, b.y + cy + .5], c = [a[0] + dx, a[1] + dy]; prop('ladder', b.x + cx, b.y + cy - 1, 1, 2, 0); prop('hatch', u.x + cx, R.Y + cy, 1, 1, 0);
      add({ k: 'lad', b: b.id, x: a[0], y: a[1], to: c, n: 'ปีนขึ้นชั้น 2', up: 1 }); add({ k: 'lad', b: b.id, x: c[0], y: c[1], to: a, n: 'ลงชั้นล่าง', up: 0 });
      add({ k: 'sill', b: b.id, x: u.x + 4.5, y: fy + (R.up ? 1.5 : -.5), to: [b.x + 4.5, R.up ? b.y - 1.5 : b.y + DEEP + 1.5], n: 'ลงเรือ', up: 0 });
    });
    so(R.X, ry(1, 3), R.X, ry(1, 3) + 2, 1); so(R.X + W - 1, ry(1, 3), R.X + W - 1, ry(1, 3) + 2, 1); prop('rail', R.X, ry(0), W, 1, 2);
    for (const [k, x, r, w, v, name] of R.row) { const X = R.X + x, y = ry(r, k === 'crate' ? 2 : 1), p = prop(k, X, y, w, k === 'crate' ? 2 : 1, v); if (name) p.box = box(name, X, y, w, 2, 'x').id; if (k === 'jar') taps.push({ x: X + .5, y: y + .5, k: 'jar', b: -1, left: 8 }); }
    for (const x of R.hop) add({ k: 'jump', x: R.X + x + .5, y: ry(1) + .5, to: [R.x + x + .5, R.up ? R.y + DEEP + .5 : R.y - .5], n: 'โดดลงหลังบ้าน', up: 0 });
  }
  return { over, strips };
}

const root1 = (m, b) => m.over && m.over[b] != null ? m.over[b] : b, strip = (m, y) => (m.strips || []).find(s => y >= s.y && y < s.y + s.h) || null, on = (m, p) => p.y >= m.town ? strip(m, p.y) : null;
const shut = (g, s) => s.k === 'lad' && !(g.loft && g.loft.h.includes(s.b));
const h = (n, s) => { let v = Math.imul(n * 7307 ^ s * 5923, 1274126177); v ^= v >>> 15; return (Math.imul(v, 2246822519) >>> 0) / 4294967296; };
// ครั้งเดียวต่อเมือง: กลอนฝาบันได และผู้ติดเชื้อที่ค้างอยู่ข้างบน (เหนือบ้านเราไม่มี)
function seed(g, s) {
  const m = g.m, H = []; for (const R of ROWS) { const L = m.builds.filter(b => b.id < m.upper && b.y === R.y && b.x >= R.x && b.x < R.x + 57); for (const i of R.open) H.push(L[i].id); } g.loft = { h: H };
  const drop = (x0, y0, w, d, k) => { for (let t = 0; t < 40; t++) { const x = x0 + h(k * 50 + t, s) * w, y = y0 + h(k * 50 + t + 900, s) * d; if (g.free(x, y, .32)) return g.addZ(x, y); } };
  let k = 0; for (const u of m.builds) if (u.top) { const far = u.loot === 'loft', n = m.over[u.id] === m.home ? 0 : far ? h(u.id, s) < .55 ? 2 : 1 : h(u.id, s) < .55 ? 1 : 0; for (let i = 0; i < n; i++) drop(u.x + 1, u.y + 1, u.w - 2, u.h - 2, ++k); }
  for (const q of m.strips) for (let i = 0; i < (q.n ? 1 : 2); i++) drop(q.x + (q.n ? 30 : 2), q.y + (q.n ? 9 : 1), q.w - (q.n ? 32 : 4), 3, ++k + 40);
}

// ---------- ขึ้นลง ----------
// ช่องที่จะไปโผล่มีของวางอยู่ = เลื่อนไปช่องว่างข้างๆ
const land = (g, [x, y]) => { if (g.free(x, y, .3)) return [x, y]; for (let r = 1; r < 4; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (g.free(x + i, y + j, .3) && g.los(x, y, x + i, y + j)) return [x + i, y + j]; return [x, y]; };
const label = (g, s) => s.k === 'sill' ? g.skiff(s) ? s.n : '' : !shut(g, s) ? s.n : s.up ? 'ฝาบันไดลงกลอน' : 'ถอดกลอนแล้วลง';
function press(g, p, s) {
  if (s.up && shut(g, s)) return g.no('ฝาข้างบนลงกลอนไว้ ต้องขึ้นชั้น 2 ทางอื่นก่อน'); if (s.k !== 'lad' && p.drag) return g.no('วางเพื่อนลงก่อน');
  p.act = { k: 'step', t: 0, d: s.k === 'lad' ? shut(g, s) ? 3 : 1.4 : s.k === 'sill' ? 1.8 : .8, o: s, tick: 0 }; return 1;
}
// deep = น้ำข้างล่างลึกเท่าไร · โดดลงน้ำไม่เจ็บ
function done(g, p, s, climb, deep) {
  if (s.k === 'jump') { [p.x, p.y] = land(g, s.to); p.open = null; g.emit({ k: 'stair', up: 0 }); g.noise(p.x, p.y, 9, 'p'); if (deep >= .6) return; p.hp = Math.max(1, p.hp - 4); if (g.rnd() < .3) { const WD = typeof module !== 'undefined' ? require('./wound.js') : root.WOUND, b = WD.luck(g, 4) < .3 ? 2 : 1, at = WD.hurt(g, p, WD.pick(g, p, WD.LEGS), 0, b); g.emit({ k: b > 1 ? 'broke' : 'sprain', at }); } return; }
  if (shut(g, s)) { if (s.up) return; g.loft.h.push(s.b); g.emit({ k: 'loft' }); } climb(g, p, { ...s, to: land(g, s.to) });
}

// ---------- เสียงจากชั้นบนลงไปถึงข้างล่าง ----------
// ตัวที่ได้ยินเดินมาที่ตีนบันได แล้วปีนขึ้นมา ถ้าฝาลงกลอนอยู่ก็ได้แค่มารออยู่หน้าบ้าน
function below(g, x, y, r, src, lure, noise) {
  const s = strip(g.m, y); if (!s || r < 8 || typeof src === 'number') return; const L = g.m.steps.filter(q => q.k === 'lad' && !q.up && strip(g.m, q.y) === s).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x)), a = L[0], o = L.find(q => !shut(g, q) && Math.abs(q.x - x) < 12), n = g.ev.length;
  if (o) { noise(o.to[0], o.to[1], r * .8, src, lure); g.loud = { i: g.m.steps.find(q => q.up && q.b === o.b).i, t: g.t + 16 }; } else noise(a.to[0], a.to[1], r * .8, src, lure); for (const e of g.ev.slice(n)) if (e.k === 'noise') e.mute = 1;
}
function run(g, dt) {
  const l = g.loud; if (!l || (g.loftT = (g.loftT || 0) - dt) > 0) return; g.loftT = .5; if (g.t > l.t) { g.loud = null; return; }
  const s = g.m.steps[l.i], T = g.trail || (g.trail = []); if (T.length > 5) return; let k = 0; for (const z of g.z) if (z.st === 'inv' && !z.me && hyp(z.x - s.x, z.y - s.y) < 1.9 && !T.some(q => q.id === z.id)) T.push({ id: z.id, s: s.i, t: 1 + k++ * .8 });
}
// ร่างเดิมของเราอยู่ตรงไหนในแผนที่: อยู่ชั้นบนแต่เรายืนข้างล่าง = ชี้ที่ตึกข้างล่าง · เล่นกับเพื่อนเซิร์ฟเวอร์บอกมาแค่ร่างของเราเอง (corpse)
function bodies(g, p) {
  const m = g.m, up = p.y >= m.town, L = p.corpse ? [p.corpse] : g.z.filter(z => z.me && z.st !== 'dead' && (z.pid == null || z.pid === p.id)).map(z => [z.x, z.y]);
  return L.filter(q => !up || q[1] >= m.town).map(([x, y]) => { if (up || y < m.town) return [x, y]; const s = strip(m, y), b = g.inside(x, y), r = b < 0 ? -1 : root1(m, b), B = m.builds[r >= 0 && m.builds[r].y < m.town ? r : m.hosp]; return s ? [x - s.dx, y - s.dy] : [B.x + B.w / 2, B.y + B.h / 2]; });
}
const LOFT = { T, bodies, LOOT, STORY, ROWS, build, root: root1, strip, on, shut, seed, land, label, press, done, below, run }; if (typeof module !== 'undefined') module.exports = LOFT; else root.LOFT = LOFT;
})(typeof window !== 'undefined' ? window : globalThis);
