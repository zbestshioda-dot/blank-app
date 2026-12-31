// ทุบกำแพงต่อห้อง (GDD 12): กำแพงข้างในหรือกำแพงร่วมกับบ้านติดกัน ทะลุแล้วสองหลังนับเป็นบ้านเดียว (ไฟ น้ำ ของในตู้ ป้ายที่พัก) · ไม่มี DOM
// เก็บใน g.gone เป็น ['#', x, y, บ้านที่เป็นหลัก] ใช้ทางเซฟกับทางส่งให้เพื่อนเดียวกับของที่ถูกแกะ · m.holes ช่องที่ทะลุ · m.jn บ้านที่ถูกรวม → บ้านหลัก
// ผนังที่ติดข้างนอกทุบไม่ได้ จึงไม่มีรูให้ใครเดินเข้าจากถนน · อุดคืนได้ด้วยผนังไม้หรือผนังเหล็ก
(root => {
const N = typeof module !== 'undefined', I = (N ? require('./items.js') : root.ITEMS).I;
const MAX = 24, LOUD = 24, BEAT = 1.1, OK = /^(row|wood|big|villa|kuti|up|shop|barber|food|store|garage)/, WOOD = ['maul', 'axe', 'crowbar', 'hammer'], STONE = ['maul'], cell = Math.floor;
// บ้านหลักของหลังนี้ (ยังไม่รวมชั้นบน)
const tip = (m, b) => { if (m.jn) for (let i = 0; i < 40 && m.jn[b] != null; i++) b = m.jn[b]; return b; };
const parts = (m, b) => m.jn ? m.builds.filter(q => tip(m, q.id) === tip(m, b)) : [m.builds[b]];
// อยู่ในบ้านหลังนี้ไหม รวมหลังที่ต่อกันแล้ว
const within = (m, b) => { const L = parts(m, b); return o => L.some(B => o.x >= B.x && o.x < B.x + B.w && o.y >= B.y && o.y < B.y + B.h); };
const wood = (m, x, y) => m.tint[y * m.W + x] === 7;
const held = (g, p, x, y) => { const L = wood(g.m, x, y) ? WOOD : STONE; return L.find(k => p.ws.some(w => w.k === k)) || L.find(k => p.inv.some(e => e.k === k)); };
const time = (g, p, x, y) => (wood(g.m, x, y) ? 9 : 15) * ({ hammer: 1.5, crowbar: 1.25 }[held(g, p, x, y)] || 1);
// ช่องกำแพงตรงหน้า: ต้องมีห้องทั้งสองฝั่ง และฝั่งหนึ่งเป็นที่ของเรา
function spot(g, p) {
  const m = g.m, W = m.W, X = cell(p.x), Y = cell(p.y), i = Math.abs(Math.cos(p.a)) > Math.abs(Math.sin(p.a)) ? Math.sign(Math.cos(p.a)) : 0, j = i ? 0 : Math.sign(Math.sin(p.a)), x = X + i, y = Y + j;
  if (m.solid[y * W + x] !== 1 || (i ? Math.abs(x + .5 - p.x) : Math.abs(y + .5 - p.y)) > 1.05) return null; const a = g.inside(p.x, p.y), b = g.inside(x + i + .5, y + j + .5); if (a < 0 || b < 0 || !OK.test(m.builds[a].t) || !OK.test(m.builds[b].t) || !g.ours(a) && !g.ours(b)) return null;
  const far = (y + j) * W + x + i; if (m.solid[far] === 1 || g.doorAt(x + i, y + j) || m.props.some(o => o.k === 'ladder' && o.x === x && o.y === y)) return null; return { x, y, a, b, no: m.solid[far] ? 'อีกฝั่งมีของตั้งขวางอยู่ ลองช่องข้างๆ' : '' };
}
const second = (g, p) => { const s = spot(g, p); return s && held(g, p, s.x, s.y) ? { c: 'breach', n: s.a === s.b ? 'ทุบกำแพง' : 'ทุบทะลุบ้านข้างๆ', o: s } : null; };
function start(g, p, s) { if (s.no) return g.no(s.no); if ((g.m.holes || []).length >= MAX) return g.no(`ทุบได้ทั้งเมือง ${MAX} ช่อง มากกว่านี้บ้านจะถล่ม`); p.act = { k: 'breach', t: 0, d: time(g, p, s.x, s.y), o: s, tick: 0 }; return 1; }
// เสียงทุบทุกจังหวะ
function beat(g, p, dt) { const c = p.act; if ((c.tick -= dt) > 0) return; c.tick = BEAT; g.noise(c.o.x + .5, c.o.y + .5, LOUD, 'p'); g.emit({ k: 'fort', a: 'hit', n: '', x: c.o.x + .5, y: c.o.y + .5 }); }
function done(g, p, s) {
  const m = g.m; if (m.solid[s.y * m.W + s.x] !== 1 || !held(g, p, s.x, s.y)) return; const A = g.root(s.a), B = g.root(s.b), keep = B === g.base || A !== g.base && !g.rests.includes(A) && g.rests.includes(B) ? B : A;
  open(g, s.x, s.y, keep); g.gain(p, wood(m, s.x, s.y) ? g.mk('plank', 2) : g.mk('iron')); g.emit({ k: 'torn', x: s.x, y: s.y }); g.emit({ k: 'fort', a: A === B ? 'hole' : 'join', n: A === B ? '' : m.builds[keep === A ? s.b : s.a].n });
}
// เปิดรู: ใช้ทั้งตอนทุบ ตอนโหลดเซฟ และตอนเพื่อนได้ข่าว
function open(g, x, y, keep) {
  const m = g.m, k = y * m.W + x; if (m.solid[k] !== 1) return 0; const side = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([i, j]) => g.inside(x + i + .5, y + j + .5)).filter(b => b >= 0); m.solid[k] = 0; (m.holes = m.holes || []).push([x, y]);
  for (const b of side) { const r = g.root(b), K = tip(m, keep); if (r !== K) { (m.jn = m.jn || {})[r] = K; if (g.base === r) g.base = K; g.rests = (g.rests || []).filter(q => q !== r); } }
  g.gone.push(['#', x, y, keep]); m.liftN = (m.liftN || 0) + 1; g.fields.clear(); g.gen++; return 1;
}
const WALL = { MAX, LOUD, tip, parts, within, spot, second, start, beat, done, open, time, held }; if (N) module.exports = WALL; else root.WALL = WALL;
})(typeof window !== 'undefined' ? window : globalThis);
