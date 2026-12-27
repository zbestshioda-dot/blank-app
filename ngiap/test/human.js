// คนเล่นจำลอง: เห็นเฉพาะบนจอ ตอบสนองช้า เล็งพลาดได้ เดินตามลูกศร · node ngiap/test/human.js [รอบ] [new|care|clever] · ใช้ในหน้าเว็บได้ด้วย
(root => {
const hyp = Math.hypot, AD = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
class Human {
  constructor(kind, rnd = Math.random) { this.k = kind; this.r = rnd; this.see = new Map(); this.t = 0; this.held = 0; this.grab = 0; this.react = .35 + rnd() * .35; this.log = { box: 0, still: 0, tired: 0 }; this.thr = 0; this.skip = new Set(); this.gaze = Math.PI / 2; this.lt = 0; }
  // คืนปุ่มที่กดค้าง + คำสั่งครั้งเดียว
  think(g, dt) {
    const p = g.p, o = { mx: 0, my: 0, run: 0, sneak: 0, aim: null, hold: false, assist: .3, cmd: [] }; this.t += dt; const now = new Set();
    for (const z of g.z) { if (z.st === 'dead') continue; const dx = z.x - p.x, dy = z.y - p.y, d = hyp(dx, dy); if (Math.abs(dx) > 14 || Math.abs(dy) > 6.6 || !g.los(p.x, p.y, z.x, z.y) || d > 3 && Math.abs(AD(Math.atan2(dy, dx), p.a)) > 1.85) continue; now.add(z.id); this.see.set(z.id, (this.see.get(z.id) || 0) + dt); }
    for (const i of this.see.keys()) if (!now.has(i)) this.see.delete(i);
    const L = g.z.filter(z => (this.see.get(z.id) || 0) > this.react).map(z => ({ z, d: hyp(z.x - p.x, z.y - p.y) })).sort((a, b) => a.d - b.d), hot = L.filter(q => (q.z.st === 'chase' || q.z.st === 'grab') && q.d < 7), calm = L.filter(q => q.z.st !== 'chase' && q.d < 10);
    if (p.grabs.length) { if ((this.grab += dt) > this.react) { o.cmd.push('push'); this.grab = 0; } return o; } this.grab = 0;
    const out = p.y > 53 || p.y < 40, c = hot[0]; const wantL = this.k === 'new' ? out : out && this.k === 'care' ? 0 : p.y > 14 && p.y < 27 && p.x > 34 && p.x < 49 ? 1 : 0; if (!!p.light !== !!wantL && this.t - this.lt > 1) { this.lt = this.t; o.cmd.push('light'); }
    if (c && c.d < 3.2 && hot.length <= 3 && p.sta > (this.rest ? 30 : 9)) { o.aim = Math.atan2(c.z.y - p.y, c.z.x - p.x) + (this.r() - .5) * .3; this.held += dt; const w = root.SIM.WEAPON[g.weapon.k]; o.hold = !(c.d < w.reach - .05 && (p.charge > .8 || c.d < 1.1 && p.charge > .3)); if (c.d < 1.5) { o.mx = -Math.cos(o.aim) * .8; o.my = -Math.sin(o.aim) * .8; } return o; }
    this.rest = hot.length && p.sta <= 30 && (this.rest || p.sta <= 9);
    if (hot.length > 3 && c.d < 2.5) this.fl = this.t + 3;
    if ((this.rest || this.t < this.fl) && c) { o.run = p.sta > 15 ? 1 : 0; let b = -1e9; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; let s = Math.min(4, g.ray(p.x, p.y, a, 4, 'block')); for (const q of hot) s -= 3 * Math.cos(a - Math.atan2(q.z.y - p.y, q.z.x - p.x)) / (.5 + q.d); if (s > b) { b = s; o.mx = Math.cos(a); o.my = Math.sin(a); } } return o; }
    if (p.act) return o; if (p.hp < 67 && p.aid && (!c || c.d > 6)) { o.cmd.push('aid'); return o; }
    // เป้า: ตู้ที่เห็นใกล้ๆ ก่อน แล้วค่อยไปตามภารกิจ
    const got = g.got || g.home, dn = g.ps.find(q => q !== p && q.st === 'down' && hyp(q.x - p.x, q.y - p.y) < 12); let T = got ? g.m.stairs : g.m.radio, use = got ? 'stairs' : 'radio'; const cl = !hot.length && g.m.boxes.find(b => !b.done && !this.skip.has(b) && hyp(b.x + .5 - p.x, b.y + .5 - p.y) < 7 && g.los(p.x, p.y, b.x + .5 + Math.sign(p.x - b.x - .5) * .8, b.y + .5 + Math.sign(p.y - b.y - .5) * .8));
    if (cl) { T = { x: cl.x + .5, y: cl.y + .5 }; use = 'box'; if ((cl.w = (cl.w || 0) + dt) > 14) this.skip.add(cl); }
    if (dn && !hot.length) { T = dn; use = 'help'; }
    if (this.k === 'clever' && !got && !g.st.speaker && p.y > 40 && p.y < 57 && !c) { T = g.m.ctrl; use = 'ctrl'; }
    if (this.k === 'clever' && g.spk.on > 18 && !c) return o;
    const n = g.near(); if (n && (n.k === use || n.k === 'door' && !n.o.open)) { if (this.ut !== n.k || this.t - this.un > .5) { this.ut = n.k; this.un = this.t; if (n.k !== 'door' || hyp(T.x - p.x, T.y - p.y) > 2) { o.cmd.push('use'); if (n.k === 'box') this.log.box++; if (n.k !== 'door' || n.o.lock) return o; } } }
    let tx = T.x, ty = T.y; if (g.block(Math.floor(tx), Math.floor(ty))) { let b = 1e9; for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!g.block(Math.floor(tx) + i, Math.floor(ty) + j)) { const f = g.field(Math.floor(tx) + i, Math.floor(ty) + j)[Math.floor(p.y) * 60 + Math.floor(p.x)]; if (f < b) { b = f; T = { x: Math.floor(tx) + i + .5, y: Math.floor(ty) + j + .5 }; } } tx = T.x; ty = T.y; }
    if (this.k === 'clever' && p.bottle && calm.length > 1 && this.t > this.thr) { this.thr = this.t + 8; o.throwA = Math.atan2(calm[0].z.y - p.y, calm[0].z.x - p.x) + 1.3; o.cmd.push('throw'); return o; }
    const w = g.way(p, tx, ty); if (w && hyp(tx - p.x, ty - p.y) > .25) { const a = Math.atan2(w[1] - p.y, w[0] - p.x); o.mx = Math.cos(a); o.my = Math.sin(a); this.gaze += AD(a, this.gaze) * Math.min(1, dt * 6); o.aim = this.gaze + Math.sin(this.t * 1.1) * .4; }
    o.run = hot.length && p.sta > 15 ? 1 : 0; o.sneak = this.k !== 'new' && calm.length && !hot.length ? 1 : 0; if (!w) this.log.still += dt; if (p.sta < 6) this.log.tired += dt; return o;
  }
  apply(g, o) { for (const c of o.cmd) { if (c === 'push') g.push(); if (c === 'light') g.p.light ^= 1; if (c === 'aid') g.bandage(); if (c === 'use') g.use(); if (c === 'throw') { g.p.a = o.throwA; g.throwTo(9); } } }
}
root.Human = Human; if (typeof module === 'undefined') return; const S = require('../public/js/sim.js'); root.SIM = S;
const run = (kind, seed) => { let s = seed; const rnd = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648, g = new S.Game(seed), h = new Human(kind, rnd); let lx = 0, ly = 0, st = 0; const c = { grab: 0, tired: 0, brk: 0 }; let first = 0; while (!g.over && g.t < 600) { const o = h.think(g, .05); h.apply(g, o); g.step(.05, o); for (const e of g.ev) { if (e.k === 'grab') c.grab++; if (e.k === 'tired') c.tired++; if (e.k === 'break') c.brk++; } if (!first && g.st.seen) first = g.t; g.ev.length = 0; st = hyp(g.p.x - lx, g.p.y - ly) < .01 && !g.p.act ? st + .05 : 0; lx = g.p.x; ly = g.p.y; if (st > 40) { g.over = 'stuck'; } } return { o: g.over || 'time', t: g.t, x: g.p.x, y: g.p.y, r: g.rung ? 1 : 0, n: g.p.grabs.length, first, ...c, ...g.st, ...h.log, W: g.p.ws.length }; };
module.exports = { run }; if (require.main !== module) return;
const N = +process.argv[2] || 60, avg = (a, k) => (a.reduce((s, x) => s + x[k], 0) / (a.length || 1)).toFixed(1), zone = r => r.y > 53 ? 'ซอยหลัง' : r.y > 40 ? 'ในห้องแถว' : r.y > 27.6 ? 'ถนน' : r.x > 34 && r.x < 50 && r.y > 14 ? 'ร้านชำ' : 'ตลาด/รอบร้าน';
for (const k of process.argv[3] ? [process.argv[3]] : ['new', 'care', 'clever']) { const R = []; for (let i = 1; i <= N; i++) R.push(run(k, i * 977)); const w = R.filter(r => r.o === 'win'), d = R.filter(r => r.o === 'dead'), z = {}; for (const r of d) z[zone(r) + (r.r ? ' ขากลับ' : ' ขาไป')] = (z[zone(r) + (r.r ? ' ขากลับ' : ' ขาไป')] || 0) + 1; console.log(k, `รอด ${w.length}/${N} (ไม่ถูกกัด ${w.filter(r => !r.bites).length}) ถึงวิทยุ ${R.filter(r => r.r).length} | รอดใช้ ${avg(w, 't')} วิ ตายที่ ${avg(d, 't')} วิ | ถูกเห็น ${avg(R, 'seen')} จับ ${avg(R, 'grab')} กัด ${avg(R, 'bites')} ฆ่า ${avg(R, 'kills')} หมดแรง ${avg(R, 'tired')} อาวุธหัก ${avg(R, 'brk')} | ค้าง ${R.filter(r => r.o === 'stuck' || r.o === 'time').length}`, JSON.stringify(z)); const s = R.find(r => r.o === 'stuck' || r.o === 'time'); if (s) console.log('  ', s.o, s.x.toFixed(1), s.y.toFixed(1)); }
})(typeof window !== 'undefined' ? window : globalThis);
