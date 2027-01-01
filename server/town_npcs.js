'use strict';
// 🚶 the townsfolk's day and walks, job workers, AI players, พี่คลื่น: what runs in town. Rules = the files required here. Moved out of index.js (how it is joined: server/cmd.js `join`);
// a value index.js replaces is read and written as `town.name`, so is what a part further down the list in index.js gives.
const D = require('./data'), FLIFE = require('./folklife'), KLUN = require('./klun'), SIMS = require('./sims'), QUIET = require('./quiet'), S3 = require('./season3'),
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
    if (dist(n, p) < 1.3) { faceTo(n, p.st); return null; } return standNear('town', p.x, p.y) || undefined;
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
  return folkWish(n) || pick(hs).map(v => v + .5);
}
// 🍜😴💬 their free hours follow what they need, like the passers-by (sims.js, 1 Jan): a bite, a rest by a bench, something fun, a word with somebody. null = just stroll
const WISH = { eat: ['restaurant', 'bakery', 'cstore'], shop: ['arcade', 'fashion', 'flower', 'pet1', 'furnshop'] };
function folkWish(n) {
  const t = now(), s = n.sim ||= SIMS.fresh(); SIMS.tick(s, Math.min(600, (t - (n.simT || t)) / 1000)); n.simT = t;
  const k = SIMS.choose(s, n.area === 'town' ? ['eat', 'shop', 'sit', 'chat', 'walk'] : ['sit', 'chat', 'walk']), need = SIMS.DO[k][0]; let g = null;
  if (WISH[k]) { const d = pick(PUBLIC_DOORS.filter(d => WISH[k].includes(d.bld) && buildingOpen(d.bld))); if (d) { n.goingIn = d; g = [d.x, d.y]; } }
  if (k === 'sit') { const L = D.STATIONS.filter(q => q.type === 'seat' && q.area === n.area).sort((a, b) => dist(a, n) - dist(b, n)).slice(0, 5); g = L.length ? standNear(n.area, pick(L).x, pick(L).y + .6) : null; }
  if (k === 'chat') { const o = npcs.filter(o => o !== n && (o.folk || o.bot) && o.fid !== 'choei' && !o.away && !o.inside && !o.pose && !(o.hold > t) && o.area === n.area && dist(o, n) < 20).sort((a, b) => dist(a, n) - dist(b, n))[0];
    if (o) { g = standNear(n.area, o.x + (n.x < o.x ? -1 : 1), o.y); if (g) { const w = dist(n, o) * 1.6 / n.speed; o.hold = t + Math.min(20, w + 8) * 1000; n.meets = o; } } }
  if (!g) return null;
  s[need] = Math.min(100, s[need] + 70); s.last = k; if (k !== 'chat') say(n, SIMS.DO[k][2]); return g;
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
  if (!n.inside) { const g = folkWish(n); if (g) return g; }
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
  if (n.meets) { const o = n.meets; n.meets = null; if (npcs.includes(o) && o.area === n.area && dist(o, n) < 2.6) { faceTo(n, o); faceTo(o, n); n.hold = o.hold = now() + 7000; say(n, '👋'); setTimeout(() => say(o, pick(['😄', '💬', '🎵'])), 2500); } }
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
// the passers-by with needs of their own: simwalk.js (rules: sims.js)
// nearest free tile to a point inside an area (somewhere a bot can stand)
function standNear(area, x, y) {
  let best = null, bd = 1e9;
  for (const [tx, ty] of walkableIn(area)) { const d = Math.hypot(tx + .5 - x, ty + .5 - y); if (d < bd && d > .6) { bd = d; best = [tx + .5, ty + .5]; } }
  return best;
}
// a thought or a word over somebody's head, for whoever is near
const say = (n, text) => { const msg = { t: 'sim', id: n.id, text }; for (const o of online.values()) if (areaId(o) === n.area && dist(o, n) <= 14) send(o, msg); };
const botSay = (n, text) => { for (const o of online.values()) if (areaId(o) === n.area && dist(o, n) <= 14) send(o, { t: 'chat', id: n.id, name: n.name, text, ts: now(), npc: 1 }); };   // ตาผล says thanks for alms
const { bots, botTick, botPub } = require('./simwalk')({ npcs, ST, ROOM, PUBLIC_DOORS, SPEED, online, areaId, buildingOpen, dirty: () => { town.npcRosterDirty = true; }, dist, faceTo, hourNow, inArena, isAdmin, now, pick, randLook, rnd, say, standNear, walkableIn });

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
const workerOn = n => !!n.worker && (n.worker.always || ![...online.values()].some(a => a.career === n.worker.career && !a.ai && !a.down));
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

function walkReset(id) { delete walkCache[id]; }   // its tiles changed (town_sea.js lays a deck)
return {
  FOLK_DEF, UMB, areaPts, botPub, botSay, botTick, bots, folkArrive, folkDoing, folkPlan, klunRun, npcs, randLook, routeTo, sees, standNear, umbNpc,
  umbTick, walkableIn, walkReset, workerOn, faceTo,
};
};
