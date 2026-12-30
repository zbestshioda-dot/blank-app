// โรงเรียน (GDD 8.3): หนังสือฝีมือในห้องสมุดที่ล็อกอยู่ ห้องพยาบาล กริ่งไฟฟ้าที่ยังดังตามเวลา และระฆังหน้าเสาธง · ไม่มี DOM
// กริ่งดังเองวันละ 3 ครั้งตราบใดที่อาคารมีไฟ เรียกผู้ติดเชื้อทั้งย่านมาที่โรงเรียน ปิดได้ ตั้งให้ดังเองก็ได้ · วิธีวางตึกอยู่ใน site.js
(root => {
const N = typeof module !== 'undefined', ST = N ? require('./site.js') : root.SITE, SK = () => N ? require('./skills.js') : root.SKILL, hyp = Math.hypot;
const RECT = [52, 167, 108, 203], AT = [58, 168];
const T = { school: [
  '#WW####WW#WW####WW####W####W###WW##WW###W#W##',
  '#........#........#hhh.hhhh.h#c......c#b.b.c#',
  '#..ee....#....ee..#..........#........#b.b.c#',
  '#........#........#.hhh..hhh.#.ee..ee.#.....#',
  '#n.n.n.n.#.n.n.n.n#..........#........#c....#',
  '#........#........#.hhh..hhh.#.ee..ee.#....k#',
  '#n.n.n.n.#.n.n.n.n#..........#.......c#.....#',
  '#........#........#..tt..tt..#........#.....#',
  '#######d###d###########d#######d########d####',
  '#...........................................#',
  '............................................#',
  '#..ll.........ll.........ll.......ll........#',
  '##...##...##...##...##...##...##...##...##.##'] };
// ไม่มีของกินเพิ่ม (ของกินทั้งเมืองมีเพดาน)
const LOOT = {
  'school.h': { n: [0, 1], of: [['tape', 2], ['pic', 1], ['batt', 1], ['cloth', 1]] }, 'school.e': { n: [0, 2], of: [['tape', 2], ['batt', 2], ['needle', 1], ['lighter', .6], ['coffee', 1], ['clock', .8], ['cloth', 1]] },
  'school.c': { n: [0, 2], of: [['cloth', 2, 1, 2], ['school', 1.5], ['rope', 1.5], ['tape', 1.5], ['broom', 1], ['bulb', 1.5]] }, 'school.k': { n: [0, 1], of: [['bottle', 3, 1, 2], ['bucket', 1], ['cloth', 1]] },
};
const STORY = { school: { n: 'โรงเรียน', p: ['กระดานดำห้องแรก: "หยุดเรียนจนกว่าจะบอก เด็กขึ้นรถไปกับครูครบ 42 คน นับสองรอบแล้ว"', 'ใต้ลงมาลายมืออีกคน: "กริ่งยังดังตามเวลาอยู่ ลุงปิดไม่เป็น กุญแจห้องสมุดกับห้องพยาบาลอยู่ที่ลุง ใครอยากอ่านหนังสือก็หยิบไปเถอะ" ลงชื่อ ภารโรง'] } };
const NAME = { h: 'ชั้นหนังสือ', e: 'โต๊ะครู', c: 'ตู้ไม้' };
// เวลาในวัน (เช้า เที่ยง เลิกเรียน) · RING ดังกี่วินาที · FAR, GONG ไกลกี่ช่อง · WAIT ตั้งแล้วอีกกี่วินาทีดัง
const SLOT = [300, 900, 1500], RING = 8, FAR = 36, GONG = 42, WAIT = 30, BOOKS = 4, WHISTLE = 26, DAY = 2880;

const build = (K, prev) => ({ sch: ST.grab(K, RECT, prev, n => {
  const { so, fl, prop, put, L } = K, b = put('school', AT[0], AT[1], { n: 'โรงเรียน', loot: 'school', fl: 'tileW', col: 3, sign: 'โรงเรียน', story: 'school' }), late = k => L[k].slice(n[k]), cut = L.props.filter((p, i) => i < n.props && ['tree', 'palm'].includes(p.k) && p.x >= 57 && p.x <= 103 && p.y >= 167 && p.y <= 202 && (p.y < 187 || p.x < 84)); b.cop = 1;
  for (const p of cut) if (p.y > 180 || p.y < b.y || p.x < b.x) so(p.x, p.y, p.x, p.y, 0);
  for (const d of late('doors')) { const c = d.x - b.x; if (d.win) d.lock = 1; else { d.side = 0; d.out = d.front = 0; d.open = c === 7 ? 1 : 0; if (c === 23 || c === 40) Object.assign(d, { lock: 1, key: 'skey', wood: 1, hp: 300, max: 300, name: c === 23 ? 'ประตูห้องสมุด' : 'ประตูห้องพยาบาล' }); } }
  for (const p of late('props')) { so(p.x, p.y, p.x + p.w - 1, p.y + p.h - 1, p.v); if (p.k === 'bench') p.k = 'desk'; if (p.k === 'table') p.k = 'rtable'; if (p.k === 'shelf') p.k = 'books'; } for (const q of late('boxes')) if (NAME[q.loot]) q.name = NAME[q.loot];
  { const s = L.signs[L.signs.length - 1]; s.x += 14; s.w -= 28; s.i = 3; } for (const t of late('taps')) t.gas = 8;
  for (const x of [3, 12]) prop('board', b.x + x, b.y + 1, 4, 1, 0); prop('ringer', b.x + 33, b.y + 1, 2, 1, 0);
  fl(57, 181, 103, 185, 'slab'); fl(78, 186, 82, 203, 'walk'); prop('flag', 80, 184, 1, 1, 3); prop('gong', 90, 182, 1, 1, 3); prop('pitch', 55, 188, 22, 13, 0); prop('goal', 54, 192, 1, 5, 3); prop('goal', 77, 192, 1, 5, 3, { fx: 1 }); for (const x of [74, 85]) prop('pots', x, 202, 2, 1, 3); K.L.lamps.push({ x: 83, y: 182.5, r: 6, st: 1 });
  return { b, cut, bell: { x: b.x + 33.3, y: b.y + 1.6 }, clock: { x: b.x + 34.9, y: b.y + 1.6 }, gong: { x: 90.5, y: 182.5 } };
}) });
const land = g => ST.land(g, g.m.sch, { x: g.m.sch.x + 6.5, y: g.m.sch.y + 3.5, s: 'school' });

// ---------- ของกับคนข้างใน ----------
const fresh = () => ({ on: 1, t: 0, w: 0, d: -1, k: 0 }), h = (n, s) => { let v = Math.imul(n * 7919 ^ s * 6151, 1274126177); v ^= v >>> 15; return (Math.imul(v, 2246822519) >>> 0) / 4294967296; };
// ครั้งเดียวต่อเมือง · old = เมืองที่เริ่มก่อนมีโรงเรียน
function seed(g, s, old) {
  const m = g.m, c = m.sch, B = m.boxes.filter(b => b.b === c.id), of = l => B.filter(b => b.loot === l), put = (b, L) => { g.arms[b.id] = (g.arms[b.id] || []).concat(L); }; if (old) ST.clearOut(g, c); g.sch = fresh();
  const H = of('h').sort((a, b) => h(a.id, s) - h(b.id, s)), K = SK().LINE.map((l, i) => ['b_' + l.id, h(i + 40, s)]).sort((a, b) => a[1] - b[1]); for (let i = 0; i < BOOKS; i++) put(H[i], [[K[i][0], 1]]);
  const C = of('c'), sick = C.filter(b => b.x > c.x + 38); put(sick[0], [['kit', 1], ['aid', 2]]); put(sick[1], [['alcohol', 1], ['fever', 1]]); put(C.find(b => b.x < c.x + 38), [['whistle', 1]]);
  const add = (x, y) => { x += c.x + .5; y += c.y + .5; return g.free(x, y, .3) && !(old && g.ps.some(p => hyp(p.x - x, p.y - y) < 10)) ? g.addZ(x, y) : null; }, k = add(27, 10) || g.addZ(c.x + 27.5, c.y + 10.5); k.bag = [g.mk('skey')];
  for (const [x, y] of [[2, 3], [6, 5], [12, 5], [16, 3], [23, 4], [27, 6], [33, 4], [36, 7], [42, 6], [9, 10], [18, 9], [38, 10], [20, 15], [32, 16], [5, 24], [12, 28]]) add(x, y);
}

// ---------- กริ่ง ระฆัง นกหวีด ----------
const lit = g => g.hot(g.m.sch.id), by = (p, o, r) => Math.abs(p.x - o.x) < r && Math.abs(p.y - o.y) < r;
function near(g, p, add) {
  const s = g.sch, { bell, clock, gong } = g.m.sch; if (by(p, gong, 3)) add('sch', gong.x, gong.y, 'เคาะระฆัง', 1.5, { a: 'gong' }); if (!by(p, bell, 5)) return;
  add('sch', bell.x, bell.y, s.t > 0 || s.w > 0 ? 'หยุดกริ่ง' : lit(g) ? 'ตั้งกริ่งให้ดัง' : 'กริ่งไม่มีไฟ', 1.7, { a: 'bell' }); add('sch', clock.x, clock.y, s.on ? 'ปิดกริ่งตามเวลา' : 'เปิดกริ่งตามเวลา', 1.7, { a: 'clock' });
}
function press(g, p, o) { const s = g.sch; if (o.a === 'bell' && !(s.t > 0 || s.w > 0) && !lit(g)) return g.no('อาคารนี้ไม่มีไฟ กริ่งไม่ดัง'); p.act = { k: 'sch', t: 0, d: o.a === 'gong' ? .8 : 1.2, o, tick: 0 }; return 1; }
function done(g, p, c) {
  const s = g.sch, a = c.o.a, G = g.m.sch.gong; if (a === 'gong') { g.noise(G.x, G.y, GONG, 'bottle', 1); g.ev[g.ev.length - 1].mute = 1; return g.emit({ k: 'gong', x: G.x, y: G.y }); }
  if (a === 'clock') { s.on = s.on ? 0 : 1; return g.emit({ k: 'sch1', a: s.on ? 'on' : 'off' }); } if (s.t > 0 || s.w > 0) { s.t = s.w = 0; return g.emit({ k: 'sch1', a: 'stop' }); } if (lit(g)) { s.w = WAIT; g.emit({ k: 'sch1', a: 'set' }); }
}
function run(g, dt) {
  const s = g.sch, ct = g.ck % DAY, i = SLOT.reduce((n, v, j) => ct >= v ? j : n, -1), key = g.day * 4 + i; if (i >= 0 && key > s.d) { s.d = key; if (s.on && ct - SLOT[i] < 25 && lit(g)) { s.t = RING; s.k = 0; } }
  if (s.w > 0 && (s.w -= dt) <= 0) { s.w = 0; if (lit(g)) { s.t = RING; s.k = 0; } } if (!(s.t > 0)) return; if (!lit(g)) { s.t = 0; return; } s.t -= dt; if ((s.k -= dt) > 0) return; s.k = 1; const { x, y } = g.m.sch.bell; g.noise(x, y, FAR, 'bottle', 1); g.ev[g.ev.length - 1].mute = 1; g.emit({ k: 'sbell', x, y });
}
function blow(g, p) { if (g.t - (p.wh ?? -9) < 2) return 1; p.wh = g.t; g.noise(p.x, p.y, WHISTLE, 'p'); g.ev[g.ev.length - 1].mute = 1; g.emit({ k: 'whistle', x: p.x, y: p.y }); return 1; }
const row = g => [g.sch.on, g.sch.t > 0 ? 1 : 0, g.sch.w > 0 ? 1 : 0], take = (g, r) => { if (r) Object.assign(g.sch, { on: r[0], t: r[1] ? RING : 0, w: r[2] ? WAIT : 0 }); };
const SCH = { T, LOOT, STORY, RECT, SLOT, RING, FAR, GONG, WAIT, BOOKS, WHISTLE, build, land, fresh, seed, near, press, done, run, blow, row, take }; if (N) module.exports = SCH; else root.SCHOOL = SCH;
})(typeof window !== 'undefined' ? window : globalThis);
