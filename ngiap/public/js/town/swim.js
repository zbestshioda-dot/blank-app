// ว่ายน้ำข้ามคลอง กับน้ำที่มีไฟรั่ว (GDD 15.1) · ไม่มี DOM
// p.sw = ว่ายต่อได้อีกกี่ช่อง (0 = อยู่บนบก) · ลงน้ำด้วยปุ่มเท่านั้น ไม่มีใครเดินตกคลอง · หมดแรงแล้วน้ำพาไปเกยฝั่ง เจ็บแต่ไม่จมหาย
(root => {
const N = typeof module !== 'undefined', WD = N ? require('./wound.js') : root.WOUND, FL = N ? require('./flood.js') : root.FLOOD, BT = N ? require('./boat.js') : root.BOAT, hyp = Math.hypot;
const MAX = 15, V = 1.5, LOW = 5, HURT = 25, TREAD = .15;
const sea = (m, x, y) => m.solid[Math.floor(y) * m.W + Math.floor(x)] === 5, light = p => p.w8 <= p.cap / 2;
// ช่องน้ำตรงหน้าที่ลงได้
function edge(g, p) { const { m } = g, C = Math.cos(p.a), S = Math.sin(p.a); let r = null, rd = 1.35; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const x = Math.floor(p.x) + i, y = Math.floor(p.y) + j; if (x < 1 || y < 1 || x >= m.W - 1 || y >= m.H - 1 || !sea(m, x, y)) continue; const dx = x + .5 - p.x, dy = y + .5 - p.y, d = hyp(dx, dy); if (dx * C + dy * S > d * .5 && d < rd && !g.piles.some(q => q.bike > 3 && hyp(q.x - x - .5, q.y - y - .5) < 1.2) && !(m.big && x >= m.big[0] && x < m.big[2] && y >= m.big[1] && y < m.big[3])) { rd = d; r = [x + .5, y + .5]; } } return r; }
const heavy = p => `ของหนักเกินไป ว่ายไม่ไหว แบกได้ไม่เกิน ${Math.floor(p.cap / 2)} กก.`;
function start(g, p) { if (!light(p)) return g.no(heavy(p)); if (p.leg > 2) return g.no('ขาเจ็บอยู่ ว่ายไม่ไหว'); p.act = { k: 'swim', t: 0, d: .8, o: null, tick: 0 }; return 1; }
function done(g, p) { const e = edge(g, p); if (!e || !light(p)) return; [p.x, p.y] = e; p.sw = MAX; p.wet = 100; p.torch = 0; p.open = null; p.charge = -1; if (p.drag) g.undrag(p); g.noise(p.x, p.y, 6, 'p'); g.emit({ k: 'swim', a: 'in' }); }
// พาขึ้นฝั่งที่ใกล้สุด
function ashore(g, p) { const b = BT.bankAt(g.m, p.x, p.y); p.sw = 0; if (b) [p.x, p.y] = b; return !!b; }
// หนึ่งก้าวในน้ำ: หน้าเว็บใช้ตัวเดียวกันเดาล่วงหน้า จึงคืนแค่ว่าเกิดอะไร คนเรียกเป็นคนบอก
function step(g, p, dt, i, go) {
  if (!(p.sw > 0)) return FL.wade(g, p, i, go), ''; if (p.bike) { p.sw = 0; return go(i), ''; }
  const x = p.x, y = p.y, was = p.sw; p.wd = V / 3 / Math.max(.4, p.slow || 1); g.swm = 1; go({ ...i, run: 0, sneak: 0, aim: null, hold: false }); g.swm = 0; p.wd = 0; if (p.mv !== 'still') p.mv = 'walk';
  if (!sea(g.m, p.x, p.y)) { if (g.free(p.x, p.y, .3)) { p.sw = 0; return 'out'; } return ''; }
  p.sw -= hyp(p.x - x, p.y - y) + dt * TREAD; if (p.sw <= 0) { p.sw = .01; return 'gone'; } return was > LOW && p.sw <= LOW ? 'low' : '';
}
// ฝั่งกติกาจริง
function tell(g, p, r) { p.wet = p.sw > 0 ? 100 : p.wet; if (!r) return; if (r === 'gone') { ashore(g, p); p.hp = Math.max(Math.min(p.hp, 5), p.hp - HURT); p.sta = 0; p.rest = 2; } g.emit({ k: 'swim', a: r }); }

// ---------- ไฟรั่ว ----------
// น้ำท่วมพื้นอาคารที่ยังมีไฟ: ก้าวแรกแค่ซ่าเตือน อยู่ต่อโดนช็อตทุก 1.2 วินาที · โดนทั้งเราและพวกมัน
const ZAP = 14, BUZZ = 3, GAP = 1.2;
const leak = (g, x, y) => { if (!(g.m.lv > 0) || !FL.deep(g, x, y)) return false; const b = g.inside(x, y); return b >= 0 && g.hot(b); };
function shock(g, dt) {
  if (!(g.m.lv > 0) || (g.zpT = (g.zpT || 0) - dt) > 0) return; g.zpT = .3; const o = g.p;
  for (const p of g.ps) { if (!g.on(p)) continue; if (p.bike || !leak(g, p.x, p.y)) { p.zp = 0; continue; } const f = !p.zp; p.zp = (p.zp || 0) + .3; if (!f && p.zp < GAP) continue; if (!f) p.zp = .01; g.p = p; p.slp = 0; p.act = null; p.charge = -1; p.hp -= f ? BUZZ : ZAP; if (!f && WD.luck(g, p.id + 7) < .4) WD.hurt(g, p, WD.pick(g, p, WD.LEGS), 3); g.emit({ k: 'zap', a: f ? 0 : 1 }); if (p.hp <= 0) g.fallen(p); }
  g.p = o; if ((g.zzT = (g.zzT || 0) - .3) > 0) return; g.zzT = GAP;
  for (const z of g.z) if (z.st !== 'dead' && leak(g, z.x, z.y)) { z.hp -= 30; z.stag = Math.max(z.stag, .9); z.hit = .18; if (z.hp <= 0) g.kill(z, 'trap'); }
}
const SWIM = { MAX, LOW, sea, light, edge, start, done, ashore, step, tell, leak, shock }; if (N) module.exports = SWIM; else root.SWIM = SWIM;
})(typeof window !== 'undefined' ? window : globalThis);
