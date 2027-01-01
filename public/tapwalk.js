'use strict';
// 👆 tap-to-walk path finding (part of game.js, split out 12 Dec: the server puts it back in place, see server/static.js)
// ---- tap-to-walk: breadth-first path over free tiles of the current area, followed by the movement loop
let autoPath = null, autoNav = false, autoT = 0;
// walking by itself to a place picked on the map: one hop at a time (room exit → gate → door → place), using the doors on the way
function autoGuide(m) {
  const tg = nextHop(m, guide); if (!tg) { autoNav = false; return; }
  const d = Math.hypot(tg.x - m.x, tg.y - m.y), t = performance.now();
  if (tg.final) { if (d < 1.2) { autoNav = false; autoPath = null; const A0 = areaOf(m.x, m.y), dr = G.stations.find(s => s.type === 'door' && s.area === A0?.id && Math.hypot(s.x - tg.x, s.y - tg.y) < .6); if (dr) send({ t: 'enter', st: dr.id }); return; } }
  else if (d < 1.1 && t > autoT) {                          // at a way point: go through it
    autoT = t + 1600; autoPath = null;
    const A = areaOf(m.x, m.y);
    if (A?.kind === 'room') return tg.st ? doAct(tg.st, 'go') : send({ t: 'exit' });
    const gt = G.stations.find(s => s.type === 'gate' && s.area === A?.id && Math.hypot(s.x - tg.x, s.y - tg.y) < .2);
    if (gt) return doAct(gt.id, 'go');
    const door = G.stations.find(s => s.type === 'door' && s.area === A?.id && Math.hypot(s.x - m.x, s.y - m.y) < s.r + .6);
    if (door) return send({ t: 'enter', st: door.id });
    return;
  }
  if (t < autoT) return;
  if (!autoPath || Math.hypot(autoPath.tx - tg.x, autoPath.ty - tg.y) > .5) { walkTo(tg.x, tg.y); if (!autoPath) { autoNav = false; if (!(tg.final && d < 2)) toast(rideWet(m, myRide(m)) ? 'รถเข้าไปไม่ถึง ลงรถแล้วเดินต่อนะ' : 'เดินไปเองไม่ได้ ลองเดินเองตามลูกศร', '📍', false); } }
}
// 🐄 the closed ranch gate: the way is planned through it, and it is opened when you get there
const gateShut = (x, y) => { const R = G.ranch; return !!R && y === R.y1 && x >= R.gate[0] && x <= R.gate[1] && !ranchOpen(); };
// 🚗 how near water a ride may come: its whole body stays off lakes, the sea and fish ponds. One rule for the driver (mainloop.js) and for the way planned here (bug 26 Dec: a car was led along the lake's edge and got stuck). null = on foot or flying
const rideWet = (m, rv) => { const wr = rv && !rv.fly ? (rv.kind === 'car' ? .85 : .55) : 0; if (!wr) return null; const ponds = (G.props || []).filter(p => p.s === 'pond');
  return (x, y) => [[-wr, 0], [wr, 0], [0, -.25], [0, .3]].some(([ox, oy]) => tileAt(Math.floor(x + ox), Math.floor(y + oy)) === 'w') || ponds.some(p => Math.abs(p.x - x) < 1.1 + wr * .5 && Math.abs(p.y - .45 - y) < .75); };
const myRide = m => me.ride && !roomOf(m.x, m.y) && !me.pose ? G.shop.vehicles[me.ride] : null;
// who = the townsperson you are walking up to (walkToTalk)
function walkTo(wx, wy, who) {
  const m = P.get(myId), A = areaOf(m.x, m.y); if (!A || me.down) return;
  const W = G.map.w, free = (x, y) => x >= A.x && y >= A.y && x < A.x + A.w && y < A.y + A.h && (!blockedAt(x + .5, y + .5) || A.id === 'town' && gateShut(x, y));
  const wet = rideWet(m, myRide(m)), at = (x, y) => !wet || !wet(x + .5, y + .5) ? .5 : [.04, .96].find(o => !wet(x + o, y + .5) && !blockedAt(x + o, y + .5)), dry = (x, y) => at(x, y) !== undefined, over = (x, y, X, Y) => { if (!wet) return true; const a = x + at(x, y), b = X + at(X, Y); for (let i = 1; i < 5; i++) { const px = a + (b - a) * i / 5, py = y + .5 + (Y - y) * i / 5; if (wet(px, py) || blockedAt(px, py)) return false; } return true; };   // (a ride fits on a pier only along its middle)
  const sx = Math.floor(m.x), sy = Math.floor(m.y), gx = Math.floor(wx), gy = Math.floor(wy);
  const prev = new Map([[sy * W + sx, -1]]), q = [[sx, sy]];
  let best = sy * W + sx, bd = Math.hypot(sx - gx, sy - gy);
  for (let qi = 0; qi < q.length && qi < 6000; qi++) {
    const [x, y] = q[qi]; const dd = Math.hypot(x - gx, y - gy); if (dd < bd) { bd = dd; best = y * W + x; } if (!dd) break;
    for (const [ex, ey] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + ex, ny = y + ey, k = ny * W + nx; if (!prev.has(k) && free(nx, ny) && !postHit(x + .5 + ex / 2, y + .5 + ey / 2) && (!dry(x, y) || dry(nx, ny) && over(x, y, nx, ny))) { prev.set(k, y * W + x); q.push([nx, ny]); } }
  }
  const path = []; for (let k = best; k !== -1; k = prev.get(k)) { const x = k % W, y = Math.floor(k / W); path.push([x + (at(x, y) ?? .5), y + .5]); }
  path.reverse(); path.shift();
  // the last step goes to the exact spot you tapped when it is walkable
  if (bd === 0 && !blockedAt(wx, wy) && !wet?.(wx, wy)) path.push([wx, wy]);
  if (!path.length) return;
  if (who == null || autoPath?.who !== who) FX.ring(wx, wy, '#ffc94d', 450, .5);
  autoPath = { pts: path, goal: path[path.length - 1], stuck: 0, tries: 0, tx: wx, ty: wy, who, reT: performance.now() + 600 };
}
// 👣 a townsperson tapped from afar: walk up to them, then talk. (The window used to open from across the street, where a talk brings no friendship and a present is refused · bug 23 Dec)
// 🥡 the rider's own customer: my order for this person, if any (an admin may do every job, so ask job(), never me.career)
const custJob = o => job('rider') && (me?.jobs || []).find(j => j.mine && j.npc && o.id === -(2000 + j.id)) || null;
function walkToTalk(o) {
  const m = P.get(myId); if (!m) return;
  if (Math.hypot(o.x - m.x, o.y - m.y) <= (custJob(o) ? 2.2 : 3.2) || me.cast || me.pass || me.pose) return talkToTown(o);
  autoNav = false; autoPath = null; walkTo(o.x, o.y + .9, o.id); send({ t: 'npchold', id: o.id });   // (they wait when you are near enough to call them)
  if (!autoPath) toast(`เดินเข้าไปใกล้ ${o.name} ก่อน`, '💬', false);
}
// on the way to someone: true = there (or they are gone), stop walking. They move too: the way is planned again when they have gone on
function whoStep(ap, m) {
  const o = P.get(ap.who), d = o ? Math.hypot(o.x - m.x, o.y - m.y) : 99, end = !ap.pts.length;
  if (!o || areaOf(o.x, o.y)?.id !== areaOf(m.x, m.y)?.id) { autoPath = null; return true; }
  if (d < 1.9 || end && d <= 3.2) { autoPath = null; talkToTown(o); return true; }
  if (performance.now() > ap.reT && (end || Math.hypot(o.x - ap.tx, o.y + .9 - ap.ty) > 1)) { const n = (ap.far || 0) + end; autoPath = null; if (n < 4) { walkTo(o.x, o.y + .9, ap.who); if (autoPath) autoPath.far = n; } if (!autoPath) toast(`เดินเข้าไปใกล้ ${o.name} ก่อน`, '💬', false); if (d < 6) send({ t: 'npchold', id: o.id }); return true; }
  return false;
}
// returns the direction to walk this frame (or null), and steers around anything that blocks the way
function autoStep(m, dt) {
  const ap = autoPath; if (!ap) return null;
  // how far we move this frame: a fast car passes a waypoint in one frame, so "reached" must be at least one step
  // (it used to be .12 tiles: the car overshot, turned back, overshot again — the shaking while driving home)
  const rv = myRide(m), wet0 = rideWet(m, rv), wet = wet0 && !wet0(m.x, m.y) ? wet0 : null, step = G.speed * (me.speedBase || me.speed || 1) * (rv ? rv.speed : running ? G.run.mul : 1) * dt;
  while (ap.pts.length && Math.hypot(ap.pts[0][0] - m.x, ap.pts[0][1] - m.y) < Math.max(.12, step * 1.1)) ap.pts.shift();
  // cut corners: head straight for a later waypoint when the way there is clear (smooth lines instead of tile zig-zags)
  const clear = (x1, y1) => { const L = Math.hypot(x1 - m.x, y1 - m.y), n = Math.ceil(L / .2); for (let i = 1; i <= n; i++) { const x = m.x + (x1 - m.x) * i / n, y = m.y + (y1 - m.y) * i / n; if (wet?.(x, y) || blockedAt(x, y) || blockedAt(x + .3, y) || blockedAt(x - .3, y) || blockedAt(x, y + .3) || blockedAt(x, y - .3)) return false; } return true; };
  for (let k = 0; k < 3 && ap.pts.length > 1 && clear(ap.pts[1][0], ap.pts[1][1]); k++) ap.pts.shift();
  if (ap.who != null && whoStep(ap, m)) return null;
  if (!ap.pts.length) { if (ap.who == null) autoPath = null; return null; }
  if (ap.pts.slice(0, 2).some(p => gateShut(Math.floor(p[0]), Math.floor(p[1])))) { const s = STN('rgate'); if (s && Math.hypot(s.x - m.x, s.y - m.y) < s.r) { if (performance.now() > (ap.gateT || 0)) { ap.gateT = performance.now() + 1000; send({ t: 'act', st: s.id, a: 'use', open: 1 }); } ap.stuck = 0; return [0, 0]; } }
  const [tx, ty] = ap.pts[0]; let dx = tx - m.x, dy = ty - m.y; const l = Math.hypot(dx, dy);
  dx /= l; dy /= l;
  if (ap.stuck > .35) {                 // not getting anywhere: turn aside, then plan the route again
    if (++ap.tries > 4) { autoPath = null; toast('ไปต่อไม่ได้ มีอะไรขวางทางอยู่', '🚧', false); return null; }
    ap.stuck = 0; const side = ap.tries % 2 ? 1 : -1; [dx, dy] = [-dy * side, dx * side]; ap.sideT = .25; ap.side = [dx, dy];
    const g = [ap.tx, ap.ty]; setTimeout(() => { if (autoPath === ap) { walkTo(g[0], g[1], ap.who); if (autoPath) autoPath.tries = ap.tries; } }, 260);
  }
  if (ap.sideT > 0) { ap.sideT -= dt; [dx, dy] = ap.side; }
  return [dx, dy];
}
// talk to the nearest person (player or townsfolk) within a few steps
function nearestPerson(r = 3) {
  const m = P.get(myId); if (!m) return null; const here = areaOf(m.x, m.y)?.id;
  let best = null, bd = r;
  for (const p of P.values()) {
    if (!inMyDim(p) || p.id === myId || p.np && !me?.admin || p.zb || p.hg || areaOf(p.x, p.y)?.id !== here) continue;
    const d = Math.hypot(p.x - m.x, p.y - m.y); if (d < bd) { bd = d; best = p; }
  }
  return best;
}
// 💬 the big button talks to a townsperson standing right next to you (no need to tap them), unless a place is closer
const TT = { p: null };
function talkTarget() {
  const m = P.get(myId); if (!m || me?.cast || me?.pass || driving() || swimming() || placing || picking) return null;
  const here = areaOf(m.x, m.y)?.id; let best = null, bd = 2.3;
  for (const p of P.values()) {
    if (!p.npc || p.crowd || p.zb || p.hg || p.id === myId || areaOf(p.x, p.y)?.id !== here) continue;
    const d = Math.hypot(p.x - m.x, p.y - m.y); if (d < bd) { bd = d; best = p; }
  }
  if (!best || near && !(near.type === 'pier' && bd <= 1.3 || near.type === 'seat' && (bd <= 1.5 || bd < Math.hypot(near.x - m.x, near.y - m.y)))) return null;   // a counter, door, bed or job in reach always wins (it stole the button in shops and the hospital); by the water only someone right beside you
  return best;
}
function talk() {
  if (!G || !me) return;
  FX.play('click');
  // whoever is closest wins: a player or townsperson standing next to you comes before the staff behind the desk
  const p = nearestPerson(3.5), m = P.get(myId), sf = near && STAFF_AT[near.id];
  const pd = p ? Math.hypot(p.x - m.x, p.y - m.y) : 1e9, sd = sf ? Math.hypot(sf.x - m.x, sf.y - m.y) : 1e9;
  if (p && pd <= sd + .4) return p.npc && !p.bot ? talkToTown(p) : openPanel({ kind: 'player', pid: p.id });
  if (sf) return onAction();
  toast('ไม่มีใครอยู่ใกล้ๆ เดินเข้าไปใกล้คนที่อยากคุยก่อน', '💬', false);
}

