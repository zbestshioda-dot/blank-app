// โรงพักกลางเมือง (GDD 8.3): ห้องขังที่ยังมีตัวอยู่ข้างใน คลังอาวุธที่ล็อกอยู่ และรถสายตรวจที่ไซเรนยังดัง · ไม่มี DOM
// ตึกนี้ "ลงดิน" ทีหลังทุกอย่าง (land) ตอนท้ายของการสร้างเมือง ของที่สุ่มไว้ก่อนหน้าจึงอยู่ที่เดิมทุกชิ้น · เลขบ้าน เลขตู้ เลขประตูต่อท้ายเสมอ
(root => {
const hyp = Math.hypot;
const SITE = [121, 93, 167, 122], AT = [130, 94];
const T = { police: [
  '#################D##############',
  '#b...#b...#b...#...#rr..rrr..xx#',
  '#b...#b...#b...#...#.........xx#',
  '#....#....#....#...#...........#',
  '#....#....#....#...#rr......rrr#',
  '#iidi#iidi#iidi#...######d######',
  '#..............................#',
  '#..............................#',
  '#####d#########..#########d#####',
  '#ee..ee...c#..........#k..bb..c#',
  '#..........#..........#k..bb..c#',
  '#ee..ee...c#.oooooooo.#f.......#',
  '#..........#..........#....tt..#',
  '#ee..ee....d..........d....tt..#',
  '#.........c#.ll....ll.#s.......#',
  '#.........c#..........#s......c#',
  '##WWW###W####DDDD####W###WWW####'] };
// ไม่มีของกินเพิ่ม (ของกินทั้งเมืองมีเพดาน)
const LOOT = {
  'police.e': { n: [0, 2], of: [['batt', 2, 1, 2], ['tape', 2], ['lighter', 1.5], ['comm', 1.2], ['clock', .8], ['coffee', 1], ['cloth', 1], ['pic', .6]] }, 'police.c': { n: [0, 2], of: [['cloth', 2, 1, 2], ['batt', 2], ['aid', 1.5], ['comm', 1], ['school', .8], ['rope', 1]] },
  'police.o': { n: [1, 2], of: [['batt', 2], ['lighter', 1.5], ['tape', 1.5], ['aid', 1]] }, 'police.k': { n: [0, 2], of: [['pot', 1.5], ['salt', 1], ['lighter', 1], ['bottle', 2], ['coffee', 1.5]] }, 'police.f': { n: [0, 1], of: [['water', 2], ['coffee', 1.5], ['bottle', 1]] },
  'police.r': { n: [0, 1], of: [['batt', 2], ['rope', 2], ['cloth', 1.5], ['tube', 1]] }, 'police.x': { n: [1, 2], of: [['cloth', 2, 1, 3], ['rope', 1.5], ['tape', 1.5], ['batt', 1.5, 1, 2]] },
};
const STORY = { police: { n: 'โรงพัก', p: ['สมุดประจำวัน หน้าสุดท้าย: "ปืนเบิกออกไปหมดแล้ว เหลือในคลังกระบอกเดียว ห้ามใครเอาไปคนเดียว"', 'บรรทัดล่างลายมือเอียง: "โดนกัดตอนเอาข้าวไปส่ง ผมขังตัวเองไว้ห้องกลาง กุญแจคลังอยู่กับผม กุญแจห้องขังแขวนไว้หลังเคาน์เตอร์เหมือนเดิม"'] } };
const NAME = { e: 'โต๊ะทำงาน', c: 'ตู้เอกสาร', o: 'หลังเคาน์เตอร์แจ้งความ', r: 'ชั้นเก็บอาวุธ', x: 'ลังกระสุน' };
const CELL = 900, SAFE = 2400, PRY = { cell: [9, 18], safe: [18, 28] }, USES = 2, WAIL = 14, FAR = 55, BLOCK = .6, KG = 3;

// ---------- สร้างแล้วเก็บไว้ก่อน ----------
function build(K) {
  const { W, at, floor, solid, tint, fl, so, prop, box, put, L } = K, [x0, y0, x1, y1] = SITE, n = Object.fromEntries(Object.keys(L).map(k => [k, L[k].length])), ground = []; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const i = at(x, y); ground.push([i, floor[i], solid[i], tint[i]]); }
  const b = put('police', AT[0], AT[1], { n: 'โรงพัก', loot: 'police', fl: 'tileW', col: 1, sign: 'สถานีตำรวจ', story: 'police' }), D = L.doors.slice(n.doors); b.cop = 1;
  for (const d of D) { const r = d.y - b.y, c = d.x - b.x; if (r === 5) { d.side = 0; d.lock = 1; d.key = c < 16 ? 'ckey' : 'akey'; d.cell = c < 16 ? 1 : 0; d.hp = d.max = d.cell ? CELL : SAFE; d.name = d.cell ? 'ประตูห้องขัง' : 'ประตูคลังอาวุธ'; if (d.cell && c > 11) { d.lock = 0; d.open = 1; } } else if (d.win) d.lock = 1; else if (d.front) { d.lock = 0; d.open = c === 14 ? 1 : 0; } else if (d.out) d.lock = 1; }
  for (const p of L.props.slice(n.props)) so(p.x, p.y, p.x + p.w - 1, p.y + p.h - 1, p.v);   // ของชิ้นยาวต้องตันทั้งชิ้น
  for (const q of L.boxes.slice(n.boxes)) if (NAME[q.loot]) q.name = NAME[q.loot]; for (const p of L.props.slice(n.props)) if (p.k === 'bench' || p.k === 'counter') p.k = p.k === 'bench' ? 'desk' : 'cdesk'; { const s = L.signs[L.signs.length - 1]; s.x += 7; s.w -= 14; s.i = 2; }
  fl(126, 111, 166, 121, 'slab'); fl(121, 114, 125, 117, 'slab'); const c = prop('patrol', 148, 115, 5, 2, 4, { box: box('ท้ายรถสายตรวจ', 148, 115, 5, 2, 'car').id }); prop('flag', 134, 113, 1, 1, 3); for (const x of [139, 155, 163]) prop('block', x, 121, 2, 1, 3); L.lamps.push({ x: 145, y: 112, r: 6, st: 1 });
  for (const t of L.taps.slice(n.taps)) t.gas = 8; const parts = {}; for (const k in L) parts[k] = L[k].splice(n[k]); const plot = ground.map(([i]) => [i, floor[i], solid[i], tint[i]]); for (const [i, f, s, t] of ground) { floor[i] = f; solid[i] = s; tint[i] = t; }
  return { cop: { id: b.id, x: b.x, y: b.y, w: b.w, h: b.h, car: { x: c.x + 2.6, y: c.y + 1 }, parts, plot, W } };
}
// ลงดิน: เอาตึกมาวาง แล้วขยับของที่เคยอยู่ตรงนั้นออกมาข้างนอก
function land(g) {
  const m = g.m, c = m.cop; if (!c.parts) return; for (const k in c.parts) m[k].push(...c.parts[k]); for (const [i, f, s, t] of c.plot) { m.floor[i] = f; m.solid[i] = s; m.tint[i] = t; } for (const d of c.parts.doors) g.dg.set(d.y * m.W + d.x, d); c.parts = c.plot = null; m.hgt = null; g.fields.clear(); g.gen++;
  let at = null; for (let r = 0; r < 9 && !at; r++) for (const x of [146.5, 146.5 - r, 146.5 + r]) if (!at && !m.solid[Math.floor(c.y + 12) * m.W + Math.floor(x)]) at = x; g.notes.push({ x: at, y: c.y + 12.5, s: 'police' }); clearOut(g);
}
const within = (m, o, r = .6) => { const c = m.cop; return o.x > c.x - r && o.x < c.x + c.w + r && o.y > c.y - r && o.y < c.y + c.h + r; };
// ที่ว่างนอกตึกที่ใกล้สุด
function spot(g, o, r, used) { const m = g.m; for (let d = 0; d < 40; d += .5) for (let i = 0; i < 20; i++) { const x = o.x + Math.cos(i * .314) * d, y = o.y + Math.sin(i * .314) * d; if (within(m, { x, y }, r + .2) || !g.free(x, y, r) || g.inside(x, y) >= 0 || m.floor[Math.floor(y) * m.W + Math.floor(x)] === 'water' || used.some(q => hyp(q.x - x, q.y - y) < q.r + r)) continue; return [x, y]; } return null; }
function clearOut(g) {
  const m = g.m, used = [], out = (o, r) => { if (!within(m, o) && !(o.x > SITE[0] && o.x < SITE[2] + 1 && o.y > SITE[1] && o.y < SITE[3] + 1 && !g.free(o.x, o.y, Math.min(r, .3)))) return 0; const p = spot(g, o, r, used); if (!p) return 0; const snap = o.k && !o.bike ? v => Math.floor(v) + .5 : v => v; o.x = snap(p[0]); o.y = snap(p[1]); used.push({ x: o.x, y: o.y, r }); return 1; };
  for (const q of g.piles) if (!(q.bike > 3)) out(q, q.bike > 1 ? 1.5 : q.bike ? .6 : .4); for (const t of g.things) out(t, ['coop', 'plot', 'gen', 'sun'].includes(t.k) ? .9 : .5);
  for (const z of g.z) if (z.st !== 'dead' && out(z, .35)) { z.tx = z.sx = z.x; z.ty = z.sy = z.y; if (z.wx != null) z.wx = null; } used.length = 0;
  for (const p of g.ps) out(p, .4); for (const b of g.birds) if (out(b, .3)) { b.tx = b.x; b.ty = b.y; } if (g.dog && out(g.dog, .4)) { g.dog.tx = g.dog.x; g.dog.ty = g.dog.y; }
}

// ---------- ของกับคนข้างใน ----------
const fresh = () => ({ n: USES, t: 0, k: 0 });
// ครั้งเดียวต่อเมือง · old = เมืองที่เริ่มก่อนมีโรงพัก
function seed(g, old, turn) {
  const m = g.m, c = m.cop, B = m.boxes.filter(b => b.b === c.id), R = B.filter(b => b.loot === 'r'), one = l => B.find(b => b.loot === l), put = (b, L) => { g.arms[b.id] = (g.arms[b.id] || []).concat(L); }; if (old) clearOut(g); g.cop = fresh();
  put(R[0], [['pistol', 5]]); put(R[1], [['vest', 1]]); put(R[2], [['shell', 10]]); put(R[3], [['kit', 2], ['baton', 1]]); put(one('x'), [['round', 12]]); put(one('o'), [['ckey', 1]]); put(B.find(b => b.loot === 'c'), [['baton', 1]]);
  const add = (x, y) => { x += c.x + .5; y += c.y + .5; return g.free(x, y, .3) && !g.ps.some(p => hyp(p.x - x, p.y - y) < 10 && old) ? g.addZ(x, y) : null; }, k = add(8, 3) || g.addZ(c.x + 8.5, c.y + 3.5); turn(k); k.bag = [g.mk('akey')];
  for (const [x, y] of [[2, 3], [3, 2], [9, 7], [23, 6], [3, 12], [8, 10], [13, 12], [20, 13], [16, 15], [27, 15], [10, 20], [24, 21], [31, 19]]) add(x, y);
}

// ---------- ประตูที่ต้องใช้กุญแจ ----------
const kit = (g, p) => p.ws.some(w => w.k === 'crowbar') || g.has(p, 'crowbar');
const label = (g, p, d) => (g.has(p, d.key) ? 'ไข' : 'งัด') + d.name;
// ไขได้ = 0 (เปิดต่อเลย) · นอกนั้นจัดการเองแล้ว
function unlock(g, p, d) {
  if (g.has(p, d.key)) { d.lock = 0; if (d.key === 'akey' || !g.m.doors.some(o => o.key === d.key && o.lock)) g.lose(p, d.key); g.emit({ k: 'cop', a: d.key }); return 0; }
  if (!kit(g, p)) { g.no(d.cell ? 'ต้องมีกุญแจห้องขังหรือชะแลง' : 'ประตูเหล็กหนา ต้องมีกุญแจคลังหรือชะแลง'); return 1; } const [t, v] = PRY[d.cell ? 'cell' : 'safe']; p.act = { k: 'pry', t: 0, d: t, o: d, tick: 0, r: v }; return 1;
}
// ลูกกรงที่ล็อกอยู่เขย่าได้ แต่ไม่พัง
function rattle(g, z, d, dt) { z.bash -= dt; if (z.bash <= 0) { z.bash = 1.4; g.emit({ k: 'bang', x: d.x, y: d.y }); g.noise(d.x + .5, d.y + .5, 8, z.id); } }

// ---------- ไซเรนรถสายตรวจ ----------
function near(g, p, add) { const s = g.cop, c = g.m.cop.car; if (Math.abs(p.x - c.x) < 3 && Math.abs(p.y - c.y) < 3) add('cop', c.x, c.y, s.t > 0 ? 'ปิดไซเรน' : s.n > 0 ? 'เปิดไซเรน' : g.has(p, 'cell') ? 'ใส่แบตเตอรี่ให้รถสายตรวจ' : 'แบตเตอรี่รถหมด', 2.2, null, -2); }
function press(g, p) { const s = g.cop; if (s.t <= 0 && s.n <= 0 && !g.has(p, 'cell')) return g.no('แบตเตอรี่หมดแล้ว ใส่ลูกใหม่ได้'); p.act = { k: 'cop', t: 0, d: s.t > 0 || s.n > 0 ? 1.2 : 4, o: null, tick: 0 }; return 1; }
function done(g, p) { const s = g.cop; if (s.t > 0) { s.t = 0; return g.emit({ k: 'cop1', a: 'off' }); } if (s.n > 0) { s.n--; s.t = WAIL; s.k = 0; return g.emit({ k: 'cop1', a: 'on', n: s.n }); } if (!g.has(p, 'cell')) return; g.lose(p, 'cell'); s.n = USES; g.emit({ k: 'cop1', a: 'cell' }); }
function run(g, dt) { const s = g.cop; if (!(s.t > 0)) return; s.t -= dt; if ((s.k -= dt) > 0) return; s.k = 1; const c = g.m.cop.car; g.noise(c.x, c.y, FAR, 'bottle', 1); g.ev[g.ev.length - 1].mute = 1; g.emit({ k: 'siren', x: c.x, y: c.y }); }
const row = g => [g.cop.n, g.cop.t > 0 ? 1 : 0], take = (g, r) => { if (r) { g.cop.n = r[0]; g.cop.t = r[1] ? WAIL : 0; } };
const COP = { T, LOOT, STORY, SITE, CELL, SAFE, PRY, USES, WAIL, FAR, BLOCK, KG, build, land, clearOut, within, fresh, seed, label, unlock, rattle, near, press, done, run, row, take }; if (typeof module !== 'undefined') module.exports = COP; else root.COP = COP;
})(typeof window !== 'undefined' ? window : globalThis);
