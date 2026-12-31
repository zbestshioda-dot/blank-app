'use strict';
/* 🏠 the pets that live in the house (30 Dec, user ask): they walk about on the ground floor by the clock like the family (fmFloor / fmAt in family.js), so everybody in the house sees them at the same spot; at night they lie still.
   Those with a 4th value 1 are out in the garden instead (31 Dec, user ask): the same walk on the ground around the house (hpYard), beds and gate left free.
   A tap = a hop and a heart. Who lives there = houses[i][20] = [[id, bond level, name]] (server/town_picker.js); chosen in the pet window (petview.js).
   (part of game.js: the server puts this file back at its `//#part homepets.js` line) Test tools/homepets.test.js */
const HPT = { r: '', act: [], t: 0, yw: null, yk: '', yf: null };
const hpKeep = { ydoor: 2.2, ygate: 3 };   // tiles left free around the door and the gate
function hpYard(A, h) {   // where a pet can stand in the yard: the open ground of the middle columns, one connected piece, the same shape as fmFloor so that fmAt can walk on it
  if (HPT.yw === roomWalls && HPT.yid === A.id) return HPT.yf; HPT.yw = roomWalls; HPT.yid = A.id;
  const key = A.id + JSON.stringify([h[9], h[2], h[7]]); if (HPT.yk === key) return HPT.yf; HPT.yk = key;
  const W = 30, H = A.h - (A.fy || 0) - 2, x0 = yX(A), y0 = yY(A), at = i => [x0 + i % W + .5, y0 + (i / W | 0) + .62], ok = new Uint8Array(W * H), seen = new Uint8Array(W * H), soil = new Set(); let best = [];
  for (const f of roomFurniture) if (f[4]?.tile) soil.add(Math.floor(f[1]) + ',' + (Math.round(f[2]) - 1));
  for (let i = 0; i < W * H; i++) ok[i] = blockedAt(...at(i)) ? 0 : 1;
  for (let i = 0; i < W * H; i++) if (ok[i] && !seen[i]) { const q = [i]; seen[i] = 1; for (let k = 0; k < q.length; k++) for (const d of [1, -1, W, -W]) { const j = q[k] + d; if (ok[j] && !seen[j] && (Math.abs(d) > 1 || (j / W | 0) === (q[k] / W | 0))) { seen[j] = 1; q.push(j); } } if (q.length > best.length) best = q; }
  const go = best.filter(i => { const [x, y] = at(i); return !soil.has(Math.floor(x) + ',' + Math.floor(y)) && Object.entries(hpKeep).every(([k, d]) => { const s = STN(k + A.house); return !s || Math.hypot(x - s.x, y - s.y) > d; }); }).sort((a, b) => a - b);
  return HPT.yf = { W, ok, at, go, ways: new Map() };
}
function hpStep() {
  const m = P.get(myId), r = m && areaOf(m.x, m.y), yd = !!r?.yard, h = wd?.houses?.[r?.house], L = (yd || r?.rk === 'house' && (r.floor || 1) === 1) && h?.[20]?.filter(p => !!p[3] === yd); if (!L?.length) { HPT.act = []; return HPT.act; }
  const F = yd ? hpYard(r, h) : fmFloor(r); if (!F.go.length) return HPT.act = []; const t = fmNow(), now = performance.now(), dt = Math.min(.1, (now - HPT.t) / 1000), night = hourNow() >= 22 || hourNow() < 6; HPT.t = now;
  HPT.act = L.map(([id, plv, pn], i) => {
    let q = HPT.r === r.id && HPT.act.find(o => o.id === id); const w = fmAt(F, r.house * 17 + 40 + i, night ? Math.floor(t / 36e5) * 36e5 : t, (yd ? 21000 : 11000) + i % 4 * 1700, 1.5);
    if (!q) q = { id, home: 1, x: w.x, y: w.y, view: 'down', flip: false, phase: 0, moving: false, hop: 0, big: 1, hopDur: 420, idleAt: now + 1500 + i * 600 };
    q.plv = plv; q.pn = pn; q.z = night; const dx = w.x - q.x, dy = w.y - q.y, d = Math.hypot(dx, dy), st = Math.min(d, (yd ? 4 : 2.6) * dt);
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
function hpTap(wx, wy) { const q = HPT.act.find(o => Math.hypot(o.x - wx, o.y - .35 - wy) < .6), m = P.get(myId); if (!q || areaOf(m.x, m.y)?.id !== HPT.r) return false; petPlay(q, true); return true; }
