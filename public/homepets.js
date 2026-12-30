'use strict';
/* 🏠 the pets that live in the house (30 Dec, user ask): they walk about on the ground floor by the clock like the family (fmFloor / fmAt in family.js), so everybody in the house sees them at the same spot; at night they lie still.
   A tap = a hop and a heart. Who lives there = houses[i][20] = [[id, bond level, name]] (server/town_picker.js); chosen in the pet window (petview.js).
   (part of game.js: the server puts this file back at its `//#part homepets.js` line) Test tools/homepets.test.js */
const HPT = { r: '', act: [], t: 0 };
function hpStep() {
  const m = P.get(myId), r = m && roomOf(m.x, m.y), L = r?.rk === 'house' && (r.floor || 1) === 1 && wd?.houses?.[r.house]?.[20]; if (!L?.length) { HPT.act = []; return HPT.act; }
  const F = fmFloor(r); if (!F.go.length) return HPT.act = []; const t = fmNow(), now = performance.now(), dt = Math.min(.1, (now - HPT.t) / 1000), night = hourNow() >= 22 || hourNow() < 6; HPT.t = now;
  HPT.act = L.map(([id, plv, pn], i) => {
    let q = HPT.r === r.id && HPT.act.find(o => o.id === id); const w = fmAt(F, r.house * 17 + 40 + i, night ? Math.floor(t / 36e5) * 36e5 : t, 11000 + i % 4 * 1700, 1.5);
    if (!q) q = { id, home: 1, x: w.x, y: w.y, view: 'down', flip: false, phase: 0, moving: false, hop: 0, big: 1, hopDur: 420, idleAt: now + 1500 + i * 600 };
    q.plv = plv; q.pn = pn; q.z = night; const dx = w.x - q.x, dy = w.y - q.y, d = Math.hypot(dx, dy), st = Math.min(d, 2.6 * dt);
    if (d > 3) { q.x = w.x; q.y = w.y; } else if (st > .0005) { q.x += dx / d * st; q.y += dy / d * st; }
    q.moving = d > .02 && st > .0005;
    if (q.moving) { q.phase += st * 2; if (Math.abs(dx) > Math.abs(dy)) { q.view = 'side'; q.flip = dx < 0; } else q.view = dy < 0 ? 'up' : 'down'; q.idleAt = now + 2500 + i * 300; }
    else { q.phase = 0; q.view = 'down'; if (!night && now > q.idleAt) { q.idleAt = now + 3000 + Math.random() * 5000; petPlay(q, false); q.big = .6 + Math.random() * .4; } }
    return q;
  });
  HPT.r = r.id; return HPT.act;
}
function hpEnts(ents, vis) {
  for (const q of hpStep()) if (vis(q.x, q.y, 3)) { ents.push([q.y + .3, 6, q]); if (q.z) ents.push([q.y + .31, 41, { draw(X, Y, t) { const n = Math.floor((t || performance.now()) / 900 + q.x) % 3; if (n) sign('z', q.x * TS + X + TS * .4, q.y * TS + Y - TS * (.75 + .12 * n), { size: TS * .2, bg: 'rgba(0,0,0,0)', color: '#fff' }); } }]); }
}
function hpTap(wx, wy) { const q = HPT.act.find(o => Math.hypot(o.x - wx, o.y - .35 - wy) < .6), m = P.get(myId); if (!q || roomOf(m.x, m.y)?.id !== HPT.r) return false; petPlay(q, true); return true; }
