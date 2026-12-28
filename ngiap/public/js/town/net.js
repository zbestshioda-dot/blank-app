// ย่านแรกกับเพื่อน: หน้าเว็บเดาแค่การเดินของตัวเอง เรื่องอื่นเซิร์ฟเวอร์ตัดสิน · หน้าตาเหมือน Town ทุกอย่าง · แถวข้อมูลต้องตรงกับ server/town.js
(root => {
const N = typeof module !== 'undefined', NET = N ? require('../net.js') : root.NET, SIM = N ? require('../sim.js') : root.SIM, { Town } = N ? require('./sim.js') : root.TSIM, G = SIM.Game.prototype;
const WK = ['fist', 'knife', 'pan', 'hammer', 'crowbar', 'nailbat', 'spear', 'maul', 'broom', 'bat', 'cleaver'];
// [ช่องของร่างกาย, ส่งละเอียดแค่ไหน]
const BODY = [['food', 2], ['water', 2], ['wake', 2], ['batt', 2], ['torch', 5], ['wound', 60], ['ill', 200], ['since', 10], ['guard', 1], ['arm', 1], ['w8', .1], ['cap', 1], ['kills', 1], ['slp', 1], ['norun', 1], ['str', .1], ['where'], ['bag'], ['open'], ['haul'], ['by'], ['rad', 5]], WORD = ['มานี่', 'หยุด', 'เงียบ', 'หนี', 'ช่วยด้วย', 'เจอของ', 'ของหมด', 'ตกลง'], PAD = { k: '?', n: 0 };
class TNet extends NET.over(Town) {
  constructor(url, done, WS, token) { super(url, done, WS, token); this.co = 1; this.WK = WK; this.wipe(); this.words = []; this.names = {}; this.owner = 0; this.locked = 0; this.here = []; this.outs = []; this.points = []; }
  wordOf(id) { const w = this.words.find(w => w.id === id); return w ? w.s || WORD[w.n] : ''; } tagOf(q) { return this.wordOf(q.id) || (q.off && q.st !== 'dead' ? 'สัญญาณหลุด' : q.slp ? 'หลับอยู่' : q.st === 'dead' ? '' : this.names[q.id] || ''); }
  nm(id) { return id === this.id ? 'เรา' : this.names[id] || 'คนที่ ' + (id + 1); }
  wipe() { const m = this.m; for (const b of m.boxes) { b.items = null; b.n = 0; b.key = undefined; } this.piles = []; this.things = []; this.map = new Uint8Array(4096); this.power = this.tap = 1e12; this.crew1 = 1; this.beds1 = 0; this.log = []; this.fields.clear(); this.gen++; }
  get crew() { return this.crew1; }
  // เดาเฉพาะการเดิน: หิว เชื้อ และการค้นเป็นเรื่องของเซิร์ฟเวอร์
  pstep(dt, i) { const p = this.p; if (p.slp) { p.mv = 'still'; return; } G.pstep.call(this, dt, i); }
  mine(m) { const c = this.c; if (m.h) this.ck = m.h[0]; if (m.b) Object.assign(c, m.b); if (m.v) { [c.inv, c.ws, c.belt, c.read] = m.v; this.read = c.read; } if (m.p[NET.NUM.indexOf('x')] != null && c.st === 'dead' && !m.s) { this.un = []; c.x = m.p[0]; c.y = m.p[1]; this.old = [c.x, c.y]; } super.mine(m); if (m.b && m.b.slp) this.un = []; }
  world(w) {
    const m = this.m, D = m.doors; if (w.full) { this.wipe(); for (let i = 0; i < 512; i++) { const b = parseInt(w.map.substr(i * 2, 2), 16) || 0; for (let j = 0; j < 8; j++) this.map[i * 8 + j] = b >> j & 1; } }
    if (w.l) this.log = this.log.concat(w.l).slice(-60);
    if (w.g) for (const [k, x, y] of w.g) { const p = m.props.find(p => p.k === k && p.x === x && p.y === y); if (p && !p.gone) { this.rid(p); this.onGone && this.onGone(x, y); } }
    if (w.d) { for (const [i, v] of w.d) { const d = D[i]; d.open = v & 1; d.broken = v >> 1 & 1; d.lock = v >> 2 & 1; d.br = v >> 3 & 1; d.cur = v >> 4 & 1; d.bd = v >> 5 & 7; d.hp = (v >> 8 & 255) * 25; d.max = (v >> 16 & 255) * 25; } this.fields.clear(); this.gen++; }
    if (w.b) for (const [i, n, len, items] of w.b) { const b = m.boxes[i]; if (n == null) { b.items = null; b.n = 0; continue; } b.n = n; b.items = items.concat(Array(Math.max(0, len - items.length)).fill(PAD)); }
    if (w.q) for (const [id, x, y, mine, items] of w.q) { const q = this.piles.find(q => q.id === id); if (x == null) this.piles = this.piles.filter(o => o !== q); else if (q) Object.assign(q, { items, mine }); else this.piles.push({ id, x, y, mine, items, n: 999 }); }
    if (w.t) { for (const [id, k, x, y, n, on] of w.t) { const t = this.things.find(t => t.id === id); if (k == null) this.things = this.things.filter(o => o !== t); else if (t) Object.assign(t, { n, on }); else this.things.push({ id, k, x, y, n, on, left: 999 }); } this.gen++; }
    if (w.w) { const T = m.taps.concat(m.fish); for (const [i, v] of w.w) { const t = T[i]; if (t.n != null) t.n = v; else if (t.k === 'tap') t.gas = v; else t.left = v; } } if (w.m) for (const i of w.m) this.map[i] = 1;
    const s = w.s; if (s) { this.power = s.on ? 1e12 : 0; this.tap = s.tap ? 1e12 : 0; this.base = s.base; this.step1 = s.goal; this.lives = s.lives; if (!s.spk !== !(this.spk.on > 0)) this.spk.on = s.spk; if (!s.cd !== !(this.spk.cd > 0)) this.spk.cd = s.cd; this.rainTo = s.rain; this.st.boxes = s.bx; this.st.made = s.made; this.crew1 = s.crew; this.beds1 = s.bed; this.names = s.names; this.owner = s.host; this.locked = s.lock; this.here = s.here; this.outs = s.out; this.heir = s.heir || 0; this.hard = s.hd ?? 1; }
  }
  pals(m) {
    const c = this.c, L = [c]; for (const r of m.o) { let q = this.ps.find(p => p !== c && p.id === r[0]); if (!q) { q = this.newP(r[0]); q.q = []; q.x = r[1] / 32; q.y = r[2] / 32; } if (q.q.length && Math.hypot(q.q[q.q.length - 1][1] - r[1] / 32, q.q[q.q.length - 1][2] - r[2] / 32) > 4) q.q = []; q.q.push([m.t, r[1] / 32, r[2] / 32, r[3] / 32]); if (q.q.length > 5) q.q.shift(); const f = r[4]; q.st = NET.PS[f & 3]; q.light = f >> 2 & 1; q.sneak = f >> 3 & 1; q.slp = f >> 4 & 1; if (f & 32 && !(q.swing > 0)) q.swing = .22; q.pushT = f & 64 ? .4 : 0; q.held = f >> 7 & 1; q.torch = f >> 8 & 1; q.bag = f >> 9 & 1 ? 'school' : ''; q.arm = f >> 10 & 1; q.work = f >> 11 & 1; q.haul = f >> 12 & 1; q.by = f >> 13 & 1; q.off = f >> 14 & 1; q.ws = [{ k: WK[r[5]] || 'fist', hp: 1 }]; q.dn = r[6] || 0; L.push(q); } this.ps = L;
    for (const e of m.e) if (e.k === 'word') { this.words = this.words.filter(w => w.id !== e.pid); this.words.push({ id: e.pid, n: e.w, t: 3 }); } else if (e.k === 'chat') { this.words = this.words.filter(w => w.id !== e.pid); const c = e.t.match(/\P{M}\p{M}*/gu) || []; this.words.push({ id: e.pid, s: c.length > 26 ? c.slice(0, 25).join('') + '…' : e.t, t: 3 + c.length * .06 }); } else if (e.k === 'point') { this.points = this.points.filter(q => q.id !== e.pid); this.points.push({ id: e.pid, x: e.x, y: e.y, t: 5 }); }
  }
  // ---------- คำสั่ง ----------
  do(m) {
    const p = this.c, L = { take: () => (this.bx(p.open) || {}).items, put: () => p.inv, drop: () => p.inv, use: () => p.inv, dropw: () => p.ws, arm: () => p.ws }[m.c]; if (p.st) return 0; if (L) { const e = (L() || [])[m.n ?? m.i]; if (!e) return 0; m = { ...m, k: e.k }; }
    if (m.c === 'quick' && !this.has(p, p.belt[m.s])) return 0; if (m.c === 'craft' && (p.act || !this.can(TNet.rcp(m.id)).ok)) return 0; if (m.c === 'close') this.p.open = p.open = null; if (m.c === 'use2' && !this.near2()) return 0; if (this.q.length >= 4) return 0; this.cmd('do', m); return 1;
  }
  static rcp(id) { return (N ? require('./items.js') : root.ITEMS).RCP.find(r => r.id === id); }
  use() { const p = this.p; if (p.slp) return this.do({ c: 'wake' }); super.use(); }
  torch() { if (!this.c.light && this.c.batt <= 0) return; super.torch(); } tap1(a) { this.cmd('tap', Math.round(a * 100) / 100); } word(n) { this.cmd('word', n); } reborn() { this.cmd('reborn'); } yield1() { this.cmd('yield'); }
  // ล้มอยู่ก็คลานได้ เดาล่วงหน้าเหมือนการเดิน · เพื่อนทำงานอยู่ไหมรู้จากแถวข้อมูล
  run(u) { if (this.c.st !== 'down') return super.run(u); const keep = this.p; this.p = this.c; this.crawl(this.c, .05, { mx: u.i[0] / 100, my: u.i[1] / 100 }); this.p = keep; }
  works(q) { return !!q.work; } swing(q) { if (!this.c.haul) super.swing(q); }
  // เจ้าของเมือง: { c: 'lock', on } { c: 'kick' | 'back' | 'give', id } · โน้ตในสมุด
  boss(m) { this.cmd('host', m); } memo(t) { this.cmd('memo', t); }
  // พิมพ์คุย: v = 0 กระซิบ 1 พูด 2 ตะโกน 3 วิทยุ · คืน 0 = ยังไม่ได้ส่ง ให้เก็บข้อความไว้
  chat(v, t) { if (this.state === 'lost' || this.q.length >= 4 || this.c.st === 'dead' || v === 3 && !this.tuned(this.c)) return 0; this.cmd('chat', [v, t]); return 1; }
  point(x, y) { const p = this.c, d = Math.hypot(x - p.x, y - p.y), k = Math.min(1, 17.5 / (d || 1)); this.cmd('point', [Math.round((p.x + (x - p.x) * k) * 10) / 10, Math.round((p.y + (y - p.y) * k) * 10) / 10]); }
  bitten() { } fallen() { } ended() { } pack() { return null; }
  step(dt, i) { super.step(dt, i); for (const w of this.points) w.t -= dt; this.points = this.points.filter(w => w.t > 0); for (const w of this.words) w.t -= dt; this.words = this.words.filter(w => w.t > 0); }
}
const TNET = { TNet, WK, BODY, WORD }; if (N) module.exports = TNET; else root.TNET = TNET;
})(typeof window !== 'undefined' ? window : globalThis);
