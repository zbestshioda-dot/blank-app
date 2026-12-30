// 🌊 water: one pixel per tile (colour by depth), stretched with smoothing = shallow-to-deep blends smoothly instead of
// square steps. Built once per area; land pixels hold the shallow colour so the shore side is the lightest.
const inTXA = (tx, ty) => { if (TXA === undefined) TXA = G.areas?.find(a => a.id === 'toxic') || null; return !!TXA && tx >= TXA.x && ty >= TXA.y && tx < TXA.x + TXA.w && ty < TXA.y + TXA.h; };
let WCV = null; const WP = 24;   // WP: how many tiles of open sea the picture carries on past every edge of the map, deeper and deeper
function waterCv(A) {
  if (WCV?.id === A.id) return WCV.c;
  const c = document.createElement('canvas'); const W = c.width = A.w + 2 * WP, H = c.height = A.h + 2 * WP;
  const g = c.getContext('2d'), d = g.createImageData(W, H), P = [[84, 193, 187], [56, 169, 181], [45, 146, 174], [39, 123, 165], [36, 103, 151]];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const X = x - WP, Y = y - WP, x1 = clamp(X, 0, A.w - 1), y1 = clamp(Y, 0, A.h - 1), tx = x1 + A.x, ty = y1 + A.y, off = Math.max(Math.abs(X - x1), Math.abs(Y - y1)), col = G.map.tiles[ty]?.[tx] === 'w' || G.map.tiles[ty]?.[tx] === 'p' && projWalk(tx, ty) ? P[Math.min(4, waterDepth(tx, ty) + off)] : [150, 223, 199], i = (y * W + x) * 4; d.data[i] = col[0]; d.data[i + 1] = col[1]; d.data[i + 2] = col[2]; d.data[i + 3] = 255; }
  g.putImageData(d, 0, 0); WCV = { id: A.id, c }; return c;
}
// paint the smooth water for tiles [tx0..tx1) x [ty0..ty1) at (px, py) (one tile of margin so the blend has no seams)
function waterPaint(A, tx0, ty0, tx1, ty1, px, py) {
  const ax = Math.max(A.x, tx0 - 1), ay = Math.max(A.y, ty0 - 1), bx = Math.min(A.x + A.w, tx1 + 1), by = Math.min(A.y + A.h, ty1 + 1); if (bx <= ax || by <= ay) return;
  const sm = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = true;
  ctx.drawImage(waterCv(A), ax - A.x + WP, ay - A.y + WP, bx - ax, by - ay, px + (ax - tx0) * TS, py + (ay - ty0) * TS, (bx - ax) * TS, (by - ay) * TS);
  ctx.imageSmoothingEnabled = sm;
}
// the open sea past the map's edge (its land comes with the ground pieces, laid over this)
function waterPast(A, x0, y0, x1, y1, X, Y) {
  if (x0 >= A.x && y0 >= A.y && x1 <= A.x + A.w && y1 <= A.y + A.h) return;
  const ax = Math.max(A.x - WP, x0), ay = Math.max(A.y - WP, y0), bx = Math.min(A.x + A.w + WP, x1), by = Math.min(A.y + A.h + WP, y1); ctx.imageSmoothingEnabled = true;
  if (bx > ax && by > ay) ctx.drawImage(waterCv(A), ax - A.x + WP, ay - A.y + WP, bx - ax, by - ay, ax * TS + X, ay * TS + Y, (bx - ax) * TS, (by - ay) * TS);
}
function waterLayer(A, x0, y0, x1, y1, X, Y, tm) {
  let any = false; for (let ty = y0; ty <= y1 && !any; ty++) for (let tx = x0; tx <= x1; tx++) if (G.map.tiles[ty][tx] === 'w') { any = true; break; }
  if (!any || NOFX || ECO && FX_LOW) return;   // (NOFX: no water sparkles)
  // ✨ sparkles that come and go, soft drifting ripple lines (a few per screen; deep water sparkles more)
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
    if (G.map.tiles[ty][tx] !== 'w') continue;
    const px = tx * TS + X, py = ty * TS + Y, dep = waterDepth(tx, ty), hv = hash(tx, ty), ph = Math.sin(tm * 1.5 + tx * .9 + ty * 1.7);
    if (hv < .5) { ctx.fillStyle = `rgba(255,255,255,${.12 + .08 * ph})`; ctx.beginPath(); ctx.ellipse(px + TS * (.45 + ph * .12), py + TS * (.35 + hv * .4), TS * .2, Math.max(1, TS / 30), 0, 0, 7); ctx.fill(); }
    if (dep >= 1 && hv > .72) { const sp = (tm * .9 + hash(ty, tx) * 7) % 5; if (sp < 1) { const a = Math.sin(sp * Math.PI), sx = px + TS * hash(tx + 7, ty), sy = py + TS * hash(tx, ty + 7), r = TS * .09 * a;
      ctx.fillStyle = `rgba(255,255,240,${.85 * a})`; ctx.fillRect(sx - r, sy - .6, r * 2, 1.2); ctx.fillRect(sx - .6, sy - r, 1.2, r * 2); } }   // a twinkle: a little 4-point star
  }
}
function waterDepth(tx, ty) {
  const k = ty * 4096 + tx; let d = depthCache.get(k); if (d !== undefined) return d;
  d = 4; const A = drawArea; if (!A || tx < A.x || ty < A.y || tx >= A.x + A.w || ty >= A.y + A.h) return 4;   // open sea past the map edge
  for (let r = 1; r <= 4 && d === 4; r++) for (let j = -r; j <= r && d === 4; j++) for (let i = -r; i <= r; i++) {
    const x = tx + i, y = ty + j; if (A && (x < A.x || y < A.y || x >= A.x + A.w || y >= A.y + A.h)) continue;   // the map's own edge is open sea
    const c = tileAt(x, y); if (c !== 'w' && c !== ' ') { d = r - 1; break; }
  }
  depthCache.set(k, d); return d;
}
// text widths are measured once per font+text (labels and name tags are redrawn every frame)
const textWCache = new Map();
function textW(text) {
  const k = ctx.font + '|' + text; let w = textWCache.get(k);
  if (w === undefined) { w = ctx.measureText(text).width; if (textWCache.size > 3000) textWCache.clear(); textWCache.set(k, w); }
  return w;
}
// the ground outdoors never changes: bake it into 8x8-tile chunks once and blit those (water stays live for its ripples)
const GCH = 8; const gCache = new Map(); let gKey = '';
// 🌤️ cast shadows of buildings, trees and props are painted into the ground pieces once per game hour (~1 min real time; the sun
// moves slowly), so they cost nothing per frame and phones get them too. People and cars keep live shadows (computers).
// After a sun step the old pieces stay on screen and are redrawn one at a time, at most one every 150 ms, so it never stutters.
// (Tried 12 Dec: shadows as separate pictures laid over the ground each frame: cost 3-6 ms every frame, worse.)
let gSun = '', gBuilt = 0, gRebakeT = 0; const gLast = new Map();
let gNeed = 0;   // pieces on screen + the row/column baked ahead: the cache must keep them all, or it bakes them again and again
const gAhead = { x: 0, y: 0, dx: 0, dy: 0 };
function groundAhead(A, cx0, cy0, cx1, cy1) {   // at most one piece per frame, and only on a frame that baked nothing else
  const g = gAhead, mx = cx0 + cx1 - g.x, my = cy0 + cy1 - g.y; g.x = cx0 + cx1; g.y = cy0 + cy1;
  if (mx || my) { g.dx = Math.sign(mx); g.dy = Math.sign(my); }   // which way the view last moved (in pieces)
  gNeed = IOS ? (cx1 - cx0 + 2) * (cy1 - cy0 + 2) + 2 : (cx1 - cx0 + 3) * (cy1 - cy0 + 3) + 2;   // (an iPhone has less room: only the side you walk to)
  trimGroundCache();   // retire one extra piece per frame after the viewport shrinks
  if (gBuilt) return; if (gJob && gJob.A !== A) gJob = null; if (gJob) { bakeRun(gJob, 2); return; } if (IOS && !g.dx && !g.dy) return;
  const tryAt = (cx, cy) => {   // (pieces past the map's edge too: they carry its land on)
   
    if (gCache.has(A.id + ':' + cx + ',' + cy + '|' + gSun)) return false; gJob = bakeStart(A, cx, cy, A.id + ':' + cx + ',' + cy + '|' + gSun); bakeRun(gJob, 2); return true; };
  const ax = g.dx > 0 ? cx1 + 1 : cx0 - 1, ay = g.dy > 0 ? cy1 + 1 : cy0 - 1;
  if (g.dx) for (let cy = cy0 - (g.dy < 0); cy <= cy1 + (g.dy > 0); cy++) if (tryAt(ax, cy)) return;
  if (g.dy) for (let cx = cx0; cx <= cx1; cx++) if (tryAt(cx, ay)) return;
  if (!IOS) for (let cy = cy0 - 1; cy <= cy1 + 1; cy++) for (let cx = cx0 - 1; cx <= cx1 + 1; cx++) if ((cy < cy0 || cy > cy1 || cx < cx0 || cx > cx1) && tryAt(cx, cy)) return;   // then all round, for when you turn
}
const nightAt = h => clamp((0.2 - Math.cos((h / 24 - 0.5) * Math.PI * 2)) / 1.2, 0, 0.55);
function sunKey(A) { if (NOFX || HALF_ATLAS) return '';   // 📱 phones (16 Dec): no baked sun shadows either: every game hour each piece on screen was baked again (stutter every minute)
    // 🚫 no baked sun shadows: the ground was redrawn every game hour (lag)
  const h = Math.round(hourNow()); return A.kind === 'room' || 1 - nightAt(h) / 0.55 < 0.05 ? '' : String(h); }
// 📱 a piece baked before a picture's sharp file was in shows it blurred: it is baked once more when they have all come (groundChunk)
const SOFTN = new Set(), SOFT = new Map();   // names missing in the piece being baked (decoSpr in ground.js) · piece -> the names it waits for
const gFree = o => { if (o.close) o.close(); else o.width = o.height = 0; };
function clearGroundCache() {
  for (const image of gCache.values()) gFree(image);
  gCache.clear(); gJob = null;
  gLast.clear(); SOFT.clear();
}
function trimGroundCache() {
  if (gCache.size <= Math.max(IOS ? 24 : 28, gNeed)) return;
  const key = gCache.keys().next().value;
  gFree(gCache.get(key));
  gCache.delete(key); SOFT.delete(key);
  gLast.delete(key.slice(0, key.lastIndexOf('|')));
}
function groundChunk(A, cx, cy) {
  const cell = A.id + ':' + cx + ',' + cy, key = cell + '|' + gSun; const c = gCache.get(key);
  if (c && !(gBuilt < 1 && SOFT.get(key)?.filter(n => !bldImg(n)).length === 0)) { gCache.delete(key); gCache.set(key, c); return c; }
  const old = gLast.get(cell), oc = old && gCache.get(old);
  if (oc && (gBuilt >= 1 || performance.now() - gRebakeT < 150)) return oc;   // the sun moved: keep the last piece a moment, one is redrawn per frame (phones hitched redrawing two)
  gBuilt++; if (oc) gRebakeT = performance.now();
  if (!gJob || gJob.key !== key) { const j = bakeStart(A, cx, cy, key); while (!bakeRun(j, 1e9)); }   // on screen and not there yet: now, at once
  else { const j = gJob; while (!bakeRun(j, 1e9)); }   // half done ahead of time: only the rest
  return gCache.get(key);
}
// 🧩 a piece is painted row by row (31 Dec, "lags when walking or riding"): painted whole in one frame it held the picture 20–90 ms each time new ground came near.
// The pieces ahead are painted a few ms a frame (groundAhead), long before they come into view; only a piece that is needed this very frame is finished at once.
let gJob = null;
function bakeStart(A, cx, cy, key) {
  const GD = DPR_LOW ? Math.min(DPR, 1) : DPR, c = document.createElement('canvas'); c.width = c.height = Math.ceil(GCH * TS * GD);   // 🐢 slow phone: the ground is baked at 1x (characters keep the full-sharp screen)
  const g = c.getContext('2d'); g.setTransform(GD, 0, 0, GD, 0, 0); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high";
  return { A, cx, cy, key, c, g, soft: new Set(), it: bakeRows(A, cx * GCH, cy * GCH) };
}
function bakeRun(j, ms) {   // true = finished and kept
  const t = performance.now(); let end = false; SOFTN.clear(); ctx = j.g;   // (its own context: what one row leaves set, the next one finds, as when it was painted in one go)
  try { do end = j.it.next().done; while (!end && performance.now() - t < ms); } catch (e) { if (gJob === j) gJob = null; throw e; } finally { ctx = mainCtx; }
  for (const n of SOFTN) j.soft.add(n);
  if (end) { if (gJob === j) gJob = null; bakeKeep(j); }
  return end;
}
function* bakeRows(A, tx0, ty0) {
  const tx1 = Math.min(tx0 + GCH, A.x + A.w), ty1 = Math.min(ty0 + GCH, A.y + A.h);
  if (A.kind !== 'room' && (tx0 < A.x || ty0 < A.y || tx0 + GCH > A.x + A.w || ty0 + GCH > A.y + A.h))   // past the map's edge: the edge's land carries on (its sea stays live, drawn under the piece)
    for (let ty = ty0; ty < ty0 + GCH; ty++) for (let tx = tx0; tx < tx0 + GCH; tx++) {
      if (tx >= A.x && tx < A.x + A.w && ty >= A.y && (ty < A.y + A.h || A.gateS)) continue;
      if (WOOD[A.id]) {
        const x = (tx - tx0) * TS, y = (ty - ty0) * TS;
        tex(A.toxic ? 'tx_g1' : 'g_grass', tx, ty, x, y);
        if (!A.toxic) fieldDetail('.', tx, ty, x, y);
        continue;
      }
      let ch = G.map.tiles[clamp(ty, A.y, A.y + A.h - 1)][clamp(tx, A.x, A.x + A.w - 1)] === 'w' ? 'w' : G.map.tiles[clamp(ty, A.y + 1, A.y + A.h - 2)][clamp(tx, A.x + 1, A.x + A.w - 2)];
      if (ch === 's' && A.id !== 'town') ch = '.';   // (only the town has a beach at its edge)
      if (ch !== 'w' && !(ch !== 's' && A.kind === 'map' && !A.yard && !A.gyard && tex('g_cliff', tx, ty, (tx - tx0) * TS, (ty - ty0) * TS))) drawTile(ch === 's' ? 's' : '.', tx, ty, (tx - tx0) * TS, (ty - ty0) * TS, 0);   // 🪨 past the map's edge: rock cliffs (12 Dec)
    }
  let wet = false; for (let ty = Math.max(ty0, A.y); ty < ty1 && !wet; ty++) for (let tx = Math.max(tx0, A.x); tx < tx1; tx++) if (G.map.tiles[ty][tx] === 'w') { wet = true; break; }
  if (wet) waterPaint(A, tx0, ty0, tx0 + GCH, ty0 + GCH, 0, 0);
  for (let ty = Math.max(ty0, A.y); ty < ty1; ty++) { for (let tx = Math.max(tx0, A.x); tx < tx1; tx++) { const ch = G.map.tiles[ty][tx]; if (ch !== 'w' && !(ch === 'p' && projWalk(tx, ty)) || inTXA(tx, ty)) drawTile(ch, tx, ty, (tx - tx0) * TS, (ty - ty0) * TS, 0); } yield; }   // 🔋 battery saver: still water baked in, not redrawn every frame
  if (A.gateS) for (const f of [drawTile, drawEdges]) for (let ty = Math.max(ty0, A.y + A.h); ty < ty0 + GCH; ty++) for (let tx = Math.max(tx0, A.x); tx < tx1; tx++) { const sy = A.y + A.h - 2 + (ty - A.y) % 2, px = (tx - tx0) * TS, py = (ty - ty0) * TS; f === drawTile ? f(G.map.tiles[sy][tx], tx, sy, px, py, 0) : f(tx, sy, px, py); }   // a map you enter from the south: its road and lawn carry on past the gate
  for (let ty = Math.max(ty0, A.y); ty < ty1; ty++) { for (let tx = Math.max(tx0, A.x); tx < tx1; tx++) groundDeco(tx, ty, (tx - tx0) * TS, (ty - ty0) * TS); yield; }
  for (let ty = Math.max(ty0, A.y); ty < ty1; ty++) { for (let tx = Math.max(tx0, A.x); tx < tx1; tx++) drawEdges(tx, ty, (tx - tx0) * TS, (ty - ty0) * TS); yield; }
  if (A.kind !== 'room') fallen(A, tx0, ty0);
  if (A.kind !== 'room') for (let ty = Math.max(ty0, A.y) - 1; ty <= ty1; ty++) { for (let tx = Math.max(tx0, A.x) - 1; tx <= tx1; tx++) bigDeco(tx, ty, (tx - tx0) * TS, (ty - ty0) * TS); yield; }   // 🪵 (ground.js) one square past the piece: an item cut by its edge carries on
  woods(A, tx0, ty0);
}   // no curved blending round ponds, beaches and paths (user-set 17 Dec): sandPass/coastPass in ground.js stay unused
function bakeKeep({ A, cx, cy, key, c, g, soft }) {
  const cell = A.id + ':' + cx + ',' + cy, old = gLast.get(cell), oc = old && gCache.get(old);
  if (gSun) bakeShadows(g, c.width, A, cx * GCH, cy * GCH, +gSun);
  if (oc) { gCache.delete(old); gFree(oc); }
  gLast.set(cell, key); if (soft.size) SOFT.set(key, [...soft]); else SOFT.delete(key);
  gCache.set(key, c); trimGroundCache();
  // ⚡ hand the finished piece to the GPU once (ImageBitmap): a phone kept many canvases in slow memory and re-sent them every frame (ground 19 ms, 13 Dec)
  if (window.createImageBitmap) createImageBitmap(c).then(b => { if (gCache.get(key) === c) { gCache.set(key, b); c.width = c.height = 0; } else b.close(); }).catch(() => { });
}
let bakeBuf = null;
function bakeShadows(g, W, A, tx0, ty0, h) {
  if (!atlasImg) return;
  const off = clamp((h - 12) / 6, -1.2, 1.2), k = 0.45 - off * 0.75, d = 0.32 + Math.abs(off) * 0.28, day = 1 - nightAt(h) / 0.55;   // same sun as the live shadows had
  // 🌫️ soft edges (user 12 Dec: hard-edged shadows read as dark squares on the lawn): the shadows are drawn small, then stretched back
  // smoothed. Drawing them small is also ~5x cheaper (a sun step redraws every piece). A tile of margin so pieces meet without a seam.
  const M = Math.ceil(TS * DPR), WB = W + 2 * M, F = Math.max(3, Math.round(TS * DPR / 7)), sw = Math.ceil(WB / F), z = DPR / F;
  if (!bakeBuf) bakeBuf = document.createElement('canvas');
  if (bakeBuf.width !== sw) bakeBuf.width = bakeBuf.height = sw;
  const b = bakeBuf.getContext('2d'); b.setTransform(1, 0, 0, 1, 0, 0); b.clearRect(0, 0, sw, sw); b.imageSmoothingEnabled = true; b.imageSmoothingQuality = 'medium';
  const inA = (x, y) => x >= A.x && x <= A.x + A.w && y >= A.y && y <= A.y + A.h + .5;
  const near = (x, y) => x > tx0 - 16 && x < tx0 + GCH + 16 && y > ty0 - 12 && y < ty0 + GCH + 1;   // a shadow falls down from its foot (~12 tiles sideways, up to ~10 down): things above this piece reach into it
  let n = 0;
  const one = (name, cx, by, sc = 1) => {
    if (!near(cx, by) || !inA(cx, by)) return;
    const s = atlas.sprites[name]; if (!s || FLAT.test(name)) return;
    const w = s[2] / atlas.tile * TS * sc, hh = s[3] / atlas.tile * TS * sc; if (hh < TS * .7) return;
    b.setTransform(z, 0, -k * z, -d * z, ((cx - tx0) * TS * DPR + M) / F, ((by - ty0) * TS * DPR + M) / F);
    const sa = silOf(s); if (sa) b.drawImage(sa, -w / 2, -hh, w, hh); n++;
  };
  for (const e of G.map.buildings) one(homeSprite(e), e.x + e.w / 2, e.y + e.h + .02, e.sc);
  for (const p of G.props) if (!p.z && !p.until && !p.open && !p.rg && !GROUND_PROP.test(p.s)) one(p.s, p.x, p.y, p.sc);   // props that come and go keep no shadow
  for (const tr of G.trees) one(tr[2], tr[0] + .5, tr[1] + 1.05);
  if (!n) return;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.globalAlpha = 0.3 * day; g.drawImage(bakeBuf, 0, 0, sw, sw, -M, -M, sw * F, sw * F); g.restore();
}
let TXA;   // the toxic forest's rect (found once)
// the ground a tile shows: a post / tree / building square takes the ground around it (drawTile and the edge/curve passes agree on it)
// (in town the server knows it: G.map.und, the ground of server/townplan.js under everything; elsewhere it is guessed from the neighbours)
function groundCh(ch, tx, ty) {
  const u = 'ogBT.'.includes(ch) && G.map.und?.[ty]?.[tx]; if (u && u !== ' ') return u;
  if (ch === 'o' && !roomGrid[ty * G.map.w + tx]) { const n = [tileAt(tx - 1, ty), tileAt(tx + 1, ty), tileAt(tx, ty + 1), tileAt(tx, ty - 1)]; ch = [...',kcp'].find(c => n[0] === c && n[1] === c || n[2] === c && n[3] === c) || (n.some(c => ',kcp'.includes(c)) && (() => { const g = n.filter(c => 'ms.f'.includes(c)), k = c => g.filter(x => x === c).length; return g.sort((x, y) => k(y) - k(x))[0]; })()) || [...',kcp'].find(c => n.includes(c)) || (n.filter(c => c === '.').length >= 2 ? '.' : under(tx, ty)); }   // (a lamp on the grass by a road: grass, not a road square) a post inside a pavement keeps it (not the road beside it); a post at its edge stands on the ground (no stone square under temple lamps)
  if (ch === 'B' || ch === 'T') ch = under(tx, ty);
  if (ch === 'o') ch = 'i';
  if (ch === 'g') ch = '.';
  if (ch === 'p' && projWalk(tx, ty)) ch = 'w';   // 🌉 under the Soi 13 bridge: water (the bridge art is the deck)
  if (ch === 's' && pondRim(tx, ty)) ch = '.';
  if (ch === 'c' && lakeWalk(tx, ty)) ch = '.';   // 🌊 the stone walk round the lake / ponds: lawn now (user 20 Dec)   // 🌊 thin sand ring round a pond: lawn, the grassy bank (edges.webp) hangs over the water (user 20 Dec)
  return ch;
}
const wetBy = (x, y) => { for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (tileAt(x + a, y + b) === 'w') return true; return false; };