// ลุงเสริฐกับเรือใหญ่ ทางจบ "ไปกับน้ำ" ฉบับย่านแรก (GDD 17) · ไม่มี DOM · บทอยู่ในไฟล์นี้ ห้ามเฉลยในข่าวหรือหน้าโปรโมต
// g.sr: ch ฟังลุงไปแล้วกี่ตอน · cd ฟังตอนล่าสุดวันไหน · f ของที่ส่งแล้ว (ตาม NEED) · fx ซ่อมเครื่องแล้ว · rd เครื่องติดแล้ว รอออก · here เรืออยู่ที่ท่า · win วันที่เครื่องติดครั้งแรก
//       on left cut miss nt wv tk pl = คืนติดเครื่อง (กติกาเดียวกับ siege ใน voice.js) · go คนที่ไปกับเรือแล้ว
(root => {
const N = typeof module !== 'undefined', { DAY } = N ? require('./items.js') : root.ITEMS, FL = N ? require('./flood.js') : root.FLOOD, VO = N ? require('./voice.js') : root.VOICE, LF = N ? require('./life.js') : root.LIFE, hyp = Math.hypot;
const COME = 24.5, BYE = FL.DOWN, LONG = 120, SPOT = { x: 78, y: 17.7 }, SHIP = { x: 78, y: 13.7, l: 15, w: 4.2 }, BOX = [70, 11, 85, 15];   // เรือใหญ่จอดขวางปลายท่าตลาด
const NEED = [['fuel', 8], ['cell', 1], ['tube', 1], ['wire', 1], ['tape', 1]], SHORT = { fuel: 'น้ำมัน', cell: 'แบตเตอรี่รถ', tube: 'ท่อเหล็ก', wire: 'สายไฟ', tape: 'เทป' };
const fresh = () => ({ ch: 0, cd: 0, f: [0, 0, 0, 0, 0], fx: 0, rd: 0, here: 0, win: 0, on: 0, left: 0, cut: 0, miss: 0, nt: 0, wv: 0, tk: 0, pl: 0, go: [] });

// ---------- บท ----------
const CH = [
  ['ลุงชื่อเสริฐ ขับเรือข้าวอยู่อำเภอข้างล่าง ตอนนี้ในเรือเหลือลุงคนเดียว', 'เอ็งเป็นคนแรกที่ตอบมา อย่าเพิ่งปิดนะ ฟังเฉยๆ ก็ได้'],
  ['มีคนบอกลุงว่ามันมากับข้าว ลุงขนข้าวมาทั้งชีวิต กินทุกมื้อ ไม่เห็นเป็นอะไร', 'อีกคนว่าไก่ อีกคนว่าน้ำ ลุงเลิกถามแล้ว'],
  ['ทุกหกโมงเย็นลุงดับเครื่อง ถ้าลมมาทางนี้จะได้ยินเสียงตามสายฝั่งเอ็ง', 'เสียงนั้นเคยสอนลูกสาวลุงคัดไทย ลุงจำได้'],
  ['ลูกสาวลุงไปทำงานในเมือง เบอร์สุดท้ายที่ลุงโทรหาก็เบอร์มัน', 'ลุงเลยเปิดวิทยุทิ้งไว้ทุกคืน เผื่อมันนึกได้ว่าลุงอยู่คลื่นนี้'],
  ['น้ำปีนี้มาก ลุงดูออก พอน้ำถึงตลาดฝั่งเอ็ง เรือใหญ่จะเข้าไปถึงท่าได้', 'ลุงจะไปรับ ใครอยากไปด้วยก็ไป ใครอยากอยู่ลุงก็แค่แวะกินข้าวด้วย'],
  ['เครื่องเรือลุงไม่ค่อยดี ไปถึงแล้วคงดับ', 'หาน้ำมันไว้ให้ลุงแปดขวด แบตเตอรี่รถลูกหนึ่ง ท่อเหล็ก สายไฟ แล้วก็เทป'],
];
const HERE = ['ลุงถึงแล้ว จอดอยู่ปลายท่าตลาด เครื่องดับไปเมื่อเช้า', 'เดินมาทางน้ำค่อยๆ นะ ลุงไม่รีบ'], READY = ['เครื่องติดแล้ว ลุงรออยู่ที่ท่า จะออกตอนน้ำเริ่มแห้ง', 'ไปหรืออยู่ก็มาบอกลุงด้วย จะได้ไม่ต้องหันกลับมามอง'];
const FACE = ['ตัวจริงผอมกว่าเสียงเยอะ', 'นั่งก่อน ข้าวยังอุ่นอยู่', 'ลุงไม่ได้คุยกับใครแบบเห็นหน้ามานานแล้ว', 'เดี๋ยวลุงดูเครื่องให้ ส่วนของที่ขาดต้องพึ่งเอ็ง'];
const nav = g => { const c = FL.cyc(g); return c < COME ? 'อีก ' + Math.max(1, Math.ceil(COME - c)) + ' วัน ' + (g.tide ? 'ร่องน้ำน่าจะลึกพอให้เรือใหญ่เข้า' : 'น้ำน่าจะถึงตลาดฝั่งเอ็ง') : 'น้ำลงแล้ว เรือใหญ่เข้าไม่ถึง ไว้รอบหน้า'; };
const IDLE = ['วันนี้ได้ปลาสามตัว แต่ไม่มีใครให้แบ่ง', 'เมื่อคืนเห็นไฟดวงหนึ่งทางฝั่งเอ็ง ใช่บ้านเอ็งหรือเปล่า', 'กินข้าวหรือยัง ถ้ายังก็ไปกินก่อน ลุงไม่ไปไหน', 'พูดออกเสียงบ้าง เดี๋ยวลืมเสียงตัวเอง'];
// วิทยุวันนี้พูดอะไร · ก่อนวันที่ 8 เป็นหน้าที่ของสถานีเดิม
function talk(g) {
  const s = g.sr, d = g.day; if (d < 8) return null; if (s.ch && s.cd === d) return CH[s.ch - 1]; if (s.rd) return READY; if (s.here) return HERE; const L = [IDLE[d % IDLE.length], nav(g)];
  if (s.go.length) return ['คนที่ไปกับลุงสบายดี กินข้าวด้วยกันทุกเย็น', 'เขาฝากบอกว่า ถ้าน้ำขึ้นอีกเมื่อไร ลุงจะพาไปจอดที่ท่าเดิม']; if (g.vo.win && d % 2) return VO.SOET.slice(0, 2); return L;
}
function hear(g) { const s = g.sr; if (g.day < 8 || s.cd === g.day || s.ch >= CH.length || s.here) return 0; s.ch++; s.cd = g.day; return 1; }

// ---------- ของที่เรือขาด ----------
const miss = g => NEED.map(([k, n], i) => [k, n - g.sr.f[i], i]).filter(q => q[1] > 0), text = g => miss(g).map(([k, n]) => SHORT[k] + (n > 1 ? ' ' + n : '')).join(' '), holds = (g, p) => miss(g).some(([k]) => g.has(p, k) > 0);
function near(g, p, add) {
  const s = g.sr; if (!s.here || hyp(p.x - SPOT.x, p.y - SPOT.y) > 4) return; if (s.on) { if (s.cut) add('ship', SPOT.x, SPOT.y, 'ดึงเชือกออกจากใบพัด', 2.6, null, -2); return; }
  add('ship', SPOT.x, SPOT.y, s.rd ? 'ลงเรือไปกับลุงเสริฐ' : s.fx ? 'ติดเครื่องเรือ' : !miss(g).length ? 'ซ่อมเครื่องเรือ' : holds(g, p) ? 'ส่งของให้ลุงเสริฐ' : 'คุยกับลุงเสริฐ', 2.2, null, -.4);
}
function press(g, p) {
  const s = g.sr, act = (k, d) => { p.act = { k, t: 0, d, o: null, tick: 0 }; return 1; }; if (!s.here) return 0; if (s.on) return s.cut ? act('unrope', 3) : 0;
  if (s.rd) { g.emit({ k: 'ship1', a: 'ask' }); return 1; } if (!s.fx && miss(g).length) return holds(g, p) ? act('ship', 1.5) : (g.emit({ k: 'ship1', a: 'talk', n: g.day % FACE.length, s: text(g) }), 1);
  if (!s.fx) return act('shipfix', 14); if (s.nt === g.day) return g.no('เครื่องร้อนอยู่ รอพรุ่งนี้'); if (g.vo.on) return g.no('รอให้ประกาศจบก่อน'); return act('shipon', 2);
}
function done(g, p, c) {
  const s = g.sr; if (!s.here || hyp(p.x - SPOT.x, p.y - SPOT.y) > 4) return;
  if (c.k === 'unrope') { if (s.on && s.cut) { s.cut = 0; g.emit({ k: 'ship', a: 'plug' }); } return; } if (s.on || s.rd) return;
  if (c.k === 'ship') { for (const [k, n, i] of miss(g)) { const q = Math.min(n, g.has(p, k)); if (q) { g.lose(p, k, q); s.f[i] += q; if (k === 'fuel') g.gain(p, g.mk('bottle', q)); } } g.emit({ k: 'ship1', a: 'give', s: text(g) }); }
  if (c.k === 'shipfix' && !miss(g).length) { s.fx = 1; g.emit({ k: 'ship', a: 'fix' }); }
  if (c.k === 'shipon' && s.fx && s.nt !== g.day && !g.vo.on) { VO.begin(s, LONG); g.emit({ k: 'ship', a: 'on' }); }
}

// ---------- คืนติดเครื่อง ----------
const C = { ev: 'ship', c: { x: SPOT.x, y: 19 }, room: 14, loud: 18, reach: 30, cuts: [82, 38], wave: [2, 3, 3], gap: 26, long: LONG, from: [[54, 26, 68, 42], [90, 26, 106, 42]], ok: () => 1, call: (g, v) => { v.tk = 3; g.noise(SPOT.x, SPOT.y, C.loud, 'car', 1); g.ev[g.ev.length - 1].mute = 1; }, win: g => { const s = g.sr; s.rd = 1; if (!s.win) s.win = g.day; g.emit({ k: 'ship', a: 'ready' }); } };
const manned = g => g.ps.some(p => g.on(p) && hyp(p.x - C.c.x, p.y - C.c.y) < C.room);
function run(g, dt) {
  const s = g.sr, c = FL.cyc(g), at = c >= COME && c < BYE ? 1 : 0; g.m.big = at ? BOX : null;
  if (at && !s.here) { s.here = 1; g.emit({ k: 'ship', a: 'come' }); for (const q of g.piles) if (q.bike > 3 && !g.ps.some(p => p.bike === q.id) && q.x > BOX[0] - 2 && q.x < BOX[2] + 2 && q.y > BOX[1] - 2.2 && q.y < BOX[3] + 1.4) { q.y = 8.5; q.a = 0; } }
  if (!at && s.here) { const rd = s.rd; s.here = s.on = s.cut = s.rd = s.nt = 0; if (rd) { s.f = [0, 1, 1, 1, 1]; s.fx = 0; } for (const z of g.z) z.vh = 0; g.emit({ k: 'ship', a: rd ? 'bye' : 'late' }); }
  VO.siege(g, s, C, dt); if ((g.srt = (g.srt || 0) - dt) > 0) return; g.srt = 1; if (g.day > 7 && s.cd !== g.day && s.ch < CH.length && g.ps.some(p => g.on(p) && !p.slp && LF.hear(g, p, 6))) hear(g);
}
const goal = g => { const s = g.sr; return !s.on ? '' : s.cut ? 'เชือกพันใบพัด ไปดึงออกที่ปลายท่า' : !manned(g) ? 'กลับไปที่ท่า ลุงเสริฐอยู่คนเดียว' : 'อยู่ที่ท่าไว้ เครื่องกำลังร้อน อีก ' + Math.ceil(s.left) + ' วินาที'; };
const step = g => { const s = g.sr, c = FL.cyc(g); return s.rd ? 'เครื่องติดแล้ว ไปกับเรือ หรืออยู่ต่อก็ได้ ก่อนน้ำแห้ง' : s.here ? s.fx ? 'ไปติดเครื่องเรือใหญ่ที่ท่าตลาด' : miss(g).length ? s.ch || s.f.some(Boolean) ? 'หาให้เรือที่ท่าตลาด: ' + text(g) : 'มีเรือใหญ่มาจอดที่ท่าตลาด ไปดู' : 'ไปซ่อมเครื่องเรือใหญ่ที่ท่าตลาด' : s.ch < 5 ? 'เปิดวิทยุทุกวัน มีคนตอบมา' : c < COME ? `รอน้ำถึงตลาด อีก ${Math.max(1, Math.ceil(COME - c))} วัน ${miss(g).length ? 'หา' + text(g) : 'ของครบแล้ว'}` : 'รอน้ำรอบหน้า เรือจะกลับมา'; };

// ---------- ลงเรือไป ----------
// คนนี้ไปจริงพร้อมของที่ถือ เมืองกับที่พักอยู่ต่อ เป็นคนใหม่ในเมืองเดิมได้ · ไม่ใช่การตาย จึงไม่มีร่างเดินต่อ
// ใช้ร่วมกับเครื่องบนดาดฟ้า (ward.js) · go = รายชื่อคนที่ไป · out = หน้าจบแบบไหน
function sail(g, p) { const s = g.sr; if (!s.here || !s.rd || hyp(p.x - SPOT.x, p.y - SPOT.y) > 4 || !depart(g, p, s.go, 1)) return 0; g.emit({ k: 'ship', a: 'left' }); return 1; }
function depart(g, p, go, out) {
  if (p.st || p.grabs.length || p.bike) return 0; const days = Math.floor((g.ck - p.born) / DAY), w = p.inf >= DAY * 2 ? 2 : p.inf >= 0 ? 1 : 0;
  g.undrag(p); go.push([p.id, g.lives, p.job, days, g.day, w]); if (go.length > 40) go.shift(); p.days = (g.ck - p.born) / DAY; p.out = out + w; p.st = 'dead'; p.act = null; p.charge = -1; p.slp = p.light = 0; p.open = null; p.inv = []; p.bag = ''; p.ws = [{ k: 'fist', hp: 0 }]; p.w = 0; return 1;
}
const LAST = ['', 'ลุงมองแผลแล้วไม่ถามอะไร แค่ขยับที่นั่งข้างๆ ให้', 'ลุงรู้ตั้งแต่เห็นหน้า ลุงเอาผ้าห่มคลุมไหล่ให้ แล้วบอกว่า นั่งท้ายเรือนะ ลมเย็นดี'];
// เรืออยู่ตรงไหน เลื่อนเข้าออกตามเวลา ไม่ต้องส่งให้เพื่อน
function pose(g) { const c = (FL.cyc(g) - COME) * DAY, e = (FL.cyc(g) - BYE) * DAY; if (c < 0 || e > 40) return null; if (e > 0) return { x: SHIP.x + e * e * .02, a: 1 - e / 40, go: 1 }; const k = Math.min(1, c / 40); return { x: SHIP.x - (1 - k) * (1 - k) * 24, a: Math.min(1, k * 2), go: k < 1 ? 1 : 0 }; }
const row = g => { const { wv, tk, pl, miss, left, cd, ...v } = g.sr; return { ...v, cd, left: v.on ? Math.ceil(left / 5) * 5 : 0 }; };
const SERIT = { C, NEED, SHORT, CH, FACE, LAST, SHIP, SPOT, BOX, LONG, COME, BYE, fresh, talk, hear, miss, text, near, press, done, run, goal, step, sail, depart, cyc: FL.cyc, pose, row }; if (N) module.exports = SERIT; else root.SERIT = SERIT;
})(typeof window !== 'undefined' ? window : globalThis);
