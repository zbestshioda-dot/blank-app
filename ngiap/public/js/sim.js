// กติกาทั้งหมดของขั้น A ไม่มีภาพ ไม่มี DOM: ขั้น B ย้ายไปรันบนเซิร์ฟเวอร์ได้ · ตัวเลขมาจาก docs/GDD.md ข้อ 6–7
(root => {
const MAP = typeof module !== 'undefined' ? require('./map.js') : root.MAP, TAU = Math.PI * 2;
const R = { sneak: 1.5, walk: 3, run: 5, slow: 2.2, inv: 1.6, wander: .6, bike: [4.5, 6], steps: { sneak: 1, walk: 4, run: 10, bike: 3, cart: 12 }, grab: 1.2, grab2: .7, bite: 34, cone: Math.PI / 3, night: 5.5, lit: 12, lamp: 8, door: 7, bash: 18, voice: 8, bottle: 20, speaker: 60, alarm: 45, pry: 13, rainN: .5, rainS: .7, wall: .6, charge: .85 };
const WEAPON = {
  fist: { n: 'มือเปล่า', d: 20, reach: 1.35, noise: 3, max: 0 },
  broom: { n: 'ไม้กวาด', d: 26, reach: 2.2, noise: 6, max: 26 },
  bat: { n: 'ไม้เบสบอล', d: 35, reach: 1.9, noise: 8, max: 50 },
  cleaver: { n: 'อีโต้', d: 50, reach: 1.45, noise: 5, max: 60, back: 1 },
};
const ITEM = { broom: 'ไม้กวาด', bat: 'ไม้เบสบอล', cleaver: 'อีโต้', bottle: 'ขวดเปล่า', aid: 'ผ้าพันแผล', drink: 'น้ำหวาน' };
const adiff = (a, b) => { let d = (a - b) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; }, hyp = Math.hypot, cl = (v, a, b) => v < a ? a : v > b ? b : v;

const KEEP = ['co', 'sd', 't', 'over', 'got', 'home', 'rung', 'st', 'spk', 'alarm', 'alarmT', 'rain', 'rainAt', 'rainEnd', 'fly'];
const NOBODY = { id: -1, x: -99, y: -99, st: 'none', grabs: [], light: 0, sneak: 0, safe: 0 };
class Game {
  constructor(seed = 1, co = 0, make = MAP.make) {
    this.co = co; this.sd = seed >>> 0; this.m = make(); this.dg = new Map(this.m.doors.map(d => [d.y * this.m.W + d.x, d])); this.t = 0; this.ev = []; this.over = ''; this.fields = new Map(); this.gen = 0;
    this.init(co);
  }
  init(co) {
    this.ps = [this.newP(0)]; this.p = this.ps[0]; this.got = 0; this.home = 0; this.m.siren = { ...this.m.radio };
    this.st = { kills: 0, bottles: 0, speaker: 0, bites: 0, seen: 0, back: 0, boxes: 0, lured: 0 };
    this.spk = { on: 0, cd: 0, tick: 0 }; this.alarm = 0; this.rain = 0; this.rainAt = 50 + this.rnd() * 70; this.rainEnd = this.rainAt + 60 + this.rnd() * 40; this.fly = [];
    const L = { home1: ['broom', 'bottle'], home2: ['aid', 'bottle'], near: ['cleaver'], market: ['bat'], shop1: ['bottle', 'bottle'], shop2: ['drink', 'aid'] };
    if (this.rnd() < .5) { L.near = ['bat']; L.market = ['cleaver']; } if (this.rnd() < .5) L.near.push('drink'); else L.market.push('bottle', 'aid');
    if (co) { L.home1.push('broom'); L.shop1.push('aid'); }
    for (const b of this.m.boxes) b.items = L[b.loot];
    this.z = []; for (const [n, x0, y0, x1, y1] of this.m.zones) for (let i = 0; i < Math.round(n * (co ? 1.3 : 1)); i++) for (let k = 0; k < 60; k++) { const x = x0 + this.rnd() * (x1 - x0 + 1), y = y0 + this.rnd() * (y1 - y0 + 1); if (this.free(x, y, .32) && !this.z.some(z => hyp(z.x - x, z.y - y) < 1.2)) { this.addZ(x, y); break; } }
    for (const x of [23.5, 25.2]) { const z = this.addZ(x, 39.4); z.a = Math.PI / 2; z.bang = 40; }
  }
  newP(id) { return { id, st: '', dn: 0, away: 0, goal: 0, tol: 0, x: this.m.start.x, y: this.m.start.y, a: Math.PI / 2, hp: 100, sta: 100, rest: 0, light: 0, sneak: 0, ws: [{ k: 'fist', hp: 0 }], w: 0, bottle: 0, aid: 0, radio: 0, bit: 0, charge: -1, cd: 0, grabs: [], safe: 0, act: null, stepT: 0, mv: 'still', walk: 0, tired: 0, swing: 0, pushT: 0 }; }
  // เซฟโลก: เก็บเฉพาะสิ่งที่เปลี่ยน ประตูกับตู้จำด้วยตำแหน่ง แก้ฉากทีหลังของเดิมจึงไม่หาย · คนที่ถูกจับหรือทำอะไรค้างอยู่ = ปล่อย
  pack() {
    const o = { v: 1 }; for (const k of KEEP) o[k] = this[k]; const { solid, floor, ...m } = this.m; o.radio = m.radio;
    o.doors = m.doors.map(d => [d.x, d.y, d.open, d.broken, d.lock, d.hp]); o.boxes = m.boxes.map(b => [b.x, b.y, b.done, b.items]);
    o.z = this.z.map(({ by, ...z }) => z.st === 'grab' ? { ...z, st: 'chase', grab: 0 } : z); o.ps = this.ps.map(p => ({ ...p, grabs: [], act: null, charge: -1 })); return o;
  }
  static unpack(o) {
    if (!o || o.v !== 1 || !Array.isArray(o.z) || !Array.isArray(o.ps)) throw new Error('เซฟอ่านไม่ได้'); o = JSON.parse(JSON.stringify(o)); const g = new Game(1, o.co); for (const k of KEEP) if (o[k] != null) g[k] = typeof g[k] === 'object' && !Array.isArray(g[k]) ? { ...g[k], ...o[k] } : o[k];
    if (o.radio) g.m.radio = o.radio; for (const [x, y, open, broken, lock, hp] of o.doors) { const d = g.doorAt(x, y); if (d) Object.assign(d, { open, broken, lock, hp }); } for (const [x, y, done, items] of o.boxes) { const b = g.m.boxes.find(b => b.x === x && b.y === y); if (b) Object.assign(b, { done, items }); }
    g.z = o.z; g.ps = o.ps.map(p => ({ ...g.newP(p.id), ...p, away: 1 })); g.p = g.ps[0] || g.newP(0); g.fields.clear(); g.gen++; return g;
  }
  emit(e) { e.pid = this.p.id; this.ev.push(e); }
  on(p) { return !p.st && !p.away; }
  rnd() { let t = this.sd = this.sd + 0x6D2B79F5 | 0; t = Math.imul(t ^ t >>> 15, 1 | t); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }
  addZ(x, y) { const z = { id: this.z.length, x, y, a: this.rnd() * TAU, hp: 100, st: 'idle', t: this.rnd() * 4, tx: x, ty: y, aware: 0, see: 0, voice: 0, stag: 0, down: 0, grab: 0, bash: 0, lure: 0, look: Math.floor(this.rnd() * 6), walk: this.rnd() * 9, spd: .92 + this.rnd() * .16, bang: 0, hit: 0 }; this.z.push(z); return z; }

  // ---------- พื้นที่ ----------
  doorAt(x, y) { return this.dg.get(y * this.m.W + x) || null; }
  // สิ่งที่ขวางช่องนี้อยู่และทุบได้
  wall(x, y) { return this.doorAt(x, y); }
  shut(x, y) { const d = this.doorAt(x, y); return d && !d.open && !d.broken; }
  block(x, y) { const { W, H } = this.m; return x < 0 || y < 0 || x >= W || y >= H || this.m.solid[y * W + x] > 0 && !(this.swm && this.m.solid[y * W + x] === 5) || !!this.shut(x, y); }
  opaque(x, y) { const { W, H } = this.m; if (x < 0 || y < 0 || x >= W || y >= H) return true; const s = this.m.solid[y * W + x]; return s === 1 || s === 4 || !!this.shut(x, y); }
  free(x, y, r) { for (let j = Math.floor(y - r); j <= Math.floor(y + r); j++) for (let i = Math.floor(x - r); i <= Math.floor(x + r); i++) if (this.block(i, j)) { const dx = x - cl(x, i, i + 1), dy = y - cl(y, j, j + 1); if (dx * dx + dy * dy < r * r) return false; } return true; }
  move(o, dx, dy, r) { let ok = 0; if (dx && this.free(o.x + dx, o.y, r)) { o.x += dx; ok = 1; } if (dy && this.free(o.x, o.y + dy, r)) { o.y += dy; ok = 1; } return ok; }
  // ระยะจาก (x,y) ไปทาง a จนชน ไม่เกิน max
  ray(x, y, a, max, test = 'opaque') { const dx = Math.cos(a), dy = Math.sin(a), sx = dx > 0 ? 1 : -1, sy = dy > 0 ? 1 : -1, ix = Math.abs(1 / (dx || 1e-9)), iy = Math.abs(1 / (dy || 1e-9)); let cx = Math.floor(x), cy = Math.floor(y), tx = (dx > 0 ? cx + 1 - x : x - cx) * ix, ty = (dy > 0 ? cy + 1 - y : y - cy) * iy, t = 0; while (t < max) { if (tx < ty) { t = tx; tx += ix; cx += sx; } else { t = ty; ty += iy; cy += sy; } if (t >= max) return max; if (this[test](cx, cy)) return t; } return max; }
  los(x0, y0, x1, y1, test) { const d = hyp(x1 - x0, y1 - y0); return d < .01 || this.ray(x0, y0, Math.atan2(y1 - y0, x1 - x0), d, test) >= d - .01; }
  clear(x0, y0, x1, y1) { const d = hyp(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / d * .3, ny = (x1 - x0) / d * .3; return this.los(x0 + nx, y0 + ny, x1 + nx, y1 + ny, 'block') && this.los(x0 - nx, y0 - ny, x1 - nx, y1 - ny, 'block'); }
  // ระยะเดินจากทุกช่องไปหาเป้า · ประตูปิดเดินผ่านได้แต่แพง · เก็บไว้ใช้ซ้ำ
  field(tx, ty, door = 14) {
    const { W, H } = this.m; tx = cl(Math.floor(tx), 0, W - 1); ty = cl(Math.floor(ty), 0, H - 1); const key = ty * W + tx, id = key + door * 1e5, old = this.fields.get(id); if (old) return old;
    const f = new Float32Array(W * H).fill(1e9), q = [[], []]; f[key] = 0; let cur = [key], late = new Map(), d = 0;
    while (cur.length || late.size) { const nx = []; const wait = late.get(d); if (wait) { late.delete(d); for (const i of wait) if (f[i] === d) cur.push(i); }
      for (const i of cur) { if (f[i] < d) continue; const x = i % W, y = (i - x) / W; for (const [ax, ay] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + ax, Y = y + ay; if (X < 0 || Y < 0 || X >= W || Y >= H || this.m.solid[Y * W + X]) continue; const c = this.shut(X, Y) ? door : 1, j = Y * W + X; if (f[j] > d + c) { f[j] = d + c; if (c === 1) nx.push(j); else { const l = late.get(d + c); l ? l.push(j) : late.set(d + c, [j]); } } } }
      cur = nx; d++; if (d > (this.lim || 9000)) break; }
    if (this.fields.size > 40) this.fields.delete(this.fields.keys().next().value); this.fields.set(id, f); return f;
  }
  // ก้าวถัดไปจาก o ไปหา (tx,ty)
  way(o, tx, ty) { const { W, H } = this.m; if (this.clear(o.x, o.y, tx, ty)) return [tx, ty]; const f = this.field(tx, ty), x = Math.floor(o.x), y = Math.floor(o.y); let b = f[y * W + x], r = null; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { if (!i && !j) continue; const X = x + i, Y = y + j, k = Y * W + X; if (X < 0 || Y < 0 || X >= W || Y >= H || f[k] >= 1e9) continue; if (i && j && (this.block(x + i, y) || this.block(x, y + j) || this.block(X, Y))) continue; const v = f[k] + (i && j ? .41 : 0); if (v < b) { b = v; r = [X + .5, Y + .5]; } } return r; }

  // ---------- เสียง ----------
  noise(x, y, r, src, lure, foot) {
    const er = r * (this.rain > .5 ? R.rainN : 1); this.emit({ k: 'noise', x, y, r: er, src, foot: foot === 2 ? 0 : foot }); let n = 0;
    for (const z of this.z) { if (z.st === 'dead' || z.id === src) continue; const d = hyp(z.x - x, z.y - y); if (d > er) continue; if (!lure && d > er * R.wall && !this.los(x, y, z.x, z.y)) continue; if (z.st === 'grab' || z.st === 'chase' && z.see > 0) continue; if (z.lure > 0 && !lure && d > 5 || foot === 2 && z.st === 'inv' && !z.t) continue;
      const o = lure ? 1 + this.rnd() * 2.2 : Math.min(1.6, d * .15), a = this.rnd() * TAU; let X = x + Math.cos(a) * o, Y = y + Math.sin(a) * o; if (this.block(Math.floor(X), Math.floor(Y))) { X = x; Y = y; } if (z.st !== 'inv') n++; z.st = 'inv'; z.tx = X; z.ty = Y; z.t = 0; z.bang = 0; z.stuck = 0; z.sx = x; z.sy = y; z.lure = lure === 1 ? 15 : lure === 2 ? 4 : 0; }
    return n;
  }

  // ---------- ผู้เล่น ----------
  get weapon() { return this.p.ws[this.p.w]; }
  lamp(x, y) { for (const l of this.m.lamps) if (hyp(l.x - x, l.y - y) < l.r * .75) return true; return false; }
  // เป้าที่จะโดนถ้าฟาดตอนนี้
  target(assist = .14) { const p = this.p, w = WEAPON[this.weapon.k]; let best = null, bs = 1e9; for (const z of this.z) { if (z.st === 'dead') continue; const d = hyp(z.x - p.x, z.y - p.y); if (d > w.reach + p.tol) continue; const a = Math.abs(adiff(Math.atan2(z.y - p.y, z.x - p.x), p.a)); if (a > .6 + assist && d > .7) continue; if (!this.los(p.x, p.y, z.x, z.y, 'opaque')) continue; const s = d + a * 1.2 + (z.down > 0 ? .8 : 0); if (s < bs) { bs = s; best = z; } } return best; }
  near() {
    const p = this.p; if (p.st) return null; const c = [], add = (k, x, y, n, r, o) => { const d = hyp(x - p.x, y - p.y); if (d < r) c.push({ k, x, y, n, d: k === 'door' ? d + .9 : d, o }); };
    for (const q of this.ps) if (q.id !== p.id && q.st === 'down') add('help', q.x, q.y, 'ช่วยเพื่อนลุก', 1.7, q);
    if (this.got || this.home) add('stairs', this.m.stairs.x, this.m.stairs.y, 'ขึ้นชั้นบน', 1.8); else add('radio', this.m.radio.x, this.m.radio.y, 'หยิบวิทยุ', 1.7);
    for (const b of this.m.boxes) if (!b.done) add('box', b.x + .5, b.y + .5, 'ค้น' + b.name, 1.65, b);
    for (const d of this.m.doors) if (!d.broken) add('door', d.x + .5, d.y + .5, (d.lock ? 'งัด' : d.open ? 'ปิด' : 'เปิด') + d.name, 1.5, d);
    add('ctrl', this.m.ctrl.x, this.m.ctrl.y, this.spk.on > 0 ? 'เสียงกำลังดัง' : this.spk.cd > 0 ? 'รอเครื่องเย็น ' + Math.ceil(this.spk.cd) : 'เปิดเสียงตามสาย', 1.6);
    return c.sort((a, b) => a.d - b.d)[0] || null;
  }
  use() { const p = this.p, n = this.near(); if (!n || p.act || p.grabs.length || p.st) return;
    if (n.k === 'door' && n.o.lock) p.act = { k: 'pry', t: 0, d: 2.6, o: n.o, tick: 0 };
    else if (n.k === 'door') { const d = n.o; if (d.open && (hyp(d.x + .5 - p.x, d.y + .5 - p.y) < .75 || this.z.some(z => z.st !== 'dead' && hyp(d.x + .5 - z.x, d.y + .5 - z.y) < .75))) return this.emit({ k: 'no' }); d.open ^= 1; this.fields.clear(); this.gen++; this.noise(d.x + .5, d.y + .5, 3, 'p'); this.emit({ k: 'door', open: d.open, x: d.x, y: d.y }); }
    else if (n.k === 'stairs') p.act = { k: 'stairs', t: 0, d: 1.5 };
    else if (n.k === 'help') p.act = { k: 'help', t: 0, d: 3, o: n.o };
    else if (n.k === 'ctrl') { if (this.spk.on > 0 || this.spk.cd > 0) return this.emit({ k: 'no' }); p.act = { k: 'ctrl', t: 0, d: 3 }; }
    else if (n.k === 'radio') p.act = { k: 'radio', t: 0, d: .8 };
    else p.act = { k: 'box', t: 0, d: .9, o: n.o }; }
  give(k) { const p = this.p; if (WEAPON[k]) { p.ws.push({ k, hp: WEAPON[k].max }); if (WEAPON[k].d > WEAPON[this.weapon.k].d) p.w = p.ws.length - 1; } else if (k === 'bottle') p.bottle++; else if (k === 'aid') p.aid++; else if (k === 'drink') { p.sta = 100; p.tired = 0; p.boost = 30; } this.emit({ k: 'get', i: k, n: ITEM[k] }); }
  actDone() { const p = this.p, c = p.act; p.act = null;
    if (c.k === 'aid') { p.aid--; p.hp = Math.min(100, p.hp + 34); this.emit({ k: 'heal' }); }
    if (c.k === 'help' && c.o.st === 'down') { c.o.st = ''; c.o.hp = 34; c.o.safe = 2; this.emit({ k: 'helped', to: c.o.id }); }
    if (c.k === 'radio' && !this.got) { p.radio = 1; this.got = 1; if (!this.rung) this.alarm = 7; this.rung = 1; this.alarmT = 0; this.emit({ k: 'radio' }); }
    if (c.k === 'stairs') { p.st = 'safe'; if (p.radio) this.home = 1; this.emit({ k: 'up' }); this.ended(); }
    if (c.k === 'pry') { c.o.lock = 0; c.o.open = 1; this.fields.clear(); this.gen++; this.emit({ k: 'crash', x: c.o.x, y: c.o.y }); }
    if (c.k === 'ctrl') { this.spk.on = 30; this.spk.tick = 0; this.st.speaker++; this.emit({ k: 'speaker' }); }
    if (c.k === 'box') { const b = c.o, i = b.items.shift(); if (i) this.give(i); if (b.items.length) p.act = { k: 'box', t: 0, d: .9, o: b }; else { b.done = 1; this.st.boxes++; } } }
  // หมดคนที่ยังเล่นอยู่ = จบ · ชนะเมื่อวิทยุถึงบ้าน
  ended() { if (this.over || this.ps.every(p => p.away) || this.ps.some(p => this.on(p)) || this.home && this.ps.some(p => p.st === 'down')) return; this.over = this.home ? 'win' : 'dead'; this.emit({ k: this.over }); }
  bitten(p) { p.hp -= R.bite; p.bit++; this.st.bites++; this.emit({ k: 'bite' }); }
  sight(p) { return p.light ? R.lit : this.lamp(p.x, p.y) ? R.lamp : R.night; }
  fallen(p) { p.hp = 0; p.act = null; p.charge = -1; if (p.radio) { p.radio = 0; this.got = 0; this.m.radio = { x: p.x, y: p.y }; } if (this.co) { p.st = 'down'; p.dn = 45; this.emit({ k: 'downed' }); } else p.st = 'dead'; this.ended(); }
  swing(q) {
    const p = this.p, w = WEAPON[this.weapon.k], cost = (4 + 5 * q) * (p.hc || 1); if (p.cd > 0 || p.grabs.length || p.drag) return; if (p.sta < cost) { p.tired = 1.2; return this.emit({ k: 'tired' }); }
    const z = this.target(this.assist); p.sta -= cost; p.rest = 1; p.cd = .34 + .2 * q; p.swing = .22; p.act = null; this.emit({ k: 'swing', q });
    if (!z) return; p.a = Math.atan2(z.y - p.y, z.x - p.x);
    if (z.down > 0) { p.cd = .8; this.kill(z, 'stomp'); return; }
    const back = w.back && p.sneak && this.armor(z) === 1 && z.st !== 'chase' && z.st !== 'grab' && Math.abs(adiff(Math.atan2(p.y - z.y, p.x - z.x), z.a)) > 1.6;
    if (back) { this.st.back++; this.noise(p.x, p.y, 2, 'p'); this.kill(z, 'back'); } else { { const m = this.armor(z); z.hp -= w.d * (.4 + .6 * q) * (p.str || 1) * m; if (m < 1) this.emit({ k: 'clank', x: z.x, y: z.y }); } z.hit = .18; z.stag = Math.max(z.stag, .3 + .35 * q); this.noise(p.x, p.y, w.noise, 'p'); this.emit({ k: 'hit', x: z.x, y: z.y, q }); this.move(z, Math.cos(p.a) * .25 * (1 + q), Math.sin(p.a) * .25 * (1 + q), .3); if (z.hp <= 0) this.kill(z, 'hit'); else { if (q > .95 && this.rnd() < .35) { z.down = 2.6; this.emit({ k: 'fall', x: z.x, y: z.y }); } if (z.st !== 'chase') { z.st = 'chase'; z.lx = p.x; z.ly = p.y; z.lost = 0; } } }
    if (w.max && --this.weapon.hp <= 0) { this.emit({ k: 'break', n: w.n }); p.ws.splice(p.w, 1); p.w = p.ws.reduce((b, x, i) => WEAPON[x.k].d > WEAPON[p.ws[b].k].d ? i : b, 0); }
  }
  kill(z, how) { z.st = 'dead'; z.hp = 0; z.dt = 0; this.st.kills++; for (const p of this.ps) p.grabs = p.grabs.filter(x => x !== z); this.emit({ k: 'kill', x: z.x, y: z.y, how }); }
  push() {
    const p = this.p; if (p.pushT > 0 && !p.grabs.length) return; const cost = 6 + 9 * Math.max(0, p.grabs.length - 1); if (p.sta < cost) { p.tired = 1.2; return this.emit({ k: 'tired' }); } p.sta -= cost; p.rest = 1; p.pushT = .4; p.charge = -1; p.act = null; this.emit({ k: 'push' });
    const held = p.grabs.slice(), L = held.length ? this.z.filter(z => z.st !== 'dead' && !z.down && hyp(z.x - p.x, z.y - p.y) < 1.7) : this.z.filter(z => z.st !== 'dead' && !z.down && hyp(z.x - p.x, z.y - p.y) < 1.45 && Math.abs(adiff(Math.atan2(z.y - p.y, z.x - p.x), p.a)) < 1.05 && this.los(p.x, p.y, z.x, z.y)).sort((a, b) => hyp(a.x - p.x, a.y - p.y) - hyp(b.x - p.x, b.y - p.y)).slice(0, 2);
    for (const z of L) { for (const q of this.ps) if (q !== p && q.grabs.includes(z)) q.grabs = q.grabs.filter(x => x !== z); const a = Math.atan2(z.y - p.y, z.x - p.x); z.kx = Math.cos(a) * 7; z.ky = Math.sin(a) * 7; z.kt = held.length ? .3 : .22; z.stag = held.length ? 1.7 : 1.1; z.grab = 0; z.st = 'chase'; z.lx = p.x; z.ly = p.y; z.lost = 0; if (this.rnd() < (held.includes(z) ? .65 : .3) + (this.armor(z) < 1 ? .25 : 0)) z.down = 2.8; this.emit({ k: 'shove', x: z.x, y: z.y }); } if (held.length) p.safe = 1.4; p.grabs = [];
  }
  throwTo(dist) { const p = this.p; if (!p.bottle || p.grabs.length) return; const d = Math.max(1, Math.min(cl(dist, 2, 11), this.ray(p.x, p.y, p.a, 12) - .35)); p.bottle--; p.act = null; this.st.bottles++; this.fly.push({ x0: p.x, y0: p.y, x: p.x + Math.cos(p.a) * d, y: p.y + Math.sin(p.a) * d, t: 0, d: .25 + d * .045 }); this.emit({ k: 'throw' }); }
  bandage() { const p = this.p; if (p.aid && p.hp < 100 && !p.act && !p.grabs.length) p.act = { k: 'aid', t: 0, d: 2 }; }
  nextWeapon() { const p = this.p; if (p.ws.length > 1) { p.w = (p.w + 1) % p.ws.length; p.charge = -1; this.emit({ k: 'swap' }); } }

  // i: { mx, my, run, sneak, aim, hold } + คำสั่งครั้งเดียวเรียกตรง
  step(dt, i) { this.stepAll(dt, [i]); }
  stepAll(dt, I) {
    if (this.over) return; this.t += dt;
    this.world(dt);
    this.ps.forEach((p, n) => { this.p = p; if (p.st === 'down') { if (!p.away && (p.dn -= dt) <= 0) { p.st = 'dead'; this.ended(); } else if (!p.away) this.crawl(dt, I[n] || { mx: 0, my: 0 }); } else if (this.on(p)) this.pstep(dt, I[n] || { mx: 0, my: 0 }); });
    this.mob(dt); this.held(dt);
    this.p = this.ps[0];
  }

  // ฝน เสียงตามสาย กันขโมย ขวดที่ลอยอยู่
  world(dt) {
    const wet = this.t > this.rainAt && this.t < this.rainEnd; this.rain = cl(this.rain + (wet ? dt : -dt) / 4, 0, 1);
    if (this.spk.on > 0) { this.spk.on -= dt; this.spk.tick -= dt; if (this.spk.tick <= 0) { this.spk.tick = 1.5; { const s = this.horn || this.m.speaker; this.st.lured += this.noise(s.x, s.y, R.speaker, 'spk', 1); } } if (this.spk.on <= 0) this.spk.cd = 75; } else if (this.spk.cd > 0) this.spk.cd -= dt;
    if (this.alarm > 0) { this.alarm -= dt; if ((this.alarmT -= dt) <= 0) { this.alarmT = 1; this.emit({ k: 'alarm' }); this.noise(this.m.siren.x, this.m.siren.y, R.alarm, 'alarm', 2); } }
    for (const f of this.fly) { f.t += dt; if (f.t >= f.d) { f.done = 1; this.emit({ k: 'glass', x: f.x, y: f.y }); this.noise(f.x, f.y, R.bottle, 'bottle'); } } this.fly = this.fly.filter(f => !f.done);
  }
  armor() { return 1; } broke() { } crawl() { } motor() { return null; } cart() { return null; }
  mob(dt) { for (const z of this.z) { this.p = this.pick(z); this.zstep(z, dt); } this.apart(this.z); }
  // ไม่ให้ยืนซ้อนกัน
  apart(L) {
    for (let a = 0; a < L.length; a++) { const A = L[a]; if (A.st === 'dead' || A.down > 0) continue; for (let b = a + 1; b < L.length; b++) { const B = L[b]; if (B.st === 'dead' || B.down > 0) continue; const dx = B.x - A.x, dy = B.y - A.y, d = hyp(dx, dy); if (d < .62 && d > .001) { const k = (.62 - d) / 2 / d; this.move(A, -dx * k, -dy * k, .28); this.move(B, dx * k, dy * k, .28); } } }
  }
  held(dt) {
    for (const p of this.ps) { this.p = p; if (p.grabs.length) { const lim = p.grabs.length > 1 ? R.grab2 : R.grab; for (const z of p.grabs) z.grab += dt; if (Math.max(...p.grabs.map(z => z.grab)) >= lim) { this.bitten(p); p.safe = 1.3; for (const z of p.grabs) { const a = Math.atan2(z.y - p.y, z.x - p.x); z.grab = 0; z.st = 'chase'; z.stag = 1.4; z.kx = Math.cos(a) * 5; z.ky = Math.sin(a) * 5; z.kt = .2; } p.grabs = []; if (p.hp <= 0) this.fallen(p); } } }
  }

  // หนึ่งก้าวของผู้เล่นหนึ่งคน · หน้าเว็บใช้ตัวเดียวกันเดาล่วงหน้า
  pstep(dt, i) {
    const p = this.p;
    for (const k of ['cd', 'safe', 'tired', 'swing', 'pushT', 'boost']) if (p[k] > 0) p[k] -= dt;
    // เดิน
    if (p.bike && !(p.pas > 1)) { i.sneak = 0; i.hold = false; i.aim = null; } const cart = p.bike && this.cart(p); if (cart) i.run = 0; p.sneak = i.sneak ? 1 : 0; let l = hyp(i.mx, i.my); if (l > 1) { i.mx /= l; i.my /= l; l = 1; } const held = p.grabs.length > 0, car = p.bike && this.motor(p); if (p.act && (l > .3 || held)) { p.act = null; }
    if (car) l = this.drive(car, dt, i, l); else if (l > .1 && !p.act) { let run = i.run && !p.norun && !p.drag && !p.sneak && p.sta > 0 && !p.wind && p.charge < 0; if (p.sta <= 0) p.wind = 1; let v = p.sneak ? R.sneak : run ? R.run : R.walk * (l < .5 ? .6 : 1); if (cart) v = this.haste(cart) * (l < .5 ? .6 : 1); else if (p.bike) v = R.bike[run ? 1 : 0] * (l < .5 ? .6 : 1) * (this.m.floor[Math.floor(p.y) * this.m.W + Math.floor(p.x)] === 'grass' ? .75 : 1); if (p.charge >= 0) v *= .6; if (held) v *= .12; if (p.drag) v *= .5; if (p.hp < 40) v *= .88; if (p.slow) v *= p.slow; if (p.wd) v *= p.wd; if (p.cd > 0) v *= .6; const n = v / l; this.move(p, i.mx * n * dt, i.my * n * dt, .3); p.walk += v * dt; p.mv = cart ? 'cart' : p.bike ? 'bike' : p.sneak ? 'sneak' : run ? 'run' : 'walk'; if (run) { p.sta = Math.max(0, p.sta - 5 * dt * (p.boost > 0 ? .5 : 1) * (p.ec || 1) * (p.bike ? .4 : 1)); p.rest = Math.max(p.rest, .8); }
      p.stepT -= dt; if (p.stepT <= 0) { p.stepT = p.mv === 'run' ? .3 : p.mv === 'walk' ? .45 : p.mv === 'bike' ? .5 : .7; const r = R.steps[p.mv] * (p.bike ? 1 : p.soft || 1); this.noise(p.x, p.y, r, 'p', 0, 1); this.emit({ k: 'step', m: p.mv }); } } else { p.mv = 'still'; p.stepT = Math.min(p.stepT, .15); }
    if (p.wind && p.sta > 25) p.wind = 0; if (p.rest > 0) p.rest -= dt; else p.sta = Math.min(100, p.sta + 16 * (p.regen || 1) * dt);
    if (i.aim != null) p.a = i.aim; else if (l > .1) p.a += adiff(Math.atan2(i.my, i.mx), p.a) * Math.min(1, dt * 14);
    if (i.hold && !held && !p.drag && p.cd <= 0) { p.charge = p.charge < 0 ? 0 : Math.min(1, p.charge + dt / R.charge); } else if (!i.hold && p.charge >= 0) { const q = p.charge; p.charge = -1; this.swing(q); } if (held) p.charge = -1;
    if (p.act) { p.act.t += dt; if (p.act.k === 'pry' && (p.act.tick -= dt) <= 0) { p.act.tick = 1.1; this.noise(p.act.o.x + .5, p.act.o.y + .5, p.act.r || R.pry, 'p'); this.emit({ k: 'pry' }); } if (p.act.t >= p.act.d) this.actDone(); }
    this.assist = i.assist || .14; p.goal = this.got || this.home ? 2 : p.y > 52.4 || p.y < 40 || p.x > 27.5 ? 1 : Math.min(1, p.goal);
  }
  // ผู้ติดเชื้อสนใจใคร: คนที่จับอยู่ หรือคนที่ใกล้สุด
  pick(z) { if (z.st === 'grab' && z.by && this.on(z.by)) return z.by; let b = NOBODY, d = 1e9; for (const p of this.ps) { if (!this.on(p)) continue; const q = hyp(p.x - z.x, p.y - z.y) - (z.by === p ? 1 : 0); if (q < d) { d = q; b = p; } } return b; }
  get goal() { return this.p.goal; }

  // ---------- ผู้ติดเชื้อ ----------
  zstep(z, dt) {
    const p = this.p; if (z.st === 'dead') { z.dt += dt; return; } for (const k of ['stag', 'voice', 'lure', 'hit']) if (z[k] > 0) z[k] -= dt; if (z.kt > 0) { z.kt -= dt; this.move(z, z.kx * dt, z.ky * dt, .28); }
    if (z.down > 0) { z.down -= dt; return; }
    const dx = p.x - z.x, dy = p.y - z.y, d = hyp(dx, dy), da = Math.atan2(dy, dx);
    // มองเห็น: ต้องเห็นต่อเนื่องครู่หนึ่ง ใกล้ยิ่งเร็ว
    let rg = this.sight(p); if (p.sneak && !p.light) rg *= .7; if (this.rain > .5) rg *= R.rainS; if (z.st === 'chase') rg = Math.max(rg, 8);
    z.see = d < rg && (Math.abs(adiff(da, z.a)) < R.cone || d < .9 || z.st === 'chase' && d < 3) && this.los(z.x, z.y, p.x, p.y) ? 1 : 0;
    if (z.stag > 0) return;
    if (z.st === 'grab') { z.a = da; if (!p.grabs.includes(z)) z.st = 'chase'; return; }
    if (z.see && z.st !== 'chase') { z.aware += dt * (d < 2.5 ? 6 : 1 + 2.2 * (1 - d / rg)); if (z.aware >= .7) { z.st = 'chase'; z.lost = 0; z.lure = 0; z.bang = 0; this.st.seen++; if (z.voice <= 0) { z.voice = 9; this.emit({ k: 'cry', x: z.x, y: z.y }); this.noise(z.x, z.y, R.voice, z.id); } } else if (z.st === 'idle') z.a += adiff(da, z.a) * dt * 3; } else if (!z.see) z.aware = Math.max(0, z.aware - dt * .5);
    if (z.st === 'chase') {
      if (z.see) { z.lx = p.x; z.ly = p.y; z.lost = 0; } else { z.lost += dt; if (z.lost < .5) { z.lx = p.x; z.ly = p.y; } if (hyp(z.lx - z.x, z.ly - z.y) < .7 || z.lost > 6) { z.st = 'inv'; z.tx = z.lx; z.ty = z.ly; z.t = 0; z.aware = 0; return; } }
      if (d < .85 && p.safe <= 0 && this.clear(z.x, z.y, p.x, p.y)) { z.st = 'grab'; z.by = p; z.grab = 0; p.grabs.push(z); this.emit({ k: 'grab' }); return; }
      return this.go(z, z.lx, z.ly, R.slow * z.spd, dt);
    }
    if (z.bang > 0) { z.bang -= dt; z.a = Math.PI / 2; z.bash -= dt; if (z.bash <= 0) { z.bash = 1.1 + this.rnd() * .7; this.emit({ k: 'bang', x: z.x, y: z.y }); } return; }
    if (z.st === 'inv') {
      if (!z.t && hyp(z.tx - z.x, z.ty - z.y) > .8) { const ox = z.x, oy = z.y; this.go(z, z.tx, z.ty, R.inv * z.spd, dt); if (hyp(ox - z.x, oy - z.y) < .2 * dt) { z.stuck = (z.stuck || 0) + dt; if (z.stuck > 6) z.t = .01; } return; }
      z.t += dt; z.a += Math.sin(z.t * 1.3 + z.id) * dt * 1.6; if (z.t > (z.lure > 0 ? 99 : 9 + z.id % 7) || z.t > 1 && z.lure <= 0 && z.wasL) { z.st = 'idle'; z.t = 0; z.stuck = 0; } z.wasL = z.lure > 0; return;
    }
    z.t -= dt; if (z.t <= 0) { z.t = 2 + this.rnd() * 5; if (this.rnd() < .45) { const a = this.rnd() * TAU, r = 1 + this.rnd() * 2.5; z.wx = z.x + Math.cos(a) * r; z.wy = z.y + Math.sin(a) * r; if (!this.clear(z.x, z.y, z.wx, z.wy)) z.wx = null; } else { z.wx = null; z.ta = this.rnd() * TAU; } }
    if (z.wx != null) { if (hyp(z.wx - z.x, z.wy - z.y) < .2) z.wx = null; else this.go(z, z.wx, z.wy, R.wander, dt); } else if (z.ta != null) z.a += adiff(z.ta, z.a) * dt * 1.2;
  }
  // ทุบพร้อมกันได้ 3 ตัว
  strike(z, dr, X, Y, dt) { if ((dr.by = (dr.byT === this.t ? dr.by : 0) + 1) > 3) return; dr.byT = this.t; dr.hp -= R.door * dt; z.bash -= dt; if (z.bash <= 0) { z.bash = 1; this.emit({ k: 'bang', x: X, y: Y }); this.knock(X + .5, Y + .5, z.id); } if (dr.hp <= 0) { dr.broken = 1; this.broke(dr); this.fields.clear(); this.gen++; this.emit({ k: 'crash', x: X, y: Y }); } }
  knock(x, y, id) { this.noise(x, y, R.bash, id); }
  go(z, tx, ty, v, dt) {
    const w = this.way(z, tx, ty); if (!w) return; const X = Math.floor(w[0]), Y = Math.floor(w[1]), a = Math.atan2(w[1] - z.y, w[0] - z.x); z.a += adiff(a, z.a) * Math.min(1, dt * 7);
    if (this.shut(X, Y)) { const dr = this.wall(X, Y); if (hyp(X + .5 - z.x, Y + .5 - z.y) < 1.05) return this.strike(z, dr, X, Y, dt); }
    const l = hyp(w[0] - z.x, w[1] - z.y) || 1, s = Math.min(v * dt, l), ox = z.x, oy = z.y; this.move(z, (w[0] - z.x) / l * s, (w[1] - z.y) / l * s, .28); z.walk += hyp(z.x - ox, z.y - oy);
  }
}
const SIM = { Game, NOBODY, R, hyp, cl, WEAPON, ITEM, adiff }; if (typeof module !== 'undefined') module.exports = SIM; else root.SIM = SIM;
})(typeof window !== 'undefined' ? window : globalThis);
