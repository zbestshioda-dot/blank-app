// โลกย่านแรกของเพื่อนกลุ่มหนึ่ง (ขั้น C ออนไลน์) ต่อจาก world.js · ทุกคนได้สภาพเมืองทั้งหมดตอนเข้า แล้วได้เฉพาะที่เปลี่ยน
// ของในตัว ท้อง และเชื้อ ส่งให้เจ้าตัวคนเดียว · ของในตู้ที่ยังค้นไม่ถึงส่งแค่จำนวน
const { World, HOLD, DT, r2, r32, num } = require('./world.js'), { Town, isW, T } = require('../public/js/town/sim.js'), { I, RCP, DAY } = require('../public/js/town/items.js'), { adiff } = require('../public/js/sim.js'), { WK, BODY } = require('../public/js/town/net.js'), { PS } = require('../public/js/net.js'), { mask, rude } = require('./words.js'), hyp = Math.hypot;
const ALL = { day: 1, power: 1, tapoff: 1, omen: 1, goal: 1, sign: 1, speaker: 1, dead: 1, downed: 1, helped: 1 }, HUSH = ['tired', 'no', 'get', 'heal', 'swap', 'open', 'found', 'made', 'ate', 'place', 'ditch', 'break', 'cutself', 'guard', 'sprain', 'sleep', 'woke', 'up1', 'note', 'stage', 'scratch', 'bite'], CMD = new Set(['close', 'take', 'all', 'put', 'drop', 'dropw', 'arm', 'ditch', 'belt', 'use', 'quick', 'craft', 'use2', 'sign', 'cut', 'wake']);
// พิมพ์คุย: ได้ยินไกลกี่ช่อง และผู้ติดเชื้อได้ยินไกลแค่ไหน (กระซิบ พูด ตะโกน วิทยุ) · เจ้าของหายไปนานเท่านี้ คนที่เล่นมากสุดรับช่วงได้
const cry = 12, HEAR = [3, 12, 30, 12], LOUD = [0, 4, 30, 4], AWAY = 30 * 864e5, STAY = 15, POINT = 18, line = (v, n = 60) => typeof v !== 'string' ? '' : v.replace(/[\p{C}\s]+/gu, ' ').trim().slice(0, n), clean = s => { const n = String(s || '').replace(/[^\p{L}\p{M}\p{N} ]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 14); return rude(n) ? '' : n; };
class TownWorld extends World {
  constructor(id, seed, hard = 1) { super(id, seed); if (hard !== 1) this.g.level(hard); }
  make(seed) { return new Town(seed, 1); } static read(o) { return Town.unpack(o); }
  pack() { return { ...super.pack(), kind: 'town', by: this.by, owner: this.owner, lock: this.lock, seats: this.seats.map(s => ({ id: s.id, token: s.token, name: s.name, out: s.out, seen: s.send ? Date.now() : s.seen, play: Math.round(s.play || 0) })) }; }
  static unpack(o) { const w = super.unpack(o); w.by = o.by; w.owner = o.owner || Math.min(...w.seats.map(s => s.id)); w.lock = o.lock ? 1 : 0; for (const s of w.seats) { s.seen = s.seen || Date.now(); s.play = s.play || 0; } return w; }
  // คนที่ขอรับช่วงเมืองได้ตอนนี้ · 0 = เจ้าของยังมาอยู่
  heir() { const now = Date.now(), o = this.seats.find(s => s.id === this.owner); if (!o || o.send || now - (o.seen || now) < AWAY) return 0; const L = this.seats.filter(s => s !== o && !s.out && (s.send || now - (s.seen || 0) < AWAY)).sort((a, b) => (b.play || 0) - (a.play || 0)); return L.length ? L[0].id : 0; }
  // คนที่ถูกให้ออกเข้าไม่ได้จนกว่าเจ้าของเมืองจะให้กลับ · ล็อกแล้วคนใหม่เข้าไม่ได้ คนเดิมเข้าได้
  door(token) { const s = token && this.seats.find(s => s.token === token); return s ? s.out ? 4005 : 0 : this.lock ? 4006 : 0; }
  sit(s) { const n = this.g.ps.length; super.sit(s); if (!n) return; const g = this.g, o = g.p; g.p = s.p; for (const [k, c] of [['school', 1], ['broom', 1], ['water', 1], ['can', 1]]) g.gain(s.p, g.mk(k, c)); g.p = o; }
  join(token, send, name) { if (this.door(token)) return null; const had = this.seats.some(s => s.token === token), s = super.join(token, send); if (!s) return null; name = clean(name); if (name) s.name = name; if (!this.owner) this.owner = s.id; s.full = 1; s.stay = 0; s.bs = s.vs = ''; s.talk = 0; this.g.crewUp(); if (!had) this.g.jot(s.id, 'in'); return s; }
  // หลุดหรือปิดเกมตอนกำลังถูกไล่ ถูกจับ หรือล้ม: ตัวละครยืนต่อ 15 วินาทีและจนกว่าจะหลุดจากมือมัน ผลักเองได้ · ไม่มีภัยใกล้ตัวหายไปทันที
  hunted(p) { return p.st === 'down' || p.st !== 'dead' && (p.grabs.length > 0 || this.g.z.some(z => z.st === 'chase' && hyp(z.x - p.x, z.y - p.y) < 14)); }
  idle(s) { if (s.p.away || s.stay) return; if (!s.out && this.hunted(s.p)) s.stay = this.g.t + STAY; else s.p.away = 1; }
  stay() { return this.seats.some(s => s.stay); }
  guard() { const g = this.g; for (const s of this.seats) if (s.stay) { const p = s.p; if (p.st === 'dead' || g.t >= s.stay && !p.grabs.length && p.st !== 'down') { s.stay = 0; p.away = 1; p.act = null; g.ended(); } else if (p.grabs.length && !p.st && g.t >= (s.auto || 0)) { s.auto = g.t + 1.2; g.p = p; g.push(); } } }
  say(s, m) { super.say(s, m); if (s.stay && s.send && !s.p.away) s.stay = 0; }
  leave(s, send) { const was = s.send === send, p = s.p, on = was && !p.away && !s.out && this.hunted(p), L = p.grabs; super.leave(s, send); if (on) { p.away = 0; p.grabs = L; for (const z of L) z.st = 'grab'; s.stay = s.stay || this.g.t + STAY; } if (was) { s.seen = Date.now(); s.p.slp = 0; s.p.open = null; } }
  // คำสั่งของเจ้าของเมือง · ให้ใครออกแล้วล็อกเมืองด้วย ไม่งั้นเขาเข้าใหม่ด้วยลิงก์เดิมได้ทันที · ตัวละครและของเขายังเก็บไว้
  host(s, v) {
    if (v && v.c === 'claim') { if (this.heir() !== s.id) return; this.owner = s.id; this.by = ''; this.g.jot(s.id, 'host'); this.hot = 1; return; }
    if (s.id !== this.owner || !v || typeof v !== 'object') return; if (v.c === 'lock') { this.lock = v.on ? 1 : 0; this.hot = 1; return; } const q = this.seats.find(q => q.id === v.id); if (!q || q === s) return;
    if (v.c === 'kick' && !q.out) { q.out = 1; this.lock = 1; this.g.jot(q.id, 'kick'); const f = q.send; if (f) { this.leave(q, f); if (f.close) f.close(4005); } } else if (v.c === 'back') q.out = 0; else if (v.c === 'give' && !q.out) { this.owner = q.id; this.by = ''; this.g.jot(q.id, 'host'); } else return; this.hot = 1;
  }
  act(s, k) {
    const g = this.g, p = s.p, c = Array.isArray(k) ? k[0] : k, v = Array.isArray(k) ? k[1] : null; g.p = p;
    if (c === 'host') return this.host(s, v); if (c === 'memo') { const t = mask(line(v)); if (!t || g.t < (s.memo || 0)) return; s.memo = g.t + 5; g.jot(s.id, 'memo', t); return; }
    if (c === 'reborn') { if (p.st !== 'dead') return; s.p = g.reborn(p); g.jot(s.id, 'new'); s.p.tol = .3; s.p.away = 0; s.bs = s.vs = ''; return; }
    if (c === 'yield') { if (p.st === 'down') g.die(p); return; }
    if (c === 'word') { if (p.st === 'dead' || !Number.isInteger(v) || v < 0 || v > 7 || g.t < s.talk) return; s.talk = g.t + 1.5; g.emit({ k: 'word', w: v }); { g.noise(p.x, p.y, p.st ? 10 : 4, 'p'); g.ev[g.ev.length - 1].mute = 1; } return; }
    if (c === 'chat') { const [r, x] = Array.isArray(v) ? v : [], t = mask(line(x, 80)); if (!t || p.st === 'dead' || !Number.isInteger(r) || r < 0 || r > 3 || g.t < (s.chat || 0) || r === 3 && !g.tuned(p)) return; s.chat = g.t + 1; if (r === 3) p.rad = Math.max(.5, p.rad - T.call); g.emit({ k: 'chat', v: r, t }); if (LOUD[r]) { g.noise(p.x, p.y, LOUD[r], 'p'); g.ev[g.ev.length - 1].mute = 1; } return; }
    // ชี้จุดบนพื้น: เงียบ เห็นเฉพาะเพื่อนที่มองเห็นคนชี้
    if (c === 'point') { const [x, y] = Array.isArray(v) ? v : []; if (p.st === 'dead' || p.slp || !Number.isFinite(x) || !Number.isFinite(y) || hyp(x - p.x, y - p.y) > POINT || g.t < (s.pt || 0)) return; s.pt = g.t + .8; g.emit({ k: 'point', x, y }); return; }
    if (!g.on(p)) return; if (c === 'do') { const m = this.fix(p, v); if (m) g.do(m); return; }
    if (p.slp) p.slp = 0; if (c === 'light' && !p.light && p.batt <= 0) return; super.act(s, k);
  }
  // คำสั่งจากหน้าเว็บ: รับเฉพาะที่รู้จัก · หน้าเว็บบอกชื่อของที่กดมาด้วย (k) เพราะลำดับอาจขยับไปแล้วระหว่างทาง
  fix(p, v) {
    if (!v || typeof v !== 'object' || !CMD.has(v.c)) return null; const m = { c: v.c }, k = typeof v.k === 'string' && Object.hasOwn(I, v.k) ? v.k : null, at = (L, i) => !L || !Number.isInteger(i) || i < 0 ? -1 : !k || L[i] && L[i].k === k ? L[i] ? i : -1 : L.findIndex(e => e.k === k);
    if (v.c === 'take') { const b = this.g.bx(p.open); m.n = at(b && b.items && b.items.slice(0, b.n), v.n); return m.n < 0 ? null : m; }
    if (['put', 'drop', 'use'].includes(v.c)) { m.i = at(p.inv, v.i); if (v.one) m.one = 1; return m.i < 0 ? null : m; } if (['dropw', 'arm'].includes(v.c)) { m.i = at(p.ws, v.i); return m.i < 0 ? null : m; }
    if (v.c === 'belt' || v.c === 'quick') { if (!Number.isInteger(v.s) || v.s < 0 || v.s > 3) return null; m.s = v.s; if (v.c === 'belt') m.k = k; return m; } if (v.c === 'craft') { if (!RCP.some(r => r.id === v.id)) return null; m.id = v.id; } return m;
  }
  tick() { this.guard(); for (const s of this.seats) if (s.send) s.play = (s.play || 0) + DT; if (this.seats.some(s => s.send) && this.g.ps.every(p => p.away) && !this.seats.some(s => s.q.length)) { this.empty = 0; if (++this.n % 20 === 0) for (const s of this.seats) if (s.send) this.view(s, [], 'null'); return; } super.tick(); }

  // ---------- สภาพเมือง: เทียบกับที่ส่งไปแล้ว ----------
  dv(d) { return (d.open ? 1 : 0) | (d.broken ? 2 : 0) | (d.lock ? 4 : 0) | (d.br ? 8 : 0) | (d.cur ? 16 : 0) | d.bd << 5 | Math.ceil(d.hp / 25) << 8 | Math.ceil(d.max / 25) << 16; }
  bv(b) { return b.items ? [b.n, b.items.length, b.items.slice(0, b.n)] : 0; }
  misc() { const g = this.g, L = this.seats.filter(s => s.send); return { on: g.on1 ? 1 : 0, tap: g.ck < g.tap ? 1 : 0, base: g.base, goal: g.step1, lives: g.lives, spk: g.spk.on > 0 ? 30 : 0, cd: g.spk.cd > 0 && g.spk.on <= 0 ? 75 : 0, rain: g.ck > g.rainAt && g.ck < g.rainEnd ? 1 : 0, bx: g.st.boxes, made: g.st.made, crew: L.length, bed: L.filter(s => s.p.slp).length, host: this.owner, lock: this.lock || 0, heir: this.heir(), hd: g.hard, here: L.map(s => s.id), out: this.seats.filter(s => s.out).map(s => s.id), names: Object.fromEntries(this.seats.filter(s => s.name).map(s => [s.id, s.name])) }; }
  world() {
    const g = this.g, m = g.m, P = this.sn || (this.sn = { of: g, d: [], b: [], q: new Map(), t: new Map(), g: 0, l: 0, w: [], map: new Uint8Array(4096), s: '' }), w = {}; let any = 0; const add = (k, v) => { (w[k] = w[k] || []).push(v); any = 1; };
    m.doors.forEach((d, i) => { const v = this.dv(d); if (P.d[i] !== v) { P.d[i] = v; add('d', [i, v]); } }); const L = g.ps.filter(p => !p.away), all = !P.b.length, turn = this.n >> 1;
    m.boxes.forEach((b, i) => { if (!all && (turn + i) % 40 && !L.some(p => Math.abs(b.x - p.x) < 10 && Math.abs(b.y - p.y) < 10)) return; const v = this.bv(b), s = v ? JSON.stringify(v) : ''; if ((P.b[i] || '') !== s) add('b', v ? [i, ...v] : [i]); P.b[i] = s; });
    for (const [k, S, f] of [['q', g.piles, q => [q.id, r2(q.x), r2(q.y), q.mine ? 1 : 0, q.items]], ['t', g.things, t => [t.id, t.k, r2(t.x), r2(t.y), Math.floor(t.n), t.on ? 1 : 0]]]) { const M = P[k], live = new Set(); for (const o of S) { live.add(o.id); const v = f(o), s = JSON.stringify(v); if (M.get(o.id) !== s) { M.set(o.id, s); add(k, v); } } for (const id of M.keys()) if (!live.has(id)) { M.delete(id); add(k, [id]); } }
    for (const l of g.log) if (l[0] > P.l) { P.l = l[0]; add('l', l); } while (P.g < g.gone.length) add('g', g.gone[P.g++]); m.taps.concat(m.fish).forEach((t, i) => { const v = t.n ?? (t.k === 'tap' ? t.gas : t.left); if (P.w[i] !== v) { P.w[i] = v; add('w', [i, v]); } });
    for (let i = 0; i < 4096; i++) if (g.map[i] && !P.map[i]) { P.map[i] = 1; add('m', i); } const s = JSON.stringify(this.misc()); if (s !== P.s) { P.s = s; w.s = JSON.parse(s); any = 1; } return any ? w : null;
  }
  full() { const o = this.sn; this.sn = null; const g = this.g, map = g.map, w0 = (() => { g.map = new Uint8Array(4096); const w = this.world(); g.map = map; return w; })(); this.sn = o; let h = ''; for (let i = 0; i < 512; i++) { let b = 0; for (let j = 0; j < 8; j++) b |= map[i * 8 + j] << j; h += b.toString(16).padStart(2, '0'); } return { ...w0, full: 1, map: h }; }
  glob(s, m, w) { m.h = [r2(this.g.ck), this.g.rain > .5 ? 1 : 0]; if (s.full) { s.full = 0; m.w = this.full(); } else if (w !== 'null') m.w = JSON.parse(w); }
  // ของในตัวและร่างกาย: ส่งเมื่อเปลี่ยนพอจะเห็น
  mine(s, m) {
    const p = s.p, b = {}; for (const [k, q] of BODY) b[k] = q && typeof p[k] === 'number' ? Math.round(p[k] / q) * q : p[k]; for (const k of ['water', 'food', 'wake', 'batt']) if (p[k] > 0 && !b[k]) b[k] = 1; if (p.wound && !b.wound) b.wound = 1; b.inf = p.inf < 0 ? -1 : p.inf < DAY ? Math.min(DAY - 1, Math.round(p.inf / 60) * 60) : p.inf < DAY * 2 ? DAY + 1 : DAY * 2 + 1; b.slow = r2(p.slow || 1); b.regen = r2(p.regen || 1); b.days = p.days == null ? null : r2(p.days); const z = this.g.z.find(z => z.me && z.pid === p.id && z.st !== 'dead'); b.corpse = z ? [Math.round(z.x / 4) * 4, Math.round(z.y / 4) * 4] : null; b.leg = r2(p.leg > 2 ? 3 : p.leg > 0 ? 1 : 0);
    const B = JSON.stringify(b), v = JSON.stringify([p.inv, p.ws, p.belt, p.read]); if (B !== s.bs) { s.bs = B; m.b = b; } if (v !== s.vs) { s.vs = v; m.v = JSON.parse(v); }
  }
  org(e) { return [Math.floor(e.x) - 60, Math.floor(e.y) - 60]; } all(e) { return ALL[e.k]; } own(e) { return HUSH.includes(e.k); }
  row(q) { const w = q.ws[q.w] || q.ws[0], r = [q.id, r32(q.x), r32(q.y), Math.round(adiff(q.a, 0) * 32), PS.indexOf(q.st) | (q.light ? 4 : 0) | (q.sneak ? 8 : 0) | (q.slp ? 16 : 0) | (q.swing > 0 ? 32 : 0) | (q.pushT > .1 ? 64 : 0) | (q.grabs.length ? 128 : 0) | (q.torch > 0 ? 256 : 0) | (q.bag ? 512 : 0) | (q.arm ? 1024 : 0) | (this.g.works(q) ? 2048 : 0) | (q.haul ? 4096 : 0) | (q.by ? 8192 : 0) | (this.seats.some(s => s.p === q && s.stay) ? 16384 : 0), WK.indexOf(w.k)]; if (q.st === 'down') r.push(Math.ceil(q.dn)); return r; }
  // คำพูด: ใกล้พอก็ได้ยินจากตัวเขา ไกลกว่านั้นต้องมาทางวิทยุ ซึ่งไม่บอกว่าเขาอยู่ไหน
  heard(s, e, eye, m) { const g = this.g, q = g.ps.find(q => q.id === e.pid); if (!q) return; const o = { k: 'chat', pid: e.pid, v: e.v, t: e.t }; if (e.pid !== s.id) { o.far = 1; const d = hyp(q.x - eye.x, q.y - eye.y); if (d <= HEAR[e.v]) { o.px = r2(q.x); o.py = r2(q.y); } else if (e.v !== 3 || s.p.st === 'dead' || !g.tuned(s.p)) return; } m.e.push(o); }
  pass(s, e, eye, m) { if (e.k === 'chat') return this.heard(s, e, eye, m); if (e.k === 'point') { const q = this.g.ps.find(q => q.id === e.pid); if (q && (q === s.p || hyp(q.x - eye.x, q.y - eye.y) < 24 && this.g.los(eye.x, eye.y, q.x, q.y))) m.e.push({ k: 'point', pid: e.pid, far: q === s.p ? 0 : 1, x: r2(e.x), y: r2(e.y) }); return; } if (e.k === 'word' && e.pid !== s.id) { const q = this.g.ps.find(q => q.id === e.pid); if (!q || hyp(q.x - eye.x, q.y - eye.y) > cry) return; } super.pass(s, e.k === 'stage' || e.k === 'note' || !e.where || e.pid === s.id ? e : { ...e, where: undefined }, eye, m); }
}
void HOLD; void num; void isW;
module.exports = { TownWorld, clean };
