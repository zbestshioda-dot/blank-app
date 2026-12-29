// จักรยาน (GDD 13): กองของที่ขี่ได้ = แถวใน g.piles ที่มี bike: 1 ตะกร้าคือ items ของกองนั้น · ไม่มี DOM
// by = คนขี่ (-1 ไม่มี) · fl = 1 ยางแบน 2 โซ่หลุด · u = เคยมีคนขี่แล้ว (ขึ้นบนแผนที่) · p.bike = id ของคันที่ขี่อยู่
(root => {
const hyp = Math.hypot, LOAD = 10, NAME = 'ตะกร้าจักรยาน';
// คันใกล้บ้านโซ่หลุด ซ่อมด้วยค้อนที่มีในบ้าน · หน้าร้านซ่อมจักรยานยางแบนแน่นอน · ที่เหลือสุ่ม
const AT = [[73, 102.5, 2], [69.5, 145.5, 1], [129, 92.5], [157, 145.5], [100, 23.5], [21, 78.5], [190, 98.5], [228, 60.5]];
const h = (n, s) => { let v = Math.imul(n ^ s * 7919, 1274126177); v ^= v >>> 15; return (Math.imul(v, 2246822519) >>> 0) / 4294967296; };
function spawn(g, seed) {
  g.wheels = 1; for (const o of g.m.props.filter(o => o.k === 'bike' && !o.gone)) g.rid(o);
  AT.forEach(([x0, y0, f], i) => { let at = null; for (let r = 0; r < 6 && !at; r += .5) for (let k = 0; k < 12 && !at; k++) { const x = x0 + Math.cos(k * .524) * r, y = y0 + Math.sin(k * .524) * r; if (g.free(x, y, .45) && g.inside(x, y) < 0) at = [x, y]; } if (!at) return; const q = h(i + 11, seed); g.piles.push({ id: 'p' + g.tid++, x: at[0], y: at[1], items: [], n: 999, bike: 1, by: -1, fl: f ?? (q < .35 ? 0 : q < .7 ? 1 : q < .85 ? 2 : 3), a: +(h(i, seed) * 6.28).toFixed(2), u: 0, name: NAME }); });
}
const of = (g, p) => p.bike ? g.piles.find(q => q.id === p.bike) : null, free = q => q.bike && q.by < 0;
const heavy = (q, w) => q.items.reduce((a, e) => a + w(e.k) * e.n, 0);
// ใส่ตะกร้าได้อีกกี่ชิ้น
const fits = (q, k, w) => q.bike ? Math.max(0, Math.floor((LOAD - heavy(q, w) + 1e-6) / w(k))) : 1e9;
const bad = q => q.fl & 1 ? 'ยางแบน ต้องใช้เทปปะ 1 ม้วน' : q.fl & 2 ? 'โซ่หลุด ต้องใช้ค้อนหรือชะแลง' : '';
const ready = (g, p, q) => q.fl & 1 ? g.has(p, 'tape') > 0 : g.tool('hit');
function on(g, p, q) { if (q.by >= 0 || q.fl || p.st || p.leg > 2 || p.drag) return p.leg > 2 ? g.no('ขาแพลงอยู่ ปั่นไม่ไหว') : 0; q.by = p.id; q.u = 1; p.bike = q.id; p.x = q.x; p.y = q.y; p.open = null; p.charge = -1; p.act = null; g.emit({ k: 'ride' }); return 1; }
function off(g, p) { const q = of(g, p); p.bike = ''; if (!q) return; q.x = p.x; q.y = p.y; q.a = +p.a.toFixed(2); q.by = -1; }
// ทุกก้าว: รถตามคนขี่ ใครล้ม ถูกจับ หลับ หรือหลุดออกไป รถล้มอยู่ตรงนั้น
function follow(g) { for (const p of g.ps) if (p.bike && (p.st || p.away || p.slp || p.grabs.length)) { off(g, p); if (p.grabs.length) { const o = g.p; g.p = p; g.emit({ k: 'fell' }); g.p = o; } } for (const q of g.piles) if (q.bike && q.by >= 0) { const p = g.ps.find(p => p.id === q.by); if (!p || p.bike !== q.id) q.by = -1; else { q.x = p.x; q.y = p.y; q.a = p.a; } } }
const BIKE = { spawn, of, free, heavy, fits, bad, ready, on, off, follow, LOAD, NAME, AT }; if (typeof module !== 'undefined') module.exports = BIKE; else root.BIKE = BIKE;
})(typeof window !== 'undefined' ? window : globalThis);
