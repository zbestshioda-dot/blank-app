// หมาเพื่อนยาม (GDD 16.4): เมืองละตัว อยู่ใน g.dog · ให้กิน 2 มื้อแล้วตามเรา เตือนเมื่อมีตัวเข้ามาใน 15 ช่อง · ไม่มี DOM
// พวกมันไม่สนใจหมา หมาไม่ตาย หิวจัดก็แค่กลับไปที่เดิม · เดินเป็นเส้นตรง (ox, oy) → (tx, ty) แบบเดียวกับไก่ ส่งเฉพาะตอนเปลี่ยนที่หมาย
// tr 0 หมาจร 1 กินมื้อแรกแล้ว 2 เพื่อน · by ตามใคร · st 1 เฝ้าตรงนี้ · hu อิ่มแค่ไหน · ft pt เวลาที่กิน / ลูบครั้งล่าสุด
(root => {
const N = typeof module !== 'undefined', { DAY, I } = N ? require('./items.js') : root.ITEMS, HN = N ? require('./hen.js') : root.HEN, LF = N ? require('./life.js') : root.LIFE, hyp = Math.hypot;
const AT = [[207, 53], [99, 162], [127, 162]], SEE = 15, HEAR = 22, WAIT = 300, PET = 240, HUNGRY = 60, TIME = { dogfeed: 1.4, dogpet: 1.6, dogstay: .4 };
// ของที่หมากิน เรียงจากของที่คนเสียดายน้อยสุด · อิ่มไปเท่าไร
const FEED = [['fish', 45], ['meat', 60], ['dried', 45], ['egg', 30], ['can', 55], ['grill', 60], ['chick', 70], ['begg', 35], ['porridge', 45]];
const h = (n, s) => { let v = Math.imul(n * 8123 ^ s * 6151, 1274126177); v ^= v >>> 15; return (Math.imul(v, 2246822519) >>> 0) / 4294967296; }, open = (g, x, y) => g.free(x, y, .3) && g.m.floor[Math.floor(y) * g.m.W + Math.floor(x)] !== 'water';
function seed(g, s) { const [X, Y] = AT[Math.floor(h(5, s) * AT.length)]; let at = [X, Y]; out: for (let r = 0; r < 9; r += .5) for (let i = 0; i < 12; i++) { const x = X + Math.cos(i * .524) * r, y = Y + Math.sin(i * .524) * r; if (open(g, x, y) && g.inside(x, y) < 0) { at = [x, y]; break out; } } g.dog = { id: 'd', k: 'dog', x: at[0], y: at[1], ox: at[0], oy: at[1], tx: at[0], ty: at[1], hx: at[0], hy: at[1], v: 0, w: 2, tr: 0, by: -1, st: 0, hu: 50, ft: -1e9, pt: -1e9 }; }
const go = (d, x, y, v) => { d.ox = d.x; d.oy = d.y; d.tx = x; d.ty = y; d.v = v; }, up = (g, o) => o.y >= g.m.town, wait = (g, d) => g.ck - d.ft < WAIT, bored = (g, d) => g.ck - d.pt < PET;
const jump = (g, d, x, y) => { d.x = d.ox = d.tx = x; d.y = d.oy = d.ty = y; d.v = 0; };
const R = d => h(d.rs = (d.rs || 0) + 1, 77);   // สุ่มของตัวเอง ไม่ขยับการสุ่มของเมือง
const boss = (g, d) => g.ps.find(p => p.id === d.by && !p.away && p.st !== 'dead');
// ตามไม่ทันหรือคนละฝั่งน้ำ: โผล่มาใกล้ๆ ตอนไม่มีใครเห็น
function near(g, d, p) { for (let i = 0; i < 24; i++) { const a = R(d) * 6.28, r = 10 + R(d) * 4, x = p.x + Math.cos(a) * r, y = p.y + Math.sin(a) * r; if (open(g, x, y) && g.inside(x, y) < 0 && g.ps.every(q => q.away || hyp(q.x - x, q.y - y) > 9) && g.way({ x, y }, p.x, p.y)) { jump(g, d, x, y); return 1; } } return 0; }
function run(g, dt, ct) {
  const d = g.dog; if (!d) return; const S = g.ps.filter(p => g.on(p)), o0 = g.p; if (d.tr > 1) { const u = d.hu; d.hu = Math.max(0, d.hu - ct * 40 / DAY); if (u > 25 && d.hu <= 25) tell(g, d, 'hungry'); if (!d.hu) { tell(g, d, 'left'); d.tr = 1; d.by = -1; d.st = 0; d.hu = 20; d.ft = -1e9; } }
  g.p = o0; if (!S.some(p => hyp(p.x - d.x, p.y - d.y) < 50) && !(d.tr > 1 && !d.st)) { if (d.tr < 2 && hyp(d.x - d.hx, d.y - d.hy) > 6) jump(g, d, d.hx, d.hy); return; }
  sense(g, d, S, dt); if (HN.glide(d, dt)) return; if ((d.w -= dt) > 0) return; const p = d.tr > 1 && !d.st && boss(g, d);
  if (p) {
    d.w = .12; if (p.bike && g.boat(p) || p.sw > 0 || up(g, p) !== up(g, d)) { d.w = 1; if (up(g, p) === up(g, d) || S.some(q => hyp(q.x - d.x, q.y - d.y) < 14)) return; if (!p.bike && !(p.sw > 0) && !up(g, p)) near(g, d, p); return; }
    const l = hyp(p.x - d.x, p.y - d.y), rest = p.slp || p.mv === 'still'; if (l < (rest ? 2.2 : 1.7)) { d.w = .3; return; } if (l > 24) { d.w = 1; if (!S.some(q => hyp(q.x - d.x, q.y - d.y) < 14) && near(g, d, p)) return; }
    const w = g.way(d, p.x, p.y); if (!w) { d.w = .8; if (l > 9 && !S.some(q => hyp(q.x - d.x, q.y - d.y) < 9)) near(g, d, p); return; }
    const X = w[0] - d.x, Y = w[1] - d.y, q = hyp(X, Y) || 1, s = Math.min(q, 1.4, Math.max(.4, l - 1.5)); go(d, d.x + X / q * s, d.y + Y / q * s, l > 6 ? 6 : l > 3 ? 4.4 : 3); return;
  }
  if (d.st) { d.w = .6; return; } d.w = 2 + R(d) * 5; const a = R(d) * 6.28, r = .6 + R(d) * 2.4, x = d.hx + Math.cos(a) * r, y = d.hy + Math.sin(a) * r; if (open(g, x, y) && g.clear(d.x, d.y, x, y)) go(d, x, y, 1.1); else if (hyp(d.x - d.hx, d.y - d.hy) > 4) { const w = g.way(d, d.hx, d.hy); if (w) { go(d, w[0], w[1], 1.6); d.w = .1; } }
}
// ได้ยินหรือได้กลิ่นก่อนเรา: ขู่ครั้งเดียวต่อตัว ปลุกคนที่หลับอยู่
function sense(g, d, S, dt) {
  if (d.tr < 2 || (d.sn = (d.sn || 0) - dt) > 0) return; d.sn = .5; let z = null, zd = SEE; const nw = []; for (const o of g.z) if (o.st !== 'dead' && Math.abs(o.x - d.x) < SEE && Math.abs(o.y - d.y) < SEE) { const q = hyp(o.x - d.x, o.y - d.y); if (q >= SEE) continue; if (!(o.dg > g.t)) nw.push(o); if (q < zd && (!(o.dg > g.t) || o.st === 'chase')) { zd = q; z = o; } }
  const o0 = g.p; if (z) for (const p of S) if (p.slp && hyp(p.x - d.x, p.y - d.y) < SEE && (z.st === 'chase' || z.st === 'inv') && zd < 12) { p.slp = 0; g.p = p; g.emit({ k: 'dog', a: 'wake' }); } g.p = o0;
  if (!nw.length || !z || (d.wt = d.wt || 0) > g.t) return; for (const o of nw) o.dg = g.t + 90; d.wt = g.t + 7; for (const p of S) if (hyp(p.x - d.x, p.y - d.y) < HEAR) { g.p = p; g.emit({ k: 'dog', a: 'warn', x: z.x, y: z.y }); } g.p = o0;
}
function tell(g, d, a) { const o = g.p, L = g.ps.filter(p => g.on(p) && (p.id === d.by || hyp(p.x - d.x, p.y - d.y) < HEAR)); for (const p of L) { g.p = p; g.emit({ k: 'dog', a }); } g.p = o; }
const feed = (g, p) => { for (const [k, v] of FEED) { const e = p.inv.find(e => e.k === k); if (e) return [e, v]; } return null; };
function need(g, p, d) {
  const f = feed(g, p); if (d.tr < 2) return wait(g, d) ? { n: 'หมายังมองเราอยู่', w: 'มันเพิ่งกินไป รอสักพักค่อยให้อีกมื้อ' } : f ? { a: 'dogfeed', n: `ให้${I[f[0].k].n}หมา` } : { n: 'หมาจร', w: 'ผอมจนเห็นซี่โครง มันกินปลา เนื้อ ไข่ หรืออาหารกระป๋อง' };
  if (d.hu <= HUNGRY && f) return { a: 'dogfeed', n: `ให้${I[f[0].k].n}หมา` }; return bored(g, d) ? { a: 'dogstay', n: d.st ? 'เรียกหมาตามมา' : 'ให้หมาเฝ้าตรงนี้' } : { a: 'dogpet', n: 'ลูบหัวหมา' };
}
const second = (g, d) => d.tr > 1 && !bored(g, d) ? { c: 'dogstay', n: d.st ? 'เรียกหมาตามมา' : 'ให้หมาเฝ้าตรงนี้', o: d } : null;
function start(g, p, d) { const q = need(g, p, d); if (!q.a) return g.no(q.w); p.act = { k: q.a, t: 0, d: TIME[q.a], o: d, tick: 0 }; if (hyp(d.tx - d.x, d.ty - d.y) > .05) go(d, d.x, d.y, 0); d.w = 2; return 1; }
function done(g, p, c) {
  const d = g.dog, say = a => g.emit({ k: 'dog', a }); if (!d || hyp(d.x - p.x, d.y - p.y) > 2.6) return;
  if (c.k === 'dogfeed') { const f = feed(g, p); if (!f || d.tr < 2 && wait(g, d)) return; if (--f[0].n <= 0) p.inv.splice(p.inv.indexOf(f[0]), 1); if (I[f[0].k].back) g.gain(p, g.mk(I[f[0].k].back)); g.tidy(p); d.hu = Math.min(100, d.hu + f[1]); d.ft = g.ck; if (d.tr < 2 && ++d.tr > 1) { d.by = p.id; d.st = 0; d.hu = Math.max(80, d.hu); LF.feel(p, 15); return say('friend'); } return say(d.tr > 1 ? 'fed' : 'first'); }
  if (c.k === 'dogpet' && d.tr > 1) { d.pt = g.ck; LF.feel(p, 6); return say('pet'); }
  if (c.k === 'dogstay' && d.tr > 1) { d.st = d.st && d.by === p.id || !d.st ? d.st ^ 1 : 0; d.by = p.id; if (d.st) go(d, d.x, d.y, 0); return say(d.st ? 'stay' : 'come'); }
}
const r2 = v => Math.round(v * 100) / 100, out = (g, d) => [d.id, d.k, r2(d.ox), r2(d.oy), r2(d.tx), r2(d.ty), d.v, d.tr, d.st, Math.ceil(d.hu / 20) * 20, wait(g, d) ? 1 : 0, bored(g, d) ? 1 : 0];
// หน้าเว็บ: รับแถว แล้วเดินต่อเอง
function take(g, [id, k, x, y, tx, ty, v, tr, st, hu, w, b]) { const d = g.dog || (g.dog = { id, k, x, y }); if (hyp(d.x - x, d.y - y) > 1.6) { d.x = x; d.y = y; } Object.assign(d, { tx, ty, v, tr, st, hu, ft: w ? g.ck : -1e9, pt: b ? g.ck : -1e9 }); }
const DOG = { AT, SEE, WAIT, TIME, FEED, seed, run, need, second, start, done, out, take }; if (N) module.exports = DOG; else root.DOG = DOG;
})(typeof window !== 'undefined' ? window : globalThis);
