'use strict';
// 🚶 the passers-by (1 Jan, user: people walking about who live like in The Sims, so the town feels alive): no name, nobody to press, never counted or listed as a player (roster: npc 1, cw 1).
// Each has needs and a trait (sims.js) and decides where to go: a bite, a bench, the park, the pier, the shops, work, or over to somebody for a chat. Walking itself = npcTick in town_view.js.
const D = require('./data'), S = require('./sims');
const EAT = ['restaurant', 'bakery', 'cstore', 'cstore3'], SHOP = ['fashion', 'furnshop', 'barber', 'pet1', 'pet2', 'flower', 'toolshop', 'dealer', 'arcade'], WORK = ['office', 'bank', 'hospital', 'school'], RIDE = ['carousel', 'ferris', 'coaster'], PIER = ['pier_l1', 'pier_l2', 'pier_s1', 'pier_s2'];
const ROUND = 8;   // how many should be round each player in town (about half of them on a phone screen)
const FITS = ['', '', '', 'office', 'chef', 'teacher'];   // mostly their own clothes: few picture sheets for phones to load
module.exports = ({ npcs, ST, ROOM, PUBLIC_DOORS, SPEED, online, areaId, buildingOpen, dirty, dist, faceTo, hourNow, inArena, isAdmin, now, pick, randLook, rnd, say, standNear, walkableIn }) => {
  const TALK = ['💬', '😄', '🎵', '☕', '🍜'];
  let seq = 0, nextAt = now() + 3000, last = now();
  const bots = () => npcs.filter(n => n.bot), near = (area, p, r) => [...online.values()].some(o => areaId(o) === area && dist(o, p) < r);
  const at = (st, d, dy = .8) => { const s = ST[st], p = s && standNear(s.area, s.x, s.y + dy); return p && { d, st, area: s.area, x: p[0], y: p[1] }; };
  const inside = (L, d) => { const o = PUBLIC_DOORS.filter(s => L.includes(s.bld) && buildingOpen(s.bld)), r = o.length && ROOM[pick(lean(o)).to], w = r && walkableIn(r.id); if (!w?.length) return null; const [x, y] = pick(w); return { d, area: r.id, x: x + .5, y: y + .5 }; };
  const free = id => ![...online.values()].some(o => o.seat === id) && !bots().some(o => o.bot.seat === id);
  const riders = k => [...online.values(), ...bots()].filter(o => o.fun?.k === k);
  const lean = (L, p = pick([...online.values()].filter(o => areaId(o) === 'town'))) => p && Math.random() < .75 && L.length > 3 ? [...L].sort((a, b) => dist(a, p) - dist(b, p)).slice(0, Math.ceil(L.length / 4)) : L;   // mostly round the people who are there to see them
  // a stroll that ends a few steps from a player (within about a phone screen and a half), or anywhere in town
  const by = (o, x, y) => Math.abs(x - o.x) < 8 && Math.abs(y - o.y) < 11;
  function stroll(o) {
    const T = walkableIn('town'); let g = pick(T);
    if (o) for (let i = 0; i < 600; i++) { const q = pick(T); if (by(o, q[0], q[1]) && Math.abs(q[0] - o.x) + Math.abs(q[1] - o.y) > 3) { g = q; break; } }
    return { d: 'walk', area: 'town', x: g[0] + .5, y: g[1] + .5 };
  }
  // a player in town with hardly anybody round them (those on their way there count too)
  const quiet = n => [...online.values()].filter(o => areaId(o) === 'town' && bots().filter(b => b !== n && (b.area === 'town' && !b.bot.to && by(o, b.x, b.y) || b.bot.to?.area === 'town' && by(o, b.bot.to.x, b.bot.to.y))).length < ROUND).sort((a, b) => dist(a, n) - dist(b, n))[0];
  // where each wish can be met; null = not now
  const PLACE = {
    eat: () => inside(EAT, 'eat'), shop: () => inside(SHOP, 'shop'), work: () => hourNow() >= 8 && hourNow() < 18 ? inside(WORK, 'work') : null,
    sit: n => { const L = D.STATIONS.filter(s => s.type === 'seat' && s.area === 'town' && free(s.id)).sort((a, b) => dist(a, n) - dist(b, n)).slice(0, 12); return L.length ? at(pick(L).id, 'sit', .6) : null; },
    ride: () => { const k = pick(RIDE), s = at('ride_' + k, 'ride', 1.2); return s && riders(k).length < D.RIDES[k].cap - 2 ? { ...s, k } : null; },   // (two places stay free for players)
    fish: () => at(pick(PIER), 'fish'),
    chat: n => { const L = npcs.filter(o => o !== n && (o.bot || o.folk) && !o.away && !o.inside && !o.pose && !o.goingIn && o.area === n.area && !(o.hold > now()) && !(o.bot?.doing) && o.fid !== 'choei' && dist(o, n) < 22); if (!L.length) return null;
      const o = L.sort((a, b) => dist(a, n) - dist(b, n))[Math.floor(Math.random() * Math.min(3, L.length))], p = standNear(o.area, o.x + (n.x < o.x ? -1 : 1), o.y); if (!p) return null;
      o.hold = now() + Math.min(20, dist(n, o) * 1.6 / n.speed + 1) * 1000; return { d: 'chat', area: o.area, x: p[0], y: p[1], who: o }; },   // the other one has seen them coming and waits
    walk: n => stroll(quiet(n) || Math.random() < .5 && pick([...online.values()].filter(o => areaId(o) === 'town'))),
  };
  function plan(n) {
    const b = n.bot, can = Object.keys(S.DO);
    if (Math.random() < .7) { const o = quiet(n); if (o) return stroll(o); }   // the street round a player comes first
    while (can.length) {
      const k = S.choose(b.s, can), p = PLACE[k](n); if (!p) { can.splice(can.indexOf(k), 1); continue; }
      b.s.last = k; if (S.DO[k][2] && k !== 'chat') say(n, S.DO[k][2]); return p;
    }
  }
  function up(n) {   // off the bench or the ride
    const b = n.bot; if (!n.pose) return; n.pose = null; n.fun = null; b.seat = null; if (b.back) { n.x = b.back[0]; n.y = b.back[1]; } dirty();
  }
  function next(n) {
    const b = n.bot; up(n); if (b.fc) { b.fc = 0; dirty(); } b.doing = '';
    if (inArena(n.x, n.y)) { const s = ST.ride_bumper; if (s) { n.x = s.x; n.y = s.y; dirty(); } }
    const s = b.to ||= plan(n); if (!s) return null;
    if (n.area === s.area) return [s.x, s.y];
    if (n.inside) { n.leaving = true; return [n.inside.room.exit.x, n.inside.room.exit.y]; }
    const d = PUBLIC_DOORS.find(d => d.to === s.area && buildingOpen(d.bld)); if (!d) { b.to = null; return null; }   // shut meanwhile
    n.goingIn = d; return [d.x, d.y];
  }
  function stay(n) {   // got there: do it until they have had enough
    const b = n.bot, s = b.to; if (!s || n.area !== s.area || Math.hypot(n.x - s.x, n.y - s.y) > 1) return .4;
    b.to = null; const t = S.secs(b.s, s.d);
    if (s.d === 'chat') {
      const o = s.who; if (!npcs.includes(o) || o.away || o.area !== n.area || dist(o, n) > 2.6) return 1;
      const T = Math.min(t, 12); faceTo(n, o); faceTo(o, n); n.hold = o.hold = now() + T * 1000; b.doing = 'chat'; if (o.bot) { o.bot.doing = 'chat'; o.bot.talk = n.hold; }
      say(n, '👋'); [[2.5, o], [5, n], [7.5, o]].forEach(([w, q]) => w < T && setTimeout(() => npcs.includes(q) && q.hold > now() && say(q, pick(TALK)), w * 1000).unref?.());
      return .5;
    }
    if (s.d === 'sit' || s.d === 'ride') {
      const st = ST[s.st]; if (s.d === 'sit' ? !free(s.st) : riders(s.k).length >= D.RIDES[s.k].cap) return rnd(1, 3);   // taken meanwhile: think again
      b.back = [n.x, n.y]; n.x = st.x; n.y = st.y;
      if (s.k) { const used = new Set(riders(s.k).map(o => o.fun.slot)); let slot = 0; while (used.has(slot)) slot++; n.pose = 'fun'; n.fun = { k: s.k, slot }; } else { n.pose = 'seat'; b.seat = s.st; }
      dirty();
    }
    if (s.d === 'fish') { b.fc = 1; dirty(); }
    b.doing = s.d; return t;
  }
  function add() {
    const L = PUBLIC_DOORS.filter(d => buildingOpen(d.bld) && !near('town', d, 16)), d = L.length && pick(lean(L)), p = d && standNear('town', d.x, d.y + .8); if (!p) return;   // out of a door nobody is looking at
    const n = { id: -(500 + seq++ % 400), bot: { s: S.fresh(), to: null, doing: '', fc: 0, fit: pick(FITS) }, name: '', c: 'none', area: 'town', x: p[0], y: p[1], f: 6, path: [], wait: rnd(.5, 2), g: Math.random() < .5 ? 'f' : 'm', look: randLook(), speed: SPEED * rnd(.55, .8), pickedAt: 0 };
    n.next = () => next(n); n.stay = () => stay(n); npcs.push(n); dirty();
  }
  function botTick(t) {
    const dt = Math.min(2, (t - last) / 1000); last = t; const all = bots();
    for (const n of all) {
      const b = n.bot; S.tick(b.s, dt, b.doing); if (b.talk && t > b.talk) { b.talk = 0; if (b.doing === 'chat') b.doing = ''; }
      if (b.seat && [...online.values()].some(o => o.seat === b.seat)) n.wait = 0;   // a player sits down here: up and on
    }
    if (t < nextAt) return;
    const w = S.want([...online.values()].filter(o => !isAdmin(o) && !o.ai).length, hourNow()); nextAt = t + (all.length < w - 6 ? rnd(.5, 1.5) : all.length < w ? rnd(1.5, 4) : rnd(20, 50)) * 1000;
    if (all.length < w) return add();
    const L = all.filter(n => !(n.hold > t) && !near(n.area, n, 18)); if (L.length && (all.length > w || Math.random() < .3)) { npcs.splice(npcs.indexOf(pick(L)), 1); dirty(); }   // home; never while somebody is looking
  }
  const botPub = n => ({ id: n.id, npc: 1, cw: 1, name: '', c: 'none', lv: 1, dz: [], pose: n.pose || null, fn: n.fun ? `${n.fun.k}:${n.fun.slot}` : '', fc: n.bot.fc, g: n.g, lk: n.look, of: n.bot.fit, title: '', x: n.x, y: n.y, f: n.f });
  return { bots, botTick, botPub };
};
