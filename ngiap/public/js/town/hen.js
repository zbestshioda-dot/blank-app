// ไก่ (GDD 10): ไก่หลงในเมืองอยู่ใน g.birds · เล้า = แถวใน g.things ที่ k: 'coop' · ไม่มี DOM
// ไก่หลงเดินเป็นเส้นตรงจาก (ox, oy) ไป (tx, ty) ด้วยความเร็ว v เซิร์ฟเวอร์ส่งเฉพาะตอนเปลี่ยนที่หมาย หน้าเว็บเดินต่อเอง · ti = เหนื่อยแค่ไหน
// เล้า: h ตัวเมีย c ตัวผู้ ck ลูกเจี๊ยบ fd อาหาร wa น้ำ (0–100) eg ไข่ lay ใกล้ออกไข่แค่ไหน br 0–1 กกไข่ 1–2 ลูกเจี๊ยบโต
(root => {
const N = typeof module !== 'undefined', { DAY, I } = N ? require('./items.js') : root.ITEMS, SK = N ? require('./skills.js') : root.SKILL, FM = N ? require('./farm.js') : root.FARM, hyp = Math.hypot;
const AT = [[90, 104, 'hen'], [24, 60, 'hen'], [20, 112, 'hen'], [204, 56, 'cock'], [208, 56, 'hen'], [236, 40, 'hen'], [204, 118, 'hen'], [236, 108, 'cock'], [66, 236, 'hen'], [140, 232, 'cock']];
const ROOM = 6, LOW = 40, TIME = { eggs: 1.5, pen: 1, feed: 2, drink: 2, unpen: 1.5, catch: .6 }, live = k => k === 'hen' || k === 'cock', fresh = () => ({ h: 0, c: 0, ck: 0, fd: 0, wa: 0, eg: 0, lay: 0, br: 0, cw: 0 });
// ของที่ไก่กิน: ของเน่าก่อน แล้วของที่คนอิ่มน้อยสุด · อิ่มไปเท่าไร
const FEED = [['veg', 35], ['rice', 100], ['yam', 50], ['banana', 35]];

// ---------- ไก่หลง ----------
const open = (g, x, y) => g.free(x, y, .3) && g.inside(x, y) < 0;
function put(g, k, x, y) { let at = null; for (let r = 0; r < 7 && !at; r += .5) for (let i = 0; i < 12 && !at; i++) { const X = x + Math.cos(i * .524) * r, Y = y + Math.sin(i * .524) * r; if (open(g, X, Y)) at = [X, Y]; } if (!at) return null; const b = { id: g.tid++, k, x: at[0], y: at[1], ox: at[0], oy: at[1], tx: at[0], ty: at[1], hx: at[0], hy: at[1], v: 0, w: 2, ti: 0 }; g.birds.push(b); return b; }
function spawn(g) { g.flock = 1; for (const [x, y, k] of AT) put(g, k, x, y); }
const go = (b, x, y, v) => { b.ox = b.x; b.oy = b.y; b.tx = x; b.ty = y; b.v = v; };
const glide = (b, dt) => { const dx = b.tx - b.x, dy = b.ty - b.y, d = hyp(dx, dy); if (d < .02 || !b.v) return 0; const s = Math.min(d, b.v * dt); b.x += dx / d * s; b.y += dy / d * s; b.a = Math.atan2(dy, dx); return d - s > .02; };
const SCARE = { still: 1.2, sneak: .5, walk: 3.4, run: 5.5, cart: 4.5, bike: 4.5, drive: 9 };
const cluck = (g, x, y, r) => { g.noise(x, y, r, 'hen'); g.ev[g.ev.length - 1].mute = 1; g.emit({ k: 'cluck', x, y }); };
function flee(g, b, ex, ey) { const a = Math.atan2(b.y - ey, b.x - ex); for (let i = 0; i < 14; i++) { const q = a + (g.rnd() - .5) * (.5 + i * .4), d = 5 - i * .22, x = b.x + Math.cos(q) * d, y = b.y + Math.sin(q) * d; if (open(g, x, y) && g.clear(b.x, b.y, x, y)) { b.ti += 1; b.w = b.ti > 2 ? 1.8 : .15; go(b, x, y, b.ti > 2 ? 2.6 : 4.4); b.hx = x; b.hy = y; cluck(g, b.x, b.y, 8); return 1; } } return 0; }
function run(g, dt, ct) {
  const S = g.ps.filter(p => g.on(p)), Z = g.z;
  for (const b of g.birds) {
    let near = 1e9; for (const p of S) near = Math.min(near, hyp(p.x - b.x, p.y - b.y)); if (near > 48) continue; if (S.some(p => p.act && p.act.k === 'catch' && p.act.o === b)) continue;
    b.ti = Math.max(0, b.ti - dt / 9); if (glide(b, dt)) continue; if ((b.w -= dt) > 0 && b.ti > 2) continue;
    let e = null, ed = 99; for (const p of S) { const d = hyp(p.x - b.x, p.y - b.y); if (!p.slp && d < (p.sneak ? SCARE.sneak : SCARE[p.mv] || 3.4) && d < ed) { e = p; ed = d; } } for (const z of Z) if (z.st !== 'dead' && Math.abs(z.x - b.x) < 2.6 && Math.abs(z.y - b.y) < 2.6) { const d = hyp(z.x - b.x, z.y - b.y); if (d < ed) { e = z; ed = d; } }
    if (e) { flee(g, b, e.x, e.y); continue; } if (b.w > 0) continue; b.w = 2 + g.rnd() * 6; if (g.lit < .3) continue; const a = g.rnd() * 6.28, d = .6 + g.rnd() * 2.4, x = b.hx + Math.cos(a) * d, y = b.hy + Math.sin(a) * d; if (open(g, x, y) && g.clear(b.x, b.y, x, y)) go(b, x, y, .8);
  }
  // ไก่ที่อุ้มอยู่ร้องเป็นพักๆ
  for (const p of S) if (!p.slp && (p.hn = (p.hn ?? 9) - dt) <= 0) { p.hn = 10 + g.rnd() * 8; if (p.inv.some(e => live(e.k))) { const o = g.p; g.p = p; cluck(g, p.x, p.y, 7); g.p = o; } }
  void ct;
}
// วันใหม่: ไก่จากบ้านนอกเมืองเดินเข้ามาทีละตัว เมื่อเหลือน้อย
function dawn(g) { if (g.birds.length >= 4 || g.rnd() > .4) return; const L = AT.filter(([x, y]) => g.ps.every(p => hyp(p.x - x, p.y - y) > 40)); if (L.length) { const [x, y, k] = L[Math.floor(g.rnd() * L.length)]; put(g, k, x, y); } }
// ไก่เป็นๆ ในกองของที่ทิ้งหรือในตัวคนตาย: เดินออกไปเอง
function loose(g, x, y, L) { return L.filter(e => { if (!live(e.k)) return true; for (let i = 0; i < e.n; i++) put(g, e.k, x, y); return false; }); }
function caught(g, p, b) { if (!g.birds.includes(b)) return; if (hyp(b.x - p.x, b.y - p.y) > 1.7 || g.rnd() > (p.sneak ? .97 : b.ti > 2 ? .9 : .5)) { flee(g, b, p.x, p.y); return g.no('หลุดมือไปแล้ว ย่องเข้าไปหามันจะไม่ตื่น'); } g.birds = g.birds.filter(q => q !== b); g.gain(p, g.mk(b.k)); cluck(g, p.x, p.y, 6); g.emit({ k: 'coop', a: 'got', n: I[b.k].n }); }

// ---------- เล้า ----------
const size = o => o.h + o.c, held = (g, p) => p.inv.find(e => live(e.k)), feed = (g, p) => { const bad = p.inv.find(e => I[e.k].g === 'food' && !['egg', 'meat', 'chick', 'begg', 'omel'].includes(e.k) && g.rot(e) > 1); if (bad) return [bad, 40]; for (const [k, v] of FEED) { const e = p.inv.find(e => e.k === k && g.rot(e) < 2); if (e) return [e, v]; } return null; };
function need(g, p, o) {
  if (o.eg > 0) return { a: 'eggs', n: `เก็บไข่ ${o.eg} ฟอง` }; const b = held(g, p), n = size(o); if (b && n + o.ck < ROOM) return { a: 'pen', n: `ปล่อย${I[b.k].n}เข้าเล้า` }; if (!n && !o.ck) return { n: 'เล้ายังว่าง', w: 'จับไก่ในเมืองมาปล่อยในเล้า ย่องเข้าไปหามันจะไม่ตื่น' };
  const f = feed(g, p); if (f && o.fd <= 60) return { a: 'feed', n: 'ให้ไก่กิน' + (f[1] === 40 ? 'ของเน่า' : I[f[0].k].n) }; if (o.wa <= 60 && FM.src(g, p)) return { a: 'drink', n: 'เติมน้ำให้ไก่' };
  if (o.fd <= 0) return { n: 'ไก่หิว', w: 'ให้ข้าวสาร ผัก มันเทศ กล้วย หรือของเน่าก็กินได้' }; if (o.wa <= 0) return { n: 'ไก่ไม่มีน้ำ', w: 'ตักน้ำคลองใส่ขวดมาเติม หรือวางถังรองน้ำฝนไว้ใกล้ๆ' }; return { n: `ไก่ ${n} ตัว` + (o.ck ? ` ลูกเจี๊ยบ ${o.ck}` : o.br > 0 ? ' กำลังกกไข่' : ''), w: 'อิ่มและมีน้ำ พรุ่งนี้มาเก็บไข่' };
}
function start(g, p, o) { const q = need(g, p, o); if (!q.a) return g.no(q.w); p.act = { k: q.a === 'drink' ? 'hwater' : q.a, t: 0, d: TIME[q.a], o, tick: 0 }; return 1; }
// ปุ่มรอง: จับไก่ออก (ตัวผู้ก่อน) หรือเก็บเล้าที่ว่าง
function second(g, p, o) { return size(o) ? { c: 'unpen', n: o.c ? 'จับไก่ตัวผู้ออก' : 'จับไก่ตัวเมียออก', o } : o.eg || o.ck ? null : { c: 'pick', n: 'เก็บเล้าไก่', o }; }
function done(g, p, c) {
  const o = c.o, say = (a, n = '') => g.emit({ k: 'coop', a, n }); if (c.k === 'catch') return caught(g, p, o); if (!g.things.includes(o)) return;
  if (c.k === 'eggs') { if (!o.eg) return; const n = o.eg + (g.rnd() < SK.lv(p, 'farm') * .04 ? 1 : 0); o.eg = 0; g.gain(p, g.mk('egg', n)); return say('eggs', n); }
  if (c.k === 'pen') { const e = held(g, p); if (!e || size(o) + o.ck >= ROOM) return; if (e.k === 'hen') o.h++; else o.c++; g.lose(p, e.k); cluck(g, o.x, o.y, 5); return say('pen', I[e.k].n); }
  if (c.k === 'feed') { const f = feed(g, p); if (!f) return; if (--f[0].n <= 0) p.inv.splice(p.inv.indexOf(f[0]), 1); g.tidy(p); o.fd = Math.min(100, o.fd + f[1]); return say('feed'); }
  if (c.k === 'hwater') { const s = FM.src(g, p); if (!s) return; FM.draw(g, p, s); o.wa = 100; return say('water'); }
  if (c.k === 'unpen') { if (!size(o)) return; const k = o.c ? 'cock' : 'hen'; if (o.c) o.c--; else o.h--; if (!(o.c && o.h) && o.br < 1) o.br = 0; g.gain(p, g.mk(k)); cluck(g, o.x, o.y, 5); return say('got', I[k].n); }
}
// ทุกก้าว: มีกินมีน้ำจึงออกไข่และกกไข่ หมดแล้วหยุดรอ ไม่ตาย · ผู้ติดเชื้อถึงเล้าแล้วไก่หาย
function grow(g, o, dt, ct) {
  const n = size(o); if (g.rain > .5) o.wa = 100; if (!n && !o.ck) return; const eat = (n + o.ck * .4) / 3, ok = o.fd > 0 && o.wa > 0; o.fd = Math.max(0, o.fd - ct * 50 / DAY * eat); if (!(g.rain > .5)) o.wa = Math.max(0, o.wa - ct * 60 / DAY * eat);
  if (ok) { const cap = Math.min(8, o.h * 2); o.lay = Math.min(1.5, o.lay + ct / DAY * o.h); if (o.lay >= 1 && o.eg < cap) { o.lay--; o.eg++; }
    if (o.br >= 1) { o.br += ct / (DAY * 3); if (o.br >= 2) { for (; o.ck > 0; o.ck--) if (g.rnd() < .65) o.h++; else o.c++; o.br = 0; g.emit({ k: 'chicks', a: 'up', x: o.x, y: o.y }); } } else if (o.h && o.c && n < ROOM) { o.br += ct / (DAY * 2.5); if (o.br >= 1) { o.br = 1; o.ck = Math.min(ROOM - n, 1 + Math.floor(g.rnd() * 2)); g.emit({ k: 'chicks', a: 'hatch', n: o.ck, x: o.x, y: o.y }); } } else o.br = 0; }
  if (o.c && g.ck % DAY > 2780 && o.cw !== g.day) { o.cw = g.day; g.noise(o.x, o.y, 22, 'hen'); g.ev[g.ev.length - 1].mute = 1; g.emit({ k: 'crow', x: o.x, y: o.y }); }
  if (g.lit > .5 && g.rnd() < dt / 22) cluck(g, o.x, o.y, 4);
  if (n && o.cd <= 0) for (const z of g.z) if (z.st !== 'dead' && z.down <= 0 && Math.abs(z.x - o.x) < 1 && Math.abs(z.y - o.y) < 1) { o.cd = 8; if (o.h > o.c) o.h--; else o.c--; cluck(g, o.x, o.y, 12); g.emit({ k: 'lost', x: o.x, y: o.y }); break; }
}
const row = o => [o.h, o.c, o.ck, o.fd > 0 ? Math.ceil(o.fd / 20) * 20 : 0, o.wa > 0 ? Math.ceil(o.wa / 20) * 20 : 0, o.eg, o.br >= 1 ? 1 : o.br > 0 ? .5 : 0], read = a => ({ h: a[0], c: a[1], ck: a[2], fd: a[3], wa: a[4], eg: a[5], br: a[6] });
const r2 = v => Math.round(v * 100) / 100, out = b => [b.id, b.k, r2(b.ox), r2(b.oy), r2(b.tx), r2(b.ty), b.v];
const HEN = { AT, ROOM, TIME, LOW, live, fresh, spawn, put, run, dawn, glide, loose, held, feed, size, need, start, second, done, grow, row, read, out }; if (N) module.exports = HEN; else root.HEN = HEN;
})(typeof window !== 'undefined' ? window : globalThis);
