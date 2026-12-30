// โลกเดียวกับเพื่อน: หน้าเว็บเดาแค่การเดินของตัวเอง เรื่องอื่นเซิร์ฟเวอร์ตัดสิน · Net มีหน้าตาเหมือน Game ทุกอย่าง
// ก้าวละ 50 มิลลิวินาที · แถวข้อมูลต้องตรงกับ server/world.js
(root => {
const SIM = typeof module !== 'undefined' ? require('./sim.js') : root.SIM, DT = .05, BACK = .13, { adiff } = SIM;
const ST = ['idle', 'inv', 'chase', 'grab', 'dead', 'idle'], PS = ['', 'down', 'dead', 'safe'], WK = ['fist', 'broom', 'bat', 'cleaver'], NUM = ['x', 'y', 'hp', 'sta', 'rest', 'charge', 'cd', 'safe', 'wind', 'boost', 'w', 'bottle', 'aid', 'radio', 'bit', 'light', 'tired', 'stepT', 'dn', 'pushT', 'goal'];
// ผู้ติดเชื้อหนึ่งตัว = 9 ตัวอักษร: เลขตัว 2 · x 2 · y 2 · ทิศ 1 · สภาพ + ความสงสัย 2 (พอสำหรับ 4,096 ตัว ฉาก 128 ช่อง ฉากใหญ่กว่านี้ส่งเทียบกับผู้เล่น: m.c)
const AZ = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', IX = Object.fromEntries([...AZ].map((c, i) => [c, i])), two = v => AZ[v >> 6 & 63] + AZ[v & 63], TURN = Math.PI * 2;
const pack = (id, x, y, a, f, aw) => two(id) + two(Math.round(x * 32)) + two(Math.round(y * 32)) + AZ[Math.round((a % TURN + TURN) / TURN * 64) & 63] + two(f | Math.min(15, Math.round(aw * 15)) << 8);
const unpack = s => { const L = []; for (let i = 0; i + 9 <= s.length; i += 9) { const n = k => IX[s[i + k]] << 6 | IX[s[i + k + 1]], f = n(7); L.push([n(0), n(2) / 32, n(4) / 32, IX[s[i + 6]] / 64 * TURN, f & 255, (f >> 8) / 15]); } return L; };
const over = Base => class extends Base {
  constructor(url, done, WS = root.WebSocket, token = '') {
    super(1, 1); this.WK = WK; this.z = []; this.zm = new Map(); this.q = []; this.un = []; this.seq = 0; this.acc = 0; this.clock = null; this.err = [0, 0]; this.c = this.p; this.p = { ...this.c, grabs: [] }; this.old = [this.c.x, this.c.y]; this.key = {}; this.state = 'join'; this.bytes = 0; this.lagMax = 0;
    this.url = url; this.done = done; this.WS = WS; this.token = token; this.open();
  }
  open() { const w = this.ws = new this.WS(this.url + (this.token ? '&t=' + this.token : '')); w.onmessage = e => { this.bytes += e.data.length; this.got1(JSON.parse(e.data)); }; w.onclose = e => { if (this.shutdown) return; if (e.code === 4001 || e.code === 4002 || e.code === 4003 || e.code === 4004 || e.code === 4005 || e.code === 4006 || !this.token) { this.state = 'gone'; this.done && this.done(e.code); return; } this.state = 'lost'; if ((this.tries = (this.tries || 0) + 1) > 12) { this.state = 'gone'; this.done && this.done(4000); return; } setTimeout(() => this.open(), Math.min(3000, 400 * this.tries)); }; }
  close() { this.shutdown = 1; this.ws.close(); }
  send(o) { if (this.ws.readyState === 1) this.ws.send(JSON.stringify(o)); }

  got1(m) {
    if (m.hi) { this.token = m.hi; this.id = m.id; this.tries = 0; this.c.id = this.p.id = m.id; this.un = []; this.clock = null; this.state = 'on'; this.key = {}; if (this.done) { const f = this.done; this.done = c => f(c); f(0); } return; }
    if (m.again) { const p = this.c, id = this.id; Object.assign(p, this.newP(id)); this.m = root.MAP ? root.MAP.make() : require('./map.js').make(); this.p = { ...p, grabs: [] }; this.old = [p.x, p.y]; this.z = []; this.zm.clear(); this.un = []; this.over = ''; this.got = this.home = this.rung = 0; this.fly = []; this.gen++; this.fields.clear(); this.t = 0; this.clock = null; this.st = Object.fromEntries(Object.keys(this.st).map(k => [k, 0])); this.onAgain && this.onAgain(); return; }
    if (!m.p) return; this.t = m.t; if (this.clock === null || Math.abs(m.t - BACK - this.clock) > .5) this.clock = m.t - BACK; else this.clock += (m.t - BACK - this.clock) * .1;
    this.mine(m); if (m.w) this.world(m.w); if (m.k) this.st = m.k; this.zeds(m); this.pals(m);
    for (const e of m.e) { if (e.k === 'throw' && e.x != null) this.fly.push({ x0: e.x0, y0: e.y0, x: e.x, y: e.y, t: 0, d: e.d }); this.ev.push(e); }
    if (m.over) this.over = m.over;
  }
  // ตัวเรา: ค่าจริงจากเซิร์ฟเวอร์ แล้วเดินซ้ำก้าวที่ยังไม่ถึง
  mine(m) {
    const c = this.c, bx = c.x, by = c.y; NUM.forEach((k, i) => { c[k] = m.p[i]; }); c.st = PS[m.s]; if (m.i) c.ws = m.i.map(([k, hp]) => ({ k: WK[k], hp })); if (c.w >= c.ws.length) c.w = 0; c.act = m.a ? { k: m.a[0], t: m.a[1], d: m.a[2] } : null; c.grabs = Array.from({ length: m.g ? m.g[0] : 0 }, () => ({ grab: m.g[1] }));
    this.un = this.un.filter(u => u.n > m.n); this.hush = 1; const a = c.a, sw = c.swing; for (const u of this.un) this.run(u); if (!m.vv) c.a = a; c.swing = sw; this.hush = 0; const ex = bx - c.x, ey = by - c.y; if (Math.hypot(ex, ey) > 1.5) this.err = [0, 0]; else { this.err[0] += ex; this.err[1] += ey; } this.old[0] -= ex; this.old[1] -= ey; this.drift = Math.hypot(ex, ey);
  }
  // ผู้ติดเชื้อที่เห็น · m.c = มุมที่ใช้เทียบพิกัด (ฉากใหญ่กว่า 128 ช่อง)
  zeds(m) {
    const [cx, cy] = m.c || [0, 0]; for (const r of unpack(m.z)) { r[1] += cx; r[2] += cy; let z = this.zm.get(r[0]); const f = r[4]; if (!z) { z = { id: r[0], hp: 100, walk: r[0], see: 0, down: 0, hit: 0, aware: 0, look: f >> 3 & 7, q: [], x: r[1], y: r[2], a: r[3] }; this.zm.set(z.id, z); this.z.push(z); } z.st = ST[f & 7]; z.sub = (f & 7) === 5 ? 1 : 0; z.down = f & 64 ? 1 : 0; z.hit = f & 128 ? .1 : 0; z.aware = r[5]; if (m.t - z.seen > .2) z.soft = .5; z.seen = m.t; z.q.push([m.t, r[1], r[2], r[3]]); if (z.q.length > 5) z.q.shift(); }
    this.z = this.z.filter(z => { if (z.st === 'dead' || m.t - z.seen < (z.soft > 0 ? .75 : .45)) return true; this.zm.delete(z.id); return false; });
  }
  // เพื่อนที่เห็น
  pals(m) {
    const c = this.c, L = [c]; for (const r of m.o) { let q = this.ps.find(p => p !== c && p.id === r[0]); if (!q) { q = this.newP(r[0]); q.q = []; q.x = r[1] / 32; q.y = r[2] / 32; } q.q.push([m.t, r[1] / 32, r[2] / 32, r[3] / 32]); if (q.q.length > 5) q.q.shift(); const f = r[4]; q.st = PS[f & 3]; q.light = f >> 2 & 1; q.sneak = f >> 3 & 1; q.radio = f >> 4 & 1; if (f & 32 && !(q.swing > 0)) q.swing = .22; q.pushT = f & 64 ? .4 : 0; q.held = f >> 7 & 1; q.ws = [{ k: WK[f >> 8 & 3], hp: 1 }]; q.bit = f >> 10 & 1; q.dn = r[5] || 0; L.push(q); } this.ps = L;
  }
  world(w) { const g = this; w.d.forEach((v, i) => { const d = g.m.doors[i]; d.open = v & 1; d.broken = v >> 1 & 1; d.lock = v >> 2 & 1; d.hp = v & 8 ? 100 : 200; }); this.fields.clear(); this.gen++; g.m.boxes.forEach((b, i) => { b.done = w.b >> i & 1; }); g.spk.on = w.s; g.spk.cd = w.c; g.got = w.g; g.home = w.h; if (w.g) g.rung = 1; if (w.r) g.m.radio = { x: w.r[0], y: w.r[1] }; g.rainTo = w.f; g.crew = w.n; }

  // ---------- คำสั่ง: เข้าคิวไปกับก้าวถัดไป ----------
  cmd(k, v) { if (this.q.length < 4) this.q.push(v == null ? k : [k, v]); }
  use() { if (this.near() && !this.c.act) this.cmd('use'); } bandage() { this.cmd('aid'); } nextWeapon() { this.cmd('swap'); } torch() { this.c.light ^= 1; this.p.light = this.c.light; this.cmd('light'); }
  push() { if (this.c.pushT > 0 && !this.c.grabs.length) return; this.c.pushT = .4; this.cmd('push'); this.emit({ k: 'push' }); } tap(a) { this.cmd('tap', Math.round(a * 100) / 100); } throwTo(d) { this.cmd('throw', [Math.round(d * 10) / 10, Math.round(this.p.a * 100) / 100]); }
  noise(x, y, r, src, lure, foot) { if (foot && !this.hush) this.emit({ k: 'noise', x, y, r, src: 'p', foot }); return 0; } emit(e) { if (!this.hush) { e.pid = this.id; this.ev.push(e); } } actDone() { this.c.act = null; }
  swing(q) { const p = this.c, c = (4 + 5 * q) * (p.hc || 1); if (p.cd > 0 || p.grabs.length || p.drag || p.bike && !(p.pas > 1) || p.sta < c) return; p.sta -= c; p.rest = 1; p.cd = .34 + .2 * q; p.swing = .22; this.emit({ k: 'swing', q }); }
  run(u) { const keep = this.p, i = { mx: u.i[0] / 100, my: u.i[1] / 100, aim: u.i[2] == null ? null : u.i[2] / 100, run: u.i[3] & 1, sneak: u.i[3] >> 1 & 1, hold: !!(u.i[3] & 4), assist: .3 }; this.p = this.c; if (!this.c.st) this.pstep(DT, i); else if (this.c.st === 'down') this.crawl(DT, i); this.p = keep; }

  step(dt, i) {
    this.t += dt; if (this.clock !== null) this.clock += dt; this.acc += dt; this.last = i; const c = this.c, p = this.p;
    if (this.acc >= DT) { this.acc -= DT; if (this.acc > DT) this.acc = 0; const u = { n: ++this.seq, i: [Math.round(i.mx * 100), Math.round(i.my * 100), i.aim == null ? null : Math.round(i.aim * 100), (i.run ? 1 : 0) | (i.sneak ? 2 : 0) | (i.hold ? 4 : 0)] }; this.old = [c.x, c.y]; this.run(u); this.un.push(u); if (this.un.length > 60) this.un.shift(); const m = { n: u.n, i: u.i }; if (this.q.length) m.c = this.q.splice(0); this.send(m); }
    const k = this.acc / DT, f = Math.exp(-dt * 12); this.err[0] *= f; this.err[1] *= f; const a = p.a, w = p.walk, sw = p.swing; Object.assign(p, c); p.x = this.old[0] + (c.x - this.old[0]) * k + this.err[0]; p.y = this.old[1] + (c.y - this.old[1]) * k + this.err[1]; if (i.aim != null) p.a = i.aim; this.assist = i.assist;
    for (const z of this.z) this.glide(z, dt); for (const q of this.ps) if (q !== c) { this.glide(q, dt); if (q.swing > 0) q.swing -= dt; }
    this.rain += ((this.rainTo || 0) - this.rain) * Math.min(1, dt); if (this.spk.cd > 0) this.spk.cd = Math.max(0, this.spk.cd - dt); if (this.spk.on > 0) this.spk.on = Math.max(.01, this.spk.on - dt); for (const o of this.fly) o.t += dt; this.fly = this.fly.filter(o => o.t < o.d);
    for (const g of p.grabs) g.grab += dt;
  }
  glide(z, dt) { const q = z.q, t = this.clock; if (!q || !q.length) return;
    // ตัวที่ส่งมาห่างๆ: เดาต่อจากทิศเดิมแล้วค่อยๆ เข้าหา จะได้ไม่กระตุก
    if (z.soft > 0 && q.length > 1) { z.soft -= dt; const b = q[q.length - 1], a = q[q.length - 2], s = b[0] - a[0], u = z.st === 'dead' ? 0 : Math.max(0, Math.min(.45, t - b[0])) / s, e = Math.min(1, dt * 9), x = (b[1] + (b[1] - a[1]) * u - z.x) * e, y = (b[2] + (b[2] - a[2]) * u - z.y) * e; z.x += x; z.y += y; z.a += adiff(b[3], z.a) * e; const d = Math.hypot(x, y); if (d < 1) z.walk += d; z.mv = d > .001 ? 'walk' : 'still'; return; }
    let a = q[0], b = q[0]; for (let i = 1; i < q.length; i++) { b = q[i]; if (q[i][0] >= t) break; a = q[i]; } const k = b[0] > a[0] ? Math.max(0, Math.min(1, (t - a[0]) / (b[0] - a[0]))) : 1, x = a[1] + (b[1] - a[1]) * k, y = a[2] + (b[2] - a[2]) * k, d = Math.hypot(x - z.x, y - z.y); z.x = x; z.y = y; z.a = a[3] + adiff(b[3], a[3]) * k; if (d < 1) z.walk += d; if (z.newP !== 0) z.mv = d > .001 ? 'walk' : 'still'; }
};
const Net = over(SIM.Game), NET = { Net, over, pack, unpack, NUM, ST, PS, WK }; if (typeof module !== 'undefined') module.exports = NET; else root.NET = NET;
})(typeof window !== 'undefined' ? window : globalThis);
