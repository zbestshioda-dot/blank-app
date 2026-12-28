// หนึ่งโลก = หนึ่งกลุ่มเพื่อน · รับก้าวจากแต่ละคน เดินโลก 20 ครั้งต่อวินาที ส่งให้แต่ละคน 10 ครั้ง เฉพาะสิ่งที่เขาควรรู้
const { Game, WEAPON, adiff } = require('../public/js/sim.js'), { NUM, ST, PS, WK, pack } = require('../public/js/net.js');
const DT = .05, MAX = 8, CREW = 24, hyp = Math.hypot, r2 = v => Math.round(v * 100) / 100, r32 = v => Math.round(v * 32), num = (v, lo, hi) => typeof v === 'number' && Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : 0, rid = () => require('crypto').randomBytes(9).toString('base64url');
const HOLD = { mx: 0, my: 0, run: 0, sneak: 0, aim: null, hold: false, assist: .3 }, FAR = 24, CLOSE = 24, NOW = { downed: 1, dead: 1, win: 1, radio: 1, up: 1 }, OWN = { step: 1, swing: 1, push: 1 }, HUSH = { tired: 1, no: 1, get: 1, heal: 1, swap: 1 }, ALL = { radio: 1, alarm: 1, speaker: 1, win: 1, dead: 1, up: 1, downed: 1, helped: 1 };
class World {
  constructor(id, seed) { this.id = id; this.seats = []; this.n = 0; this.empty = 0; this.fresh(seed); }
  fresh(seed) { this.g = this.make(seed == null ? require('crypto').randomInt(4e9) : seed); this.g.ps = []; this.overAt = 0; for (const s of this.seats) this.sit(s); }
  make(seed) { return new Game(seed, 1); } static read(o) { return Game.unpack(o); }
  // เซฟและเปิดเซฟ: ทุกคนกลับมาที่เดิมด้วยกุญแจ (token) เดิม
  pack() { return { v: 1, id: this.id, at: Date.now(), g: this.g.pack(), seats: this.seats.map(s => ({ id: s.id, token: s.token })) }; }
  static unpack(o) { if (!o || o.v !== 1) throw new Error('เซฟอ่านไม่ได้'); const w = new this(o.id, 1); w.g = this.read(o.g); w.seats = o.seats.map(s => ({ ...s, send: null, ack: 0, q: [], inp: { ...HOLD }, told: new Set(), w: '', i: '', miss: 0, p: w.g.ps.find(p => p.id === s.id) })).filter(s => s.p); w.g.ps = w.seats.map(s => s.p); return w; }
  sit(s) { const p = this.g.newP(s.id); p.x += (s.id % 3) * .7 - .5; p.y -= s.id % 2 * .5; if (!this.g.free(p.x, p.y, .3)) { p.x = this.g.m.start.x; p.y = this.g.m.start.y; } p.tol = .3; p.away = s.send ? 0 : 1; s.p = p; s.inp = { ...HOLD }; s.q = []; s.ack = s.ack || 0; s.told = new Set(); s.w = s.i = ''; s.miss = 0; this.g.ps.push(p); }
  // เล่นพร้อมกัน 8 คน ทั้งโลกมีได้ 24 ตัวละคร · ไม่ลบของใครเพื่อให้คนใหม่เข้า
  // เข้าได้ไหม: 0 หรือรหัสที่ใช้ปิดสาย
  door() { return 0; }
  // คนใหม่ หรือคนเดิมที่หลุดแล้วกลับมา
  join(token, send) { let s = token && this.seats.find(q => q.token === token); if (!s) { if (this.seats.filter(q => q.send).length >= MAX) return null; if (this.seats.length >= CREW) return null; let id = 1; while (this.seats.some(q => q.id === id)) id++; s = { id, token: rid() }; this.seats.push(s); this.sit(s); } const old = s.send; s.send = send; if (old && old.close) old.close(4004); s.last = Date.now(); s.ack = 0; s.q = []; s.told = new Set(); s.w = s.i = ''; s.p.away = 0; this.overAt = 0; send({ hi: s.token, id: s.id }); this.g.ended(); return s; }
  leave(s, send) { if (s.send !== send) return; s.send = null; s.inp = { ...HOLD }; s.p.away = 1; s.p.act = null; s.p.charge = -1; for (const z of s.p.grabs) z.st = 'chase'; s.p.grabs = []; this.g.ended(); }
  // หลุดไป: ตัวละครหายทันที (ย่านแรกยืนต่อถ้ากำลังถูกไล่ ดู town.js)
  idle(s) { s.p.away = 1; } stay() { return 0; }
  say(s, m) {
    if (!m || typeof m !== 'object') return; s.last = Date.now(); if (s.p.away && s.send) s.p.away = 0; if (m.again) { if (this.g.over) { this.fresh(); for (const q of this.seats) q.send && q.send({ again: 1 }); } return; }
    if (!Number.isInteger(m.n) || !Array.isArray(m.i) || m.n <= s.ack) return; const f = m.i[3] | 0, u = { n: m.n, c: Array.isArray(m.c) ? m.c.slice(0, 4) : [], i: { mx: num(m.i[0], -100, 100) / 100, my: num(m.i[1], -100, 100) / 100, aim: m.i[2] == null ? null : num(m.i[2], -1000, 1000) / 100, run: f & 1, sneak: f >> 1 & 1, hold: !!(f & 4), assist: .3 } };
    s.q.push(u); if (s.q.length > 6) { const a = s.q.shift(); s.q[0].c = a.c.concat(s.q[0].c).slice(0, 4); }
  }
  act(s, k) {
    const g = this.g, p = g.p = s.p, v = Array.isArray(k) ? k[1] : null; if (Array.isArray(k)) k = k[0]; if (!g.on(p)) return;
    if (k === 'push') g.push(); else if (k === 'use') g.use(); else if (k === 'light') p.light ^= 1; else if (k === 'swap') g.nextWeapon(); else if (k === 'aid') g.bandage(); else if (k === 'tap') { p.a = num(v, -10, 10); g.assist = .3; g.swing(.25); }
    else if (k === 'throw' && Array.isArray(v)) { p.a = num(v[1], -10, 10); const n = g.fly.length; g.throwTo(num(v[0], 1, 11)); const f = g.fly[n]; if (f) Object.assign(g.ev[g.ev.length - 1], { x0: r2(f.x0), y0: r2(f.y0), x: r2(f.x), y: r2(f.y), d: r2(f.d) }); }
  }
  tick() {
    const g = this.g, live = this.seats.filter(s => s.send); if (!live.length && !this.stay()) { this.empty += DT; return; } this.empty = 0; const now = Date.now();
    if (!g.over) { const I = g.ps.map(p => { const s = this.seats.find(q => q.p === p); if (!s || !s.send) return HOLD; if (now - s.last > 5000) { this.idle(s); return HOLD; } const u = s.q.shift(); if (u) { s.inp = u.i; s.ack = u.n; s.miss = 0; for (const c of u.c) this.act(s, c); } else if (++s.miss > 6) s.inp = { ...HOLD }; return { ...s.inp }; }); g.stepAll(DT, I); }
    if (++this.n % 2 && !g.over) return; const ev = g.ev; g.ev = []; if (ev.some(e => NOW[e.k])) this.hot = 1; if (g.over) { if (this.overAt) return; this.overAt = 1; } const w = JSON.stringify(this.world()); for (const s of live) if (s.send) this.view(s, ev, w);
  }
  world() { const g = this.g; return { d: g.m.doors.map(d => (d.open ? 1 : 0) | (d.broken ? 2 : 0) | (d.lock ? 4 : 0) | (d.hp < d.max ? 8 : 0)), b: g.m.boxes.reduce((a, b, i) => a | (b.done ? 1 << i : 0), 0), s: g.spk.on > 0 ? 30 : 0, c: g.spk.cd > 0 && g.spk.on <= 0 ? 75 : 0, g: g.got, h: g.home, r: g.got ? null : [r2(g.m.radio.x), r2(g.m.radio.y)], f: g.t > g.rainAt && g.t < g.rainEnd ? 1 : 0, n: this.seats.filter(s => s.send).length }; }
  view(s, ev, w) {
    const g = this.g, p = s.p, all = p.st === 'dead' || p.st === 'safe', eye = all ? g.ps.find(q => g.on(q)) || p : p, sees = z => { const d = hyp(z.x - eye.x, z.y - eye.y); return d < FAR && g.los(eye.x, eye.y, z.x, z.y); };
    const m = { t: r2(g.t), n: s.ack, p: NUM.map(k => r2(+p[k] || 0)), s: PS.indexOf(p.st), z: '', o: [], e: [] }; if (all && eye !== p) { m.p[0] = r2(eye.x); m.p[1] = r2(eye.y); } if (p.act) m.a = [p.act.k, r2(p.act.t), p.act.d]; if (p.grabs.length) m.g = [p.grabs.length, r2(Math.max(...p.grabs.map(z => z.grab)))];
    this.mine(s, m); this.glob(s, m, w); const c = this.org(eye); if (c) m.c = c; const [cx, cy] = c || [0, 0];
    // ใกล้สุด 24 ตัวส่งทุกครั้ง ไกลกว่านั้นผลัดกันส่งทุก 5 ครั้ง · ตายหรือกำลังจับคนส่งทันที
    const L = []; for (const z of g.z) if (!(z.st === 'dead' && s.told.has(z.id)) && sees(z)) L.push([z.st === 'dead' || z.st === 'grab' ? -1 : hyp(z.x - eye.x, z.y - eye.y), z]); L.sort((a, b) => a[0] - b[0]);
    L.forEach(([d, z], k) => { if (d >= 0 && k >= CLOSE && (z.id + (this.n >> 1)) % 5) return; m.z += pack(z.id & 4095, z.x - cx, z.y - cy, z.a, ST.indexOf(z.st) | z.look << 3 | (z.down > 0 ? 64 : 0) | (z.hit > 0 ? 128 : 0), z.st === 'chase' ? 0 : z.aware); if (z.st === 'dead') s.told.add(z.id); });
    for (const q of g.ps) if (!(q === p || q.away || q.st === 'safe' || !sees(q))) m.o.push(this.row(q));
    for (const e of ev) this.pass(s, e, eye, m);
    if (g.over) { m.over = g.over; m.k = g.st; } s.send(m);
  }
  // ช่องที่ฉากอื่นเขียนทับ (server/town.js): ของในตัวเรา สภาพเมือง มุมเทียบพิกัด แถวของเพื่อน
  mine(s, m) { const i = JSON.stringify(s.p.ws.map(x => [WK.indexOf(x.k), x.hp])); if (i !== s.i) { s.i = i; m.i = JSON.parse(i); } }
  glob(s, m, w) { if (w !== s.w) { s.w = w; m.w = JSON.parse(w); } }
  org() { return null; } all(e) { return ALL[e.k]; } own(e) { return HUSH[e.k]; }
  row(q) { const r = [q.id, r32(q.x), r32(q.y), Math.round(adiff(q.a, 0) * 32), PS.indexOf(q.st) | (q.light ? 4 : 0) | (q.sneak ? 8 : 0) | (q.radio ? 16 : 0) | (q.swing > 0 ? 32 : 0) | (q.pushT > .1 ? 64 : 0) | (q.grabs.length ? 128 : 0) | WK.indexOf(q.ws[q.w].k) << 8 | (q.bit ? 1024 : 0)]; if (q.st === 'down') r.push(Math.ceil(q.dn)); return r; }
  // เหตุการณ์หนึ่งอย่างถึงใครบ้าง: ของตัวเอง ของทั้งเมือง หรือที่อยู่ใกล้พอจะได้ยิน
  pass(s, e, eye, m) {
    const g = this.g; { const me = e.pid === s.id; if (me && (OWN[e.k] || e.foot)) return; if (!me && !this.all(e)) { if (e.x == null) { const q = g.ps.find(q => q.id === e.pid); if (!q || this.own(e) || hyp(q.x - eye.x, q.y - eye.y) > 16) return; } else if (hyp(e.x - eye.x, e.y - eye.y) > (e.k === 'noise' ? Math.min(FAR, e.r + 9) : FAR)) return; } const o = {}; for (const k in e) o[k] = typeof e[k] === 'number' ? r2(e[k]) : e[k]; if (!me) { o.far = 1; if (o.src === 'p') o.src = 'pal'; if (e.x == null) { const q = g.ps.find(q => q.id === e.pid); if (q) { o.px = r2(q.x); o.py = r2(q.y); } } } m.e.push(o); }
  }
}
module.exports = { World, MAX, DT, HOLD, r2, r32, num };
