// ของชิ้นยาว (เตียง โซฟา ชั้นวาง) ตันทั้งชิ้น เดินทะลุไม่ได้ · เดิมแมพทำให้ตันแค่ช่องแรก · ไม่มี DOM
// ทำท้าย Town.init หลังวางของกับคนเสร็จ โลกเดิมจึงสุ่มได้เหมือนเดิม · ชิ้นที่บังประตูถูกตัดให้สั้นลง · x, y ของตู้คือกุญแจในเซฟ ห้ามเปลี่ยน
(root => {
const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
// ชิ้นที่ล้อมมุมห้องไว้จนเข้าไม่ถึง: เลื่อนชิดผนัง หรือตัดให้สั้น [x เดิม, y เดิม, เลื่อน x, ตัดสูง]
const EDGE = [[133, 83, 1, 0], [153, 127, 0, 1], [183, 259, 1, 0], [147, 293, 1, 0], [181, 293, 1, 0], [365, 105, 0, 1], [483, 86, 1, 0], [483, 125, 1, 0]];
const long = m => m.props.filter(p => p.v && p.b != null && p.w * p.h > 1);
// เลื่อนหรือตัด โดยจำที่เดิมไว้ใน sx (เซฟใช้ที่เดิมเป็นกุญแจ)
function shift(m, p, dx, dw, dh) {
  const b = m.boxes[p.box], bed = p.k === 'bed' && m.beds.find(q => q.x === p.x + p.w / 2 && q.y === p.y + p.h / 2); if (dx) p.sx = p.x; p.x += dx; p.w -= dw; p.h -= dh;
  if (b) { if (dx) b.sx = b.x; b.x = p.x; b.w = p.w; b.h = p.h; } if (bed) { bed.x = p.x + p.w / 2; bed.y = p.y + p.h / 2; }
}
// ทำหลังโรงพักลงดินแล้ว
function firm(g) {
  const m = g.m, { W, solid } = m; if (m.firm) return; const D = new Map(m.doors.filter(d => !d.win).map(d => [d.y * W + d.x, d])), P = long(m), own = new Map(), each = (p, f) => { for (let y = p.y; y < p.y + p.h; y++) for (let x = p.x; x < p.x + p.w; x++) f(y * W + x); };
  for (const p of P) each(p, i => own.set(i, p)); const change = (p, dx, dw, dh) => { each(p, i => { own.delete(i); if (solid[i]) p.was = (p.was || []).concat(i); }); shift(m, p, dx, dw, dh); each(p, i => own.set(i, p)); };
  for (const [x, y, dx, dh] of EDGE) { const p = P.find(p => p.x === x && p.y === y); if (p) change(p, dx, 0, dh); }
  const front = d => (d.side ? [1, -1] : [W, -W]).map(s => d.y * W + d.x + s), shut = d => front(d).some(i => own.has(i)), gates = new Set(); for (const d of D.values()) for (const i of front(d)) gates.add(i);
  for (const d of D.values()) for (const i of front(d)) {
    const p = own.get(i); if (!p) continue; const k = d.y * W + d.x, s = d.side ? W : 1; if ([D.get(k - s), D.get(k + s)].some(e => e && !shut(e))) continue;   // ประตูบานคู่ อีกบานยังโล่ง
    const x = i % W, y = (i - x) / W; if (x > p.x) change(p, 0, p.w - (x - p.x), 0); else if (y > p.y) change(p, 0, 0, p.h - (y - p.y));
    else { let room = 1; for (let r = p.y; r < p.y + p.h; r++) { const j = r * W + p.x + p.w; if (solid[j] || own.has(j) || gates.has(j) || g.doorAt(p.x + p.w, r)) room = 0; } change(p, 1, room ? 0 : 1, 0); }
  }
  m.firm = new Set(); for (const p of P) if (p.was) { for (const i of p.was) if (!own.has(i)) solid[i] = 0; delete p.was; } for (const [i, p] of own) if (!solid[i]) { solid[i] = p.v; m.firm.add(i); }
  m.hgt = null; g.fields.clear(); g.gen++;
}
// ช่องว่างใกล้สุดในห้องเดียวกัน (ข้ามของได้ ข้ามผนังกับประตูไม่ได้)
function spot(g, o, taken) {
  const { W, solid, firm } = g.m, s = Math.floor(o.y) * W + Math.floor(o.x), seen = new Set([s]), q = [s];
  for (let n = 0; n < q.length && n < 900; n++) { const i = q[n], x = i % W, y = (i - x) / W; if (!solid[i] && !firm.has(i) && g.free(x + .5, y + .5, .3) && !(taken && taken(x + .5, y + .5))) return [x + .5, y + .5]; for (const [a, b] of N4) { const j = i + b * W + a; if (!seen.has(j) && solid[j] !== 1 && !g.doorAt(x + a, y + b)) { seen.add(j); q.push(j); } } } return null;
}
// ย้ายของกับคนที่อยู่ในช่องที่เพิ่งตันออกมาข้างๆ · เรียกซ้ำได้ ไม่มีอะไรค้างก็ไม่ทำอะไร
function settle(g) {
  const { W, firm } = g.m, at = (x, y) => firm.has(Math.floor(y) * W + Math.floor(x)), bad = (o, r) => at(o.x, o.y) || r && [[r, 0], [-r, 0], [0, r], [0, -r], [r, r], [-r, r], [r, -r], [-r, -r]].some(([a, b]) => at(o.x + a, o.y + b)) && !g.free(o.x, o.y, r), all = () => g.things.concat(g.piles), near = o => (x, y) => all().some(q => q !== o && Math.abs(q.x - x) < .8 && Math.abs(q.y - y) < .8);
  const go = (o, r, t) => { if (!bad(o, r)) return 0; const p = spot(g, o, t && near(o)) || spot(g, o); if (!p) return 0; [o.x, o.y] = p; return 1; }; let n = 0;
  for (const t of g.things) if (!['fence', 'wood', 'gate', 'steel', 'floor', 'roof'].includes(t.k)) n += go(t, 0, 1); for (const q of g.piles) if (!(q.bike > 3)) n += go(q, 0, 1);
  for (const z of g.z) if (z.st !== 'dead' && go(z, .25)) { z.tx = z.sx = z.x; z.ty = z.sy = z.y; if (z.wx != null) z.wx = null; n++; }
  for (const p of g.ps) if (!p.bike) n += go(p, .3); for (const o of g.pins.concat(g.notes, g.stash || [])) n += go(o, 0); for (const b of g.birds.concat(g.dog || [])) if (go(b, .2)) { b.tx = b.x; b.ty = b.y; n++; } return n;
}
const FIRM = { EDGE, firm, spot, settle }; if (typeof module !== 'undefined') module.exports = FIRM; else root.FIRM = FIRM;
})(typeof window !== 'undefined' ? window : globalThis);
