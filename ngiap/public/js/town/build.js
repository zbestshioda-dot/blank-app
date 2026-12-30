// ต่อเติมบ้านกับถังดอง (GDD 10, 12.1): พื้นยก หลังคา ประตูไม้ ถังดอง · ทุกอย่างเป็นแถวใน g.things วางผ่าน place.js กับ fort.js · ไม่มี DOM
// พื้นยก: ช่องนั้นสูงขึ้น LIFT น้ำหลากจึงไม่ถึง · หลังคา: คลุม 3x3 ช่อง กันฝนกับแดด · ประตูไม้: on 1 = เปิดอยู่ (เดินผ่านและมองผ่านได้)
// ถังดอง: q ของที่ดอง m กี่ชิ้น n ดองไปแค่ไหน (1 = ได้ที่)
(root => {
const N = typeof module !== 'undefined', { DAY, I } = N ? require('./items.js') : root.ITEMS, SK = N ? require('./skills.js') : root.SKILL, hyp = Math.hypot;
const LIFT = 2, R = 1.5, DAYS = 1.5, FULL = 6, LEAST = 2, OUT = { veg: 'kveg', egg: 'segg', fish: 'sfish' }, FLAT = ['floor', 'roof'], flat = k => FLAT.includes(k), cell = v => Math.floor(v);
// รายการพื้นกับหลังคา ทำใหม่เมื่อของวางเปลี่ยน · m.lift ใช้ใน flood.js
function sync(g) { const T = g.things, m = g.m; if (g.buT === T && g.buL === T.length) return; g.buT = T; g.buL = T.length; g.tops = T.filter(t => t.k === 'roof'); const L = T.filter(t => t.k === 'floor').map(t => cell(t.y) * m.W + cell(t.x)), s = L.join(); if (s === (m.liftS || '')) return; m.liftS = s; m.lift = L.length ? new Set(L) : null; m.liftN = (m.liftN || 0) + 1; }
const over = (g, x, y) => { sync(g); return g.tops.some(t => Math.abs(t.x - x) <= R && Math.abs(t.y - y) <= R); };
const floor = (g, x, y) => { sync(g); return !!g.m.lift && g.m.lift.has(y * g.m.W + x); };
// ---------- ถังดอง ----------
const fresh = () => ({ q: '', m: 0 });
const pick = (g, p) => { let r = null, n = LEAST - 1; for (const k in OUT) { const c = p.inv.reduce((a, e) => a + (e.k === k && g.rot(e) < 2 ? e.n : 0), 0); if (c > n) { n = c; r = [k, Math.min(FULL, c)]; } } return r; };
function need(g, t) { if (t.m) return t.n >= 1 ? { a: 'unjar', n: 'เปิดถังดอง ' + t.m + ' ชิ้น' } : { n: 'กำลังดอง' + I[t.q].n, w: `ยังไม่ได้ที่ อีกราว ${Math.max(1, Math.ceil((1 - t.n) * DAYS * 2)) / 2} วัน` }; return { a: 'brine', n: 'ดองของ' }; }
function start(g, p, t) {
  const q = need(g, t); if (!q.a) return g.no(q.w); if (q.a === 'brine') { if (!pick(g, p)) return g.no(`ต้องมีผักสด ไข่ หรือปลาสด อย่างเดียวกัน ${LEAST} ชิ้นขึ้นไป`); if (!g.has(p, 'salt')) return g.no('ต้องมีเกลือ 1'); if (!g.has(p, 'dirty') && !g.has(p, 'water')) return g.no('ต้องมีน้ำ 1 ขวด'); }
  p.act = { k: q.a, t: 0, d: q.a === 'brine' ? 3 : 1.5, o: t, tick: 0 }; return 1;
}
function done(g, p, c) {
  const t = c.o; if (!g.things.includes(t)) return;
  if (c.k === 'unjar') { if (!t.m || t.n < 1) return; const k = OUT[t.q], n = t.m; Object.assign(t, fresh(), { n: 0 }); g.gain(p, g.mk(k, n)); SK.learn(g, p, 'cook', n, 'jar'); return g.emit({ k: 'get', i: k, n: I[k].n + ' ' + n }); }
  const f = pick(g, p); if (t.m || !f || !g.has(p, 'salt')) return; const w = g.has(p, 'dirty') ? 'dirty' : 'water'; if (!g.lose(p, w)) return; g.lose(p, 'salt'); g.gain(p, g.mk('bottle'));
  // หยิบชิ้นที่ยังไม่บูดเท่านั้น
  let n = f[1]; for (const e of p.inv.filter(e => e.k === f[0] && g.rot(e) < 2)) { const d = Math.min(n, e.n); e.n -= d; n -= d; } p.inv = p.inv.filter(e => e.n > 0); g.tidy(p); t.q = f[0]; t.m = f[1]; t.n = 0; g.emit({ k: 'fort', a: 'brine', n: I[f[0]].n + ' ' + f[1] });
}
const run = (t, ct) => { if (t.m && t.n < 1) t.n = Math.min(1, t.n + ct / (DAY * DAYS)); };
const row = t => [t.q, t.m, t.n >= 1 ? 1 : Math.floor(t.n * 12) / 12], read = a => ({ q: a[0], m: a[1], n: a[2] });
// ---------- ประตูไม้ ----------
function swing(g, p, t) { if (t.on) { const x = cell(t.x), y = cell(t.y), hit = o => { const dx = Math.max(x - o.x, 0, o.x - x - 1), dy = Math.max(y - o.y, 0, o.y - y - 1); return hyp(dx, dy) < .31; }; if (g.ps.some(q => !q.away && q.st !== 'dead' && hit(q)) || g.z.some(z => z.st !== 'dead' && hit(z)) || g.dog && hit(g.dog) || g.piles.some(q => q.bike && hyp(q.x - t.x, q.y - t.y) < 1.2)) return g.no('มีอะไรขวางอยู่ ปิดไม่ได้'); } t.on = t.on ? 0 : 1; g.fnT = null; g.fields.clear(); g.gen++; g.noise(t.x, t.y, p.sneak ? 2 : 5, 'p'); g.emit({ k: 'door', x: t.x, y: t.y }); return 1; }
// ---------- รื้อพื้นกับหลังคา: ปุ่มสุดท้ายในคิว ต้องถือค้อนหรือชะแลง ----------
function last(g, p, hit) { if (!hit) return null; const X = cell(p.x), Y = cell(p.y), f = g.things.find(t => t.k === 'floor' && cell(t.x) === X && cell(t.y) === Y), r = g.things.find(t => t.k === 'roof' && cell(t.x) === X && cell(t.y) === Y); return r ? { c: 'unfort', n: 'รื้อหลังคา', o: r } : f ? g.things.some(t => t !== f && !flat(t.k) && cell(t.x) === X && cell(t.y) === Y) ? null : { c: 'unfort', n: 'รื้อพื้น', o: f } : null; }
const BUILD = { LIFT, R, DAYS, FULL, OUT, flat, sync, over, floor, fresh, need, start, done, run, row, read, swing, last }; if (N) module.exports = BUILD; else root.BUILD = BUILD;
})(typeof window !== 'undefined' ? window : globalThis);
