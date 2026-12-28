'use strict';
// 🚗 traffic + ambulance (part of game.js, split out 12 Dec: the server puts it back in place, see server/static.js)
// ---- traffic: cars and buses drive on the left (Thai roads) along fixed routes, turn at corners, keep their distance,
// take turns at crossings and stop for people. Cosmetic only: they never block anyone.
const ROUTES = [
  [[2.5, 32.5], [2.5, 14.5], [95.5, 14.5], [95.5, 77.5], [49.5, 77.5], [49.5, 40.6], [50.5, 40.6], [50.5, 76.5], [94.5, 76.5], [94.5, 15.5], [3.5, 15.5], [3.5, 31.5], [40.6, 31.5], [40.6, 32.5]],
  [[92.5, 32.5], [59.4, 32.5], [59.4, 31.5], [92.5, 31.5]],
  [[4.6, 48.5], [47.6, 48.5], [47.6, 49.5], [4.6, 49.5]],
];
// sprites per kind: side view (faces left, mirrored for right), front (coming toward you), back (driving away)
const VEH = {
  red:    { faceR: 1, side: 'v_red_side', front: 'v_red_front', back: 'v_red_back', len: 1.9, v: 3.2 },
  blue:   { faceR: 1, side: 'v_blue_side', front: ['car_blue', .45], back: 'v_blue_back', len: 1.9, v: 3.0 },
  taxi:   { faceR: 1, side: 'v_taxi_side', front: ['taxi', .41], back: 'v_taxi_back', len: 1.9, v: 3.4 },
  yellow: { faceR: 1, side: 'v_yellow_side', front: 'v_yellow_front', back: 'v_yellow_back', len: 1.9, v: 3.1 },
  police: { faceR: 1, side: 'v_police_side', front: 'v_police_front', back: 'v_police_back', len: 1.9, v: 3.3 },
  amb:    { faceR: 1, side: 'v_amb_side', front: 'v_amb_front', back: 'v_amb_back', len: 2.3, v: 6, deep: 1.2 },
  bus:    { faceR: 1, side: 'v_bus_side', front: 'v_bus_front', back: 'v_bus_back', len: 3.8, v: 2.4, deep: 1.7 },
};
const FLEET = [['bus', 'red', 'taxi', 'blue', 'yellow', 'police', 'red', 'taxi', 'bus', 'blue', 'yellow', 'taxi', 'red', 'blue'], ['taxi', 'red', 'blue'], ['yellow', 'red', 'blue']];
const NO_TRAFFIC = true;   // 🚗 NPC cars off the roads (user ask 13 Dec); taxis you call, ambulances and players' own rides still drive
let traffic = [], trafT = 0, taxiFx = null;   // taxiFx: the cab you called, driving up to you / away after the drop
const routeLen = r => r.reduce((t, a, i) => { const b = r[(i + 1) % r.length]; return t + Math.hypot(b[0] - a[0], b[1] - a[1]); }, 0);
function routePos(r, d) {                     // point and heading at distance d along a closed route
  const L = routeLen(r); d = ((d % L) + L) % L;
  for (let i = 0; i < r.length; i++) {
    const a = r[i], b = r[(i + 1) % r.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (d <= l) return { x: a[0] + (b[0] - a[0]) * d / l, y: a[1] + (b[1] - a[1]) * d / l, dx: Math.sign(b[0] - a[0]), dy: Math.sign(b[1] - a[1]) };
    d -= l;
  }
  return { x: r[0][0], y: r[0][1], dx: 1, dy: 0 };
}
// half of the car's size along each axis, from its heading
// corners and U-turns: only one car at a time inside a small zone around each turning point
const CORNERS = ROUTES.map(r => { let d = 0; return r.map((a, i) => { const p = r[(i + r.length - 1) % r.length]; d += i ? Math.hypot(a[0] - p[0], a[1] - p[1]) : 0; return { x: a[0], y: a[1], d }; }); });
const ZONE = 1.9;
// corners close to each other (the two lanes turning at the same junction) share one zone
const CLUSTER = (() => { const pts = CORNERS.flat(), id = new Map(); let n = 0;
  for (const p of pts) { const near = pts.find(q => id.has(q.x + ',' + q.y) && Math.hypot(q.x - p.x, q.y - p.y) < 2.6); id.set(p.x + ',' + p.y, near ? id.get(near.x + ',' + near.y) : n++); }
  const groups = {}; for (const [k, v] of id) (groups[v] = groups[v] || []).push(pts.find(q => q.x + ',' + q.y === k));
  return Object.fromEntries([...id].map(([k, v]) => [k, groups[v]])); })();   // one shared array per cluster
// o is behind me in my own lane (following me): it does not stop me from turning
const behind = (c, o) => o.r === c.r && ((c.d - o.d) % routeLen(c.r) + routeLen(c.r)) % routeLen(c.r) < 6;
function cornerAhead(c) {                    // the next turning point on my route, and how far away it is
  const L = routeLen(c.r), d = ((c.d % L) + L) % L; let best = null;
  for (const k of CORNERS[ROUTES.indexOf(c.r)]) { const ahead = ((k.d - d) % L + L) % L; if (!best || ahead < best.ahead) best = { ...k, ahead }; }
  return best;
}
// 📏 28 Dec: bigger next to a person; seen from the front they stay narrow, a lane is one tile wide. (only the picture: with longer cars the big loop jams, tried)
for (const k in VEH) { const V = VEH[k], bus = k === 'bus'; V.sx = bus ? 1.3 : 1.45; V.sy = bus ? 1.1 : 1.2; }
const halfX = c => c.dx ? VEH[c.k].len / 2 : .45, halfY = c => c.dx ? .4 : (VEH[c.k].deep || 1.1) / 2;
function stepTraffic() {
  const t = performance.now(), dt = Math.min(.1, (t - (trafT || t)) / 1000); trafT = t;
  if (!traffic.length) {
    let id = 0;
    ROUTES.forEach((r, ri) => { const L = routeLen(r), n = FLEET[ri].length; FLEET[ri].forEach((k, i) => { const c = { id: id++, k, r, d: L * i / n, v: 0 }; Object.assign(c, routePos(r, c.d)); traffic.push(c); }); });
  }
  const people = [...P.values()];
  for (const c of traffic) {
    const V = VEH[c.k], look = .55 + c.v * .35;
    // blocked if any car's box overlaps the stretch of road just ahead of mine (same lane, or crossing my path)
    const ax = c.x + c.dx * (halfX(c) + look / 2), ay = c.y + c.dy * (halfY(c) + look / 2);
    const bx = c.dx ? look / 2 : .42, by = c.dy ? look / 2 : .42;
    let blocker = null;
    for (const o of traffic) {
      if (o === c) continue;
      if (Math.abs(o.x - ax) < bx + halfX(o) && Math.abs(o.y - ay) < by + halfY(o)) { blocker = o; break; }
    }
    // wait before a corner while another car is turning there (or still inside the turn)
    if (!blocker) {
      const k = cornerAhead(c), near = k.ahead < halfX(c) + ZONE + .3;
      if (near && c.holds !== k.x + ',' + k.y) {
        const zone = CLUSTER[k.x + ',' + k.y];
        const busy = traffic.find(o => o !== c && !behind(c, o) && (o.holds && CLUSTER[o.holds] === zone || o.waitZone !== zone && zone.some(q => Math.hypot(o.x - q.x, o.y - q.y) < ZONE + Math.max(halfX(o), halfY(o)))));
        if (busy) { blocker = busy; c.waitZone = zone; } else { c.holds = k.x + ',' + k.y; c.waitZone = null; }
      }
      if (!near && c.holds && k.ahead > halfX(c) + ZONE + 1) c.holds = null;
    }
    if (!blocker) for (const o of ambs) if (Math.abs(o.x - ax) < bx + halfX(o) && Math.abs(o.y - ay) < by + halfY(o)) { blocker = o; break; }
    if (!blocker) for (const p of people) if (Math.abs(p.rx - ax) < bx + .3 && Math.abs(p.ry - ay) < by + .3) { blocker = p; break; }
    // two cars waiting on each other at a crossing: the lower id goes first
    c.blockedBy = blocker; c.wait = blocker ? (c.wait || 0) + dt : 0;
    const want = blocker ? 0 : V.v * (c.dx && c.dy ? .5 : 1);
    c.v += Math.max(-9 * dt, Math.min(2.4 * dt, want - c.v));      // gentle speed-up, firm braking
    if (c.v > 0) { c.d += c.v * dt; Object.assign(c, routePos(c.r, c.d)); }
  }
}
// ---- ambulance: drives along the roads to where someone collapsed, parks over them, then drives off toward the hospital
let ambs = [];
const DRIVE = '=,ckps';
function ambStart(m) {
  const src = P.get(m.id); if (!src || !G) return;
  const A = G.areas.find(a => a.id === m.area); if (!A) return;
  const W = G.map.w, inA = (x, y) => x >= A.x && y >= A.y && x < A.x + A.w && y < A.y + A.h, key = (x, y) => y * W + x;
  // 1) from the spot, over anything walkable, to the nearest road
  const sx = Math.floor(m.x), sy = Math.floor(m.y), road = '=';
  const prev = new Map([[key(sx, sy), -1]]), q = [[sx, sy]]; let entry = null;
  for (let i = 0; i < q.length && i < 8000; i++) {
    const [x, y] = q[i]; if (tileAt(x, y) === road) { entry = [x, y]; break; }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy, k = key(nx, ny); if (!prev.has(k) && inA(nx, ny) && (!blockedAt(nx + .5, ny + .5) || DRIVE.includes(tileAt(nx, ny)))) { prev.set(k, key(x, y)); q.push([nx, ny]); } }
  }
  if (!entry) return;
  const tail = []; for (let k = key(entry[0], entry[1]); k !== -1; k = prev.get(k)) tail.push([k % W + .5, Math.floor(k / W) + .5]);   // entry → spot
  // 2) along the road, from a point ~30 tiles away (toward the hospital in town) to the entry
  const p2 = new Map([[key(entry[0], entry[1]), [-1, 0]]]), q2 = [entry]; let far = entry, best = -1;
  const hosp = G.map.buildings.find(b => b.id === 'hospital'), hx = hosp ? hosp.x + hosp.w / 2 : entry[0], hy = hosp ? hosp.y + hosp.h + 2 : entry[1];
  for (let i = 0; i < q2.length; i++) {
    const [x, y] = q2[i], dep = p2.get(key(x, y))[1];
    const score = Math.min(dep, 30) * 10 - (A.id === 'town' ? Math.hypot(x - hx, y - hy) : 0);
    if (dep <= 30 && score > best) { best = score; far = [x, y]; }
    if (dep >= 30) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy, k = key(nx, ny); if (!p2.has(k) && inA(nx, ny) && tileAt(nx, ny) === road) { p2.set(k, [key(x, y), dep + 1]); q2.push([nx, ny]); } }
  }
  const head = []; for (let k = key(far[0], far[1]); k !== -1; k = p2.get(k)[0]) head.push([k % W + .5, Math.floor(k / W) + .5]);   // far → entry
  const path = head.concat(tail.slice(1).reverse()); path[path.length - 1] = [m.x, m.y + .3];
  const body = { ...src, id: 'down' + m.id, x: m.x, y: m.y, rx: m.x, ry: m.y, pose: 'hosp', bubble: null, emo: null, ox: 0, oy: 0 };
  ambs = ambs.filter(a => a.body.id !== body.id);
  ambs.push({ k: 'amb', path, d: 0, v: 0, phase: 'in', t: 0, body, area: m.area, x: path[0][0], y: path[0][1], dx: 0, dy: 0 });
}
function pathPos(path, d) {
  for (let i = 0; i < path.length - 1; i++) { const a = path[i], b = path[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d <= l) return { x: a[0] + (b[0] - a[0]) * d / l, y: a[1] + (b[1] - a[1]) * d / l, dx: Math.sign(b[0] - a[0]), dy: b[0] === a[0] ? Math.sign(b[1] - a[1]) : 0, end: false }; d -= l; }
  const z = path[path.length - 1]; return { x: z[0], y: z[1], end: true };
}
function stepAmbs(dt) {
  for (const a of ambs) {
    if (a.phase === 'stop') { a.t += dt; if (a.t > .7) a.body.gone = true; if (a.t > 2.6) { a.phase = 'out'; a.path = a.path.slice().reverse(); a.d = 0; a.v = 0; } continue; }
    // emergency vehicle: only waits for a car that is not itself waiting for the ambulance
    const ax = a.x + a.dx * 1.6, ay = a.y + a.dy * 1.2;
    const car = traffic.find(o => o.blockedBy !== a && Math.abs(o.x - ax) < .5 + halfX(o) && Math.abs(o.y - ay) < .5 + halfY(o));
    const want = car ? 0 : a.phase === 'in' && pathPos(a.path, a.d + 3).end ? 2.5 : VEH.amb.v;   // slow down to park
    a.v += Math.max(-12 * dt, Math.min(4 * dt, want - a.v));
    a.d += a.v * dt; const p = pathPos(a.path, a.d);
    a.x = p.x; a.y = p.y; if (!p.end) { a.dx = p.dx; a.dy = p.dy; }
    if (p.end) { if (a.phase === 'in') { a.phase = 'stop'; a.t = 0; } else a.done = true; }
  }
  ambs = ambs.filter(a => !a.done);
}
function carSprite(c) {
  const V = VEH[c.k];
  if (c.dx) return [V.side, V.sx, V.faceR ? c.dx < 0 : c.dx > 0];
  const f = c.dy > 0 ? V.front : V.back;
  return Array.isArray(f) ? [f[0], f[1] * V.sy, false] : [f, V.sy, false];
}
function drawCar(c, X, Y) {
  const [name, sc, flip] = carSprite(c), s = atlas && atlasImg && atlas.sprites[name]; if (!s) return;
  const w = s[2] / atlas.tile * TS * sc, h = s[3] / atlas.tile * TS * sc;
  const cx = Math.round(c.x * TS + X), by = Math.round((c.y + halfY(c) * (c.dx ? 1.1 : .9)) * TS + Y);
  softShadow(cx, by - TS * .12, w * .56, Math.min(h * .5, TS * .34), .45);   // the car sits on the road
  ctx.save(); ctx.translate(cx, by); if (flip) ctx.scale(-1, 1);
  aDraw(name, s, Math.round(-w / 2), Math.round(-h), Math.round(w), Math.round(h)); ctx.restore();
}
function drawSirens(X, Y) {
  if (!ambs.length) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const on = Math.floor(performance.now() / 220) % 2;
  for (const a of ambs) { if (a.area !== drawArea?.id) continue; const px = a.x * TS + X, py = (a.y - .9) * TS + Y, g = ctx.createRadialGradient(px, py, 0, px, py, TS * 1.1);
    g.addColorStop(0, on ? 'rgba(255,40,40,.75)' : 'rgba(60,110,255,.75)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(px - TS * 1.1, py - TS * 1.1, TS * 2.2, TS * 2.2); }
  ctx.restore();
}
// the props that glow, picked out once per props list (scanning every prop 3× per frame with a regex cost phones time at night)
let LP = { src: null, n: -1 };
function lightProps() {
  const ps = G.props || []; if (LP.src === ps && LP.n === ps.length) return;
  LP = { src: ps, n: ps.length, lamp: ps.filter(p => /^(lamp|o_lamp|o_lantern)/.test(p.s)), flo: ps.filter(p => p.s === 'w_krathong' || p.s === 'w_lantern'), big: ps.filter(p => p.s === 'd_lighthouse' || p.s === 'o_fountain' || p.neon) };
}
// Each occupied home dims over 12 game minutes around its own bedtime.
function windowLight(hour, seed) {
  const h = hour < 5 ? hour + 24 : hour;
  if (h >= 5 && h < 5.2) return (h - 5) * 5;
  return clamp((22 + seed * 4 - h) * 5, 0, 1);
}
function drawLights(X, Y, dark, wind = 0) {
  const still = FX_LOW || ECO || townMotion.matches;
  lightProps();
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const glow = (px, py, r, rgb, a) => { if (px < -200 || py < -200 || px > VW + 200 || py > VH + 200) return; glowAt(glowImg(rgb, r), px, py, a); };
  // 🌧️ wet street: each light leaves a long wobbling streak on the wet ground; 🌫️ fog: a wide soft halo round each lamp
  const rainy = wd?.ev?.id === 'rain', wetFx = rainy && !FX_LOW, fogFx = FX_LOW ? 0 : (rainy ? .22 : 0), fogI = fogFx && glowImg('210,220,255', TS * 3.6);
  const wetRefl = (px, py, rgb, a) => { if (a > .02) glowAt(glowImg(rgb, TS * .55, TS * 2.1, [[0, 1], [.5, .35], [1, 0]]), px, py, a); };
  // shop doors spill warm light onto the street while they are open
  for (const b of G.map.buildings) if (b.st && !b.renov && b.house === undefined && isOpen(b.id)) { const px = (b.x + b.w / 2) * TS + X, py = (b.y + b.h) * TS + Y; glow(px, py, TS * 2.2, '255,190,110', dark * .75); if (wetFx && px > -100 && px < VW + 100 && py > -100 && py < VH + 200) wetRefl(px, py + TS * 1.6, '255,190,110', dark * .35); }
  // homes with someone living in them have lit windows
  const hn = hourNow();
  for (const b of G.map.buildings) if (b.house !== undefined && wd?.houses?.[b.house]?.[0]) {
    const light = windowLight(hn, hash(b.x, b.y));
    if (light) glow((b.x + b.w / 2) * TS + X, (b.y + b.h - 1.2) * TS + Y, TS * 1.6, '255,210,130', dark * .6 * light);
  }
  // cars: headlights ahead, red tail lights behind
  if (drawArea?.id === 'town') for (const c of traffic) { const px = c.x * TS + X, py = c.y * TS + Y, fx = c.dx * (halfX(c) + .9), fy = c.dy * (halfY(c) + .9); glow(px + fx * TS, py + fy * TS, TS * 1.5, '255,245,200', dark * .85); glow(px - c.dx * halfX(c) * TS, py - c.dy * halfY(c) * TS, TS * .7, '255,50,30', dark * .55); }
  const lampI = glowImg('255,236,170', TS * 2.6, TS * 2.6, [[0, 1], [.18, .85 / 1.2, '255,208,120'], [1, 0, '255,184,92']]), poolI = glowImg('255,200,120', TS * 1.7, TS * 1.7 * .55), tn = performance.now();
  for (const p of LP.lamp) {
    const px = p.x * TS + X, py = (p.y - (p.s === 'o_lantern' ? 1.45 : p.s === 'o_lampball' ? 2.7 : 2.55)) * TS + Y; if (px < -200 || py < -200 || px > VW + 200 || py > VH + 200) continue;
    const fl = still ? 1 : 1 + Math.sin(tn / 170 + p.x * 3.1 + p.y) * .05 + Math.sin(tn / 61 + p.x) * .025;   // a lamp breathes a little (brighter/dimmer)
    glowAt(lampI, px, py, dark * .8 * fl);   // (was 1.2: big bright halos washed the night town out, 10 Dec)
    glowAt(poolI, px, py + TS * 1.5, dark * .38);   // the pool of light on the ground
    if (wetFx) wetRefl(px + (still ? 0 : Math.sin(tn / 260 + p.x) * TS * .04), py + TS * 2.2, '255,214,140', dark * .55 * (still ? .8 : .8 + Math.sin(tn / 330 + p.y * 2.3) * .2));
    if (fogFx) glowAt(fogI, px, py, dark * fogFx * .55);
  }
  for (const p of LP.flo) if (!(p.until && Date.now() + clockOff >= p.until)) glow(p.x * TS + X, (p.y - .5) * TS + Y, TS * 1.1, '255,190,90', dark * (still ? .9 : .8 + Math.sin(tn / 140 + p.x) * .12));   // candles on the lake
  for (const p of LP.big) {   // the lighthouse lamp turns slowly, the fountains are lit, neon signs buzz pink
    const px = p.x * TS + X, py = (p.y - (p.z || 0) - (p.neon ? .5 : 5.2)) * TS + Y;
    if (p.neon) { glow(px, py, TS * 1.6, '255,90,200', dark * (still ? .8 : .7 + Math.sin(tn / 90) * .1)); if (wetFx) wetRefl(px, py + TS * 2.4, '255,90,200', dark * .5); }
    else if (p.s === 'o_fountain') glow(px, p.y * TS + Y - TS * 1.1 * (p.sc || 1), TS * 2 * (p.sc || 1), '150,205,255', dark * .55);   // lit from in the water
    else glow(px, py, TS * (2.4 + (still ? 0 : Math.sin(tn / 900) * .8)), '255,240,180', dark * 1.1);
  }
  if (drawArea?.id === 'town') {
    // string lights over the town square: bulbs on sagging wires, warm white / pink / blue / green
    const sway = still ? 0 : (.025 + .09 * wind) * Math.sin(tn / 850) - .10 * wind;
    const cols = ['255,236,170', '255,150,200', '150,200,255', '170,255,170'], bI = cols.map(c => glowImg(c, TS * .2));   // small, crisp bulbs (big soft ones read as a blurry haze)
    for (const [x0, y0, x1, y1] of [[42.5, 24.5, 57.5, 24.5], [42.5, 35.7, 57.5, 35.7]]) {   // (the two crossing strings that made an X over the square: removed, user 18 Dec)
      const margin = 50 + TS * .22;
      if (Math.max(x0, x1) * TS + X < -margin || Math.min(x0, x1) * TS + X > VW + margin ||
          (y1 - 1.3) * TS + Y < -margin || (y0 - 2.2) * TS + Y > VH + margin) continue;
      const n = Math.round(Math.hypot(x1 - x0, y1 - y0) / .8);
      for (let i = 0; i <= n; i++) {
        const t = i / n, sag = Math.sin(Math.PI * t);
        const px = (x0 + (x1 - x0) * t + sway * sag) * TS + X;
        const py = (y0 + (y1 - y0) * t - 2.2 + sag * .9) * TS + Y;
        if (px > -50 && py > -50 && px < VW + 50 && py < VH + 50) { glowAt(bI[i % 4], px, py, dark * (still ? .8 : .65 + Math.sin(tn / 400 + i) * .12)); ctx.fillStyle = `rgba(${cols[i % 4]},${Math.min(1, dark * 1.2)})`; ctx.fillRect(px - 1.5, py - 1.5, 3, 3); } }
    }
    parkLights(dark, tn, still, X, Y); nyLights(X, Y, dark, tn, still);
    // fireflies drift over the east park and round the lake
    if (!still) { const fI = glowImg('200,255,120', TS * .22);
      for (const [zx, zy, zw, zh, zs] of [[56, 34, 36, 22, 1], [6, 56, 40, 24, 2]]) for (let i = 0; i < 28; i++) {
        const h = Math.sin(i * 12.9898 + zs * 78.233) * 43758.5453, r = h - Math.floor(h), r2 = (h * 7.13) - Math.floor(h * 7.13);
        const fx = zx + r * zw + Math.sin(tn / 2300 + i) * 1.2, fy = zy + r2 * zh + Math.cos(tn / 1900 + i * 1.7) * .9, a = Math.max(0, Math.sin(tn / 650 + i * 2.3));
        const px = fx * TS + X, py = fy * TS + Y; if (a > .05 && px > -20 && py > -20 && px < VW + 20 && py < VH + 20) glowAt(fI, px, py, dark * a);
      } }
  }
  ctx.restore();
}

