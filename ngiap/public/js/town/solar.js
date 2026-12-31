// แผงโซลาร์กับแบตเตอรี่ (GDD 12.3): แถวใน g.things ที่ k: 'sun' · เงียบสนิท แต่ไฟน้อย · ไม่มี DOM
// n ไฟในแบต (หน่วย-ชั่วโมง) · on สวิตช์ · b ต่อเข้าอาคารไหน (-1 ยังไม่ต่อ) · cl มีแบตเตอรี่รถใส่อยู่ · dn แบตหมด รอชาร์จก่อนจ่ายใหม่
// แผงเดียวพอหลอดไฟกับวิทยุ สองแผงตู้เย็นถึงจะเย็น · ศาลากับโรงพยาบาลกินไฟมากกว่านี้ ต้องใช้เครื่องปั่นไฟ
(root => {
const N = typeof module !== 'undefined', WL = N ? require('./wall.js') : root.WALL, { DAY } = N ? require('./items.js') : root.ITEMS, EL = N ? require('./elec.js') : root.ELEC, FL = N ? require('./flood.js') : root.FLOOD, LF = N ? require('./life.js') : root.LIFE, hyp = Math.hypot, cl = (v, a, b) => v < a ? a : v > b ? b : v;
const CAP = 24, GIVE = 3, WET = 1, BACK = 4, HOUR = DAY / 24, WIRE = 2, SUNK = .4, KG = 12;
// ที่ที่มีแผงตั้งแต่แรก [x, y, มีแบตเตอรี่ติดมา, ไฟในแบต]
const AT = [[200, 52, 1, 9], [150, 162, 0, 0], [20, 54, 1, 4], [166, 326, 1, 12], [188, 300, 0, 0]];
const open = (g, x, y) => g.free(x, y, .45) && g.inside(x, y) < 0 && g.m.floor[Math.floor(y) * g.m.W + Math.floor(x)] !== 'road';
function spawn(g) { g.panes = 1; for (const [X, Y, c, n] of AT) { let at = null; for (let r = 0; r < 9 && !at; r++) for (let i = 0; i < 16 && !at; i++) { const x = Math.floor(X + Math.cos(i * .393) * r) + .5, y = Math.floor(Y + Math.sin(i * .393) * r) + .5; if (open(g, x, y) && !g.things.some(t => hyp(t.x - x, t.y - y) < 1) && !g.piles.some(q => q.bike && hyp(q.x - x, q.y - y) < 2.6)) at = [x, y]; } if (at) g.things.push({ id: g.tid++, k: 'sun', x: at[0], y: at[1], n, on: 1, cd: 0, left: 0, b: -1, cl: c, dn: 0 }); } }
const fresh = () => ({ n: 0, on: 1, b: -1, cl: 0, dn: 0 });
const big = (g, b) => b === g.hall || g.m.ward && g.m.ward.includes(b) || b === g.m.hosp;
const able = (g, t) => t.k === 'sun' && t.on && t.cl && !t.dn && t.b >= 0 && !(FL.deep(g, t.x, t.y) > SUNK);
// w = ของที่จะใช้กินกี่หน่วย: 1 หลอดไฟกับวิทยุ 3 ตู้เย็น
const live = (g, b, w = 1) => { if (b < 0) return false; let n = 0; for (const t of g.things) if (t.k === 'sun' && WL.tip(g.m, t.b) === b && able(g, t) && ++n > (w > 1 ? 1 : 0)) return true; return false; };
function house(g, t) { let r = null, d = EL.REACH; for (const b of g.m.builds) { if (big(g, b.id)) continue; const q = hyp(cl(t.x, b.x, b.x + b.w) - t.x, cl(t.y, b.y, b.y + b.h) - t.y) + (b.id === g.base ? -4 : 0); if (q < d) { d = q; r = b; } } return r && g.m.builds[g.root(r.id)]; }
const name = (g, b) => b.id === g.base ? 'ที่พัก' : b.n;
const need = (g, t) => { if (t.b < 0) { const b = house(g, t); return b ? { a: 'sunwire', n: 'ต่อสายเข้า' + name(g, b) } : { n: 'แผงโซลาร์' }; } return !t.cl ? { a: 'suncell', n: 'ใส่แบตเตอรี่รถ' } : { a: 'sunsw', n: t.on ? 'ปิดสวิตช์แผงโซลาร์' : 'เปิดสวิตช์แผงโซลาร์' }; };
const TIME = { sunwire: 6, suncell: 3, sunsw: .5 };
const lack = (g, p, a) => a === 'sunwire' && g.has(p, 'wire') < WIRE ? 'ต้องมีสายไฟ 2 เส้น' : a === 'suncell' && !g.has(p, 'cell') ? 'ต้องมีแบตเตอรี่รถ 1 ลูก อู่กับรถเสียน่าจะมี' : '';
function start(g, p, t) { const { a } = need(g, t); if (!a) return g.no('ยกไปวางใกล้อาคารที่อยากให้มีไฟ'); const w = lack(g, p, a); if (w) return g.no(w); p.act = { k: a, t: 0, d: TIME[a], o: t, tick: 0 }; return 1; }
const second = t => ({ c: 'pick', n: 'ยกแผงโซลาร์', o: t });
function done(g, p, c) {
  const t = c.o, say = (a, n = '') => g.emit({ k: 'sun', a, n }); if (!g.things.includes(t) || lack(g, p, c.k)) return;
  if (c.k === 'sunwire' && t.b < 0) { const b = house(g, t); if (!b) return; g.lose(p, 'wire', WIRE); t.b = b.id; g.gen++; return say('wire', name(g, b)); }
  if (c.k === 'suncell' && !t.cl) { g.lose(p, 'cell'); t.cl = 1; t.n = Math.max(t.n, 2); t.dn = 1; g.gen++; return say('cell'); }
  if (c.k === 'sunsw' && t.cl) { t.on ^= 1; g.gen++; return say(t.on ? 'on' : 'off'); }
}
// ตอนนี้แผงได้ไฟเท่าไร และอาคารกินเท่าไร
const gain = g => GIVE * g.lit * (g.rain > .5 ? WET / GIVE : 1);
function load(g, b, n) { let v = 0; const inB = WL.within(g.m, b); for (const t of g.things) if (t.k === 'light' && t.on && inB(t)) v++; for (const r of LF.radios(g.m)) if (WL.tip(g.m, r.b) === b && LF.airing(g, r)) v++; if (n > 1 && g.m.boxes.some(o => o.loot === 'f' && WL.tip(g.m, o.b) === b && o.x >= 0)) v += 3; return v; }
function run(g, dt, ct) {
  g.sunC = (g.sunC || 0) + ct; if ((g.sunT = (g.sunT || 0) - dt) > 0) return; g.sunT = 1; const h = g.sunC / HOUR; g.sunC = 0; const L = g.things.filter(t => t.k === 'sun' && t.cl); if (!L.length) return;
  const up = gain(g) * h, B = new Map(); for (const t of L) { if (!(FL.deep(g, t.x, t.y) > SUNK)) t.n = Math.min(CAP, t.n + up); if (t.dn && t.n >= BACK) { t.dn = 0; g.gen++; } if (able(g, t)) (B.get(t.b) || B.set(t.b, []).get(t.b)).push(t); }
  for (const [b, S] of B) { if (g.on1 || EL.live(g, b)) continue; const v = load(g, b, S.length) * h / S.length; for (const t of S) if ((t.n -= v) <= 0) { t.n = 0; t.dn = 1; g.gen++; g.emit({ k: 'dim', x: t.x, y: t.y }); } }
}
const row = t => [t.b, t.cl, t.dn], read = a => ({ b: a[0], cl: a[1], dn: a[2] });
const SOLAR = { AT, CAP, GIVE, TIME, KG, spawn, fresh, able, live, house, need, start, second, done, gain, load, run, row, read }; if (N) module.exports = SOLAR; else root.SOLAR = SOLAR;
})(typeof window !== 'undefined' ? window : globalThis);
