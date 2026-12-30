'use strict';
// ☠️ the toxic forest and its zombies: what runs in town. Rules = server/toxic.js (how it is joined: server/cmd.js `join`)
const D = require('./data'), GR = require('./gear');
module.exports = town => {
const {
  areaId, feed, knockOut, markMe, moveCap, now, online, pick, rnd, send, toast,
} = town;
let znSeq = 0;
function znId() { let id; do id = -(9000 + (znSeq++ % 900)); while (town.npcs.some(n => n.id === id)); return id; }   // ids recycle (cap < 900), never two at once
// ------------------------------------------------------------------ ☠️ ป่าพิษ glue (rules: server/toxic.js)
// Each visit rolls its own rocks/ore (a.tox, not saved). No PPE = health drains every second. Zombies (n.mz) wander near
// where they rose and only chase a player inside their range; get far enough away and they give up.
const TX = require('./toxic');
function txEnter(a) {
  if (a.ride) { a.ride = ''; a.mvb = moveCap(a); markMe(a); town.sendRoster(); }   // ⛏️ no vehicles in the mine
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
  txEnter, znId,
};
};
