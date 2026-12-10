'use strict';
// 🏚️ บ้านผีสิง: 1–3 friends search a dark old Thai house for 3 keys and 4 ritual things, do the rite in the shrine room
// (everyone on a candle at once) and run out the front door before the ghosts get them all. Plain rules only:
// positions are room index + room-relative tiles; index.js moves the ghosts (npcs), pays and sends.
const ROOMS = ['โถงหน้าบ้าน', 'ห้องนั่งเล่น', 'ครัว', 'ห้องนอน', 'ใต้ถุนบ้าน', 'ห้องตั้งศพ'];
const SHRINE = 5;
// door slots: [room, x, y] — every place a door can be; each round wires some of them together (layout())
const SLOTS = [[0, 1.5, 5], [0, 12.5, 5], [0, 7, 1.9], [1, 12.5, 5], [1, 4, 1.9], [2, 1.5, 5], [2, 10, 1.9], [3, 7, 8.3], [4, 7, 8.3], [5, 7, 8.3], [1, 1.5, 5], [3, 1.5, 5]];
const EXIT = [0, 7, 8.4];   // the front door
const CANDLES = [[4, 5.6], [7, 5.1], [10, 5.6]];
// floor spots where things can lie (kept clear of furniture and doors)
const SPOTS = [
  [[3.5, 3.5], [10.5, 3.5], [3.5, 7.4], [10.5, 7.4]],
  [[2.5, 3], [8, 3.4], [10.5, 7.6], [5.5, 7.6], [7.5, 5.6]],
  [[4, 3.4], [12, 3.2], [5, 7.6], [11, 7.6], [7.5, 5.4]],
  [[2.5, 6.6], [11.5, 3.2], [10.5, 7.4], [5, 4.8]],
  [[2.5, 3], [11.5, 3], [3, 7.4], [11, 7.4], [7, 4.6]],
];
const ITEMS = {
  k0: ['กุญแจทองเหลือง', '🗝️'], k1: ['กุญแจสนิม', '🗝️'], k2: ['กุญแจริบบิ้นแดง', '🗝️'],
  yant: ['ผ้ายันต์ (กันผีจับได้ 1 ครั้ง)', '📜'], incense: ['ธูป 3 ดอก', '🧧'], thread: ['สายสิญจน์', '🧶'], water: ['ขันน้ำมนต์', '🥣'], photo: ['รูปถ่ายเจ้าของบ้าน', '🖼️'],
};
const RITE = ['incense', 'thread', 'water', 'photo'];
// 🌙 the night's twist (one per round, shown at the start): dim = weak flashlights, fast = quicker ghosts but +25% pay, bless = a talisman always lies somewhere
const MODS = { none: '', dim: '🔦 คืนนี้ถ่านไฟฉายใกล้หมด แสงสั้นลง', fast: '💨 คืนนี้ผีหิวโหย เร็วขึ้น (ได้เงิน +25%)', bless: '📜 คืนนี้มีผ้ายันต์ซ่อนอยู่แน่นอน' };
const GHOSTS = {
  krasue: { name: 'กระสือ', speed: 2.0, r: .7 }, pop: { name: 'ผีปอบ', speed: 1.85, r: .75 }, nang: { name: 'ผีนางชุดไทย', speed: 1.75, r: .8 },
  kuman: { name: 'กุมารทอง', speed: 2.15, r: .6 }, pret: { name: 'เปรต', speed: 1.55, r: 1 },   // (players walk 3 x slow = 2.4 tiles/s in here)
};
const CFG = { fee: 100, win: [400, 600], perfect: 1.2, lose: 50, perDay: 3, ms: 9 * 60e3, max: 3, pickR: 1.2, reviveR: 1.5, candleR: .85, exitR: 1.2,
  riteMs: 3000, stunMs: 2500, safeMs: 2500, followR: 6, followMs: 1800, warpMs: 25000, escapeMul: 1.1, slow: .8, soloHit: 30e3, soloWin: [120, 180], yantP: .6, black: [.35, .6], blackMs: 25e3,
  dash: { r: 3.2, mul: 1.9, ms: 650, cd: 6500 }, ghosts: Math.min(5, +(process.env.HG_GHOSTS ?? 2)) };   // HG_GHOSTS: only for test servers

const pickOf = (r, a) => a[Math.floor(r() * a.length) % a.length];
const D2 = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);

// 🗺️ this round's doors: [outerSlot, innerSlot, key] (inner = the room behind it; key -1 = open). The hall's side doors may swap,
// the two back rooms may swap, the three keys go to the three locked doors in any order, and sometimes a hidden door links
// the living room and the bedroom.
function layout(r = Math.random) {
  const [L, K] = r() < .5 ? [3, 5] : [5, 3], [b1, b2] = r() < .5 ? [7, 8] : [8, 7], ks = [0, 1, 2].sort(() => r() - .5);
  const E = [[0, L, -1], [1, K, -1], [4, b1, ks[0]], [6, b2, ks[1]], [2, 9, ks[2]]];
  if (r() < .5) E.push([10, 11, -1]);
  return E;
}
// rooms reachable from the hall with these keys (the shrine counts too)
function reach(E, keys) {
  const seen = new Set([0]); let grew = true;
  while (grew) { grew = false; for (const [a, b, k] of E) { const ra = SLOTS[a][0], rb = SLOTS[b][0]; if (k >= 0 && !keys.has(k)) continue;
    if (seen.has(ra) && !seen.has(rb)) { seen.add(rb); grew = true; } if (seen.has(rb) && !seen.has(ra)) { seen.add(ra); grew = true; } } }
  return seen;
}
function newRun(ids, t, r = Math.random) {
  const edges = layout(r);
  const used = new Set(), items = [];
  const put = (k, rooms) => {
    for (let n = 0; n < 50; n++) {
      const room = pickOf(r, rooms), i = Math.floor(r() * SPOTS[room].length) % SPOTS[room].length, key = room + ':' + i;
      if (used.has(key)) continue; used.add(key); const [x, y] = SPOTS[room][i]; items.push({ k, room, x, y, got: 0 }); return;
    }
  };
  { const have = new Set();   // keys go where they can be reached with the keys found before them, so every round is solvable
    while (have.size < 3) {
      const R = [...reach(edges, have)].filter(k => k !== SHRINE), next = edges.filter(([a, b, k]) => k >= 0 && !have.has(k) && (reach(edges, have).has(SLOTS[a][0]) || reach(edges, have).has(SLOTS[b][0])));
      const k = pickOf(r, next)[2]; put('k' + k, R); have.add(k);
    } }
  for (const k of RITE) put(k, [0, 1, 2, 3, 4]);
  const mod = pickOf(r, ['none', 'none', 'dim', 'fast', 'bless']);
  if (mod === 'bless' || r() < CFG.yantP) put('yant', [0, 1, 2, 3, 4]);   // 📜 sometimes a talisman lies somewhere: it saves whoever picks it up from one grab
  const kinds = Object.keys(GHOSTS), g = [], ng = Math.min(kinds.length, CFG.ghosts + (ids.length >= 3 ? 1 : 0));   // a full team of 3 meets one more ghost
  while (g.length < ng) { const k = pickOf(r, kinds); if (!g.includes(k)) g.push(k); }
  return { mod, edges, ids: [...ids], solo: ids.length < 2, t0: t, end: t + CFG.ms, items, ghosts: g, down: {}, out: [], ph: 'hunt', riteT: 0, caught: 0, ward: {},
    black: t + CFG.ms * (CFG.black[0] + r() * (CFG.black[1] - CFG.black[0])) };   // 🔦 one blackout somewhere in the middle of the round
}
const has = (run, k) => run.items.some(i => i.k === k && i.got);
const keys = run => [0, 1, 2].filter(i => has(run, 'k' + i)).length;
const riteGot = run => RITE.filter(k => has(run, k)).length;
const live = run => run.ids.filter(id => !run.out.includes(id));
const standing = run => live(run).filter(id => !run.down[id]);

// a door from `room`: where it leads, or why not
function door(run, slot, room) {
  const e = run.edges.find(([a, b]) => a === slot || b === slot); if (!e || SLOTS[slot]?.[0] !== room) return null;
  if (e[2] >= 0 && e[0] === slot && !has(run, 'k' + e[2])) return { need: e[2] };   // (locked from the outside only)
  const [k, x, y] = SLOTS[e[0] === slot ? e[1] : e[0]]; return { room: k, x, y };
}
// which room a key opens (for the "found it" message)
const keyRoom = (run, k) => { const e = run.edges.find(x => x[2] === k); return e ? ROOMS[SLOTS[e[1]][0]] : ''; };
// pick up the nearest thing within reach (p = { id, room, x, y })
function pick(run, p) {
  if (run.ph === 'over' || run.down[p.id]) return null;
  let best = null, bd = CFG.pickR;
  for (const it of run.items) if (!it.got && it.room === p.room) { const d = D2(it.x, it.y, p.x, p.y); if (d <= bd) { bd = d; best = it; } }
  if (best) { best.got = p.id || 1; if (best.k === 'yant') run.ward[p.id] = 1; }
  return best;
}
// ghosts touch people: [{ room, x, y, r }] x [{ id, room, x, y }] -> newly caught ids (they sit frozen: ขวัญหนี)
function touch(run, ghosts, ps, t) {
  const hit = [];
  for (const g of ghosts) for (const p of ps) {
    if (run.down[p.id] || run.out.includes(p.id) || p.room !== g.room || p.room === SHRINE || (run.safe?.[p.id] || 0) > t) continue;
    if (D2(g.x, g.y, p.x, p.y) <= g.r && run.ward?.[p.id]) { delete run.ward[p.id]; (run.safe ||= {})[p.id] = t + CFG.safeMs; (run.saved ||= []).push(p.id); continue; }   // 📜 the talisman takes the grab
    if (D2(g.x, g.y, p.x, p.y) <= g.r) { run.down[p.id] = t || 1; run.caught++; hit.push(p.id); }
  }
  return hit;
}
// tie a friend's wrist (ผูกข้อมือเรียกขวัญ): the nearest frozen friend in reach gets up
function revive(run, p, ps, t = 0) {
  if (run.down[p.id] || run.ph === 'over') return null;
  const o = ps.filter(q => q.id !== p.id && run.down[q.id] && q.room === p.room && D2(q.x, q.y, p.x, p.y) <= CFG.reviveR)
    .sort((a, b) => D2(a.x, a.y, p.x, p.y) - D2(b.x, b.y, p.x, p.y))[0];
  if (o) { delete run.down[o.id]; (run.safe ||= {})[o.id] = t + CFG.safeMs; }   // a moment to run before a ghost can grab them again
  return o ? o.id : null;
}
// the rite: every one still in the house stands on their own candle in the shrine for riteMs -> 'done' (the front door opens)
function riteStep(run, ps, t) {
  if (run.ph !== 'hunt' && run.ph !== 'rite') return null;
  const need = live(run), at = new Set();
  const ok = riteGot(run) === RITE.length && need.length > 0 && need.every(id => {
    const p = ps.find(q => q.id === id); if (!p || run.down[id] || p.room !== SHRINE) return false;
    const c = CANDLES.findIndex(([x, y], i) => !at.has(i) && D2(x, y, p.x, p.y) <= CFG.candleR); if (c < 0) return false;
    at.add(c); return true;
  });
  if (!ok) { const was = run.ph; run.ph = 'hunt'; run.riteT = 0; return was === 'rite' ? 'break' : null; }
  if (run.ph === 'hunt') { run.ph = 'rite'; run.riteT = t; return 'start'; }
  if (t - run.riteT >= CFG.riteMs) { run.ph = 'escape'; return 'done'; }
  return null;
}
// out of the front door once the rite is done
function exit(run, p) {
  if (run.ph !== 'escape' || run.down[p.id] || run.out.includes(p.id) || p.room !== EXIT[0] || D2(EXIT[1], EXIT[2], p.x, p.y) > CFG.exitR) return false;
  run.out.push(p.id); return true;
}
function leave(run, id) { run.ids = run.ids.filter(x => x !== id); run.out = run.out.filter(x => x !== id); delete run.down[id]; }
// 'win' (everyone left got out), 'lose' (time up or all frozen) or null
function over(run, t) {
  if (run.ph === 'over') return null;
  const L = live(run);
  if (run.ids.length && !L.length) return 'win';
  if (!run.ids.length || t >= run.end || !standing(run).length) return 'lose';
  return null;
}
// what one escaped / losing player gets (n = rounds already paid today)
function reward(run, won, n, r = Math.random) {
  if (n >= CFG.perDay) return 0;   // play as often as you like, but only the first 3 escapes of the day pay (team and solo)
  if (!won) return run.solo ? 0 : CFG.lose;
  const W = run.solo ? CFG.soloWin : CFG.win, base = W[0] + Math.floor(r() * (W[1] - W[0] + 1));   // practising alone pays a little
  return Math.round(base * (run.caught ? 1 : CFG.perfect) * (run.mod === 'fast' ? 1.25 : 1));
}
// a ghost with nobody to chase moves to a room where someone is (never the shrine); once the door is open they all wait in the hall
function warpRoom(run, ps, r = Math.random) {
  if (run.ph === 'escape') return EXIT[0];
  const rooms = [...new Set(ps.filter(p => !run.down[p.id] && !run.out.includes(p.id) && p.room !== SHRINE && p.room >= 0).map(p => p.room))];
  return rooms.length ? pickOf(r, rooms) : -1;
}
// what a player sees: the house state + the things lying in their own room
function view(run, room, t) {
  return { ph: run.ph, end: run.end, left: Math.max(0, run.end - t), keys: keys(run), rite: riteGot(run), need: RITE.length, solo: run.solo ? 1 : 0,
    got: run.items.filter(i => i.got).map(i => i.k), here: run.items.filter(i => !i.got && i.room === room).map(i => [i.k, i.x, i.y]),
    down: Object.keys(run.down).map(Number), out: run.out, ids: run.ids, riteT: run.ph === 'rite' ? run.riteT : 0, riteMs: CFG.riteMs, slow: CFG.slow, mod: run.mod || 'none', ward: Object.keys(run.ward || {}).map(Number), doors: run.edges.flatMap(([a, b, k]) => [[a, ROOMS[SLOTS[b][0]], k], [b, ROOMS[SLOTS[a][0]], k < 0 || SLOTS[b][0] === room ? -1 : k]]).filter(d => SLOTS[d[0]][0] === room).map(([sl, n, k]) => [sl, n, k, k >= 0 && has(run, 'k' + k) ? 1 : 0]), black: [run.black, run.black + CFG.blackMs], shrine: SHRINE, cand: CANDLES, it: ITEMS };
}

// ⏳ a team countdown: starts once 2 are queued, fixed from then on, gone when fewer than 2 are left
const WAIT = { team: 10e3, solo: 5e3 };
const qDue = (n, due, t) => n < 2 ? 0 : due || t + WAIT.team;
module.exports = { WAIT, qDue, MODS, ROOMS, SHRINE, SLOTS, EXIT, CANDLES, SPOTS, ITEMS, RITE, GHOSTS, CFG, layout, reach, keyRoom,
  newRun, door, pick, touch, revive, riteStep, exit, leave, over, reward, warpRoom, view, keys, riteGot, live, standing };
