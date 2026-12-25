'use strict';
// 🧟 zombie night and the toxic forest's monsters: what runs in town. Rules = the files required here. Moved out of index.js (how it is joined: server/cmd.js `join`);
// a value index.js replaces is read and written as `town.name`, so is what a part further down the list in index.js gives.
const D = require('./data'), GR = require('./gear');
module.exports = town => {
const {
  ST, areaId, broadcast, evBusy, feed, hidden, joy, knockOut, markMe, money, moveCap, now, online, pick, pushAll, rideOff, rnd, send, sendRoster, stat, sysMail,
  teleport, toast,
} = town;

// ------------------------------------------------------------------ ZOMBIE NIGHT: every 13th (Bangkok) at 20:00, the dead rise
// 60s warning to get out of buildings -> anyone still inside is overrun (dead, back at the square); zombies come in waves
// wherever living players are and chase them; survive to the end = a reward by mail. Buildings stay unsafe (doors sealed) all wave.
const GN = require('./ghostnight'), ZR = require('./zombie');   // ZR: how many / how fast it ramps up
const ZN = { warn: 60e3, dur: 5 * 60e3, waveEvery: 70e3, cap: 90,
  near: { r: 16 },   // between waves: keep ZR.nearWant(wave) zombies within r tiles of every survivor, new ones crawl out ZR.SPAWN_R tiles away
  prize: { money: 2000, gems: 1 },   // 4 nights a day now (was 5,000 + 💎5 once a month)
  kinds: { walk: { speed: 1.6, r: .7, name: 'ซอมบี้' }, girl: { speed: 1.8, r: .7, name: 'ซอมบี้สาว' }, run: { speed: 3.2, r: .7, name: 'ซอมบี้วิ่ง' }, brute: { speed: 1.3, r: 1.05, name: 'ซอมบี้ยักษ์' } },
  // edge guards: on each of the 4 sides of the map, 2 fast runners + 1 fat one patrol the edge and run down anyone hugging it
  guard: { band: 13, side: [['run', 3.5, 'ซอมบี้วิ่งไว'], ['run', 3.5, 'ซอมบี้วิ่งไว'], ['brute', 1.7, 'ซอมบี้อ้วน']] } };
let znSeq = 0, znAnnounced = '';
const znAlive = a => town.zn?.ph === 'on' && town.zn.alive.has(a.id);
const znIn = a => !!(town.zn && (town.zn.ph === 'warn' ? town.zn.joined?.has(a.id) : town.zn.alive?.has(a.id)));
const zombies = () => town.npcs.filter(n => n.zb && !n.mz);   // (☠️ the toxic forest's own zombies, n.mz, live by their own rules)
function znId() { let id; do id = -(9000 + (znSeq++ % 900)); while (town.npcs.some(n => n.id === id)); return id; }   // ids recycle (cap < 900), never two at once
// 👁 spectators: who (bitten / sitting out) is watching which survivor right now; survivors see how many are watching
function specCount(set, a) { let all = 0, me = 0; for (const o of online.values()) if (o.specOn && !set.has(o.id) && set.has(o.specOn)) { all++; if (o.specOn === a.id) me++; } return [all, me]; }
let specQ = null;
function specChanged() { if (specQ) return; specQ = setTimeout(() => { specQ = null; if (town.zn?.ph === 'on') znSendAll(); if (town.ww?.ph === 'on') town.wwSendAll(); }, 400); }
function znState(a) {
  if (!town.zn) return { t: 'zn', ph: 'off' };
  const names = town.zn.ph === 'on' ? [...town.zn.alive].map(id => online.get(id)?.name).filter(Boolean).slice(0, 30) : [];
  return { t: 'zn', ph: town.zn.ph, end: town.zn.ph === 'warn' ? town.zn.t0 : town.zn.end, wave: town.zn.wave || 0, alive: town.zn.alive?.size || 0, joined: town.zn.joined?.has(a.id) ? 1 : 0, names, ids: town.zn.ph === 'on' && !town.zn.alive.has(a.id) ? [...town.zn.alive].slice(0, 60) : [], aliveIds: town.zn.ph === 'on' ? [...town.zn.alive].slice(0, 120) : [], deadIds: town.zn.ph === 'on' ? [...town.zn.dead].slice(0, 120) : [], joinedIds: town.zn.ph === 'warn' ? [...town.zn.joined].slice(0, 120) : [], me: town.zn.ph === 'on' ? (town.zn.alive.has(a.id) ? 'alive' : town.zn.dead.has(a.id) ? 'dead' : 'out') : '', ...(town.zn.ph === 'on' ? (([w, wm]) => ({ watch: w, watchMe: wm }))(specCount(town.zn.alive, a)) : {}) };
}
function znSendAll() { for (const o of online.values()) send(o, znState(o)); }
function znStart(t, test) {
  town.zn = { ph: 'warn', t0: t + (test ? 15e3 : ZN.warn), joined: new Set(), alive: new Set(), dead: new Set(), wave: 0, test };
  if (!test) { town.znDone = GN.slot(t).key; town.dirty = true; }
  feed('🧟 คืนปล่อยผี! ซอมบี้กำลังบุกเมือง ออกจากอาคารด่วน!');
  for (const o of online.values()) toast(o, `🧟 ซอมบี้กำลังบุกเมือง! ออกจากอาคารภายใน ${Math.round((town.zn.t0 - t) / 1000)} วินาที คนที่อยู่ในอาคารจะโดนรุมกิน`, '☣️', false);
  znSendAll();
}
// zombie night is fought in town: the park, the housing estate (and its yards) and the temple are closed
const ZN_NOGO = id => id === 'toxic' || id === 'housing' || id === 'temple' || /^yard\d+$/.test(id);
const ZN_BACK = { toxic: 'town_from_toxic', field: 'town_from_field', park: 'town_from_park', housing: 'town_from_housing', temple: 'town_from_temple' };
function znEvict(a) {
  const id = areaId(a); if (!ZN_NOGO(id)) return;
  if (a.fun) rideOff(a);
  const g = D.GATES[ZN_BACK[id] || 'town_from_housing'] || D.SPAWN; teleport(a, g.x, g.y);
  toast(a, '🧟 คืนปล่อยผี: พาคุณกลับเข้าเมืองแล้ว สวนสนุก หมู่บ้านจัดสรร และวัด ปิดชั่วคราว', '🚧', false);
}
function znKill(a, why) {
  if (!znAlive(a)) return;
  town.zn.alive.delete(a.id); town.zn.dead.add(a.id);
  if (!a.down) { if (a.fun) rideOff(a); const s = ST.square; const p = town.standNear('town', s.x + rnd(-2, 2), s.y + rnd(1, 3)) || [D.SPAWN.x, D.SPAWN.y]; teleport(a, p[0], p[1]); }
  send(a, { t: 'zdie', why });
  feed(`🧟 ${a.name} ${why === 'in' ? 'โดนซอมบี้รุมในอาคาร' : 'โดนซอมบี้กัด'} · เหลือผู้รอด ${town.zn.alive.size} คน`);
  znSendAll();
}
// how far (tiles) a point is from one side of its area: 0 N, 1 E, 2 S, 3 W
function znEdgeD(A, x, y, side) { return side === 0 ? y - A.y : side === 1 ? A.x + A.w - x : side === 2 ? A.y + A.h - y : x - A.x; }
function znGuards(area, pts) {
  town.zn.guarded = town.zn.guarded || new Set(); if (town.zn.guarded.has(area)) return; town.zn.guarded.add(area);
  const A = D.AREAS.find(r => r.id === area), tiles = town.walkableIn(area);
  for (let side = 0; side < 4; side++) {
    const band = tiles.filter(([x, y]) => { const d = znEdgeD(A, x + .5, y + .5, side); return d > 1.5 && d < 7; }); if (!band.length) continue;
    ZN.guard.side.forEach(([kind, speed, name], i) => {
      const [x, y] = pick(band);
      const z = { id: znId(), zb: kind, name, area, x: x + .5, y: y + .5, f: 2, path: [], wait: 1.5 + i * .4, speed: speed * rnd(.95, 1.05), zt: 0, g: 'm', look: {}, side, band, guard: 1,
        next: () => znGuardGoal(z), stay: () => .15 };
      town.npcs.push(z); pts.push([area, z.x, z.y]);
    });
  }
}
// a guard chases living players who come within `band` tiles of its edge; otherwise it walks up and down that edge
function znGuardGoal(z) {
  const A = D.AREAS.find(r => r.id === z.area); let best = null, bd = 1e9;
  for (const o of online.values()) if (znAlive(o) && areaId(o) === z.area && znEdgeD(A, o.x, o.y, z.side) < ZN.guard.band) { const d = Math.hypot(o.x - z.x, o.y - z.y); if (d < bd) { bd = d; best = o; } }
  z.tgt = best;
  if (best) return znLead(z, best);
  const [x, y] = pick(z.band); return [x + .5, y + .5];
}
// where to run to: straight at the target when close, else where it will be (its speed × the time to get there), so zombies cut you off
function znLead(z, o) {
  const d = Math.hypot(o.x - z.x, o.y - z.y), v = o.zv;
  if (!v || d < 2.5 || z.lead === 0) return [o.x, o.y];
  const T = Math.min(2.5, d / Math.max(1, z.speed)) * (z.lead || 1);
  for (let k = 1; k >= 0.2; k -= .2) { const x = o.x + v[0] * T * k, y = o.y + v[1] * T * k; if (!D.blocked(x, y) && areaId({ x, y }) === z.area) return [x, y]; }
  return [o.x, o.y];
}
function znSpawn(t) {
  town.zn.wave++; const pts = [], last = t + ZN.waveEvery >= town.zn.end;
  const areas = new Map();
  for (const o of online.values()) if (znAlive(o)) { const id = areaId(o); if (D.AREAS.find(r => r.id === id)?.kind === 'map') (areas.get(id) || areas.set(id, []).get(id)).push(o); }
  if (ZR.guardsOn(town.zn.wave)) for (const area of areas.keys()) znGuards(area, pts);   // wave 1 = warm-up, no edge guards
  for (const [area, ps] of areas) {
    const n = ZR.waveN(town.zn.wave, ps.length), tiles = town.walkableIn(area);
    for (let i = 0; i < n && zombies().length < ZN.cap; i++) {
      let p = null;
      for (let k = 0; k < 30 && !p; k++) { const [x, y] = pick(tiles), d = Math.min(...ps.map(o => Math.hypot(o.x - x - .5, o.y - y - .5))); if (d > 11 && d < 26) p = [x + .5, y + .5]; }
      if (!p) { const [x, y] = pick(tiles); if (Math.min(...ps.map(o => Math.hypot(o.x - x - .5, o.y - y - .5))) > 6) p = [x + .5, y + .5]; }
      if (!p) continue;
      const r = Math.random(), kind = last && i < 2 ? 'brute' : r < ZR.runP(town.zn.wave) ? 'run' : r < .7 ? 'walk' : 'girl', K = ZN.kinds[kind];
      const z = { id: znId(), zb: kind, name: K.name, area, x: p[0], y: p[1], f: 2, path: [], wait: 1.2, speed: K.speed * rnd(.92, 1.08), zt: 0, g: 'm', look: {}, lead: i % 3 === 0 ? 0 : i % 3 === 1 ? 1 : .6,   // some chase, some cut you off
        next: () => znGoal(z), stay: () => .15 };
      town.npcs.push(z); pts.push([area, +p[0].toFixed(1), +p[1].toFixed(1)]);
    }
  }
  town.npcRosterDirty = true;
  if (pts.length) broadcast({ t: 'zspawn', p: pts, wave: town.zn.wave });
  for (const o of online.values()) if (znAlive(o)) toast(o, `🧟 ซอมบี้ระลอก ${town.zn.wave}${last ? ' (ระลอกสุดท้าย! ซอมบี้ยักษ์มาแล้ว)' : ''} โผล่มาแล้ว วิ่งหนีให้รอด!`, '🧟', false);
}
// the map is big: between waves zombies keep crawling out close to every survivor so nobody gets to rest,
// and the ones left far behind (no survivor within 32 tiles) sink back into the ground
function znTrickle(t) {
  if (!town.zn.wave || t < (town.zn.tr || 0)) return; town.zn.tr = t + 2500;
  const live = [...online.values()].filter(znAlive), pts = [], N = ZN.near;
  for (const z of zombies()) if (!z.guard && !live.some(o => areaId(o) === z.area && Math.hypot(o.x - z.x, o.y - z.y) < 32)) { town.npcs.splice(town.npcs.indexOf(z), 1); town.npcRosterDirty = true; }
  const want = ZR.nearWant(town.zn.wave);
  for (const o of live.sort(() => Math.random() - .5)) {
    const area = areaId(o); if (D.AREAS.find(r => r.id === area)?.kind !== 'map') continue;
    let n = zombies().filter(z => z.area === area && Math.hypot(o.x - z.x, o.y - z.y) < N.r).length;
    for (let k = 0; k < 2 && n < want && zombies().length < ZN.cap; k++) {
      let p = null;
      for (let j = 0; j < 40 && !p; j++) {
        const ang = rnd(0, 6.283), r = rnd(...ZR.SPAWN_R), x = Math.floor(o.x + Math.cos(ang) * r) + .5, y = Math.floor(o.y + Math.sin(ang) * r) + .5;
        if (!D.blocked(x, y) && D.TILES[Math.floor(y)]?.[Math.floor(x)] !== 'D' && D.areaAt(x, y)?.id === area && live.every(q => Math.hypot(q.x - x, q.y - y) > 7)) p = [x, y];
      }
      if (!p) break;
      const rr = Math.random(), kind = rr < ZR.runP(town.zn.wave, 1) ? 'run' : rr < .7 ? 'walk' : 'girl', K = ZN.kinds[kind];
      const z = { id: znId(), zb: kind, name: K.name, area, x: p[0], y: p[1], f: 2, path: [], wait: 1, speed: K.speed * rnd(.92, 1.08), zt: 0, g: 'm', look: {}, lead: Math.random() < .4 ? 0 : 1,
        next: () => znGoal(z), stay: () => .15 };
      town.npcs.push(z); pts.push([area, +p[0].toFixed(1), +p[1].toFixed(1)]); n++;
    }
  }
  if (pts.length) { town.npcRosterDirty = true; broadcast({ t: 'zspawn', p: pts, wave: town.zn.wave }); }
}
// who a zombie goes for: the nearest living player in its area, else it shuffles about
function znGoal(z) {
  let best = null, bd = 1e9;
  for (const o of online.values()) if (znAlive(o) && areaId(o) === z.area) { const d = Math.hypot(o.x - z.x, o.y - z.y); if (d < bd) { bd = d; best = o; } }
  z.tgt = best;
  if (best) return znLead(z, best);
  const [x, y] = pick(town.walkableIn(z.area)); return [x + .5, y + .5];
}
function znEnd(t) {
  const alive = [...town.zn.alive].map(id => online.get(id)).filter(Boolean);
  for (const a of alive) { sysMail(a, `📜 จดหมายผู้รอดชีวิต\n\nถึง ${a.name}\n\nคืนนี้เมืองของเราเผชิญกับฝูงซอมบี้ แต่คุณเอาตัวรอดมาได้จนฟ้าสาง! ความกล้าหาญและไหวพริบของคุณทำให้ทุกคนมีความหวัง\n\nทางเมืองขอมอบรางวัลผู้รอดชีวิตเป็นของขวัญ แล้วเจอกันใหม่คืนวันที่ 13 เดือนหน้า... ถ้ากล้า 🧟`, { ...ZN.prize }); stat(a, 'zsurvive'); joy(a, 10); }
  for (const z of zombies()) town.npcs.splice(town.npcs.indexOf(z), 1);
  town.npcRosterDirty = true;
  feed(alive.length ? `🌅 ฟ้าสางแล้ว ซอมบี้หายไปหมด · ผู้รอดชีวิต ${alive.length} คน: ${alive.slice(0, 8).map(a => a.name).join(', ')}${alive.length > 8 ? ' ...' : ''}` : '🌅 ฟ้าสางแล้ว ซอมบี้หายไปหมด · คืนนี้ไม่มีใครรอดเลย!');
  const was = town.zn; town.zn = null;
  for (const o of online.values()) { send(o, { t: 'zn', ph: 'end', won: was.alive.has(o.id) ? 1 : 0, n: alive.length, names: alive.map(a => a.name).slice(0, 30), ids: alive.map(a => a.id) }); }
}
// 🚫 zombie night + werewolf night switched off (user 21 Dec); admin ⚙️ can still start one to test
const NIGHTS_OFF = true;
function znTick() {
  const t = now(), sl = GN.slot(t), hm = GN.hhmm(sl.at);   // 🧟 once in every 6 hours, at a random time (server/ghostnight.js)
  if (!NIGHTS_OFF && !town.zn && town.znDone !== sl.key) {
    const w = sl.at - t, k = sl.key + (w <= 5 * 60e3 ? 'b' : 'a');
    if (w > 0 && w <= 30 * 60e3 && znAnnounced !== k) {
      if (!znAnnounced.startsWith(sl.key)) pushAll('🧟 ซอมบี้กำลังจะบุกเมือง!', `${hm} น. เข้าเกมมาเอาตัวรอด รอดจนจบรับ ${money(ZN.prize.money)} + 💎${ZN.prize.gems}`, 'zn');
      znAnnounced = k;
      feed(`🌕 คืนปล่อยผี! ซอมบี้จะบุกเมืองเวลา ${hm} น. เตรียมตัวให้พร้อม`);
      for (const o of online.values()) if (now() - (o.created || 0) > 10 * 60e3) toast(o, `🌕 ${hm} น. ซอมบี้จะบุกเมือง! อยู่นอกอาคารแล้วเอาตัวรอดให้ได้ รับรางวัลผู้รอดชีวิต`, '🧟');
    }
    if (w <= 0 && w > -30 * 60e3 && !evBusy('zn')) znStart(t);
  }
  if (!town.zn) return;
  if (town.zn.ph === 'warn' && t >= town.zn.t0) {
    town.zn.ph = 'on'; town.zn.end = t + (town.zn.test ? 150e3 : ZN.dur); town.zn.next = t;
    for (const o of online.values()) if (!hidden(o) && o.login && town.zn.joined?.has(o.id)) town.zn.alive.add(o.id);
    for (const o of online.values()) if (znAlive(o) && (D.areaAt(o.x, o.y)?.kind === 'room' || o.down)) znKill(o, 'in');
    znSendAll();
  }
  if (town.zn.ph !== 'on') return;
  if (!town.zn.alive.size && !town.zn.allDead) town.zn.allDead = t;
  if (t >= town.zn.end || town.zn.allDead && t - town.zn.allDead > 8000) return znEnd(t);
  if (t >= town.zn.next && t < town.zn.end - 25e3) { town.zn.next = t + (town.zn.test ? 40e3 : ZN.waveEvery); znSpawn(t); }
  if (t < town.zn.end - 15e3) znTrickle(t);
  for (const o of online.values()) if (znAlive(o) && (D.areaAt(o.x, o.y)?.kind === 'room' || o.down)) znKill(o, 'in');
  for (const o of online.values()) if (znAlive(o)) znEvict(o);
  for (const o of online.values()) if (znAlive(o)) {   // each survivor's running speed (smoothed), for zombies that head them off
    const p = o.zp, dt = p ? (t - p[2]) / 1000 : 0;
    if (p && dt > 0 && dt < 2 && areaId(o) === p[3]) { const vx = (o.x - p[0]) / dt, vy = (o.y - p[1]) / dt, ok = Math.hypot(vx, vy) < 12; o.zv = ok ? [((o.zv?.[0] || 0) + vx) / 2, ((o.zv?.[1] || 0) + vy) / 2] : null; }
    o.zp = [o.x, o.y, t, areaId(o)];
  }
  for (const z of zombies()) {
    if (z.wait > 0) continue;
    const tg = z.tgt;
    if (tg && znAlive(tg) && areaId(tg) === z.area && Math.hypot(tg.x - z.x, tg.y - z.y) < ZN.kinds[z.zb].r) { znKill(tg, 'bite'); z.wait = 1.5; z.path = []; continue; }
    if (t > z.zt) { z.zt = t + 700 + Math.random() * 300; z.path = []; }   // re-aim at a moving target
    else if (tg && Math.hypot(tg.x - z.x, tg.y - z.y) < 1.6) z.path = [[tg.x, tg.y]];
  }
  if (t % 5000 < 250) znSendAll();
}
setInterval(() => { try { if (online.size || town.zn) znTick(); } catch (e) { console.error('znTick', e); } }, 250).unref?.();
// ------------------------------------------------------------------ ☠️ ป่าพิษ glue (rules: server/toxic.js)
// Each visit rolls its own rocks/ore (a.tox, not saved). No PPE = health drains every second. Zombies (n.mz) wander near
// where they rose and only chase a player inside their range; get far enough away and they give up.
const TX = require('./toxic');
function txEnter(a) {
  if (a.ride) { a.ride = ''; a.mvb = moveCap(a); markMe(a); sendRoster(); }   // ⛏️ no vehicles in the mine
  const g = D.GATES.toxic_in; a.tox = { nodes: TX.roll(town.walkableIn('toxic').filter(([x, y]) => !require('./toxicplan').onTrail(x, y)), [[g.x, g.y]]) }; send(a, { t: 'tox', n: a.tox.nodes });
  toast(a, GR.level(a, 'ppe') ? '☠️ ป่าพิษ: ใส่ชุด PPE แล้ว ปลอดภัยจากอากาศพิษ · ระวังซอมบี้!' : '☠️ ไม่มีชุด PPE! อากาศพิษกินสุขภาพทุกวินาที รีบออกหรือไปซื้อที่ 🔨 โรงช่างคราฟ', '☠️', !!GR.level(a, 'ppe'));
}
const mzs = () => town.npcs.filter(n => n.mz);
function mzGoal(z) {
  const o = z.tgt; if (o) { const d = Math.hypot(z.x - o.x, z.y - o.y) || 1; return d < .7 ? null : [o.x + (z.x - o.x) / d * .6, o.y + (z.y - o.y) / d * .6]; }   // beside you, not on you
  const near = town.walkableIn('toxic').filter(([x, y]) => Math.hypot(x - z.home[0], y - z.home[1]) < 7); const [x, y] = pick(near.length ? near : town.walkableIn('toxic')); return [x + .5, y + .5];
}
let txSec = 0;
function txTick() {
  const t = now(), ins = [...online.values()].filter(o => areaId(o) === 'toxic' && !o.down);
  for (const o of online.values()) if (o.tox && areaId(o) !== 'toxic') { o.tox = null; send(o, { t: 'tox', n: null }); }
  for (const o of ins) if (!o.tox) txEnter(o);
  if (!ins.length) { if (mzs().length) { for (const z of mzs()) town.npcs.splice(town.npcs.indexOf(z), 1); town.npcRosterDirty = true; } return; }
  const C = TX.CFG, tiles = town.walkableIn('toxic');
  for (let k = mzs().length; k < C.zombies; k++) {   // keep the forest stocked, rising out of sight
    let p = null; for (let j = 0; j < 30 && !p; j++) { const [x, y] = pick(tiles); if (ins.every(o => Math.hypot(o.x - x, o.y - y) > 10)) p = [x + .5, y + .5]; }
    if (!p) break;
    const z = { id: znId(), zb: pick(['walk', 'girl', 'walk', 'brute']), mz: 1, name: 'ซอมบี้ป่าพิษ', area: 'toxic', x: p[0], y: p[1], home: p, f: 2, path: [], wait: 1, speed: rnd(1.3, 1.7), zt: 0, bt: 0, g: 'm', look: {},
      next: () => mzGoal(z), stay: () => z.tgt ? .1 : rnd(1.5, 4) };
    town.npcs.push(z); town.npcRosterDirty = true;
  }
  for (const z of mzs()) {
    let o = z.tgt;
    if (o && (o.down || !online.has(o.id) || areaId(o) !== 'toxic' || Math.hypot(o.x - z.x, o.y - z.y) > C.leash)) { z.tgt = o = null; z.path = []; z.wait = 1.2; }   // got away: it stops
    if (!o) { let bd = C.aggro; for (const q of ins) { const d = Math.hypot(q.x - z.x, q.y - z.y); if (d < bd) { bd = d; o = q; } } if (o) { z.tgt = o; z.path = []; z.wait = 0; } continue; }
    const d = Math.hypot(o.x - z.x, o.y - z.y);
    if (d < C.bite && t > z.bt) {
      z.bt = t + C.biteMs; const dmg = TX.bite(GR.bonus(GR.level(o, 'ppe')));
      o.health = Math.max(0, o.health - dmg); send(o, { t: 'tbite', d: dmg }); markMe(o);
      if (o.health <= 0) { knockOut(o); feed(`🧟 ${o.name} โดนซอมบี้ป่าพิษรุมจนหมดสติ`); }
    } else if (t > z.zt) { z.zt = t + 700; z.path = []; } else if (d < 1.6) z.path = d < .7 ? [] : [[o.x + (z.x - o.x) / d * .6, o.y + (z.y - o.y) / d * .6]];   // stop beside you, not on top of you (you could not see yourself)
  }
  if (t - txSec >= 1000) {   // the toxic air, once a second
    txSec = t;
    for (const o of ins) { const dr = TX.drain(GR.level(o, 'ppe')); if (!dr) continue; o.health = Math.max(0, o.health - dr); markMe(o); if (o.health <= 0) { knockOut(o); feed(`☠️ ${o.name} สูดอากาศพิษจนหมดสติ`); } }
  }
}
setInterval(() => { try { if (online.size) txTick(); } catch (e) { console.error('txTick', e); } }, 250).unref?.();

return {
  NIGHTS_OFF, specChanged, specCount, txEnter, znId, znIn, znLead, znSendAll, znStart, zombies,
};
};
