'use strict';
// 🧑‍🤝‍🧑 players the town plays by itself (2 Jan, owner): real accounts (a.ai) that start with nothing and grow by what they do. No shortcuts: every step and every press goes through onMessage like a phone's.
// Here: who they are, when they come and go, how they walk, how they make up their mind. What they can do = mategoals.js, what they learn from real players = matelearn.js (sums, no names; saved in meta.mates.L).
// Never in a number, a rank, a record, a prize or the "ออนไลน์" count: whoever lists people asks town.people() (no a.ai in it). They write nothing and trade nothing. An admin sees 🤖 on the profile. ON = false: all go home.
const D = require('./data'), G = require('./mategoals'), ML = require('./matelearn'), STEPS = require('./steps'), crypto = require('crypto');
// MATES=0 switches them off; MATES_FAST=8: thinks, waits and comes in 8 times faster (tests)
const ON = process.env.MATES !== '0', FAST = +process.env.MATES_FAST || 1, CAST = 24, MAX = 6, MIN_ = 60e3, H = 3600e3, { ST, GOALS } = G, ROOM = Object.fromEntries(D.ROOMS.map(r => [r.id, r])), rnd = (a, b) => a + Math.random() * (b - a), pick = L => L[Math.floor(Math.random() * L.length)];
// 🏷️ they think up their own name
const NM = { f: ['มิ้น', 'พลอย', 'แพร', 'ฟ้า', 'ใบเตย', 'น้ำหวาน', 'ข้าวฟ่าง', 'ไอซ์', 'แนน', 'เฟิร์น', 'Praew', 'Mook', 'Baitoey', 'Fern', 'Nene'], m: ['ต้น', 'อาร์ม', 'เก่ง', 'โอ๊ต', 'บอส', 'กอล์ฟ', 'ภูมิ', 'ปอนด์', 'นัท', 'แบงค์', 'Boss', 'Arm', 'Kong', 'Nut', 'Tor'], x: ['ปลาทู', 'หมูกรอบ', 'ข้าวปั้น', 'ชานม', 'ไข่ตุ๋น', 'แมวส้ม', 'กะทิ', 'Mochi', 'Latte', 'Kitty'] };
const TAIL = ['', '', 'จัง', 'คุง', 'ซี่', 'น้อย', 'จ้า', '99', '_TH', 'z', 'zz', '2k', '07', 'xx', ' ใจดี', 'มาแล้ว', 'สายชิล', '.ig'];
const naming = (g, r = Math.random) => { const q = L => L[Math.floor(r() * L.length)], n = q(r() < .3 ? NM.x : NM[g]); return ((r() < .12 && /[ก-๙]/.test(n) ? 'น้อง' : '') + n + q(TAIL)).slice(0, 16); };
// ⏳ how long they play and stay away: a few minutes, an evening, days; nobody keeps hours
const playMs = (r = Math.random) => Math.exp(Math.log(4) + r() * Math.log(75)) * MIN_;   // 4 min … 5 h, half under 35 min
const awayMs = (r = Math.random) => { const x = r(); return x < .3 ? (4 + r() * 50) * MIN_ : x < .6 ? (1 + r() * 6) * H : x < .92 ? (8 + r() * 24) * H : (2 + r() * 5) * 24 * H; };
// own experience: how good a thing was a minute, worth more when money is short; 1 = like the rest
const worthOf = (ai, k) => { const q = ai.q[k], all = Object.values(ai.q); if (!q || all.length < 2) return 1.15; const m = all.reduce((s, x) => s + x[0], 0) / all.length || 1; return Math.max(.4, Math.min(2.2, (q[0] + m * .3) / (m * 1.3 || 1))); };
function felt(ai, k, gain, min) { const q = ai.q[k] ||= [0, 0], v = Math.max(0, gain / Math.max(.3, min)); q[1]++; q[0] = +(q[0] + (v - q[0]) / Math.min(q[1], 12)).toFixed(2); ai.n[k] = (ai.n[k] || 0) + 1; }
module.exports = town => {
const PUBLIC_DOORS = D.STATIONS.filter(s => s.type === 'door' && s.area === 'town' && s.house === undefined && !s.renov && s.bld && ROOM[s.to]);
const {
  SPEED, accounts, areaId, buildingOpen, dayKey, gdirty, isAdmin, login, now, online, onMessage, speedOf, walkableIn,
} = town;
const L = () => town.mates.L ||= ML.fresh(), B = new Map(), mem = new WeakMap(), ais = () => [...accounts.values()].filter(a => a.ai), walk = () => walkableIn('town');
let shoreL = null, warmI = 0, lookAt = 0, gateAt = now() + 20e3 / FAST, fadeAt = now() + H, popAt = 0, pop = {}, last = now();

// 🧠 what this real player is doing just now → sums
function doing(o) {
  const area = areaId(o), out = area === 'town' ? { x: o.x, y: o.y } : {}, st = ST['staff_' + o.career]; if (o.down || o.afk) return null;
  if (o.cast) return { k: 'fish', ...out }; if (o.fun) return { k: 'ride', ...out }; if (o.mis || st && st.area === area && Math.hypot(st.x - o.x, st.y - o.y) < 4) return { k: 'work', job: o.career, ...out };
  if (o.pose === 'seat') return { k: 'sit', ...out }; return area === 'town' ? { k: 'walk', ...out } : PUBLIC_DOORS.some(d => d.to === area) ? { k: 'shop', shop: area } : null;
}
function learn(t) {
  for (const o of online.values()) if (o.login && !o.ai && !isAdmin(o)) { const s = doing(o); mem.set(o, s && ML.see(L(), s, mem.get(o), t)); }
  if (t > fadeAt) { fadeAt = t + H; ML.fade(L()); gdirty(); }
  if (t > popAt) { popAt = t + 6 * H; pop = {}; for (const a of accounts.values()) if (a.login && !a.ai && !isAdmin(a) && t - (a.lastOff || 0) < 14 * 24 * H) for (const [k, f] of [['car', 'vehicles'], ['fit', 'outfits'], ['pet', 'pets'], ['furn', 'furniture']]) for (const id of a[f] || []) pop[k + ':' + id] = (pop[k + ':' + id] || 0) + 1; }
}

// 👣 the way there over the ground a player may stand on: squares, each step checked once (STEPS.pathClear, as move() does)
const edge = new Map(), OFF = [[1, 0], [-1, 0], [0, 1], [0, -1]];
function open4(x, y) { const k = y * D.W + x; let e = edge.get(k); if (e === undefined) { e = 0; OFF.forEach(([a, b], i) => { if (STEPS.pathClear(D.WALK, x + .5, y + .5, x + a + .5, y + b + .5)) e |= 1 << i; }); edge.set(k, e); } return e; }
function way(a, gx, gy) {
  const sx = Math.floor(a.x), sy = Math.floor(a.y), tx = Math.floor(gx), ty = Math.floor(gy), K = (x, y) => y * D.W + x, from = new Map([[K(sx, sy), -1]]), Q = [[sx, sy]]; let best = [sx, sy], bd = Math.hypot(tx - sx, ty - sy);
  for (let i = 0; i < Q.length && Q.length < 14000; i++) {
    const [x, y] = Q[i], d = Math.hypot(tx - x, ty - y); if (d < bd) { bd = d; best = Q[i]; } if (!d) break;
    let e = open4(x, y); if (!i) e = 15; OFF.forEach(([p, q], j) => { const k = K(x + p, y + q); if (e >> j & 1 && !from.has(k) && (i || STEPS.pathClear(D.WALK, a.x, a.y, x + p + .5, y + q + .5))) { from.set(k, K(x, y)); Q.push([x + p, y + q]); } });
  }
  const P = []; for (let k = K(...best); k !== -1; k = from.get(k)) P.unshift([k % D.W + .5, Math.floor(k / D.W) + .5]); P.shift();
  const end = P[P.length - 1] || [a.x, a.y]; if (Math.hypot(gx - end[0], gy - end[1]) < 1 && STEPS.pathClear(D.WALK, ...end, gx, gy)) P.push([gx, gy]);
  return { P, left: bd };
}
function make(a, ws) {
  const b = { a, ws, ev: ws.ev, t0: now(), run: null, job0: null, step: null, until: now() + playMs(), area: () => areaId(a), day: dayKey,
    take: k => { const v = b.ev[k]; delete b.ev[k]; return v; },
    say: m => onMessage(ws, JSON.stringify(m)), act: (st, x, m = {}) => b.say({ ...m, t: 'act', st, a: x }),
    open: area => area === 'town' || PUBLIC_DOORS.some(d => d.to === area && buildingOpen(d.bld)),
    long: k => ML.secs(L(), k) * a.ai.taste.slow / FAST, nearest: S => S.filter(s => b.open(s.area)).sort((p, q) => gap(p) - gap(q))[0] || S[0],
    spot: () => { const S = Object.entries(L().spot), w = walk(); if (S.length > 3 && Math.random() < .8) { const [cx, cy] = ML.draw(S).split(',').map(Number), q = w.filter(([x, y]) => Math.floor(x / ML.CELL) === cx && Math.floor(y / ML.CELL) === cy); if (q.length) return pick(q).map(v => v + .5); } return pick(w).map(v => v + .5); },
    shore: () => { const S = [...shoreL ||= walk().filter(([x, y]) => D.waterPool(x + .5, y + .5)).map(([x, y]) => [x + .5, y + .5])].sort((p, q) => Math.hypot(p[0] - a.x, p[1] - a.y) - Math.hypot(q[0] - a.x, q[1] - a.y)); return pick(S.slice(0, 30)); },
    bench: () => pick(D.STATIONS.filter(s => s.type === 'seat' && s.area === 'town' && ![...online.values()].some(o => o.seat === s.id)).sort((p, q) => gap(p) - gap(q)).slice(0, 10)),
    room: () => { const S = Object.entries(L().shop).filter(([id]) => ROOM[id] && b.open(id)), id = S.length && Math.random() < .7 ? ML.draw(S) : pick(PUBLIC_DOORS.filter(d => buildingOpen(d.bld)))?.to, w = ROOM[id] && walkableIn(id); return w?.length ? [id, ...pick(w).map(v => v + .5)] : null; },
    job: J => J.length ? ML.draw(J.map(c => [c, 1 + (L().job[c] || 0)])) : null };
  const gap = s => (s.area === b.area() ? 0 : 12) + Math.hypot((s.area === 'town' || s.area === b.area() ? s.x : ROOM[s.area]?.outside.x) - a.x, (s.area === 'town' || s.area === b.area() ? s.y : ROOM[s.area]?.outside.y) - a.y);
  return b;
}
// 💭 what now? what hurts first, then what waits, then the wish, then curiosity, then habit (own experience × what people in this town do next)
function decide(b) {
  const a = b.a, ai = a.ai, K = ai.know, can = k => K[k] && (k !== 'work' || b.open(ST['staff_' + a.career]?.area || 'town')) && (!GOALS[k].ready || GOALS[k].ready(a, dayKey())) && (!GOALS[k].at || G.ST && GOALS[k].at.some(id => b.open(ST[id].area))), hm = k => Math.random() < k;
  if (ai.todo?.length) return ai.todo.shift();   // (only tests write this)
  if (a.hunger < 35 && can('eat')) return 'eat'; if (a.energy < 20) return can('ride') ? 'ride' : 'nap';
  if (a.happy < 30 && can('ride')) return 'ride';
  const menu = Object.keys(GOALS).filter(k => GOALS[k].menu), m = menu.filter(k => can(k)); if (m.length && hm(.35)) return pick(m);
  if (G.fishOf(a) >= 3 + ai.taste.slow * 4 && can('sell')) return 'sell'; if (can('job') && hm(.6)) return 'job'; if (can('home') && hm(.5)) return 'home';
  if (!ai.want || hm(.03)) ai.want = G.wish(a, pop); const w = ai.want; if (w && a.money > G.price[w.k](w.id) * 1.15 + 300 && !G.has(a, w.k, w.id) && hm(.5)) return 'buy';
  const un = Object.keys(GOALS).filter(k => !K[k] && (GOALS[k].at || GOALS[k].menu)); if (un.length && hm(.15 + .3 * ai.taste.nosy)) return 'look';
  const acts = ML.ACTS.filter(k => k === 'walk' || k === 'shop' || k === 'sit' || can(k)); return ML.next(L(), ai.last || 'walk', acts, Math.random, k => worthOf(ai, k));
}
function* look(b) {   // 🔎 try something never tried: press a button on the phone, or walk over and see
  const a = b.a, un = Object.keys(GOALS).filter(k => !a.ai.know[k]), here = un.filter(k => GOALS[k].menu), out = un.filter(k => GOALS[k].at), k = here.length && (!out.length || Math.random() < .4) ? pick(here) : pick(out); if (!k) return;
  if (GOALS[k].menu) yield { wait: rnd(3, 12) }; else { const s = b.nearest(GOALS[k].at.map(id => ST[id])); if (!b.open(s.area)) return; yield { st: s.id }; if (b.area() !== s.area) return; yield { wait: rnd(4, 18) }; }
  a.ai.know[k] = 1; if (k === 'job') a.ai.know.work = 1;
}
const purse = a => (a.money || 0) / 40 + (a.gems || 0) / 2 + (a.earned || 0) / 40 + (a.happy || 0) / 3 + (a.energy || 0) / 6 + Object.values(a.xp || {}).reduce((s, x) => s + (+x || 0), 0) * 6;
function think(b) {
  const a = b.a, ai = a.ai; if (b.job0) { const [k, v, t] = b.job0; felt(ai, k, purse(a) - v, (now() - t) / MIN_); if (ML.ACTS.includes(k)) ai.last = k; a.sd = true; }
  const k = decide(b); b.doing = k; b.job0 = [k, purse(a), now()]; b.run = k === 'look' ? look(b) : GOALS[k].run(b); b.step = null;
}
// one step of a walk-through: true = done, go on
function stepDone(b, s, t) {
  const a = b.a; if (s.at0 === undefined) { s.at0 = t; if (s.st) { const q = ST[s.st], f = q && front(q); if (!f) return true; s.go = [q.area, ...f]; } }
  if (s.wait !== undefined) return t - s.at0 > s.wait * 1000 / (s.wait > 2 ? FAST : 1); if (s.till) return s.till() || t - s.at0 > s.max * 1000;
  if (!s.go || t - s.at0 > (s.max || 240) * 1000) return true;
  const [area, x, y] = s.go, here = areaId(a);
  if (here === area) { if (Math.hypot(a.x - x, a.y - y) < (s.close || .3)) return face(b, s); if (go(b, x, y, t) !== 'end') return; const F = fronts[s.st], i = F ? F.findIndex(q => q[0] === x && q[1] === y) : -1; if (i < 0 || F.length < 2) return true;
    F.splice(i, 1); s.go = [area, ...front(ST[s.st])]; return; }   // no way to that square (behind a fence): never again, another one
  const R = D.roomAt(a.x, a.y); if (R) { if (Math.hypot(a.x - R.exit.x, a.y - R.exit.y) < 1.2) { if (t > (b.doorAt || 0)) { b.doorAt = t + 1500; b.say({ t: 'exit' }); b.path = null; } return; } return void go(b, R.exit.x, R.exit.y, t); }
  if (here !== 'town') { const q = ST[/^yard/.test(here) ? 'ygate' + here.slice(4) : here === 'housing' ? 'gate_town_h' : here === 'temple' ? 'gate_town_t' : '']; if (!q) return true;   // out of a yard, the village, the temple grounds: through the gate
    if (Math.hypot(a.x - q.x, a.y - q.y) < (q.r || 1.3) + .8) { if (t > (b.doorAt || 0)) { b.doorAt = t + 2500; b.say({ t: 'act', st: q.id, a: 'go' }); b.path = null; } return; } return void go(b, ...(s.gate ||= front(q) || [q.x, q.y]), t); }
  const d = PUBLIC_DOORS.find(d => d.to === area && buildingOpen(d.bld)); if (!d) return true;
  if (Math.hypot(a.x - d.x, a.y - d.y) < 1.3) { if (t > (b.doorAt || 0)) { b.doorAt = t + 1500; b.say({ t: 'enter', st: d.id }); b.path = null; } return; } go(b, d.x, d.y, t);
}
const face = (b, s) => { const q = s.st && ST[s.st]; if (q) b.say({ t: 'p', x: b.a.x, y: b.a.y, f: Math.round((Math.atan2(q.y - b.a.y, q.x - b.a.x) + Math.PI) / (Math.PI / 4)) % 8, fx: b.ws.fx }); return true; };
const fronts = {};   // free ground before a counter, a few squares to choose from, so two do not stand in each other
function front(s) { const F = fronts[s.id] ||= (walkableIn(s.area) || []).map(([x, y]) => [x + .5, y + .5]).filter(([x, y]) => Math.hypot(x - s.x, y - s.y) < (s.r || 1.3) + .7 && open4(Math.floor(x), Math.floor(y))); const free = F.filter(([x, y]) => ![...online.values()].some(o => Math.hypot(o.x - x, o.y - y) < .7)); return pick(free.length ? free : F); }
function go(b, x, y, t) {
  const a = b.a, key = Math.round(x * 2) + ',' + Math.round(y * 2), fx = b.ws.fx; if (!b.path || b.path.key !== key || b.path.fx !== fx) { const w = way(a, x, y); b.path = { key, fx, L: w.P, far: w.left > 2, n: (b.path?.key === key ? b.path.n : 0) + 1 }; if (b.path.n > 6) { b.path = null; return 'end'; }
    const car = (a.vehicles || []).filter(k => D.VEHICLES[k]?.price > 0 && !D.VEHICLES[k].fly).sort((p, q) => D.VEHICLES[q].price - D.VEHICLES[p].price)[0]; if (areaId(a) === 'town' && !a.mis && car && !a.ride && w.P.length > 14 && !a.cast) b.say({ t: 'ride', v: car, on: 1 }); }
  const P = b.path.L; let left = SPEED * speedOf(a) * .97 * b.dt, nx = a.x, ny = a.y; if (!P.length) { b.path = null; return 'end'; }
  while (left > 0 && P.length) { const [p, q] = P[0], d = Math.hypot(p - nx, q - ny); if (d <= left) { left -= d; nx = p; ny = q; P.shift(); } else { nx += (p - nx) / d * left; ny += (q - ny) / d * left; left = 0; } }
  const f = Math.round((Math.atan2(ny - a.y, nx - a.x) + Math.PI) / (Math.PI / 4)) % 8; b.say({ t: 'p', x: +nx.toFixed(2), y: +ny.toFixed(2), f, fx }); if (!P.length && a.ride) b.say({ t: 'ride', v: '' });
}
function body(b, t) {
  const a = b.a, hc = b.take('hc'); if (hc) setTimeout(() => b.say({ t: 'hc', tok: hc.tok }), rnd(1500, 7000)).unref?.();
  const r = b.take('req'); if (r) setTimeout(() => b.say({ t: 'req_ans', id: r.id, ok: r.kind === 'phone' }), rnd(2500, 9000)).unref?.();   // a number: yes; anything else: no
  if (a.down) return; if (a.trade) b.say({ t: 'trade_cancel' });
  if (t - b.t0 < b.warm) return;   // looks at the screen first
  if (!b.run) think(b);
  for (let i = 0; i < 4; i++) { if (!b.step) { const q = b.run.next(); if (q.done) { b.run = null; b.warm = t - b.t0 + rnd(.8, 6) * 1000 / FAST; return; } b.step = q.value; } if (!stepDone(b, b.step, t)) return; b.step = null; }
}

// 🚪 in and out. A new face now and then, one at a time, until the cast is full
function socket() {
  const WANT = /^\{"t":"(hc|fix|mt|mq|mini|mtw|dtest|req|loginfail|newchar)"/, ws = { readyState: 1, ip: '127.0.0.1', ev: {}, fx: 0, ping() { }, on() { }, close() { ws.readyState = 3; }, terminate() { ws.readyState = 3; }, send(s) { if (typeof s !== 'string' || !WANT.test(s)) return; const m = JSON.parse(s); if (m.t === 'fix') ws.fx = m.fx || 0; ws.ev[m.t] = m; } };
  return ws;
}
function begin(ws) { const a = ws.acct; if (!a || a.ws !== ws) return null; const b = make(a, ws); b.warm = rnd(2, 12) * 1000 / FAST; a.ai.until = b.until; B.set(a, b); return b; }
function newcomer() {
  const g = Math.random() < .5 ? 'f' : 'm'; let name = ''; for (let i = 0; i < 40 && (!name || town.byName(name) || town.impersonates(name)); i++) name = naming(g);
  const ws = socket(); ws.ai = { q: {}, n: {}, know: { walk: 1, sit: 1, fish: 1, shop: 1, nap: 1, buy: 1, home: 1 }, taste: { car: rnd(.3, 2), fit: rnd(.3, 2), pet: rnd(.3, 2), furn: rnd(.3, 2), luck: rnd(.1, .9), nosy: Math.random(), slow: rnd(.6, 1.6) }, want: null };
  login(ws, { name: 'p' + crypto.randomInt(1e7, 1e8).toString(36) + 'x', pin: String(crypto.randomInt(1e7, 1e8)), mode: 'register', create: 1, cname: name, gender: g, shirt: pick(D.SHIRTS), skin: pick(Object.keys(D.LOOKS.skin)), face: pick(Object.keys(D.LOOKS.face || { f1: 1 })) });
  const a = ws.acct; if (!a) return console.error('[mates] no account', ws.ev.loginfail?.msg);
  gdirty(); return begin(ws);
}
function back(a) { const ws = socket(); login(ws, { name: a.login }, a); return begin(ws); }
function leave(b, t) { const a = b.a; b.ws.readyState = 3; B.delete(a); if (a.ws === b.ws) town.detach(a); a.ai.back = t + awayMs(); a.sd = true; }
// how lively this hour really is, 0…1 (1 = the fullest hour of the day, or nothing known yet)
function hourPull(t) { const S = Array.from({ length: 24 }, () => [0, 0]), h = x => new Date(x + 7 * H).getUTCHours(); for (const [ts, n] of town.onLog) { const e = S[h(ts * 1000)]; e[0] += n; e[1]++; } const A = S.map(([s, c]) => c ? s / c : 0), top = Math.max(...A); return top && S[h(t)][1] ? Math.max(.25, A[h(t)] / top) : 1; }
function gate(t) {
  gateAt = t + rnd(25, 110) * 1000 / FAST; if (!ON) { for (const b of [...B.values()]) leave(b, t); return; }
  const tired = [...B.values()].find(b => t > b.until && !b.a.mis && !b.a.fun || t > b.until + 20 * MIN_); if (tired) return leave(tired, t);
  const S = ais(), M = town.mates; if (B.size >= MAX) return;
  if (S.length < CAST && t > (M.newAt || 0)) { M.newAt = t + (S.length < 3 ? rnd(15, 60) * MIN_ : rnd(2, 11) * H) / FAST / FAST; gdirty(); return newcomer(); }
  const due = S.filter(a => !B.has(a) && !a.ws && !a.ban && t > (a.ai.back || 0)); if (!due.length) return; const a = pick(due); if (Math.random() > hourPull(t)) { a.ai.back = t + rnd(20, 90) * MIN_; a.sd = true; return; } return back(a);
}
function mateTick(t) {
  const dt = Math.min(.5, (t - last) / 1000); last = t; if (warmI >= 0) { const w = walk(); for (let i = 0; i < 60 && warmI < w.length; i++) open4(...w[warmI++]); if (warmI >= w.length) warmI = -1; }   // the ground is looked over a little at a time, so the first long walk costs nobody a hitch
  if (t > lookAt) { lookAt = t + 20e3; learn(t); }
  for (const [a, b] of B) { if (a.ws !== b.ws || b.ws.readyState !== 1) { leave(b, t); continue; } b.dt = dt; try { body(b, t); } catch (e) { console.error('[mates]', b.doing, e); b.run = null; b.step = null; b.warm = t - b.t0 + 5000; } }
  if (t > gateAt) gate(t);
}
const mateLog = () => [...B.values()].map(b => ({ n: b.a.name, c: b.a.career, lc: Math.round(b.a.money), area: b.area(), x: +b.a.x.toFixed(1), y: +b.a.y.toFixed(1), do: b.doing, want: b.a.ai.want?.id || '', know: Object.keys(b.a.ai.know).length, ride: b.a.ride || '' }));
if (process.env.MATES_LOG) setInterval(() => console.log('[mates]', JSON.stringify(mateLog())), 5000).unref();
return {
  mateTick,
};
};
Object.assign(module.exports, { naming, playMs, awayMs, worthOf, felt });
