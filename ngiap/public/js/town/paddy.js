// ทุ่งนา (GDD 14.1): นา 6 แปลง ไถ ดำ วิดน้ำ รอ เกี่ยว แล้วตำเป็นข้าวสาร · ควายหนึ่งตัวจูงได้ ไถเร็ว ขวิดตัวที่เข้ามาใกล้ · ไม่มี DOM · วิธีวางอยู่ใน site.js
// ข้าวสูงบังตัวคน ย่องหรืออยู่นิ่งข้างในแล้วพวกมันเห็นยาก แต่ข้างในก็อาจมีตัวยืนอยู่ก่อน · เดินในนาช้ากว่าปกติ
(root => {
const N = typeof module !== 'undefined', ST = N ? require('./site.js') : root.SITE, { DAY } = N ? require('./items.js') : root.ITEMS, SK = () => N ? require('./skills.js') : root.SKILL, HN = () => N ? require('./hen.js') : root.HEN, FL = () => N ? require('./flood.js') : root.FLOOD, hyp = Math.hypot;
const RECT = [5, 215, 38, 252], S = 10, F = [[5, 229], [16, 229], [27, 229], [5, 240], [16, 240], [27, 240]];
const T = {
  woodna: ['##W###W####W#', '#bb.c#kk...h#', '#bb..#.....h#', '#....d......#', '#....#..tt..#', '######..tt..#', '#j..........#', '#........x..#', '##W##D###W#D#'],
  woodyu: ['####W####', '#xx..rr.#', '#.......#', '#.......#', '#h.....c#', '#h.....c#', '##D###D##'],
};
// ไม่มีของกินในตู้ (ของกินทั้งเมืองมีเพดาน) ข้าวอยู่ในนา
const LOOT = {
  'nahouse.k': { n: [1, 2], of: [['pot', 1.5], ['salt', 1.5], ['lighter', 1.5], ['bottle', 2], ['cloth', 1]] }, 'nahouse.h': { n: [0, 2], of: [['bottle', 2, 1, 2], ['batt', 1.5], ['herb', 1.5, 1, 2], ['cloth', 2]] }, 'nahouse.c': { n: [1, 2], of: [['cloth', 3, 1, 3], ['cargo', .6], ['plaid', .8], ['tape', 1]] }, 'nahouse.x': { n: [1, 2], of: [['seed', 3, 1, 2], ['rope', 2], ['bucket', 1]] },
  'yung.x': { n: [1, 2], of: [['seed', 3, 1, 3], ['rope', 2], ['bucket', 1.2], ['cloth', 1]] }, 'yung.r': { n: [1, 2], of: [['nail', 2, 4, 9], ['tape', 1.5], ['wire', 1], ['hammer', 1]] }, 'yung.h': { n: [1, 2], of: [['plank', 2, 1, 2], ['rope', 1.5], ['bottle', 1.5]] }, 'yung.c': { n: [1, 2], of: [['cloth', 2, 1, 2], ['tape', 1.5], ['tin', 1.5, 1, 2]] },
};
const STORY = { na: { n: 'บ้านนาตาผล', p: ['ลายมือตัวโตบนปฏิทิน: "สองแปลงสุกแล้ว ใครผ่านมาช่วยเกี่ยวที เคียวแขวนอยู่ในยุ้ง ตำที่ครกลานบ้านได้เลย ข้าวเปลือกเก็บไว้ทำพันธุ์ด้วย"', 'หน้าหลัง: "ไถแล้ววิดน้ำเข้า ค่อยดำ อย่าให้นาแห้ง ราวสี่วันก็ได้กิน ไอ้ทุยมันใจดี ให้ฟางมันหน่อยก็ไถให้ทั้งวัน"'] } };
// ไถมือ / ไถด้วยควาย ดำนา เกี่ยวด้วยเคียว มีด มือเปล่า วิดน้ำ ตำข้าว (วินาที) · GROW กี่วันสุก · WET น้ำอยู่ได้กี่วัน
const TIME = { hoe: 16, plow: 5, sow: 8, sick: 6, cut: 10, pull: 18, w: 6, krok: 3, rope: .8, feed: 1.4 }, GROW = 4, WET = 2.5, GET = 6, STRAW = 3, TALL = .7, HIDE = .4, BRUSH = .75, TIRED = 15, RAM = 1.5, CUT = ['knife', 'cleaver', 'machete', 'sword', 'axe'];

const build = (K, prev) => ({ pd: ST.grab(K, RECT, prev, n => {
  const { so, fl, prop, box, put, L } = K, late = k => L[k].slice(n[k]), cut = L.props.filter((p, i) => i < n.props && ['tree', 'palm'].includes(p.k) && p.x >= 5 && p.x <= 38 && p.y >= 215 && p.y <= 252); for (const p of cut) so(p.x, p.y, p.x, p.y, 0);
  fl(6, 225, 38, 228, 'dirt'); fl(20, 217, 21, 224, 'dirt'); fl(22, 224, 31, 224, 'dirt'); for (const [x, y] of F) fl(x, y, x + S - 1, y + S - 1, 'dirt'); fl(32, 216, 37, 221, 'water'); so(32, 216, 37, 221, 5);
  const b = put('woodna', 7, 216, { n: 'บ้านนาตาผล', loot: 'nahouse', story: 'na' }), y = put('woodyu', 22, 217, { n: 'ยุ้งข้าว', loot: 'yung' }); for (const q of [b, y]) q.cop = 1;
  for (const p of late('props')) so(p.x, p.y, p.x + p.w - 1, p.y + p.h - 1, p.v);
  prop('krok', 22, 225, 3, 1, 3); prop('whl', 33, 222, 3, 1, 3); prop('hay', 27, 225, 2, 2, 3); prop('hay', 30, 225, 2, 2, 3); prop('tether', 12, 227, 1, 1, 3); prop('palm', 5, 226, 1, 1, 4); prop('wedcar', 19, 251, 4, 2, 3, { c: '#d9d2c0', box: box('ท้ายรถผูกโบว์', 19, 251, 4, 2, 'car').id }); const crow = [[15, 239], [26, 239]]; for (const [X, Y] of crow) so(X, Y, X, Y, 3);
  return { b, cut, crow, f: F.map(([X, Y]) => ({ x: X + S / 2, y: Y + S / 2 })), all: [b, y].map(q => ({ x: q.x, y: q.y, w: q.w, h: q.h })), whl: { x: 34.5, y: 223.2 }, krok: { x: 23.5, y: 225.6 }, pen: { x: 14.2, y: 227.4 }, car: { x: 21, y: 250.6 } };
}) });
const land = g => { ST.land(g, g.m.pd, { x: 13.5, y: 222.5, s: 'na' }); g.m.fish.push({ x: 32.5, y: 221.5, n: 4 }); };

// ---------- ของกับคนข้างใน ----------
// w น้ำในนา 0–1 · p แปลง [0 ตอซัง 1 ไถแล้ว 2 มีข้าว, โตแล้ว 0–1] · b ควาย: by ใครจูง (-1 ผูกไว้) hu อิ่มแค่ไหน
const cow = (x = 14.2, y = 227.4) => ({ id: 'bf', k: 'buff', x, y, ox: x, oy: y, tx: x, ty: y, v: 0, w: 1, by: -1, hu: 60 }), fresh = () => ({ w: .5, p: [[2, 1], [0, 0], [2, .5], [0, 0], [2, 1], [0, 0]], b: cow() });
// ครั้งเดียวต่อเมือง · old = เมืองที่เริ่มก่อนมีทุ่งนา
function seed(g, s, old) {
  const c = g.m.pd, put = (b, L) => { g.arms[b.id] = (g.arms[b.id] || []).concat(L); }, B = l => g.m.boxes.find(b => b.b === c.id + 1 && b.loot === l); if (old) ST.clearOut(g, c); g.pd = fresh(); put(B('h'), [['sickle', 1]]); put(B('x'), [['straw', 2]]);
  const add = (x, y) => { x += .5; y += .5; return g.free(x, y, .3) && !(old && g.ps.some(p => hyp(p.x - x, p.y - y) < 10)) ? g.addZ(x, y) : null; };
  for (const [x, y] of [[8, 232], [12, 236], [19, 243], [23, 247], [17, 248], [30, 234], [10, 245], [33, 246], [14, 219], [18, 226], [26, 220], [21, 233]]) add(x, y);
}

// ---------- นา ----------
const at = (x, y) => F.findIndex(([X, Y]) => x >= X && x < X + S && y >= Y && y < Y + S), tall = (g, x, y) => { if (x > 37 || y < 229 || y >= 250 || x < 5) return 0; const i = at(x, y), f = i >= 0 && g.pd.p[i]; return f && f[0] > 1 && f[1] >= TALL ? 1 : 0; };
// ใช้ทั้งเซิร์ฟเวอร์และหน้าเว็บ จะได้เดาตรงกัน
const mud = (g, p) => p.x > 37 || p.y < 229 || p.y >= 250 || p.x < 5 || at(p.x, p.y) < 0 ? 1 : g.pd.w > .02 ? .72 : .88;
const hide = (g, p) => p.light || p.torch > 0 || p.bike || !tall(g, p.x, p.y) ? 1 : p.sneak || p.mv === 'still' ? HIDE : BRUSH;
const mine = (g, p) => g.pd.b.by === p.id && hyp(g.pd.b.x - p.x, g.pd.b.y - p.y) < 6, blade = (g, p) => g.has(p, 'sickle') ? 'sick' : CUT.some(k => g.has(p, k) || p.ws.some(w => w.k === k)) ? 'cut' : 'pull';
function field(g, p, i) {
  const [s, q] = g.pd.p[i]; if (!s) return { a: mine(g, p) ? 'plow' : 'hoe', n: mine(g, p) ? 'ไถนาด้วยควาย' : 'ขุดนาด้วยมือ' }; if (s < 2) return g.has(p, 'paddy') ? { a: 'sow', n: 'ดำนา' } : { n: 'ไถแล้ว รอดำ', w: 'ต้องมีข้าวเปลือกทำพันธุ์ 1 กำ' };
  return q >= 1 ? { a: blade(g, p), n: 'เกี่ยวข้าว' } : { n: `ข้าวโต ${Math.floor(q * 10) * 10}%`, w: g.pd.w > 0 ? 'ยังไม่สุก รอให้เหลืองทั้งแปลง' : 'นาแห้ง ข้าวไม่โต วิดน้ำเข้าที่ระหัดข้างสระ' };
}
const hungry = (g, p) => g.pd.b.hu <= 60 && g.has(p, 'straw'), rope = (g, p) => g.pd.b.by === p.id ? 'ผูกควายไว้ตรงนี้' : 'จูงควาย', bnear = (g, p) => hyp(g.pd.b.x - p.x, g.pd.b.y - p.y) < 2.7;
function near(g, p, add) {
  const c = g.m.pd, b = g.pd.b; if (bnear(g, p)) add('pd', b.x, b.y, hungry(g, p) ? 'ให้ฟางควาย' : rope(g, p), 2.7, { a: hungry(g, p) ? 'feed' : 'rope' }, b.by === p.id && !hungry(g, p) ? 1.6 : -.8); if (p.x > 40 || p.y < 214 || p.y > 252) return;
  add('pd', c.whl.x, c.whl.y, g.pd.w > .7 ? 'น้ำเต็มนาแล้ว' : 'วิดน้ำเข้านา', 1.8, { a: 'w' }, g.pd.w > .7 ? .5 : 0); add('pd', c.krok.x, c.krok.y, g.has(p, 'paddy') > 1 ? 'ตำข้าว' : 'ครกตำข้าว', 1.7, { a: 'krok' }, g.has(p, 'paddy') > 1 ? 0 : .5);
  const i = at(p.x, p.y); if (i >= 0) add('pd', c.f[i].x, c.f[i].y, field(g, p, i).n, 3, { a: 'f', i }, field(g, p, i).a ? 0 : 1);
}
// ปุ่มรอง: ตอนปุ่มหลักเป็นให้ฟาง
const second = (g, p) => bnear(g, p) && hungry(g, p) ? { c: 'pd', n: rope(g, p), o: { a: 'rope' } } : null;
function press(g, p, o) {
  const go = (a, d, k = 'pd', i = 0) => { p.act = { k, t: 0, d, o: { a, i }, tick: 0 }; return 1; }, b = g.pd.b, sk = 1 - SK().lv(p, 'farm') * .05; if (o.a === 'rope') return go('rope', TIME.rope, 'pdb'); if (o.a === 'feed') return go('feed', TIME.feed, 'pdb');
  if (o.a === 'w') return g.pd.w > .7 ? g.no('น้ำยังเต็มนาอยู่') : go('w', TIME.w); if (o.a === 'krok') return g.has(p, 'paddy') > 1 ? go('krok', TIME.krok, 'pdk') : g.no('ต้องมีข้าวเปลือก 2 กำ เกี่ยวได้จากในนา');
  const f = field(g, p, o.i); if (!f.a) return g.no(f.w); if (f.a === 'sow' && g.pd.w <= 0) return g.no('นาแห้ง วิดน้ำเข้าที่ระหัดข้างสระก่อน'); if (f.a === 'plow' && b.hu < TIRED) return g.no('ควายเหนื่อยแล้ว ให้ฟางมัน หรือผูกไว้ให้เล็มหญ้า'); return go(f.a, TIME[f.a] * sk, 'pd', o.i);
}
// เพื่อนอาจทำไปก่อนแล้ว จึงตรวจซ้ำตอนเสร็จ
function done(g, p, c) {
  const { a, i } = c.o, s = g.pd, b = s.b, q = s.p[i], say = (a, n = 0) => g.emit({ k: 'pd1', a, n }), learn = n => SK().learn(g, p, 'farm', n, 'pd');
  if (a === 'rope') { if (!bnear(g, p)) return; b.by = b.by === p.id ? -1 : p.id; halt(b); return say(b.by < 0 ? 'tie' : 'lead'); } if (a === 'feed') { if (!bnear(g, p) || !g.has(p, 'straw')) return; g.lose(p, 'straw'); b.hu = Math.min(100, b.hu + 45); return say('feed'); }
  if (a === 'w') { s.w = 1; g.noise(p.x, p.y, 8, 'p'); learn(.8); return say('w'); }
  if (a === 'krok') { if (!(g.has(p, 'paddy') > 1)) return; g.lose(p, 'paddy', 2); g.gain(p, g.mk('rice')); const k = g.m.pd.krok; g.noise(k.x, k.y, 13, 'p'); g.emit({ k: 'krok', x: k.x, y: k.y }); if (g.has(p, 'paddy') > 1) { p.act = { k: 'pdk', t: 0, d: TIME.krok, o: { a, i }, tick: 0 }; return; } return say('rice', g.has(p, 'rice')); }
  if (at(p.x, p.y) !== i || !q) return; if (a === 'hoe' || a === 'plow') { if (q[0]) return; if (a === 'plow') { if (!mine(g, p) || b.hu < TIRED) return; b.hu -= 12; } s.p[i] = [1, 0]; learn(1.2); return say('plow'); }
  if (a === 'sow') { if (q[0] !== 1 || !g.has(p, 'paddy')) return; g.lose(p, 'paddy'); s.p[i] = [2, 0]; learn(1.5); return say('sow'); }
  if (q[0] < 2 || q[1] < 1) return; s.p[i] = [0, 0]; const n = GET + (g.rnd() < SK().lv(p, 'farm') * .08 ? 2 : 0); g.gain(p, g.mk('paddy', n)); g.gain(p, g.mk('straw', STRAW)); g.noise(p.x, p.y, 5, 'p'); learn(2); say('reap', n);
}

// ---------- ควาย ----------
const halt = b => { b.ox = b.tx = b.x; b.oy = b.ty = b.y; b.v = 0; b.w = .3; }, walk = (b, x, y, v) => { b.ox = b.x; b.oy = b.y; b.tx = x; b.ty = y; b.v = v; };
function ram(g, b) {
  if (b.hu < TIRED) return; for (const z of g.z) { if (z.st === 'dead' || z.st === 'idle' || z.down > 0 || z.bf > g.t || Math.abs(z.x - b.x) > RAM || Math.abs(z.y - b.y) > RAM || hyp(z.x - b.x, z.y - b.y) > RAM) continue; const a = Math.atan2(z.y - b.y, z.x - b.x); z.bf = g.t + 5; z.kx = Math.cos(a) * 9; z.ky = Math.sin(a) * 9; z.kt = .3; z.stag = 1.4; z.down = 2.2; z.grab = 0; if (z.st === 'grab') z.st = 'chase'; for (const p of g.ps) if (p.grabs.includes(z)) { p.grabs = p.grabs.filter(q => q !== z); p.safe = Math.max(p.safe, 1); } b.hu = Math.max(0, b.hu - 5); g.noise(b.x, b.y, 9, 'p'); g.emit({ k: 'ram', x: b.x, y: b.y }); }
}
function run(g, dt, ct) {
  const s = g.pd, b = s.b; if (g.rain > .5) s.w = 1; else if (s.w > 0) s.w = Math.max(0, s.w - ct / (DAY * WET)); if (s.w > 0) for (const f of s.p) if (f[0] > 1 && f[1] < 1) f[1] = Math.min(1, f[1] + ct / (DAY * GROW) * FL().soil(g));
  if (b.by < 0) { if (b.hu < 60) b.hu = Math.min(60, b.hu + ct * 30 / DAY); return; } const p = g.ps.find(p => p.id === b.by); if (!p || p.away || p.st === 'dead' || hyp(p.x - b.x, p.y - b.y) > 16) { b.by = -1; halt(b); return; }
  b.hu = Math.max(0, b.hu - ct * 40 / DAY); ram(g, b); if (HN().glide(b, dt) || (b.w -= dt) > 0) return; b.w = .12; const l = hyp(p.x - b.x, p.y - b.y); if (p.bike || p.sw > 0 || p.act && l < 3.4 || l < 2.1 || g.inside(p.x, p.y) >= 0) { b.w = .3; return; }
  const w = g.way(b, p.x, p.y); if (!w) { b.w = .8; return; } const X = w[0] - b.x, Y = w[1] - b.y, q = hyp(X, Y) || 1, m = Math.min(q, 1.3, Math.max(.4, l - 1.8)), x = b.x + X / q * m, y = b.y + Y / q * m; if (g.inside(x, y) >= 0 || !g.free(x, y, .3)) { b.w = .5; return; } walk(b, x, y, l > 4.5 ? 3.6 : 2.6);
}
const r2 = v => Math.round(v * 100) / 100, out = b => [b.id, b.k, r2(b.ox), r2(b.oy), r2(b.tx), r2(b.ty), b.v, b.by, Math.ceil(b.hu / 20) * 20], row = g => [g.pd.w > 0 ? Math.ceil(g.pd.w * 5) / 5 : 0, g.pd.p.map(([s, q]) => [s, q >= 1 ? 1 : Math.floor(q * 20) / 20])];
// หน้าเว็บ: รับแถว แล้วเดินต่อเอง
function take(g, r) { if (r) { g.pd.w = r[0]; g.pd.p = r[1]; } } function takeB(g, [, , x, y, tx, ty, v, by, hu]) { const b = g.pd.b; if (hyp(b.x - x, b.y - y) > 1.6) { b.x = x; b.y = y; } Object.assign(b, { tx, ty, v, by, hu }); }
const PADDY = { T, LOOT, STORY, RECT, F, S, TIME, GROW, WET, GET, TALL, build, land, fresh, seed, at, tall, mud, hide, field, near, second, press, done, run, out, row, take, takeB }; if (N) module.exports = PADDY; else root.PADDY = PADDY;
})(typeof window !== 'undefined' ? window : globalThis);
