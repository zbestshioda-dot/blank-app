// ป้องกันที่พักและของวางเพิ่ม (GDD 7, 9, 12.2): รั้วสังกะสี นาฬิกาปลุก ไซดักปลา เตาถ่าน · ทุกอย่างเป็นแถวใน g.things · ไม่มี DOM
// รั้ว: กั้นทั้งช่องเหมือนประตูที่ปิดอยู่ (hp, max) ผู้ติดเชื้ออ้อมก่อน อ้อมไม่ได้ค่อยทุบ · นาฬิกา: on กำลังนับ n วินาทีที่ผ่านไป
// ไซ: n ปลาในไซ · เตาถ่าน: n ปรุงได้อีกกี่ครั้ง
(root => {
const N = typeof module !== 'undefined', { DAY, I } = N ? require('./items.js') : root.ITEMS, SK = N ? require('./skills.js') : root.SKILL, hyp = Math.hypot, cl = (v, a, b) => v < a ? a : v > b ? b : v;
const HP = 300, PLATE = 600, WAIT = 20, RING = 15, LOUD = 26, FISH = 2, APART = 8, BURN = 4, FULL = 12;
const ALL = ['fence', 'clock', 'ftrap', 'brazier'], is = k => ALL.includes(k), NEAR = { fence: 1.35, clock: 1.3, ftrap: 1.9, brazier: 1.4 };
// รั้วที่ช่องนี้ · จำไว้จนกว่ารายการของวางจะเปลี่ยน เพราะการเดินถามทุกก้าว
function at(g, x, y) { const T = g.things; if (g.fnT !== T || g.fnL !== T.length) { g.fnT = T; g.fnL = T.length; g.fn = new Map(); for (const t of T) if (t.k === 'fence') g.fn.set(Math.floor(t.y) * g.m.W + Math.floor(t.x), t); } return g.fn.size && g.fn.get(y * g.m.W + x) || null; }
const gap = (o, x, y) => hyp(cl(o.x, x, x + 1) - o.x, cl(o.y, y, y + 1) - o.y), stir = g => { g.fields.clear(); g.gen++; };
function put(g, p, e) {
  const k = e.k, w = k === 'ftrap', far = w ? 1.5 : 1.1, x = Math.floor(p.x + Math.cos(p.a) * far), y = Math.floor(p.y + Math.sin(p.a) * far), used = g.things.some(t => Math.floor(t.x) === x && Math.floor(t.y) === y);
  if (g.things.length > 200) return g.no('ในเมืองมีของวางเต็มแล้ว'); if (p.bike) return g.no('ลงมาก่อน');
  if (w) { if (g.m.solid[y * g.m.W + x] !== 5 || used) return g.no('หันหน้าลงน้ำที่ริมตลิ่งก่อน'); if (g.things.some(t => t.k === 'ftrap' && hyp(t.x - x - .5, t.y - y - .5) < APART)) return g.no('ใกล้ไซอันอื่นเกินไป'); }
  else if (used || g.block(x, y) || g.doorAt(x, y)) return g.no('ตรงนี้วางไม่ได้');
  if (k === 'fence') {
    if (g.inside(x, y) >= 0) return g.no('ต้องวางกลางแจ้ง'); if (g.piles.some(q => q.bike && gap(q, x, y) < 1)) return g.no('มีรถขวางอยู่');
    // ถอยให้พ้นช่องก่อน จะได้ไม่ติดอยู่ในรั้ว
    for (let i = 0; i < 6 && gap(p, x, y) < .32; i++) g.move(p, -Math.cos(p.a) * .1, -Math.sin(p.a) * .1, .3);
    if (g.ps.some(q => !q.away && q.st !== 'dead' && gap(q, x, y) < .31) || g.z.some(z => z.st !== 'dead' && gap(z, x, y) < .29) || g.dog && gap(g.dog, x, y) < .3) return g.no('มีใครยืนขวางอยู่');
  }
  g.lose(p, k); g.things.push({ id: g.tid++, k, x: x + .5, y: y + .5, n: 0, on: k === 'clock' ? 0 : 1, cd: 0, left: 0, ...(k === 'fence' ? { hp: HP, max: HP } : {}) }); if (k === 'fence') stir(g); g.emit({ k: 'place' }); return 1;
}
const nigh = (g, p, L) => { let r = null, d = 9; for (const t of g.things) if (L.includes(t.k)) { const q = hyp(t.x - p.x, t.y - p.y); if (q < NEAR[t.k] && q < d) { d = q; r = t; } } return r; };
// ปุ่มหลัก · a = งานที่ทำได้ตอนนี้
function need(g, t) { return t.k === 'clock' ? t.on ? { n: 'นาฬิกาเดินอยู่' } : { a: 'wind', n: 'ตั้งปลุก 20 วินาที' } : t.k === 'ftrap' ? t.n >= 1 ? { a: 'trapped', n: 'เก็บปลาในไซ' } : { n: 'ไซยังว่าง' } : t.n > FULL - BURN ? { n: 'เตาถ่านติดดีอยู่' } : { a: 'stoke', n: 'ใส่ฟืน' }; }
const TIME = { wind: .8, trapped: 2, stoke: 1.5 };
function start(g, p, t) { const { a } = need(g, t); if (!a) return g.no(t.k === 'ftrap' ? 'ไซหนึ่งได้ปลาราววันละตัว กลับมาดูพรุ่งนี้' : t.k === 'clock' ? 'ใกล้จะดังแล้ว รีบออกไป' : `ปรุงได้อีก ${Math.floor(t.n)} ครั้ง`); if (a === 'stoke') { if (!g.has(p, 'plank')) return g.no('ต้องมีไม้กระดาน 1 แผ่น'); if (!t.n && !g.has(p, 'lighter')) return g.no('ต้องมีไฟแช็ก'); } p.act = { k: a, t: 0, d: TIME[a], o: t, tick: 0 }; return 1; }
// ปุ่มรอง: ซ่อมรั้ว หรือเก็บของที่วาง
function second(g, p, hit) { const t = nigh(g, p, ALL); return !t ? null : t.k === 'fence' && hit && t.hp < t.max * .95 && g.has(p, 'nail') ? { c: 'mend', n: 'ซ่อมรั้ว', o: t } : { c: 'unfort', n: t.k === 'fence' ? 'รื้อรั้ว' : 'เก็บ' + I[t.k].n, o: t }; }
function done(g, p, c) {
  const t = c.o, say = (a, n = '') => g.emit({ k: 'fort', a, n }); if (!g.things.includes(t)) return;
  if (c.k === 'wind') { if (t.on) return; t.on = 1; t.n = 0; return say('wind'); }
  if (c.k === 'trapped') { const n = Math.floor(t.n); if (n < 1) return; t.n -= n; g.gain(p, g.mk('fish', n)); SK.learn(g, p, 'fish', 1.5 * n, 'trap'); return g.emit({ k: 'get', i: 'fish', n: 'ปลาสด' + (n > 1 ? ' ' + n : '') }); }
  if (c.k === 'stoke') { if (!g.lose(p, 'plank')) return; t.n = Math.min(FULL, t.n + BURN); return say('stoke', t.n); }
  // รั้วที่บุบมากแล้วได้คืนแค่แผ่นสังกะสี วางใหม่จึงไม่ใช่วิธีซ่อมฟรี
  g.things = g.things.filter(o => o !== t); if (t.k === 'fence') { stir(g); g.gain(p, g.mk(t.hp >= t.max * .7 ? 'fence' : 'sheet')); } else { g.gain(p, g.mk(t.k)); if (t.k === 'ftrap' && t.n >= 1) g.gain(p, g.mk('fish', Math.floor(t.n))); } g.emit({ k: 'place' });
}
function run(g, o, dt, ct) {
  if (o.k === 'ftrap') o.n = Math.min(FISH, o.n + ct / DAY);
  if (o.k === 'clock' && o.on) { o.n += dt; if (o.n >= WAIT + RING) { o.on = 0; o.n = 0; } else if (o.n >= WAIT && o.cd <= 0) { o.cd = 1; g.noise(o.x, o.y, LOUD, 'bottle'); g.emit({ k: 'bell', x: o.x, y: o.y }); } }
}
const fallen = (g, t) => { g.things = g.things.filter(o => o !== t); };
const hob = (g, p) => g.things.find(t => t.k === 'brazier' && t.n >= 1 && hyp(t.x - p.x, t.y - p.y) < 2.6);
// ออนไลน์: ส่ง hp ของรั้วทีละ 25
const out = t => t.k === 'fence' ? Math.ceil(t.hp / 25) * 25 : Math.floor(t.n), read = (k, n) => k === 'fence' ? { n: 0, hp: n, max: HP } : null;
const FORT = { gap, ALL, HP, PLATE, WAIT, RING, is, at, put, nigh, need, start, second, done, run, fallen, hob, out, read }; if (N) module.exports = FORT; else root.FORT = FORT;
})(typeof window !== 'undefined' ? window : globalThis);
