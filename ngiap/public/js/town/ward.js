// โรงพยาบาล บันได และทางจบ "ขึ้นฟ้า" ฉบับย่านแรก (GDD 17) · ไม่มี DOM · บทอยู่ในไฟล์นี้ ห้ามเฉลยในข่าวหรือหน้าโปรโมต
// g.wd: f ของที่ใส่วิทยุแล้ว (ตาม NEED) · fx ซ่อมวิทยุแล้ว · tx ส่งสัญญาณสำเร็จกี่คืน · td ส่งล่าสุดวันไหน · rd เครื่องจอดอยู่ถึงเวลาไหน (0 = ไม่มี) · win วันที่เครื่องลงครั้งแรก · sm ให้เซรุ่มไปแล้ว
//       on left cut miss nt wv tk pl = คืนเปิดไฟรับเครื่อง (กติกาเดียวกับ siege ใน voice.js) · go คนที่ขึ้นเครื่องไปแล้ว
(root => {
const N = typeof module !== 'undefined', { DAY } = N ? require('./items.js') : root.ITEMS, VO = N ? require('./voice.js') : root.VOICE, SR = N ? require('./serit.js') : root.SERIT, SO = N ? require('./south.js') : root.SOUTH, LO = N ? require('./upper.js') : root.LOFT, SP = () => N ? require('./spawn.js') : root.SPAWN, hyp = Math.hypot;
const LONG = 120, NIGHTS = 3, NEED = [['wire', 2], ['tube', 1], ['tape', 1], ['cell', 1]], SHORT = { wire: 'สายไฟ', tube: 'ท่อเหล็ก', tape: 'เทป', cell: 'แบตเตอรี่รถ' };
const fresh = () => ({ f: [0, 0, 0, 0], fx: 0, tx: 0, td: 0, rd: 0, win: 0, sm: 0, on: 0, left: 0, cut: 0, miss: 0, nt: 0, wv: 0, tk: 0, pl: 0, go: [] });

// ---------- บท ----------
Object.assign(VO.PAGES, {
  kaew1: { at: 'ร้านดอกไม้', n: 'ร้านดอกไม้', p: ['บนเคาน์เตอร์มีใบสั่ง: "ดอกไม้เยี่ยมไข้ ชั้น 3 เตียง 1 ถึง 11 ส่งทุกวัน คนจ่ายคือพยาบาลแก้ว"', 'วันหลังๆ เปลี่ยนเป็นลายมือคนส่ง: "ลิฟต์ไม่มี บันไดมืด แก้วลงมารับเองที่หน้าตึก บอกว่าบนดาดฟ้ายังมีวิทยุ"'] },
  kaew2: { at: SO.HOSP, n: 'สมุดเวร ชั้นล่าง', p: ['"เครื่องปั่นไฟหลังตึกรวนอีกแล้ว ใครอยู่เวรช่วยดูสายไฟกับเทปให้ที ห้องมันอยู่มุมใน ใกล้ประตูหลัง"', '"ถ้าได้ยินเสียงข้างล่าง ให้ปิดประตูบันไดก่อน แล้วค่อยหาว่าเสียงอะไร - แก้ว"'] },
  kaew3: { at: 'โรงพยาบาล ชั้น 3', n: 'สมุดของแก้ว', p: ['"เหลือ 11 เตียง เครื่องช่วยหายใจ 4 เครื่อง น้ำมันพอถึงเช้า ศูนย์กู้ภัยบอกว่าจะมารับ ให้เปิดไฟดาดฟ้าไว้ให้เห็น"', '"เปิดไฟแล้วพวกข้างล่างขึ้นมา ปิดไฟแล้วเครื่องบินผ่านไป เราเลยเลือกปิด คนไข้หลับกันหมด ไม่มีใครตกใจ"', '"เหลือ 6 เตียง เหลือ 2 เตียง คืนนี้เหลือเราคนเดียว วิทยุบนดาดฟ้าสายขาด เราซ่อมไม่เป็น แต่หาสายไฟมาไว้ให้แล้ว"', '"ถ้าใครซ่อมได้ บอกเขาทีว่าแก้วไม่ได้โกรธ ที่เขามองไม่เห็นก็เพราะแก้วปิดไฟเอง"'] },
});
const TX = [
  ['ได้ยินแล้ว นี่ศูนย์กู้ภัย ใครพูดอยู่ แก้วหรือเปล่า', 'เราบินผ่านตึกนั้นทุกคืน ไม่เห็นไฟมาสามอาทิตย์แล้ว'],
  ['ไม่ใช่แก้วสินะ ไม่เป็นไร ขอบใจที่เปิดไฟให้', 'มีกี่คน มีใครถูกกัดไหม ตอบตามจริงนะ พรุ่งนี้พูดกันใหม่'],
  ['คืนพรุ่งนี้ลมดี เราจะเข้าไป เปิดไฟดาดฟ้าไว้ให้ตลอด', 'เสียงเครื่องดังมาก พวกมันจะขึ้นไปหา อย่าให้ไฟดับ'],
];
const LAND = ['เห็นไฟแล้ว ชัดมาก', 'แก้วบอกไว้ว่าคนที่เปิดไฟคือคนที่เลือกอยู่ เราจะรอถึงเช้า'];
const LEFT = ['คนขับไม่ถามว่ามาจากไหน แค่ยื่นหูฟังให้ แล้วชี้ลงไปที่ไฟดวงเดียวในเมือง', 'เขาจดชื่อเราต่อจากชื่อแก้ว ในสมุดเล่มเดียวกัน'];
const HURT = ['เขาส่องไฟดูแผลแล้วส่ายหน้า', 'ขึ้นไม่ได้ตอนนี้ แต่เขาวางหลอดยาไว้ให้หนึ่งหลอด ฉีดก่อน แล้วค่อยมาใหม่'], HURT2 = ['ยาหมดแล้วจริงๆ เขาขอโทษสองครั้ง', 'ต้องหายก่อนถึงจะขึ้นได้ หาเซรุ่มในโรงพยาบาลดู'];

// ---------- ตึก ----------
const up = (m, x, y) => y >= m.town;                                           // อยู่ชั้นบนหรือดาดฟ้า
const roof = (m, p) => { const r = m.roof; return p.x > r.x && p.x < r.x + r.w && p.y > r.y && p.y < r.y + r.h; };
const main = (m, b) => m.ward && m.ward.includes(b) ? m.hosp : LO.root(m, b);              // ไฟทั้งตึกมาจากเครื่องเดียวที่ชั้นล่าง
const lit = (g, x, y) => { const b = g.inside(x, y); return b >= 0 && g.m.ward.includes(b) ? g.hot(b) ? Math.max(g.lit, .75) : 0 : g.lit; };
const lights = g => g.hot(g.m.hosp) && !g.wd.cut ? [[-6, -5], [6, -5], [-6, 5], [6, 5]].map(([a, b]) => ({ x: g.m.pad.x + a, y: g.m.pad.y + b, r: 7 })).concat({ x: g.m.tx.x, y: g.m.tx.y, r: 4 }) : [];
// ถนนหน้าที่พัก (ฝูงใหญ่เดินไปทางนั้น)
const front = (g, b) => !b ? [80, 70] : b.y >= g.m.town ? [80, 273] : [b.x + b.w / 2, b.y > 300 ? 329 : b.y > 240 ? 273 : b.y > 100 ? 141 : 70];
// บ้านฝั่งตะวันออก: มาจากสองปลายถนนฝั่งนั้น · ปลายที่มีคนยืนอยู่ใกล้ไม่ใช้
const horde = (g, b) => { const s = b && b.y > 240, e = b && b.x > 250 ? 256 : 0, L = [s ? [6 + e, 270, 14 + e, 277] : [6 + e, 66, 14 + e, 73], s ? [240 + e, 270, 249 + e, 277] : [240 + e, 138, 249 + e, 145]], i = g.rnd() < .5 ? 0 : 1, busy = ([x0, y0, x1, y1]) => g.ps.some(p => g.on(p) && Math.hypot(p.x - (x0 + x1) / 2, p.y - (y0 + y1) / 2) < 30); return busy(L[i]) && !busy(L[1 - i]) ? L[1 - i] : L[i]; };
// ของที่แก้วหาไว้ เครื่องปั่นไฟหลังตึก และผู้ติดเชื้อของเมืองล่าง · old = เซฟที่เริ่มก่อนมีเมืองล่าง
function seed(g, old) {
  const m = g.m, h = m.builds[m.hosp]; g.south = 1; for (const d of m.doors) if (m.ward.includes(d.b) && d.b !== m.hosp) { d.lock = 0; d.open = 1; } else if (d.b === m.hosp && d.front && !d.win) d.lock = 0;
  g.things.push({ id: g.tid++, k: 'gen', x: h.x + 4.5, y: h.y + 16.5, n: 0, on: 0, cd: 0, left: 0, b: m.hosp, fl: 1, lq: 0 }); const o = VO.notes(m).find(n => n.s === 'kaew3'), q = g.pile(o.x, o.y + 1, []); g.put(q.items, g.mk('wire', 3)); g.put(q.items, g.mk('tape', 2));
  if (!old) return; const S = g.m.start; for (const [n, x0, y0, x1, y1] of m.zones) if (y0 >= 270 && x0 < 250) for (let i = 0; i < n; i++) g.drop1(x0, y0, x1, y1, S, 16);
  for (const b of m.builds) if (b.id >= m.south && !b.top && !b.cop && !m.ward.includes(b.id) && g.rnd() < .5) g.drop1(b.x + 1, b.y + 1, b.x + b.w - 2, b.y + b.h - 2, S, 0);
}
const vial = g => { const L = g.m.boxes.filter(b => b.b === g.m.lab && 'cr'.includes(b.loot)); return L[(g.serum || 0) % L.length].id; };   // เซรุ่มหลอดที่สองของเมือง ชั้น 3

// ---------- บันได ----------
function climb(g, p, s) {
  const L = g.z.filter(z => z.st === 'chase' && hyp(z.x - p.x, z.y - p.y) < 9).sort((a, b) => hyp(a.x - p.x, a.y - p.y) - hyp(b.x - p.x, b.y - p.y)).slice(0, 4); g.trail = (g.trail || []).concat(L.map((z, i) => ({ id: z.id, s: s.i, t: 1.2 + hyp(z.x - p.x, z.y - p.y) / 2 + i * .7 })));
  const q = p.drag && g.ps.find(q => q.id === p.drag); [p.x, p.y] = s.to; if (q) { q.x = p.x; q.y = p.y; } p.open = null; g.emit({ k: 'stair', up: s.up }); g.noise(p.x, p.y, 4, 'p');
}
// ตัวที่ไล่อยู่ขึ้นลงบันไดตามมา
function follow(g, dt) {
  if (!g.trail || !g.trail.length) return; for (const q of g.trail) { if ((q.t -= dt) > 0) continue; q.done = 1; const s = g.m.steps[q.s], z = g.z.find(z => z.id === q.id); if (!z || z.st === 'dead' || z.st === 'grab' || hyp(z.x - s.x, z.y - s.y) > 11) continue; const p = g.ps.filter(p => g.on(p)).sort((a, b) => hyp(a.x - s.to[0], a.y - s.to[1]) - hyp(b.x - s.to[0], b.y - s.to[1]))[0]; if (!p || hyp(p.x - s.to[0], p.y - s.to[1]) > 40) continue; [z.x, z.y] = s.k ? LO.land(g, s.to) : s.to; z.st = 'inv'; z.sx = z.tx = p.x; z.sy = z.ty = p.y; z.lure = 3; z.t = 0; z.stuck = 0; g.emit({ k: 'stair', z: 1, x: z.x, y: z.y }); } g.trail = g.trail.filter(q => !q.done);
}

// ---------- วิทยุบนดาดฟ้า ----------
const miss = g => NEED.map(([k, n], i) => [k, n - g.wd.f[i], i]).filter(q => q[1] > 0), text = g => miss(g).map(([k, n]) => SHORT[k] + (n > 1 ? ' ' + n : '')).join(' '), holds = (g, p) => miss(g).some(([k]) => g.has(p, k) > 0);
const by = (p, o, r) => hyp(p.x - o.x, p.y - o.y) < r;
function near(g, p, add) {
  const s = g.wd, m = g.m; for (const q of m.steps) if (Math.abs(q.x - p.x) < 2 && Math.abs(q.y - p.y) < 2) { const n = q.k ? LO.label(g, q) : q.n; if (n) add('step', q.x, q.y, n, q.k ? 1.2 : 1.5, q, .1); } if (!roof(m, p)) return; if (s.rd && by(p, m.pad, 4)) add('heli', p.x, p.y, 'ขึ้นเครื่องไปด้วย', 9, null, -.2);
  if (s.on) { if (s.cut) add('tx', m.tx.x, m.tx.y, 'สับสวิตช์ไฟกลับ', 2.6, null, -2); return; } if (s.rd) return;
  add('tx', m.tx.x, m.tx.y, !s.fx ? !miss(g).length ? 'ซ่อมวิทยุ' : holds(g, p) ? 'ใส่ของที่หามาได้' : 'ดูวิทยุบนดาดฟ้า' : s.tx < NIGHTS ? 'ส่งสัญญาณ' : 'เปิดไฟรับเครื่อง', 2.2, null, -.4);
}
function press(g, p, n) {
  const s = g.wd, act = (k, d, o = null) => { p.act = { k, t: 0, d, o, tick: 0 }; return 1; }; if (n.k === 'step') { if (p.bike) return g.no('ลงจากรถก่อน'); return n.o.k ? LO.press(g, p, n.o) : act('step', 1.1, n.o); }
  if (n.k === 'heli') { if (!s.rd) return 0; if (p.inf < 0) { g.emit({ k: 'ward1', a: 'ask' }); return 1; } if (!s.sm) { s.sm = g.day; g.gain(p, g.mk('serum')); g.emit({ k: 'ward1', a: 'vial' }); } else g.emit({ k: 'ward1', a: 'hurt' }); return 1; }
  if (s.on) return s.cut ? act('switch', 3) : 0; if (!s.fx) return !miss(g).length ? act('txfix', 14) : holds(g, p) ? act('tx', 1.5) : (g.emit({ k: 'ward1', a: 'need', s: text(g) }), 1);
  if (!g.hot(g.m.hosp)) return g.no('ไม่มีไฟ ซ่อมเครื่องปั่นไฟที่ชั้นล่างก่อน'); if (!VO.night(g)) return g.no('ส่งได้หลังหกโมงเย็น'); if (s.nt === g.day || s.td === g.day) return g.no('คืนนี้พอแล้ว รอคืนพรุ่งนี้'); if (g.vo.on || g.sr.on) return g.no('รอก่อน ข้างล่างยังวุ่นอยู่'); return act(s.tx < NIGHTS ? 'send' : 'light', s.tx < NIGHTS ? 6 : 2);
}
function done(g, p, c) {
  const s = g.wd, m = g.m; if (c.k === 'step') return c.o.k ? LO.done(g, p, c.o, climb, g.lv(...c.o.to)) : climb(g, p, c.o); if (!by(p, m.tx, 4)) return; if (c.k === 'switch') { if (s.on && s.cut) { s.cut = 0; g.emit({ k: 'ward', a: 'plug' }); } return; } if (s.on || s.rd) return;
  if (c.k === 'tx') { for (const [k, n, i] of miss(g)) { const q = Math.min(n, g.has(p, k)); if (q) { g.lose(p, k, q); s.f[i] += q; } } return g.emit({ k: 'ward1', a: 'give', s: text(g) }); }
  if (c.k === 'txfix' && !miss(g).length) { s.fx = 1; return g.emit({ k: 'ward', a: 'fix' }); } if (!s.fx || !g.hot(m.hosp) || !VO.night(g) || s.td === g.day || s.nt === g.day) return;
  if (c.k === 'send' && s.tx < NIGHTS) { s.tx++; s.td = g.day; g.emit({ k: 'ward', a: 'tx', n: s.tx }); const h = m.builds[m.hosp]; g.noise(h.x + 26, h.y - 3, 45, 'spk', 1); g.ev[g.ev.length - 1].mute = 1; }   // ไฟกะพริบบนดาดฟ้า เรียกตัวข้างล่างมาที่หน้าตึก
  if (c.k === 'light' && s.tx >= NIGHTS && !g.vo.on && !g.sr.on) { VO.begin(s, LONG); g.emit({ k: 'ward', a: 'on' }); }
}

// ---------- คืนเปิดไฟรับเครื่อง ----------
const C = { ev: 'ward', room: 18, loud: 22, reach: 1, cuts: [84, 40], wave: [1, 2, 3], gap: 26, climb: 3, long: LONG, ok: g => g.hot(g.m.hosp), call: (g, v) => { v.tk = 3; g.noise(g.m.pad.x, g.m.pad.y, C.loud, 'car', 1); g.ev[g.ev.length - 1].mute = 1; }, win: g => { const s = g.wd; s.rd = g.day * DAY + 240; if (!s.win) s.win = g.day; g.emit({ k: 'ward', a: 'land' }); } };
const spots = m => [[m.roof.x + 3, m.roof.y + 6, m.roof.x + 8, m.roof.y + 7], [m.roof.x + 3, m.roof.y + 19, m.roof.x + 6, m.roof.y + 20]];
const conf = g => ({ ...C, c: g.m.tx, from: spots(g.m) }), manned = g => g.ps.some(p => g.on(p) && by(p, g.m.tx, C.room));
// ตัวที่ยังเดินอยู่ในตึกขึ้นมาสมทบตั้งแต่ระลอกที่ C.climb: เคลียร์ตึกก่อนแล้วคืนนี้เบาลงจริง
function climbers(g, n) {
  const m = g.m, [x0, y0, x1, y1] = spots(m)[0], L = g.z.filter(z => z.st !== 'dead' && !z.me && up(m, z.x, z.y) && !roof(m, z) && !g.ps.some(p => g.on(p) && by(p, z, 16))).sort((a, b) => b.y - a.y).slice(0, n);
  for (const z of L) for (let i = 0; i < 12; i++) { const x = x0 + g.rnd() * (x1 - x0), y = y0 + g.rnd() * (y1 - y0); if (g.free(x, y, .35)) { z.x = x; z.y = y; z.st = 'idle'; z.t = 0; z.vh = 1; break; } }
}
function run(g, dt) { const s = g.wd, w = s.wv; follow(g, dt); VO.siege(g, s, conf(g), dt); if (s.on && s.wv > w && s.wv >= C.climb) climbers(g, 1); if (s.rd && g.ck > s.rd) { s.rd = 0; s.tx = NIGHTS - 1; s.nt = 0; g.emit({ k: 'ward', a: 'bye' }); } }
const goal = g => { const s = g.wd; return !s.on ? '' : !g.hot(g.m.hosp) ? 'เครื่องปั่นไฟดับ ลงไปสตาร์ทที่ชั้นล่าง' : s.cut ? 'ไฟดาดฟ้าดับ สับสวิตช์ที่ตู้วิทยุ' : !manned(g) ? 'กลับไปที่ตู้วิทยุบนดาดฟ้า' : 'อย่าให้ไฟดับ เครื่องจะถึงในอีก ' + Math.ceil(s.left) + ' วินาที'; };
const step = g => { const s = g.wd, t = `(${s.tx} จาก ${NIGHTS} คืน)`; if (s.rd) return 'เครื่องจอดรอบนดาดฟ้า ไปด้วยหรืออยู่ต่อก็ได้ ก่อนเช้า'; if (!s.fx && !s.f.some(Boolean) && !['kaew2', 'kaew3'].some(k => g.read.includes(k))) return `ไปโรงพยาบาลทาง${SP().way(g, g.m.hosp)} บนดาดฟ้ามีวิทยุ`; if (miss(g).length) return 'หาไปซ่อมวิทยุบนดาดฟ้าโรงพยาบาล: ' + text(g); if (!s.fx) return 'ขึ้นไปซ่อมวิทยุบนดาดฟ้าโรงพยาบาล'; if (!g.hot(g.m.hosp)) return 'ทำให้โรงพยาบาลมีไฟ เครื่องปั่นไฟอยู่ชั้นล่าง'; const w = s.td === g.day || s.nt === g.day ? 'รอคืนพรุ่งนี้ ' : VO.night(g) ? '' : 'รอหกโมงเย็น '; return s.tx < NIGHTS ? w + (w ? 'แล้ว' : 'ขึ้นไป') + 'ส่งสัญญาณจากดาดฟ้า ' + t : w + (w ? 'แล้ว' : 'ขึ้นไป') + 'เปิดไฟรับเครื่องบนดาดฟ้า'; };
// เป้าหมายหลังจบเรื่องเสียงตามสาย: เรือใหญ่เมื่อถึงหน้าน้ำ นอกนั้นคือโรงพยาบาล
const both = g => { const c = SR.cyc(g); return !g.wd.rd && (g.sr.rd || !g.sr.win && (g.sr.here || c >= 19 && c < SR.BYE) || g.wd.win) ? SR.step(g) : step(g); }, over = g => g.sr.win && !g.sr.rd && g.wd.win && !g.wd.rd;
// ขึ้นเครื่องไป: เหมือนลงเรือ คนนี้ออกจากเมืองจริง เมืองกับที่พักอยู่ต่อ
const fly = (g, p) => { if (!g.wd.rd || p.inf >= 0 || !roof(g.m, p) || !by(p, g.m.pad, 5) || !SR.depart(g, p, g.wd.go, 4)) return 0; g.emit({ k: 'ward', a: 'left' }); return 1; };
const row = g => { const { wv, tk, pl, miss, left, ...v } = g.wd; return { ...v, left: v.on ? Math.ceil(left / 5) * 5 : 0 }; };
const WARD = { C, NEED, SHORT, NIGHTS, TX, LAND, LEFT, HURT, HURT2, LONG, fresh, up, roof, main, lit, lights, front, horde, seed, vial, miss, text, near, press, done, run, goal, step, both, over, fly, row }; if (N) module.exports = WARD; else root.WARD = WARD;
})(typeof window !== 'undefined' ? window : globalThis);
