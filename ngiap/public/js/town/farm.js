// ปลูกผักในแปลงไม้ (GDD 10): แปลง = แถวใน g.things ที่ k: 'plot' · ไม่มี DOM
// cr = ปลูกอะไร ('' ว่าง) · g = โตแล้ว 0–1 · wt = ความชื้น 0–100 · bug = แมลงลง · fz = ใส่ปุ๋ยแล้ว · lq = ฝีมือคนปลูก (อยู่ที่เซิร์ฟเวอร์อย่างเดียว)
(root => {
const N = typeof module !== 'undefined', { DAY, I } = N ? require('./items.js') : root.ITEMS, SK = N ? require('./skills.js') : root.SKILL, FL = N ? require('./flood.js') : root.FLOOD, BU = N ? require('./build.js') : root.BUILD, hyp = Math.hypot;
// from = ใช้อะไรปลูก · days โตเต็มที่ในกี่วัน · n ได้กี่ชิ้น · ผักบุ้งได้เมล็ดคืน 1 เสมอ อย่างอื่นแบ่งของที่เก็บมาปลูกต่อ
const CROP = { veg: { n: 'ผักบุ้ง', from: 'seed', days: 2, y: 2, seed: 1 }, basil: { n: 'กะเพรา', from: 'basil', days: 2, y: 3 }, herb: { n: 'ฟ้าทะลายโจร', from: 'herb', days: 3, y: 4 }, yam: { n: 'มันเทศ', from: 'yam', days: 4, y: 5 } }, ORD = Object.keys(CROP), DRY = 50;
const TIME = { sow: 3, water: 2, bugs: 4, reap: 3, muck: 2 }, fresh = () => ({ cr: '', g: 0, wt: 0, bug: 0, fz: 0, lq: 0 });
const kinds = (g, p) => ORD.filter(k => g.count(CROP[k].from, [p.inv]) > 0), pickOf = (g, p) => { const L = kinds(g, p); return L.includes(p.crop) ? p.crop : L[0]; };
// น้ำรด: น้ำดิบในขวดก่อน แล้วถังรองฝน โอ่ง หรือก๊อกในระยะ 6 ช่อง · ไม่แตะน้ำดื่มในกระเป๋า
function src(g, p) { if (g.has(p, 'dirty')) return { k: 'dirty' }; const near = t => hyp(t.x - p.x, t.y - p.y) < 6; return g.things.find(t => t.k === 'barrel' && t.n >= 1 && near(t)) || g.m.taps.find(t => (t.k === 'tap' ? g.ck < g.tap : t.left > 0) && near(t)); }
const draw = (g, p, s) => { if (s.k === 'dirty') { g.lose(p, 'dirty'); g.gain(p, g.mk('bottle')); } else if (s.k === 'barrel') s.n--; else if (s.k !== 'tap') s.left--; };
const rotten = (g, p) => p.inv.find(e => I[e.k].g === 'food' && g.rot(e) > 1);
// ตอนนี้แปลงนี้ต้องการอะไร
function need(g, p, o) { if (!o.cr) { const k = pickOf(g, p); return k ? { a: 'sow', n: 'ปลูก' + CROP[k].n } : { n: 'แปลงว่าง' }; } if (o.g >= 1) return { a: 'reap', n: 'เก็บ' + CROP[o.cr].n }; if (o.bug) return { a: 'bugs', n: 'จับแมลง' }; if (o.wt < DRY) return { a: 'water', n: 'รดน้ำ' + CROP[o.cr].n }; return { n: `${CROP[o.cr].n}โต ${Math.floor(o.g * 10) * 10}%` }; }
function start(g, p, o) {
  const q = need(g, p, o); if (!q.a) return g.no(o.cr ? 'ดินยังชื้น กลับมาดูใหม่ทีหลัง' : 'ต้องมีเมล็ดผักบุ้ง กะเพรา ฟ้าทะลายโจร หรือมันเทศ'); if (q.a === 'water' && !src(g, p)) return g.no('ตักน้ำคลองใส่ขวดมารด หรือวางถังรองน้ำฝนไว้ใกล้ๆ');
  p.act = { k: q.a, t: 0, d: TIME[q.a], o, tick: 0 }; return 1;
}
// ปุ่มรอง: ใส่ปุ๋ย เปลี่ยนพืชที่จะปลูก หรือเก็บแปลงที่ว่าง
function second(g, p, o) { if (o.cr) return o.g < 1 && !o.fz && rotten(g, p) ? { c: 'muck', n: 'ใส่ของเน่าเป็นปุ๋ย', o } : null; const L = kinds(g, p); return L.length > 1 ? { c: 'crop', n: 'เปลี่ยนเป็น' + CROP[next(g, p)].n, o } : L.length ? null : { c: 'pick', n: 'เก็บแปลงผัก', o }; }
const next = (g, p) => { const L = kinds(g, p); return L[(L.indexOf(pickOf(g, p)) + 1) % L.length]; };
// เพื่อนอาจทำไปก่อนแล้ว จึงตรวจซ้ำตอนเสร็จ
function done(g, p, c) {
  const o = c.o, C = CROP[o.cr]; if (!g.things.includes(o)) return; const lv = SK.lv(p, 'farm'), say = (a, n = '') => g.emit({ k: 'farm', a, n });
  if (c.k === 'sow') { const k = pickOf(g, p); if (o.cr || !k) return; const e = p.inv.find(e => e.k === CROP[k].from && g.rot(e) < 2); if (!e) return; if (--e.n <= 0) p.inv.splice(p.inv.indexOf(e), 1); g.tidy(p); Object.assign(o, fresh(), { cr: k, lq: lv, wt: o.wt }); return say('sow', CROP[k].n); }
  if (!C) return; if (c.k === 'water') { const s = src(g, p); if (!s) return; draw(g, p, s); o.wt = 100; return say('water'); }
  if (c.k === 'bugs') { o.bug = 0; return say('bugs'); }
  if (c.k === 'muck') { const e = rotten(g, p); if (!e || o.fz) return; if (--e.n <= 0) p.inv.splice(p.inv.indexOf(e), 1); g.tidy(p); o.fz = 1; return say('muck'); }
  if (o.g < 1) return; const n = C.y + (o.fz ? 1 : 0) + (g.rnd() < Math.max(lv, o.lq) * .08 ? 1 : 0), k = o.cr; Object.assign(o, fresh(), { wt: o.wt }); g.gain(p, g.mk(k, n)); if (C.seed) g.gain(p, g.mk(C.from)); return say('reap', `${C.n} ${n}`);
}
// ทุกก้าว: ชื้นจึงโต แห้งแล้วหยุดรอ ไม่ตาย · ฝนรดให้ · ผู้ติดเชื้อเดินเหยียบแล้วเสียหาย
function grow(g, o, ct) {
  const so = FL.soil(g); if (g.rain > .5 && !BU.over(g, o.x, o.y) || so > 1) o.wt = 100; else if (o.wt > 0) o.wt = Math.max(0, o.wt - ct * 100 / DAY); if (!o.cr) return;
  if (o.g < 1 && o.wt > 0) { o.g = Math.min(1, o.g + ct / (DAY * CROP[o.cr].days) * (o.fz ? 1.35 : 1) * (o.bug ? .4 : 1) * so); if (!o.bug && o.g > .2 && o.g < .9 && g.rnd() < ct / (DAY * 2.5) * (1 - o.lq * .06)) o.bug = 1; }
  if (o.cd <= 0) for (const z of g.z) if (z.st !== 'dead' && Math.abs(z.x - o.x) < .6 && Math.abs(z.y - o.y) < .6) { o.cd = 4; o.g -= .3; if (o.g <= 0) Object.assign(o, fresh(), { wt: o.wt }); break; }
}
// แถวที่ส่งให้หน้าเว็บ: ปัดหยาบๆ จะได้ไม่ส่งทุกก้าว
const row = o => [o.cr, o.g >= 1 ? 1 : Math.floor(o.g * 10) / 10, o.wt > 0 ? Math.ceil(o.wt / 25) * 25 - (o.wt < DRY ? 1 : 0) : 0, o.bug, o.fz], read = a => ({ cr: a[0], g: a[1], wt: a[2], bug: a[3], fz: a[4] });
const FARM = { CROP, TIME, DRY, fresh, kinds, src, draw, need, start, second, next, done, grow, row, read }; if (N) module.exports = FARM; else root.FARM = FARM;
})(typeof window !== 'undefined' ? window : globalThis);
