// เรื่องของเสียงตามสายกับทางจบ "อยู่ต่อ" ฉบับย่านแรก (GDD 17) · ไม่มี DOM · เฉลยอยู่ในไฟล์นี้ ห้ามใส่ในข่าวหรือหน้าโปรโมต
// g.vo: k อ่านจดหมายแล้ว · f ลำโพง 4 ต้นซ่อมหรือยัง · at เสียงออกที่ไหน (0 กลางแยก 1–4 เสา) · own ประกาศของเรา · on กำลังประกาศทั้งเมือง · left เหลือกี่วินาที
//       cut สายหลุด · miss เสียงขาดไปกี่วินาที · nt คืนที่ลองแล้วไม่สำเร็จ · win วันที่จบ · dead คนที่ตาย · fin รายชื่อที่อ่านในคืนนั้น
(root => {
const N = typeof module !== 'undefined', { DAY } = N ? require('./items.js') : root.ITEMS, EL = N ? require('./elec.js') : root.ELEC, hyp = Math.hypot;
const EVE = 1800, LATE = 2700, LONG = 150, CUTS = [105, 55], MISS = 45, ROOM = 14, WAVE = [0, 1, 1, 2, 2, 2], FIX = 10;
// ลำโพงขึ้นอยู่บนเสาไฟเดิม ไม่เพิ่มของในแมพ เซฟเก่าจึงใช้ได้
const POST = [[29.5, 65.5, 'เสาบ้านริมคลอง'], [233.5, 65.5, 'เสาหน้าวัด'], [233.5, 205.5, 'เสาทุ่งตะวันออก'], [29.5, 205.5, 'เสาบ้านสวน']].map(([x, y, n], i) => ({ i, x, y, n }));
const fresh = () => ({ k: 0, f: [0, 0, 0, 0], at: 0, own: '', on: 0, left: 0, cut: 0, miss: 0, nt: 0, win: 0, wv: 0, tk: 0, dead: [], fin: null });

// ---------- กระดาษ: ค่อยๆ พาไปหาห้องคุม ----------
const PAGES = {
  nuan1: { at: 'ร้านข้าวแกง', n: 'ร้านข้าวแกง', p: ['กระดานเมนู ลบไปครึ่งหนึ่งแล้วเขียนทับ: "ครูนวลบอกให้อยู่บ้าน เราก็อยู่บ้าน ใครหิวมาเคาะหลังร้าน"', 'ใต้ลงมาเป็นขีดนับ 9 ขีด ขีดสุดท้ายยาวกว่าขีดอื่น'] },
  nuan2: { at: 'คลินิกหมออ้อย', n: 'คลินิกหมออ้อย', p: ['สมุดคนไข้ คืนแรก: "ครูนวล แผลข่วนที่แขน เด็กที่เคยสอนทำ ครูไม่ยอมบอกชื่อเด็ก"', '"แนะนำให้นอนที่นี่ ครูบอกว่ามีงานต้องทำให้เสร็จก่อน ขอถ่านไปหมดลิ้นชัก"'] },
  nuan3: { at: 'กุฏิ', n: 'สมุดการบ้าน', p: ['ลายมือเด็ก: "ครูบอกพรุ่งนี้รถน้ำจะมาตอนสิบโมง หนูไปรอ ไม่มีรถน้ำ"', '"ครูบอกวันนี้อากาศดี แต่ฝนตกทั้งวัน หนูว่าครูไม่ได้มองออกไปข้างนอก"', '"แต่หนูชอบฟัง ตอนครูพูด ข้างนอกไม่มีใครเดินผ่านบ้านเลย"'] },
  // ต้นเหตุ 3 ชิ้นที่ขัดกันเอง ไม่เฉลย (GDD 17.2)
  why1: { at: 'โรงสีข้าว', n: 'สมุดชั่งข้าว', p: ['"ข้าวล็อตเมื่อวานซืนมีกลิ่นแปลก เม็ดชื้นทั้งที่ตากแล้ว คนแบกกระสอบสามคนไข้ขึ้นพร้อมกัน"', '"เถ้าแก่บอกให้ขายไปก่อน"'] },
  why2: { at: 'โกดังตลาด', n: 'ใบส่งของ', p: ['"ยาพ่นไก่ 40 ลัง ส่งให้ฟาร์มก่อนข้าวจะเข้าโรงสีหนึ่งอาทิตย์ คนขับรถถูกไก่จิก แผลไม่ยอมแห้ง"', 'มีคนเขียนต่อท้ายด้วยปากกาคนละสี: "ข้าวไม่เกี่ยว เริ่มจากตรงนี้"'] },
  why3: { at: 'วิหาร', n: 'สมุดหลวงพี่', p: ['"คนแรกมาขอน้ำมนต์ตั้งแต่ต้นเดือน มาจากในเมือง ไม่เคยแตะข้าว ไม่ได้เลี้ยงไก่ บอกแค่ว่านอนไม่หลับ ได้ยินเสียงอะไรก็ลุกเดินตาม"', '"อาตมาจดวันที่ไว้ เผื่อใครอยากรู้ว่าอะไรมาก่อน"'] },
  nuan: { x: 93.5, y: 155.5, n: 'จดหมายบนแผงควบคุม', p: ['"ถึงคนที่มาถึงห้องนี้ ครูชื่อนวล อ่านประกาศให้อำเภอมาสี่สิบปี ตอนนี้ครูไม่อยู่ในห้องแล้ว ที่ได้ยินทุกเย็นคือเทป ครูอัดไว้สี่สิบม้วน"', '"ในเทปไม่มีข่าวอะไรหรอก ครูแค่อยากให้มีเสียง พวกเขาเดินไปหาเสียง ระหว่างนั้นหนูจะได้ออกมาหาข้าวกิน"', '"หมดเทปแล้วจะไม่มีใครเรียกพวกเขาให้ ยังมีลำโพงอีก 4 ต้นที่สุดถนน สายขาดหมด ครูเดินไปไม่ไหว ถ้าซ่อมครบแล้วเปิดพร้อมกันสักคืน พวกเขาจะเดินออกไปจากเมืองเอง"', '"ใช้ไฟจากเครื่องปั่นนะ ไฟหลวงเชื่อไม่ได้ จะพูดอะไรก็ได้ พูดให้ชัด แล้วกินข้าวด้วย"', '"สายไฟขดนี้ครูหามาได้ 4 เส้น วางไว้ข้างๆ แล้ว"'] },
};
function notes(m) {
  return Object.entries(PAGES).map(([s, o]) => { if (o.x) return { x: o.x, y: o.y, s }; const b = m.builds.find(b => b.n === o.at); for (let r = 0; r < 9; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const x = b.x + (b.w >> 1) + i, y = b.y + (b.h >> 1) + j; if (!m.solid[y * m.W + x] && !m.doors.some(d => d.x === x && d.y === y)) return { x: x + .5, y: y + .5, s }; } return null; }).filter(Boolean);
}
// ประกาศที่คิดไว้ให้ ใครไม่อยากพิมพ์
const LINES = ['ประกาศ ใครยังอยู่ ออกมาได้แล้ว', 'ประกาศ คืนนี้นอนให้หลับ พรุ่งนี้เจอกันที่ตลาด', 'ประกาศ เรายังอยู่ที่นี่ และจะอยู่ต่อ'];
const SOET = ['ลุงเสริฐเอง เมื่อคืนก่อนลุงได้ยินเสียงเอ็ง ดังข้ามน้ำมาเลย', 'ลุงจอดเรือฟังจนจบ ไม่ได้ฟังคนพูดมานานแล้ว', 'ถ้าน้ำขึ้นเมื่อไร ลุงจะแวะไป เตรียมข้าวไว้ให้จานหนึ่ง'];

// ---------- สภาพตอนนี้ ----------
const nFix = g => g.vo.f.filter(Boolean).length, live = g => EL.live(g, g.hall), night = g => { const t = g.ck % DAY; return t >= EVE && t < LATE; };
const desk = (g, p) => hyp(p.x - g.m.ctrl.x, p.y - g.m.ctrl.y) < 2.2, manned = g => g.ps.some(p => g.on(p) && hyp(p.x - g.m.ctrl.x, p.y - g.m.ctrl.y) < ROOM);
// อะไรยังไม่พร้อมสำหรับคืนประกาศ (หน้าแผงควบคุมใช้แสดงเป็นรายการ)
const list = g => [['ลำโพงบนเสา ' + nFix(g) + ' จาก 4 ต้น', nFix(g) > 3], ['เครื่องปั่นไฟต่อเข้าศาลาและเดินอยู่', live(g)], ['หลังหกโมงเย็น ก่อนสว่าง', night(g)], ...(g.vo.nt === g.day ? [['คืนนี้ลองไปแล้ว รอคืนพรุ่งนี้', false]] : [])];
const ready = g => !g.vo.win && !g.vo.on && !!g.vo.k && list(g).every(l => l[1]);
const horn = g => g.vo.at ? POST[g.vo.at - 1] : g.m.speaker;
function goal(g) { const v = g.vo; return v.on ? v.cut ? 'สายหลุด เสียบสายที่แผงควบคุม' : !live(g) ? 'ไฟดับ สตาร์ทเครื่องปั่นไฟ' : !manned(g) ? 'กลับไปที่แผงควบคุม เสียงกำลังขาด' : 'อยู่ใกล้แผงควบคุม อีก ' + Math.ceil(v.left) + ' วินาที' : ''; }
const step = g => !live(g) ? 'ต่อเครื่องปั่นไฟเข้าศาลาประชาคม' : !night(g) || g.vo.nt === g.day ? 'รอหกโมงเย็น แล้วไปที่แผงควบคุมในศาลา' : 'ไปเปิดแผงควบคุมในศาลาประชาคม';

// ---------- ลำโพงบนเสา ----------
const near = (g, p, add) => { for (const o of POST) if (!g.vo.f[o.i]) add('horn', o.x, o.y, 'ซ่อมลำโพงบนเสา', 1.6, o); };
const lack = (g, p) => !g.has(p, 'wire') ? 'ต้องมีสายไฟ 1 เส้นกับเทป 1 ม้วน' : !g.has(p, 'tape') ? 'ต้องมีเทป 1 ม้วน' : '';
function fix(g, p, o) { const w = lack(g, p); if (w) return g.no(w); p.act = { k: 'horn', t: 0, d: FIX, o, tick: 0 }; return 1; }
function plug(g, p) { if (!g.vo.cut) return g.emit({ k: 'no' }); p.act = { k: 'plug', t: 0, d: 3, o: null, tick: 0 }; return 1; }
function done(g, p, c) {
  if (c.k === 'plug') { if (g.vo.on && g.vo.cut) { g.vo.cut = 0; g.emit({ k: 'air', a: 'plug' }); } return; }
  const o = c.o; if (g.vo.f[o.i] || lack(g, p)) return; g.lose(p, 'wire'); g.lose(p, 'tape'); g.vo.f[o.i] = 1; g.emit({ k: 'horn', x: o.x, y: o.y, n: nFix(g) }); g.noise(o.x, o.y, 18, 'spk', 1); g.ev[g.ev.length - 1].mute = 1;   // ลองเสียงหนึ่งครั้ง
}

// ---------- คำสั่งจากแผงควบคุม ----------
// จดหมายกับขดสายไฟที่ครูเตรียมไว้: พอซ่อมเสา 4 ต้น ที่เหลือต้องหาเอง
function read(g, p) { if (g.vo.k) return; g.vo.k = 1; const q = g.pile(93.5, 154.5, []); g.put(q.items, g.mk('wire', 4)); g.put(q.items, g.mk('tape', 2)); void p; }
function dial(g, p, n) { if (!g.vo.k || !desk(g, p) || g.vo.on || g.spk.on > 0 || n && !g.vo.f[n - 1]) return 0; g.vo.at = n; g.emit({ k: 'air', a: 'dial', n }); return 1; }
function open(g, p, s) {
  if (!desk(g, p) || !ready(g) || g.sr.on || g.wd.on) return 0; const v = g.vo; v.own = String(s || '').replace(/\s+/g, ' ').trim().slice(0, 80) || LINES[0]; begin(v, LONG); g.spk.on = 0; g.emit({ k: 'air', a: 'on' }); return 1;
}

// ---------- คืนประกาศ ----------
const far = (g, x, y) => Math.min(...g.ps.filter(p => g.on(p)).map(p => hyp(p.x - x, p.y - y)), 999);
// คืนที่ต้องยืนหยัด ใช้ทั้งคืนประกาศและคืนติดเครื่องเรือ (serit.js) · v = สถานะ (on left cut miss nt wv tk pl)
// C = { ev ชื่อเหตุการณ์, c จุดที่ต้องเฝ้า, room ระยะ, cuts สะดุดตอนเหลือกี่วินาที, wave คลื่นละกี่ตัว, gap ห่างกันกี่วินาที, from ที่มา, ok พร้อมไหม, call ส่งเสียงล่อ, win }
const guard = (g, C) => g.ps.filter(p => g.on(p) && hyp(p.x - C.c.x, p.y - C.c.y) < C.room).sort((a, b) => hyp(a.x - C.c.x, a.y - C.c.y) - hyp(b.x - C.c.x, b.y - C.c.y))[0];
// ส่วนน้อยหลงมาหาเราแทน: เดินตามคนที่อยู่ใกล้จุดนั้นที่สุด
function come(g, n, C) {
  const c = g.crew, k = Math.round(n * (c < 2 ? 1 : c < 3 ? 1.3 : c < 5 ? 1.6 : 2)), X = C.c.x + 4, Y = C.c.y - 10, L = g.z.filter(z => z.st !== 'dead' && z.st !== 'grab' && z.st !== 'chase' && !z.me && !z.vh && far(g, z.x, z.y) > 18 && hyp(z.x - X, z.y - Y) < (C.reach || 60)).sort((a, b) => hyp(a.x - X, a.y - Y) - hyp(b.x - X, b.y - Y)).slice(0, k), s = g.ps.find(p => g.on(p)) || g.m.start;
  for (let i = L.length; i < k; i++) { const z = g.drop1(...C.from[g.rnd() < .5 ? 0 : 1], s, 20); if (z) L.push(z); } for (const z of L) z.vh = 1; pull(g, C);
}
const pull = (g, C) => { const q = guard(g, C), X = q ? q.x : C.c.x + 1, Y = q ? q.y : C.c.y + .5; for (const z of g.z) if (z.vh && z.st !== 'dead' && z.st !== 'chase' && z.st !== 'grab') { z.st = 'inv'; z.sx = z.tx = X; z.sy = z.ty = Y; z.lure = 7; z.t = 0; z.stuck = 0; } };
const begin = (v, s) => { v.on = 1; v.left = s; v.cut = v.miss = v.wv = v.tk = v.pl = 0; };
function siege(g, v, C, dt) {
  if (!v.on) return; const ok = !v.cut && C.ok(g) && guard(g, C);
  if (!ok) { if ((v.miss += dt) > MISS) { v.on = v.cut = 0; v.nt = g.day; calm(g); g.emit({ k: C.ev, a: 'fail' }); } } else {
    const was = v.left; v.left -= dt; if (C.cuts.some(c => was > c && v.left <= c)) { v.cut = 1; g.emit({ k: C.ev, a: 'cut' }); }
    if ((v.tk -= dt) <= 0) C.call(g, v); if (v.left <= 0) { v.on = 0; v.left = 0; calm(g); return C.win(g); }
  }
  if (v.on && (v.pl = (v.pl || 0) - dt) <= 0) { v.pl = .5; pull(g, C); }   // เสียงเครื่องเรียกให้วนอยู่ที่เดิม ต้องพากลับมาหาเรา
  if (v.on && v.wv < C.wave.length && C.long - v.left >= 6 + v.wv * C.gap) come(g, C.wave[v.wv++], C);
}
const AIRN = { ev: 'air', room: ROOM, cuts: CUTS, wave: WAVE, gap: 22, long: LONG, from: [[54, 138, 76, 145], [116, 138, 138, 145]], ok: live, call: (g, v) => { v.tk = 6; for (const o of POST) { g.noise(o.x, o.y, 70, 'spk', 1); g.ev[g.ev.length - 1].mute = 1; } }, win };
const run = (g, dt) => siege(g, g.vo, { ...AIRN, c: g.m.ctrl }, dt);
const calm = g => { for (const z of g.z) z.vh = 0; };
function win(g) {
  const v = g.vo; v.win = g.day; v.fin = roll(g);
  // ตัวที่ไม่มีใครเห็นเดินออกจากเมืองไปแล้วเกือบหมด ร่างเดิมของเรายังอยู่ เพราะสะพายของไว้
  g.z = g.z.filter(z => z.st === 'dead' || z.me || far(g, z.x, z.y) < 26 || g.rnd() > .7); g.emit({ k: 'finale', n: v.win });
}
// รายชื่อ: [เลขที่นั่ง, คนที่เท่าไร, อาชีพ, อยู่กี่วัน, เพราะอะไร, ตายวันที่]
const WHY = ['ล้มลงกลางเมือง', 'ถูกกัดแล้วไข้ขึ้น', 'ไม่มีข้าวกิน', 'ไม่มีน้ำดื่ม'];
function dead(g, p) { const w = p.inf >= DAY * 3 ? 1 : p.food <= 0 ? 2 : p.water <= 0 ? 3 : 0; g.vo.dead.push([p.id, g.lives, p.job, Math.floor((g.ck - p.born) / DAY), w, g.day]); if (g.vo.dead.length > 40) g.vo.dead.shift(); }
const roll = g => [g.day, g.vo.own, g.vo.dead.map(d => [...d]), g.ps.filter(p => p.st !== 'dead').map(p => [p.id, g.lives, p.job, Math.floor((g.ck - p.born) / DAY)]), Math.max(0, g.lives - g.vo.dead.length - g.sr.go.length - g.wd.go.length - g.ps.filter(p => p.st !== 'dead').length)];

// ---------- หกโมงเย็นของทุกวัน ----------
// เมื่อเทปหมดและยังไม่มีใครประกาศแทน: พวกมันไม่ได้เดินไปหาเสียง จึงเดินเข้ามาในที่ที่เคยเงียบ
function hush(g) {
  const S = g.ps.filter(p => g.on(p)); if (!S.length) return; g.emit({ k: 'hush' }); const b = g.base >= 0 ? g.m.builds[g.m.ward.includes(g.base) ? g.m.hosp : g.base] : null, t = b ? { x: b.x + b.w / 2, y: b.y > 100 ? b.y - 2 : b.y + b.h + 1 } : S[0];
  const L = g.z.filter(z => z.st === 'idle' && !z.me && g.inside(z.x, z.y) < 0 && far(g, z.x, z.y) > 24).sort((a, b) => hyp(a.x - t.x, a.y - t.y) - hyp(b.x - t.x, b.y - t.y)).slice(0, 8); for (const z of L) { z.st = 'inv'; z.sx = z.tx = t.x + (z.id % 5 - 2); z.sy = z.ty = t.y; z.lure = 2; z.t = 0; }
}
const say = (g, d) => g.vo.win && d > g.vo.win ? [g.vo.own] : null;
const row = g => { const { wv, tk, pl, miss, dead, left, ...v } = g.vo; return { ...v, left: v.on ? Math.ceil(left / 5) * 5 : 0 }; };
const VOICE = { POST, PAGES, LINES, SOET, WHY, LONG, EVE, fresh, notes, nFix, live, night, desk, list, ready, horn, goal, step, near, fix, plug, done, read, dial, open, run, dead, roll, hush, say, row, siege, begin, far }; if (N) module.exports = VOICE; else root.VOICE = VOICE;
})(typeof window !== 'undefined' ? window : globalThis);
