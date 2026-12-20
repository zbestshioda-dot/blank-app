'use strict';
// 🎨 drawing the world (part of game.js, split out 12 Dec: the server puts it back in place, see server/static.js)
// ------------------------------------------------------------------ drawing
const hash = (x, y) => { let h = x * 374761393 + y * 668265263; h = (h ^ (h >> 13)) * 1274126177; return ((h ^ (h >> 16)) >>> 0) / 4294967296; };
// 📏 renderer profiler (tools/play.js --bench): off unless a bench turns it on. pfm('x') charges the time since the last
// mark to 'x'; with PF.flush the canvas is read back first, so the drawing really happens inside the step it belongs to.
const NOFX = true;   // 🚫 turn back on = false (fog/sky/lights/rain/smoke/clouds/shafts/glows)
const townMotion = matchMedia('(prefers-reduced-motion: reduce)');
const PF = { on: false, flush: true, t: {}, n: 0, last: 0 };
const pfm = k => { if (!PF.on) return; if (PF.flush) mainCtx.getImageData(0, 0, 1, 1); const n = performance.now(); PF.t[k] = (PF.t[k] || 0) + n - PF.last; PF.last = n; };
// A small tiled doorstep within the existing entrance marker. No extra light pass.
function townStep(x, y, night, wet) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(TS, TS);
  ctx.fillStyle = wet ? '#536e80' : '#94644a';
  ctx.fillRect(-.54, -.22, 1.08, .41);
  ctx.fillStyle = wet ? '#b6d4dc' : '#f2cea0';
  for (let i = -1; i <= 1; i++) ctx.fillRect(.35 * i - .16, -.18, .32, .29);
  if (night > .1) {
    ctx.globalAlpha *= Math.min(1, night * 2);
    ctx.fillStyle = '#ffba49';
    ctx.fillRect(-.5, -.18, 1, .1);
  }
  if (wet) {
    ctx.fillStyle = '#e5faff';
    ctx.fillRect(-.39, .04, .19, .04);
    ctx.fillRect(.06, -.03, .32, .04);
  }
  ctx.restore();
}
// Blend twilight into the existing night tint without another full-screen pass.
function townTint(dark, hour) {
  const warmth = Math.max(0, 1 - dark / .48);
  const r = 8 + Math.round((hour < 12 ? 174 : 240) * warmth);
  const g = 12 + Math.round((hour < 12 ? 144 : 112) * warmth);
  const b = 48 + Math.round((hour < 12 ? 152 : 46) * warmth);
  return `rgba(${r},${g},${b},${(dark * .8).toFixed(3)})`;
}
function draw(t) {
  if (PF.on) { PF.n++; if (PF.flush) mainCtx.getImageData(0, 0, 1, 1); PF.last = performance.now(); }
  // snap the camera to whole device pixels so the map does not shimmer against the player while walking
  const c = camera(), X = Math.round(-c.x * DPR) / DPR, Y = Math.round(-c.y * DPR) / DPR;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "medium";   // (medium = mipmaps, no bicubic: high cost every sprite every frame, 13 Dec) smooth scaling: pixel art at 1.3–1.7x looked blocky
  ctx.fillStyle = '#07090c'; ctx.fillRect(0, 0, VW, VH);
  const meP = P.get(myId), A = meP ? areaOf(meP.x, meP.y) : null, myRoom = A && A.kind === 'room' ? A : null;
  let x0 = Math.max(0, Math.floor(c.x / TS)), y0 = Math.max(0, Math.floor(c.y / TS));
  let x1 = Math.min(G.map.w - 1, Math.ceil((c.x + VW) / TS)), y1 = Math.min(G.map.h - 1, Math.ceil((c.y + VH) / TS));
  if (A) { x0 = Math.max(x0, A.x); y0 = Math.max(y0, A.y); x1 = Math.min(x1, A.x + A.w - 1); y1 = Math.min(y1, A.y + A.h - 1); }
  // only things inside the area you are in are drawn: inside a building you never see the street
  const inside = (x, y) => !A || (x >= A.x && x <= A.x + A.w && y >= A.y && y <= A.y + A.h + .5);
  const tm = t / 1000;
  // outdoors the land and sea carry on past the edge of the map (the edge column repeats), so the view never ends in black
  drawArea = A;
  if (A && !myRoom) {
    const vx0 = Math.floor(c.x / TS) - 1, vy0 = Math.floor(c.y / TS) - 1, vx1 = Math.ceil((c.x + VW) / TS), vy1 = Math.ceil((c.y + VH) / TS);
    for (let ty = vy0; ty <= vy1; ty++) for (let tx = vx0; tx <= vx1; tx++) {
      if (tx >= A.x && tx < A.x + A.w && ty >= A.y && ty < A.y + A.h) continue;
      const cx = clamp(tx, A.x + 1, A.x + A.w - 2), cy = clamp(ty, A.y + 1, A.y + A.h - 2);
      const ch = G.map.tiles[cy][cx];
      if (ch === 'w' || !atlasImg) drawTile(ch === 'w' ? 'w' : ch === 's' ? 's' : '.', tx, ty, tx * TS + X, ty * TS + Y, tm);   // (land past the edge is baked into the ground pieces: drawn live it cost a weak phone most of its frame at the map's edge)
    }
  }
  if (A && !myRoom && atlasImg) {
    const k = TS + '|' + DPR + '|' + ECO + '|' + DPR_LOW; if (k !== gKey) { gKey = k; clearGroundCache(); }
    gSun = sunKey(A); gBuilt = 0;
    waterLayer(A, x0, y0, x1, y1, X, Y, tm);
    const vx0 = Math.floor(c.x / TS), vy0 = Math.floor(c.y / TS), vx1 = Math.ceil((c.x + VW) / TS), vy1 = Math.ceil((c.y + VH) / TS);   // the whole view: pieces past the map's edge carry its land on
    // Town and temple: use the snapped camera for the last visible chunk. groundAhead preloads the next one.
    const trimGround = A.id === 'temple' || A.id === 'town';
    const cx0 = Math.floor(Math.min(x0, vx0) / GCH), cy0 = Math.floor(Math.min(y0, vy0) / GCH);
    const cx1 = trimGround ? Math.ceil((VW - X) / (GCH * TS)) - 1 : Math.floor(Math.max(x1, vx1) / GCH);
    const cy1 = trimGround ? Math.ceil((VH - Y) / (GCH * TS)) - 1 : Math.floor(Math.max(y1, vy1) / GCH);
    for (let cy = cy0; cy <= cy1; cy++) for (let cx = cx0; cx <= cx1; cx++) ctx.drawImage(groundChunk(A, cx, cy), cx * GCH * TS + X, cy * GCH * TS + Y, GCH * TS, GCH * TS);
    groundAhead(A, cx0, cy0, cx1, cy1);   // 🏃 bake the next pieces before they scroll in (walking fast hitched baking 3-4 at once)
  } else {
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) drawTile(G.map.tiles[ty][tx], tx, ty, tx * TS + X, ty * TS + Y, tm);
    if (!myRoom) for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) drawEdges(tx, ty, tx * TS + X, ty * TS + Y);
  }
  if (myRoom) for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) if ('io'.includes(G.map.tiles[ty][tx])) for (let d = 0; d < 4; d++) if (tileAt(tx + SIDES[d][0], ty + SIDES[d][1]) === '#') edgeDraw('curbShadow', d, tx * TS + X, ty * TS + Y);
  if (A?.id === 'town' && pitchOnScreen(G.football.pitch, X, Y)) drawPitch(X, Y);
  pfm('ground');
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const night = nightLevel(), doorCols = [];
  for (const s of G.stations) {
    if (!inside(s.x, s.y)) continue;
    const px = s.x * TS + X, py = s.y * TS + Y;
    if (px < -80 || py < -80 || px > VW + 80 || py > VH + 80) continue;
    if (s.type === 'gplot') { drawPlot(s, px, py, t); continue; }
    const isNear = near && near.id === s.id;
    if (s.type === 'door' || s.type === 'exit' || s.type === 'staff' || STAFF_AT[s.id] || s.type === 'square' || s.type === 'pshop' || s.type === 'gate' && !/^ygate/.test(s.id)) {   // 🚪 (and 🗣️ spots to talk to a townsperson, map gates, the town hall) a way in: a soft red glow, always on (brighter when you stand in it) so you can see where to go in
      if (s.renov) continue;
      if (s.type === 'door' && s.house === undefined && !isOpen(s.bld)) { ctx.strokeStyle = 'rgba(150,150,160,.75)'; ctx.lineWidth = 2; ctx.setLineDash([5, 4]); ctx.beginPath(); ctx.ellipse(px, py, TS * .62, TS * .3, 0, 0, 7); ctx.stroke(); ctx.setLineDash([]); continue; }   // closed for the night: a grey ring, so the door can still be found
      if (!ECO && !FX_LOW && A?.id === 'town' && s.type === 'door' && s.house === undefined) townStep(px, py, night, wd?.ev?.id === 'rain');
      const a = (isNear ? 1 : .7) + Math.sin(t / 380) * .15, rx = TS * .62, ry = TS * .3, hh = TS * (isNear ? 1.9 : 1.5);   // GTA-style marker: a glowing pink-red light column on a bright ring
      doorCols.push([s.y + 2, 7, { k: 'dcol', x: s.x, y: s.y, a, hh }]);   // the column is sorted with buildings/people so a wall can't hide it
      doorRing(px, py, rx, ry, a, t); continue;
    }
    if (isNear) { ctx.fillStyle = 'rgba(255,201,77,.35)'; ctx.strokeStyle = '#ffc94d'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(px, py, TS * .85, TS * .4, 0, 0, 7); ctx.fill(); ctx.stroke(); }
  }
  if (near?.type === 'umb' || near?.type === 'som') { const u = near.npc, px = (u.rx ?? u.x) * TS + X, py = (u.ry ?? u.y) * TS + Y, pr = 1 + Math.sin(t / 220) * .06; ctx.strokeStyle = '#ffc94d'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(px, py + TS * .05, TS * .75 * pr, TS * .38 * pr, 0, 0, 7); ctx.stroke(); }
  if (near?.type === 'deliver') { const px = near.x * TS + X, py = near.y * TS + Y; ctx.strokeStyle = '#ffc94d'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(px, py + TS * .2, TS * .9, TS * .45, 0, 0, 7); ctx.stroke(); }
  if (me?.gang?.id) for (const h of HQS) if (h.id === me.gang.id && h.area === A?.id) {   // 🏴 my gang's HQ door: the same glowing marker + light column as a shop door
    const x = h.tx + 3, y = h.ty + 3.4, px = x * TS + X, py = y * TS + Y, on = near?.type === 'ghqdoor', a = (on ? 1 : .7) + Math.sin(t / 380) * .15;
    doorCols.push([y + 2, 7, { k: 'dcol', x, y, a, hh: TS * (on ? 1.9 : 1.5) }]); doorRing(px, py, TS * .62, TS * .3, a, t);
  }
  const ents = doorCols;
  const vis = (x, y, r = 8) => inside(x, y) && x * TS + X > -r * TS && x * TS + X < VW + r * TS && y * TS + Y > -2 * TS && y * TS + Y < VH + r * TS;
  for (const b of G.map.buildings) if (vis(b.x + b.w / 2, b.y + b.h)) ents.push([b.y + b.h, 0, b]);
  for (const p of G.props) if (vis(p.x, p.y, 4) && !(p.until && Date.now() + clockOff >= p.until) && !projHides(p)) !hqHides(p.x, p.y - .3) && ents.push([GROUND_PROP.test(p.s) ? -1e9 : p.sy ?? p.y, 1, p]);
  if (PROJ?.done?.length && PART.m && (A?.id === 'town')) for (const d of PROJ.done) { const L = G.projPlace?.[d.id]; if (!L || !vis(L.cx, L.by - 3, 10) || !projArt(d.id)) continue;   // 🏗️ what the town built
    if (d.id === 'bridge13') { ents.push([L.by - 3.2, 31, { id: d.id, part: 'deck', L }]); ents.push([L.by - .7, 31, { id: d.id, part: 'rail', L }]); }
    else ents.push([L.by, 31, { id: d.id, L }]); }
  if (A?.id === 'town') {
    window._trImg ||= { win: Object.assign(new Image(), { src: 'assets/props/win_moto.webp?v=2' }), bus: Object.assign(new Image(), { src: 'assets/props/bus_stop.webp?v=2' }) };
    eerBus(ents, vis);   // 🌙 eerie.js: Friday the 13th, 03:17
    for (const s of G.stations) if (s.type === 'transit' && vis(s.x, s.y, 6)) ents.push([s.y - .1, 41, { draw(X, Y) {
      const im = window._trImg[s.kind === 'win' ? 'win' : 'bus'];
      if (im && im.complete && im.naturalWidth) { const w = TS * (s.kind === 'win' ? 3.35 : 3.5), h = w * im.naturalHeight / im.naturalWidth; ctx.drawImage(im, s.x * TS + X - w / 2, s.y * TS + Y - h + TS * .22, w, h); }
    } }]);
    for (const st of wd?.stalls || []) if (vis(st.x, st.y, 4)) ents.push([st.y - .15, 41, { draw(X, Y) {
      const cx = st.x * TS + X, cy = st.y * TS + Y, w = TS * 2.1, h = TS * 1.45;
      const pal = { gold: ['#e6a817', '#fff2b2', '#8c5a00', '#3a2200'], sakura: ['#e87ca8', '#ffe0ee', '#9c3460', '#5a1632'], neon: ['#2b1854', '#3ef2ff', '#7b3eff', '#120826'] }[st.th] || ['#d95c2b', '#fff1d6', '#7a3b18', '#4a2510'];
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.beginPath(); ctx.ellipse(cx, cy + TS * .28, w * .48, TS * .16, 0, 0, 7); ctx.fill();
      ctx.fillStyle = pal[2]; ctx.fillRect(cx - w * .44, cy - h * .65, TS * .12, h * .85); ctx.fillRect(cx + w * .32, cy - h * .65, TS * .12, h * .85);
      ctx.fillStyle = pal[3]; ctx.beginPath(); ctx.roundRect(cx - w * .46, cy - TS * .18, w * .92, TS * .44, 4); ctx.fill();
      ctx.fillStyle = pal[1]; ctx.fillRect(cx - w * .42, cy - TS * .14, w * .84, TS * .12);
      for (let i = 0; i < 6; i++) { ctx.fillStyle = i % 2 ? pal[1] : pal[0]; ctx.fillRect(cx - w * .5 + i * (w / 6), cy - h * .85, w / 6 + .5, TS * .42); }
      ctx.strokeStyle = pal[2]; ctx.lineWidth = 1.5; ctx.strokeRect(cx - w * .5, cy - h * .85, w, TS * .42);
      ctx.font = `700 ${Math.max(10, Math.round(TS * .28))}px Kodchasan,sans-serif`; ctx.textAlign = 'center';
      const lbl = `🏮 ${st.sign} (${st.c})`; const tw = Math.min(TS * 3.6, ctx.measureText(lbl).width + 12);
      ctx.fillStyle = st.th === 'neon' ? 'rgba(18,10,40,.92)' : 'rgba(52,30,14,.88)'; ctx.beginPath(); ctx.roundRect(cx - tw / 2, cy - h * 1.28, tw, TS * .44, 6); ctx.fill();
      ctx.strokeStyle = pal[1]; ctx.lineWidth = 1; ctx.stroke();
      ctx.fillStyle = st.th === 'neon' ? '#8bfaff' : '#fff6df'; ctx.fillText(lbl, cx, cy - h * 1.0, tw - 8);
      ctx.restore();
    } }]);
  }
  if (A?.id === 'town') { xtraEnts(ents, vis); cuEnts(ents, vis); }
  if (TOX && A?.id === 'toxic') for (const n of TOX) if ((n.hp > 0 || n.k === 'tree') && vis(n.x, n.y, 3)) ents.push([n.y + .3, 77, n]);
  if (Date.now() + clockOff < (G.xmasEnd || 0) && vis(XMAS_DEER.x, XMAS_DEER.y, 3)) ents.push([XMAS_DEER.y + .3, 6, XMAS_DEER]);   // 🎄 the showcase reindeer pulling the sleigh   // manholes, puddles, grass tufts lie flat
  for (const tr of G.trees) if (vis(tr[0] + .5, tr[1] + 1, 4) && !hqHides(tr[0] + .5, tr[1] + .5)) ents.push([tr[1] + .95, 2, tr]);
  for (const h of HQS) if (h.area === A?.id && vis(h.tx + 3, h.ty + 3, 8)) ents.push([h.ty + 3, 14, { fx: 'ghq', h }]);
  if (HQP && A?.id) ents.push([-1e9 + 1, 14, { fx: 'hqzone' }]);
  for (const f of roomFurniture) if (vis(f[1], f[2], 4)) ents.push([/rug|carpet|welcome|f_mat|ad_mat|ad_neon|br_stage|^~|^y_soil/.test(f[0]) ? -1e9 : f[2], 3, f]);   // rugs and mats lie on the floor: always under people
  if (A?.id === 'town') for (const s of G.stations) if (s.type === 'ride' && vis(s.cx, rideBottom(s), 10)) ents.push([s.k === 'pool' || s.k === 'bumper' ? -1e8 : rideBottom(s), 8, s]);
  if (A?.id === 'temple' || A?.id === 'town') crowdEnts(A, ents, vis);
  if (A?.id === 'town' && vis(AREA.park.x + 20, AREA.park.y + 14, 26)) crowdEnts(AREA.park, ents, vis);   // the park's visitors, only while it is near the view
  if (A?.id === 'town' && vis(G.football.pitch.x + 9, G.football.pitch.y + 5, 22)) fbEnts(ents, vis);
  if ((A?.id === 'town' || A?.id === 'temple') && lkOnC()) lkEnts(A, ents, vis);
  if (A?.id === 'temple' && G.fair?.on) fairEnts(ents, vis);
  if (A?.id === 'temple') utEnts(A, ents, vis);
  if (A?.id === 'town') { const c = STN('ride_carousel'); if (c && vis(c.cx, rideBottom(c), 12) && RIDE_IMG()) ents.push([rideBottom(c) + .5, 9, c]); }   // the carousel roof goes over its riders
  if (A?.id === 'temple') { for (const st of G.stations) if (st.type === 'wat' && vis(st.cx, st.cy + st.h / 2, 12)) ents.push([st.k === 'sala' ? st.cy - st.h / 2 + .3 : st.cy + st.h / 2, 11, st]); ents.push([A.y + 1, 12, 'top'], [A.y + A.h, 12, 'bot']);
    { const t0 = performance.now(); watMonks(A, Math.min(.1, (t0 - (window.__watT || t0)) / 1000)); window.__watT = t0; for (const n of WATM) if (vis(n.rx, n.ry, 3)) ents.push([n.ry + .3, 4, n]); }
    ents.push([-1e8, 14, { fx: 'koi' }], [-1e8, 14, { fx: 'lotus' }], [A.y + 12.75, 14, { fx: 'incense', x: A.x + 22, y: A.y + 12.7 }], [A.y + 14, 14, { fx: 'leaves' }]); }
  { const s = A?.id === 'town' && STN('gate_temple'), F = s?.facade;   // the temple complex: one strip per tile column, each sorted by the ground's front edge there
    if (F && vis(F.cx, F.bv - 6, 16)) { if (gateImg()) { const n = Math.ceil(F.w); for (let i = 0; i < n; i++) { const xm = F.x0 + i + .5, d = Math.min(1, Math.abs(xm - F.cx) / F.hw); ents.push([F.bv - F.lv * d + .05, 13, { s, i }]); } } else ents.push([s.y + 2.2, 13, { s }]); } }
  { const g = G.parkArch; if (A?.id === 'town' && g && vis(g.x, g.y, 8)) ents.push([g.y, 10, { x: g.x, y: g.y - .7, id: 'gate_park' }]); }
  if (A?.id === 'town' && G.ranch && vis((G.ranch.x0 + G.ranch.x1) / 2, (G.ranch.y0 + G.ranch.y1) / 2, 20)) for (const q of ranchAnimals(Date.now() + clockOff)) ents.push([q.y, 40, q]);   // the amusement park's arch over the walk from the avenue
  PAX.clear(); for (const p of P.values()) if (p.ps) (PAX.get(p.ps) || PAX.set(p.ps, []).get(p.ps)).push(p);   // driver id -> passengers, once a frame
  for (const p of P.values()) if (vis(p.rx, p.ry, 3) && inMyDim(p)) {
    if (p.ps && P.get(p.ps)?.veh) continue;   // passengers are drawn with the bike / inside the car they ride in
    const rs = p.pose === 'fun' && p.fn ? STN('ride_' + String(p.fn).split(':')[0]) : null;   // riders are drawn with their ride (in front of it; behind the shooting counter)
    ents.push([rs ? (rs.k === 'shooting' ? (RIDE_IMG() ? rideBottom(rs) + .4 : rs.cy - rs.h / 2 + .4) : rs.k === 'bumper' || rs.k === 'pool' ? p.ry + .3 : rideBottom(rs) + .2) : p.ry + .3 + (p.veh && G.shop?.vehicles?.[p.veh]?.fly && !roomOf(p.x, p.y) ? 1e5 : 0), 4, (TRYON && p.id === myId) ? { ...p, of: TRYON.of, dye: 0 } : p]);
  }   // helicopters fly over the roofs
  for (const p of P.values()) { const q = p.pt && PETST.get(p.id); if (q && vis(q.x, q.y, 3) && inMyDim(p) && !roomOf(p.x, p.y) && !petOnBike(p)) ents.push([q.y + .3, 6, q]); }   // pets wait outside: none indoors
  { const q = lostDog(); if (q && vis(q.x, q.y, 3)) ents.push([q.y + .3, 6, q]); }
  { const q = thiefNpc(); if (q && vis(q.rx, q.ry, 3)) ents.push([q.ry + .3, 4, q]); }
  misEnts(ents, vis); detEnts(ents, vis);
  if (me?.alms) me.alms.pts.forEach((q, i) => { if (!me.alms.got[i] && vis(q[0], q[1], 4)) ents.push([q[1] + .2, 7, { k: 'beacon', x: q[0], y: q[1] }]); });   // 🙏 alms stops
  rivalEnts(ents, vis);
  if (me?.cook && myRoom?.rk === 'kitchen') ents.push([1e8, 7, { k: 'cook' }]);
  if (myRoom?.rk === 'petshop') for (const q of shopPets(myRoom)) ents.push([q.y + .3, 6, q]);   // the shop's own animals
  for (const n of STAFF) if (vis(n.rx, n.ry, 3) && !somOff(n)) ents.push([n.ry + .3, 4, n]);
  { const t0 = performance.now(); stepAmbs(Math.min(.1, (t0 - (window.__ambT || t0)) / 1000)); window.__ambT = t0; }
  for (const a of ambs) if (a.area === A?.id) { if (!a.body.gone) ents.push([a.body.ry + .3, 4, a.body]); ents.push([a.y + halfY(a), 5, a]); }
  if (taxiFx) { const k = Math.min(1, Math.max(0, (performance.now() - taxiFx.t0) / taxiFx.dur)), e = taxiFx.ease ? k * k : 1 - (1 - k) * (1 - k); taxiFx.x = taxiFx.fx + (taxiFx.tx - taxiFx.fx) * e; if (performance.now() > taxiFx.t0 + taxiFx.dur + 4000) taxiFx = null; else ents.push([taxiFx.y + halfY(taxiFx), 5, taxiFx]); }
  if (A?.id === 'town' && !NO_TRAFFIC) { stepTraffic(); for (const c of traffic) if (vis(c.x, c.y, 4)) ents.push([c.y + halfY(c), 5, c]); }
  if (myRoom?.rk === 'hospital') (wd?.beds || []).forEach((b, i) => { if (b && b[5]) { const s = STN('bed' + i); ents.push([s.y + .3, 4, npcPatient(b, s)]); } });
  if (A?.id === 'town' && vis(55.5, 28, 4)) {
    for (const base of PLAZA_BASES) if (wd?.statues?.top[base.rank]) ents.push([base.y, 'statue', base]);
  }
  ents.sort((a, b) => a[0] - b[0]);
  pfm('list');
  if (!myRoom && !ECO) drawCastShadows(ents, X, Y, night);
  pfm('shadows');
  drawZDecals(X, Y, t, A);
  const stillTrees = ECO || FX_LOW || townMotion.matches;
  const wind = stillTrees || myRoom ? 0 : gust();
  NAMEQ = [];
  const fpm = P.get(myId); let meDone = false;
  // 👀 dynamic depth: a building / tree / tall prop drawn after me (in front) that covers me fades so I stay visible
  const fadeIf = (e, name, cx, by, sc = 1) => {
    const s = meDone && fpm && atlas?.sprites?.[name]; if (!s) { e._fa = 1; return; }
    const w = s[2] / atlas.tile * sc, h = s[3] / atlas.tile * sc;
    const hit = h > 1.8 && Math.abs(fpm.x - cx) < w * .42 && fpm.y < by - .15 && fpm.y > by - h + .3;
    e._fa = (e._fa ?? 1) + ((hit ? .42 : 1) - (e._fa ?? 1)) * .18; if (e._fa < .99) ctx.globalAlpha = e._fa;
  };
  try {
  for (const [, k, e] of ents) {
    if (ctx.globalAlpha !== 1) ctx.globalAlpha = 1;
    if (k === 0) { const sp = homeSprite(e); if (sp) fadeIf(e, sp, e.x + e.w / 2, e.y + e.h + .02); } else if (k === 1 && e.s) fadeIf(e, e.s, e.x, e.y - (e.z || 0), e.sc || 1); else if (k === 2) fadeIf(e, e[2], e[0] + .5, e[1] + 1.05);
    if (k === 'statue') drawPlazaStatue(e, X, Y, t);
    else if (k === 0) drawBuildingSprite(e, X, Y);
    else if (k === 1 && e.s === 'trafficlight') drawTL(e, X, Y);
    else if (k === 1 && e.s === 'manhole') { const py = e.y * TS + Y; ctx.save(); ctx.translate(0, py); ctx.scale(1, .55); ctx.translate(0, -py); spr(e.s, e.x, e.y, X, Y, e.sc || 1); ctx.restore(); }   // seen from an angle: an oval, not a flat circle
    else if (k === 1) { if ((!e.open || isOpen(e.open)) && !(e.rg === 3 && ranchOpen()) && !(e.rg === 4 && !ranchOpen())) spr(e.s, e.x + (e.rg < 3 && ranchOpen() ? (e.rg === 1 ? -1.55 : 1.55) : 0), e.y - (e.z || 0), X, Y, e.sc || 1);if (e.txt) { ctx.save(); ctx.font = `bold ${Math.round(TS * .26)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#4a2a12';   // words written on a sign board
      e.txt.split('|').forEach((l, i, ls) => ctx.fillText(l, e.x * TS + X + (e.tx || 0) * TS, (e.y - (e.ty || 1.2) + (i - (ls.length - 1) / 2) * .32) * TS + Y)); ctx.restore(); } }   // rg: the ranch gate (1/2 old leaves slide aside; 3 closed, 4 open pictures)   // rg: the ranch gate's two leaves slide aside when it is open   // z: hung on a wall; open: only while that shop is open
    else if (k === 2 && stillTrees) spr(e[2], e[0] + .5, e[1] + 1.05, X, Y);
    else if (k === 2) { const tr = e, gu = wind, sw = (Math.sin(t / 1300 + tr[0] * .7 + tr[1] * .4) * .022 + Math.sin(t / 470 + tr[0]) * .006) * (1 + gu * 2.2) - gu * .05 * (1 + .3 * Math.sin(t / 260 + tr[0])), bx = (tr[0] + .5) * TS + X, byy = (tr[1] + 1.05) * TS + Y; ctx.save(); ctx.translate(bx, byy); ctx.transform(1, 0, -sw, 1, 0, 0); ctx.translate(-bx, -byy); spr(tr[2], tr[0] + .5, tr[1] + 1.05, X, Y); ctx.restore(); }   // trees sway in the breeze
    else if (k === 3) {
      if (e[0][0] === '~') drawStairs(e[1], e[2], e[0] === '~stairs_d', X, Y);
      else if (e[3] === 'ghost') { const bad = !!placeBad(); decoGrid(e[1], e[2], X, Y, bad); ctx.globalAlpha = placing?.set ? .9 : .38 + Math.sin(t / 260) * .08; { const a = atlas?.sprites?.[e[0]]; decoBtnsAt(e[1] * TS + X, e[2] * TS + Y - (a ? a[3] / atlas.tile * TS : TS) - 6, bad); } if (bad) ctx.filter = 'sepia(1) saturate(6) hue-rotate(-50deg)'; sprF(e[0], e[1], e[2], X, Y, e[5]); ctx.filter = 'none'; ctx.globalAlpha = 1; ctx.strokeStyle = bad ? '#ff4a4a' : '#ffd770'; ctx.lineWidth = 2; ctx.setLineDash([5, 4]); ctx.beginPath(); ctx.ellipse(e[1] * TS + X, e[2] * TS + Y, TS * .55, TS * .2, 0, 0, 7); ctx.stroke(); ctx.setLineDash([]); if (e[4]?.spk) drawSprinkler(e, X, Y, t); }
      else { if (e[3]) { ctx.save(); if (!TOUCH_UI && !ECO && !FX_LOW) { ctx.shadowColor = e[3]; ctx.shadowBlur = TS * (.35 + Math.sin(t / 300) * .15); } }   // ✨ legend crafted pieces glow
        if (!(e[4]?.tile && drawSoil(e, X, Y))) sprF(e[0], e[1], e[2], X, Y, e[5]); if (e[3]) ctx.restore(); if (e[4]?.aq) drawAqFish(e, X, Y, t); else if (e[4]) drawYardCrop(e, X, Y, t); }
    }
    else if (k === 5) drawCar(e, X, Y);
    else if (k === 6) { drawPet(e, X, Y, t); if (e === XMAS_DEER) xmasSign(X, Y, t); }
    else if (k === 7) drawMisThing(e, X, Y, t);
    else if (k === 8) drawRideThing(e, X, Y, t);
    else if (k === 9) { const b2 = rideBottom(e), H0 = rH('car_base', RG.car.w); rdraw('car_roof', e.cx * TS + X, (b2 - H0 + .45) * TS + Y, RG.car.roofW, .5, .93, false, Math.sin(t / 900) * .012); }
    else if (k === 10) drawParkGate(e.x, e.y + .7, X, Y, e.id === 'gate_park');
    else if (k === 11) drawWat(e, X, Y, t);
    else if (k === 12) drawWatWall(e, X, Y);
    else if (k === 31) drawProj(e, X, Y, t);
    else if (k === 77) drawTox(e, X, Y, t);
    else if (k === 13) drawWatTownGate(e, X, Y);
    else if (k === 40) drawAnimal(e, X, Y);
    else if (k === 15) drawFb(e, X, Y, t);
    else if (k === 17) drawLk(e, X, Y, t);
    else if (k === 18) drawFair(e, X, Y, t);
    else if (k === 14) { if (e.fx === 'balloon' || e.fx === 'bunting' || e.fx === 'bubbles' || e.fx === 'pigeon' || e.fx === 'butterflies' || e.fx === 'critter') drawCrowdFx(e, X, Y, t); else if (e.fx === 'shaman') drawShaman(X, Y, t); else if (e.fx === 'hood') drawHood(X, Y, t); else if (e.fx === 'lotto') drawLotto(X, Y, t); else if (e.fx === 'ghostw') drawGhostW(e.g, X, Y, t); else if (e.fx === 'ghq') drawHQ(e.h, X, Y); else if (e.fx === 'hqzone') drawHQZone(X, Y, t); else if (e.fx === 'ut') drawUtEnt(e, X, Y, t); else drawWatFx(e, X, Y, t); }
    else if (k === 41) e.draw(X, Y, t);
    else { if (!((placing || picking) && e.id !== myId)) drawPlayer(e, X, Y, t); if (e.id === myId) meDone = true; }   // 🏠 decorating: other people step out of the picture
  }
  } finally { ctx.globalAlpha = 1; const q = NAMEQ; NAMEQ = null; tagSpread(q); const a0 = ctx.globalAlpha; for (const [a, al] of q) { ctx.globalAlpha = al; nameAndBubble0(...a); } ctx.globalAlpha = a0; pinMine(c); }
  pfm('sprites');
  if (A?.id === 'town') townXtraDraw(X, Y, t);
  if (A?.yard) { drawYardLocks(A, X, Y, t); drawDigCell(X, Y, t); digFxDraw(X, Y); }
  drawBoardMark(X, Y, t); drawHarvestFx(X, Y); drawDetSniff(X, Y); drawAlmsGlow(X, Y); drawUtFx(X, Y);
  if (!dlgQ) for (const b of G.map.buildings) if (vis(b.x + b.w / 2, b.y + b.h)) drawBuildingSign(b, X, Y);   // 💬 talking: place signs step aside
  if (A?.id === 'town' && G.ranch && vis(G.ranch.gate[0] + 1.5, G.ranch.y1, 6)) { const R = G.ranch; sign(`🐄 ฟาร์มปศุสัตว์ · ${ranchOpen() ? 'ประตูเปิด' : 'ประตูปิด'}`, (R.gate[0] + 1.5) * TS + X, (R.y1 - .9) * TS + Y, { size: TS * .3, bg: 'rgba(110,70,35,.92)', border: '#e8c58a88' }); for (const b of R.barns) sign(`${b.icon} ${b.label}`, b.x * TS + X, (R.y0 + .2) * TS + Y, { size: TS * .26, bg: 'rgba(150,50,40,.9)', border: '#ffd9a088' }); }
  for (const s of G.stations) {
    if (s.type === 'gplot' || !inside(s.x, s.y)) continue;
    const px = s.x * TS + X, py = s.y * TS + Y;
    if (px < -60 || py < -60 || px > VW + 60 || py > VH + 60) continue;
    const isNear = near && near.id === s.id;
    if (/^(door|exit|bed|hbed|chair|seat|staff|sdesk|trash|wish|secret|tome|note|gym|rgate|ranch)$/.test(s.type) && !isNear && !(s.type === 'tome' && s.n === 0 && !me?.tome?.length && (() => { const o = P.get(myId); return o && Math.hypot(o.x - s.x, o.y - s.y) < 3; })())) continue;
    if ((s.type === 'lk' || s.type === 'lksky') && !lkOnC()) continue;
    if (s.until && Date.now() + clockOff >= s.until) continue;
    if (s.type === 'door' && s.house !== undefined || s.type === 'apin') continue;
    if (s.type === 'hdoor' && !hgDoor(s)) continue;
    if (s.type === 'yzone' && yzOpen(s.idx, s.z)) continue;
    if (s.type === 'proj') sign(`🏗️ สร้างเมืองด้วยกัน${PROJ?.cur ? ` · ${Math.floor(PROJ.cur.got / PROJ.cur.goal * 100)}%` : ''}`, px, py - TS * 2.6 + Math.sin(t / 500) * 3, { size: TS * .42, bg: 'rgba(200,110,30,.95)', border: '#ffd77a' });   // big floating sign over the donation box
    if (s.type === 'craft') sign('🔨 โรงช่างคราฟ ✨', px + TS * .5, py - TS * 3 + Math.sin(t / 500) * 3, { size: TS * .5, bg: 'rgba(170,95,25,.95)', border: '#ffd77a' });   // floating sign over the workshop
    if (s.type === 'square') { sign('📋 ประกาศเมือง', px, py - TS * 2.55 + Math.sin(t / 380 + s.x) * 3, { size: TS * .34, bg: 'rgba(120,75,35,.95)', border: '#ffd77a' }); continue; }   // the town notice board: a named sign, not a bare emoji
    if (STAFF_AT[s.id]) continue;   // a shopkeeper / guide stands here: no floating sticker over their head
    ctx.font = `${Math.round(TS * (isNear ? .7 : .55))}px 'Apple Color Emoji','Noto Color Emoji',serif`; ctx.fillStyle = '#fff';
    ctx.fillText(s.type === 'door' ? '🚪' : s.type === 'hdoor' ? (hgDoor(s)?.[2] >= 0 && !hgDoor(s)[3] ? '🔒' : '🚪') : s.icon, px, py - TS * (s.type === 'lot' || s.type === 'gate' ? 1.1 : 1.7) + Math.sin(t / 380 + s.x) * 3);
    if (s.type === 'gate') sign(`${s.icon} ${s.label}`, px, py - TS * 1.8, { size: TS * .3, bg: 'rgba(40,90,150,.92)' });
  }
  drawOtherCasts(X, Y, t); drawNbFish(X, Y, t); drawBobber(X, Y, t); drawMisGuide(X, Y, t);
  drawSirens(X, Y);
  FX.draw(ctx, X, Y, TS); drawFw(X, Y); drawFishBar(X, Y);
  drawGuide(X, Y, t); drawSniff(X, Y, t); cropTags();
  if (autoPath) {                          // tap-to-walk route: dotted line and a marker where you tapped
    const m = P.get(myId);
    ctx.save(); ctx.setLineDash([TS * .14, TS * .14]); ctx.lineDashOffset = townMotion.matches ? 0 : -t / 40; ctx.lineWidth = Math.max(3, TS * .08); ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(255,201,77,.9)'; ctx.beginPath(); ctx.moveTo(m.rx * TS + X, m.ry * TS + Y);
    for (const point of autoPath.pts) ctx.lineTo(point[0] * TS + X, point[1] * TS + Y);
    ctx.stroke(); ctx.setLineDash([]);
    const [gx, gy] = autoPath.goal, pr = townMotion.matches ? 1 : 1 + Math.sin(t / 160) * .12;
    ctx.strokeStyle = '#ffc94d'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(gx * TS + X, gy * TS + Y, TS * .32 * pr, TS * .16 * pr, 0, 0, 7); ctx.stroke(); ctx.restore();
  }
  if (myRoom) drawRoomLabels(myRoom, X, Y, t);
  pfm('signs+fx');
  if (NOFX) { }   // 🚫 effects off (user 13 Dec: lag) — fog, light shafts, lamp glows, rain, smoke, clouds
  else if (!myRoom) drawShafts(t, night);
  else if (!ECO && !FX_LOW) {              // indoors: warm lamp light from the middle of the room, darker corners
    const r = myRoom, cx = (r.x + r.w / 2) * TS + X, cy = (r.y + r.h / 2) * TS + Y, R0 = Math.max(r.w, r.h) * TS * .62;
    const gl = ctx.createRadialGradient(cx, cy - TS, TS, cx, cy, R0);
    gl.addColorStop(0, 'rgba(255,214,150,.10)'); gl.addColorStop(.7, 'rgba(255,200,140,0)'); gl.addColorStop(1, 'rgba(30,15,5,.28)');
    ctx.fillStyle = gl; ctx.fillRect(r.x * TS + X, r.y * TS + Y, r.w * TS, r.h * TS);
  }
  if (myRoom) {   // 💡 lamps you placed light up the room around them (they used to give no light)
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; const lg = glowImg('255,205,130', TS * 2.4), pulse = .3 + Math.sin(t / 900) * .03;
    for (const f of roomFurniture) if (f[3] !== 'ghost' && /lamp|lantern|candle|chandel/.test(f[0]) && vis(f[1], f[2], 4)) glowAt(lg, f[1] * TS + X, (f[2] - 1.1) * TS + Y, pulse);
    ctx.restore();
  }
  else if (night > .15) {   // 🌙 garden lamps / lanterns in yards light up after dark too (bug 12 Dec: only indoor ones did)
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; const lg = glowImg('255,205,130', TS * 2.6), pulse = Math.min(1, night / .55) * (.36 + Math.sin(t / 900) * .03);
    for (const f of roomFurniture) if (f[3] !== 'ghost' && /lamp|lantern|candle|chandel|xh_hlmp/.test(f[0]) && vis(f[1], f[2], 4)) glowAt(lg, f[1] * TS + X, (f[2] - 1.1) * TS + Y, pulse);
    ctx.restore();
  }
  if (myRoom?.rk === 'bar') drawBarFx(myRoom, X, Y, t);
  pfm('sunlight');
  if (!myRoom && NOFX) { const hy = hgYard(); if (hy && Date.now() < hgFlash) { ctx.fillStyle = 'rgba(220,230,255,.4)'; ctx.fillRect(0, 0, VW, VH); } }
  else if (!myRoom) { const hy = hgYard(); drawRain(t, hy); if (hy && Date.now() < hgFlash) { ctx.fillStyle = 'rgba(220,230,255,.4)'; ctx.fillRect(0, 0, VW, VH); } drawAtmos(t, night, A); if (A?.id === 'toxic') drawToxFog(t); }
  pfm('atmos');
  // inside: no day/night, but the office turns its lights off after work hours
  let dark = myRoom ? 0 : night;
  if (myRoom && myRoom.rk === 'office') { const h = hourNow(); if (h >= G.shift.ot || h < 6) dark = 0.62; }
  if (NOFX) {
    CV_GRADE(!FX_LOW && !TOUCH_UI);   // 🎨 layer 1 (phones skip it: a CSS filter on the whole canvas costs every frame, lag 18 Dec): colour unifier on the town canvas (CSS, HUD untouched)
    if (!myRoom) { drawCloudShade(t, night, A, wd?.ev?.id === 'rain'); drawWarmGrade(night); }   // ☁️ + 🌇 cheap cached layers (the heavy 13 Dec fx stay off)
    if (dark > .01) {
      const twilight = A?.id === 'town' && !myRoom && !FX_LOW && wd?.ev?.id !== 'rain' && dark < .48;
      ctx.fillStyle = twilight ? townTint(dark, hourNow()) : `rgba(8,12,48,${(dark * .8).toFixed(3)})`;
      ctx.fillRect(0, 0, VW, VH);
      if (!myRoom) drawLights(X, Y, dark, wind);
    }
  }
  else {
  if (!myRoom && drawArea?.id === 'town') { drawSmoke(X, Y, t); drawClouds(X, Y, night); }
  if (!myRoom) drawSky(night, dark, wd?.ev?.id === 'rain');   // sunlight + dusk + moonlight + darkness: one picture
  else if (dark > 0.01) { ctx.fillStyle = `rgba(8,12,48,${dark})`; ctx.fillRect(0, 0, VW, VH); }
  pfm('sky');
  if (dark > 0.01 && !myRoom) drawLights(X, Y, dark, wind);
  }
  if (dark > .01) meGlow(X, Y, dark);   // 👤 werewolf.js: your own warm glow in the dark
  if (!myRoom) { const violet = sky317(Date.now() + clockOff); if (violet) tint317(violet); }
  pfm('lights');
  if (!myRoom) drawZTint(t);
  drawHeads(X, Y);
  if (myRoom?.rk === 'haunt') drawHaunt(myRoom, X, Y, t);
  if (!hgIn() && !ECO) { const _h3 = hourNow(); if (_h3 >= 3 + 17 / 60 && _h3 < 3 + 20 / 60) hgStatic(t); }
  if (myRoom && myRoom.rk === 'office' && dark > 0) sign(`💡 ไฟปิดแล้ว (เลิกงาน ${hhmm(G.shift.ot)})`, VW / 2, VH * .2, { size: 14 });
  // short fade through black when you go through a door or a gate
  const fp = (performance.now() - fadeT) / 350;
  if (fp < 1) { ctx.fillStyle = `rgba(0,0,0,${1 - fp})`; ctx.fillRect(0, 0, VW, VH); }
  pfm('heads');
  if (t - (window.__miniT || 0) > (ECO ? 400 : 100)) { window.__miniT = t; drawMini(); }
  pfm('minimap');
}
// 🍸 the night bar's show lights: the room is dimmed, coloured spotlights sweep the floor, a mirror ball throws sparkles and
// laser fans shoot from the stage. Everything pulses faster while someone sings. Closed (daytime): just the dim room.
function drawBarFx(r, X, Y, t) {
  const x0 = r.x * TS + X, y0 = r.y * TS + Y, W = r.w * TS, H = r.h * TS, P = (dx, dy) => [(r.x + dx) * TS + X, (r.y + dy) * TS + Y];
  const sg = me?.bar?.sg && me.bar.sg.until > Date.now() + clockOff, on = isOpen('bar'), beat = sg ? .5 + .5 * Math.sin(t / 140) : .5 + .5 * Math.sin(t / 420);
  ctx.save(); ctx.beginPath(); ctx.rect(x0, y0, W, H); ctx.clip();
  ctx.fillStyle = on ? 'rgba(18,4,40,.38)' : 'rgba(10,8,20,.25)'; ctx.fillRect(x0, y0, W, H);
  if (!on) { ctx.restore(); return; }
  ctx.globalCompositeOperation = 'lighter';
  const COL = ['255,40,120', '40,220,255', '140,60,255', '60,255,120', '255,200,40'];
  // sweeping spotlights on the floor
  for (let i = 0; i < (ECO ? 2 : 4); i++) {
    const k = t / (2600 + i * 700) + i * 1.7, [cx, cy] = P(8 + Math.sin(k) * 5.5, 7 + Math.cos(k * 1.3) * 3), R0 = TS * (1.6 + beat * .5);
    if (ECO) { ctx.fillStyle = `rgba(${COL[i]},.16)`; ctx.beginPath(); ctx.ellipse(cx, cy, R0, R0 * .55, 0, 0, 7); ctx.fill(); continue; }
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R0); g.addColorStop(0, `rgba(${COL[i]},.32)`); g.addColorStop(1, `rgba(${COL[i]},0)`);
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(cx, cy, R0, R0 * .55, 0, 0, 7); ctx.fill();
  }
  // lasers: two fans from the stage's top corners, sweeping across the room
  const ci = Math.floor(t / 1800) % COL.length;
  for (const [sx, sy, dir] of [[11.2, 1.4, -1], [14.2, 1.4, 1]]) {
    const [ox, oy] = P(sx, sy), n = ECO ? 3 : 6, base = Math.PI / 2 + dir * .35 + Math.sin(t / 900 + sx) * .55;
    for (let j = 0; j < n; j++) {
      const a = base + (j - (n - 1) / 2) * .16 * (1 + .4 * Math.sin(t / 600)), L = TS * 13, ex = ox + Math.cos(a) * L, ey = oy + Math.sin(a) * L, c = COL[(ci + j) % COL.length];
      if (!ECO) { ctx.strokeStyle = `rgba(${c},${.10 + beat * .08})`; ctx.lineWidth = TS * .22; ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(ex, ey); ctx.stroke(); }
      ctx.strokeStyle = `rgba(${c},${.55 + beat * .35})`; ctx.lineWidth = Math.max(1, TS * .04); ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(ex, ey); ctx.stroke();
    }
    ctx.fillStyle = `rgba(255,255,255,${.6 + beat * .4})`; ctx.beginPath(); ctx.arc(ox, oy, TS * .1, 0, 7); ctx.fill();
  }
  // the mirror ball over the dance floor, and the sparkles it throws
  const [bx, by] = P(8, 1.0), br = TS * .38;
  ctx.globalCompositeOperation = 'source-over';
  ctx.strokeStyle = 'rgba(200,200,220,.7)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(bx, y0); ctx.lineTo(bx, by - br); ctx.stroke();
  const bg = ctx.createRadialGradient(bx - br * .3, by - br * .3, br * .1, bx, by, br); bg.addColorStop(0, '#fff'); bg.addColorStop(.5, '#b8bcd0'); bg.addColorStop(1, '#5a5f78');
  ctx.fillStyle = bg; ctx.beginPath(); ctx.arc(bx, by, br, 0, 7); ctx.fill();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 6; i++) { const a = t / 500 + i, fx = bx + Math.cos(a) * br * .6, fy = by + Math.sin(a * 1.3) * br * .6; ctx.fillStyle = `rgba(${COL[i % 5]},.8)`; ctx.fillRect(fx - 1.5, fy - 1.5, 3, 3); }
  for (let i = 0; i < (ECO ? 14 : 34); i++) {
    const a = i * 2.399 + t / 2200, d = (i * 37 % 100) / 100, [sx, sy] = P(8 + Math.cos(a) * (1 + d * 6.5), 6.5 + Math.sin(a) * (1 + d * 4.2)), tw = .5 + .5 * Math.sin(t / 160 + i * 1.9);
    ctx.fillStyle = `rgba(${COL[i % 5]},${.25 + tw * .55})`; const z = TS * (.05 + tw * .05); ctx.fillRect(sx - z, sy - z, z * 2, z * 2);
  }
  ctx.restore();
}
// home yard: locked zones lie under a hazy overgrown fog with a lock and the price of the next unlock
function drawYardLocks(A, X, Y, t) {
  const yz = wd?.houses?.[A.house]?.[9] || [], price = G.yard.price[yz.length];
  for (let z = 0; z < 9; z++) {
    if (yzOpen(A.house, z)) continue;
    const c = z % 3, r = Math.floor(z / 3), x0 = (A.x + 1 + c * G.yard.zw) * TS + X, y0 = (A.y + 1 + r * G.yard.zh) * TS + Y, w = G.yard.zw * TS, h = G.yard.zh * TS;
    if (x0 > VW || y0 > VH || x0 + w < 0 || y0 + h < 0) continue;
    ctx.fillStyle = 'rgba(28,46,24,.62)'; ctx.fillRect(x0, y0, w, h);
    ctx.strokeStyle = 'rgba(255,230,160,.55)'; ctx.lineWidth = 2; ctx.setLineDash([8, 6]); ctx.strokeRect(x0 + 3, y0 + 3, w - 6, h - 6); ctx.setLineDash([]);
    ctx.fillStyle = '#fff'; ctx.font = `${Math.round(TS * .9)}px 'Apple Color Emoji','Noto Color Emoji',serif`; ctx.fillText('🔒', x0 + w / 2, y0 + h / 2 - TS * .4 + Math.sin(t / 500 + z) * 2);
    if (A.house === me.house && price) sign(`ปลดล็อก ${money(price)}`, x0 + w / 2, y0 + h / 2 + TS * .55, { size: TS * .3 });
  }
}
// 🐠 fish swimming to and fro behind the glass of a home tank
const AQ_SLOTS = { aqua: 4, xaquarium: 6 };
function drawAqFish(e, X, Y, t) {
  const s = atlas?.sprites[e[0]]; if (!s || !atlasImg) return;
  const w = s[2] / atlas.tile * TS, h = s[3] / atlas.tile * TS, cx = e[1] * TS + X, top = e[2] * TS + Y - h, y0 = top + h * .25, y1 = top + h * .5, hw = w * .36;
  e[4].aq.forEach((id, i) => {
    const f = atlas.sprites[G.items[id]?.spr]; if (!f) return;
    const fw = w * (G.items[id].rar >= 4 ? .26 : .2), fh = fw * f[3] / f[2], sp = .00045 * (.7 + (i % 3) * .15), ph = i * 1.9 + e[1];
    const x = cx + Math.sin(t * sp + ph) * (hw - fw / 2), right = Math.cos(t * sp + ph) > 0, y = y0 + (y1 - y0) * ((i * .37 + .15) % 1) + Math.sin(t / 650 + i) * h * .015;
    ctx.save(); ctx.translate(Math.round(x), Math.round(y)); if (!right) ctx.scale(-1, 1);
    ctx.drawImage(atlasImg, f[0], f[1], f[2], f[3], -fw / 2, -fh / 2, fw, fh); ctx.restore();
  });
}
// a vegetable field in a home yard: seedlings that grow, then the ripe crop bobbing on top
function drawYardCrop(e, X, Y, t) {
  if (e[4].spk) return drawSprinkler(e, X, Y, t);
  if (e[4].tile) return drawSoilCrop(e, X, Y, t);
  const pl = wd?.houses?.[e[4].house]?.[10]?.[e[4].k], px = e[1] * TS + X, py = (e[2] - 1) * TS + Y;
  if (near?.id === 'yf:' + e[4].k) { ctx.strokeStyle = '#ffc94d'; ctx.lineWidth = 3; ctx.strokeRect(px - TS - 2, py - TS - 2, TS * 2 + 4, TS * 2 + 4); }
  if (!pl) { ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.font = `700 ${Math.round(TS * .6)}px sans-serif`; ctx.fillText('+', px, py); return; }
  const [crop, readyAt] = pl, it = G.items[crop], total = G.crops[crop].grow * 1000, left = readyAt - (Date.now() + clockOff), prog = clamp(1 - left / total, 0, 1);
  const cr = CROP_ROW[crop];
  if (CROP_IMG.naturalWidth && cr !== undefined) {   // 🌱 four painted plants (seed -> sprout -> half -> ripe), back row first
    const col = left <= 0 ? 3 : Math.min(2, Math.floor(prog * 3)), w = TS * .95, h = w * 112 / 96;
    for (const [dx, dy] of [[-.45, -.2], [.45, -.2], [-.45, .75], [.45, .75]]) {
      const sway = Math.sin(t / 600 + dx * 3 + dy) * TS * .03, bob = col === 3 ? Math.sin(t / 420 + dx * 4) : 0;
      ctx.save(); ctx.translate(Math.round(px + dx * TS), Math.round(py + dy * TS)); ctx.transform(1, 0, -sway / TS * .6, 1, 0, 0);
      ctx.drawImage(CROP_IMG, col * 96, cr * 112, 96, 112, Math.round(-w / 2), Math.round(-h + bob), Math.round(w), Math.round(h)); ctx.restore();
    }
  } else
  for (const [dx, dy] of [[-.5, -.4], [0, -.4], [.5, -.4], [-.5, .4], [0, .4], [.5, .4]]) {
    const cx = px + dx * TS, cy = py + dy * TS, sway = Math.sin(t / 600 + dx * 3 + dy) * TS * .02;
    if (left > 0) {
      const h = TS * (.12 + prog * .38);
      ctx.fillStyle = '#3f8a2a'; ctx.fillRect(cx - 1 + sway, cy - h, 2, h); ctx.fillStyle = prog < .5 ? '#7cc843' : '#4fa632';
      ctx.beginPath(); ctx.ellipse(cx - h * .35 + sway, cy - h * .7, h * .38, h * .2, -.5, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.ellipse(cx + h * .35 + sway, cy - h * .85, h * .38, h * .2, .5, 0, 7); ctx.fill();
    } else { ctx.fillStyle = '#fff'; ctx.font = `${Math.round(TS * .48)}px 'Apple Color Emoji','Noto Color Emoji',serif`; ctx.fillText(it.icon, cx, cy - TS * .12 + Math.sin(t / 260 + dx * 4) * 1.5); }
  }
  if (left <= 0) { ctx.font = `${Math.round(TS * .38)}px 'Apple Color Emoji','Noto Color Emoji',serif`; ctx.fillText('✨', px + TS * .8, py - TS * .85 + Math.sin(t / 200) * 3); }
  else { ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(px - TS * .85, py + TS * .8, TS * 1.7, 4); ctx.fillStyle = '#9be15d'; ctx.fillRect(px - TS * .85, py + TS * .8, TS * 1.7 * prog, 4); }
}
// a sprinkler: the ghost shows the cells it reaches; a placed one sprays a ring of droplets now and then
// 🚦 a crisp pixel traffic light drawn in code (the old sprite was a blurry 15 px stick); red → green → yellow, the lights at one crossing in step
// 🚦 traffic light: the rustic iron post picture (assets/props/traffic_light.webp) with the lamps switching in code
// 🏮 a way in: warm lantern-gold glow + a cream-gold dashed ring that breathes (was a pink-red GTA marker · user-set 17 Dec)
function doorRing(px, py, rx, ry, a, t) {
  const g = ctx.createRadialGradient(px, py, 0, px, py, rx); g.addColorStop(0, `rgba(255,214,140,${a * .5})`); g.addColorStop(.7, `rgba(230,170,80,${a * .28})`); g.addColorStop(1, 'rgba(200,136,54,0)');
  ctx.save(); ctx.translate(px, py); ctx.scale(1, ry / rx); ctx.fillStyle = g; ctx.translate(-px, -py); ctx.beginPath(); ctx.arc(px, py, rx * 1.15, 0, 7); ctx.fill(); ctx.restore();
  ctx.strokeStyle = `rgba(201,161,90,${Math.min(1, a) * .9})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(px, py, rx, ry, 0, 0, 7); ctx.stroke();
  ctx.strokeStyle = `rgba(250,236,200,${.55 + Math.sin(t / 420) * .35})`; ctx.lineWidth = 1.6; ctx.setLineDash([6, 5]); ctx.lineDashOffset = -t / 90; ctx.beginPath(); ctx.ellipse(px, py, rx * .9, ry * .9, 0, 0, 7); ctx.stroke(); ctx.setLineDash([]); ctx.lineDashOffset = 0;
}
const TL_IMG = Object.assign(new Image(), { src: 'assets/props/traffic_light.webp?v=1' }), TL_LAMP = [[.494, .184], [.493, .26], [.508, .336]];
function drawTL(e, X, Y) {
  const u = TS / 16, x = Math.round(e.x * TS + X), y = Math.round(e.y * TS + Y);
  ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(x - 3 * u, y - u, 6 * u, 1.5 * u);   // foot shadow
  if (!TL_IMG.complete || !TL_IMG.naturalWidth) return;
  const h = TS * 2.4, w = h * TL_IMG.naturalWidth / TL_IMG.naturalHeight, x0 = x - w / 2, y0 = y - h;
  ctx.drawImage(TL_IMG, x0, y0, w, h);
  const ph = ((Date.now() + clockOff) / 1000 + Math.floor(e.x / 12) * 7) % 14, on = ph < 6 ? 0 : ph < 12 ? 2 : 1, r = h * .021;
  ['#ff4a3d', '#ffc531', '#43e06a'].forEach((lit, i) => {
    const cx = x0 + TL_LAMP[i][0] * w, cy = y0 + TL_LAMP[i][1] * h;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7);
    if (i !== on) { ctx.fillStyle = 'rgba(28,18,10,.72)'; ctx.fill(); }   // unlit lamps go dark
    else { ctx.save(); ctx.globalAlpha = .25; ctx.fillStyle = lit; ctx.beginPath(); ctx.arc(cx, cy, r * 2.6, 0, 7); ctx.fill(); ctx.restore(); }
  });
}
function drawSprinkler(e, X, Y, t) {
  const r = e[4].spk, cx = Math.floor(e[1]), cy = Math.round(e[2]) - 1, x0 = (cx - r) * TS + X, y0 = (cy - r) * TS + Y, w = (2 * r + 1) * TS;
  if (e[4].ghost) { ctx.fillStyle = 'rgba(90,170,255,.18)'; ctx.fillRect(x0, y0, w, w); ctx.strokeStyle = 'rgba(120,200,255,.8)'; ctx.lineWidth = 2; ctx.setLineDash([6, 4]); ctx.strokeRect(x0, y0, w, w); ctx.setLineDash([]); return; }
  const ph = ((t + cx * 377 + cy * 911) % 6000) / 1400; if (ph > 1) return;
  const px = (cx + .5) * TS + X, py = (cy + .5) * TS + Y, R = (r + .5) * TS * ph;
  ctx.fillStyle = `rgba(150,210,255,${.75 * (1 - ph)})`;
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; ctx.beginPath(); ctx.arc(px + Math.cos(a) * R, py + Math.sin(a) * R * .8 - Math.sin(ph * Math.PI) * TS * .3, Math.max(1.5, TS * .05), 0, 7); ctx.fill(); }
}
// a crop on a soil tile: wet soil darkens, a dry one asks for water; the plant goes seed -> sprout -> leafy -> budding -> ripe
const CROP_TINT = {}, CROP_IMG = new Image(), CROP_ROW = { rice: 0, corn: 1, chili: 2, durian: 3, tomato: 4, sunflower: 5, pumpkin: 6, watermelon: 7, carrot: 8, strawberry: 9 }; CROP_IMG.src = 'assets/crops.webp?v=2';
function cropTint(id) {                         // the ripe crop's colour, for the buds (sampled once from its emoji)
  if (CROP_TINT[id]) return CROP_TINT[id];
  try { const c = document.createElement('canvas'); c.width = c.height = 16; const g = c.getContext('2d'); g.font = '14px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(G.items[id].icon, 8, 9);
    const d = g.getImageData(0, 0, 16, 16).data; let r = 0, gg = 0, b = 0, n = 0;
    for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200 && !(d[i + 1] > d[i] + 20 && d[i + 1] > d[i + 2] + 20)) { r += d[i]; gg += d[i + 1]; b += d[i + 2]; n++; }
    return (CROP_TINT[id] = n ? `rgb(${r / n | 0},${gg / n | 0},${b / n | 0})` : '#ffcf4a'); } catch { return (CROP_TINT[id] = '#ffcf4a'); }
}
// 🏷️ floating tags over the beds (like an MMO field): neighbouring cells of the same crop share one tag
// ✅ ripe (how many) · 💧 needs water · ⏳ growing (time left on the soonest)
function cropTags() {
  const q = TAGQ.splice(0), now = Date.now() + clockOff, seen = new Array(q.length).fill(false);
  for (let i = 0; i < q.length; i++) {
    if (seen[i]) continue; const grp = [i]; seen[i] = true;
    for (let g = 0; g < grp.length; g++) for (let j = 0; j < q.length; j++) if (!seen[j] && q[j][0][0] === q[grp[g]][0][0] && Math.abs(q[j][1] - q[grp[g]][1]) < TS * 1.2 && Math.abs(q[j][2] - q[grp[g]][2]) < TS * 1.2) { seen[j] = true; grp.push(j); }
    const cells = grp.map(k => q[k]), ripe = cells.filter(c => c[0][1] <= now).length, dry = cells.filter(c => c[0][1] > now && c[0][2] === 0).length;
    const soon = Math.min(...cells.map(c => c[0][1] - now)), mm = soon > 0 ? `${Math.floor(soon / 60e3)}:${String(Math.ceil(soon % 60e3 / 1000) % 60).padStart(2, '0')}` : '';
    const x = cells.reduce((s, c) => s + c[1], 0) / cells.length, y = Math.min(...cells.map(c => c[2])), nm = G.items[cells[0][0][0]]?.name || '';
    const txt = ripe ? `✅ ${nm} เก็บได้ ${ripe}` : dry ? `💧 ${nm} รดน้ำ ${dry}` : `⏳ ${nm} ${mm}`;
    sign(txt, x, y - TS * .95, { size: TS * .24, bg: ripe ? 'rgba(40,120,40,.92)' : dry ? 'rgba(30,90,170,.92)' : 'rgba(30,24,18,.8)' });
  }
}
// 🟫 hoed soil from assets/soil.webp (row 0 dry, row 1 wet; 16 joins = soilSprite's y_soil<i>); wet fades in over 0.6 s after watering
const SOIL_IMG = new Image(); SOIL_IMG.src = 'assets/soil.webp?v=1'; const SOIL_WET = new Map();
function drawSoil(e, X, Y) {
  if (!SOIL_IMG.naturalWidth) return false;
  const i = +e[0].slice(6) || 0, x = Math.round((e[1] - .5) * TS + X), y = Math.round((e[2] - 1) * TS + Y), s = Math.ceil(TS);
  const pl = wd?.houses?.[e[4].house]?.[10]?.[e[4].k], wet = !!pl && pl[2] !== 0 && pl[1] > Date.now() + clockOff, now = performance.now();
  let w = SOIL_WET.get(e[4].k); if (!w || w[0] !== wet) SOIL_WET.set(e[4].k, w = [wet, w ? now : 0]);
  const a = Math.min(1, (now - w[1]) / 600), wa = wet ? a : 1 - a;
  ctx.drawImage(SOIL_IMG, i * 64, 0, 64, 64, x, y, s, s);
  if (wa > 0) { ctx.globalAlpha = wa; ctx.drawImage(SOIL_IMG, i * 64, 64, 64, 64, x, y, s, s); ctx.globalAlpha = 1; }
  return true;
}
function drawSoilCrop(e, X, Y, t) {
  const pl = wd?.houses?.[e[4].house]?.[10]?.[e[4].k], px = e[1] * TS + X, py = (e[2] - .5) * TS + Y;
  if (pl && FARM_TAGS) TAGQ.push([pl, px, py]);
  if (near?.id === 'yf:' + e[4].k) { ctx.strokeStyle = '#ffc94d'; ctx.lineWidth = 2; ctx.strokeRect(px - TS / 2 + 1, py - TS / 2 + 1, TS - 2, TS - 2); }
  if (!pl) return;
  const [crop, readyAt, w] = pl, it = G.items[crop], left = readyAt - (Date.now() + clockOff), total = G.crops[crop].grow * 1000 * (w === 0 ? 2 : 1), prog = clamp(1 - left / total, 0, 1);
  if (left > 0 && w !== 0 && !SOIL_IMG.naturalWidth) { ctx.fillStyle = 'rgba(40,20,5,.32)'; ctx.fillRect(px - TS * .42, py - TS * .42, TS * .84, TS * .84); }   // watered: dark damp soil
  const sway = Math.sin(t / 600 + e[1] * 3) * TS * .03, by = py + TS * .22, st = left <= 0 ? 4 : Math.min(3, Math.floor(prog * 4));
  const cs = atlas?.sprites?.[`cr_${crop}_${st}`], cr = CROP_ROW[crop];
  if (CROP_IMG.complete && CROP_IMG.naturalWidth && cr !== undefined) {   // 🌱 painted growth sheet (seed, sprout, half, ripe), feet on the tile
    const w = TS * 1.1, h = w * 112 / 96, bob = st === 4 ? Math.sin(t / 420 + e[1] * 3) * 1 : 0;
    ctx.save(); ctx.translate(Math.round(px), Math.round(py + TS * .44)); ctx.transform(1, 0, -sway / TS * .6, 1, 0, 0);
    ctx.drawImage(CROP_IMG, [0, 1, 2, 2, 3][st] * 96, cr * 112, 96, 112, Math.round(-w / 2), Math.round(-h + bob), Math.round(w), Math.round(h)); ctx.restore();
  } else if (cs && atlasImg) {                          // the painted plant (anchored at its feet, sways a touch, ripe ones bob)
    const w = cs[2] / atlas.tile * TS, h = cs[3] / atlas.tile * TS, bob = st === 4 ? Math.sin(t / 420 + e[1] * 3) * 1 : 0;
    ctx.save(); ctx.translate(Math.round(px), Math.round(py + TS * .46)); ctx.transform(1, 0, -sway / TS * .6, 1, 0, 0);
    aDraw(`cr_${crop}_${st}`, cs, Math.round(-w / 2), Math.round(-h + bob), Math.round(w), Math.round(h)); ctx.restore();
  } else {
  const leaf = (ang, len, wid, col) => { ctx.save(); ctx.translate(px + sway * .5, by - TS * .04); ctx.rotate(ang + sway / TS); ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(0, -len / 2, wid, len / 2, 0, 0, 7); ctx.fill(); ctx.strokeStyle = 'rgba(20,60,20,.5)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -len * .8); ctx.stroke(); ctx.restore(); };
  if (st === 0) {                               // seeds just sown
    ctx.fillStyle = '#3b2412'; ctx.beginPath(); ctx.ellipse(px, by - TS * .05, TS * .2, TS * .08, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#e8d6a0'; for (const [dx, dy] of [[-.08, -.06], [.06, -.04], [0, -.1]]) ctx.fillRect(px + dx * TS - 1, by + dy * TS - 1, 3, 2);
  } else if (st === 1) {                        // sprout: two small leaves
    ctx.fillStyle = '#4a8a2a'; ctx.fillRect(px - 1 + sway, by - TS * .2, 2, TS * .2);
    leaf(-.9, TS * .2, TS * .07, '#8ad24e'); leaf(.9, TS * .2, TS * .07, '#8ad24e');
  } else {                                      // leafy rosette, then buds in the crop's colour
    const n = st === 2 ? 5 : 7, L = TS * (st === 2 ? .32 : .42);
    for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (i - (n - 1) / 2) * (Math.PI * 1.1 / (n - 1)); leaf(a + Math.PI / 2, L * (i % 2 ? .82 : 1), TS * .085, i % 2 ? '#3f9a4a' : '#52b25a'); }
    leaf(0, L * 1.05, TS * .09, '#2f8a44');
    if (st === 3) { ctx.fillStyle = cropTint(crop); for (const [dx, dy] of [[-.12, -.3], [.13, -.27], [0, -.4]]) { ctx.beginPath(); ctx.arc(px + dx * TS + sway, by + dy * TS, TS * .055, 0, 7); ctx.fill(); } }
    if (st === 4) { ctx.font = `${Math.round(TS * .5)}px 'Apple Color Emoji','Noto Color Emoji',serif`; ctx.textAlign = 'center'; ctx.fillText(it.icon, px + sway, by - TS * .32 + Math.sin(t / 260 + e[1] * 4) * 1.5); }
  }
  }
  if (st === 4 && !FX_LOW) cropSparkle(px, py - TS * .2, t, e[1] * 7 + e[2] * 3);   // ✨ ripe: little stars twinkle round the plant
  {                                             // countdown under the crop: time left (or ready) with a thin progress bar
    const bw = TS * .8, bx = px - bw / 2, ty = py + TS * .5;
    const lbl = left <= 0 ? 'เก็บได้!' : left >= 3600e3 ? `${Math.floor(left / 3600e3)}ชม.${Math.floor(left % 3600e3 / 60000)}น.` : `${Math.floor(left / 60000)}:${String(Math.floor(left % 60000 / 1000)).padStart(2, '0')}`;
    ctx.font = `700 ${Math.max(9, Math.round(TS * .2))}px 'Kodchasan','Noto Sans Thai',sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const tw = ctx.measureText(lbl).width + 8;
    ctx.fillStyle = left <= 0 ? 'rgba(40,120,30,.9)' : 'rgba(20,14,8,.72)'; ctx.fillRect(px - tw / 2, ty - TS * .13, tw, TS * .26);
    if (left > 0) { ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(bx, ty + TS * .13, bw, 3); ctx.fillStyle = w === 0 ? '#ffb347' : '#6fdc6f'; ctx.fillRect(bx, ty + TS * .13, bw * prog, 3); }
    ctx.fillStyle = '#fff'; ctx.fillText(lbl, px, ty + 1); ctx.textBaseline = 'alphabetic';
  }
  if (left > 0 && w === 0) {                    // dry: a little water drop asks to be watered
    const bob = Math.sin(t / 300 + e[1]) * 2; ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.beginPath(); ctx.arc(px + TS * .3, py - TS * .32 + bob, TS * .14, 0, 7); ctx.fill();
    ctx.font = `${Math.round(TS * .2)}px 'Apple Color Emoji','Noto Color Emoji',serif`; ctx.textAlign = 'center'; ctx.fillText('💧', px + TS * .3, py - TS * .25 + bob);
  }
}
// 🧰 the garden tool in the hand for a moment after planting / watering / harvesting (0 hoe chops, 1 can tips and drips, 2 seed bag shakes)
const FTOOL = new Map(), FTOOL_IMG = new Image(); FTOOL_IMG.src = 'assets/ftools.webp?v=1';
function drawFTool(p, px, py, H, dir) {
  const f = FTOOL.get(p.id), u = f ? (performance.now() - f[1]) / 1100 : 2;
  if (f && f[0] === 0 && u <= 1) { if (dir !== 'up') digHoe(p, px, py, H, dir); return; }   // ⛏️ the hoe swing lives in digfx.js (facing up it is drawn behind the body)
  if (f && f[0] === 1 && u <= 1 && canDraw(px, py, dir, u)) return canDrops(px, py, H, dir, u);   // 🚿 the can art pours (the drops still fall)
  if (u > 1 || f[0] === 0) { const hk = p.id === myId && heldTool ? { hoe: 0, wcan: 1 }[heldTool] : undefined; if (hk === undefined) return;   // ✋ resting in the hand
    if (hk === 1 ? canDraw(px, py, dir, null) : hoeRest(px, py, H, dir)) return;   // 🪓🚿 the tool art
    if (!FTOOL_IMG.naturalWidth) return;
    const s = dir === 'left' ? -1 : 1, sz = TS * .55, bob = Math.sin(performance.now() / 380) * .04;
    ctx.save(); ctx.translate(px + s * TS * .26, py - H * .3); ctx.scale(s, 1); ctx.rotate((hk === 0 ? .35 : .1) + bob);
    ctx.drawImage(FTOOL_IMG, hk * 64, 0, 64, 64, -sz * .15, -sz * .85, sz, sz); ctx.restore(); return; }
  if (!FTOOL_IMG.naturalWidth) return;
  const k = f[0], s = dir === 'left' ? -1 : 1, sz = TS * .62, io = x => x < .5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2, fade = Math.min(1, u * 8, (1 - u) * 6);
  let a, lift = 0;
  if (k === 0) {   // ⛏️ hoe: slow wind-up over the head, a quick chop, a small bounce, twice
    const q = (u * 2) % 1; a = q < .55 ? -1.15 * io(q / .55) : q < .7 ? -1.15 + 1.75 * io((q - .55) / .15) : .6 - .2 * Math.sin((q - .7) / .3 * Math.PI);
    lift = q < .55 ? -TS * .08 * io(q / .55) : 0;
  } else if (k === 1) { a = u < .2 ? io(u / .2) * .75 : u < .8 ? .75 + Math.sin(u * 18) * .03 : .75 * (1 - io((u - .8) / .2)); }   // 🚿 can: tip, pour, tip back
  else a = Math.sin(u * Math.PI * 6) * .25 * (1 - u);   // 🌱 seed bag shake
  ctx.save(); ctx.globalAlpha = fade; ctx.translate(px + s * TS * .24, py - H * .36 + lift); ctx.scale(s, 1); ctx.rotate(a);
  ctx.drawImage(FTOOL_IMG, k * 64, 0, 64, 64, -sz * .15, -sz * .85, sz, sz); ctx.restore();
  const gx = px + s * TS * .62, gy = py + TS * .05;   // the ground cell in front
  if (k === 0) { const q = (u * 2) % 1; if (q > .68) { const v = (q - .68) / .32; ctx.save(); ctx.globalAlpha = 1 - v;   // dirt clods fly up at the hit
      for (let j = 0; j < 6; j++) { const ang = -Math.PI / 2 + (j - 2.5) * .45, d = TS * .3 * v; ctx.fillStyle = j % 2 ? '#7a4a28' : '#a06a3c'; ctx.fillRect(gx + Math.cos(ang) * d * s - 2, gy + Math.sin(ang) * d + TS * .4 * v * v - 2, 4, 4); }
      ctx.restore(); } }
  if (k === 1) canDrops(px, py, H, dir, u);
}
function canDrops(px, py, H, dir, u) {   // a curved stream of drops from the spout, little rings where they land
  const s = dir === 'left' ? -1 : 1, gx = px + s * TS * .62, gy = py + TS * .05;
  if (u > .18 && u < .85) {
    const sx = px + s * TS * .62, sy = py - H * .42; ctx.save(); ctx.fillStyle = '#8fd3ff';
    for (let j = 0; j < 7; j++) { const v = ((u * 4 + j / 7) % 1), x = sx + s * TS * .2 * v, y = sy + (gy - sy) * v * v; ctx.globalAlpha = .9 - v * .3; ctx.fillRect(Math.round(x), Math.round(y), 2, 3); }
    ctx.strokeStyle = '#bfe6ff'; ctx.lineWidth = 1; for (let j = 0; j < 2; j++) { const v = (u * 3 + j / 2) % 1; ctx.globalAlpha = 1 - v; ctx.beginPath(); ctx.ellipse(sx + s * TS * .2, gy, 2 + v * TS * .22, 1 + v * TS * .08, 0, 0, Math.PI * 2); ctx.stroke(); }
    ctx.restore(); }
}
// ✋ any bag item in the hand (roster hd): its picture (own image / town art / sprite atlas) or its icon, held out front
const HELD_IMG = new Map();
function heldPic(id) {
  let e = HELD_IMG.get(id); if (e) return e;
  const it = G.items?.[id] || {}, src = ITEM_ART[id] && !it.img ? ITEM_ART[id] : it.img;
  e = src ? { im: Object.assign(new Image(), { src: `assets/${src}.webp` }) } : { spr: it.spr || (ITEM_FISH[id] && G.items[ITEM_FISH[id]]?.spr), icon: it.icon || '📦' };
  HELD_IMG.set(id, e); return e;
}
function drawHeld(p, px, py, H, dir, view) {
  const id = p.hd; if (!id || (p.id === myId && (id === 'hoe' || id === 'wcan'))) return;   // (the farm tools: drawFTool)
  if (FTOOL.has(p.id) && performance.now() - FTOOL.get(p.id)[1] < 1100) return;
  const e = heldPic(id), s = dir === 'left' ? -1 : 1, bob = Math.sin(performance.now() / 380 + (+p.id || 0)) * TS * .015;
  const hh = p.hh && CH_ATLAS?.nwS, sz = hh ? TS * 1.25 : TS * .42;   // 🙌 on the head: bigger, sitting on top of the head (new body, arms raised)
  const x = hh ? px : px + (view === 'side' ? s * TS * .36 : view === 'back' ? -TS * .28 : TS * .3), y = hh ? py - H * .9 + bob : py - H * .19 + bob;
  ctx.save(); if (view === 'back' && !hh) ctx.globalAlpha = .85;
  if (e.im) { if (e.im.naturalWidth) { const k = sz / Math.max(e.im.naturalWidth, e.im.naturalHeight); ctx.drawImage(e.im, x - e.im.naturalWidth * k / 2, y - e.im.naturalHeight * k, e.im.naturalWidth * k, e.im.naturalHeight * k); } }
  else if (e.spr && atlasImg && atlas?.sprites?.[e.spr]) { const r = atlas.sprites[e.spr], k = sz / Math.max(r[2], r[3]); ctx.drawImage(atlasImg, r[0], r[1], r[2], r[3], x - r[2] * k / 2, y - r[3] * k, r[2] * k, r[3] * k); }
  else { ctx.font = `${Math.round(sz * .85)}px 'Apple Color Emoji','Noto Color Emoji',serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom'; ctx.fillText(e.icon, x, y); ctx.textBaseline = 'alphabetic'; }
  ctx.restore();
}
// a garden bed: wooden frame, dark tilled soil in furrows, crops planted in two rows that grow and ripen
function drawPlot(s, px, py, t) {
  const lot = wd?.lots?.[s.lot], isNear = near && near.id === s.id;
  const unlocked = lot && s.n < lot[1], x0 = px - TS * .95, y0 = py - TS * .95, W = TS * 1.9;
  const b = Math.max(3, TS * .09);
  ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(x0 + 3, y0 + 4, W, W);                          // shadow
  ctx.fillStyle = '#8a5a32'; ctx.fillRect(x0, y0, W, W);                                          // wooden frame
  ctx.fillStyle = '#a8733f'; ctx.fillRect(x0, y0, W, b * .6);
  ctx.fillStyle = unlocked ? '#5a3a22' : '#4a3a2e'; ctx.fillRect(x0 + b, y0 + b, W - 2 * b, W - 2 * b);   // soil
  for (let i = 0; i < 4; i++) {                                                                    // furrows
    const fy = y0 + b + (W - 2 * b) * (i + .5) / 4;
    ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.fillRect(x0 + b + 2, fy, W - 2 * b - 4, Math.max(2, TS * .05));
    ctx.fillStyle = 'rgba(255,220,170,.10)'; ctx.fillRect(x0 + b + 2, fy - Math.max(2, TS * .05), W - 2 * b - 4, Math.max(1, TS * .03));
  }
  if (isNear) { ctx.strokeStyle = '#ffc94d'; ctx.lineWidth = 3; ctx.strokeRect(x0 - 2, y0 - 2, W + 4, W + 4); }
  if (!unlocked) { ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(x0, y0, W, W); ctx.fillStyle = '#fff'; ctx.font = `${Math.round(TS * .45)}px 'Apple Color Emoji','Noto Color Emoji',serif`; ctx.fillText(lot ? '🔒' : '', px, py); return; }
  const pl = lot[2][s.n];
  if (!pl) { ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.font = `700 ${Math.round(TS * .6)}px sans-serif`; ctx.fillText('+', px, py); return; }
  const [crop, readyAt] = pl, it = G.items[crop], total = G.crops[crop].grow * 1000;
  const left = readyAt - (Date.now() + clockOff), prog = clamp(1 - left / total, 0, 1);
  const spots = [[-.48, -.35], [0, -.35], [.48, -.35], [-.48, .4], [0, .4], [.48, .4]];
  for (const [dx, dy] of spots) {
    const cx = px + dx * TS, cy = py + dy * TS, sway = Math.sin(t / 600 + dx * 3 + dy) * TS * .02;
    if (left > 0) {                                     // sprout → leafy plant
      const h = TS * (.12 + prog * .38);
      ctx.fillStyle = '#3f8a2a'; ctx.fillRect(cx - 1 + sway, cy - h, 2, h);
      ctx.fillStyle = prog < .5 ? '#7cc843' : '#4fa632';
      ctx.beginPath(); ctx.ellipse(cx - h * .35 + sway, cy - h * .7, h * .38, h * .2, -.5, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.ellipse(cx + h * .35 + sway, cy - h * .85, h * .38, h * .2, .5, 0, 7); ctx.fill();
    } else {                                            // ripe: the crop itself, bobbing a little
      ctx.fillStyle = '#fff'; ctx.font = `${Math.round(TS * .48)}px 'Apple Color Emoji','Noto Color Emoji',serif`; ctx.fillText(it.icon, cx, cy - TS * .12 + Math.sin(t / 260 + dx * 4) * 1.5);
    }
  }
  if (left <= 0) { ctx.fillStyle = '#fff'; ctx.font = `${Math.round(TS * .38)}px 'Apple Color Emoji','Noto Color Emoji',serif`; ctx.fillText('✨', px + TS * .75, py - TS * .8 + Math.sin(t / 200) * 3); }
  else { ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(x0 + b, y0 + W - b - 4, W - 2 * b, 4); ctx.fillStyle = '#9be15d'; ctx.fillRect(x0 + b, y0 + W - b - 4, (W - 2 * b) * prog, 4); }   // growth bar
}
