// ฤดูน้ำหลาก ฉบับย่านแรก (GDD 15): รอบละ 36 วัน น้ำขึ้นวันที่ 21–30 · ไม่มี DOM
// ระดับน้ำคิดจากเวลาอย่างเดียว (g.ck กับ g.fd = เลื่อนรอบไปกี่วัน) จึงไม่ต้องเซฟและไม่ต้องส่งให้เพื่อน · พื้นแต่ละช่องสูงไม่เท่ากัน (hgt) ช่องที่ต่ำกว่าน้ำคือช่องที่ท่วม
// ลึกไม่ถึง 1 = แค่เข่า เดินช้าลง 40% · ลึกกว่านั้น = ถึงเอว วิ่งไม่ได้ แต่เรือผ่านได้
(root => {
const N = typeof module !== 'undefined', { DAY } = N ? require('./items.js') : root.ITEMS, hyp = Math.hypot;
const ROUND = 36, UP = 21, WARN = 15, DOWN = 31, KNEE = .08, WAIST = 1, IN = 1.35, STEP = [[21, 0], [21.4, 1], [24, 1], [24.4, 2], [27, 2], [27.4, 3], [29, 3], [31, 1], [32, 0]];
const cyc = g => ((g.ck / DAY - (g.fd || 0)) % ROUND + ROUND) % ROUND + 1, day = g => Math.floor(cyc(g));   // วันที่เท่าไรของรอบน้ำ (1–36)
const level = g => g.tide === 2 ? 0 : g.tide === 1 ? Math.min(1, full(g)) : full(g);   // เมืองที่เลือกน้ำเบาท่วมแค่ที่ต่ำ เมืองที่ปิดไว้ไม่ท่วมเลย
function full(g) { const c = cyc(g); if (c <= UP || c >= STEP[8][0]) return 0; for (let i = 1; i < STEP.length; i++) if (c < STEP[i][0]) { const [a, u] = STEP[i - 1], [b, v] = STEP[i]; return u + (v - u) * (c - a) / (b - a); } return 0; }
const rainy = g => { const d = day(g); return d >= WARN && d < DOWN; };
// ---------- พื้นสูงต่ำ ----------
const h2 = (x, y) => { let v = Math.imul(x * 374761393 ^ y * 668265263, 1274126177); v ^= v >>> 15; return (Math.imul(v, 2246822519) >>> 0) / 4294967296; };
const wave = (x, y, s) => { const X = Math.floor(x / s), Y = Math.floor(y / s), a = x / s - X, b = y / s - Y, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b), m = (p, q, k) => p + (q - p) * k; return m(m(h2(X, Y), h2(X + 1, Y), u), m(h2(X, Y + 1), h2(X + 1, Y + 1), u), v); };
// เมืองล่างเป็นที่สูงปานกลาง ลานโรงพยาบาลไม่เคยท่วม · ทุ่งนาต่ำสุด ตลาดริมคลองต่ำ ห้องแถวกับบ้านไม้กลาง (ถนนต่ำกว่าทางเท้า จึงกลายเป็นคลองก่อน) วัดกับศาลาสูง
// ฝั่งตะวันออก: ริมคลองกับรอบอ่างต่ำ ที่ว่าการสูง
const east = (x, y) => y < 47 ? 1.5 : y < 76 ? 2.3 : y < 138 ? x > 303 && x < 372 ? 3.7 : 2.6 : y < 206 ? x > 303 && x < 372 ? 1.6 : 2.4 : y < 270 ? x > 379 && x < 450 ? .9 : x < 300 ? 1.7 : 2.1 : x > 450 ? 1.7 : 2.6;
const zone = (x, y) => y >= 342 ? 9 : x > 253 ? east(x, y) : y > 253 ? x < 39 ? 1.9 : x > 224 ? 1.6 : y > 276 && x < 112 ? 4.2 : 2.6 : y > 216 ? .45 : x < 39 ? y > 170 ? 1.3 : 2.1 : x > 180 ? y < 64 ? 3.5 : y < 137 ? 2.5 : 1.45 : y < 47 ? 1.5 : y > 143 && y < 172 && x > 80 && x < 120 ? 3.6 : y > 172 ? 1.75 : y < 112 ? 2.5 : 3.3;
function hgt(m) {
  if (m.hgt) return m.hgt; const { W, H } = m, f = m.hgt = new Float32Array(W * H), soft = new Float32Array(W * H), R = 6;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) f[y * W + x] = zone(x, y);
  // ขอบย่านไล่ระดับ ไม่ตัดเป็นเส้นตรง
  for (const [dx, dy] of [[1, 0], [0, 1]]) { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let s = 0, n = 0; for (let k = -R; k <= R; k++) { const X = x + dx * k, Y = y + dy * k; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; s += f[Y * W + X]; n++; } soft[y * W + x] = s / n; } f.set(soft); }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; f[i] += (wave(x, y, 17) - .5) * .9 + (wave(x + 90, y + 40, 6) - .5) * .25 + (m.floor[i] === 'road' ? -.6 : 0); f[i] = Math.max(.08, f[i]); }
  for (const [x0, y0, x1, y1] of m.decks || []) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) f[y * W + x] = 9;
  for (const b of m.builds) { let s = 0; for (let y = b.y; y < b.y + b.h; y++) for (let x = b.x; x < b.x + b.w; x++) s += f[y * W + x]; s = b.raft ? 9 : s / (b.w * b.h) + (b.wood ? 2 : IN); for (let y = b.y; y < b.y + b.h; y++) for (let x = b.x; x < b.x + b.w; x++) f[y * W + x] = s; }   // พื้นบ้านยกสูงเท่ากันทั้งหลัง บ้านไม้ยกใต้ถุน
  for (const [x0, y0, x1, y1] of m.isles || []) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) f[y * W + x] = 9;
  for (let x = 0; x < W; x++) for (let y = 17; y < 22; y++) if (m.floor[y * W + x] === 'tileP') f[y * W + x] = 2.6;   // ท่าน้ำยกพื้น
  return f;
}
// น้ำลึกเท่าไรตรงนี้ (0 = แห้ง) · ในคลองไม่นับ
const at = (m, lv, x, y) => { if (!(lv > 0)) return 0; x = Math.floor(x); y = Math.floor(y); if (x < 0 || y < 0 || x >= m.W || y >= m.H) return 0; const i = y * m.W + x; if (m.floor[i] === 'water') return 0; const d = lv - hgt(m)[i] - (m.lift && m.lift.has(i) ? 2 : 0); return d > KNEE ? d : 0; };
const deep = (g, x, y) => at(g.m, g.m.lv, x, y);
// เรือผ่านได้: ถนนหรือลานที่ท่วมถึงเอว
const sail = (m, x, y) => m.lv > WAIST && !m.solid[y * m.W + x] && (m.floor[y * m.W + x] || 't')[0] !== 't' && at(m, m.lv, x, y) >= WAIST;
const drag = d => d <= 0 ? 1 : d < WAIST ? .6 : .42;
// ลุยน้ำ: ใช้ทั้งเซิร์ฟเวอร์และหน้าเว็บ จะได้เดาตรงกัน
function wade(g, p, i, go) { const d = p.bike && g.motor(p) ? 0 : deep(g, p.x, p.y); const k = (N ? require('./paddy.js') : root.PADDY).mud(g, p); if (!d && k === 1) return go(i); p.wd = drag(d) * k; go(d >= WAIST ? { ...i, run: 0 } : i); p.wd = 0; }

// ---------- บอกล่วงหน้า ----------
const SAY = { 15: 'ฝนเริ่มถี่ คลองปริ่มตลิ่ง ไปดูเสาวัดน้ำที่ท่าตลาดได้', 18: 'น้ำในคลองสูงขึ้นทุกวัน ของที่อยู่ในทุ่งควรย้ายขึ้นที่สูง', 21: 'น้ำล้นทุ่งนาแล้ว อีกสามวันถึงตลาด', 24: 'น้ำเข้าตลาด รถวิ่งไม่ได้แล้ว เรือไปได้ไกลขึ้น', 27: 'น้ำถึงห้องแถว ถนนกลายเป็นคลอง เรือเทียบหน้าต่างชั้น 2 ได้แล้ว', 29: 'น้ำเริ่มลด', 32: 'น้ำแห้งแล้ว ดินชุ่ม ปลูกอะไรก็งาม' };
const LOW = { 15: SAY[15], 18: SAY[18], 21: 'น้ำล้นทุ่งนาแล้ว ปีนี้น่าจะไม่ถึงตลาด', 32: SAY[32] }, CALM = { 15: 'ฝนเริ่มถี่ แต่ปีนี้คลองรับน้ำไหว' }, said = g => [SAY, LOW, CALM][g.tide || 0];
const NEXT = [[21, 'ทุ่งนา'], [24, 'ตลาดริมคลอง'], [27, 'ห้องแถวกลางเมือง']];
function gauge(g) { const d = day(g), n = NEXT.find(q => d < q[0]); if (g.tide === 2 || g.tide === 1 && d >= UP && d < DOWN) return g.tide === 2 ? 'น้ำนิ่งอยู่ใต้ขีดแรก ปีนี้ไม่น่าท่วม' : 'น้ำอยู่ขีดแรก ท่วมแค่ทุ่งนากับที่ต่ำ'; if (d < WARN) return 'น้ำยังต่ำกว่าขีดแรก อีก ' + (UP - d) + ' วันจะถึงหน้าน้ำ'; if (n) return `น้ำสูงขึ้นอีกคืบ อีก ${n[0] - d} วันถึง${n[1]}`; return d < 29 ? 'น้ำอยู่ขีดบนสุด อีก ' + (29 - d) + ' วันเริ่มลด' : d < 32 ? 'น้ำกำลังลด อีก ' + (32 - d) + ' วันแห้ง' : 'น้ำกลับลงคลองแล้ว'; }
const POLE = { x: 81.5, y: 20.5 };

// ---------- ทุกก้าว (เซิร์ฟเวอร์) ----------
// ของลอยมากับน้ำ และผู้ติดเชื้อที่ถูกพัดมา วันละชุด ไกลตาทุกคน
const DRIFT = [['plank', 2], ['bottle', 3], ['can', 1], ['rope', 1], ['fuel', 1], ['tyre', 1], ['water', 2], ['wire', 1], ['noodle', 2], ['cloth', 2], ['batt', 1]];
function drift(g, lost) {
  const { W, H } = g.m, spot = far => { for (let k = 0; k < 90; k++) { const q = g.ps[Math.floor(k / 9) % g.ps.length], x0 = Math.max(5, Math.min(W - 261, q ? q.x - 128 : 5)), x = x0 + g.rnd() * 246, y = 21 + g.rnd() * (H - 30); if (deep(g, x, y) && g.inside(x, y) < 0 && g.free(x, y, .35) && g.ps.every(p => hyp(p.x - x, p.y - y) > far)) return [x, y]; } return null; };
  for (const q of g.piles) if (q.fd && !g.ps.some(p => p.open === q.id)) q.gone = 1; g.piles = g.piles.filter(q => !q.gone);   // ของเมื่อวานลอยต่อไปแล้ว
  for (let i = 0; i < 6; i++) { const s = spot(14) || lost[i] && pier(g); if (!s) break; const [k, n] = lost[i] || DRIFT[Math.floor(g.rnd() * DRIFT.length)], q = g.pile(s[0], s[1], []); g.put(q.items, g.mk(k, n)); q.fd = 1; }
  if (g.z.filter(z => z.st !== 'dead').length < 430) for (let i = 0; i < 5; i++) { const s = spot(26); if (s) { const z = g.addZ(s[0], s[1]); z.kd = 2; z.spd = .85; } }
}
// เมืองที่น้ำไม่ท่วม: ของที่เรือใหญ่ยังขาดมาเกยที่ท่าตลาดแทน
const pier = g => { for (let k = 0; k < 40; k++) { const x = 70 + g.rnd() * 22, y = 18.5 + g.rnd() * 3; if (g.free(x, y, .35) && g.ps.every(p => hyp(p.x - x, p.y - y) > 10)) return [x, y]; } return null; };
// lost = ของที่เรือใหญ่ยังขาด ลอยมาให้วันละอย่างสองอย่าง จะได้ไม่มีเมืองไหนหาไม่ได้เลย
function run(g, dt, ct, lost = () => []) {
  const m = g.m, d = day(g); m.lv = level(g); if (g.fdd !== d) { if (g.fdd && said(g)[d]) g.emit({ k: 'flood', d }); if (g.fdd && d >= UP && d < 30) drift(g, lost()); g.fdd = d; }
  if (!m.lv) return;
  for (const p of g.ps) if (g.on(p) && !(p.bike && g.motor(p))) { const w = deep(g, p.x, p.y), top = w >= WAIST ? 100 : 60; if (w && p.wet < top) p.wet = Math.min(top, p.wet + ct * 2.4); if (w && p.slp) { p.slp = 0; const o = g.p; g.p = p; g.emit({ k: 'woke' }); g.p = o; } }
  if ((g.fdt = (g.fdt || 0) - dt) > 0) return; g.fdt = 1;
  for (const t of g.things) { const w = deep(g, t.x, t.y); if (t.k === 'gen' && t.on && w > .4) { t.on = 0; g.emit({ k: 'far', s: 'genout', x: t.x, y: t.y }); } if (t.k === 'plot' && t.cr && w > .4) { t.cr = ''; t.g = t.bug = t.fz = 0; t.wt = 100; g.emit({ k: 'flood', d: 0 }); } if (t.k === 'barrel' && w > .4) t.n = 12; if (t.k === 'lamp' && t.on && w > .4) t.on = 0; }
  for (const q of g.piles) if (q.bike > 1 && q.bike < 4 && q.on && deep(g, q.x, q.y) > .55) { const p = g.ps.find(p => p.id === q.by), o = g.p; q.on = 0; if (p) { p.vel = p.eng = 0; g.p = p; g.emit({ k: 'car', a: 'wet', n: '' }); g.p = o; } }
}
// เรือที่น้ำลดแล้วค้างบนบก: พอไม่มีใครอยู่ใกล้ กระแสน้ำพากลับไปที่ท่า
function ebb(g, piers) { for (const q of g.piles) if (q.bike > 3 && q.by < 0 && g.m.floor[Math.floor(q.y) * g.m.W + Math.floor(q.x)] !== 'water' && !sail(g.m, Math.floor(q.x), Math.floor(q.y)) && !(g.m.decks || []).some(d => q.x >= d[0] && q.x < d[2] + 1 && q.y >= d[1] && q.y < d[3] + 1) && g.ps.every(p => p.bike !== q.id && hyp(p.x - q.x, p.y - q.y) > 25)) { const s = piers.find(([x]) => !g.piles.some(o => o !== q && o.bike > 3 && hyp(o.x - x - 4.7, o.y - 18.1) < 4)); if (s) { q.x = s[0] + 4.7; q.y = 18.1; q.a = -1.57; } } }
const soil = g => { const d = day(g); return d >= DOWN ? 1.6 : 1; };   // น้ำลดแล้วดินดี
const FLOOD = { soil, said, KNEE, ROUND, UP, WARN, DOWN, WAIST, SAY, POLE, cyc, day, level, rainy, hgt, at, deep, sail, drag, wade, gauge, run, ebb }; if (N) module.exports = FLOOD; else root.FLOOD = FLOOD;
})(typeof window !== 'undefined' ? window : globalThis);
