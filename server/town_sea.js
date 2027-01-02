'use strict';
// 🛖 the village on the water: what runs in town (a part, joined by server/cmd.js `join`). The repair (rules: seavillage.js) lays its decks, the four who live there (rules: seafolk.js) walk their day.
// town.sea = the repair (saved with the town; while the map is shut it is a trial of the admins and starts afresh the day it opens) · a.sea = { n, d, lamp, came } a player's own share.
// Nobody there = they all stand still, and they are in nobody's list of people (a map that is not open stays unseen).
const D = require('./data'), V = require('./seavillage'), F = require('./seafolk'), P = require('./seaplan'), M = require('./seamarket'), ANYF = require('./anyfish')(D.ANY);
module.exports = town => {
const {
  ST, addItem, areaId, broadcast, dayKey, dist, faceTo, feed, hourNow, isAdmin, lk, markMe, now, npcs, online, pick, rnd, routeTo, send, stat, teleport, toast, walkReset,
} = town;
const { x: X, y: Y } = P.SEA, IDS = { wood: ['wood'], cloth: ['cloth'], shell: ['shell'], cu: ['in_cu'], crystal: ['crystal'], veg: Object.keys(D.ITEMS).filter(k => D.ITEMS[k].kind === 'crop' && !D.ITEMS[k].ranch), fish: [...new Set([...D.ANY.any_fish.ids, ...D.ANY.any_sea.ids])] };
const worth = i => D.ITEMS[i].base || 0, trial = () => !P.SEA.open;
// ---- the decks: what the plan laid, by step
const tiles = P.STAGES.map(L => L.flatMap(k => P.DECKS[k]).flatMap(([a, b, c, d]) => { const o = []; for (let y = b; y <= d; y++) for (let x = a; x <= c; x++) o.push([X + x, Y + y, D.TILES[Y + y][X + x]]); return o; }));
function lay() {   // the map as the repair stands now → the tiles that changed
  const ch = []; tiles.forEach((L, i) => { for (const [x, y, c] of L) { const to = town.sea.step > i ? c : 'w'; if (D.TILES[y][x] !== to) { D.setTile(x, y, to); ch.push([x, y, to]); } } }); if (ch.length) walkReset('sea'); return ch;
}
const inSea = () => [...online.values()].filter(o => areaId(o) === 'sea');
function relay() { const set = lay(); if (set.length) broadcast({ t: 'tiles', set }); for (const o of inSea()) if (D.blocked(o.x, o.y)) teleport(o, D.GATES.sea_in.x, D.GATES.sea_in.y); for (const n of folk) if (!n.away) { n.path = []; n.until = 0; if (D.blocked(n.x, n.y)) [n.x, n.y] = [X + 24.5, Y + 20]; } }
const came = () => { let n = 0; for (const a of town.people()) if (a.sea?.came && !isAdmin(a)) n++; return n; };
const st = () => { let s = town.sea; if (!s || s.trial && !trial()) { s = town.sea = V.fresh(trial()); town.dirty = true; } V.aim(s, came()); return s; };
function view(a) {
  const s = st(), me = a.sea || {}, day = dayKey();
  return { t: 'sea', step: s.step, trial: s.trial || 0, goal: s.goal, got: s.got, pct: Math.floor(V.part(s) * 100), room: s.goal ? Object.fromEntries(Object.keys(s.goal).map(k => [k, V.room(s, me, k, day)])) : null, left: V.left(me, day), mine: me.n || 0, lamp: me.lamp || 0, n: Object.keys(s.by).length, top: V.top(s), do: folk.filter(n => !n.away).map(n => [n.id, n.act || '', n.pose || '', n.fc || 0]) };
}
const showAll = () => { for (const o of inSea()) if (o.ws) send(o, view(o)); };
const stepNow = s => s.type === 'seafix' && (s.fix === undefined || s.fix === town.sea.step);
function near(a) { return areaId(a) === 'sea' && D.STATIONS.some(s => stepNow(s) && dist(a, s) < s.r + 1); }
function giveOp(a, m) {
  const s = st(), k = String(m.k || ''), me = a.sea ||= {}; if (!s.goal?.[k]) return send(a, view(a)); if (!near(a)) return toast(a, 'ต้องมาส่งที่จุดซ่อม', '🔨', false);
  const day = dayKey(), max = V.room(s, me, k, day); if (!max) return toast(a, (s.got[k] || 0) >= s.goal[k] ? 'ของชนิดนี้ครบแล้ว' : `วันนี้ส่งครบ ${V.CAP} ชิ้นแล้ว พรุ่งนี้มาใหม่นะ`, '🔨', false);
  const no = ANYF.no(m.no), L = IDS[k].filter(i => (a.inv[i] || 0) > 0 && !no.includes(i)).sort((x, y) => worth(x) - worth(y)), have = L.reduce((t, i) => t + a.inv[i], 0), n = Math.min(max, have, m.n > 0 ? Math.floor(m.n) : max);
  if (!(n > 0)) return toast(a, 'ยังไม่มีของชนิดนี้ในกระเป๋า', '🔨', false);
  let left = n; for (const i of L) { const q = Math.min(left, a.inv[i]); if (q > 0) { addItem(a, i, -q); left -= q; } if (!left) break; }   // the cheapest first
  town.seaHelped(a, folk.filter(q => !q.away).map(q => q.sf)); const r = V.give(s, me, k, n, day, lk(a), a.name, now()); a.sd = true; town.dirty = true; markMe(a); stat(a, 'seaFix', n); send(a, { t: 'weekgive', k, n });
  if (r.lamp && !s.trial) keep(a, 'seashell');
  if (r.lamp) toast(a, s.trial ? 'ส่งครบ 60 ชิ้นแล้ว (ช่วงทดลอง ยังไม่แจกโคมเปลือกหอย)' : 'ส่งครบ 60 ชิ้นแล้ว ได้โคมเปลือกหอย อยู่ในคลังบ้านของคุณ', '🐚'); if (r.lamp && s.trial) me.lamp = 0;
  if (r.fin) done(r.fin); else { const n1 = folk.filter(q => !q.away && dist(q, a) < 9).sort((p, q) => dist(p, a) - dist(q, a))[0]; if (n1) say(n1, pick(F.THANKS[n1.sf])); }
  showAll(); send(a, { ...view(a), gave: [k, n] });
}
function done(s) {
  relay(); for (const o of inSea()) { send(o, { t: 'fw', k: 'm', n: '', sea: 1 }); toast(o, `ซ่อม${s.n}เสร็จแล้ว ${s.open}`, '🔨'); town.joy(o, 10); }
  for (const n of folk) if (!n.away) say(n, F.DONE[n.sf]); if (!town.sea.trial) feed(`🔨 หมู่บ้านกลางน้ำ: ซ่อม${s.n}เสร็จแล้ว ${s.open}`);
}
function seaStep(v) { const s = st(); V.set(s, v); V.aim(s, came()); town.dirty = true; relay(); showAll(); return s.step; }   // 👑 the admins' trial: see any step
// ---- 🐚 the boat market (rules: seamarket.js): goods become เบี้ย, เบี้ย become things of the village
const boatAt = (a, b) => areaId(a) === 'sea' && D.STATIONS.find(s => s.type === 'seaboat' && s.boat === b && M.open(b, town.sea.step) && dist(a, s) < s.r + 1)?.boat;   // the boat whose window is open: two of them are within reach on the pier
function market(a, boat, more) {
  const me = a.sea || {}, day = dayKey(), wk = town.weekKey(), W = M.want(D.ITEMS, boat, day);
  return { t: 'seamk', boat, want: W, left: M.left(me, day), cap: M.CAP, p: me.p || 0, shelf: M.shelf(wk).map(id => [id, M.DECO[id]]), mats: M.MATS.map(id => [id, M.price(id, D.ITEMS, wk)]), own: Object.keys(M.DECO).filter(f => has(a, f)), who: folk.find(n => n.sf === M.seller(boat) && !n.away)?.id || 0, ...more };
}
function marketOp(a, m) {
  st(); const boat = boatAt(a, m.boat); if (!boat) return toast(a, 'ต้องมาที่เรือก่อน', '🐚', false); const me = a.sea ||= {}, day = dayKey();
  if (m.op === 'swap') {
    const L = (Array.isArray(m.L) ? m.L : []).slice(0, 60).filter(x => Array.isArray(x) && typeof x[0] === 'string' && Object.hasOwn(D.ITEMS, x[0])), r = M.swap(me, a.inv, D.ITEMS, boat, L, day);
    if (!r.pts) return toast(a, M.left(me, day) ? 'เลือกของก่อนนะ' : 'วันนี้ได้เบี้ยครบแล้ว พรุ่งนี้มาใหม่', '🐚', false);
    for (const [id, n] of Object.entries(r.take)) addItem(a, id, -n); M.earn(me, r.pts, day); a.sd = true; markMe(a); stat(a, 'seaSwap', r.pts); town.seaHelped(a, [M.seller(boat)]);
    const s1 = folk.find(n => n.sf === M.seller(boat) && !n.away && dist(n, a) < 12); if (s1) say(s1, pick(F.TRADE[boat])); return send(a, market(a, boat, { got: r.pts }));
  }
  if (m.op === 'buy') {
    const id = String(m.id || ''), c = M.price(id, D.ITEMS, town.weekKey()), deco = !!M.DECO[id]; if (deco && has(a, id)) return toast(a, 'มีชิ้นนี้แล้ว', '🐚', false); if (!c) return send(a, market(a, boat)); if ((me.p || 0) < c) return toast(a, `ยังขาดอีก ${c - (me.p || 0)} เบี้ย`, '🐚', false);
    me.p -= c; if (deco) keep(a, id); else addItem(a, id, 1); a.sd = true; markMe(a); return send(a, market(a, boat, { bought: id }));
  }
  send(a, market(a, boat));
}
const has = (a, f) => (a.furniture || []).includes(f) || (a.keep || []).includes(f);   // one of each: a home remembers where a piece stands by its name
function keep(a, f) { if (has(a, f)) return; if (a.hown) { a.furniture = [...(a.furniture || []), f]; town.wdAt = 0; } else a.keep = [...(a.keep || []), f]; }   // into the storage of the home, or what waits for the first one
// ---- the four
const folk = Object.entries(F.FOLK).map(([id, f], i) => ({ id: -(971 + i), sf: id, name: f.name, desc: f.who, area: 'sea', x: X + 24.5, y: Y + 20, f: 6, path: [], wait: 0, g: f.g, look: { ...f.look }, of: f.of, small: f.small, speed: f.speed, pose: null, act: '', away: true, until: 0, sim: F.fresh(), next: () => null, stay() { begin(this); return 0; } }));
npcs.push(...folk);
const byId = id => folk.find(n => n.sf === id), nearOf = (n, r = 14) => inSea().filter(o => o.ws && dist(o, n) <= r);
const say = (n, text) => { if (text) for (const o of nearOf(n)) send(o, { t: 'seasay', id: n.id, text }); };
const tell = n => { for (const o of inSea()) if (o.ws) send(o, { t: 'seado', id: n.id, ac: n.act || '', pose: n.pose || '', fc: n.fc || 0 }); };
const seatSt = i => ST[`seat_sea${'bf'[i >> 1]}${i & 1}`];
const freeSeats = n => F.SEATS.filter(i => !folk.some(o => o !== n && o.seat === i) && !inSea().some(o => dist(o, seatSt(i)) < .7));
const fixAt = () => { const q = P.FIX[town.sea.step]; return q ? [q[0], q[1], [0, 4, 6, 6, 4][town.sea.step]] : null; };
const mates = n => folk.filter(o => o !== n && !o.away && !o.pose && !o.path.length && !o.fc && !(o.hold > now()) && dist(o, n) < 24);
let on = false, seen = new Set();
function plan(n, h = hourNow()) {
  const a = n.greet && online.get(n.greet); n.greet = null; if (a && areaId(a) === 'sea') return { k: 'greet', p: [a.x + (n.x < a.x ? -1 : 1), a.y, n.x < a.x ? 4 : 0], a };
  const k = F.choose(n.sf, { h, step: town.sea.step, fix: fixAt(), seats: freeSeats(n), mates: mates(n), s: n.sim, last: n.doing });
  if (k === 'home') return { k, p: F.homeOf(n.sf, town.sea.step).concat(6).map((v, i) => v + [X, Y, 0][i]) };
  if (F.ACTS[k].sit) { const i = pick(freeSeats(n)), s = seatSt(i); return { k, p: [s.x, s.y, i < 2 ? 2 : 6], seat: i }; }
  if (k === 'chat') { const o = pick(mates(n)); o.hold = now() + (dist(o, n) * 1.7 / n.speed + 2) * 1000; return { k, p: [o.x + (n.x < o.x ? -1 : 1), o.y, n.x < o.x ? 4 : 0], o }; }
  const q = pick(F.atOf(k, town.sea.step, fixAt())); return { k, p: [X + q[0], Y + q[1], q[2]] };
}
// one of them with nothing to walk: still busy, or what comes next (called by npcTick in town_view.js)
function seaIdle(n, ps) {
  const t = now(); if (!on || n.hold > t) return;
  if (n.to) { const d = n.to; n.to = null; n.at = d; return begin(n); }   // (could not be reached, or there already)
  if (t < n.until) { if (n.f !== n.want) { n.f = n.want; ps.push([n.id, +n.x.toFixed(2), +n.y.toFixed(2), n.f]); } return; }
  if (n.away) { if (!F.lives(n.sf, town.sea.step) || F.choose(n.sf, { h: hourNow(), step: town.sea.step, seats: [], mates: [], s: n.sim }) === 'home') { n.until = t + 4000; return; } wake(n); }
  F.tick(n.sim, Math.min(600, (t - (n.simT || t)) / 1000)); n.simT = t;
  const d = plan(n); if (D.blocked(d.p[0], d.p[1])) { n.until = t + 1500; return; }
  n.act = ''; n.pose = null; n.fc = 0; n.seat = d.seat; n.doing = d.k; tell(n); n.at = d; n.path = dist(n, { x: d.p[0], y: d.p[1] }) > .3 ? routeTo(n, d.p, 'sea') || [] : []; if (!n.path.length) begin(n);
}
function wake(n) { const [x, y] = F.homeOf(n.sf, town.sea.step); n.away = false; n.x = X + x; n.y = Y + y; n.want = 6; town.npcRosterDirty = true; }
function begin(n) {
  const d = n.at; if (!d || n.away) return; const A = F.ACTS[d.k], t = now(), secs = A.secs ? rnd(...A.secs) : 5; n.want = d.p[2]; n.until = t + secs * 1000;
  if (d.k === 'home') { n.away = true; n.act = ''; n.pose = null; n.seat = undefined; town.npcRosterDirty = true; return; }
  n.act = A.ac || ''; n.pose = A.sit && dist(n, seatSt(d.seat)) < .6 ? 'seat' : null; n.fc = A.ac === 'rod' ? 1 : 0; F.fill(n.sim, d.k, secs); tell(n);
  if (d.k === 'chat') return chat(n, d.o); if (d.k === 'greet') { if (dist(n, d.a) < 3) faceTo(n, d.a), n.want = n.f; return say(n, pick(A.say)); }
  if (A.say && Math.random() < .55) setTimeout(() => { if (n.at === d && !n.away) say(n, pick(A.say)); }, secs * 300);
}
function chat(n, o) {
  if (!o || o.away || o.path.length || dist(n, o) > 2.4) return; const L = F.talk(n.sf, o.sf), len = L.length * 3200; faceTo(n, o); faceTo(o, n); n.want = n.f; n.until = now() + len; o.hold = now() + len; o.hf = 1; F.fill(o.sim, 'chat', 8);
  L.forEach(([who, text], i) => setTimeout(() => { if (!n.away && !o.away && dist(n, o) < 3) say(byId(who), text); }, i * 3200));
}
function seaOp(a, m) {
  if (m.op === 'give') return giveOp(a, m); if (m.op === 'boat' || m.op === 'swap' || m.op === 'buy') return marketOp(a, m); if (['bond', 'present', 'tool', 'home', 'use'].includes(m.op)) return town.seaBond(a, m); if (['case', 'ask', 'look', 'guess', 'enter', 'hood'].includes(m.op)) return town.seaCase(a, m);
  if (m.op === 'talk') {
    const n = folk.find(q => q.id === m.id); if (!n || n.away || areaId(a) !== 'sea' || dist(a, n) > 5) return;
    if (!n.path.length && n.pose !== 'seat') { faceTo(n, a); n.hf = 1; } n.hold = Math.max(n.hold || 0, now() + 9000); const s = V.now(st()); town.seaTalked(a, n.sf);
    return send(a, { t: 'seatalk', id: n.id, sf: n.sf, name: n.name, who: n.desc, say: n.act === 'nap' ? 'หือ... ใครนะ ตาไม่ได้หลับ' : Math.random() < .6 && town.seaAfter(a, n.sf) || pick(F.HI[n.sf]), ask: town.seaAsk(a, n.sf) ? 1 : 0, now: F.ACTS[n.doing]?.n || '', fix: s ? s.why : '', day: F.plan(n.sf, town.sea.step), h: hourNow() });
  }
  send(a, view(a));
}
// who is there: the first one wakes the village, whoever arrives is told how the repair stands (and น้องเม่น comes running)
function tick() {
  const L = inSea(), ids = new Set(L.map(o => o.id));
  if (L.length && !on) { on = true; st(); const h = hourNow(); for (const n of folk) { n.until = 0; if (F.lives(n.sf, town.sea.step) && n.away) { const d = plan(n, h); if (d.k !== 'home' && !D.blocked(d.p[0], d.p[1])) { wake(n); [n.x, n.y] = d.p; n.at = d; n.doing = d.k; n.seat = d.seat; begin(n); } } } }
  if (!L.length && on) { on = false; for (const n of folk) { n.away = true; n.path = []; n.seat = undefined; } town.npcRosterDirty = true; }
  for (const o of L) if (!seen.has(o.id)) { const first = !o.sea?.came; (o.sea ||= {}).came = 1; if (first) { o.sd = true; town.dirty = true; } send(o, view(o)); town.seaCase(o, { op: 'case' }); const k = byId('men'); if (!k.away) k.greet = o.id; }
  seen = ids;
}
st(); lay();   // (the save came in before this part is asked: seaLoad runs again after a load)
const timer = setInterval(() => { try { tick(); } catch (e) { console.error('seaTick', e); } }, 1000); timer.unref?.();
function seaLoad() { st(); lay(); }   // after a restart: the decks that are still missing, or back
const seaFolk = folk, seaHas = has, seaKeep = keep, seaSay = say;   // for town_seabond.js
return {
  seaFolk, seaHas, seaIdle, seaKeep, seaLoad, seaOp, seaSay, seaStep,
};
};
