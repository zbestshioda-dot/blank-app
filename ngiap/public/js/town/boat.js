// เรือกับลำคลอง (GDD 13): แถวใน g.piles เหมือนรถ bike: 4 เรือพาย 5 เรือหางยาว · ไม่มี DOM
// fl = 4 เครื่องพัง 8 ท้องเรือรั่ว 16 ไม่มีไม้พาย (เรือพาย) หรือเชือกสตาร์ทขาด (หางยาว) · ไม่มีกุญแจ
// ที่นั่ง 0 คนถือท้าย 2 ขึ้นไปนั่งเฉยๆ มือว่าง (ฟาดและยิงได้) · ไม่มีคนถือท้ายก็ยังนั่งอยู่บนเรือได้ (q.by -1) · เครื่องดับยังพายช้าๆ ได้เสมอ จึงไม่มีวันค้างกลางน้ำ
(root => {
const N = typeof module !== 'undefined', { adiff } = N ? require('../sim.js') : root.SIM, SK = N ? require('./skills.js') : root.SKILL, BK = N ? require('./bike.js') : root.BIKE, MT = N ? require('./motor.js') : root.MOTOR, GN = N ? require('./gun.js') : root.GUN, FL = N ? require('./flood.js') : root.FLOOD, hyp = Math.hypot, cl = (v, a, b) => v < a ? a : v > b ? b : v;
// hand ความเร็วพายมือตอนไม่มีเครื่อง
Object.assign(MT.KIND, { 4: { n: 'เรือพาย', v: [2.3, 3], hand: 1, acc: 2.4, drag: 1.2, turn: 2, r: .48, loud: 5, hard: 99 }, 5: { n: 'เรือหางยาว', v: [5, 9], hand: 1.2, acc: 3.6, drag: 1.8, turn: 1.9, r: .42, tank: 10, per: 3.2, loud: 60, low: 22, hard: 4.5 } });
const KIND = MT.KIND, is = q => !!q && q.bike > 3;
const h = (n, s) => { let v = Math.imul(n * 6151 ^ s * 5171, 1274126177); v ^= v >>> 15; return (Math.imul(v, 2246822519) >>> 0) / 4294967296; };
// [แบบ ท่าน้ำ x สี เสียอะไร น้ำมัน] · ท่าตลาดใกล้บ้านขาดแค่ไม้พาย
const AT = [[4, 76, 0, 16, 0], [5, 100, 0, 4, 1.5], [4, 160, 1, 8, 0], [5, 20, 1, 16, .5]];
function spawn(g, s) {
  g.boats = 1; AT.forEach(([k, x, c, fl, gas], i) => g.piles.push({ id: 'p' + g.tid++, x: x + 4.7, y: 18.1, items: [], n: 999, bike: k, by: -1, fl, gas: k > 4 ? gas + Math.round(h(i, s) * 2) / 2 : 0, hp: fl & 8 ? 30 : 60 + Math.floor(h(i + 7, s) * 35), key: 1, on: 0, c, a: -1.57, u: 0, name: BK.CLASS[k].name }));
  (g.m.isles || []).forEach(([x0, y0, x1, y1, n], i) => { for (let k = 0; k < n; k++) for (let t = 0; t < 30; t++) { const x = x0 + h(i * 40 + t + k * 9, s) * (x1 - x0 + 1), y = y0 + h(i * 40 + t + k * 9 + 500, s) * (y1 - y0 + 1); if (g.free(x, y, .32)) { g.addZ(x, y); break; } } });
}

// ---------- น้ำ ฝั่ง เกาะ ----------
const deck = (m, x, y) => (m.decks || []).some(d => x >= d[0] && x < d[2] + 1 && y >= d[1] && y < d[3] + 1);
const wet = (m, x, y) => x >= 0 && y >= 0 && x < m.W && y < m.H && !(m.big && x >= m.big[0] && x < m.big[2] && y >= m.big[1] && y < m.big[3]) && (m.solid[y * m.W + x] === 5 || deck(m, x + .5, y + .5) || FL.sail(m, x, y));   // big = เรือใหญ่ที่จอดขวางอยู่ · น้ำท่วมถึงเอวแล่นบนถนนได้
// ช่องน้ำและช่องบนเกาะแต่ละช่องใกล้ฝั่งใหญ่ตรงไหนที่สุด: พวกที่ตามเรือไม่ได้มาออกันตรงนั้น
function shores(m) {
  if (m.bank) return m; const { W, H } = m, land = new Uint8Array(W * H), bank = new Int32Array(W * H).fill(-1), isle = new Uint8Array(W * H), D = [1, -1, W, -W]; let q = [Math.floor(m.start.y) * W + Math.floor(m.start.x)]; land[q[0]] = 1;
  const go = (i, d) => { const x = i % W; return d === 1 ? x < W - 1 : d === -1 ? x > 0 : i + d >= 0 && i + d < W * H; };
  while (q.length) { const i = q.pop(); for (const d of D) if (go(i, d) && !land[i + d] && !m.solid[i + d]) { land[i + d] = 1; q.push(i + d); } }
  let n = 0; for (const [x0, y0, x1, y1] of m.isles || []) { n++; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (m.floor[y * W + x] !== 'water') isle[y * W + x] = n; }
  for (let i = 0; i < W * H; i++) if (land[i]) for (const d of D) if (go(i, d) && m.solid[i + d] === 5) { bank[i] = i; q.push(i); break; }
  while (q.length) { const nx = []; for (const i of q) for (const d of D) if (go(i, d)) { const j = i + d; if (bank[j] < 0 && (m.solid[j] === 5 || isle[j])) { bank[j] = bank[i]; nx.push(j); } } q = nx; }
  for (let i = 0; i < W * H; i++) if (land[i]) bank[i] = -1; m.bank = bank; m.isle = isle; return m;
}
const cell = (m, x, y) => cl(Math.floor(y), 0, m.H - 1) * m.W + cl(Math.floor(x), 0, m.W - 1), bankAt = (m, x, y) => { const b = shores(m).bank[cell(m, x, y)]; return b < 0 ? null : [b % m.W + .5, Math.floor(b / m.W) + .5]; };
// ผู้ติดเชื้อที่ o จะไปหา (x,y): null = ไปตรงๆ ได้ · 0 = อยู่คนละฝั่งน้ำ ไปไม่ได้ · [x,y] = ไปได้ใกล้สุดแค่ริมน้ำตรงนี้
function across(m, o, x, y) { shores(m); const a = m.isle[cell(m, o.x, o.y)], j = cell(m, x, y); if (a) return m.isle[j] === a ? null : 0; return bankAt(m, x, y); }
const under = (g, q) => deck(g.m, q.x, q.y);
// จุดขึ้นฝั่งข้างเรือที่ใกล้ตัวที่สุด
function shore(g, q, p) {
  const [A, B] = BK.HALF[q.bike], o = BK.OFF[q.bike] || 0, C = Math.cos(q.a), S = Math.sin(q.a); let r = null, rd = 1e9;
  const at = (u, v) => { u += o; const x = q.x + u * C - v * S, y = q.y + u * S + v * C, d = hyp(x - p.x, y - p.y); if (d < rd && !deck(g.m, x, y) && g.free(x, y, .3) && g.inside(x, y) < 0 && g.los(q.x + cl(u, o - A, o + A) * C, q.y + cl(u, o - A, o + A) * S, x, y)) { r = [x, y]; rd = d; } };
  for (const d of [.45, .8, 1.15, 1.5]) { for (let u = -A; u <= A + .01; u += .45) { at(u, B + d); at(u, -B - d); } at(A + d, 0); at(-A - d, 0); } return r;
}

// ---------- ซ่อม เติม ขึ้นลง ----------
const TIME = { patch: 9, oar: 8, cord: 4, fixe: 14, dent: 8, gas: 2.5, crank: 1.3 };
function need(q) { const K = KIND[q.bike], a = q.fl & 8 ? 'patch' : q.fl & 4 ? 'fixe' : q.fl & 16 ? q.bike > 4 ? 'cord' : 'oar' : 'board'; return { a, n: { patch: 'ปะท้องเรือ', fixe: 'ซ่อมเครื่องเรือ', cord: 'ใส่เชือกสตาร์ท', oar: 'ทำไม้พาย', board: 'ลง' + K.n }[a] }; }
function lack(g, p, q, a) {
  const miss = L => L.filter(([k, , n = 1]) => g.has(p, k) < n).map(e => e[1]).join(' ');
  if (a === 'patch' || a === 'dent') { if (a === 'dent' && q.hp >= 95) return 'ท้องเรือยังดีอยู่'; const w = miss([['plank', 'ไม้กระดาน'], ['cloth', 'ผ้า'], ['nail', 'ตะปู 2 ตัว', 2]]); return w ? (a === 'patch' ? 'ท้องเรือรั่ว ขาด' : 'ปะเรือขาด') + w : g.tool('hit') ? '' : 'ต้องมีค้อนหรือชะแลง'; }
  if (a === 'oar') return !g.has(p, 'plank') ? 'ไม่มีไม้พาย ต้องมีไม้กระดาน 1 แผ่น' : g.tool('blade') ? '' : 'ต้องมีของมีคมไว้ถากไม้'; if (a === 'cord') return g.has(p, 'rope') ? '' : 'เชือกสตาร์ทขาด ต้องมีเชือก 1 เส้น';
  if (a === 'fixe') { const w = miss([['tube', 'ท่อเหล็ก'], ['wire', 'สายไฟ'], ['tape', 'เทป']]); return w ? 'เครื่องเรือพัง ขาด' + w : ''; }
  if (a === 'gas') return !KIND[q.bike].tank ? 'เรือพายไม่ใช้น้ำมัน' : q.gas > KIND[q.bike].tank - .5 ? 'น้ำมันเต็มแล้ว' : g.has(p, 'fuel') ? '' : 'ไม่มีน้ำมัน แพขายน้ำมันกลางคลองน่าจะมี'; if (a === 'crank') return q.gas <= .05 ? 'น้ำมันหมด' : q.hp <= 0 ? 'เรือรั่วมาก ต้องปะก่อน' : ''; return '';
}
const aboard = (p, q) => p.bike === q.id, near = (p, q) => aboard(p, q) || BK.gap(q, p.x, p.y) < 1.7;
function start(g, p, q, a) { a = a || need(q).a; if (a === 'board') return board(g, p, q); const w = lack(g, p, q, a); if (w) return g.no(w); q.u = 1; p.act = { k: a, t: 0, d: TIME[a], o: q, tick: 0 }; return 1; }
function done(g, p, c) {
  const q = c.o, a = c.k, say = (a, n = '') => g.emit({ k: 'car', a, n, b: 1 }); if (!g.piles.includes(q) || !near(p, q) || lack(g, p, q, a)) return;
  if (a === 'patch' || a === 'dent') { if (a === 'patch' && !(q.fl & 8)) return; g.lose(p, 'plank'); g.lose(p, 'cloth'); g.lose(p, 'nail', 2); q.fl &= ~8; q.hp = Math.min(100, Math.max(0, q.hp) + 35); }
  else if (a === 'oar' && q.fl & 16) { g.lose(p, 'plank'); q.fl &= ~16; } else if (a === 'cord' && q.fl & 16) { g.lose(p, 'rope'); q.fl &= ~16; } else if (a === 'fixe' && q.fl & 4) { for (const k of ['tube', 'wire', 'tape']) g.lose(p, k); q.fl &= ~4; }
  else if (a === 'gas') { const n = Math.min(g.has(p, 'fuel'), Math.ceil(KIND[q.bike].tank - q.gas - .5)); if (n <= 0) return; g.lose(p, 'fuel', n); g.gain(p, g.mk('bottle', n)); q.gas = Math.min(KIND[q.bike].tank, q.gas + n); return say('gas', Math.round(q.gas)); }
  else if (a === 'crank') { if (q.fl || q.by !== p.id) return; q.on = 1; q.tick = 0; dash(p, q); return say('on', q.bike); } else return;
  const w = need(q); say('fix', w.a === 'board' ? '' : w.n);
}
const dash = (p, q) => { p.eng = q.on ? 1 : 0; p.dash = [Math.ceil(q.gas * 2) / 2, Math.ceil(q.hp / 5) * 5]; };
const crew = (g, q) => q.sit ? q.sit.map(s => s[1]) : BK.riders(g, q).filter(p => p.pas).map(p => p.pas), seat = (g, q) => { const L = crew(g, q), S = BK.SEAT[q.bike]; for (let i = 2; i < S.length; i++) if (!L.includes(i)) return i; return 0; };
function helm(g, p, q) { q.by = p.id; p.pas = 0; p.x = q.x; p.y = q.y; p.a = q.a; p.vel = 0; dash(p, q); return 1; }
function board(g, p, q) {
  if (p.st || p.drag || p.bike || need(q).a !== 'board') return 0; const d = q.by >= 0 && g.ps.find(o => o.id === q.by); if (d && d.vel > 1.5) return g.no('รอให้เรือจอดก่อน'); const n = d ? seat(g, q) : 0; if (d && !n) return g.no('เรือเต็มแล้ว');
  p.bike = q.id; q.u = 1; p.open = null; p.charge = -1; p.act = null; p.vel = 0; if (d) { p.pas = n; [p.x, p.y] = BK.seated(q, n); } else helm(g, p, q); g.emit({ k: 'ride', n: q.bike }); return 1;
}
// ปล่อยท้ายเรือแต่ยังอยู่บนเรือ
function release(g, p, q) { p.vel = p.eng = 0; p.dash = null; if (q.by === p.id) { q.x = p.x; q.y = p.y; q.a = +p.a.toFixed(2); q.by = -1; q.on = 0; p.pas = 0; p.pas = seat(g, q) || 2; [p.x, p.y] = BK.seated(q, p.pas); } }
function off(g, p, q) { const s = shore(g, q, p); if (!s) return 0; release(g, p, q); p.bike = ''; p.pas = 0; [p.x, p.y] = s; return 1; }
// หน้าต่างชั้น 2 ของห้องแถว: น้ำถึงเอวแล้วเทียบเรือหน้าบ้านปีนเข้าไปได้ และลงกลับมาที่เรือลำเดิมได้ถ้ายังจอดอยู่
const beside = (s, o, r) => hyp(o.x - s.to[0], o.y - s.to[1]) < r, skiff = (g, s) => g.piles.find(q => is(q) && need(q).a === 'board' && beside(s, q, 3.4) && (q.by < 0 || seat(g, q))) || null;
function sill(g, p, s) {
  if (!s.in) { const q = skiff(g, s); if (!q || !board(g, p, q)) return; g.emit({ k: 'stair', up: 0 }); return; }
  const q = BK.of(g, p); if (!is(q) || !beside(s, p, 3.6)) return; release(g, p, q); p.bike = ''; p.pas = 0; p.x = s.x; p.y = s.y; p.open = null; g.emit({ k: 'stair', up: 1 }); g.noise(p.x, p.y, 4, 'p');
}
const leave = (g, p) => { const q = BK.of(g, p); if (!is(q)) return BK.off(g, p); if (!off(g, p, q)) release(g, p, q); };

// ปุ่มบนเรือ เรียงตามความสำคัญ: อันแรก = ปุ่มหลัก อันที่สอง = ปุ่มรอง
function menu(g, p, q) {
  const L = [], add = (k, n, o = q) => L.push({ k, n, o }), d = q.by >= 0 ? q.by === p.id ? p : g.ps.find(o => o.id === q.by) : null, still = !d || !((d.vel || 0) > .6), K = KIND[q.bike];
  const f = g.ps.find(o => o !== p && o.st === 'down' && !o.away && hyp(o.x - p.x, o.y - p.y) < 2.2); if (f) add('help', 'ช่วยเพื่อนลุก', f);
  if (q.by < 0) add('helm', K.tank ? 'ถือท้ายเรือ' : 'พายเรือ'); { const s = still && g.m.steps.find(s => s.k === 'sill' && beside(s, p, 2.8)); if (s) add('sill', 'ปีนเข้าหน้าต่างชั้น 2', s); } if (K.tank && q.by === p.id && !q.on && !q.fl && q.gas > .05 && q.hp > 0) add('crank', 'ดึงเชือกสตาร์ท'); if (shore(g, q, p)) add('off', 'ขึ้นฝั่ง');
  if (still) { if (K.tank && !q.on && q.gas < 2 && g.has(p, 'fuel')) add('gas', 'เติมน้ำมันเรือ'); const s = g.m.fish.find(o => o.n > 0 && hyp(o.x - p.x, o.y - p.y) < 3); if (s) add('fish', g.has(p, 'net') ? 'ช้อนปลา' : 'ตักน้ำคลอง', s); }
  if (p.pas > 1 && GN.can(g, p)) add('load', 'บรรจุกระสุน', null); if (still && p.open !== q.id) add('hold', BK.CLASS[q.bike].box); if (still && q.on && q.by === p.id) add('stop', 'ดับเครื่อง'); return L;
}
function press(g, p, n) {
  const q = BK.of(g, p), o = n.o; if (!is(q)) return 0;
  if (n.k === 'helm') return q.by < 0 ? helm(g, p, q) : 0; if (n.k === 'off') { const d = g.ps.find(d => d.id === q.by); if (d && d.vel > 3) return g.no('ชะลอเรือก่อน'); return off(g, p, q); }
  if (n.k === 'sill') { const d = g.ps.find(d => d.id === q.by); if (d && d.vel > .6) return g.no('จอดเรือก่อน'); p.act = { k: 'step', t: 0, d: 2.2, o: { ...o, in: 1 }, tick: 0 }; return 1; }
  if (n.k === 'crank' || n.k === 'gas') return start(g, p, q, n.k); if (n.k === 'stop') { q.on = 0; dash(p, q); g.emit({ k: 'car', a: 'off', n: '', b: 1 }); return 1; } if (n.k === 'load') return GN.load(g, p); if (n.k === 'hold') { p.open = q.id; p.srch = 0; g.emit({ k: 'open' }); return 1; }
  p.act = { k: n.k, t: 0, d: n.k === 'help' ? 5 : g.has(p, 'net') ? 6 : 2, o, tick: 0 }; return 1;
}

// ---------- ขับ (หน้าเว็บใช้เดาล่วงหน้าด้วย) ----------
// จุดตามแนวเรือ แต่ละจุดเป็นวงกลม ถ้าทับฝั่งดันเรือออก · ยังทับอยู่ = ไปไม่ได้
const ribs = q => { const [A] = BK.HALF[q.bike], o = BK.OFF[q.bike] || 0, r = KIND[q.bike].r, a = A - r, n = Math.ceil(2 * a / .75), L = []; for (let i = 0; i <= n; i++) L.push(o - a + 2 * a * i / n); return L; };
function settle(m, p, q) {
  const L = ribs(q), r = KIND[q.bike].r, C = Math.cos(p.a), S = Math.sin(p.a);
  for (let k = 0; k < 6; k++) { let px = 0, py = 0; for (const u of L) { const x = p.x + C * u, y = p.y + S * u; for (let j = Math.floor(y - r); j <= Math.floor(y + r); j++) for (let i = Math.floor(x - r); i <= Math.floor(x + r); i++) if (!wet(m, i, j)) { const dx = x - cl(x, i, i + 1), dy = y - cl(y, j, j + 1), d = hyp(dx, dy); if (d >= r) continue; if (d < 1e-6) { const s = u > 0 ? -1 : 1; px += C * s * r; py += S * s * r; } else { const w = (r - d) / d; if (Math.abs(dx * w) > Math.abs(px)) px = dx * w; if (Math.abs(dy * w) > Math.abs(py)) py = dy * w; } } } if (!px && !py) return 1; p.x += px * 1.02; p.y += py * 1.02; } return 0;
}
const bump = (g, q, x, y, a) => { let d = 9; for (const o of g.piles) if (o !== q && is(o) && Math.abs(o.x - x) < 7 && Math.abs(o.y - y) < 7) for (const u of ribs(q)) d = Math.min(d, BK.gap(o, x + Math.cos(a) * u, y + Math.sin(a) * u) - KIND[q.bike].r); return d; };
function drive(g, p, q, dt, i, l) {
  const K = KIND[q.bike]; if (p.pas) { p.vel = 0; p.mv = 'still'; return l; } if (p.grabs.length) { p.vel = 0; p.mv = 'still'; return 0; }
  let v = p.vel || 0; const x = p.x, y = p.y, a = p.a, hp = p.dash ? p.dash[1] : 100, eng = K.tank && p.eng, go = l > .1 && !p.act;
  if (go) { const d = adiff(Math.atan2(i.my, i.mx), p.a), D = Math.abs(d), hard = i.run && (eng || p.sta > 0 && !p.wind), top = eng ? K.v[hard ? 1 : 0] : K.tank || hp <= 0 ? K.hand : K.v[hard ? 1 : 0], t = D > 1.9 ? 0 : top * (l < .5 ? .6 : 1) * (1 - .45 * Math.min(1, D / 1.4)); p.a += cl(d, -K.turn * dt, K.turn * dt); v += cl(t - v, -K.drag * 2 * dt, K.acc * dt); if (hard && !eng) { p.sta = Math.max(0, p.sta - 2.2 * dt * (p.ec || 1)); p.rest = Math.max(p.rest, .8); if (p.sta <= 0) p.wind = 1; } } else v = Math.max(0, v - K.drag * dt);
  if (v > .01 || go) {
    const n = v * dt, C = Math.cos(p.a), S = Math.sin(p.a), was = bump(g, q, x, y, a); p.x += C * n; p.y += S * n; const ok = settle(g.m, p, q) && clear(g, q, p, was), m = ok ? (p.x - x) * C + (p.y - y) * S : 0; if (!ok) { p.x = x; p.y = y; p.a = a; }
    p.walk += Math.max(0, m); if (n > 1e-4 && m < n * .45) { if (v > K.hard) g.scar(p, q, v); v = Math.min(v, 1) * .5; } else if (m < n * .9) v *= 1 - dt * 1.2;
    if (go && !eng) { p.stepT -= dt; if (p.stepT <= 0) { p.stepT = .95; g.noise(p.x, p.y, K.tank ? 5 : K.loud, 'p', 0, 1); g.emit({ k: 'step', m: 'row' }); } }
  }
  p.vel = v; p.mv = v > .35 ? 'drive' : 'still'; return 0;
}
const clear = (g, q, p, was) => { const d = bump(g, q, p.x, p.y, p.a); return d > 0 || d >= was - 1e-6; };
function scar(g, p, q, v) { q.hp = Math.max(0, q.hp - (v - 3) * 2.5); g.emit({ k: 'bump', x: p.x, y: p.y, q: Math.min(1, v / 9), w: 1 }); g.quiet(q.x, q.y, 15, 'car'); if (q.hp <= 0 && q.on) { q.on = 0; g.emit({ k: 'car', a: 'dead', n: '', b: 1 }); } }

// ทุกก้าว (เซิร์ฟเวอร์): ใครถือท้ายไม่ไหวก็ปล่อย · น้ำมัน เสียงเครื่อง · ลอดใต้สะพานหรือแล่นอยู่ ถูกคว้าไม่ได้
function follow(g) { for (const p of g.ps) { const q = p.bike && BK.of(g, p); if (!is(q)) continue; if (q.by === p.id && (p.st || p.away || p.slp)) release(g, p, q); if (p.grabs.length) p.vel = 0; } }
function run(g, dt) {
  const keep = g.p; for (const q of g.piles) {
    if (!is(q)) continue; const R = BK.riders(g, q), p = R.find(p => p.id === q.by), v = p ? p.vel : 0, K = KIND[q.bike], low = under(g, q); for (const r of R) if (low || v > 2) r.safe = Math.max(r.safe, .3); if (!p) { q.on = 0; continue; } g.p = p;
    if (q.on) { q.gas -= v * dt * K.per / 1000 + dt * K.per / 6000; g.heat += dt * .02; if (q.gas <= 0) { q.gas = 0; q.on = 0; g.emit({ k: 'car', a: 'dry', n: '', b: 1 }); } if ((q.tick -= dt) <= 0) { q.tick = 1; const n = g.ev.length; g.noise(q.x, q.y, v > 2 ? K.loud : K.low, 'car', 2); for (const e of g.ev.slice(n)) if (e.k === 'noise') e.mute = 1; } } else if (v > .5) SK.learn(g, p, 'str', dt / 60); dash(p, q);
  } g.p = keep;
}
const BOAT = { AT, TIME, is, spawn, deck, wet, shores, bankAt, across, under, shore, need, lack, start, done, seat, helm, board, release, off, skiff, sill, leave, menu, press, settle, drive, scar, follow, run }; if (N) module.exports = BOAT; else root.BOAT = BOAT;
})(typeof window !== 'undefined' ? window : globalThis);
