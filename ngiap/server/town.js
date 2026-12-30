// โลกย่านแรกของเพื่อนกลุ่มหนึ่ง (ขั้น C ออนไลน์) ต่อจาก world.js · ทุกคนได้สภาพเมืองทั้งหมดตอนเข้า แล้วได้เฉพาะที่เปลี่ยน
// ของในตัว ท้อง และเชื้อ ส่งให้เจ้าตัวคนเดียว · ของในตู้ที่ยังค้นไม่ถึงส่งแค่จำนวน
const { World, HOLD, r2, r32, num } = require('./world.js'), { Town, isW } = require('../public/js/town/sim.js'), { I, RCP, DAY } = require('../public/js/town/items.js'), { adiff } = require('../public/js/sim.js'), { WK, BAGS, BODY } = require('../public/js/town/net.js'), BK = require('../public/js/town/bike.js'), MT = require('../public/js/town/motor.js'), BT = require('../public/js/town/boat.js'), FM = require('../public/js/town/farm.js'), EL = require('../public/js/town/elec.js'), HN = require('../public/js/town/hen.js'), VO = require('../public/js/town/voice.js'), SR = require('../public/js/town/serit.js'), WD = require('../public/js/town/ward.js'), SH = require('../public/js/town/stash.js'), SU = require('../public/js/town/solar.js'), DG = require('../public/js/town/dog.js'), { PS } = require('../public/js/net.js'), hyp = Math.hypot;
const TRAIT = require('../public/js/town/trait.js');
const ALL = { day: 1, power: 1, tapoff: 1, omen: 1, goal: 1, sign: 1, speaker: 1, dead: 1, downed: 1, helped: 1, eve: 1, far: 1, flick: 1, fire: 1, air: 1, hush: 1, finale: 1, flood: 1, ship: 1, ward: 1, sky: 1 }, HUSH = ['sun', 'swim', 'zap', 'dog', 'tired', 'no', 'get', 'heal', 'swap', 'open', 'found', 'made', 'ate', 'place', 'ditch', 'break', 'cutself', 'guard', 'sprain', 'sleep', 'woke', 'up1', 'note', 'stage', 'scratch', 'bite', 'chill', 'dry', 'rested', 'washed', 'pin', 'pinned', 'tune', 'lvl', 'job', 'book', 'ride', 'fell', 'fixed', 'car', 'farm', 'gen', 'empty', 'loaded', 'learnt', 'know', 'paper', 'trait', 'growl', 'coop', 'ship1', 'ward1', 'cured'], CMD = new Set(['close', 'take', 'all', 'stash', 'put', 'drop', 'dropw', 'arm', 'ditch', 'belt', 'unwear', 'use', 'quick', 'craft', 'use2', 'sign', 'cut', 'wake', 'pin', 'unpin', 'job', 'trait', 'bookw', 'bookr', 'gas', 'dent', 'haul', 'unhaul', 'air', 'dial', 'sail', 'fly']);
// ข้อความของผู้เล่น: ตัดตัวควบคุม อีโมจิ สระซ้อน เหลือ 80 ตัว และปิดคำหยาบแรงๆ
const RUDE = /ควย|เหี้ย(?!ม)|เย็ด|แตด|(?<!เ)หี(?![บ่้๊๋])|(ไอ้|อี)สัตว์|สัส|ส้นตีน|\b(fuck|shit|bitch|cunt)\w*/gi, HEAR = [12, 3, 30], words = s => typeof s !== 'string' ? '' : [...s.slice(0, 400).replace(/[\p{C}\p{Zl}\p{Zp}\p{Extended_Pictographic}]/gu, m => /[\p{Cc}\p{Zl}\p{Zp}]/u.test(m) ? ' ' : '').replace(/(\p{M}{3})\p{M}+/gu, '$1').replace(/\s+/g, ' ').trim()].slice(0, 80).join('').replace(RUDE, m => '*'.repeat([...m].length));
const cry = 12, clean = s => String(s || '').replace(/[^\p{L}\p{M}\p{N} ]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 14);
class TownWorld extends World {
  make(seed) { return new Town(seed, 1); } tune(o) { this.g.tune(o); } static read(o) { return Town.unpack(o); }
  pack() { return { ...super.pack(), kind: 'town', key: this.key, host: this.host, lock: this.lock, seats: this.seats.map(s => ({ id: s.id, token: s.token, name: s.name, out: s.out })) }; }
  static unpack(o) { const w = super.unpack(o); w.key = o.key; w.host = o.host; w.lock = o.lock; return w; }
  // เจ้าของห้อง = คนที่กดสร้าง (ถือ key ตั้งแต่ตอนสร้าง) · เซฟเก่าไม่มี: คนแรกที่เข้า
  get boss() { return this.host || (this.seats[0] || {}).id || 0; }
  sit(s) { const n = this.g.ps.length; super.sit(s); if (!n) return; const g = this.g, o = g.p; g.p = s.p; for (const [k, c] of [['school', 1], ['broom', 1], ['water', 1], ['can', 1]]) g.gain(s.p, g.mk(k, c)); g.p = o; }
  join(token, send, name) { const was = this.seats.find(s => s.token === token), had = !!was; if (was && was.out) return 4005; if (!was && this.lock && !(this.key && token === this.key)) return 4006; const s = super.join(token, send); if (!s) return null; if (!had && this.key && token === this.key) this.host = s.id; name = clean(name); if (name) s.name = name; s.full = 1; s.bs = s.vs = ''; s.talk = 0; this.g.crewUp(); if (!had) this.g.jot(s.id, 'in'); return s; }
  leave(s, send) { const was = s.send === send; super.leave(s, send); if (was) { BT.leave(this.g, s.p); s.p.slp = 0; s.p.open = null; this.g.undrag(s.p); if (s.p.by) { const q = this.g.ps.find(q => q.id === s.p.by); if (q) this.g.undrag(q); s.p.by = 0; } } }
  act(s, k) {
    const g = this.g, p = s.p, c = Array.isArray(k) ? k[0] : k, v = Array.isArray(k) ? k[1] : null; g.p = p;
    if (c === 'reborn') { if (p.st !== 'dead') return; s.p = g.reborn(p); g.jot(s.id, 'new'); s.p.tol = .3; s.p.away = 0; s.bs = s.vs = ''; return; }
    if (c === 'kick' || c === 'lock' || c === 'own') return this.rule(s, c, v);
    if (c === 'yield') { if (p.st === 'down') g.die(p); return; }
    if (c === 'word') { if (p.st === 'dead' || !Number.isInteger(v) || v < 0 || v > 7 || g.t < s.talk) return; s.talk = g.t + 1.5; g.emit({ k: 'word', w: v }); if (!p.st) { g.noise(p.x, p.y, 4, 'p'); g.ev[g.ev.length - 1].mute = 1; } return; }
    // ชี้จุดบนพื้น: เงียบ ไม่มีเสียง · ชี้ได้เท่าที่ตาเห็น เลยกำแพงไม่ได้
    if (c === 'point') { if (p.st && p.st !== 'down' || p.slp || !Array.isArray(v) || ![0, 1, 2].includes(v[0]) || !Number.isFinite(v[1]) || !Number.isFinite(v[2]) || g.t < (s.pt || 0)) return; const a = Math.atan2(v[2] - p.y, v[1] - p.x), R = TRAIT.has(p, 'near') ? TRAIT.ALL.near.v : 24, d = Math.min(hyp(v[1] - p.x, v[2] - p.y), g.ray(p.x, p.y, a, R) + .7, R); s.pt = g.t + .8; g.emit({ k: 'point', w: v[0], x: p.x + Math.cos(a) * d, y: p.y + Math.sin(a) * d }); return; }
    // พูดเอง: 0 พูด 12 ช่อง · 1 กระซิบ 3 · 2 ตะโกน 30 (พวกมันก็ได้ยิน) · 3 วิทยุทั้งย่าน ต้องมีเครื่องและถ่านทั้งสองฝั่ง
    if (c === 'chat') { const m = v && v.m, t = words(v && v.s); if (!t || ![0, 1, 2, 3].includes(m) || p.st && p.st !== 'down' || g.t < s.talk) return; if (m === 3 && (p.st || !g.has(p, 'comm') || !g.juice(p))) return; s.talk = g.t + (m === 2 ? 3 : 1); g.emit({ k: 'say', m, s: t }); const loud = [5, 1, 30, 5][m]; g.noise(p.x, p.y, loud, 'p'); if (m !== 2) g.ev[g.ev.length - 1].mute = 1; if (m === 3) for (const q of g.ps) if (q !== p && this.radio(q)) { g.noise(q.x, q.y, 4, 'p'); g.ev[g.ev.length - 1].mute = 1; } return; }
    if (!g.on(p)) return; if (c === 'do') { const m = this.fix(p, v); if (m) g.do(m); return; }
    if (p.slp) p.slp = 0; if (c === 'light' && !p.light && p.batt <= 0) return; super.act(s, k);
  }
  radio(q) { return !q.st && !q.away && !!this.g.has(q, 'comm') && (q.rt > 0 || !!this.g.has(q, 'batt')); }
  // เจ้าของห้อง: เชิญออก (ล็อกห้องให้ด้วย ไม่งั้นกดลิงก์เข้ามาใหม่ได้) ให้กลับ ล็อก มอบห้อง
  rule(s, c, v) {
    if (s.id !== this.boss) return; this.hot = 1; if (c === 'lock') { this.lock = v ? 1 : 0; return; } const q = this.seats.find(q => q.id === v); if (!q || q === s) return; if (c === 'own') { if (!q.out) this.host = q.id; return; }
    if (q.out) { q.out = 0; return; } q.out = 1; this.lock = 1; const f = q.send; if (f) { if (f.close) f.close(4005); this.leave(q, f); }
  }
  // คำสั่งจากหน้าเว็บ: รับเฉพาะที่รู้จัก · หน้าเว็บบอกชื่อของที่กดมาด้วย (k) เพราะลำดับอาจขยับไปแล้วระหว่างทาง
  fix(p, v) {
    if (!v || typeof v !== 'object' || !CMD.has(v.c)) return null; const m = { c: v.c }, k = typeof v.k === 'string' && Object.hasOwn(I, v.k) ? v.k : null, at = (L, i) => !L || !Number.isInteger(i) || i < 0 ? -1 : !k || L[i] && L[i].k === k ? L[i] ? i : -1 : L.findIndex(e => e.k === k);
    if (v.c === 'unwear') return k && (I[k].g === 'wear' || k === 'coat') ? { c: v.c, k } : null;
    if (v.c === 'take') { const b = this.g.bx(p.open); m.n = at(b && b.items && b.items.slice(0, b.n), v.n); return m.n < 0 ? null : m; }
    if (['put', 'drop', 'use'].includes(v.c)) { m.i = at(p.inv, v.i); if (v.one) m.one = 1; return m.i < 0 ? null : m; } if (['dropw', 'arm'].includes(v.c)) { m.i = at(p.ws, v.i); return m.i < 0 ? null : m; }
    if (v.c === 'belt' || v.c === 'quick') { if (!Number.isInteger(v.s) || v.s < 0 || v.s > 3) return null; m.s = v.s; if (v.c === 'belt') m.k = k; return m; } if (v.c === 'craft') { if (!RCP.some(r => r.id === v.id)) return null; m.id = v.id; } if (v.c === 'pin') { m.s = words(v.s); return m.s ? m : null; } if (v.c === 'air') m.s = words(v.s); if (v.c === 'dial') { if (![0, 1, 2, 3, 4].includes(v.n)) return null; m.n = v.n; } if (v.c === 'job') { if (typeof v.id !== 'string') return null; m.id = v.id; } if (v.c === 'trait') { if (!Array.isArray(v.L) || v.L.length > 4 || !v.L.every(k => typeof k === 'string')) return null; m.L = v.L; } if (v.c === 'unpin') { if (!Number.isInteger(v.id)) return null; m.id = v.id; } return m;
  }
  tick() { if (this.seats.some(s => s.send) && this.g.ps.every(p => p.away) && !this.seats.some(s => s.q.length)) { this.empty = 0; if (++this.n % 20 === 0) for (const s of this.seats) if (s.send) this.view(s, [], 'null'); return; } super.tick(); }

  // ---------- สภาพเมือง: เทียบกับที่ส่งไปแล้ว ----------
  dv(d) { return (d.open ? 1 : 0) | (d.broken ? 2 : 0) | (d.lock ? 4 : 0) | (d.br ? 8 : 0) | (d.cur ? 16 : 0) | d.bd << 5 | Math.ceil(d.hp / 25) << 8 | Math.ceil(d.max / 25) << 16; }
  bv(b) { return b.items ? [b.n, b.items.length, b.items.slice(0, b.n)] : 0; }
  misc() { const g = this.g, L = this.seats.filter(s => s.send); return { on: g.on1 ? 1 : 0, tap: g.ck < g.tap ? 1 : 0, base: g.base, goal: g.step1, rad: g.rad.map(q => q[0]), lives: g.lives, spk: g.spk.on > 0 ? 30 : 0, cd: g.spk.cd > 0 && g.spk.on <= 0 ? 75 : 0, rain: g.ck > g.rainAt && g.ck < g.rainEnd ? 1 : 0, bx: g.st.boxes, made: g.st.made, vo: VO.row(g), sr: SR.row(g), wd: WD.row(g), fd: g.fd || 0, mk: [g.hard, g.tide, g.skyS], st: SH.row(g), crew: L.length, bed: L.filter(s => s.p.slp).length, own: this.boss, lock: this.lock ? 1 : 0, who: this.seats.map(s => [s.id, s.send ? 1 : 0, s.out ? 1 : 0]), names: Object.fromEntries(this.seats.filter(s => s.name).map(s => [s.id, s.name])) }; }
  world() {
    const g = this.g, m = g.m, P = this.sn || (this.sn = { of: g, d: [], b: [], q: new Map(), t: new Map(), n: new Map(), h: new Map(), g: 0, l: 0, w: [], map: new Uint8Array(6144), s: '' }), w = {}; let any = 0; const add = (k, v) => { (w[k] = w[k] || []).push(v); any = 1; };
    m.doors.forEach((d, i) => { const v = this.dv(d); if (P.d[i] !== v) { P.d[i] = v; add('d', [i, v]); } }); const L = g.ps.filter(p => !p.away), all = !P.b.length, turn = this.n >> 1;
    m.boxes.forEach((b, i) => { if (!all && (turn + i) % 40 && !L.some(p => Math.abs(b.x - p.x) < 10 && Math.abs(b.y - p.y) < 10)) return; const v = this.bv(b), s = v ? JSON.stringify(v) : ''; if ((P.b[i] || '') !== s) add('b', v ? [i, ...v] : [i]); P.b[i] = s; });
    for (const [k, S, f] of [['q', g.piles, q => q.bike ? [q.id, q.by < 0 ? r2(q.x) : 0, q.by < 0 ? r2(q.y) : 0, 0, q.items, q.by, q.fl, q.by < 0 ? q.a : 0, q.u, ...(q.bike > 1 ? [MT.row(q), BK.riders(g, q).filter(p => p.pas).map(p => [p.id, p.pas])] : q.bike < 1 ? [1] : [])] : [q.id, r2(q.x), r2(q.y), q.mine ? 1 : 0, q.items]], ['t', g.things, t => [t.id, t.k, r2(t.x), r2(t.y), t.k === 'gen' || t.k === 'sun' ? Math.ceil(t.n) : Math.floor(t.n), t.on ? 1 : 0, ...(t.k === 'plot' ? [FM.row(t)] : t.k === 'gen' ? [EL.row(t)] : t.k === 'coop' ? [HN.row(t)] : t.k === 'sun' ? [SU.row(t)] : [])]], ['h', g.dog ? g.birds.concat(g.dog) : g.birds, b => b.k === 'dog' ? DG.out(g, b) : HN.out(b)], ['n', g.pins, q => [q.id, r2(q.x), r2(q.y), q.by, q.d, q.s]]]) { const M = P[k], live = new Set(); for (const o of S) { live.add(o.id); const v = f(o), s = JSON.stringify(v); if (M.get(o.id) !== s) { M.set(o.id, s); add(k, v); } } for (const id of M.keys()) if (!live.has(id)) { M.delete(id); add(k, [id]); } }
    for (const l of g.log) if (l[0] > P.l) { P.l = l[0]; add('l', l); } while (P.g < g.gone.length) add('g', g.gone[P.g++]); m.taps.concat(m.fish, m.cars).forEach((t, i) => { const v = t.n ?? (t.k === 'tap' ? t.gas : t.left); if (P.w[i] !== v) { P.w[i] = v; add('w', [i, v]); } });
    for (let i = 0; i < 6144; i++) if (g.map[i] && !P.map[i]) { P.map[i] = 1; add('m', i); } const s = JSON.stringify(this.misc()); if (s !== P.s) { P.s = s; w.s = JSON.parse(s); any = 1; } return any ? w : null;
  }
  full() { const o = this.sn; this.sn = null; const g = this.g, map = g.map, w0 = (() => { g.map = new Uint8Array(6144); const w = this.world(); g.map = map; return w; })(); this.sn = o; let h = ''; for (let i = 0; i < 768; i++) { let b = 0; for (let j = 0; j < 8; j++) b |= map[i * 8 + j] << j; h += b.toString(16).padStart(2, '0'); } return { ...w0, full: 1, map: h }; }
  glob(s, m, w) { m.h = [r2(this.g.ck), this.g.rain > .5 ? 1 : 0]; if (s.full) { s.full = 0; m.w = this.full(); } else if (w !== 'null') m.w = JSON.parse(w); }
  // ของในตัวและร่างกาย: ส่งเมื่อเปลี่ยนพอจะเห็น
  mine(s, m) {
    const g0 = this.g, r3 = v => Math.round(v * 1e3) / 1e3, p = s.p, b = {}; for (const [k, q] of BODY) b[k] = q && typeof p[k] === 'number' ? Math.round(p[k] / q) * q : p[k]; for (const k of ['water', 'food', 'wake', 'batt']) if (p[k] > 0 && !b[k]) b[k] = 1; if (p.wound && !b.wound) b.wound = 1; if (p.sw > 0 && !b.sw) b.sw = .5; b.inf = p.inf < 0 ? -1 : p.inf < DAY ? Math.min(DAY - 1, Math.round(p.inf / 60) * 60) : p.inf < DAY * 2 ? DAY + 1 : DAY * 2 + 1; b.lv = this.g.skills(p); b.bk = this.g.bookOf(p); b.slow = r2(p.slow || 1); b.regen = r2(p.regen || 1); b.days = p.days == null ? null : r2(p.days); const z = this.g.z.find(z => z.me && z.pid === p.id && z.st !== 'dead'); b.corpse = z ? [Math.round(z.x / 4) * 4, Math.round(z.y / 4) * 4] : null; b.leg = r2(p.leg > 2 ? 3 : p.leg > 0 ? 1 : 0);
    if (!p.pas && g0.motor(p)) m.vv = [r3(p.vel), r3(p.a)];
    const B = JSON.stringify(b), v = JSON.stringify([p.inv, p.ws, p.belt, p.read, p.diary, p.seen, p.know, p.bks]); if (B !== s.bs) { s.bs = B; m.b = b; } if (v !== s.vs) { s.vs = v; m.v = JSON.parse(v); }
  }
  org(e) { return [Math.floor(e.x) - 60, Math.floor(e.y) - 60]; } all(e) { return ALL[e.k]; } own(e) { return HUSH.includes(e.k); }
  row(q) { const w = q.ws[q.w] || q.ws[0], r = [q.id, r32(q.x), r32(q.y), Math.round(adiff(q.a, 0) * 32), PS.indexOf(q.st) | (q.light ? 4 : 0) | (q.sneak ? 8 : 0) | (q.slp ? 16 : 0) | (q.swing > 0 ? 32 : 0) | (q.pushT > .1 ? 64 : 0) | (q.grabs.length ? 128 : 0) | (q.torch > 0 ? 256 : 0) | (q.bag ? 512 : 0) | (q.arm ? 1024 : 0) | (q.act && q.act.k === 'craft' ? 2048 : 0) | (q.by ? 4096 : 0) | (q.gore > 40 ? 8192 : 0) | (q.act && q.act.k === 'sit' ? 16384 : 0) | (q.bike ? 32768 : 0)
    | (Math.max(0, BAGS.indexOf(q.bag)) << 16) | (q.coat ? 1 << 18 : 0) | (q.guard > 0 ? 1 << 19 : 0) | ((q.outfit & 63) << 20), WK.indexOf(w.k)]; if (q.st === 'down') r.push(Math.ceil(q.dn)); return r; }
  pass(s, e, eye, m) {
    if (e.k === 'fire' && e.pid === s.id) return;
    if (e.k === 'say') { if (e.pid !== s.id) { const q = this.g.ps.find(q => q.id === e.pid); if (!q || (e.m === 3 ? !this.radio(s.p) : hyp(q.x - eye.x, q.y - eye.y) > HEAR[e.m])) return; } m.e.push({ k: 'say', pid: e.pid, m: e.m, s: e.s }); return; }
    // ใครเห็นว่าชี้: คนที่อยู่ใกล้ 20 ช่อง หรือเปิดวิทยุสื่อสารทั้งสองฝั่ง
    if (e.k === 'point') { if (e.pid !== s.id) { const q = this.g.ps.find(q => q.id === e.pid); if (!q || hyp(q.x - eye.x, q.y - eye.y) > 20 && !(this.radio(q) && this.radio(s.p))) return; } m.e.push({ k: 'point', pid: e.pid, w: e.w, x: r2(e.x), y: r2(e.y) }); return; }
    if (e.k === 'word' && e.pid !== s.id) { const q = this.g.ps.find(q => q.id === e.pid); if (!q || hyp(q.x - eye.x, q.y - eye.y) > cry) return; } super.pass(s, e.k === 'stage' || e.k === 'note' || !e.where || e.pid === s.id ? e : { ...e, where: undefined }, eye, m); }
}
void HOLD; void num; void isW;
module.exports = { TownWorld, clean, words };
