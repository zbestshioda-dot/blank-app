// บ้านที่มีเรื่องเล่า (GDD 17.3): เรื่องที่ตามต่อได้และมีของท้ายเรื่อง · งานแต่ง ร้านตัดผม ร้านชำ แผนที่เด็ก จดหมาย 3 ฉบับ · ไม่มี DOM
// กระดาษของเรื่องอยู่ใน g.tale.n = { ชื่อ: [x, y] } โผล่เมื่ออยู่ใน v · อ่านแผ่นหนึ่งแล้วแผ่นถัดไปจึงโผล่
(root => {
const N = typeof module !== 'undefined', { DAY } = N ? require('./items.js') : root.ITEMS, LF = N ? require('./life.js') : root.LIFE, hyp = Math.hypot, h = (n, s) => { let v = Math.imul(n * 6121 ^ s * 7753, 1274126177); v ^= v >>> 15; return (Math.imul(v, 2246822519) >>> 0) / 4294967296; };
const STORY = {
  t_car: { n: 'รถผูกโบว์', p: ['เขียนหลังการ์ดเชิญ เสียบไว้ที่พวงมาลัย: "โดนกัดที่ท่าน้ำ ขับมาไกลที่สุดเท่าที่ไหวแล้ว กลับเข้าบ้านไม่ได้ แขกอยู่เต็ม"', '"ผมจะเดินเข้าไปยืนในนา ไกลจากถนนหน่อย แหวนอยู่ในกระเป๋าเสื้อ ใครเจอช่วยเอาไปวางหน้าหิ้งที่บ้านให้ที บอกเธอว่าผมมาแล้ว"'] },
  t_barber: { n: 'ห้องหลังร้าน', p: ['"วันที่ 4 เขายังขอให้เล็มข้างอีกนิด" · "วันที่ 9 เปิดวิทยุให้ฟังทุกเย็น เขาหันตามเสียง" · "วันที่ 11 ผ้าเริ่มขาดแล้ว"', '"ยาที่ผมหามาให้ใส่ไว้ในกระเป๋าเสื้อเขา ไม่ทันได้ใช้ เก้าอี้ตัวหน้ายังนั่งได้อยู่ ใครเหนื่อยก็แวะมานั่ง"'] },
  t_gift: { n: 'กระดาษในสมุดจด', p: ['ใต้ชื่อเรา มีคนเขียนต่อ: "ขอบใจที่จด นึกว่าไม่มีใครทำแล้ว"', '"เอาของมาเติมให้ ไม่ต้องตามหา เดี๋ยวแวะมาอีก"'] },
  t_k1: { n: 'แผนที่ลับ', p: ['ปกสีเทียน: "ห้ามผู้ใหญ่อ่าน"', '"สมบัติของแก๊งเรามีสามด่าน ด่านแรกอยู่ข้างระฆังวัด ห้ามวิ่ง หลวงตาดุ"'] },
  t_k2: { n: 'ด่านที่หนึ่ง', p: ['"เก่งมาก ด่านต่อไปอยู่ท่าน้ำหลังตลาด ตรงที่เรือขนมเคยจอด"', 'มุมกระดาษวาดเรือลำหนึ่ง มีคนตัวเล็กสามคนโบกมือ'] },
  t_k3: { n: 'ด่านที่สอง', p: ['"ด่านสุดท้าย ขุดข้างเสาธงโรงเรียน"', '"ถ้าเราต้องไปก่อน สมบัติเป็นของคนที่เจอ ห้ามร้องไห้ เรานับถึงร้อยแล้วจะกลับมา"'] },
  t_post: { n: 'กระเป๋าไปรษณีย์', p: ['"เหลืออีกสามฉบับ เดินส่งเองได้ แต่ขาไม่ไหวแล้ว ใครก็ได้ช่วยสอดใต้ประตูให้ที กาไว้ในแผนที่ทั้งสามบ้าน"', '"ครบแล้วกลับมาที่นี่ ของผมไม่ได้ใช้แล้ว อยากให้คนส่งคนต่อไป"'] },
  t_post2: { n: 'ใบรับของ', p: ['ช่องผู้ส่งเขียนไว้ก่อนแล้ว: "ส่งครบ ไม่มีตกค้าง"', 'ช่องผู้รับเว้นว่างไว้ให้เราเซ็น'] },
};
const ENV = ['หน้าซอง "ถึงแม่ ปีนี้ได้กลับบ้านแน่"', 'หน้าซอง "ถึงคนที่ยังเปิดไฟรอ"', 'หน้าซองไม่มีชื่อ มีแต่รูปหัวใจ'], WISH = [['hike', 1], ['kit', 1], ['aid', 2]], TREAS = [['comm', 1], ['sweet', 3], ['batt', 2], ['lighter', 1]], POST = [['mkey', 1], ['tyre', 1], ['fuel', 2], ['tape', 2]], GIFT = [[['noodle', 2], ['water', 1]], [['aid', 1], ['batt', 1]], [['can', 1], ['salt', 1]], [['nail', 8], ['tape', 1]]];
const TIME = { ring: 2, seat: 10, sign: 2.5, dig: 6, mail: 1 }, SEAT = DAY * 3, SIGN = DAY * 4, FAR = 14;
const fresh = () => ({ n: {}, v: [], h: [], m: [0, 0, 0], ring: 0, seat: -1e9, sign: -1e9, gift: 0, gn: 0, dig: 0, end: 0, got: 0 }), by = (g, s) => g.m.builds.find(b => b.story === s), piece = (g, k, b) => g.m.props.find(o => o.k === k && o.b === b);
// ที่ว่างใกล้จุดนี้ · b = ต้องอยู่ในบ้านหลังไหน (-1 นอกบ้าน)
function free(g, x, y, b = -1, used = []) { for (let r = 0; r < 9; r += .5) for (let i = 0; i < 16; i++) { const X = Math.floor(x + Math.cos(i * .393) * r) + .5, Y = Math.floor(y + Math.sin(i * .393) * r) + .5; if (g.free(X, Y, .3) && g.inside(X, Y) === b && !g.doorAt(Math.floor(X), Math.floor(Y)) && g.m.floor[Math.floor(Y) * g.m.W + Math.floor(X)] !== 'water' && !used.some(q => hyp(q[0] - X, q[1] - Y) < 1.2)) return [X, Y]; } return [x, y]; }
const front = (g, b) => { const d = g.m.doors.find(d => d.b === b && d.front && !d.win) || g.m.doors.find(d => d.b === b && d.out && !d.win), B = g.m.builds[b]; return [d.x + .5, d.y === B.y ? d.y - .5 : d.y + 1.5]; }, heap = (g, x, y, L) => { const o = g.pile(x, y, []); for (const [k, n] of L) g.put(o.items, g.mk(k, n)); o.keep = 1; return o; };
// ครั้งเดียวต่อเมือง · ทำหลังวางทุกย่านแล้ว
function seed(g, s, old) {
  const sd = g.sd, m = g.m, t = g.tale = fresh(), gone = new Set([m.home, g.base, ...(g.rests || []), ...(g.stash || []).map(q => q.b)]), cx = b => [b.x + b.w / 2, b.y + b.h / 2], L = m.builds.filter(b => b.loot === 'home' && !b.story && b.id < m.south && !b.top && !gone.has(b.id) && hyp(cx(b)[0] - m.start.x, cx(b)[1] - m.start.y) > 20).sort((a, b) => h(a.id, s) - h(b.id, s)); t.h = L.slice(0, 5).map(b => b.id);
  const put = (k, x, y, b) => { t.n[k] = free(g, x, y, b, Object.values(t.n)); }, bb = by(g, 'barber'), c = m.pd, bell = m.props.find(o => o.k === 'bell'), flag = m.props.filter(o => o.k === 'flag').find(o => o.y > 150), H = i => cx(m.builds[t.h[i]]), gr = g.notes.find(n => n.s === 'grocer') || { x: cx(by(g, 'grocer'))[0], y: cx(by(g, 'grocer'))[1] };
  put('t_car', c.car.x, c.car.y - .6, -1); put('t_barber', bb.x + 5.5, bb.y + 10.5, bb.id); put('t_gift', gr.x + 1, gr.y, by(g, 'grocer').id); put('t_k1', ...H(0), t.h[0]); put('t_k2', bell.x + 1.5, bell.y + 1.5, -1); put('t_k3', 77.5, 20.5, -1); put('t_post', ...H(1), t.h[1]); put('t_post2', H(1)[0] + 1, H(1)[1], t.h[1]); t.at = [gr.x, gr.y]; t.dg = free(g, flag.x + 2, flag.y + 1.5); t.v = ['t_car', 't_barber', 't_k1', 't_post'];
  const add = (L, bag) => { const o = L.find(([x, y]) => g.free(x, y, .3) && !(old && g.ps.some(p => hyp(p.x - x, p.y - y) < 10))) || L[L.length - 1], z = g.addZ(...o); z.bag = bag.map(([k, n]) => g.mk(k, n)); return z; }; add([[21.5, 244.5], [18.5, 242.5], [24.5, 248.5]], [['ring', 1]]); const k = free(g, bb.x + 3.5, bb.y + 9.5, bb.id, [t.n.t_barber]); add([k], [['fever', 1], ['alcohol', 1]]); g.sd = sd; notes(g); // เลขสุ่มของเมืองเดินต่อจากเดิม
}
const seen = (g, s) => g.read.includes(s) || g.ps.some(p => (p.read || []).includes(s)), notes = g => { g.notes = g.notes.filter(n => !n.tl).concat(view(g).n.map(([s, x, y]) => ({ s, x, y, tl: 1 }))); };
// ตอนนี้มีอะไรให้ทำบ้าง: หน้าเว็บรับก้อนนี้มาตรงๆ
function view(g) {
  if (g.tv) return g.tv; const t = g.tale, bb = by(g, 'barber'), u = bb && piece(g, 'chair', bb.id);
  return { n: t.v.filter(s => t.n[s]).map(s => [s, ...t.n[s]]), d: seen(g, 't_post') ? t.m.map((v, i) => v || t.h[i + 2] == null ? null : [...front(g, t.h[i + 2]), i]).filter(Boolean) : [], ring: t.ring, st: u && seen(g, 't_barber') && g.ck - t.seat > SEAT ? [u.x + .5, u.y + .5] : 0, sg: t.at && seen(g, 'grocer') && !t.gift && g.ck - t.sign > SIGN ? t.at : 0, dg: t.dg && !t.dig && seen(g, 't_k3') ? t.dg : 0 };
}
function near(g, p, add) {
  const v = view(g), w = by(g, 'wedding'); if (g.has(p, 'ring') && w && Math.abs(w.x + 7 - p.x) < 14 && Math.abs(w.y + 6 - p.y) < 14) { const o = piece(g, 'altar', w.id); if (o) add('tale', o.x + o.w / 2, o.y + .5, 'วางแหวนหน้าหิ้ง', 1.9, { a: 'ring' }, -.5); }
  if (v.st) add('tale', v.st[0], v.st[1], 'นั่งเก้าอี้ตัดผม', 1.5, { a: 'seat' }, .2); if (v.sg) add('tale', v.sg[0], v.sg[1], 'จดชื่อในสมุด', 1.5, { a: 'sign' }, .1); if (v.dg) add('tale', v.dg[0], v.dg[1], 'ขุดหาสมบัติ', 1.6, { a: 'dig' }, -.2); if (v.d.length && g.has(p, 'mail')) for (const [x, y, i] of v.d) add('tale', x, y, 'สอดจดหมายใต้ประตู', 1.6, { a: 'mail', i }, -1);
}
const press = (p, o) => { p.act = { k: 'tale', t: 0, d: TIME[o.a], o: { a: o.a, i: o.i || 0 }, tick: 0 }; return 1; };
// เพื่อนอาจทำไปก่อนแล้ว จึงตรวจซ้ำตอนเสร็จ
function done(g, p, c) {
  const t = g.tale, { a, i } = c.o, v = view(g), say = (n = '') => g.emit({ k: 'tale1', a, n }), here = q => q && hyp(q[0] - p.x, q[1] - p.y) < 2.4, drop = L => { const [x, y] = free(g, p.x + .8, p.y, g.inside(p.x, p.y)); heap(g, x, y, L); };
  if (a === 'ring') { if (!g.has(p, 'ring')) return; g.lose(p, 'ring'); t.ring = 1; LF.feel(p, 25); drop(WISH); return say(); }
  if (a === 'seat') { if (!here(v.st)) return; t.seat = g.ck; LF.feel(p, 20); return say(); }
  if (a === 'sign') { if (!here(v.sg)) return; t.sign = g.ck; t.gift = g.ck + DAY * .9; LF.feel(p, 8); return say(); }
  if (a === 'dig') { if (!here(v.dg)) return; t.dig = 1; g.noise(p.x, p.y, 6, 'p'); LF.feel(p, 15); drop(TREAS); return say(); }
  if (a === 'mail') { if (t.m[i] || !g.has(p, 'mail') || !v.d.some(q => q[2] === i && here(q))) return; g.lose(p, 'mail'); t.m[i] = 1; LF.feel(p, 8); if (t.m.every(Boolean) && !t.end) { t.end = 1; t.v.push('t_post2'); const [x, y] = t.n.t_post2, q = free(g, x + 1, y + 1, t.h[1], [t.n.t_post2]); heap(g, q[0], q[1], POST); notes(g); } return say(ENV[i] + (t.end ? ' ครบทุกฉบับแล้ว กลับไปดูที่บ้านคนส่ง' : '')); }
}
function read(g, p, s) { const t = g.tale, n = { t_k1: 't_k2', t_k2: 't_k3' }[s]; if (n && !t.v.includes(n)) { t.v.push(n); notes(g); } if (s === 't_post' && !t.got) { t.got = 1; g.gain(p, g.mk('mail', 3)); } }
// คนที่เอาของมาเติมมาตอนไม่มีใครอยู่แถวนั้น
function run(g) { const t = g.tale; if (!t.gift || g.ck < t.gift || g.ps.some(p => g.on(p) && hyp(p.x - t.at[0], p.y - t.at[1]) < FAR)) return; t.gift = 0; const [x, y] = free(g, t.at[0] + 1, t.at[1] + 1, g.inside(...t.at), [t.n.t_gift]); heap(g, x, y, GIFT[(t.gn + (g.sd >>> 0)) % GIFT.length]); t.gn++; if (!t.v.includes('t_gift')) { t.v.push('t_gift'); notes(g); } }
// กากบาทในแผนที่: บ้านที่รอจดหมาย รถผูกโบว์
const marks = g => view(g).d.map(q => [q[0], q[1]]).concat(seen(g, 'wedding') && !view(g).ring ? [[g.m.pd.car.x, g.m.pd.car.y]] : []);
const take = (g, v) => { if (v) { g.tv = v; notes(g); } };
const TALE = { STORY, ENV, WISH, TREAS, POST, GIFT, TIME, SEAT, SIGN, fresh, seed, notes, view, near, press, done, read, run, marks, row: view, take }; if (N) module.exports = TALE; else root.TALE = TALE;
})(typeof window !== 'undefined' ? window : globalThis);
