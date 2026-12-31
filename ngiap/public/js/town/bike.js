// จักรยาน (GDD 13): กองของที่ขี่ได้ = แถวใน g.piles ที่มี bike: 1 ตะกร้าคือ items ของกองนั้น · ไม่มี DOM
// bike: 2 มอเตอร์ไซค์ 3 กระบะ ใช้แถวแบบเดียวกัน ส่วนที่ต่างอยู่ใน motor.js · p.pas = นั่งที่ไหน 0 ขับ 1 ซ้อนหรือข้างคนขับ 2–5 ท้ายกระบะ (ฟาดและยิงได้)
// by = คนขี่ (-1 ไม่มี) · fl = 1 ยางแบน 2 โซ่หลุด · u = เคยมีคนขี่แล้ว (ขึ้นบนแผนที่) · p.bike = id ของคันที่ขี่อยู่
// bike: .5 รถเข็น (CART) อยู่ข้างหน้าคนเข็น เข้าบ้านได้ เสียได้อย่างเดียวคือยางแบน · เลขน้อยกว่า 1 เพื่อให้ที่ถามว่าเป็นรถมีเครื่องไหม (bike > 1) ตอบว่าไม่
(root => {
const CART = .5, PUSH = 2.5, hyp = Math.hypot, LOAD = 10, NAME = 'ตะกร้าจักรยาน';
// คันใกล้บ้านโซ่หลุด ซ่อมด้วยค้อนที่มีในบ้าน · หน้าร้านซ่อมจักรยานยางแบนแน่นอน · ที่เหลือสุ่ม
const AT = [[73, 102.5, 2], [69.5, 145.5, 1], [129, 92.5], [157, 145.5], [100, 23.5], [21, 78.5], [190, 98.5], [228, 60.5]];
const WAGON = [[76, 90.5, 0], [97.5, 28.5, 0], [131, 121, 1], [146.5, 160.5], [101.5, 158.5], [21, 107]];
const CLASS = { [CART]: { n: 'รถเข็น', load: 50, name: 'รถเข็น', seats: 1, box: 'ดูของในรถเข็น' }, 1: { n: 'จักรยาน', load: LOAD, name: NAME, seats: 1, box: 'เปิดตะกร้า' }, 2: { n: 'มอเตอร์ไซค์', load: 20, name: 'กล่องท้ายมอเตอร์ไซค์', seats: 2, box: 'เปิดกล่องท้าย', up: 'ซ้อนท้าย' }, 3: { n: 'กระบะ', load: 150, name: 'ท้ายกระบะ', seats: 6, box: 'เปิดท้ายกระบะ', up: 'ขึ้นกระบะ' }, 4: { n: 'เรือพาย', load: 60, name: 'ท้องเรือพาย', seats: 3, box: 'ดูของในเรือ', up: 'ลงเรือ' }, 5: { n: 'เรือหางยาว', load: 100, name: 'ท้องเรือหางยาว', seats: 5, box: 'ดูของในเรือ', up: 'ลงเรือ' } };
// ครึ่งยาว ครึ่งกว้าง · ที่นั่งห่างกลางรถเท่าไร
const HALF = { [CART]: [.5, .3], 1: [.4, .2], 2: [.75, .3], 3: [1.75, .82], 4: [1.4, .5], 5: [2.3, .44] }, OFF = { 5: .75 }, SEAT = { 4: [[0, 0], null, [.78, 0], [-.8, 0]], 5: [[0, 0], null, [.85, 0], [1.4, 0], [1.95, 0], [2.45, 0]], 2: [[0, 0], [-.45, 0]], 3: [[0, 0], [0, 0], [-.62, -.38], [-.62, .38], [-1.25, -.38], [-1.25, .38]] };
const h = (n, s) => { let v = Math.imul(n ^ s * 7919, 1274126177); v ^= v >>> 15; return (Math.imul(v, 2246822519) >>> 0) / 4294967296; };
// หาที่ว่างกลางแจ้งใกล้จุดนั้น
function spot(g, x0, y0, m) { for (let r = 0; r < 6; r += .5) for (let k = 0; k < 12; k++) { const x = x0 + Math.cos(k * .524) * r, y = y0 + Math.sin(k * .524) * r; if (g.free(x, y, m) && g.inside(x, y) < 0) return [x, y]; } return null; }
function carts(g, seed, list = WAGON, n0 = 0) { g.carts = 1; list.forEach(([x, y, f], i) => { i += n0; const at = spot(g, x, y, .5); if (at) g.piles.push({ id: 'p' + g.tid++, x: at[0], y: at[1], items: [], n: 999, bike: CART, by: -1, fl: f ?? (h(i + 41, seed) < .5 ? 1 : 0), a: +(h(i + 7, seed) * 6.28).toFixed(2), u: 0, name: CLASS[CART].name }); }); }
function spawn(g, seed, list = AT, n0 = 0) {
  g.wheels = 1; for (const o of g.m.props.filter(o => o.k === 'bike' && !o.gone)) g.rid(o);
  list.forEach(([x0, y0, f], i) => { i += n0; const at = spot(g, x0, y0, .45); if (!at) return; const q = h(i + 11, seed); g.piles.push({ id: 'p' + g.tid++, x: at[0], y: at[1], items: [], n: 999, bike: 1, by: -1, fl: f ?? (q < .35 ? 0 : q < .7 ? 1 : q < .85 ? 2 : 3), a: +(h(i, seed) * 6.28).toFixed(2), u: 0, name: NAME }); });
}
const of = (g, p) => p.bike ? g.piles.find(q => q.id === p.bike) : null, free = q => q.bike && q.by < 0;
const heavy = (q, w) => q.items.reduce((a, e) => a + w(e.k) * e.n, 0);
// ใส่ตะกร้าได้อีกกี่ชิ้น
// ช่องเก็บที่จำกัดน้ำหนัก: รถทุกคัน กับลังและตู้ของที่พัก (store.js) · ตู้ในเมืองกับกองที่พื้น = null ไม่จำกัด
const BOX = { chest: { name: 'ลังไม้', load: 60 }, locker: { name: 'ตู้เหล็ก', load: 140 } }, box = q => q.bike ? CLASS[q.bike] : q.ch ? BOX[q.ch] : null;
const fits = (q, k, w) => box(q) ? Math.max(0, Math.floor((box(q).load - heavy(q, w) + 1e-6) / w(k))) : 1e9;
const bad = q => q.fl & 1 ? 'ยางแบน ต้องใช้เทปปะ 1 ม้วน' : q.fl & 2 ? 'โซ่หลุด ต้องใช้ค้อนหรือชะแลง' : '';
const ready = (g, p, q) => q.fl & 1 ? g.has(p, 'tape') > 0 : g.tool('hit');
const riders = (g, q) => g.ps.filter(p => p.bike === q.id), out = (q, x, y) => { const C = Math.cos(q.a), S = Math.sin(q.a), a = x - q.x, b = y - q.y; return [Math.abs(a * C + b * S - (OFF[q.bike] || 0)) - HALF[q.bike][0], Math.abs(b * C - a * S) - HALF[q.bike][1]]; };
// ห่างจากข้างรถเท่าไร (ติดลบ = ทับตัวรถ) · จุดบนรถที่ใกล้สุด
const gap = (q, x, y) => { const [a, b] = out(q, x, y); return q.bike < 3 ? hyp(q.x - x, q.y - y) : a > 0 && b > 0 ? hyp(a, b) : Math.max(a, b); };
const touch = (q, x, y) => { if (q.bike < 3) return [q.x, q.y]; const C = Math.cos(q.a), S = Math.sin(q.a), [A, B] = HALF[q.bike], o = OFF[q.bike] || 0, a = x - q.x, b = y - q.y, u = Math.max(o - A, Math.min(o + A, a * C + b * S)), v = Math.max(-B, Math.min(B, b * C - a * S)); return [q.x + u * C - v * S, q.y + u * S + v * C]; };
const seated = (q, n) => { const s = (SEAT[q.bike] || [])[n] || [0, 0], C = Math.cos(q.a), S = Math.sin(q.a); return [q.x + s[0] * C - s[1] * S, q.y + s[0] * S + s[1] * C]; };
// ที่ว่างบนรถที่มีคนขับแล้ว
const room = (g, q) => { if (q.by < 0) return 0; const L = q.sit ? q.sit.map(s => s[1]) : riders(g, q).map(p => p.pas); for (let i = 1; i < CLASS[q.bike].seats; i++) if (!L.includes(i)) return i; return 0; };
function board(g, p, q) { const n = room(g, q), d = g.ps.find(o => o.id === q.by); if (!n || p.st || p.drag || !d) return 0; if (d.vel > 1.5) return g.no('รอให้รถจอดก่อน'); p.bike = q.id; p.pas = n; [p.x, p.y] = seated(q, n); p.open = null; p.charge = -1; p.act = null; p.vel = 0; g.emit({ k: 'ride', n: q.bike }); return 1; }
function on(g, p, q) { if (q.by >= 0 && q.bike > 1) return board(g, p, q); if (q.by >= 0 || q.fl || p.st || p.leg > 2 && [1, 2].includes(q.bike) || p.drag) return p.leg > 2 && !(q.bike < 1) ? g.no('ขาแพลงอยู่ ปั่นไม่ไหว') : 0; q.by = p.id; q.u = 1; p.bike = q.id; p.pas = 0; if (q.bike < 1) p.a = Math.atan2(q.y - p.y, q.x - p.x); else { p.x = q.x; p.y = q.y; } p.open = null; p.charge = -1; p.act = null; if (q.bike > 1) p.a = q.a; g.emit({ k: 'ride', n: q.bike }); return 1; }
// ลงข้างรถที่มีที่ยืน
function beside(g, q, p) { const [A, B] = HALF[q.bike], C = Math.cos(q.a), S = Math.sin(q.a), s = p.pas % 2 ? 1 : -1; for (const [u, v] of [[p.pas > 1 ? -1 : .3, s * (B + .42)], [p.pas > 1 ? -1 : .3, -s * (B + .42)], [-A - .45, 0], [A + .45, 0]]) { const x = q.x + u * C - v * S, y = q.y + u * S + v * C; if (g.free(x, y, .3) && g.inside(x, y) < 0 && g.clear(q.x, q.y, x, y)) { p.x = x; p.y = y; return; } } p.x = q.x; p.y = q.y; }
function off(g, p) { const q = of(g, p), n = p.pas; p.bike = ''; p.vel = p.eng = 0; p.dash = null; if (!q) { p.pas = 0; return; } if (q.by === p.id) { if (!(q.bike < 1)) { q.x = p.x; q.y = p.y; } q.a = +p.a.toFixed(2); q.by = -1; q.on = 0; } if (q.bike > 2 || n) beside(g, q, p); p.pas = 0; }
// รถเข็นอยู่ข้างหน้าคนเข็นไกลสุดเท่าที่ไม่ติดอะไร
function ahead(g, p) { const C = Math.cos(p.a), S = Math.sin(p.a); for (const d of [.85, .7, .55, .4]) if (g.free(p.x + C * d, p.y + S * d, .24)) return [p.x + C * d, p.y + S * d]; return [p.x + C * .25, p.y + S * .25]; }
// เข็นเร็วแค่ไหน: ของเต็มคันช้าลง 1 ใน 4
const pace = (q, w) => PUSH * (1 - .25 * Math.min(1, heavy(q, w) / CLASS[CART].load));
// ทุกก้าว: รถตามคนขี่ ใครล้ม ถูกจับ หลับ หรือหลุดออกไป รถล้มอยู่ตรงนั้น
function follow(g) { const boat = p => { const q = of(g, p); return !!q && q.bike > 3; }; for (const p of g.ps) if (p.bike && !boat(p) && (p.st || p.away || p.slp || p.grabs.length)) { off(g, p); if (p.grabs.length) { const o = g.p; g.p = p; g.emit({ k: 'fell', n: '' }); g.p = o; } } for (const q of g.piles) if (q.bike && q.by >= 0) { const p = g.ps.find(p => p.id === q.by); if (!p || p.bike !== q.id) q.by = -1; else { [q.x, q.y] = q.bike < 1 ? ahead(g, p) : [p.x, p.y]; q.a = p.a; } } for (const p of g.ps) if (p.bike && p.pas) { const q = of(g, p); if (q) { [p.x, p.y] = seated(q, p.pas); if (p.pas < 2) p.a = q.a; } else p.bike = ''; } }
const BIKE = { box, spot, CART, PUSH, WAGON, carts, ahead, pace, spawn, of, free, heavy, fits, bad, ready, on, off, follow, riders, room, gap, touch, seated, CLASS, HALF, SEAT, OFF, LOAD, NAME, AT }; if (typeof module !== 'undefined') module.exports = BIKE; else root.BIKE = BIKE;
})(typeof window !== 'undefined' ? window : globalThis);
