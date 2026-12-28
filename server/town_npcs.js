'use strict';
// 🚶 the townsfolk's day and walks, job workers, AI players, พี่คลื่น: what runs in town. Rules = the files required here. Moved out of index.js (how it is joined: server/cmd.js `join`);
// a value index.js replaces is read and written as `town.name`, so is what a part further down the list in index.js gives.
const BOTS = require('./bots'), D = require('./data'), FLIFE = require('./folklife'), KLUN = require('./klun'), QUIET = require('./quiet'), S3 = require('./season3'),
  fs = require('fs'), path = require('path');
module.exports = town => {
const {
  DZ, ROOM, SPEED, ST, areaId, beds, broadcast, buildingOpen, chairs, chatLog, cure, dist, ev, feed, folkNm, hCap, hhmm, hourNow, houses, isAdmin, markMe, money, now,
  online, pick, rint, rnd, send, standUp, toast,
} = town;

// ------------------------------------------------------------------ NPCs: townsfolk, job workers, the patrol and the hospital doctor
// All NPCs walk tile paths (BFS inside their own area). Townsfolk wander the village; a worker NPC for every job
// shows up and does that job whenever no player in that job is online; the patrol chases reported thieves.
const npcs = [];
const walkCache = {};
// 🚗 the bumper car arena (and any ride with a closed wall): townsfolk never aim inside, and one found in there is let out (user 21 Dec: an NPC got stuck in it)
const inArena = (x, y) => D.STATIONS.some(s => s.type === 'ride' && s.k === 'bumper' && s.w && Math.abs(x - s.cx) < s.w / 2 && Math.abs(y - s.cy) < s.h / 2);
function walkableIn(areaId) {
  if (walkCache[areaId]) return walkCache[areaId];
  const A = D.AREAS.find(r => r.id === areaId), out = [];
  for (let y = A.y + 1; y < A.y + A.h - 1; y++) for (let x = A.x + 1; x < A.x + A.w - 1; x++) if (!D.blocked(x + .5, y + .5) && D.TILES[y][x] !== 'D' && !inArena(x + .5, y + .5) && !(areaId === 'town' && x >= D.RANCH.x0 && x <= D.RANCH.x1 && y >= D.RANCH.y0 && y <= D.RANCH.y1)) out.push([x, y]);   // townsfolk keep out of the fenced ranch
  return (walkCache[areaId] = out);
}
// shortest tile walk from n to goal [x, y] inside area A (null = unreachable)
function routeTo(n, goal, areaId) {
  const A = D.AREAS.find(r => r.id === areaId), sx = Math.floor(n.x), sy = Math.floor(n.y), gx = Math.floor(goal[0]), gy = Math.floor(goal[1]);
  const key = (x, y) => y * D.W + x, prev = new Map([[key(sx, sy), -1]]), q = [[sx, sy]];
  for (let h = 0; h < q.length && q.length < 12000; h++) {
    const [x, y] = q[h]; if (x === gx && y === gy) break;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy, k = key(nx, ny);
      if (prev.has(k) || nx < A.x || ny < A.y || nx >= A.x + A.w || ny >= A.y + A.h || D.blocked(nx + .5, ny + .5) && !(n.zb && D.POOL.x0 && nx >= D.POOL.x0 && nx < D.POOL.x1 && ny >= D.POOL.y0 && ny < D.POOL.y1)) continue;   // zombies wade through the park pool
      prev.set(k, key(x, y)); q.push([nx, ny]);
    }
  }
  if (!prev.has(key(gx, gy))) return null;
  const out = []; let k = key(gx, gy);
  while (k !== -1) { out.push([k % D.W + .5, Math.floor(k / D.W) + .5]); k = prev.get(k); }
  out.reverse(); out.shift();
  if (out.length) out[out.length - 1] = [goal[0], goal[1]];
  return out;
}
const HAIRS = Object.keys(D.LOOKS.hair), SH = Object.keys(D.LOOKS.shirt), PA = Object.keys(D.LOOKS.pants);
const randLook = () => ({ hair: pick(['brown', 'brown', 'black', 'black', ...HAIRS]), shirt: pick(SH), pants: pick(PA) });
{
  const spots = D.STATIONS.filter(s => s.area === 'town' && /^(door|seat|pier|square|fishclub)$/.test(s.type)).map(s => [Math.floor(s.x) + .5, Math.floor(s.y + (s.type === 'door' ? .6 : 0)) + .5]).filter(([x, y]) => !D.blocked(x, y));
  D.FOLK.town.forEach((p, i) => {
    const [x, y] = pick(walkableIn('town'));
    npcs.push({ id: -(i + 1), folk: 1, fid: p.id, sched: p.sched, home0: 'town', name: p.name, face: p.face, area: 'town', x: x + .5, y: y + .5, f: 6, path: [], wait: rnd(0, 4),
      g: p.g, look: { ...p.look }, speed: p.kid ? rnd(1.4, 1.8) : rnd(1.1, 1.6), pickedAt: 0,
      next: function () { return folkTrip(this) ?? folkNext(this, spots); }, stay: () => rnd(4, 14) });
  });
}
// people living in the housing estate stroll around it too
{
  const hs = walkableIn('housing');
  // Keep the original roster IDs. The lakeside resident stays within walking distance of the pier.
  const lake = walkableIn('town').filter(([x, y]) => Math.hypot(x + .5 - ST.fishclub.x, y + .5 - ST.fishclub.y) < 3.9 && y > 60
    && !D.STATIONS.some(s => s.area === 'town' && Math.hypot(x + .5 - s.x, y + .5 - s.y) < (s.type === 'staff' ? 2.8 : 1.6)));   // never on top of the fishing uncle, a door or a pier: nobody could press them
  D.FOLK.housing.forEach((p, i) => {
    const lakeside = p.id === 'choei';
    const area = lakeside ? 'town' : 'housing';
    const [x, y] = pick(lakeside ? lake : hs);
    npcs.push({ id: -(40 + i), folk: 1, fid: p.id, sched: p.sched, home0: area, name: p.name, face: p.face, area, x: x + .5, y: y + .5, f: 6, path: [], wait: rnd(0, 4),
      g: p.g, look: { ...p.look }, speed: rnd(1.1, 1.5), pickedAt: 0, next: function () {
        if (lakeside) {
          const spot = folkSlot(this)?.[1] === 'home' ? lake[0] : pick(lake);
          return spot.map(v => v + .5);
        }
        return folkTrip(this) ?? folkHousingNext(this, hs);
      }, stay: () => rnd(4, 14) });
  });
}
// 🛕 temple visitors: people come in to pray, draw siamsi, ring the bell, sit at the sala or by the lotus pond (daytime; few at night)
{
  const ids = ['wat_pray', 'wat_siamsi', 'wat_ring', 'tshop', 'merit_t'], tw = walkableIn('temple');
  const spots = [...D.STATIONS.filter(s => s.area === 'temple' && (ids.includes(s.id) || /^seat_t/.test(s.id))).map(s => standNear('temple', s.x, s.y + .4) || [s.x, s.y])];
  const NAMES = ['ยายบุญมี', 'ตาสมหวัง', 'ป้าศรี', 'ลุงประเสริฐ', 'พี่แก้ว', 'น้าสมใจ', 'ป้าจันทร์', 'ลุงทองดี'];
  NAMES.forEach((name, i) => {
    const [x, y] = pick(tw), n = { id: -(300 + i), visitor: 1, name: `${name} (มาทำบุญ)`, area: 'temple', x: x + .5, y: y + .5, f: 6, path: [], wait: rnd(0, 6),
      g: /ยาย|ป้า|พี่แก้ว|น้า/.test(name) ? 'f' : 'm', look: { hair: /ยาย|ตา|ลุง/.test(name) ? 'silver' : pick(['black', 'brown']), shirt: pick(SH), pants: pick(PA) }, speed: rnd(.9, 1.3), pickedAt: 0 };
    n.next = () => {
      const h = hourNow(), night = h >= 20 || h < 6;
      if (night && i >= 2) { if (!n.away) { n.away = true; town.npcRosterDirty = true; } return null; }   // most go home at night
      if (n.away) { n.away = false; town.npcRosterDirty = true; const [gx, gy] = [D.GATES.temple_in.x, D.GATES.temple_in.y]; n.x = gx; n.y = gy; }
      return Math.random() < .75 && spots.length ? pick(spots) : pick(tw).map(v => v + .5);
    };
    n.stay = () => rnd(6, 18);
    npcs.push(n);
  });
}
// townsfolk go in and out of open shops through the front door, just like players
const PUBLIC_DOORS = D.STATIONS.filter(s => s.type === 'door' && s.area === 'town' && s.house === undefined && !s.renov && ROOM[s.to]);
// 🕐 the townsfolk's day: which part of their schedule is now (game hours)
const FOLK_DEF = Object.fromEntries([...D.FOLK.town, ...D.FOLK.housing, ...require('./deskfolk')].map(p => [p.id, p]));   // + staff and shopkeepers (desk: they stay at their counter)
const folkSched = n => FLIFE.plan(n.fid, D.dayAt(now())) || n.sched;   // 🚶 their own two days, by turns (server/folklife.js)
function folkSlot(n) { if (!n.sched) return null; if (town.wkGuest?.(n.fid)) return [0, 'party']; const S = folkSched(n); const h = hourNow(); let cur = S[S.length - 1]; for (const sl of S) if (h >= sl[0]) cur = sl; return cur; }
function folkPlan(n) {
  const current = folkSlot(n);
  if (!current) return null;
  const S = folkSched(n), index = S.indexOf(current);
  // Most schedules repeat the night slot at 00:00. Skip that duplicate.
  for (let i = 1; i < S.length; i++) {
    const next = S[(index + i) % S.length];
    if (next[1] === current[1] && next[2] === current[2]) continue;
    return { time: hhmm(next[0]), activity: folkDoing(n, next) };
  }
  return null;
}
function folkDoing(n, sl = folkSlot(n)) {
  if (!sl) return '';
  if (sl[1] === 'party') return 'ไปงานที่ลานน้ำพุ';
  if (sl[1] === 'visit') return `ไปหา${folkNm(FOLK_DEF[sl[2]])}`;
  if (sl[1] === 'bench') return 'พักที่ม้านั่งในสวน';
  if (n.home0 === 'housing' && sl[1] === 'stroll') return 'เดินเล่นในหมู่บ้าน';
  if (n.fid === 'choei' && sl[1] === 'home') return 'พักผ่อนริมทะเลสาบ';
  if (sl[1] === 'home') { const hId = FOLK_DEF[n.fid]?.homeDoor; const hd = hId && ST[hId]; return hd ? `พักผ่อนอยู่ที่${hd.label?.split(' ·')[0] || 'บ้าน'}` : 'พักผ่อนอยู่ในหมู่บ้าน'; }
  if (sl[1] === 'work') { const d = ST[sl[2]]; return `อยู่ที่${d?.label?.split(' ·')[0] || 'ในเมือง'}`; }
  if (sl[1] === 'hang') return sl[2].includes('fishclub') ? 'นั่งเล่นแถวสมาคมประมง' : 'เดินเล่นแถวจัตุรัส';
  return 'เดินเล่นในเมือง';
}
// gone home for the night: off the street until their day starts again
function folkGoAway(n, on) { if (!!n.away === on) return; n.away = on; n.path = []; n.inside = null; n.goingIn = null; n.leaving = false; town.npcRosterDirty = true; }
// 🚶 on the way to see somebody, or back on their own side of the village gate afterwards. undefined = nothing special now, null = stand still
const folkAt = id => { const T = npcs.find(x => x.fid === id); if (T) return T.away ? null : T; const s = (FOLK_DEF[id]?.sts || []).map(k => ST[k]).find(Boolean); return s ? { area: s.area, x: s.x, y: s.y, desk: s } : null; };
function folkGate(n) { const s = ST[n.area === 'housing' ? 'gate_town_h' : 'gate_housing'], p = s && standNear(n.area, s.x, s.y); if (!p) return null; n.gateTo = s.to; return p; }
function folkTrip(n) {
  const sl = folkSlot(n); if (n.fid === 'choei') return undefined;
  const back = n.inside && n.home0 === 'housing' ? () => { n.leaving = true; return [n.inside.room.exit.x, n.inside.room.exit.y]; } : null;   // (village people have nothing else to do in a shop: out again)
  if (sl?.[1] === 'party') {   // 🎬 asked to the party of the week: out of the shop, over to the square, stand round the cart
    const p = town.wkGuest(n.fid); if (n.inside) { n.leaving = true; return [n.inside.room.exit.x, n.inside.room.exit.y]; } if (n.area !== 'town') return folkGate(n) || undefined;
    if (dist(n, p) < 1.3) { faceTo(n, ST.latecart); return null; } return standNear('town', p.x, p.y) || undefined;
  }
  if (sl?.[1] !== 'visit') return back ? back() : !n.inside && n.area !== n.home0 && /^(town|housing)$/.test(n.area) ? folkGate(n) || undefined : undefined;
  const T = folkAt(sl[2]); if (!T) return back ? back() : n.area === n.home0 || n.inside ? undefined : folkGate(n) || undefined;
  const room = ROOM[T.area], way = FLIFE.way({ area: n.area, room: !!n.inside }, { area: T.area, room: !!room, outArea: 'town' });
  if (way === 'near') { if (dist(n, T) < 2.6) return folkMeet(n, T, sl[2]); n.quick = 1; if (!T.desk && !T.goingIn && !(T.hold > now())) T.hold = now() + Math.min(20, dist(n, T) * 1.5 / n.speed) * 1000;   // the other one has seen them coming and waits
    return standNear(n.area, T.x + (Math.abs(n.id) % 2 ? 1 : -1), T.y + (T.desk ? 1.4 : .2)) || undefined; }
  if (way === 'out') { n.leaving = true; return [n.inside.room.exit.x, n.inside.room.exit.y]; }
  if (way === 'in') { const d = D.STATIONS.find(s => s.type === 'door' && s.area === 'town' && s.to === T.area); if (!d) return undefined; n.goingIn = d; return [d.x, d.y]; }
  return folkGate(n) || undefined;
}
const faceTo = (n, T) => { n.f = Math.round(((Math.atan2(T.y - n.y, T.x - n.x) + Math.PI) / (Math.PI / 4))) % 8; n.hf = 1; };
const sees = (a, id) => !S3.gone(a, id);   // 🕯️ who has gone in season 3 says nothing to that player any more
function folkMeet(n, T, id) {   // they stand together a while and exchange a word (bubbles for whoever is near)
  faceTo(n, T); n.hold = now() + 9000;
  if (now() < (n.metAt || 0)) return null; n.metAt = now() + 45000;
  if (!T.desk && !(T.hold > now())) { faceTo(T, n); T.hold = now() + 9000; }
  const L = pick(FLIFE.TALK[n.fid + '>' + id] || [['', '']]), host = T.desk ? { id: T.desk.id, name: folkNm(FOLK_DEF[id]) } : T;
  const say = (w, text) => { for (const o of online.values()) if (areaId(o) === n.area && dist(o, n) <= 14 && sees(o, n.fid) && sees(o, id)) { const q = w === host && id === 'choei' ? pick(QUIET.GEST) : text; if (q) send(o, { t: 'chat', id: w.id, name: w.name, text: q, ts: now(), npc: 1 }); } };
  say(n, L[0]); setTimeout(() => say(host, L[1]), 2600);
  return null;
}
function folkHousingNext(n, hs) {
  const sl = folkSlot(n);
  if (sl?.[1] === 'home' || sl?.[1] === 'bench') {
    const benches = D.STATIONS.filter(s => s.type === 'seat' && s.area === 'housing');
    if (benches.length) { const b = benches[Math.abs(n.id) % benches.length]; return [b.x, b.y + .4]; }
  }
  return pick(hs).map(v => v + .5);
}
function folkNext(n, spots) {
  const sl = folkSlot(n);
  if (sl?.[1] === 'home') {           // 🏡 walk home to their real rest building (never teleport/vanish!)
    const hId = FOLK_DEF[n.fid]?.homeDoor || 'door_inn', hd = ST[hId], hroom = hd && ROOM[hd.to];
    if (hroom && n.inside?.room?.id === hroom.id) { const w = walkableIn(hroom.id); return w.length ? pick(w).map(v => v + .5) : null; }
    if (n.inside) { n.leaving = true; return [n.inside.room.exit.x, n.inside.room.exit.y]; }
    if (hroom) { n.goingIn = hd; return [hd.x, hd.y]; }
  }
  if (sl?.[1] === 'work') {
    const d = ST[sl[2]], room = d && ROOM[d.to];
    if (room && n.inside?.room?.id === room.id) { const w = walkableIn(room.id); return w.length ? pick(w).map(v => v + .5) : null; }   // at work: potter about inside
    if (n.inside) { n.leaving = true; return [n.inside.room.exit.x, n.inside.room.exit.y]; }
    if (room) { n.goingIn = d; return [d.x, d.y]; }
  }
  if (sl?.[1] === 'hang' && !n.inside) {
    const near = spots.filter(([x, y]) => sl[2].some(id => { const st = ST[id]; return st && Math.hypot(st.x - x, st.y - y) < 9; }));
    if (near.length && Math.random() < .8) return pick(near);
  }
  if (n.inside) {
    if (n.inside.left-- > 0) { const w = walkableIn(n.area); return w.length ? pick(w).map(v => v + .5) : [n.inside.room.exit.x, n.inside.room.exit.y]; }
    n.leaving = true; return [n.inside.room.exit.x, n.inside.room.exit.y];
  }
  if (Math.random() < .3) {
    const d = pick(PUBLIC_DOORS.filter(s => buildingOpen(s.bld)));
    if (d) { n.goingIn = d; return [d.x, d.y]; }
  }
  return Math.random() < .7 ? pick(spots) : pick(walkableIn('town')).map(v => v + .5);
}
// called when a townsperson reaches the end of its walk: step through a door if that was the plan
function folkArrive(n) {
  if (n.quick) { n.quick = 0; if (!n.goingIn && !n.leaving && !n.gateTo) { n.wait = .3; return true; } }
  if (n.gateTo) { const G = D.GATES[n.gateTo], to = n.gateTo; n.gateTo = null; if (!G) return false; n.area = to === 'housing_in' ? 'housing' : 'town'; n.x = G.x; n.y = G.y; n.wait = rnd(1, 3); town.npcRosterDirty = true; return true; }
  if (n.goingIn) {
    const room = ROOM[n.goingIn.to]; n.goingIn = null;
    if (!room) return false;
    n.x = room.spawn.x; n.y = room.spawn.y; n.area = room.id; n.inside = { room, left: 1 + Math.floor(Math.random() * 3) }; n.wait = rnd(1, 3);   // (at work they stay: see folkNext)
    return true;
  }
  if (n.leaving) {
    const room = n.inside?.room; n.leaving = false; n.inside = null;
    if (!room) return false;
    n.x = room.outside.x; n.y = room.outside.y; n.area = 'town'; n.wait = rnd(2, 5);
    return true;
  }
  return false;
}
// ------------------------------------------------------------------ AI players
// 3–6 make-believe townspeople who behave like players: they come and go, walk to a job's staff to apply,
// go to work, fish, shop, take a break, chat (and answer when you talk to them). They show up as ordinary
// online players everywhere (roster, map, online count, profiles); they just never trade or take calls.
const BOT_VEHS = BOTS.vehs(D.VEHICLES);
const BOT_FITS = BOTS.fits(D.OUTFITS, k => fs.existsSync(path.join(__dirname, '../public/assets/pchar', k + '.webp')));
const BOT_JOBS = Object.keys(D.CAREERS).filter(k => k !== 'none' && ST['staff_' + k] && (D.AREAS.find(r => r.id === ST['staff_' + k].area)?.kind === 'room' || ST['staff_' + k].area === 'town'));
const { OFF: BOTS_OFF, TALK: BOTS_TALK, SAY: BOT_SAY } = BOTS;
let botSeq = 0, botWant = 0, botEventAt = now() + (BOTS_OFF ? 0 : 20000), botWorldAt = now() + 90000;
const bots = () => npcs.filter(n => n.bot);
const botById = id => npcs.find(n => n.bot && n.id === id);
// nearest free tile to a point inside an area (somewhere a bot can stand)
function standNear(area, x, y) {
  let best = null, bd = 1e9;
  for (const [tx, ty] of walkableIn(area)) { const d = Math.hypot(tx + .5 - x, ty + .5 - y); if (d < bd && d > .6) { bd = d; best = [tx + .5, ty + .5]; } }
  return best;
}
const stepAt = (st, d, stay, say) => { const s = ST[st]; if (!s) return null; const p = standNear(s.area, s.x, s.y + .8); return p && { area: s.area, x: p[0], y: p[1], d, stay, say, st }; };
// 🪑🎠 a break like a player's: sit on a free town bench, or (tired) ride the park to win energy back
const BOT_FUN = ['carousel', 'ferris', 'coaster'];
function botRest(n, fun) {
  if (fun) {
    const k = pick(BOT_FUN), R = D.RIDES[k], used = [...online.values(), ...bots()].filter(o => o.fun?.k === k);
    const s = ST['ride_' + k]; if (s && used.length < R.cap) { const p = standNear(s.area, s.x, s.y + 1.2); if (p) return { area: s.area, x: p[0], y: p[1], d: 'ride', k, st: s.id, stay: R.mins * 60 * rnd(.6, 1) }; }
  }
  const taken = new Set([...online.values()].map(o => o.seat).concat(bots().map(o => o.bot.seat)));
  const seats = D.STATIONS.filter(s => s.type === 'seat' && s.area === n.area && !taken.has(s.id)).sort((a, b) => dist(a, n) - dist(b, n)).slice(0, 6);
  const s = pick(seats), p = s && standNear(s.area, s.x, s.y + .6);
  return p && { area: s.area, x: p[0], y: p[1], d: 'sit', st: s.id, stay: rnd(20, 90) };
}
// what a bot does next: get a job first, then mostly work, with breaks for fishing, shopping and hanging around
function botPlan(n) {
  const b = n.bot, plan = [];
  if (n.area === 'housing') { const s = stepAt('gate_town_h', 'gate', 0); if (s) { s.to = 'town_from_housing'; b.plan = [s]; return; } }
  const hi = b.home?.house;
  if (hi >= 0 && Math.random() < .18) {   // 🏡 goes home a while: through the village gate, in at the front door
    const g = stepAt('gate_housing', 'gate', 0), d = stepAt('door_house' + hi, 'home', rnd(60, 240)), back = stepAt('gate_town_h', 'gate', 0);
    if (g && d && back) { g.to = 'housing_in'; back.to = 'town_from_housing'; d.hi = hi; b.plan = [g, d, back]; return; }
  }
  const tired = b.en < 35;
  if (tired || Math.random() < .14) { const s = botRest(n, tired ? Math.random() < .75 : Math.random() < .3); if (s) { b.plan = [s]; return; } }
  if (n.c === 'none' || Math.random() < .04) {
    const job = pick(BOT_JOBS.filter(j => j !== n.c));
    const s = job && stepAt('staff_' + job, 'apply', rnd(3, 6)); if (s) { s.job = job; plan.push(s); }
  }
  const r = Math.random(), work = D.CAREERS[plan[0]?.job || n.c]?.where;
  if (work && r < .55) { const s = stepAt(work, 'work', rnd(40, 110)); if (s) plan.push(s); }
  else if (r < .72) { const s = stepAt(pick(['pier_l1', 'pier_l2', 'pier_s1', 'pier_s2']), 'fish', rnd(30, 70)); if (s) plan.push(s); }
  else if (r < .9) {
    const d = pick(PUBLIC_DOORS.filter(s => buildingOpen(s.bld)));
    const rm = d && ROOM[d.to], w = rm && walkableIn(rm.id); if (w?.length) { const [x, y] = pick(w); plan.push({ area: rm.id, x: x + .5, y: y + .5, d: 'shop', stay: rnd(8, 20) }); }
  }
  if (!plan.length) { const [x, y] = pick(walkableIn('town')); plan.push({ area: 'town', x: x + .5, y: y + .5, d: 'idle', stay: rnd(2, 6) }); }
  b.plan = plan;
}
function botNext(n) {
  const b = n.bot; if (n.away) { n.away = false; town.npcRosterDirty = true; }   // back out of the house
  if (!n.pose && inArena(n.x, n.y)) { const s = ST.ride_bumper; if (s) { n.x = s.x; n.y = s.y; town.npcRosterDirty = true; } }   // 🚗 let out of the closed arena
  if (n.pose) { n.pose = null; n.fun = null; b.seat = null; if (b.back) { n.x = b.back[0]; n.y = b.back[1]; } town.npcRosterDirty = true; }   // get up off the bench / ride
  if (!b.plan.length) botPlan(n);
  const s = b.plan[0];
  b.pace = rnd(.97, 1.03);   // about a player's pace
  if (n.area === s.area) {
    if (s.d !== 'stroll' && Math.hypot(s.x - n.x, s.y - n.y) > 18 && Math.random() < .5) {   // 🚶 not a beeline: wander via a spot off the straight line, sometimes stop and look around
      const mx = (n.x + s.x) / 2 + rnd(-8, 8), my = (n.y + s.y) / 2 + rnd(-6, 6), w = walkableIn(n.area).filter(([x, y]) => Math.abs(x - mx) < 4 && Math.abs(y - my) < 4);
      if (w.length) { const [x, y] = pick(w); b.plan.unshift({ area: n.area, x: x + .5, y: y + .5, d: 'stroll', stay: 0 }); return [x + .5, y + .5]; }
    }
    return [s.x, s.y];
  }
  if (n.inside) { n.leaving = true; return [n.inside.room.exit.x, n.inside.room.exit.y]; }
  const door = PUBLIC_DOORS.find(d => d.to === s.area && buildingOpen(d.bld));
  if (!door) { b.plan.shift(); return null; }
  n.goingIn = door; return [door.x, door.y];
}
// reached the end of a walk: if it was the plan's spot, do the thing there and stay a while
function botArrive(n) {
  const b = n.bot, s = b.plan[0];
  if (!s || n.area !== s.area || Math.hypot(n.x - s.x, n.y - s.y) > 1) return .4;
  b.plan.shift();
  if (s.d === 'apply') { n.c = s.job; b.xp = 0; b.lv = 1; botSay(n, pick([`สมัครเป็น${D.CAREERS[s.job].name}แล้ว!`, `ได้งาน${D.CAREERS[s.job].name}แล้ว เย้`, 'สมัครงานเรียบร้อย'])); town.npcRosterDirty = true; }
  if (s.d === 'work' || s.d === 'fish') b.busy = { d: s.d, until: now() + s.stay * 1000 };
  if (s.d === 'gate') { const G = D.GATES[s.to]; if (G) { n.area = s.to === 'housing_in' ? 'housing' : 'town'; n.x = G.x; n.y = G.y; town.npcRosterDirty = true; } return .5; }
  if (s.d === 'home' && b.home.house === s.hi) { n.away = true; town.npcRosterDirty = true; }   // 🚪 went inside (hidden until they come out)
  if (s.d === 'afk') { b.afk = now() + s.stay * 1000; town.npcRosterDirty = true; }
  if (s.d === 'sit' || s.d === 'ride') {
    const st = ST[s.st], R = s.k && D.RIDES[s.k], riders = R ? [...online.values(), ...bots()].filter(o => o.fun?.k === s.k) : [];
    if (!st || (R ? riders.length >= R.cap : [...online.values()].some(o => o.seat === st.id) || bots().some(o => o !== n && o.bot.seat === st.id))) return rnd(1, 3);   // taken meanwhile: move on
    b.back = [n.x, n.y]; n.x = st.x; n.y = st.y;
    if (R) { const used = new Set(riders.map(o => o.fun.slot)); let slot = 0; while (used.has(slot)) slot++; n.pose = 'fun'; n.fun = { k: s.k, slot }; } else { n.pose = 'seat'; b.seat = st.id; }
    town.npcRosterDirty = true;
  }   // 💤 stands still, "away from screen"
  return s.stay;
}
function botSay(n, text) {
  if (!BOTS_TALK) return;
  const msg = { t: 'chat', id: n.id, name: n.name, c: n.c, text, ts: now() };
  for (const o of online.values()) if (areaId(o) === n.area && dist(o, n) <= 14) send(o, msg);
}
function botJoin(quiet) {
  const name = BOTS.name(new Set(bots().map(n => n.name)));
  if (!name) return;
  const sp = standNear('town', D.SPAWN.x + rnd(-3, 3), D.SPAWN.y + rnd(-2, 2)) || [D.SPAWN.x, D.SPAWN.y];
  const g = Math.random() < .5 ? 'f' : 'm', { days, lv, worth } = BOTS.profile(), sty = BOTS.style(worth, BOT_VEHS, BOT_FITS);
  const n = { id: -(500 + botSeq++), bot: { plan: [], ...sty, sp: 0, pace: 1, en: rnd(40, 100), xp: rnd(0, 1), lv, days, worth, fishLv: rint(1, 3), title: Math.random() < .2 ? pick(D.ACHIEVEMENTS.filter(x => x.r <= 2 && !x.nt)) : null },
    name, area: 'town', x: sp[0], y: sp[1], f: 6, path: [], wait: rnd(.5, 1.5), g, look: randLook(), speed: BOTS.walkSpeed(SPEED), pickedAt: 0,
    c: Math.random() < .5 ? 'none' : pick(BOT_JOBS) };
  if (n.c === 'none') n.bot.lv = 1;
  n.bot.sp = n.speed;
  const fk = Object.keys(D.FURNITURE).filter(k => k !== 'sbed' && !D.FURNITURE[k].py && (D.FURNITURE[k].price || 0) <= 8000);
  n.bot.home = { bh: 1, id: n.id, name, house: -1, hown: { style: 0, tier: 0, lv: rint(1, 6) }, furniture: [...new Set(Array.from({ length: rint(4, 9) }, () => pick(fk)))], fpos: {}, hlv: 0, yz: [], ycrops: {}, hdeco: {} };
  n.next = () => botNext(n); n.stay = () => botArrive(n);
  npcs.push(n); town.npcRosterDirty = true;
  if (!quiet) feed(`👋 ${name} เข้าเมือง`);
}
function botLeave(n, quiet) {
  const i = npcs.indexOf(n); if (i < 0) return;
  npcs.splice(i, 1); town.npcRosterDirty = true; const h = n.bot.home; if (h.house >= 0 && houses[h.house] === h) { houses[h.house] = null; town.wdAt = 0; } h.house = -1;
  if (!quiet) feed(`🚪 ${n.name} ออกจากเมือง`);
}
// every so often someone logs off or a new one arrives, keeping 3–6 around; bots level up and chat
let botLastT = now();
function botTick(t) {
  const dt = Math.min(2, (t - botLastT) / 1000); botLastT = t;
  for (const n of bots()) {
    const b = n.bot;
    if (b.busy && t > b.busy.until) b.busy = null;
    if (b.afk && t > b.afk) { b.afk = 0; town.npcRosterDirty = true; }
    const rd = b.veh && n.area === 'town' && !n.inside ? b.veh : '';   // 🛵 rides outdoors only, like players
    if (rd !== (b.rd || '')) { b.rd = rd; town.npcRosterDirty = true; }
    n.speed = b.sp * (b.pace || 1) * (rd ? D.VEHICLES[rd].speed : 1);
    b.en = BOTS.energy(b.en, dt, n.pose, b.busy?.d);   // ⚡ tires out like a player, rests to fill up
    if (b.busy?.d === 'work' && n.c !== 'none' && Math.random() < dt / 60) {                 // about one bit of work a minute, levels slow down like a player's
      b.xp += BOTS.xpStep(b.lv);
      if (b.xp >= 1) { b.xp = 0; b.lv++; town.npcRosterDirty = true; if (Math.random() < .5) botSay(n, pick(['เลเวลอัปแล้ว! 🎉', `Lv.${b.lv} แล้ว เย้`, 'อัปเลเวลอีกแล้ว 😆'])); }
    }
    if (Math.random() < dt / 150) botSay(n, pick(Math.random() < .5 ? BOT_SAY.any : BOT_SAY[n.c] || BOT_SAY.any));
  }
  if (t > botWorldAt) {
    botWorldAt = t + rnd(120, 300) * 1000;
    const n = pick(bots());
    if (BOTS_TALK && n && online.size) { const wm = { t: 'chat', w: 1, id: n.id, name: n.name, c: n.c, text: pick([...BOT_SAY.any, ...(BOT_SAY[n.c] || [])]), ts: now() }; chatLog.push(wm); if (chatLog.length > 40) chatLog.shift(); broadcast(wm); }
  }
  if (t > botEventAt) {
    botEventAt = t + rnd(40, 120) * 1000;
    // 🤖 a quiet town gets 3–6 AI players; they come and go one at a time (never vanishing right next to a player)
    const real = [...online.values()].filter(o => !isAdmin(o)).length;
    botWant = BOTS_OFF ? 0 : BOTS.want(real, botWant);
    if (BOTS_OFF) { for (const n of bots()) botLeave(n, true); return; }   // 🚫 AI players removed (user-set 6 Dec): all leave quietly, none come back
    const have = bots().length;
    if (have < botWant) botJoin(true);
    else if (have > botWant) {
      const away = bots().filter(n => !n.inside && ![...online.values()].some(o => areaId(o) === n.area && dist(o, n) < 16));
      if (away.length) botLeave(pick(away), true);
    }
  }
}
// a player said something near a bot (or named it in world chat): it answers after a moment, like a person typing
function botHear(a, text, world) {
  if (!BOTS_TALK) return;
  const cand = world ? bots().filter(n => text.includes(n.name)) : bots().filter(n => n.area === areaId(a) && dist(n, a) <= 8);
  const n = pick(cand); if (!n || n.bot.replyAt > now() || (!world && Math.random() < .35)) return;
  n.bot.replyAt = now() + 6000;
  const line = BOTS.reply(text);
  setTimeout(() => {
    if (!npcs.includes(n)) return;
    if (world) { const wm = { t: 'chat', w: 1, id: n.id, name: n.name, c: n.c, text: `@${a.name} ${line}`, ts: now() }; chatLog.push(wm); if (chatLog.length > 40) chatLog.shift(); broadcast(wm); }
    else botSay(n, line);
  }, rnd(1500, 4000));
}
const botPub = n => BOTS.pub(n, D.CAREERS);

// worker NPCs: where they walk and what they do there (only while no player has that job)
const ST_XY = id => { const s = ST[id]; return s ? [s.x, s.y] : null; };
const roomPts = (rid, pts) => { const r = ROOM[rid]; return pts.map(([dx, dy]) => [r.x + dx, r.y + dy]).filter(([x, y]) => !D.blocked(x, y)); };
const WORKERS = [
  { career: 'office', name: 'คุณเก่ง (พนักงาน)', area: 'r_office', look: { hair: 'black', shirt: 'white', pants: 'black' },
    pts: () => D.STATIONS.filter(s => s.type === 'chair' && !chairs[s.idx]).map(s => [s.x, s.y]), pose: () => (hourNow() >= D.SHIFT.start && hourNow() < D.SHIFT.end ? 'chair' : null), stay: () => rnd(40, 90) },
  // 🚫 เจ๊หมวย the market seller NPC is gone (user 17 Dec)
  // 🚫 หมอแนน the on-duty doctor NPC is gone (user 17 Dec)
  { career: 'rider', name: 'พี่บอย (ไรเดอร์)', area: 'town', pts: () => [ST_XY('door_restaurant'), ...D.STATIONS.filter(s => s.type === 'door' && s.area === 'town' && s.house === undefined).map(s => [s.x, s.y + .3])].filter(p => p && !D.blocked(p[0], p[1])), stay: () => rnd(3, 6), speed: 2.4 },
  { career: 'beggar', name: 'ตาผล (ขอทาน)', area: 'town', pts: () => [[51.5, 40.6], [64.5, 33.5], [76.5, 33.5], [27, 33.5]].filter(([x, y]) => !D.blocked(x, y) && ![...online.values()].some(o => Math.hypot(o.x - x, o.y - y) < 1)), pose: () => 'beg', stay: () => rnd(60, 160) },
  { career: 'police', name: 'ดาบชัย (สายตรวจ)', area: 'town', always: true, cop: true, pts: () => D.STATIONS.filter(s => s.area === 'town' && /^(crowd|door)$/.test(s.type) && s.house === undefined).map(s => [s.x, s.y + (s.type === 'door' ? .3 : 0)]).filter(([x, y]) => !D.blocked(x, y)), stay: () => rnd(4, 10), speed: 1.6 },
];
// the restaurant waiter (always there), and police patrols for the farm and the housing estate too
const areaPts = id => walkableIn(id).map(p => [p[0] + .5, p[1] + .5]);
WORKERS.push(
  { career: 'waiter', g: 'f', name: 'น้องฝน (เด็กเสิร์ฟ)', area: 'r_restaurant', always: true, desc: 'เด็กเสิร์ฟร้านอาหาร เดินเสิร์ฟอาหารและเก็บโต๊ะทั้งวัน', look: { hair: 'black', shirt: 'white', pants: 'black' }, pts: () => areaPts('r_restaurant'), stay: () => rnd(1.5, 4), speed: 1.7 },
  { career: 'police', name: 'จ่าแดง (สายตรวจ)', area: 'town', always: true, cop: true, pts: () => areaPts('town').filter(() => Math.random() < .05), stay: () => rnd(4, 10), speed: 1.6 },
  { career: 'police', name: 'จ่าต้น (สายตรวจหมู่บ้าน)', area: 'housing', always: true, cop: true, pts: () => areaPts('housing').filter(() => Math.random() < .08), stay: () => rnd(5, 12), speed: 1.6 },
);
WORKERS.forEach((w, i) => {
  const [x, y] = pick(w.pts().length ? w.pts() : walkableIn(w.area).map(p => [p[0] + .5, p[1] + .5]));
  npcs.push({ id: -(100 + i), worker: w, name: w.name, c: w.career, area: w.area, x, y, f: 6, path: [], wait: rnd(0, 3), on: false,
    g: w.g || 'm', look: { ...randLook(), ...(w.look || {}) }, speed: w.speed || 1.3, pose: null,
    next: () => { const p = w.pts(); return p.length ? pick(p) : null; }, stay: w.stay });
});
const workerOn = n => !!n.worker && (n.worker.always || ![...online.values()].some(a => a.career === n.worker.career && !a.down));
// the NPC doctor: treats waiting patients when no player doctor is around
function npcDoctor(n) {
  if (n.busyT > now() || [...online.values()].some(a => a.career === 'doctor' && !a.down)) return;   // player doctors get the patients
  const i = beds.findIndex(b => b && (b.npc || !b.down && (b.dz || []).length) && Math.hypot(ST['bed' + beds.indexOf(b)].x - n.x, ST['bed' + beds.indexOf(b)].y + .95 - n.y) < 1.6);
  if (i < 0) return;
  const pt = beds[i]; n.busyT = now() + 9000;
  if (pt.npc) { if (Math.random() < .5) { beds[i] = null; town.wdAt = 0; } else pt.health = Math.min(hCap(pt), pt.health + 20); return; }
  const d = pt.dz[0], fee = Math.min(450, Math.floor(pt.money));
  pt.money -= fee; cure(pt, d); pt.health = Math.min(hCap(pt), pt.health + 15); markMe(pt);
  toast(pt, `${n.name} รักษา${DZ[d].name}ให้แล้ว ค่ารักษา ${money(fee)} (หมอผู้เล่นถูกกว่า)`, '🩺');
  if (!(pt.dz || []).length) standUp(pt);
}
// ☂️ the umbrella man: when it starts raining he strolls in from the north road to the fountain and sells umbrellas;
// when the rain stops he walks back out and leaves
const UMB = { price: 250, from: [50, 21.5], at: [47.7, 37.3] };   // stands by the south-west lamp of the square, on the way to the 24h store
function umbNpc() { return npcs.find(n => n.umb); }
function umbTick() {
  let n = umbNpc();
  if (ev('rain') && !n) {
    n = { id: -950, umb: 1, name: 'ลุงชัย (ขายร่ม)', area: 'town', x: UMB.from[0], y: UMB.from[1], f: 6, path: [], wait: 0, g: 'm', speed: .75,
      look: { hair: 'silver', shirt: 'blue', pants: 'brown' } };
    n.next = () => ev('rain') ? (Math.hypot(n.x - UMB.at[0], n.y - UMB.at[1]) < .3 ? null : UMB.at) : (Math.hypot(n.x - UMB.from[0], n.y - UMB.from[1]) < .3 ? null : UMB.from);
    n.stay = () => 3;
    npcs.push(n); town.npcRosterDirty = true;
    feed('☂️ ลุงชัยถือร่มเดินมาขายที่จัตุรัสแล้ว! ฝนตกแบบนี้ซื้อร่มไว้สักคันไหม');
  } else if (n && !ev('rain') && !n.path.length && Math.hypot(n.x - UMB.from[0], n.y - UMB.from[1]) < .4) { npcs.splice(npcs.indexOf(n), 1); town.npcRosterDirty = true; }
}
// 🌊 พี่คลื่น from another town (rules: server/klun.js): strolls about, drops in at the bar, runs off when spoken to
{
  const spots = D.STATIONS.filter(s => s.area === 'town' && /^(door|seat|pier|square)$/.test(s.type) && s.house === undefined).map(s => [Math.floor(s.x) + .5, Math.floor(s.y + (s.type === 'door' ? .6 : 0)) + .5]).filter(([x, y]) => !D.blocked(x, y));
  const [x, y] = pick(spots), bar = ST.door_bar;
  npcs.push({ id: -960, kl: 1, name: 'พี่คลื่น', of: 'klun', area: 'town', x, y, f: 6, path: [], wait: 1, g: 'm', look: { hair: 'black', shirt: 'white', pants: 'gray' }, speed: KLUN.WALK, stay: () => rnd(3, 9), spots,
    next() {
      if (this.runOut) { const o = this.runOut; this.runOut = null; return KLUN.flee(spots, [this.x, this.y], o); }   // out of the bar: runs on, away from its door
      this.speed = KLUN.WALK; const k = KLUN.next(this.inside, this.inside?.left);
      if (k === 'stay') { this.inside.left--; const w = walkableIn(this.area); return w.length ? pick(w).map(v => v + .5) : null; }
      if (k === 'out') { this.leaving = true; const e = this.inside.room.exit; return [e.x, e.y]; }
      if (k === 'bar' && bar) { this.goingIn = bar; return [bar.x, bar.y]; }
      return pick(spots);
    } });
}
function klunRun(n, a) {   // someone spoke to him: a word, and he is gone (out of the bar first)
  if (n.runT > now() || areaId(a) !== n.area || dist(a, n) > 5) return;
  n.runT = now() + 2500; n.hold = 0; n.wait = 0; n.speed = KLUN.RUN; n.goingIn = null; n.leaving = false;
  const goal = n.inside ? [n.inside.room.exit.x, n.inside.room.exit.y] : KLUN.flee(n.spots, [n.x, n.y], [a.x, a.y]);
  if (n.inside) n.leaving = true;
  n.path = goal && routeTo(n, goal, n.area) || []; if (!n.path.length) n.leaving = false;
  const msg = { t: 'chat', id: n.id, name: n.name, text: pick(KLUN.SAY), ts: now(), npc: 1 };
  for (const o of online.values()) if (o !== a && areaId(o) === n.area && dist(o, n) <= 14) send(o, msg);   // (whoever spoke to him sees his face and his word in a window)
}

return {
  FOLK_DEF, UMB, areaPts, botById, botHear, botPub, botSay, botTick, bots, folkArrive, folkDoing, folkPlan, klunRun, npcs, randLook, routeTo, sees, standNear, umbNpc,
  umbTick, walkableIn, workerOn,
};
};
