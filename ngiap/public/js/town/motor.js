// มอเตอร์ไซค์กับกระบะ (GDD 13.1): แถวใน g.piles เหมือนจักรยาน bike: 2 มอเตอร์ไซค์ 3 กระบะ · ไม่มี DOM
// fl = 1 ยางแตก 2 แบตหมด 4 เครื่องพัง · gas ลิตร · hp ตัวถัง · key มีกุญแจเสียบแล้ว · on เครื่องเดินอยู่ · hits ชนติดกันกี่ตัว
// p.vel ความเร็ว p.eng เครื่องพร้อมไปไหม p.dash [น้ำมัน ตัวถัง] · drive() หน้าเว็บใช้ตัวเดียวกันเดาล่วงหน้า เรื่องพังและน้ำมันเซิร์ฟเวอร์ตัดสิน
(root => {
const N = typeof module !== 'undefined', WD = N ? require('./wound.js') : root.WOUND, { adiff } = N ? require('../sim.js') : root.SIM, SK = N ? require('./skills.js') : root.SKILL, BK = N ? require('./bike.js') : root.BIKE, hyp = Math.hypot, cl = (v, a, b) => v < a ? a : v > b ? b : v;
// v เดิน/เร่ง · off บนหญ้าหรือดินเหลือเท่าไร · per ลิตรต่อ 1,000 ช่อง · low เดินเบาดังกี่ช่อง · hard ชนกำแพงแรงแค่ไหนถึงพัง
const KIND = { 2: { n: 'มอเตอร์ไซค์', key: 'mkey', v: [7, 10], acc: 6, brake: 15, drag: 6, turn: 4.6, r: .35, nose: .8, off: .75, tank: 5, per: 1.6, loud: 40, low: 16, hard: 6, dmg: 6, cost: 6 }, 3: { n: 'กระบะ', key: 'tkey', v: [6, 9], acc: 4.2, brake: 12, drag: 5, turn: 2.8, r: .85, nose: 1.6, off: .7, tank: 50, per: 5, loud: 35, low: 14, hard: 5, dmg: 9, cost: 2.2 } };
const h = (n, s) => { let v = Math.imul(n * 5171 ^ s * 6151, 1274126177); v ^= v >>> 15; return (Math.imul(v, 2246822519) >>> 0) / 4294967296; };
// [แบบ x y สี เสียอะไร น้ำมัน] · คันใกล้บ้านซ่อมง่ายสุด กระบะหน้าอู่คือเป้าหมายใหญ่
const AT = [[2, 110, 63.5, 0, 2, 2], [2, 142, 161, 1, 1, 1.5], [3, 130, 137, 0, 3, 6], [3, 200, 52, 1, 4, 10]], CELL = 3;
function spot(g, k, x0, y0) { const K = KIND[k], a = k > 2 ? 1.25 : .4; for (let r = 0; r < 14; r += .5) for (let i = 0; i < 16; i++) { const x = x0 + Math.cos(i * .3927) * r, y = y0 + Math.sin(i * .3927) * r; if ([-a, 0, a].every(d => g.free(x + d, y, K.r + .1) && g.inside(x + d, y) < 0) && !g.piles.some(q => q.bike && hyp(q.x - x, q.y - y) < 2.5)) return [x, y]; } return null; }
function spawn(g, s) { g.motors = 1; g.spare = {}; park(g, s, AT, 0); }
// n0 = ลำดับเริ่ม: ฝั่งตะวันออกเพิ่มทีหลัง (ไม่แถมเซลล์แบต)
function park(g, s, list, n0) {
  const m = g.m, put = (b, k) => { if (b) (g.spare[b.id] = g.spare[b.id] || []).push(k); }, L = f => m.boxes.filter(b => !b.items && b.b !== m.home && !(b.b >= 0 && (m.builds[b.b].raft || m.builds[b.b].top || m.builds[b.b].cop)) && f(b)), any = (A, i) => A[Math.floor(h(i, s) * A.length)];
  list.forEach(([k, x0, y0, c, fl, gas], i) => { i += n0; const at = spot(g, k, x0, y0); if (!at) return; g.piles.push({ id: 'p' + g.tid++, x: at[0], y: at[1], items: [], n: 999, bike: k, by: -1, fl, gas: gas + Math.round(h(i + 5, s) * 3) / 2, hp: 55 + Math.floor(h(i + 9, s) * 35), key: 0, on: 0, c, a: h(i, s) < .5 ? 0 : 3.14, u: 0, name: BK.CLASS[k].name });
    // กุญแจอยู่ในบ้านแถวนั้น
    const near = d => L(b => b.b >= 0 && 'csk'.includes(b.loot) && hyp(b.x - at[0], b.y - at[1]) < d); let A = near(42); if (!A.length) A = near(70); if (!A.length) A = near(999); put(any(A, i + 21), KIND[k].key); });
  if (n0) return; const S = L(b => b.b >= 0 && m.builds[b.b].loot === 'garage'), C = L(b => b.loot === 'car'); for (let i = 0; i < CELL; i++) put(i ? any(C, i + 31) : any(S, 31) || any(C, 31), 'cell');
}
const stock = (g, b) => { const L = g.spare && g.spare[b.id]; if (!L) return; delete g.spare[b.id]; for (const k of L) b.items.push(g.mk(k)); };

// ---------- ซ่อม เติม สตาร์ท ----------
const TIME = { fixt: 10, fixc: 4, fixe: 14, dent: 8, gas: 2.5, crank: 1.3, hotw: 8 };
function need(q) { const K = KIND[q.bike], a = q.fl & 1 ? 'fixt' : q.fl & 4 ? 'fixe' : q.fl & 2 ? 'fixc' : q.hp <= 0 ? 'dent' : q.gas <= .05 ? 'gas' : 'crank'; return { a, n: { fixt: 'เปลี่ยนยาง', fixe: 'ซ่อมเครื่อง', fixc: 'ใส่แบตเตอรี่', dent: 'ซ่อมตัวถัง', gas: 'เติมน้ำมัน', crank: 'สตาร์ท' }[a] + K.n }; }
const able = (g, p) => p.job === 'mech' || SK.lv(p, 'elec') >= 3, keyed = (g, p, q) => q.key || g.has(p, KIND[q.bike].key);
function lack(g, p, q, a) {
  if (a === 'fixt') return !g.has(p, 'tyre') ? 'ยางแตก ต้องมียางรถ 1 เส้น' : !g.tool('hit') ? 'ต้องมีค้อนหรือชะแลง' : ''; if (a === 'fixc') return g.has(p, 'cell') ? '' : 'แบตหมด ต้องมีแบตเตอรี่รถ อู่น่าจะมี';
  if (a === 'fixe') { const L = [['tube', 'ท่อเหล็ก'], ['wire', 'สายไฟ'], ['tape', 'เทป']].filter(([k]) => !g.has(p, k)).map(e => e[1]); return L.length ? 'เครื่องพัง ขาด' + L.join(' ') : ''; }
  if (a === 'dent') return q.hp >= 95 ? 'ตัวถังยังดีอยู่' : !g.tool('hit') ? 'ต้องมีค้อนหรือชะแลง' : g.has(p, 'tin') < 2 ? 'ต้องมีกระป๋องเปล่า 2 ใบไว้ปะ' : ''; if (a === 'gas') return q.gas > KIND[q.bike].tank - .5 ? 'น้ำมันเต็มแล้ว' : g.has(p, 'fuel') ? '' : 'ไม่มีน้ำมัน ดูดจากรถเสียด้วยขวดเปล่า';
  if (a === 'crank' && !keyed(g, p, q) && !able(g, p)) return 'ไม่มีกุญแจ น่าจะอยู่ในบ้านแถวนี้'; return '';
}
function start(g, p, q, a) { a = a || need(q).a; if (a === 'crank' && p.leg > 2 && q.bike < 3) return g.no('ขาแพลงอยู่ ขี่ไม่ไหว'); const w = lack(g, p, q, a); if (w) return g.no(w); if (a === 'crank' && !keyed(g, p, q)) a = 'hotw'; q.u = 1; p.act = { k: a, t: 0, d: TIME[a] * ('fd'.includes(a[0]) ? (N ? require('./fuel.js') : root.FUEL).bay(g, q) : 1), o: q, tick: 0 }; return 1; }
function done(g, p, c) {
  const q = c.o, K = KIND[q.bike], say = (a, n = '') => g.emit({ k: 'car', a, n }); if (!g.piles.includes(q) || q.by >= 0 && q.by !== p.id || lack(g, p, q, c.k === 'hotw' ? 'crank' : c.k)) return;
  if (c.k === 'fixt' && q.fl & 1) { g.lose(p, 'tyre'); q.fl &= ~1; } else if (c.k === 'fixc' && q.fl & 2) { g.lose(p, 'cell'); q.fl &= ~2; } else if (c.k === 'fixe' && q.fl & 4) { for (const k of ['tube', 'wire', 'tape']) g.lose(p, k); q.fl &= ~4; } else if (c.k === 'dent') { g.lose(p, 'tin', 2); q.hp = Math.min(100, q.hp + 35); }
  else if (c.k === 'gas') { const n = Math.min(g.has(p, 'fuel'), Math.ceil(K.tank - q.gas - .5)); if (n <= 0) return; g.lose(p, 'fuel', n); g.gain(p, g.mk('bottle', n)); q.gas = Math.min(K.tank, q.gas + n); return say('gas', Math.round(q.gas)); }
  else if (c.k === 'crank' || c.k === 'hotw') { if (q.fl || q.gas <= 0 || q.hp <= 0) return; if (!q.key) { g.lose(p, K.key); q.key = 1; } if (q.by !== p.id && !BK.on(g, p, q)) return; q.on = 1; q.tick = 0; q.hits = 0; p.vel = 0; dash(p, q); return say('on', q.bike); }
  const w = need(q); say('fix', w.a === 'crank' ? '' : w.n);
}
const dash = (p, q) => { p.eng = q.on ? 1 : 0; p.dash = [Math.ceil(q.gas * 2) / 2, Math.ceil(q.hp / 5) * 5]; };

// ---------- ขับ ----------
// หันไปทางที่ลาก ยิ่งหักมากยิ่งต้องช้า · หน้ารถชนกำแพงคือชน หมุนตัวกับที่ได้เสมอจึงไม่มีวันติด
function drive(g, p, q, dt, i, l) {
  const K = KIND[q.bike]; if (p.pas) { p.vel = 0; p.mv = 'still'; if (p.pas > 1 && q.bike > 2) return l; p.a = q.a; return 0; }
  let v = p.vel || 0; const f = g.m.floor[Math.floor(p.y) * g.m.W + Math.floor(p.x)];
  if (p.eng && l > .1 && !p.act) { const d = adiff(Math.atan2(i.my, i.mx), p.a), D = Math.abs(d), t = D > 1.7 ? 0 : K.v[i.run ? 1 : 0] * (l < .5 ? .55 : 1) * (f === 'road' || f === 'walk' ? 1 : K.off) * (1 - .5 * Math.min(1, D / 1.2)); p.a += cl(d, -K.turn * dt, K.turn * dt); v += cl(t - v, -K.brake * dt, K.acc * dt); } else v = Math.max(0, v - K.drag * dt);
  if (v > .01) {
    const n = v * dt, C = Math.cos(p.a), S = Math.sin(p.a), x = p.x, y = p.y, X = x + C * (K.nose + n), Y = y + S * (K.nose + n); if (g.free(X, Y, .22) && g.inside(X, Y) < 0 && !g.bump1(p, X, Y)) g.move(p, C * n, S * n, K.r); const m = hyp(p.x - x, p.y - y); p.walk += m;
    if (m < n * .55) { if (v > K.hard) { g.scar(p, q, v); if (!p.bike) { p.vel = 0; return 0; } } v = Math.min(v, 1) * .4; } else if (m < n * .97) v *= 1 - dt * 1.5;
  }
  p.vel = v; p.mv = v > .6 ? 'drive' : 'still'; return 0;
}
// ชนของแข็ง: ตัวถังยุบ เสียงดัง มอเตอร์ไซค์ชนแรงกระเด็น
function scar(g, p, q, v) { q.hp = Math.max(0, q.hp - (v - 3) * (q.bike > 2 ? 3 : 5)); g.emit({ k: 'bump', x: p.x, y: p.y, q: Math.min(1, v / 9), w: 1 }); loud(g, q, 22); if (q.bike < 3 && v > 8) throwOff(g, p, q, 10); wreck(g, p, q); }
function throwOff(g, p, q, d) { for (const r of BK.riders(g, q)) { BK.off(g, r); const o = g.p; g.p = r; r.hp -= d; g.emit({ k: 'fell', n: 'รถล้ม' }); WD.hurt(g, r, WD.pick(g, r, WD.ANY, r.id + 3), 1); if (d > 5 && WD.luck(g, r.id + 9) < .3) g.emit({ k: 'broke', at: WD.hurt(g, r, WD.pick(g, r, [2, 3, 4, 5], r.id + 13), 0, 2) }); if (r.hp <= 0) g.fallen(r); g.p = o; } }
const loud = (g, q, r) => { const n = g.ev.length; g.noise(q.x, q.y, r, 'car', 2); for (const e of g.ev.slice(n)) if (e.k === 'noise') e.mute = 1; };
function wreck(g, p, q) { if (q.hp > 0 || !q.on) return; q.on = 0; g.emit({ k: 'car', a: 'dead', n: '' }); }
// ทุกก้าว (เซิร์ฟเวอร์): น้ำมัน เสียงเครื่อง ชนผู้ติดเชื้อ ตัวที่รุมทุบรถ
function run(g, dt) {
  for (const q of g.piles) {
    if (!(q.bike > 1) || q.bike > 3) continue; const K = KIND[q.bike], R = BK.riders(g, q), p = R.find(p => p.id === q.by), v = p ? p.vel : 0, big = q.bike > 2, keep = g.p;
    if (!p) q.on = 0; else { g.p = p; wreck(g, p, q); if (q.on) { q.gas -= v * dt * K.per / 1000 + dt * K.per / 6000; g.heat += dt * .015; if (q.gas <= 0) { q.gas = 0; q.on = 0; g.emit({ k: 'car', a: 'dry', n: '' }); } if ((q.tick -= dt) <= 0) { q.tick = 1; loud(g, q, v > 2 ? K.loud : K.low); } } dash(p, q); }
    for (const r of R) if (v > 2.5 || big && r.pas < 2 && q.hp > 0) r.safe = Math.max(r.safe, .3);
    if (q.hits && (q.hitT -= dt) <= 0) q.hits = 0; const C = Math.cos(q.a), S = Math.sin(q.a), [a, b] = BK.HALF[q.bike];
    if (big || v > 3) for (const z of g.z) {
      const dx = z.x - q.x, dy = z.y - q.y; if (z.st === 'dead' || Math.abs(dx) > 4 || Math.abs(dy) > 4) continue; const x = dx * C + dy * S, y = dy * C - dx * S, sx = Math.abs(x) - a, sy = Math.abs(y) - b;
      if (v > 3 && x > 0 && sx < .35 && sy < .25) { if (z.ro > g.t) continue; z.ro = g.t + 1; const s = y < 0 ? -1 : 1; z.kx = C * v * .8 - S * s * 4; z.ky = S * v * .8 + C * s * 4; z.kt = .3; z.down = 2.6; z.stag = 1.2; z.hit = .18; z.st = 'inv'; z.tx = q.x; z.ty = q.y; z.sx = null; z.t = 0; z.hp -= K.dmg * v; q.hp = Math.max(0, q.hp - K.cost); q.hits = (q.hits || 0) + 1; q.hitT = 2; p.vel *= big ? .86 : .5; g.emit({ k: 'bump', x: z.x, y: z.y, q: .6 }); if (z.hp <= 0) g.kill(z, 'car');
        if (!big && q.hits > 1) { throwOff(g, p, q, 6); break; } if (q.hits > 8 && q.on) { q.on = 0; g.emit({ k: 'car', a: 'stall', n: '' }); } wreck(g, p, q); continue; }
      if (!big || sx > .7 || sy > .7) continue; if (sx < .25 && sy < .25 && z.st !== 'grab') { const o = sx > sy ? [Math.sign(x) * (.25 - sx), (z.id % 2 ? .4 : -.4) * dt] : [(z.id % 2 ? .4 : -.4) * dt, Math.sign(y) * (.25 - sy)]; g.move(z, o[0] * C - o[1] * S, o[0] * S + o[1] * C, .28); }
      if (R.length && z.st === 'chase' && !(z.down > 0) && !(z.stag > 0) && v < 2.5) { q.hp = Math.max(0, q.hp - 1.1 * dt); if (!((z.bash -= dt) > 0)) { z.bash = 1.1; g.emit({ k: 'bang', x: z.x, y: z.y }); } if (p) wreck(g, p, q); }
    } g.p = keep;
  }
}
const row = q => [q.bike, q.c, q.by < 0 || q.bike > 3 ? Math.ceil(q.gas * 2) / 2 : 0, q.by < 0 || q.bike > 3 ? Math.ceil(q.hp / 5) * 5 : 0, q.on, q.key], read = a => ({ bike: a[0], c: a[1], gas: a[2], hp: a[3], on: a[4], key: a[5] });
const MOTOR = { KIND, AT, TIME, spawn, park, stock, need, lack, start, done, drive, scar, run, row, read, dash }; if (N) module.exports = MOTOR; else root.MOTOR = MOTOR;
})(typeof window !== 'undefined' ? window : globalThis);
