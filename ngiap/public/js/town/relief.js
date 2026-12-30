// กล่องยังชีพจากเครื่องของศูนย์กู้ภัย (GDD 8 ข้อท้าย): ทุก 7 วัน ทุกตัวในย่านก็ได้ยิน · ไม่มี DOM
// g.sup: n ทิ้งมาแล้วกี่ครั้ง · at เวลาครั้งหน้า (ck) · hi บอกล่วงหน้าแล้ว · fl เวลาบินที่เหลือ (วินาทีจริง) · x y ที่ลง · a ทิศที่บิน · sm ควันที่เหลือ (วินาทีในเกม)
// กล่องคือกองของธรรมดาใน g.piles ที่ sup: 1 (keep ไม่ถูกลบเมื่อกองเต็ม)
(root => {
const N = typeof module !== 'undefined', { DAY } = N ? require('./items.js') : root.ITEMS, FL = N ? require('./flood.js') : root.FLOOD, BT = N ? require('./boat.js') : root.BOAT, hyp = Math.hypot;
const WEEK = 7, NOON = 1080, EARLY = 780, FLY = 16, DROP = 8, SMOKE = 700, HEAR = 62, COME = 14, NEAR = 32, FAR = 70, LEFT = 10;
// ของในกล่อง วนไปทีละแบบ: ของกิน ยา ช่าง ป้องกันตัว
const LOAD = [[['can', 3], ['curry', 2], ['water', 4], ['batt', 2]], [['aid', 4], ['kit', 1], ['alcohol', 2], ['fever', 2], ['coffee', 2], ['water', 2]], [['fuel', 3], ['wire', 3], ['tape', 2], ['cell', 1], ['nail', 20], ['can', 2]], [['shell', 5], ['round', 8], ['bolt', 6], ['aid', 2], ['water', 2], ['can', 2]]];
const slot = d => (d - 1) * DAY + NOON, next = g => slot(Math.max(WEEK, Math.ceil((g.day + 1) / WEEK) * WEEK));
const fresh = g => ({ n: 0, at: next(g), hi: 0, fl: 0, x: 0, y: 0, a: 0, sm: 0 });
const open = (g, x, y) => { for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) if (!g.free(x + i, y + j, .3)) return false; const f = g.m.floor[Math.floor(y) * g.m.W + Math.floor(x)]; return f !== 'water' && f !== 'void' && g.inside(x, y) < 0 && !(FL.deep(g, x, y) > 0); };
// กลางแจ้ง เดินถึง ไม่ใกล้ที่พักจนพาพวกมันมาถึงประตู ไม่ไกลจนไปกลับไม่ทันมืด
function spot(g) {
  const m = g.m, b = g.base >= 0 ? m.builds[m.ward.includes(g.base) ? m.hosp : g.base] : null, S = g.ps.filter(p => g.on(p) && p.y < m.town), c = b ? { x: b.x + b.w / 2, y: b.y > 100 ? b.y - 2 : b.y + b.h + 2 } : S[0] || m.start;
  for (let i = 0; i < 160; i++) { const a = g.rnd() * 6.283, r = NEAR + g.rnd() * (FAR - NEAR), x = Math.floor(c.x + Math.cos(a) * r) + .5, y = Math.floor(c.y + Math.sin(a) * r) + .5; if (x < 8 || y < 8 || x > m.W - 8 || y > m.town - 8 || !open(g, x, y) || S.some(p => hyp(p.x - x, p.y - y) < 14)) continue; if (BT.across(m, { x, y }, c.x, c.y) == null && g.way({ x, y }, c.x, c.y)) return [x, y]; } return null;
}
const items = g => { const k = [1.3, 1, .7][g.hard] * (g.crew > 4 ? 2 : g.crew > 2 ? 1.5 : 1); return LOAD[g.sup.n % LOAD.length].map(([i, n]) => g.mk(i, Math.max(1, Math.round(n * k)))); };
function land(g) {
  const s = g.sup, q = g.pile(s.x, s.y, items(g)); q.sup = q.keep = 1; s.n++; s.sm = SMOKE; g.emit({ k: 'sup', a: 'land', x: s.x, y: s.y });
  // ไม่ใช่เสียงดังครั้งเดียว ทุกตัวแหงนตามเครื่องมาตลอดทาง: ตัวที่ใกล้สุดเดินมาหา
  const L = g.z.filter(z => (z.st === 'idle' || z.st === 'inv') && !z.me && z.y < g.m.town && g.inside(z.x, z.y) < 0 && hyp(z.x - s.x, z.y - s.y) < HEAR).sort((a, b) => hyp(a.x - s.x, a.y - s.y) - hyp(b.x - s.x, b.y - s.y)).slice(0, COME); for (const z of L) { z.st = 'inv'; z.sx = z.tx = s.x; z.sy = z.ty = s.y; z.lure = 2; z.t = 0; }
}
function run(g, dt, ct) {
  const s = g.sup; if (s.sm > 0) s.sm = Math.max(0, s.sm - ct); if (s.fl > 0) { if ((s.fl -= dt) <= 0) { s.fl = 0; land(g); } return; }
  if (!s.hi && g.ck > s.at - EARLY) { s.hi = 1; if (g.ck < s.at) g.emit({ k: 'sup', a: 'soon' }); } if (g.ck < s.at) return; if (g.lit < .9 || !g.ps.some(p => g.on(p))) { s.at = next(g); s.hi = 0; return; }
  const at = spot(g); if (!at) { s.at += 60; return; } [s.x, s.y] = at; s.a = g.rnd() < .5 ? .25 : Math.PI - .25; s.fl = FLY; s.at = next(g); s.hi = 0; g.emit({ k: 'sup', a: 'fly', x: s.x, y: s.y });
}
const row = g => { const s = g.sup; return s.fl > 0 || s.sm > 0 ? [s.fl > 0 ? 1 : 0, s.x, s.y, s.a, s.sm > 0 ? 1 : 0] : 0; };
// หน้าเว็บ: รับแค่ว่ากำลังบินหรือมีควัน แล้วนับเวลาบินเอง
function take(g, r) { const s = g.sup || (g.sup = { fl: 0, sm: 0 }); if (!r) { s.fl = s.sm = 0; return; } if (r[0] && !(s.fl > 0)) s.fl = FLY; if (!r[0]) s.fl = 0; [, s.x, s.y, s.a, s.sm] = r; }
const glide = (g, dt) => { const s = g.sup; if (s.fl > 0) s.fl = Math.max(.01, s.fl - dt); };
const RELIEF = { FLY, DROP, LOAD, WEEK, HEAR, LEFT, slot, next, fresh, spot, run, row, take, glide }; if (N) module.exports = RELIEF; else root.RELIEF = RELIEF;
})(typeof window !== 'undefined' ? window : globalThis);
