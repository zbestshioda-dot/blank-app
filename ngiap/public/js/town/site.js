// ตึกที่ "ลงดิน" ทีหลังทุกอย่าง (โรงพัก โรงเรียน): สร้างเก็บไว้ก่อน แล้ววางตอนท้ายของการสร้างเมือง ของที่สุ่มไว้ก่อนหน้าจึงอยู่ที่เดิมทุกชิ้น · ไม่มี DOM
// เลขบ้าน เลขตู้ เลขประตูต่อท้ายเสมอ · ตึกใหม่กว่าต้องส่งตึกก่อนหน้ามาใน prev ให้เลขเรียงต่อกัน
(root => {
const hyp = Math.hypot;
// ปูพื้นที่จำไว้ (ทีละแถว) กลับลงแมพ
function lay(m, p) { p.f.forEach((r, j) => { const a = p.i + j * m.W; for (let x = 0; x < p.w; x++) m.floor[a + x] = r[x]; m.solid.set(p.s[j], a); m.tint.set(p.t[j], a); }); }
// รัน f แล้วเก็บส่วนที่เพิ่มกับพื้นที่เปลี่ยน คืนแมพให้เหมือนเดิม · f คืนอาคาร
function grab(K, rect, prev, f) {
  const { at, floor, solid, tint, L } = K, [x0, y0, x1, y1] = rect, copy = () => { const p = { i: at(x0, y0), w: x1 - x0 + 1, f: [], s: [], t: [] }; for (let y = y0; y <= y1; y++) { const a = at(x0, y), b = a + p.w; p.f.push(floor.slice(a, b)); p.s.push(solid.slice(a, b)); p.t.push(tint.slice(a, b)); } return p; }, ground = copy();
  const was = Object.fromEntries(Object.keys(L).map(k => [k, L[k].length])); for (const s of prev) for (const k in L) L[k].push(...s.parts[k]); const n = Object.fromEntries(Object.keys(L).map(k => [k, L[k].length]));
  const { b, ...more } = f(n), parts = {}; for (const k in L) { parts[k] = L[k].splice(n[k]); L[k].length = was[k]; } const plot = copy(); lay({ floor, solid, tint, W: K.W }, ground);
  return { id: b.id, x: b.x, y: b.y, w: b.w, h: b.h, rect, parts, plot, ...more };
}
// ลงดิน: เอาตึกมาวาง แล้วขยับของที่เคยอยู่ตรงนั้นออกมาข้างนอก · c.cut = ต้นไม้ที่ถูกตัด
function land(g, c, note) {
  const m = g.m; if (!c.parts) return; for (const p of c.cut || []) p.gone = 1; for (const k in c.parts) m[k].push(...c.parts[k]); lay(m, c.plot); for (const d of c.parts.doors) g.dg.set(d.y * m.W + d.x, d); c.parts = c.plot = null; m.hgt = null; g.fields.clear(); g.gen++;
  if (note) { let at = null; for (let r = 0; r < 9 && !at; r++) for (const x of [note.x, note.x - r, note.x + r]) if (!at && !m.solid[Math.floor(note.y) * m.W + Math.floor(x)]) at = x; g.notes.push({ ...note, x: at }); } clearOut(g, c);
}
const within = (c, o, r = .6) => (c.all || [c]).some(c => o.x > c.x - r && o.x < c.x + c.w + r && o.y > c.y - r && o.y < c.y + c.h + r);
// ที่ว่างนอกตึกที่ใกล้สุด
function spot(g, c, o, r, used) { const m = g.m; for (let d = 0; d < 40; d += .5) for (let i = 0; i < 20; i++) { const x = o.x + Math.cos(i * .314) * d, y = o.y + Math.sin(i * .314) * d; if (within(c, { x, y }, r + .2) || !g.free(x, y, r) || g.inside(x, y) >= 0 || m.floor[Math.floor(y) * m.W + Math.floor(x)] === 'water' || used.some(q => hyp(q.x - x, q.y - y) < q.r + r)) continue; return [x, y]; } return null; }
function clearOut(g, c) {
  const S = c.rect, used = [], out = (o, r) => { if (!within(c, o) && !(o.x > S[0] && o.x < S[2] + 1 && o.y > S[1] && o.y < S[3] + 1 && !g.free(o.x, o.y, Math.min(r, .3)))) return 0; const p = spot(g, c, o, r, used); if (!p) return 0; const snap = o.k && !o.bike ? v => Math.floor(v) + .5 : v => v; o.x = snap(p[0]); o.y = snap(p[1]); used.push({ x: o.x, y: o.y, r }); return 1; };
  for (const q of g.piles) if (!(q.bike > 3)) out(q, q.bike > 1 ? 1.5 : q.bike ? .6 : .4); for (const t of g.things) out(t, ['coop', 'plot', 'gen', 'sun'].includes(t.k) ? .9 : .5);
  for (const z of g.z) if (z.st !== 'dead' && out(z, .35)) { z.tx = z.sx = z.x; z.ty = z.sy = z.y; if (z.wx != null) z.wx = null; } used.length = 0;
  for (const p of g.ps) out(p, .4); for (const b of g.birds) if (out(b, .3)) { b.tx = b.x; b.ty = b.y; } if (g.dog && out(g.dog, .4)) { g.dog.tx = g.dog.x; g.dog.ty = g.dog.y; }
}
const SITE = { grab, land, within, clearOut }; if (typeof module !== 'undefined') module.exports = SITE; else root.SITE = SITE;
})(typeof window !== 'undefined' ? window : globalThis);
