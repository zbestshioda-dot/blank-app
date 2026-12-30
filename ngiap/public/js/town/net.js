// ย่านแรกกับเพื่อน: หน้าเว็บเดาแค่การเดินของตัวเอง เรื่องอื่นเซิร์ฟเวอร์ตัดสิน · หน้าตาเหมือน Town ทุกอย่าง · แถวข้อมูลต้องตรงกับ server/town.js
(root => {
const N = typeof module !== 'undefined', NET = N ? require('../net.js') : root.NET, SIM = N ? require('../sim.js') : root.SIM, { Town } = N ? require('./sim.js') : root.TSIM, FM = N ? require('./farm.js') : root.FARM, EL = N ? require('./elec.js') : root.ELEC, GN = N ? require('./gun.js') : root.GUN, BK = N ? require('./bike.js') : root.BIKE, MT = N ? require('./motor.js') : root.MOTOR, BT = N ? require('./boat.js') : root.BOAT, HN = N ? require('./hen.js') : root.HEN, G = SIM.Game.prototype;
// Keep bit 9 for older clients. Bits 16-19 describe visible gear.
const BAGS = ['school', 'sewn', 'haver', 'hike'];
const WK = ['fist', 'knife', 'pan', 'hammer', 'crowbar', 'nailbat', 'spear', 'maul', 'broom', 'bat', 'cleaver', 'pistol', 'shotgun', 'xbow', 'machete'];
// [ช่องของร่างกาย, ส่งละเอียดแค่ไหน]
const BODY = [['food', 2], ['water', 2], ['wake', 2], ['batt', 2], ['torch', 5], ['wound', 60], ['ill', 200], ['since', 10], ['guard', 1], ['coat', 1], ['arm', 1], ['w8', .1], ['cap', 1], ['kills', 1], ['slp', 1], ['drag', 1], ['by', 1], ['norun', 1], ['str', .1], ['mind', 2], ['wet', 5], ['gore', 5], ['rt', 1], ['ec', .01], ['hc', .01], ['soft', .01], ['wx', 1], ['job'], ['tr'], ['bike'], ['pas', 1], ['eng', 1], ['dash'], ['crop'], ['see'], ['where'], ['bag'], ['open'], ['outfit']], WORD = ['มานี่', 'หยุด', 'เงียบ', 'หนี', 'ช่วยด้วย', 'เจอของ', 'ของหมด', 'ตกลง'], PAD = { k: '?', n: 0 }, POINT = ['มาตรงนี้', 'มีของ', 'ระวัง'], KEEPP = 15;
class TNet extends NET.over(Town) {
  constructor(url, done, WS, token) { super(url, done, WS, token); this.co = 1; this.WK = WK; this.wipe(); this.words = []; this.pts = []; this.pins = []; this.names = {}; this.who = []; this.own = this.lock = 0; }
  wordOf(id) { const w = this.words.find(w => w.id === id); return w ? w.s || WORD[w.n] : ''; } wordUp(id) { return 1.6 + .55 * Math.max(0, this.words.findIndex(w => w.id === id)); } tagOf(q) { return this.wordOf(q.id) || (q.slp ? 'หลับอยู่' : q.sat ? 'นั่งพัก' : q.busy ? 'กำลังทำของ' : q.st === 'dead' ? '' : this.names[q.id] || ''); }
  skills(p) { return p.lv || []; } bookOf(p) { return p.bk || 0; }
  nm(id) { return id === this.id ? 'เรา' : this.names[id] || 'คนที่ ' + (id + 1); }
  wipe() { const m = this.m; for (const b of m.boxes) { b.items = null; b.n = 0; b.key = undefined; } this.piles = []; this.things = []; this.birds = []; this.pins = []; this.map = new Uint8Array(4096); this.power = this.tap = 1e12; this.crew1 = 1; this.beds1 = 0; this.log = []; this.fields.clear(); this.gen++; }
  get crew() { return this.crew1; }
  // เดาเฉพาะการเดิน: หิว เชื้อ และการค้นเป็นเรื่องของเซิร์ฟเวอร์
  pstep(dt, i) { const p = this.p; if (p.slp) { p.mv = 'still'; return; } G.pstep.call(this, dt, i); }
  mine(m) { const c = this.c; if (m.h) this.ck = m.h[0]; if (m.b) Object.assign(c, m.b); if (m.v) { [c.inv, c.ws, c.belt, c.read, c.diary, c.seen, c.know, c.bks] = m.v; this.read = c.read; } c.vel = m.vv ? m.vv[0] : 0; if (m.vv) c.a = m.vv[1]; if (m.p[NET.NUM.indexOf('x')] != null && c.st === 'dead' && !m.s) { this.un = []; c.x = m.p[0]; c.y = m.p[1]; this.old = [c.x, c.y]; } super.mine(m); if (m.b && m.b.slp) this.un = []; }
  world(w) {
    const m = this.m, D = m.doors; if (w.full) { this.wipe(); for (let i = 0; i < 512; i++) { const b = parseInt(w.map.substr(i * 2, 2), 16) || 0; for (let j = 0; j < 8; j++) this.map[i * 8 + j] = b >> j & 1; } }
    if (w.l) this.log = this.log.concat(w.l).slice(-60);
    if (w.g) for (const [k, x, y] of w.g) { const p = m.props.find(p => p.k === k && p.x === x && p.y === y); if (p && !p.gone) { this.rid(p); this.onGone && this.onGone(x, y); } }
    if (w.d) { for (const [i, v] of w.d) { const d = D[i]; d.open = v & 1; d.broken = v >> 1 & 1; d.lock = v >> 2 & 1; d.br = v >> 3 & 1; d.cur = v >> 4 & 1; d.bd = v >> 5 & 7; d.hp = (v >> 8 & 255) * 25; d.max = (v >> 16 & 255) * 25; } this.fields.clear(); this.gen++; }
    if (w.b) for (const [i, n, len, items] of w.b) { const b = m.boxes[i]; if (n == null) { b.items = null; b.n = 0; continue; } b.n = n; b.items = items.concat(Array(Math.max(0, len - items.length)).fill(PAD)); }
    if (w.q) for (const [id, x, y, mine, items, by, fl, a, u, mt, sit] of w.q) { const q = this.piles.find(q => q.id === id); if (x == null) this.piles = this.piles.filter(o => o !== q); else { const v = { items, mine, x, y, ...(by == null ? {} : { bike: 1, by, fl, a, u, sit, ...(mt === 1 ? { bike: BK.CART } : mt ? MT.read(mt) : {}) }) }; if (v.bike) v.name = BK.CLASS[v.bike].name; if (by >= 0 && q) { delete v.x; delete v.y; } if (q) Object.assign(q, v); else this.piles.push({ id, n: 999, ...v }); } }
    if (w.t) { for (const [id, k, x, y, n, on, a] of w.t) { const t = this.things.find(t => t.id === id), v = a && (k === 'gen' ? EL : k === 'coop' ? HN : FM).read(a); if (k == null) this.things = this.things.filter(o => o !== t); else if (t) Object.assign(t, { n, on }, v); else this.things.push({ id, k, x, y, n, on, left: 999, ...(v || {}) }); } this.gen++; }
    if (w.h) for (const [id, k, x, y, tx, ty, v] of w.h) { const b = this.birds.find(b => b.id === id); if (k == null) this.birds = this.birds.filter(q => q !== b); else if (b) { if (Math.hypot(b.x - x, b.y - y) > 1.5) { b.x = x; b.y = y; } Object.assign(b, { tx, ty, v }); } else this.birds.push({ id, k, x, y, tx, ty, v }); }
    if (w.n) for (const [id, x, y, by, d, s] of w.n) { this.pins = this.pins.filter(q => q.id !== id); if (x != null) this.pins.push({ id, x, y, by, d, s }); }
    if (w.w) { const T = m.taps.concat(m.fish, m.cars); for (const [i, v] of w.w) { const t = T[i]; if (t.n != null) t.n = v; else if (t.k === 'tap') t.gas = v; else t.left = v; } } if (w.m) for (const i of w.m) this.map[i] = 1;
    const s = w.s; if (s) { this.power = s.on ? 1e12 : 0; this.tap = s.tap ? 1e12 : 0; this.base = s.base; this.step1 = s.goal; this.rad = s.rad.map(i => [i, 1, 0]); this.lives = s.lives; if (!s.spk !== !(this.spk.on > 0)) this.spk.on = s.spk; if (!s.cd !== !(this.spk.cd > 0)) this.spk.cd = s.cd; this.rainTo = s.rain; this.st.boxes = s.bx; this.st.made = s.made; this.crew1 = s.crew; this.beds1 = s.bed; this.names = s.names; this.own = s.own; this.lock = s.lock; this.who = s.who; }
  }
  pals(m) {
    const c = this.c, L = [c]; for (const r of m.o) { let q = this.ps.find(p => p !== c && p.id === r[0]); if (!q) { q = this.newP(r[0]); q.q = []; q.x = r[1] / 32; q.y = r[2] / 32; } if (q.q.length && Math.hypot(q.q[q.q.length - 1][1] - r[1] / 32, q.q[q.q.length - 1][2] - r[2] / 32) > 4) q.q = []; q.q.push([m.t, r[1] / 32, r[2] / 32, r[3] / 32]); if (q.q.length > 5) q.q.shift(); const f = r[4]; q.st = NET.PS[f & 3]; q.light = f >> 2 & 1; q.sneak = f >> 3 & 1; q.slp = f >> 4 & 1; if (f & 32 && !(q.swing > 0)) q.swing = .22; q.pushT = f & 64 ? .4 : 0; q.held = f >> 7 & 1; q.torch = f >> 8 & 1; q.bag = f & 512 ? BAGS[(f >> 16) & 3] : ''; q.coat = f >> 18 & 1; q.guard = f >> 19 & 1; q.outfit = (f >>> 20) & 63; q.arm = f >> 10 & 1; q.busy = f >> 11 & 1; q.by = f >> 12 & 1; q.gore = f >> 13 & 1 ? 60 : 0; q.sat = f >> 14 & 1; q.bike = f >> 15 & 1 ? 'x' : ''; q.ws = [{ k: WK[r[5]] || 'fist', hp: 1 }]; q.dn = r[6] || 0; L.push(q); } this.ps = L;
    for (const e of m.e) if (e.k === 'word') { this.words = this.words.filter(w => w.id !== e.pid); this.words.push({ id: e.pid, n: e.w, t: 3 }); } else if (e.k === 'say') { this.words = this.words.filter(w => w.id !== e.pid); const L = [...e.s]; this.words.push({ id: e.pid, s: (e.m === 1 ? '(กระซิบ) ' : '') + (L.length > 30 ? L.slice(0, 29).join('') + '…' : e.s), t: 4 + L.length / 20 }); } else if (e.k === 'point') { this.pts = this.pts.filter(q => q.id !== e.pid); this.pts.push({ id: e.pid, w: e.w, x: e.x, y: e.y, t: KEEPP }); this.ev.push({ k: 'point', pid: e.pid, w: e.w }); }
  }
  // ---------- คำสั่ง ----------
  do(m) {
    const p = this.c, L = { take: () => (this.bx(p.open) || {}).items, put: () => p.inv, drop: () => p.inv, use: () => p.inv, dropw: () => p.ws, arm: () => p.ws }[m.c]; if (p.st) return 0; if (L) { const e = (L() || [])[m.n ?? m.i]; if (!e) return 0; m = { ...m, k: e.k }; }
    if (m.c === 'quick' && !this.has(p, p.belt[m.s])) return 0; if (m.c === 'craft' && (p.act || !this.can(TNet.rcp(m.id)).ok)) return 0; if (m.c === 'close') this.p.open = p.open = null; if (m.c === 'use2' && !this.near2()) return 0; if (this.q.length >= 4) return 0; this.cmd('do', m); return 1;
  }
  // ชี้จุด: ไม่ได้เลือกชนิด ดูจากสิ่งที่ชี้ · ตู้หรือของที่พื้นนับที่ตัวมัน · เซิร์ฟเวอร์ตัดให้อยู่ในระยะที่ตาเห็น
  point(x, y, w) {
    if (this.state !== 'on' || this.p.st === 'dead' || this.p.slp || this.q.length >= 4) return 0; const near = (L, r) => L.map(o => { const X = o.w ? Math.max(o.x, Math.min(o.x + o.w, x)) : o.x, Y = o.h ? Math.max(o.y, Math.min(o.y + o.h, y)) : o.y; return [Math.hypot(X - x, Y - y), o]; }).filter(q => q[0] < r).sort((a, b) => a[0] - b[0])[0];
    const z = near(this.z.filter(z => z.st !== 'dead' && z.va > .5), 1.3), b = near(this.m.boxes.filter(b => b.loot !== 'pots').concat(this.piles), .8); if (w == null) w = z ? 2 : b ? 1 : 0;
    if (w === 1 && b) { const o = b[1]; x = o.x + (o.w || 0) / 2; y = o.y + (o.h || 0) / 2; } this.cmd('point', [w, Math.round(x * 100) / 100, Math.round(y * 100) / 100]); return 1;
  }
  static rcp(id) { return (N ? require('./items.js') : root.ITEMS).RCP.find(r => r.id === id); }
  use() { const p = this.p; if (p.slp) return this.do({ c: 'wake' }); super.use(); }
  torch() { if (!this.c.light && this.c.batt <= 0) return; super.torch(); } tap1(a) { this.c.a = a; this.swing(.25); this.cmd('tap', Math.round(a * 100) / 100); } word(n) { this.cmd('word', n); } reborn() { this.cmd('reborn'); } chat(m, s) { if (this.state !== 'on' || this.q.length >= 4) return 0; this.cmd('chat', { m, s }); return 1; } room(k, v) { this.cmd(k, v); } yield1() { this.cmd('yield'); }
  // ปืน: เสียงกับแสงขึ้นทันทีที่กด โดนหรือไม่โดนเซิร์ฟเวอร์เป็นคนบอก
  swing(q) { const p = this.c, w = p.ws[p.w], W = SIM.WEAPON[w.k]; if (!W.gun) return super.swing(q); if (p.cd > 0 || p.grabs.length || p.drag || this.tied(p) || w.hp <= 0) return; p.cd = W.cd; p.rest = 1; p.act = null; this.emit({ k: 'fire', x: p.x, y: p.y, a: p.a, d: this.ray(p.x, p.y, p.a, W.far), w: w.k }); }
  scar() { } push() { if (this.tied(this.c) && this.motor(this.c) && !this.boat(this.c)) return; super.push(); }
  bitten() { } fallen() { } ended() { } pack() { return null; }
  // รถที่มีคนขับอยู่ตรงที่คนขับอยู่ · คนนั่งไปด้วยเกาะตามภาพของคนขับ จะได้ไม่กระตุก
  step(dt, i) {
    super.step(dt, i); for (const b of this.birds) HN.glide(b, dt); const p = this.p, me = this.motor(p); if (me && !p.pas) { this.ra = this.ra == null ? p.a : this.ra + SIM.adiff(p.a, this.ra) * Math.min(1, dt * 16); p.a = this.ra; } else this.ra = null;
    for (const q of this.piles) if (BT.is(q) && q.by < 0) { for (const [id, n] of q.sit || []) { const o = id === this.id ? p : this.ps.find(o => o.id === id); if (!o) continue; [o.x, o.y] = BK.seated(q, n); if (o !== p) { o.bike = q.id; o.pas = n; } } } else if (q.bike && q.by >= 0) { const d = q.by === this.id ? p : this.ps.find(o => o.id === q.by); if (!d) continue; [q.x, q.y] = q.bike < 1 ? BK.ahead(this, d) : [d.x, d.y]; q.a = d.a; if (d !== p) { d.bike = q.id; d.pas = 0; } for (const [id, n] of q.sit || []) { const o = id === this.id ? p : this.ps.find(o => o.id === id); if (!o) continue; [o.x, o.y] = BK.seated(q, n); if (o !== p) { o.bike = q.id; o.pas = n; } if (n < 2 || q.bike < 3) o.a = q.a; } } for (const w of this.words) w.t -= dt; this.words = this.words.filter(w => w.t > 0); for (const q of this.pts) q.t -= dt; this.pts = this.pts.filter(q => q.t > 0);
  }
}
const TNET = { TNet, WK, BAGS, BODY, WORD, POINT }; if (N) module.exports = TNET; else root.TNET = TNET;
})(typeof window !== 'undefined' ? window : globalThis);
