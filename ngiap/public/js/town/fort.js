// ป้องกันที่พักและของวางเพิ่ม (GDD 7, 9, 12.2): รั้วสังกะสี นาฬิกาปลุก ไซดักปลา เตาถ่าน · ทุกอย่างเป็นแถวใน g.things · ไม่มี DOM
// รั้ว: กั้นทั้งช่องเหมือนประตูที่ปิดอยู่ (hp, max) ผู้ติดเชื้ออ้อมก่อน อ้อมไม่ได้ค่อยทุบ · นาฬิกา: on กำลังนับ n วินาทีที่ผ่านไป
// ไซ: n ปลาในไซ · เตาถ่าน: n ปรุงได้อีกกี่ครั้ง
(root => {
const N = typeof module !== 'undefined', { DAY, I } = N ? require('./items.js') : root.ITEMS, SK = N ? require('./skills.js') : root.SKILL, PL = N ? require('./place.js') : root.PLACE, BU = N ? require('./build.js') : root.BUILD, ST = N ? require('./store.js') : root.STORE, { gap } = PL, hyp = Math.hypot;
const BAR = { fence: 300, wood: 500, gate: 400, steel: 1000 }, HP = BAR.fence, PLATE = 600, WAIT = 20, RING = 15, LOUD = 26, FISH = 2, BURN = 4, FULL = 12, FUSE = 5, POP = 6, BLAST = 45;
const ALL = ['fence', 'wood', 'clock', 'ftrap', 'brazier', 'cracker', 'gate', 'floor', 'roof', 'jar', 'bench', 'forge', 'sewer', 'steel', 'pump'], is = k => ALL.includes(k), NEAR = { fence: 1.35, wood: 1.35, clock: 1.3, ftrap: 1.9, brazier: 1.4, gate: 1.35, jar: 1.3, bench: 1.4, forge: 1.4, sewer: 1.4, steel: 1.35, pump: 1.4 };
// รั้วที่ช่องนี้ · จำไว้จนกว่ารายการของวางจะเปลี่ยน เพราะการเดินถามทุกก้าว
function at(g, x, y) { const T = g.things; if (g.fnT !== T || g.fnL !== T.length) { g.fnT = T; g.fnL = T.length; g.fn = new Map(); for (const t of T) if (BAR[t.k] && !(t.k === 'gate' && t.on)) g.fn.set(Math.floor(t.y) * g.m.W + Math.floor(t.x), t); } return g.fn.size && g.fn.get(y * g.m.W + x) || null; }
const stir = g => { g.fields.clear(); g.gen++; };
function put(g, p, e) {
  if (e.k === 'pump') return ST.sink(g, p, e);
  const k = e.k, { x, y, no } = PL.spot(g, p, k), t = { id: 0, k, x: x + .5, y: y + .5, n: 0, on: k === 'clock' || k === 'gate' ? 0 : 1, cd: 0, left: 0, ...(k === 'jar' ? BU.fresh() : {}) }; if (no) return g.no(no); if (k === 'cracker' && !g.has(p, 'lighter')) return g.no('ต้องมีไฟแช็ก');
  if (BAR[k]) {
    t.hp = t.max = BAR[k];
    // ถอยให้พ้นช่องก่อน จะได้ไม่ติดอยู่ในรั้ว
    for (let i = 0; i < 6 && gap(p, x, y) < .32; i++) g.move(p, -Math.cos(p.a) * .1, -Math.sin(p.a) * .1, .3); if (gap(p, x, y) < .31) return g.no('ถอยออกมาอีกนิด');
  }
  g.lose(p, k); t.id = g.tid++; g.things.push(t); if (BAR[k]) stir(g); g.emit({ k: 'place' }); if (k === 'cracker') g.emit({ k: 'fort', a: 'fuse' }); return 1;
}
const nigh = (g, p, L) => { let r = null, d = 9; for (const t of g.things) if (L.includes(t.k)) { const q = hyp(t.x - p.x, t.y - p.y); if (q < NEAR[t.k] && q < d) { d = q; r = t; } } return r; };
// ปุ่มหลัก · a = งานที่ทำได้ตอนนี้
// โต๊ะช่างกับจักร: เปิดหน้าคราฟ · เตาหลอม: ใส่ฟืนก่อน แล้วค่อยเปิดหน้าคราฟ
function need(g, t) { return t.k === 'pump' ? ST.need(g, t) : t.k === 'bench' || t.k === 'sewer' || t.k === 'forge' && t.n >= 1 ? { a: 'work', n: 'ใช้' + I[t.k].n } : t.k === 'forge' ? { a: 'stoke', n: 'ใส่ฟืนเตาหลอม' } : t.k === 'jar' ? BU.need(g, t) : t.k === 'gate' ? { a: 'swing', n: t.on ? 'ปิดประตูไม้' : 'เปิดประตูไม้' } : t.k === 'cracker' ? { n: 'ถอยออกมา' } : t.k === 'clock' ? t.on ? { n: 'นาฬิกาเดินอยู่' } : { a: 'wind', n: 'ตั้งปลุก 20 วินาที' } : t.k === 'ftrap' ? t.n >= 1 ? { a: 'trapped', n: 'เก็บปลาในไซ' } : { n: 'ไซยังว่าง' } : t.n > FULL - BURN ? { n: 'เตาถ่านติดดีอยู่' } : { a: 'stoke', n: 'ใส่ฟืน' }; }
const NM = { wood: 'ผนัง', fence: 'รั้ว', gate: 'ประตูไม้', steel: 'ผนังเหล็ก' }, TIME = { wind: .8, trapped: 2, stoke: 1.5 };
function start(g, p, t) { if (t.k === 'pump') { const q = ST.need(g, t); if (!q.a) return g.no(q.w); p.act = { k: 'barrel', t: 0, d: 1.5, o: t, tick: 0 }; return 1; } if (t.k === 'jar') return BU.start(g, p, t); if (t.k === 'gate') return BU.swing(g, p, t); const { a } = need(g, t); if (a === 'work') { g.emit({ k: 'fort', a, n: 0 }); return 1; } if (!a) return g.no(t.k === 'ftrap' ? 'ไซหนึ่งได้ปลาราววันละตัว กลับมาดูพรุ่งนี้' : t.k === 'clock' || t.k === 'cracker' ? 'ใกล้จะดังแล้ว รีบออกไป' : `ปรุงได้อีก ${Math.floor(t.n)} ครั้ง`); if (a === 'stoke') { if (!g.has(p, 'plank') && !g.has(p, 'char')) return g.no('ต้องมีไม้กระดานหรือถ่านไม้ 1'); if (!t.n && !g.has(p, 'lighter')) return g.no('ต้องมีไฟแช็ก'); } p.act = { k: a, t: 0, d: TIME[a], o: t, tick: 0 }; return 1; }
// ปุ่มรอง: ซ่อมรั้ว หรือเก็บของที่วาง
function second(g, p, hit) { const t = nigh(g, p, ALL.filter(k => k !== 'cracker' && !BU.flat(k))); return !t || t.k === 'jar' && t.m ? null : BAR[t.k] && hit && t.hp < t.max * .95 && g.has(p, 'nail') ? { c: 'mend', n: 'ซ่อม' + NM[t.k], o: t } : t.k === 'forge' && t.n >= 1 && t.n <= FULL - BURN && (g.has(p, 'char') || g.has(p, 'plank')) ? { c: 'stoke', n: 'เติมฟืน', o: t } : { c: 'unfort', n: NM[t.k] ? 'รื้อ' + NM[t.k] : 'เก็บ' + I[t.k].n, o: t }; }
function done(g, p, c) {
  const t = c.o, say = (a, n = '') => g.emit({ k: 'fort', a, n }); if (!g.things.includes(t)) return; if (c.k === 'brine' || c.k === 'unjar') return BU.done(g, p, c); if (t.k === 'jar' && t.m) return;
  if (c.k === 'wind') { if (t.on) return; t.on = 1; t.n = 0; return say('wind'); }
  if (c.k === 'trapped') { const n = Math.floor(t.n); if (n < 1) return; t.n -= n; g.gain(p, g.mk('fish', n)); SK.learn(g, p, 'fish', 1.5 * n, 'trap'); return g.emit({ k: 'get', i: 'fish', n: 'ปลาสด' + (n > 1 ? ' ' + n : '') }); }
  if (c.k === 'stoke') { if (!g.lose(p, g.has(p, 'char') ? 'char' : 'plank')) return; t.n = Math.min(FULL, t.n + BURN); return say('stoke', t.n); }
  // รั้วที่บุบมากแล้วได้คืนแค่แผ่นสังกะสี วางใหม่จึงไม่ใช่วิธีซ่อมฟรี
  g.things = g.things.filter(o => o !== t); if (BAR[t.k]) { stir(g); g.gain(p, g.mk(t.hp >= t.max * .7 ? t.k : t.k === 'fence' || t.k === 'steel' ? 'sheet' : 'plank')); } else { g.gain(p, g.mk(t.k)); if (t.k === 'ftrap' && t.n >= 1) g.gain(p, g.mk('fish', Math.floor(t.n))); } g.emit({ k: 'place' });
}
function run(g, o, dt, ct) {
  if (o.k === 'pump') return ST.run(g, o, dt, ct); if (o.k === 'jar') return BU.run(o, ct); if (o.k === 'ftrap') o.n = Math.min(FISH, o.n + ct / DAY);
  // ประทัด: ชนวน 5 วินาที แล้วดัง 6 วินาที หมดแล้วหายไป (left ติดลบ sim.js เก็บออกให้)
  if (o.k === 'cracker') { o.n += dt; if (o.n >= FUSE + POP) o.left = -1; else if (o.n >= FUSE && o.cd <= 0) { o.cd = 1; g.noise(o.x, o.y, BLAST, 'bottle'); g.emit({ k: 'pop', x: o.x, y: o.y }); } }
  if (o.k === 'clock' && o.on) { o.n += dt; if (o.n >= WAIT + RING) { o.on = 0; o.n = 0; } else if (o.n >= WAIT && o.cd <= 0) { o.cd = 1; g.noise(o.x, o.y, LOUD, 'bottle'); g.emit({ k: 'bell', x: o.x, y: o.y }); } }
}
const fallen = (g, t) => { g.things = g.things.filter(o => o !== t); };
const hob = (g, p) => g.things.find(t => (t.k === 'brazier' || t.k === 'forge') && t.n >= 1 && hyp(t.x - p.x, t.y - p.y) < 2.6);
// ออนไลน์: ส่ง hp ของรั้วทีละ 25
const out = t => BAR[t.k] ? Math.ceil(t.hp / 25) * 25 : Math.floor(t.n), read = (k, n) => BAR[k] ? { n: 0, hp: n, max: BAR[k] } : null;
const FORT = { gap, ALL, BAR, FUSE, POP, HP, PLATE, WAIT, RING, is, at, put, nigh, need, start, second, done, run, fallen, hob, out, read }; if (N) module.exports = FORT; else root.FORT = FORT;
})(typeof window !== 'undefined' ? window : globalThis);
