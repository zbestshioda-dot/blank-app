// ตั้งหลักที่บ้าน (GDD 12.3, 16.4): ลังไม้กับตู้เหล็ก ปั๊มบาดาล และเข็มเสียง แสง กลิ่น ของที่พัก · ไม่มี DOM
// ลังกับตู้ = แถวใน g.piles ที่มี ch: 'chest' | 'locker' (ว่างแล้วไม่หาย) · own = เลขคนที่ล็อกไว้ คนละใบ ไม่มี = ของกลาง · รับได้กี่กก. อยู่ใน BOX ของ bike.js
// ปั๊ม = แถวใน g.things ที่ k: 'pump' · n น้ำในถังกี่ขวด · b ต่อเข้าอาคารไหน · มีไฟก็สูบเอง เต็มแล้วเงียบ · ก๊อกของอาคารนั้นใช้น้ำจากถังนี้ตอนน้ำเมืองหยุด
(root => {
const N = typeof module !== 'undefined', { I } = N ? require('./items.js') : root.ITEMS, BK = N ? require('./bike.js') : root.BIKE, WL = N ? require('./wall.js') : root.WALL, PL = N ? require('./place.js') : root.PLACE, EL = N ? require('./elec.js') : root.ELEC, LF = N ? require('./life.js') : root.LIFE, hyp = Math.hypot, cl = (v, a, b) => v < a ? a : v > b ? b : v;
const MAX = PL.CHESTS, TANK = 20, RATE = 30, HUM = 9, LOAD = 4; // ลังในเมืองกี่ใบ · ขวด · เวลาในเกมต่อขวด (30 = 15 นาที) · ได้ยินกี่ช่อง · ใช้ไฟ
// ---------- ลังกับตู้ ----------
const may = (p, q) => q.own == null || q.own === p.id;
function put(g, p, e) {
  const { x, y, no } = PL.spot(g, p, e.k); if (no) return g.no(no);
  g.lose(p, e.k); g.piles.push({ id: 'p' + g.tid++, x: x + .5, y: y + .5, items: [], n: 999, ch: e.k, keep: 1, name: I[e.k].n }); g.emit({ k: 'place' }); return 1;
}
// ปุ่มรอง: ว่างแล้วยกไป · เล่นกับเพื่อนตั้งเป็นของตัวเองได้คนละใบ
function second(g, p) {
  let q = null, d = 1.3; for (const o of g.piles) if (o.ch) { const l = hyp(o.x - p.x, o.y - p.y); if (l < d) { d = l; q = o; } } if (!q || !may(p, q)) return null;
  if (!q.items.length && p.open !== q.id) return { c: 'lift', n: 'ยก' + q.name, o: q }; return g.co ? { c: 'mine', n: q.own === p.id ? 'ให้ทุกคนใช้ได้' : 'ล็อกเป็นของเรา', o: q } : null;
}
function press(g, p, c) {
  const q = c.o; if (!g.piles.includes(q) || !may(p, q)) return 0;
  if (c.c === 'lift') { if (q.items.length) return 0; g.piles = g.piles.filter(o => o !== q); g.gain(p, g.mk(q.ch)); g.emit({ k: 'place' }); return 1; }
  if (q.own === p.id) delete q.own; else { for (const o of g.piles) if (o.own === p.id) delete o.own; q.own = p.id; for (const o of g.ps) if (o !== p && o.open === q.id) o.open = null; } g.emit({ k: 'fort', a: 'mine', n: q.own === p.id ? 1 : 0 }); return 1;
}
// ตู้ในเมืองที่หยิบหมดแล้วฝากของได้ทุกใบ (เจ้าของสั่ง 30 ธ.ค.) · แปลงผักงอกใหม่ทับของที่ฝาก กับกระถาง จึงไม่ให้
const room = (p, b) => !b.grow && b.loot !== 'pots' && (p.inv.length > 0 || p.ws.length > 1);
const bare = (g, p) => { let r = null, d = 1.15; for (const b of g.m.boxes) if (b.items && !b.items.length && room(p, b)) { const l = hyp(cl(p.x, b.x, b.x + b.w) - p.x, cl(p.y, b.y, b.y + b.h) - p.y); if (l < d) { d = l; r = b; } } return r; };
// สมุดที่พัก (GDD 16.4): ใครหยิบของหายากไปจากที่พัก · ของในลังที่ล็อกเป็นของตัวเองไม่ลงสมุด ของชนิดเดียวกันคนเดิมวันเดียวกันลงครั้งเดียว
const RARE = ['pistol', 'shotgun', 'xbow', 'round', 'shell', 'sword', 'vest', 'serum', 'kit', 'cell', 'gen', 'sun', 'comm', 'mkey', 'tkey', 'akey'];
const took = (g, p, b, e) => { if (!g.co || !RARE.includes(e.k) || b.bike || b.own != null || g.base < 0) return; const n = I[e.k].n; if (g.root(typeof b.id === 'number' ? b.b : g.inside(b.x, b.y)) !== g.base || g.log.some(l => l[1] === g.day && l[2] === p.id && l[3] === 'took' && l[4] === n)) return; g.jot(p.id, 'took', n); };
const free = (g, id) => { for (const q of g.piles) if (q.own === id) delete q.own; };
const row = q => [q.ch, q.own ?? -1], read = a => ({ ch: a[0], own: a[1] < 0 ? undefined : a[1], name: I[a[0]].n });
// ---------- ปั๊มบาดาล ----------
function sink(g, p, e) { const { x, y, no } = PL.spot(g, p, 'pump'); if (no) return g.no(no); const b = EL.house(g, { x: x + .5, y: y + .5 }); g.lose(p, 'pump'); g.things.push({ id: g.tid++, k: 'pump', x: x + .5, y: y + .5, n: 0, on: 1, cd: 0, left: 0, b: b.id }); g.emit({ k: 'place' }); g.emit({ k: 'fort', a: 'sink', n: b.id === g.base ? 'ที่พัก' : b.n || 'บ้านหลังนี้' }); return 1; }
const wet = (g, t) => t.y < g.m.town && g.m.lv > 0 && g.lv(t.x, t.y) > .4, live = (g, t) => g.hot(t.b, LOAD) && !wet(g, t);
const need = (g, t) => t.n >= 1 ? { a: 'fill', n: 'ดื่มและเติมน้ำ' } : { n: live(g, t) ? 'กำลังสูบน้ำ' : 'ปั๊มไม่มีไฟ', w: wet(g, t) ? 'น้ำท่วมปั๊มอยู่ รอน้ำลดก่อน' : live(g, t) ? 'กำลังสูบ รออีกครู่เดียว' : 'ต้องมีไฟในบ้านที่ต่อไว้ เครื่องปั่นไฟ 1 เครื่อง หรือแผงโซลาร์ 2 แผง' };
function run(g, t, dt, ct) { if (t.n >= TANK || !live(g, t)) return; t.n = Math.min(TANK, t.n + ct / RATE); if (t.cd <= 0) { t.cd = 4; g.noise(t.x, t.y, HUM, 'gen', 1); g.ev[g.ev.length - 1].mute = 1; } }
// ถังที่จ่ายน้ำให้ก๊อกนี้ตอนน้ำเมืองหยุดแล้ว
function flow(g, tap) { let b = null; for (const t of g.things) if (t.k === 'pump' && t.n >= 1) { if (b == null) b = g.root(g.inside(tap.x, tap.y)); if (b >= 0 && g.root(t.b) === b) return t; } return null; }
const tap = (g, t) => g.ck < g.tap || !!flow(g, t);
// ---------- เข็มสามเข็ม: คนข้างนอกรู้ตัวจากกี่ก้าว และเพราะอะไร ----------
function signs(g, b) {
  const B = g.m.builds[b], inn = WL.within(g.m, b), near = o => o.x > B.x - 8 && o.x < B.x + B.w + 8 && o.y > B.y - 8 && o.y < B.y + B.h + 8, T = g.things, S = [[0, '']], dark = g.dark(b), shut = g.sealed(b);
  for (const t of T) { if (t.k === 'gen' && t.on && (g.root(t.b) === b || near(t))) S.push([EL.loud(g, t), 'เครื่องปั่นไฟ']); if (t.k === 'pump' && near(t) && t.n < TANK && live(g, t)) S.push([HUM, 'ปั๊มน้ำกำลังสูบ']); if (t.k === 'coop' && near(t) && t.c) S.push([22, 'ไก่ขันตอนเช้า']); }
  if (LF.radios(g.m).some(r => WL.tip(g.m, r.b) === b && LF.airing(g, r))) S.push([5, 'วิทยุ']); const lamp = T.some(t => t.on && inn(t) && (t.k === 'lamp' || t.k === 'light' && g.hot(b))), s = S.sort((a, b) => b[0] - a[0])[0];
  return [{ n: 'เสียง', r: s[0], t: s[0] ? s[1] + (s[0] > 30 ? ' ย้ายเข้าห้องปูนจะเบาลง' : '') : 'บ้านเงียบสนิท' }, { n: 'แสงตอนกลางคืน', r: lamp ? dark ? 2 : 20 : 0, t: !lamp ? dark ? 'ไม่ได้เปิดไฟ เปิดได้ แสงไม่ลอด' : 'ไม่ได้เปิดไฟ ก่อนเปิดให้ติดม่านหรือตอกไม้ครบทุกบาน' : dark ? 'แสงแทบไม่ลอดออกไป' : 'ติดม่านหรือตอกไม้ให้ครบทุกบาน' }, { n: 'กลิ่นตอนทำกับข้าว', r: shut ? 5 : 15, t: shut ? 'ปิดมิดชิดดีแล้ว' : 'ปิดประตูหน้าต่างให้ครบก่อนทำ' }];
}
const STORE = { took, RARE, room, bare, MAX, TANK, HUM, may, put, second, press, free, row, read, sink, need, live, run, flow, tap, signs }; if (N) module.exports = STORE; else root.STORE = STORE;
})(typeof window !== 'undefined' ? window : globalThis);
