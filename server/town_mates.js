'use strict';
// 🧑‍🤝‍🧑 players the town plays by itself (2 Jan, owner): real accounts (a.ai) that start with nothing and grow by what they do. No shortcuts: every step and every press goes through onMessage like a phone's.
// Here: who they are, when they come and go, how they walk, how they make up their mind. What they can do = mategoals.js, what they learn from real players = matelearn.js (sums, no names; saved in meta.mates.L).
// Never in a number, a rank, a record, a prize or the God page (the "ออนไลน์" number players see does count them: owner, 2 Jan): whoever lists people asks town.people() (no a.ai in it). They write nothing and trade nothing. An admin sees 🤖 on the profile. ON = false: all go home.
const D = require('./data'), G = require('./mategoals'), ML = require('./matelearn'), STEPS = require('./steps'), crypto = require('crypto');
// MATES=0 switches them off; MATES_FAST=8: thinks, waits and comes in 8 times faster (tests)
const ON = process.env.MATES !== '0', FAST = +process.env.MATES_FAST || 1, BUSY = 12, MIN_ = 60e3, H = 3600e3, { ST, GOALS } = G, ROOM = Object.fromEntries(D.ROOMS.map(r => [r.id, r])), rnd = (a, b) => a + Math.random() * (b - a), pick = L => L[Math.floor(Math.random() * L.length)];
// no ceiling on how many (owner, 2 Jan). Only when their thinking takes more than BUSY ms of a 100 ms tick does nobody more come in until it is quicker: real players never lag for them
const { naming } = require('./matenames');   // they think up their own name
// ⏳ how long they play and stay away: a few minutes, an evening, days; nobody keeps hours
const playMs = (r = Math.random) => Math.exp(Math.log(4) + r() * Math.log(75)) * MIN_;   // 4 min … 5 h, half under 35 min
const awayMs = (r = Math.random) => { const x = r(); return x < .3 ? (4 + r() * 50) * MIN_ : x < .6 ? (1 + r() * 6) * H : x < .92 ? (8 + r() * 24) * H : (2 + r() * 5) * 24 * H; };
// own experience: how good a thing was a minute, worth more when money is short; 1 = like the rest
const worthOf = (ai, k) => { const q = ai.q[k], all = Object.values(ai.q); if (!q || all.length < 2) return 1.15; const m = all.reduce((s, x) => s + x[0], 0) / all.length || 1; return Math.max(.4, Math.min(2.2, (q[0] + m * .3) / (m * 1.3 || 1))); };
function felt(ai, k, gain, min) { const q = ai.q[k] ||= [0, 0], v = Math.max(0, gain / Math.max(.3, min)); q[1]++; q[0] = +(q[0] + (v - q[0]) / Math.min(q[1], 12)).toFixed(2); ai.n[k] = (ai.n[k] || 0) + 1; }
// 🥱 nobody does one thing over and over (owner, 2 Jan: "บอทตกปลาวน"): never the same thing twice running, and less each time it was among the last few. Work is a shift, it may go on. ai.did = the last six things
const fun = (ai, k) => { const D_ = ai.did || [], n = D_.filter(x => x === k).length; return k === 'work' ? 1 : D_[D_.length - 1] === k ? 0 : .4 ** n; };
const noted = (ai, k) => { ai.did = [...(ai.did || []), k].slice(-6); };
const BORN = new Set(['first', 'sign', 'chat', 'story', 'cure', 'farm', 'crops']);   // needs no finding out
// 🚪 where to stand at a gate, kept per gate: a trip from a yard to the temple goes through three (2 Jan: one spot was kept for the whole trip, so they walked to the village's edge and stood there)
const gateSpot = (s, q, front) => { if (s.gate?.id !== q.id) s.gate = { id: q.id, at: front(q) || [q.x, q.y] }; return s.gate.at; };
module.exports = town => {
const PUBLIC_DOORS = D.STATIONS.filter(s => s.type === 'door' && s.area === 'town' && s.house === undefined && !s.renov && s.bld && ROOM[s.to]);
const {
  SPEED, accounts, areaId, buildingOpen, dayKey, gdirty, isAdmin, login, now, online, onMessage, speedOf, walkableIn,
} = town;
const L = () => town.mates.L ||= ML.fresh(), B = new Map(), mem = new WeakMap(), ais = () => [...accounts.values()].filter(a => a.ai), walk = () => walkableIn('town');
let load = 0, shoreL = null, warmI = 0, lookAt = 0, gateAt = now() + 20e3 / FAST, fadeAt = now() + H, popAt = 0, pop = {}, last = now();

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
// Nobody walks along the squares (owner, 2 Jan: "เดินเป็นเส้นตรงเกินไป"): of the equally short ways the one near a gently bent line, corners cut, a little wobble (human)
const edge = new Map(), OFF = [[1, 0], [-1, 0], [0, 1], [0, -1]], W_ = D.WALK;
// every spot of the stretch may be stood on (a step can end anywhere on it, and an end is checked harder than what is passed)
function clear(p, q) { const n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / .15); for (let i = 1; i <= n; i++) if (W_.blocked(p[0] + (q[0] - p[0]) * i / n, p[1] + (q[1] - p[1]) * i / n, W_.RADIUS - .02)) return false; return STEPS.pathClear(W_, ...p, ...q); }
function open4(x, y) { const k = y * D.W + x; let e = edge.get(k); if (e === undefined) { e = 0; OFF.forEach(([a, b], i) => { if (STEPS.pathClear(D.WALK, x + .5, y + .5, x + a + .5, y + b + .5)) e |= 1 << i; }); edge.set(k, e); } return e; }
function way(a, gx, gy) {
  const sx = Math.floor(a.x), sy = Math.floor(a.y), tx = Math.floor(gx), ty = Math.floor(gy), K = (x, y) => y * D.W + x, far = new Map([[K(sx, sy), 0]]), Q = [[sx, sy]]; let best = [sx, sy], bd = Math.hypot(tx - sx, ty - sy);
  for (let i = 0; i < Q.length && Q.length < 14000; i++) {
    const [x, y] = Q[i], n = far.get(K(x, y)) + 1, d = Math.hypot(tx - x, ty - y); if (d < bd) { bd = d; best = Q[i]; } if (!d) break;
    let e = open4(x, y); if (!i) e = 15; OFF.forEach(([p, q], j) => { const k = K(x + p, y + q); if (e >> j & 1 && !far.has(k) && (i || STEPS.pathClear(D.WALK, a.x, a.y, x + p + .5, y + q + .5))) { far.set(k, n); Q.push([x + p, y + q]); } });
  }
  const dx = best[0] - sx, dy = best[1] - sy, len = Math.hypot(dx, dy) || 1, bow = rnd(-.14, .14) * Math.min(len, 30), off = (x, y) => { const u = ((x - sx) * dx + (y - sy) * dy) / len / len; return Math.abs(((x - sx) * dy - (y - sy) * dx) / len - bow * Math.sin(Math.PI * Math.max(0, Math.min(1, u)))); };
  let P = []; for (let [x, y] = best, n = far.get(K(x, y)); n > 0; n--) {
    P.unshift([x + .5, y + .5]); if (n === 1) break; const N = OFF.map(([p, q], j) => [x - p, y - q, j]).filter(([p, q, j]) => far.get(K(p, q)) === n - 1 && open4(p, q) >> j & 1).sort((p, q) => off(p[0], p[1]) - off(q[0], q[1]))[0]; if (!N) break; [x, y] = N;
  }
  P = human([a.x, a.y], P);
  const end = P[P.length - 1] || [a.x, a.y]; if (Math.hypot(gx - end[0], gy - end[1]) < 1 && STEPS.pathClear(D.WALK, ...end, gx, gy)) P.push([gx, gy]);
  return { P, left: bd };
}
// corners cut where the ground allows it, points a little off the middle of their square, long stretches slightly bent. Every step is checked, so nobody is pulled back
function human(at, P) {
  const out = []; for (let i = 0; i < P.length;) {
    let j = i; for (let k = i + 1, max = i + 3 + Math.random() * 12; k < P.length && k <= max; k++) if (clear(at, P[k])) j = k;
    let q = P[j]; if (j < P.length - 1) { const w = [q[0] + rnd(-.35, .35), q[1] + rnd(-.35, .35)]; if (clear(at, w) && clear(w, P[j + 1])) q = w; }
    const d = Math.hypot(q[0] - at[0], q[1] - at[1]); if (d > 3) { const s = rnd(-.09, .09) * d, m = [(at[0] + q[0]) / 2 - (q[1] - at[1]) / d * s, (at[1] + q[1]) / 2 + (q[0] - at[0]) / d * s]; if (clear(at, m) && clear(m, q)) out.push(m); }
    out.push(q); at = q; i = j + 1;
  }
  return out;
}
function make(a, ws) {
  const b = { a, ws, ev: ws.ev, t0: now(), run: null, job0: null, step: null, ends: 0, pace: .95, halt: 0, haltAt: now() + 9e3, sent: now(), looks: false, until: now() + playMs(), area: () => areaId(a), day: dayKey,
    take: k => { const v = b.ev[k]; delete b.ev[k]; return v; },
    say(m) {   // (a real phone says so when nobody has touched it for two minutes, and takes it back at the next touch)
      if (a.afk && m.t !== 'afk') onMessage(ws, '{"t":"afk","on":false}'); b.sent = now(); b.looks = Math.random() < .3; ws.err = null; onMessage(ws, JSON.stringify(m));
      if (ws.err) { const e = ws.err; ws.err = null; oops(b, 'err:' + m.t + (m.a || m.op || ''), `กด ${[m.t, m.st, m.a || m.op].filter(Boolean).join(' ')} แล้วเกมขัดข้อง: ${e?.message || e}`, 1); } },
    fail: (key, text, sure) => oops(b, key, text, sure), fish: () => G.fishOf(a), hour: () => town.hourNow(), month: () => D.dateAt(now()).month, ms: () => town.msOf(a), def: id => town.FOLK_DEF[id], npc: id => town.npcs.find(n => n.fid === id), st: id => ST[id],
    folk: () => town.npcs.filter(n => n.fid && town.FOLK_DEF[n.fid] && !n.away && n.area === 'town').sort((p, q) => Math.hypot(p.x - a.x, p.y - a.y) - Math.hypot(q.x - a.x, q.y - a.y)).slice(0, 6).sort(() => Math.random() - .5),
    act: (st, x, m = {}) => b.say({ ...m, t: 'act', st, a: x }),
    open: area => area === 'town' || PUBLIC_DOORS.some(d => d.to === area && buildingOpen(d.bld)),
    long: k => ML.secs(L(), k) * a.ai.taste.slow / FAST, nearest: S => S.filter(s => b.open(s.area)).sort((p, q) => gap(p) - gap(q))[0] || S[0],
    spot: () => { const S = Object.entries(L().spot), w = walk(); if (S.length > 3 && Math.random() < .8) { const [cx, cy] = ML.draw(S).split(',').map(Number), q = w.filter(([x, y]) => Math.floor(x / ML.CELL) === cx && Math.floor(y / ML.CELL) === cy); if (q.length) return pick(q).map(v => v + .5); } return pick(w).map(v => v + .5); },
    shore: () => { const S = [...shoreL ||= walk().filter(([x, y]) => [.1, .9].every(p => [.1, .9].every(q => D.waterPool(x + p, y + q)))).map(([x, y]) => [x + .5, y + .5])].sort((p, q) => Math.hypot(p[0] - a.x, p[1] - a.y) - Math.hypot(q[0] - a.x, q[1] - a.y)); return pick(Math.random() < .8 ? S.slice(0, 40) : S); },
    bench: () => pick(D.STATIONS.filter(s => s.type === 'seat' && s.area === 'town' && ![...online.values()].some(o => o.seat === s.id)).sort((p, q) => gap(p) - gap(q)).slice(0, 10)),
    room: () => { const S = Object.entries(L().shop).filter(([id]) => ROOM[id] && b.open(id)), open = PUBLIC_DOORS.filter(d => buildingOpen(d.bld)), till = open.filter(d => D.STATIONS.some(s => s.area === d.to && G.SELL[s.type])), id = S.length && Math.random() < .45 ? ML.draw(S) : pick(Math.random() < .8 && till.length ? till : open)?.to, w = ROOM[id] && walkableIn(id); return w?.length ? [id, ...pick(w).map(v => v + .5)] : null; },
    job: J => J.length ? ML.draw(J.map(c => [c, 1 + (L().job[c] || 0)])) : null };
  const gap = s => (s.area === b.area() ? 0 : 12) + Math.hypot((s.area === 'town' || s.area === b.area() ? s.x : ROOM[s.area]?.outside.x) - a.x, (s.area === 'town' || s.area === b.area() ? s.y : ROOM[s.area]?.outside.y) - a.y);
  return b;
}
// 💭 what now? what hurts first, then what waits, then the wish, then curiosity, then habit (own experience × what people in this town do next)
function decide(b) {
  const a = b.a, ai = a.ai, K = ai.know, can = k => (K[k] || BORN.has(k)) && (k !== 'work' || b.open(ST['staff_' + a.career]?.area || 'town')) && (!GOALS[k].ready || GOALS[k].ready(a, dayKey())) && (!GOALS[k].at || G.ST && GOALS[k].at.some(id => b.open(ST[id].area))), hm = k => Math.random() < k;
  if (ai.todo?.length) return ai.todo.shift();   // (only tests write this)
  if (can('cure')) return 'cure'; if (a.hunger < 45) K.eat = 1; if (a.hunger < 35 && can('eat')) return 'eat'; if (a.energy < 20) return can('ride') ? 'ride' : 'nap';
  if (a.happy < 30 && can('ride')) return 'ride';
  if (can('first') && hm(.9)) return 'first'; if (can('sign') && hm(a.nx.w ? .9 : .45)) return 'sign';   // 🌱 what the game asks of a newcomer comes first
  const menu = Object.keys(GOALS).filter(k => GOALS[k].menu), m = menu.filter(k => can(k)); if (m.length && hm(.35)) return pick(m);
  if (G.fishOf(a) >= 3 + ai.taste.slow * 4 && can('sell')) return 'sell'; if (can('job') && hm(.6)) return 'job'; if (can('home') && hm(.5)) return 'home'; if (can('hair') && hm(.12)) return 'hair';
  if (can('crops') && hm(.35)) return 'crops'; if (can('farm') && hm(Object.values(a.ycrops || {}).some(c => c[1] < now()) ? .35 : .1)) return 'farm';   // 🌱 vegetables at home
  if (!ai.want || hm(.03)) ai.want = G.wish(a, pop); const w = ai.want; if (w && a.money > G.price[w.k](w.id) * 1.15 + 300 && !G.has(a, w.k, w.id) && hm(.5)) return 'buy';
  if (can('story') && hm(.06 + .16 * ai.taste.nosy)) return 'story'; if (hm(.07)) return 'chat';
  const un = Object.keys(GOALS).filter(k => !K[k] && (GOALS[k].at || GOALS[k].menu)); if (un.length && hm(.2 + .3 * ai.taste.nosy + (a.career === 'none' ? .25 : 0))) return 'look';   // somebody new looks around a lot
  const acts = ML.ACTS.filter(k => k === 'walk' || k === 'shop' || k === 'sit' || can(k)); return ML.next(L(), ai.last || 'walk', acts, Math.random, k => worthOf(ai, k) * fun(ai, k));
}
function* look(b) {   // 🔎 try something never tried: press a button on the phone, or walk over and see
  const a = b.a, un = Object.keys(GOALS).filter(k => !a.ai.know[k]), here = un.filter(k => GOALS[k].menu), out = un.filter(k => GOALS[k].at), k = here.length && (!out.length || Math.random() < .4) ? pick(here) : a.career === 'none' && out.includes('job') && Math.random() < .4 ? 'job' : pick(out); if (!k) return;
  if (GOALS[k].menu) yield { wait: rnd(3, 12) }; else { const s = b.nearest(GOALS[k].at.map(id => ST[id])); if (!b.open(s.area)) return; yield { st: s.id }; if (b.area() !== s.area) return; yield { wait: rnd(4, 18) }; }
  a.ai.know[k] = 1; if (k === 'job') a.ai.know.work = 1;
}
const purse = a => (a.money || 0) / 40 + (a.gems || 0) / 2 + (a.earned || 0) / 40 + (a.happy || 0) / 3 + (a.energy || 0) / 6 + Object.values(a.xp || {}).reduce((s, x) => s + (+x || 0), 0) * 6;
// 🐞 they are testers too (owner, 2 Jan): what goes wrong for them is sent with the game's own bug form, so it lies with the other reports. Once it happened to two of them (or is sure), each thing once in 14 days, six a day
function oops(b, key, text, sure) {
  const S = town.mates.bug ||= {}, t = now(), d = dayKey(), e = S[key] ||= { n: 0, who: [], at: 0 }; e.n++; e.t = t; if (!e.who.includes(b.a.login) && e.who.length < 4) e.who.push(b.a.login); gdirty();
  const K = Object.keys(S); if (K.length > 200) delete S[K.sort((p, q) => S[p].t - S[q].t)[0]];
  if (e.at > t - 14 * 24 * H || !sure && (e.n < 3 || e.who.length < 2)) return; const M = town.mates.bugDay?.d === d ? town.mates.bugDay : (town.mates.bugDay = { d, n: 0 }); if (M.n >= 6 || b.telling) return; M.n++; e.at = t;
  b.telling = 1; try { b.say({ t: 'bug', text: `[บอทเจอ] ${text}`, ua: 'bot', st: `${key} · กำลังทำ ${b.doing || '-'} · เจอ ${e.n} ครั้ง จาก ${e.who.length} คน` }); } finally { b.telling = 0; }
}
function healthy(b) { const a = b.a; for (const k of ['money', 'gems', 'energy', 'hunger', 'health', 'happy', 'x', 'y']) if (a[k] != null && (!Number.isFinite(a[k]) || a[k] < 0)) oops(b, 'num:' + k, `ค่า ${k} ผิดปกติ: ${a[k]}`, 1); }
function think(b) {
  const a = b.a, ai = a.ai; healthy(b); if (b.job0) { const [k, v, t] = b.job0; felt(ai, k, purse(a) - v, (now() - t) / MIN_); if (ML.ACTS.includes(k)) { ai.last = k; noted(ai, k); } a.sd = true; }
  const k = decide(b); b.doing = k; b.job0 = [k, purse(a), now()]; b.run = k === 'look' ? look(b) : GOALS[k].run(b); b.step = null;
}
// one step of a walk-through: true = done, go on
function stepDone(b, s, t) {
  const a = b.a; if (s.at0 === undefined) { s.at0 = t; if (s.st) { const q = ST[s.st], f = q && front(q); if (!f) { oops(b, 'way:' + s.st, `ไม่มีที่ยืนหน้า ${q?.label || s.st}`); return true; } s.go = [q.area, ...f]; } }
  if (s.wait !== undefined) return t - s.at0 > s.wait * 1000 / (s.wait > 2 ? FAST : 1); if (s.till) return s.till() || t - s.at0 > s.max * 1000;
  if (!s.go) return true; if (t - s.at0 > (s.max || 240) * 1000) { if (s.st) oops(b, 'slow:' + s.st, `เดินไป ${ST[s.st]?.label || s.st} ไม่ถึงใน 4 นาที`); return true; }
  const [area, x, y] = s.go, here = areaId(a);
  if (here === area) { if (Math.hypot(a.x - x, a.y - y) < (s.close || .3)) { b.ends = 0; return face(b, s); } if (go(b, x, y, t) !== 'end') return; const F = fronts[s.st], i = F ? F.findIndex(q => q[0] === x && q[1] === y) : -1; if (i < 0 || F.length < 2) { if (s.st) oops(b, 'way:' + s.st, `เดินไป ${ST[s.st]?.label || s.st} ไม่ได้ จาก ${Math.round(a.x)}, ${Math.round(a.y)}`); if (++b.ends > 3) { b.ends = 0; oops(b, `stuck:${here}:${Math.round(a.x / 4)}:${Math.round(a.y / 4)}`, `ติดอยู่ เดินออกไม่ได้ ที่ ${here} (${a.x.toFixed(1)}, ${a.y.toFixed(1)})`); b.say({ t: 'rescue' }); } return true; }
    F.splice(i, 1); s.go = [area, ...front(ST[s.st])]; return; }   // no way to that square (behind a fence): never again, another one
  const R = D.roomAt(a.x, a.y); if (R) { if (Math.hypot(a.x - R.exit.x, a.y - R.exit.y) < 1.2) { if (t > (b.doorAt || 0)) { b.doorAt = t + 1500; b.say({ t: 'exit' }); b.path = null; } return; } return void go(b, R.exit.x, R.exit.y, t); }
  if (here !== 'town') { const q = ST[/^yard/.test(here) ? 'ygate' + here.slice(4) : here === 'housing' ? 'gate_town_h' : here === 'temple' ? 'gate_town_t' : '']; if (!q) return true;   // out of a yard, the village, the temple grounds: through the gate
    if (Math.hypot(a.x - q.x, a.y - q.y) < (q.r || 1.3) + .8) { if (t > (b.doorAt || 0)) { b.doorAt = t + 2500; b.say({ t: 'act', st: q.id, a: 'go' }); b.path = null; } return; } return void go(b, ...gateSpot(s, q, front), t); }
  const gt = ST[{ temple: 'gate_temple', housing: 'gate_housing' }[area]]; if (gt) { if (Math.hypot(a.x - gt.x, a.y - gt.y) < gt.r + .6) { if (t > (b.doorAt || 0)) { b.doorAt = t + 2500; b.say({ t: 'act', st: gt.id, a: 'go' }); b.path = null; } return; } return void go(b, ...gateSpot(s, gt, front), t); }
  const d = PUBLIC_DOORS.find(d => d.to === area && buildingOpen(d.bld)); if (!d) return true;
  if (Math.hypot(a.x - d.x, a.y - d.y) < 1.3) { if (t > (b.doorAt || 0)) { b.doorAt = t + 1500; b.say({ t: 'enter', st: d.id }); b.path = null; } return; } go(b, d.x, d.y, t);
}
const face = (b, s) => { const q = s.st && ST[s.st]; if (q) b.say({ t: 'p', x: b.a.x, y: b.a.y, f: Math.round((Math.atan2(q.y - b.a.y, q.x - b.a.x) + Math.PI) / (Math.PI / 4)) % 8, fx: b.ws.fx }); return true; };
const fronts = {};   // free ground before a counter, a few squares to choose from, so two do not stand in each other
function front(s) { const F = fronts[s.id] ||= (walkableIn(s.area) || []).map(([x, y]) => [x + .5, y + .5]).filter(([x, y]) => Math.hypot(x - s.x, y - s.y) < (s.r || 1.3) + .7 && open4(Math.floor(x), Math.floor(y))); const free = F.filter(([x, y]) => ![...online.values()].some(o => Math.hypot(o.x - x, o.y - y) < .7)); return pick(free.length ? free : F); }
function go(b, x, y, t) {
  if (t < b.halt) return; if (!b.a.mis && !b.a.ride && t > b.haltAt) { b.haltAt = t + rnd(9, 45) * 1000; if (Math.random() < .6) { b.halt = t + rnd(.3, 2.4) * 1000 / FAST; return; } }   // stops for a moment now and then
  const a = b.a, key = Math.round(x * 2) + ',' + Math.round(y * 2), fx = b.ws.fx; if (!b.path || b.path.key !== key || b.path.fx !== fx) { const w = way(a, x, y); b.pace = rnd(.86, .98); b.path = { key, fx, L: w.P, far: w.left > 2, n: (b.path?.key === key ? b.path.n : 0) + 1 }; if (b.path.n > 6) { b.path = null; return 'end'; }
    const car = (a.vehicles || []).filter(k => D.VEHICLES[k]?.price > 0 && !D.VEHICLES[k].fly).sort((p, q) => D.VEHICLES[q].price - D.VEHICLES[p].price)[0]; if (areaId(a) === 'town' && !a.mis && car && !a.ride && w.P.length > 14 && !a.cast) b.say({ t: 'ride', v: car, on: 1 }); }
  const P = b.path.L; let left = SPEED * speedOf(a) * b.pace * b.dt, nx = a.x, ny = a.y; if (!P.length) { b.path = null; return 'end'; }
  while (left > 0 && P.length) { const [p, q] = P[0], d = Math.hypot(p - nx, q - ny); if (d <= left) { left -= d; nx = p; ny = q; P.shift(); if (P.length && !STEPS.pathClear(D.WALK, a.x, a.y, nx + (P[0][0] - nx) * Math.min(1, left / (Math.hypot(P[0][0] - nx, P[0][1] - ny) || 1)), ny + (P[0][1] - ny) * Math.min(1, left / (Math.hypot(P[0][0] - nx, P[0][1] - ny) || 1)))) left = 0; } else { nx += (p - nx) / d * left; ny += (q - ny) / d * left; left = 0; } }
  const f = Math.round((Math.atan2(ny - a.y, nx - a.x) + Math.PI) / (Math.PI / 4)) % 8; b.say({ t: 'p', x: +nx.toFixed(2), y: +ny.toFixed(2), f, fx }); if (!P.length && a.ride) b.say({ t: 'ride', v: '' });
}
function body(b, t) {
  const a = b.a, hc = b.take('hc'); if (hc) setTimeout(() => b.say({ t: 'hc', tok: hc.tok }), rnd(1500, 7000)).unref?.();
  const r = b.take('req'); if (r) setTimeout(() => b.say({ t: 'req_ans', id: r.id, ok: r.kind === 'phone' }), rnd(2500, 9000)).unref?.();   // a number: yes; anything else: no
  if (!a.afk && !b.looks && t - b.sent > 120e3 / FAST) onMessage(b.ws, '{"t":"afk","on":true}');   // stands or sits long without a touch: "ไม่อยู่หน้าจอ", like anybody (some go on tapping)
  if (a.down) return; if (a.trade) b.say({ t: 'trade_cancel' });
  if (t - b.t0 < b.warm) return;   // looks at the screen first
  if (!b.run) think(b);
  for (let i = 0; i < 4; i++) { if (!b.step) { const q = b.run.next(); if (q.done) { b.run = null; b.warm = t - b.t0 + rnd(.8, 6) * 1000 / FAST; return; } b.step = q.value; } if (!stepDone(b, b.step, t)) return; b.step = null; }
}

// 🚪 in and out. A new face now and then, one at a time,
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
  gateAt = t + rnd(25, 110) * 1000 / FAST / (1 + ais().length / 60); if (!ON) { for (const b of [...B.values()]) leave(b, t); return; }
  const tired = [...B.values()].filter(b => t > b.until && !b.a.mis && !b.a.fun || t > b.until + 20 * MIN_); for (const b of tired.slice(0, 1 + B.size / 20)) leave(b, t); if (tired.length) return;
  const S = ais(), M = town.mates; if (load > BUSY) return;
  if (t > (M.newAt || 0)) { M.newAt = t + (S.length < 150 ? rnd(10, 40) * MIN_ : rnd(1, 5) * H) / FAST / FAST; gdirty(); return newcomer(); }
  const due = S.filter(a => !B.has(a) && !a.ws && !a.ban && t > (a.ai.back || 0)); if (!due.length) return; const a = pick(due); if (Math.random() > hourPull(t)) { a.ai.back = t + rnd(20, 90) * MIN_; a.sd = true; return; } return back(a);
}
function mateTick(t) {
  const p0 = performance.now();
  const dt = Math.min(.5, (t - last) / 1000); last = t; if (warmI >= 0) { const w = walk(); for (let i = 0; i < 60 && warmI < w.length; i++) open4(...w[warmI++]); if (warmI >= w.length) warmI = -1; }   // the ground is looked over a little at a time, so the first long walk costs nobody a hitch
  if (t > lookAt) { lookAt = t + 20e3; learn(t); }
  for (const [a, b] of B) { if (a.ws !== b.ws || b.ws.readyState !== 1) { leave(b, t); continue; } b.dt = dt; try { body(b, t); } catch (e) { console.error('[mates]', b.doing, e); oops(b, 'goal:' + b.doing, `ทำ ${b.doing} แล้วขัดข้อง: ${e.message}`, 1); b.run = null; b.step = null; b.warm = t - b.t0 + 5000; } }
  load += (performance.now() - p0 - load) * .02; if (t > gateAt) gate(t);
}
const mateLog = () => [...B.values()].map(b => ({ n: b.a.name, c: b.a.career, lc: Math.round(b.a.money), area: b.area(), x: +b.a.x.toFixed(1), y: +b.a.y.toFixed(1), do: b.doing, want: b.a.ai.want?.id || '', know: Object.keys(b.a.ai.know).length, ride: b.a.ride || '' }));
if (process.env.MATES_LOG) setInterval(() => console.log('[mates] load', B.size, load.toFixed(2), '\n[mates]', JSON.stringify(mateLog())), 5000).unref();
return {
  mateTick,
};
};
Object.assign(module.exports, { gateSpot, naming, playMs, awayMs, worthOf, felt, fun, noted });
