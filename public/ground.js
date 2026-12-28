'use strict';
// 🌿 ground details (split out of game.js, 12 Dec): zebra crossings, tile materials, painted edge pieces, soft blends,
// the curved beach / lawn / stone lines (curvePass) and the smooth coast (coastPass), lawn + street decorations, drawEdges.
// Everything here is baked into the ground chunks by groundChunk() in game.js. Loaded before game.js (shares its globals).
// ------------------------------------------------------------------ depth: soft tile edges, cast shadows, sunlight
// material of a tile for edge blending (trees and buildings stand on grass)
// 🦓 zebra crossings: a road tile where a pavement line meets the road on both sides (within a 3-tile-wide road) gets painted stripes.
// 'v' = a crossing over a north-south road (stripes run along it), 'h' = over an east-west road. Worked out once per tile.
const ZEBRA = new Map();
const NO_ZEBRA = true;
function zebraAt(tx, ty) {
  if (NO_ZEBRA) return 0;   // 🚫 no zebra crossings (user 17 Dec): plain road
  const k = ty * 4096 + tx; if (ZEBRA.has(k)) return ZEBRA.get(k);
  const P = c => c === ',' || c === 'o' || c === 'g';
  // walk off the road both ways; each side must be pavement that carries on in the same direction (a footpath line, not a kerb)
  const side = (dx, dy) => { let x = tx, y = ty; for (let i = 0; i < 4; i++) { x += dx; y += dy; const c = tileAt(x, y); if (c !== '=') return P(c) && tileAt(x + dx, y + dy) === ',' ? 2 : c === ',' ? 1 : 0; } return 0; };
  const ok = (a, b) => a && b && (a === 2 || b === 2);
  const r = tileAt(tx, ty - 1) === '=' && tileAt(tx, ty + 1) === '=' && ok(side(-1, 0), side(1, 0)) ? 'v'
    : tileAt(tx - 1, ty) === '=' && tileAt(tx + 1, ty) === '=' && ok(side(0, -1), side(0, 1)) ? 'h' : '';
  ZEBRA.set(k, r); return r;
}
const MAT = c => c === '=' ? 'road' : ',ckpm'.includes(c) ? 'pave' : c === 's' ? 'sand' : c === 'w' ? 'water' : c === 'f' ? 'grass' : c === ' ' || c === '#' || c === 'i' || c === 'D' || c === 'o' ? null : 'grass';
let edgeTS = 0; const EDGE = {};
// 🌿 painted edge pieces (tools/cut_edges.py): lawn fringe on paths, grassy banks on ponds, rounded lawn corners
const EDGE_PCS = { fringe: [0, 0, 150, 88], bank: [0, 90, 150, 84], corner: [0, 176, 120, 122] }, EDGE_IMG = new Image();
EDGE_IMG.onload = () => { edgeTS = 0; clearGroundCache(); }; EDGE_IMG.src = 'assets/edges.webp?v=5';
// 🎨 soft blends (user 12 Dec: no cut-and-paste look): a texture drawn through a feathered mask, so grass fades into sand
// and lawn patches melt into each other instead of meeting in tile squares. Masks are made once per zoom; baked with the ground.
const BMASK = {}; let bmTS = 0, bmTmp = null;
function bMask(k) {
  if (bmTS !== TS) { bmTS = TS; for (const x in BMASK) delete BMASK[x]; }
  if (BMASK[k]) return BMASK[k];
  const S = Math.ceil(TS) + 1, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d');
  if (LAWN_K.includes(k[0])) { g.translate(S / 2, S / 2); g.rotate((k[1] & 3) * Math.PI / 2); if (k[1] > 3) g.scale(-1, 1); g.drawImage(KERB_IMG, (13 + LAWN_K.indexOf(k[0])) * 96, 0, 96, 96, -S / 2, -S / 2, S, S); return BMASK[k] = c; }   // 🌿 the lawn's shape over bare earth / a pond corner (lawnOver)
  const id = g.createImageData(S, S), D = id.data, n = (x, y) => (Math.sin(x * 12.99 + y * 78.23) * 43758.5) % 1;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    let a;
    if (k === 'blob') { const dx = (x / S - .5) * 2, dy = (y / S - .5) * 2; a = 1 - Math.hypot(dx, dy); a = Math.max(0, Math.min(1, a * 1.6)); }
    else if (k[0] === 's') { const d = +k[1], t = [y, S - 1 - x, S - 1 - y, x][d] / S; a = 1 - t / .55; }                       // side: 0 top 1 right 2 bottom 3 left
    else { const q = +k[1], cx = q === 1 || q === 2 ? S : 0, cy = q >= 2 ? S : 0; a = 1 - Math.hypot(x - cx, y - cy) / (S * .62); }   // corner 0 TL 1 TR 2 BR 3 BL
    a = Math.max(0, Math.min(1, a)); a = a * a * (3 - 2 * a); a = Math.max(0, Math.min(1, a + (Math.abs(n(x, y)) - .5) * .35 * a * (1 - a) * 4));   // smooth + a little grain at the fade
    D[(y * S + x) * 4 + 3] = a * 255;
  }
  g.putImageData(id, 0, 0); return BMASK[k] = c;
}
function blendTex(name, mask, tx, ty, px, py) {   // draw texture `name` (as it would be at tx,ty) through mask
  const S = Math.ceil(TS) + 1; if (!bmTmp) bmTmp = document.createElement('canvas'); if (bmTmp.width !== S) bmTmp.width = bmTmp.height = S;
  const g = bmTmp.getContext('2d'), keep = ctx; g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, S, S);
  ctx = g; const ok = tex(name, tx, ty, 0, 0); ctx = keep; if (!ok) return;
  g.globalCompositeOperation = 'destination-in'; g.drawImage(bMask(mask), 0, 0); g.globalCompositeOperation = 'source-over';
  ctx.drawImage(bmTmp, Math.floor(px), Math.floor(py));
}
// one small canvas per edge kind, drawn for the top side and rotated for the others
function edgeCanvas(kind) {
  if (edgeTS !== TS) { edgeTS = TS; for (const k in EDGE) delete EDGE[k]; }
  if (EDGE[kind]) return EDGE[kind];
  const S = Math.ceil(TS) + 1, c = document.createElement('canvas'); c.width = S; c.height = S;
  const g = c.getContext('2d'), lin = (h, stops) => { const gr = g.createLinearGradient(0, 0, 0, h); stops.forEach(([o, col]) => gr.addColorStop(o, col)); g.fillStyle = gr; g.fillRect(0, 0, S, h); };
  const px = Math.max(2, Math.round(TS / 16));
  if (kind === 'curbShadow') {          // road below a kerb: the kerb casts a soft shadow onto the asphalt
    lin(TS * .34, [[0, 'rgba(0,0,0,.42)'], [.35, 'rgba(0,0,0,.16)'], [1, 'rgba(0,0,0,0)']]);
  } else if (kind === 'curbLip') {      // pavement next to a road: a raised kerb stone with a lit top and a dark face
    g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(0, 0, S, px * 2);
    g.fillStyle = 'rgba(70,60,50,.55)'; g.fillRect(0, 0, S, px * .8);
    lin(TS * .25, [[0, 'rgba(0,0,0,0)'], [.3, 'rgba(0,0,0,.08)'], [1, 'rgba(0,0,0,0)']]);
  } else if ((kind === 'grassOver' || kind === 'grassSand' || kind === 'bank' || kind === 'corner') && EDGE_IMG.naturalWidth && !SNOW) {   // painted pieces
    const r = EDGE_PCS[kind === 'bank' ? 'bank' : kind === 'corner' ? 'corner' : 'fringe'];
    if (kind === 'corner') { const d = S * .5; g.drawImage(EDGE_IMG, r[0], r[1], r[2], r[3], 0, 0, d, d * r[3] / r[2]); }
    else { const h = S * (kind === 'bank' ? .5 : .46); lin(h * 1.25, [[0, 'rgba(30,22,8,0)'], [.7, 'rgba(30,22,8,.16)'], [1, 'rgba(30,22,8,0)']]); g.drawImage(EDGE_IMG, r[0], r[1], r[2], r[3], 0, -1, S, h); }
  } else if (kind === 'bank' || kind === 'corner') {   // picture not here yet: nothing
  } else if (kind === 'grassOver' || kind === 'grassSand') {   // lawn beside a path / sand: a straight edge, the lawn sits a step higher and casts a soft shadow (user 12 Dec: no ragged lip)
    lin(TS * .3, SNOW ? [[0, 'rgba(90,110,150,.3)'], [1, 'rgba(90,110,150,0)']] : [[0, 'rgba(40,30,10,.42)'], [.35, 'rgba(40,30,10,.16)'], [1, 'rgba(40,30,10,0)']]);
    g.fillStyle = 'rgba(30,22,8,.35)'; g.fillRect(0, 0, S, Math.max(1, px * .5));   // the dark crease where the step meets the ground
  } else if (kind === 'shore') {        // water next to land: a light shallow band with a foam line at the edge
    lin(TS * .3, [[0, 'rgba(170,230,240,.32)'], [.4, 'rgba(120,200,230,.12)'], [1, 'rgba(120,200,230,0)']]);   // light: a strong band showed tile steps
    // (unused now: coastPass draws the shore)
  } else if (kind === 'grassLift') {    // grass next to a lower surface: a lit lip so the lawn reads as raised
    lin(TS * .16, [[0, 'rgba(255,255,210,.34)'], [1, 'rgba(255,255,210,0)']]);
  }
  return EDGE[kind] = c;
}
// 🏖️ beach meets lawn / pavement along a smooth curve, not tile steps (user 12 Dec). A softened grid (top material 1,
// sand 0) is read between tile centres; the top material shows where it is over ½. Only tiles with both nearby are touched.
// Pavement corners are only cut toward sand (lawn-side edges keep their painted fringe). Baked with the ground piece.
// the ground each square shows (a lamp post / tree / building square takes the ground around it, as drawTile paints it),
// worked out once per map: the edges and curves used the raw map letter, so a post on a path left a square hole in its edge
const GAT = new Map(); let gatMap = null;
function gAt(x, y) { if (gatMap !== G.map) { gatMap = G.map; GAT.clear(); } const k = y * 4096 + x; let v = GAT.get(k); if (v === undefined) { v = groundCh(tileAt(x, y), x, y); GAT.set(k, v); } return v; }
const PAVE_TEX = { c: 'g_cobble', k: 'g_terracotta', m: 'g_dirt' };   // m = dirt: park paths, pig yard (12 Dec)
const sandBy = (x, y) => { for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (MAT(gAt(x + a, y + b)) === 'sand') return true; return false; };   // stones by the beach: curved, no fringes
const lone = (x, y) => { for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (PAVE_TEX[gAt(x + a, y + b)] && !sandBy(x + a, y + b)) return true; return false; };   // a lawn square touching fringed stones: no stone curve over it   // (not ',' pavements: they line roads, kept straight)
function sandPass(A, tx0, ty0, c) {
  let sd = false; for (let y = ty0 - 2; y < ty0 + GCH + 2 && !sd; y++) for (let x = tx0 - 2; x < tx0 + GCH + 2; x++) if (MAT(gAt(Math.max(0, Math.min(G.map.w - 1, x)), Math.max(0, Math.min(G.map.h - 1, y)))) === 'sand') { sd = true; break; }
  if (!sd) return;   // ⚡ no beach near this piece: both curves have nothing to do (the setup alone cost ~30 ms on a slow phone)
  curvePass(tx0, ty0, c, ch => MAT(ch) === 'grass' ? 'g_grass' : '', ch => MAT(ch) === 'sand' ? 'g_sand' : '', ch => { const m = MAT(ch); return m === 'grass' ? 1 : m === 'sand' || m === 'water' ? 0 : .5; }, false);
  curvePass(tx0, ty0, c, ch => PAVE_TEX[ch] || '', ch => { const m = MAT(ch); return m === 'sand' ? 'g_sand' : m === 'grass' ? 'g_grass' : ''; }, ch => PAVE_TEX[ch] ? 1 : MAT(ch) === 'grass' || MAT(ch) === 'sand' || MAT(ch) === 'water' ? 0 : .5, true);
}
function curvePass(tx0, ty0, c, topT, botT, val, onlySand) {
  const N = GCH + 4, ox = tx0 - 2, oy = ty0 - 2, V = new Float32Array(N * N), kind = new Uint8Array(N * N), tn = new Array(N * N).fill(''), bn = new Array(N * N).fill('');   // kind 1 top 2 bottom
  const at = (x, y) => gAt(Math.max(0, Math.min(G.map.w - 1, x)), Math.max(0, Math.min(G.map.h - 1, y)));
  let any = false;
  // stones: rounded only by the beach (there drawEdges paints no fringes); along a lawn alone they keep the painted grass fringe
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const ch = at(ox + i, oy + j), k = j * N + i; V[k] = val(ch); if (inTXA(ox + i, oy + j)) continue; if (topT(ch)) { if (onlySand && !sandBy(ox + i, oy + j)) continue; kind[k] = 1; tn[k] = topT(ch); } else if (botT(ch)) { if (onlySand && MAT(ch) === 'grass' && lone(ox + i, oy + j)) continue; kind[k] = 2; bn[k] = botT(ch); any = true; } }
  if (!any) return;
  const near = new Uint8Array(N * N), B = new Float32Array(N * N), vv = (i, j) => V[Math.max(0, Math.min(N - 1, j)) * N + Math.max(0, Math.min(N - 1, i))];
  let mixed = false;
  for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) {
    const k = j * N + i; let s = 0, t1 = 0, t2 = 0;
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { s += vv(i + a, j + b) * (a ? 1 : 2) * (b ? 1 : 2); const kk = (j + b) * N + i + a; if (kind[kk] === 1) { t1 = 1; if (!tn[k] || !(a && b)) tn[k] = tn[k] || tn[kk]; } if (kind[kk] === 2) { t2 = 1; if (!bn[k]) bn[k] = bn[kk]; } }
    B[k] = s / 16; near[k] = kind[k] && t1 && t2 ? 1 : 0; if (near[k] && j >= 2 && i >= 2 && j < GCH + 2 && i < GCH + 2) mixed = true;
  }
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (!j || !i || j === N - 1 || i === N - 1) B[j * N + i] = V[j * N + i];
  if (!mixed) return;
  const U = TS * DPR, keep = ctx, cg = c.getContext('2d');
  const kn = new Array(N * N).fill(''); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const ch = at(ox + i, oy + j); if (kind[j * N + i] === 2) kn[j * N + i] = botT(ch); else if (ch === 'w') kn[j * N + i] = 'g_sand'; else if (onlySand && ch === 'p') kn[j * N + i] = 'mix'; else if (!onlySand && PAVE_TEX[ch]) kn[j * N + i] = 'g_sand'; }   // water next door: the cut shows sand (the shore covers it) · a jetty: no block
  let G2 = null; if (onlySand) { G2 = new Float32Array(N * N); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { let s = 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const m = MAT(at(ox + Math.max(0, Math.min(N - 1, i + a)), oy + Math.max(0, Math.min(N - 1, j + b)))); s += (m === 'grass' ? 1 : m === 'sand' || m === 'water' ? 0 : .5) * (a ? 1 : 2) * (b ? 1 : 2); } G2[j * N + i] = s / 16; } }
  const F2 = (x, y) => { x -= .5; y -= .5; const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, b = (a, c) => G2[(j + c) * N + i + a]; return (b(0, 0) * (1 - fx) + b(1, 0) * fx) * (1 - fy) + (b(0, 1) * (1 - fx) + b(1, 1) * fx) * fy; };
  const F = (x, y) => { x -= .5; y -= .5; const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, b = (a, c) => B[(j + c) * N + i + a]; return (b(0, 0) * (1 - fx) + b(1, 0) * fx) * (1 - fy) + (b(0, 1) * (1 - fx) + b(1, 1) * fx) * fy; };
  const soft = onlySand ? .05 : .1;   // pavement: a crisper edge than lawn
  // only the touched tiles are worked on, one tile-sized buffer at a time (a whole-chunk pass was 4x slower to bake on phones)
  for (let j = 2; j < GCH + 2; j++) for (let i = 2; i < GCH + 2; i++) {
    const k = j * N + i; if (!near[k] || (kind[k] === 1 && !tn[k])) continue;
    const x0 = Math.floor((i - 2) * U), y0 = Math.floor((j - 2) * U), w = Math.min(c.width, Math.ceil((i - 1) * U)) - x0, h = Math.min(c.height, Math.ceil((j - 1) * U)) - y0; if (w <= 0 || h <= 0) continue;
    const ck = (onlySand ? 'P' : 'S') + (ox + i) + ',' + (oy + j), hit = pcGet(ck) || pcPre(ck, ox + i, oy + j, w, h);
    if (hit) { cg.save(); cg.setTransform(1, 0, 0, 1, 0, 0); cg.drawImage(hit, x0, y0); cg.restore(); continue; }
    const bot = {}, lay = (n, name) => { const g = tileBuf(n, w, h); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); g.setTransform(DPR, 0, 0, DPR, -x0, -y0); ctx = g; tex(name, ox + i, oy + j, (i - 2) * TS, (j - 2) * TS); ctx = keep; return g; };
    const getBot = nm => bot[nm] || (bot[nm] = lay(1 + Object.keys(bot).length, nm).getImageData(0, 0, w, h).data);
    const ga = lay(0, kind[k] === 1 ? tn[k] : tn[k] || ''), IA = ga.getImageData(0, 0, w, h), Da = IA.data;
    if (kind[k] === 2 && !tn[k]) continue;
    const Db2 = onlySand && kind[k] === 1 ? new Uint8ClampedArray(w * h * 4) : null;
    for (let y = 0; y < h; y++) {
      const wy = (y0 + y + .5) / U + 2, tj = Math.floor(wy);
      for (let x = 0; x < w; x++) {
        const wx = (x0 + x + .5) / U + 2, ti = Math.floor(wx), q = (y * w + x) * 4;
        if (ti !== i || tj !== j) { Da[q + 3] = 0; continue; }
        let Db;
        if (kind[k] === 1) {   // a top tile: what shows where its corner is cut = the ground on that side (sand first); nothing if a road is there
          const sx = wx - ti < .5 ? -1 : 1, sy = wy - tj < .5 ? -1 : 1, nb = [k + sx, k + sy * N, k + sx + sy * N];
          if (nb.some(kk => !kind[kk] && !kn[kk])) { Da[q + 3] = 0; continue; }
          if (onlySand) {   // the ground under a cut stone: lawn or sand along the same soft curve as elsewhere
            const g2 = (F2(wx, wy) - .5) * 2 + Math.sin(wx * 37.1 + wy * 11.7) * Math.sin(wy * 29.3 - wx * 7.9) * .05; let t = Math.max(0, Math.min(1, (g2 + .1) / .2)); t = t * t * (3 - 2 * t);
            const Gg = getBot('g_grass'), Gs = getBot('g_sand'); for (let ch = 0; ch < 3; ch++) Db2[q + ch] = Gg[q + ch] * t + Gs[q + ch] * (1 - t); Db = Db2;
          } else { const nm = nb.map(kk => kn[kk]).find(v => v === 'g_sand') || nb.map(kk => kn[kk]).find(v => v && v !== 'mix'); if (!nm) { Da[q + 3] = 0; continue; } Db = getBot(nm); }
        }
        const n = onlySand ? 0 : Math.sin(wx * 37.1 + wy * 11.7) * Math.sin(wy * 29.3 - wx * 7.9), d = (F(wx, wy) - .5) * 2 + n * .05;   // + top side, - sand side (lawn a little ragged)
        let a = Math.max(0, Math.min(1, (d + soft) / (soft * 2))); a = a * a * (3 - 2 * a);
        const sh = d < 0 && d > -.12 ? (onlySand ? .3 : .18) * (1 + d / .12) : 0;   // shade on the sand just under the raised edge
        if (kind[k] === 1) { if (a > .996) { Da[q + 3] = 0; continue; } for (let ch = 0; ch < 3; ch++) Da[q + ch] = Db[q + ch] * (1 - sh); Da[q + 3] = 255 * (1 - a); }   // top tile: sand where the curve says sand
        else { const al = a + sh * (1 - a); if (al < .004) { Da[q + 3] = 0; continue; } for (let ch = 0; ch < 3; ch++) Da[q + ch] = Da[q + ch] * a / al; Da[q + 3] = 255 * al; }   // sand tile: the top where the curve says top
      }
    }
    ga.putImageData(IA, 0, 0); const out = pcPut(ck, ga.canvas, w, h); cg.save(); cg.setTransform(1, 0, 0, 1, 0, 0); cg.drawImage(out, x0, y0); cg.restore();
  }
}
// 🗃️ a finished tile of a pass is kept (it never changes with the sun), so re-baking a ground piece for a new sun angle
// only copies it: the per-pixel work runs once per tile per zoom. Oldest dropped past ~16 MB (a few screens of shore).
const PCACHE = new Map(); let pcKey = '', PCOLLECT = null;
function pcGet(k) { const z = TS + 'x' + DPR; if (z !== pcKey) { pcKey = z; PCACHE.clear(); } const v = PCACHE.get(k); if (v) { PCACHE.delete(k); PCACHE.set(k, v); } return v; }
function pcPut(k, src, w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(src, 0, 0, w, h, 0, 0, w, h); PCACHE.set(k, c);
  if (PCOLLECT) { const d = document.createElement('canvas'); d.width = w; d.height = h; d.getContext('2d').drawImage(c, 0, 0); PCOLLECT.set(k, d); }
  if (PCACHE.size > Math.max(120, 16e6 / (4 * w * h))) { const o = PCACHE.keys().next().value, oc = PCACHE.get(o); PCACHE.delete(o); oc.width = oc.height = 0; }
  return c;
}
// 🧊 phones: the curved shore / path tiles come pre-baked (tools/bake_curves.js -> assets/gcurve/<n>.webp + gcurve.json), so walking
// into a new place only copies them instead of the per-pixel blend (25-75 ms a ground piece on a fast PC, far more on a phone).
// Each tile carries a fingerprint of the ground round it: if the map changed there, it is blended live as before.
let GCP;   // undefined = not asked yet · null = none · { u, n, k: { key: [sheet, slot, sig] }, img: [] }
const GC_R = 3;
function gcSig(x, y) { let h = 2166136261; for (let b = -GC_R; b <= GC_R; b++) for (let a = -GC_R; a <= GC_R; a++) { const s = String(gAt(Math.max(0, Math.min(G.map.w - 1, x + a)), Math.max(0, Math.min(G.map.h - 1, y + b)))) + (inTXA(x + a, y + b) ? '!' : ''); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= 124; h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); }
function pcPre(k, x, y, w, h) {
  if (!HALF_ATLAS || PCOLLECT || SNOW) return null;
  if (GCP === undefined) { GCP = null; fetch(`assets/gcurve.json?v=${AV}`).then(r => r.ok ? r.json() : null).then(j => { if (j) GCP = { ...j, img: [] }; }).catch(() => { }); return null; }
  const e = GCP?.k[k]; if (!e) return null;
  let im = GCP.img[e[0]];
  if (!GCP.gc) GCP.gc = setInterval(() => { const t = performance.now(); GCP.img.forEach((m, i) => { if (m && m.ok && t - m.used > 20e3) { m.src = ''; GCP.img[i] = null; } }); }, 10e3);   // a sheet not used for 20 s goes (its tiles stay in the piece cache)
  if (!im) { im = GCP.img[e[0]] = new Image(); im.onload = () => (im.decode ? im.decode() : Promise.resolve()).then(() => { im.ok = 1; }, () => { im.ok = 1; }); im.src = `assets/gcurve/${e[0]}.webp?v=${AV}`; }
  im.used = performance.now(); if (!im.ok || e[2] !== gcSig(x, y)) return null;
  const u = GCP.u, c = document.createElement('canvas'); c.width = w; c.height = h;
  c.getContext('2d').drawImage(im, (e[1] % GCP.n) * u, Math.floor(e[1] / GCP.n) * u, u, u, 0, 0, w, h); PCACHE.set(k, c); return c;
}
// 🧪 tools/bake_curves.js: blend every curved tile of every outdoor place at a phone's size and hand back the sheets
function gcBake(u = 96, n = 8) {
  const o = [TS, DPR, DPR_LOW, drawArea], got = new Map(); TS = u / 2; DPR = 2; DPR_LOW = false; PCOLLECT = got; PCACHE.clear(); pcKey = TS + 'x' + DPR; clearGroundCache();
  try { for (const A of G.areas) { if (A.kind === 'room') continue; drawArea = A; for (let cy = Math.floor(A.y / GCH); cy < Math.ceil((A.y + A.h) / GCH); cy++) for (let cx = Math.floor(A.x / GCH); cx < Math.ceil((A.x + A.w) / GCH); cx++) { gBuilt = 0; groundChunk(A, cx, cy); } } }
  finally { PCOLLECT = null; [TS, DPR, DPR_LOW, drawArea] = o; PCACHE.clear(); pcKey = ''; clearGroundCache(); }
  const keys = [...got.keys()], per = n * n, k = {}, sheets = [];
  for (let s = 0; s * per < keys.length; s++) {
    const part = keys.slice(s * per, (s + 1) * per), rows = Math.ceil(part.length / n), c = document.createElement('canvas'); c.width = n * u; c.height = rows * u; const g = c.getContext('2d');
    part.forEach((key, i) => { const m = key.match(/(-?\d+),(-?\d+)$/); g.drawImage(got.get(key), (i % n) * u, Math.floor(i / n) * u, u, u); k[key] = [s, i, gcSig(+m[1], +m[2])]; });
    sheets.push(c.toDataURL('image/webp', .9));
  }
  return { json: { u, n, k }, sheets };
}
// tile-sized scratch canvases for the passes above (n = which one)
const TBUF = [];
function tileBuf(n, w, h) { let b = TBUF[n]; if (!b) b = TBUF[n] = document.createElement('canvas'); if (b.width < w || b.height < h) { b.width = Math.max(b.width, w); b.height = Math.max(b.height, h); } return b.getContext('2d', { willReadFrequently: true }); }
// 🏖️ the coast as one smooth curve (user 12 Dec: no stair steps). Each tile is 1 (water) or 0 (land); the grid is softened
// 3x3 and read between tile centres, and the water shows where that field is over ½: straight shores stay on the tile line,
// corners round off. Paths, roads and buildings stay hard (bridges/jetties keep their shape). Baked with the ground piece.
function coastPass(A, tx0, ty0, c) {
  let wt = false; for (let y = ty0 - 2; y < ty0 + GCH + 2 && !wt; y++) for (let x = tx0 - 2; x < tx0 + GCH + 2; x++) if (tileAt(Math.max(0, Math.min(G.map.w - 1, x)), Math.max(0, Math.min(G.map.h - 1, y))) === 'w') { wt = true; break; }
  if (!wt) return;   // ⚡ no water near: nothing to curve
  const N = GCH + 4, ox = tx0 - 2, oy = ty0 - 2, W = new Float32Array(N * N), hard = new Uint8Array(N * N), lk = new Array(N * N).fill('');
  const at = (x, y) => gAt(Math.max(0, Math.min(G.map.w - 1, x)), Math.max(0, Math.min(G.map.h - 1, y)));
  let mixed = false;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const ch = at(ox + i, oy + j), m = MAT(ch); W[j * N + i] = ch === 'w' ? 1 : 0; hard[j * N + i] = m !== 'water' && m !== 'grass' && m !== 'sand' ? 1 : 0; }
  const B = new Float32Array(N * N), wv = (i, j) => W[Math.max(0, Math.min(N - 1, j)) * N + Math.max(0, Math.min(N - 1, i))];
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    let s = 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) s += wv(i + a, j + b) * (a ? 1 : 2) * (b ? 1 : 2);
    B[j * N + i] = s / 16; if (j > 0 && j < N - 1 && i > 0 && i < N - 1 && s % 16) mixed = true;
  }
  if (!mixed) return;
  // land under the water tiles the curve gives back to the shore: the grass / sand next to it
  for (let j = 2; j < GCH + 2; j++) for (let i = 2; i < GCH + 2; i++) {
    const k = j * N + i; if (!W[k] || B[k] > .999) continue;
    for (const [a, b] of [[0, -1], [1, 0], [0, 1], [-1, 0], [-1, -1], [1, -1], [1, 1], [-1, 1]]) { const ch = at(ox + i + a, oy + j + b), m = MAT(ch); if (m === 'sand') { lk[k] = ch; break; } if (m === 'grass' && !lk[k]) lk[k] = ch; }
    const tx = ox + i, ty = oy + j; if (lk[k] && tx >= A.x && ty >= A.y && tx < A.x + A.w && ty < A.y + A.h) { const px = (tx - tx0) * TS, py = (ty - ty0) * TS; ctx.save(); ctx.beginPath(); ctx.rect(px, py, TS, TS); ctx.clip(); drawTile(lk[k], tx, ty, px, py, 0); ctx.restore(); }   // clipped: its 1px overlap would show as a line on the open water next to it
  }
  const U = TS * DPR, keep = ctx, cg = c.getContext('2d'), fw = .07, px1 = 1 / U;
  const F = (x, y) => { x -= .5; y -= .5; const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, b = (a, c) => B[(j + c) * N + i + a]; return (b(0, 0) * (1 - fx) + b(1, 0) * fx) * (1 - fy) + (b(0, 1) * (1 - fx) + b(1, 1) * fx) * fy; };
  for (let j = 2; j < GCH + 2; j++) for (let i = 2; i < GCH + 2; i++) {   // only tiles the shore line runs through (open water is already painted, dry land needs nothing)
    const k = j * N + i; if (hard[k] || !W[k] && B[k] < .001 || B[k] > .999 || W[k] && !lk[k]) continue;
    const x0 = Math.floor((i - 2) * U), y0 = Math.floor((j - 2) * U), w = Math.min(c.width, Math.ceil((i - 1) * U)) - x0, h = Math.min(c.height, Math.ceil((j - 1) * U)) - y0; if (w <= 0 || h <= 0) continue;
    const ck = 'C' + A.id + ':' + (ox + i) + ',' + (oy + j), hit = pcGet(ck) || pcPre(ck, ox + i, oy + j, w, h);
    if (hit) { cg.save(); cg.setTransform(1, 0, 0, 1, 0, 0); cg.drawImage(hit, x0, y0); cg.restore(); continue; }
    const g = tileBuf(0, w, h); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); g.setTransform(DPR, 0, 0, DPR, -x0, -y0);
    ctx = g; waterPaint(A, ox + i - 1, oy + j - 1, ox + i + 2, oy + j + 2, (i - 3) * TS, (j - 3) * TS); ctx = keep;
    const img = g.getImageData(0, 0, w, h), D = img.data;
    for (let y = 0; y < h; y++) {
      const wy = (y0 + y + .5) / U + 2;
      for (let x = 0; x < w; x++) {
        const wx = (x0 + x + .5) / U + 2, q = (y * w + x) * 4;
        // (the 1px seam row into the next tile is worked out too: the field is the same for both, and leaving it out showed the land under it as a line)
        const d = (F(wx, wy) - .5) * 2;                                                 // ~ tiles from the shore line (+ water, - land)
        if (d < -fw * 3) { D[q + 3] = 0; continue; }
        if (d < 0) { const t = Math.min(1, -d / px1 / 1.2); if (t >= 1) { D[q] = 70; D[q + 1] = 52; D[q + 2] = 30; D[q + 3] = 30 * (1 - (-d - fw) / (fw * 2)) * (-d > fw ? 1 : -d / fw); continue; } D[q + 3] *= 1 - t; continue; }   // wet sand band, then the anti-aliased edge
        let r = D[q], gg = D[q + 1], bb = D[q + 2]; const sh = Math.max(0, 1 - d / .35) * .3, fo = d < fw ? .6 * (1 - Math.abs(d / fw - .5) * 2) : 0;   // shallow light band + foam line
        r += (175 - r) * sh; gg += (232 - gg) * sh; bb += (242 - bb) * sh; r += (255 - r) * fo; gg += (255 - gg) * fo; bb += (255 - bb) * fo;
        D[q] = r; D[q + 1] = gg; D[q + 2] = bb;
      }
    }
    g.putImageData(img, 0, 0); const out = pcPut(ck, g.canvas, w, h); cg.save(); cg.setTransform(1, 0, 0, 1, 0, 0); cg.drawImage(out, x0, y0); cg.restore();
  }
}
// 🌼 a little life on the lawns: a few tiny flowers, pebbles and grass tufts (snow: soft drifts and glints). Baked, ~1 tile in 5.
// 🛣️ streets that look used: hairline cracks, oil stains and patched asphalt on roads; cracks, fallen leaves and damp
// patches on pavements. Baked with the ground, ~1 tile in 6.
function streetDeco(road, tx, ty, px, py) {
  const hv = hash(tx * 5 + 3, ty * 7 + 1); if (hv > .17) return;
  const q = i => hash(tx * 13 + i, ty * 17 + i * 5), S = TS, kind = Math.floor(q(0) * 3), x = px + S * (.2 + .6 * q(1)), y = py + S * (.2 + .6 * q(2));
  if (kind === 0) {   // a crack: a few kinked hairlines
    ctx.strokeStyle = road ? 'rgba(15,15,25,.45)' : 'rgba(70,60,50,.35)'; ctx.lineWidth = Math.max(1, S / 40); ctx.beginPath(); ctx.moveTo(x, y);
    let cx = x, cy = y, a = q(3) * 6.28; for (let i = 0; i < 4; i++) { a += (q(i + 4) - .5) * 1.4; cx += Math.cos(a) * S * .12; cy += Math.sin(a) * S * .12; ctx.lineTo(cx, cy); if (i === 1) { ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a + 1) * S * .08, cy + Math.sin(a + 1) * S * .08); ctx.moveTo(cx, cy); } }
    ctx.stroke();
  } else if (kind === 1) {   // road: an oil stain · pavement: a damp patch
    ctx.fillStyle = road ? 'rgba(10,8,20,.22)' : 'rgba(60,70,90,.13)'; ctx.beginPath(); ctx.ellipse(x, y, S * (.16 + q(5) * .1), S * (.09 + q(6) * .05), q(7) * 3, 0, 7); ctx.fill();
    if (road) { ctx.fillStyle = 'rgba(140,90,200,.08)'; ctx.beginPath(); ctx.ellipse(x - S * .03, y - S * .02, S * .08, S * .04, q(7) * 3, 0, 7); ctx.fill(); }   // the oily rainbow sheen
  } else if (road && q(8) < .35) {   // recessed drain cover, baked once with the road
    ctx.fillStyle = '#474954';
    ctx.fillRect(x - S * .16, y - S * .11, S * .32, S * .22);
    ctx.fillStyle = '#91939a';
    for (let i = -2; i <= 2; i++) ctx.fillRect(x + S * (i * .06 - .014), y - S * .09, S * .028, S * .18);
  } else if (road) {   // a patched square of newer asphalt
    const w = S * (.25 + q(8) * .2), h = S * (.18 + q(9) * .15); ctx.fillStyle = 'rgba(25,25,35,.25)'; ctx.fillRect(x - w / 2, y - h / 2, w, h); ctx.strokeStyle = 'rgba(0,0,0,.2)'; ctx.lineWidth = 1; ctx.strokeRect(x - w / 2, y - h / 2, w, h);
  } else if (SEA.k !== 'w') {   // fallen leaves
    for (let i = 0; i < 3; i++) { ctx.save(); ctx.translate(x + (q(i + 10) - .5) * S * .4, y + (q(i + 13) - .5) * S * .3); ctx.rotate(q(i + 16) * 6.28); ctx.fillStyle = ['#c98a3a', '#d9a441', '#9c6b2f'][i]; ctx.beginPath(); ctx.ellipse(0, 0, S * .05, S * .025, 0, 0, 7); ctx.fill(); ctx.restore(); }
  }
}
function groundDeco(tx, ty, px, py) {
  const c0 = tileAt(tx, ty);
  if ((c0 === '=' && !zebraAt(tx, ty) || ',ckp'.includes(c0) && c0) && !inTXA(tx, ty) && !roomGrid[ty * G.map.w + tx]) return streetDeco(c0 === '=', tx, ty, px, py);
  if (MAT(tileAt(tx, ty)) !== 'grass' || !'.f'.includes(tileAt(tx, ty)) || gAt(tx, ty) !== c0 || inTXA(tx, ty) || roomGrid[ty * G.map.w + tx]) return;
  const hv = hash(tx * 3 + 1, ty * 5 + 2); if (hv > .2) return;
  const q = i => hash(tx * 7 + i, ty * 11 + i * 3), S = TS, kind = Math.floor(q(0) * 3), n = 2 + Math.floor(q(1) * 3);
  for (let i = 0; i < n; i++) {
    const x = px + S * (.15 + .7 * q(i + 2)), y = py + S * (.15 + .7 * q(i + 9)), z = S * (.03 + .02 * q(i + 4));
    if (SEA.k === 'w') {
      if (kind < 2) { ctx.fillStyle = 'rgba(150,165,215,.35)'; ctx.beginPath(); ctx.ellipse(x, y + z * .8, z * 3, z * 1.1, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#fbfdff'; ctx.beginPath(); ctx.ellipse(x, y, z * 2.6, z * 1.1, 0, 0, 7); ctx.fill(); }
      else { ctx.fillStyle = 'rgba(255,255,255,.95)'; ctx.fillRect(x - z, y - .5, z * 2, 1); ctx.fillRect(x - .5, y - z, 1, z * 2); }
    } else if (kind === 0) {   // flowers
      if (SEA.k === 'a') continue;   // (no flowers under the orange leaves)
      const col = ['#fff6e0', '#ffd84a', '#ff9bc0', '#c9a6ff'][Math.floor(q(i + 6) * 4)];
      ctx.fillStyle = 'rgba(40,80,20,.35)'; ctx.fillRect(x - .5, y, 1, z * 2);
      ctx.fillStyle = col; for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.arc(x + Math.cos(k * 1.57) * z * .8, y + Math.sin(k * 1.57) * z * .8, z * .7, 0, 7); ctx.fill(); }
      ctx.fillStyle = '#f5a623'; ctx.beginPath(); ctx.arc(x, y, z * .45, 0, 7); ctx.fill();
    } else if (kind === 1) {   // pebbles
      ctx.fillStyle = 'rgba(40,30,70,.25)'; ctx.beginPath(); ctx.ellipse(x + z * .3, y + z * .5, z * 1.5, z * .8, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#9a9488'; ctx.beginPath(); ctx.ellipse(x, y, z * 1.4, z * .9, 0, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(255,250,230,.6)'; ctx.beginPath(); ctx.ellipse(x - z * .4, y - z * .3, z * .5, z * .3, 0, 0, 7); ctx.fill();
    } else {   // a grass tuft
      ctx.strokeStyle = (SEA_TUFT[SEA.k] || SEA_TUFT.r)[q(i + 5) < .5 ? 0 : 1]; ctx.lineWidth = Math.max(1, S / 28); ctx.beginPath();
      for (let k = -1; k <= 1; k++) { ctx.moveTo(x + k * z, y + z * 1.5); ctx.quadraticCurveTo(x + k * z * 1.2, y, x + k * z * 2, y - z * 1.6); } ctx.stroke();
    }
  }
}
function edgeDraw(kind, side, px, py) {
  const c = edgeCanvas(kind), S = c.width;
  if (side === 0) { ctx.drawImage(c, px, py); return; }
  ctx.save(); ctx.translate(px + S / 2, py + S / 2); ctx.rotate(side * Math.PI / 2); ctx.drawImage(c, -S / 2, -S / 2); ctx.restore();
}
// 🌊 pond banks (user 20 Dec): pieces cut from the ground sheet by tools/cut_bank.py, one water tile each:
// T0 T1 cliff under a lawn · L/R lawn beside · (B: lawnOver draws the lawn below) · CUL/CUR lawn only on the upper diagonal · KUR/KUL lawn above and beside
const BANK_IMG = new Image(), BANK_K = ['T0', 'T1', 'T2', 'L', 'R', 'B', 'CUL', 'CUR', 'KUR', 'KUL'];
BANK_IMG.onload = () => { seaGround(); clearGroundCache(); }; BANK_IMG.src = 'assets/bank.webp?v=1';
// Keep the accents inside the middle of each side, clear of corner masks.
function vergeDetail(tx, ty, px, py, side, pond, toxic) {
  const t = hash(tx + side * 13, ty - 7) * 2;
  const winter = SEA.k === 'w' && !toxic;
  ctx.save();
  ctx.translate(px + TS / 2, py + TS / 2);
  ctx.rotate(side * Math.PI / 2);
  ctx.scale(TS / 48, TS / 48);
  ctx.translate(t * 16 - 8, -24);
  if (pond) {
    for (let i = 0; i < 3; i++) {
      const x = i * 6 - 6, y = 5 + (i === 1 ? 2 : 0);
      ctx.fillStyle = '#20434d77';
      ctx.beginPath();
      ctx.ellipse(x, y + 1, 4, 2.6, 0, 0, 7);
      ctx.fill();
      ctx.fillStyle = winter ? '#ecf7ff' : i === 1 ? '#d6bb8f' : '#ae9d7d';
      ctx.beginPath();
      ctx.ellipse(x, y, 3.6, 2.2, 0, 0, 7);
      ctx.fill();
    }
    ctx.strokeStyle = '#dcfff8b0';
    ctx.beginPath();
    ctx.moveTo(-8, 11);
    ctx.quadraticCurveTo(0, 14, 7, 11);
    ctx.stroke();
  }
  const light = winter ? '#ffffff' : toxic ? '#c2df52' : SEA.k === 'a' ? '#ffd073' : '#bfdd72';
  ctx.fillStyle = winter ? '#adc6d8' : toxic ? '#485131' : SEA.k === 'a' ? '#aa6638' : '#527b39';
  ctx.beginPath();
  ctx.moveTo(-6, 0);
  ctx.lineTo(-4, 4);
  ctx.lineTo(-2, 2);
  ctx.lineTo(0, 5 + t);
  ctx.lineTo(2, 2);
  ctx.lineTo(5, 4);
  ctx.lineTo(6, 0);
  ctx.fill();
  ctx.fillStyle = light;
  ctx.fillRect(-5, 0, 9, 1.4);
  ctx.fillRect(-1, 1, 1.5, 2);
  ctx.restore();
}
function bankDraw(tx, ty, px, py) {
  if (!BANK_IMG.naturalWidth) return;
  const gr = (a, b) => MAT(gAt(tx + a, ty + b)) === 'grass', u = gr(0, -1), l = gr(-1, 0), r = gr(1, 0), S = Math.ceil(TS) + 1, P = BANK_IMG.naturalHeight;
  const im = seaImg(BANK_IMG), put = k => ctx.drawImage(im, BANK_K.indexOf(k) * P, 0, P, P, px, py, S, S);
  if (gr(0, 1)) lawnOver('B', 0, tx, ty, px, py);
  if (l && !u) put('L');
  if (r && !u) put('R');
  if (u && l) put('KUL');
  if (u && r) put('KUR');
  if (u && !l && !r) put((tx * 7 + ty * 3) % 2 ? 'T1' : 'T0');
  if (!u && !l && gr(-1, -1)) put('CUL');
  if (!u && !r && gr(1, -1)) put('CUR');
  if (gr(0, 1) && l) lawnOver('Q', 0, tx, ty, px, py); if (gr(0, 1) && r) lawnOver('Q', 4, tx, ty, px, py);   // the lower corners are round too
  for (let d = 0; d < 4; d++) {
    if (gr(...SIDES[d])) vergeDetail(tx, ty, px, py, d, true, false);
  }
}
// 🧱 kerb stones from the user's ground sheet, and the wet sand + foam of the beach (22 Dec, tools/cut_kerb.py): one frame a tile, all edges straight
const KERB_IMG = new Image(), KERB_K = ['S', 'E', 'W', 'N', 'R', 'dSE', 'dSW', 'dNE', 'dNW'];
KERB_IMG.onload = () => { bmTS = 0; seaGround(); clearGroundCache(); }; KERB_IMG.src = 'assets/kerb.webp?v=1';
const LAWN_K = 'GCQB';
function lawnOver(k, d, tx, ty, px, py) {   // k = 'G' 'C' 'Q' 'B', d = quarter turns (+ 4: mirrored first): the lawn's own grass grown over this square, its rim and shade
  if (!KERB_IMG.naturalWidth) return; const S = Math.ceil(TS) + 1;
  blendTex(inTXA(tx, ty) ? 'tx_g1' : 'g_grass', k + d, tx, ty, px, py);
  ctx.save(); ctx.translate(Math.floor(px) + S / 2, Math.floor(py) + S / 2); ctx.rotate((d & 3) * Math.PI / 2); if (d > 3) ctx.scale(-1, 1); ctx.drawImage(seaImg(KERB_IMG), (13 + LAWN_K.indexOf(k)) * 96, 96, 96, 96, -S / 2, -S / 2, S, S); ctx.restore();
}
function kerbPut(c, r, px, py) { if (KERB_IMG.naturalWidth) { const S = Math.ceil(TS) + 1; ctx.drawImage(KERB_IMG, c * 96, r * 96, 96, 96, px, py, S, S); } }
function kerbTurn(k, d, i, px, py) { ctx.save(); ctx.translate(px + TS / 2, py + TS / 2); ctx.rotate(d * Math.PI / 2); ctx.translate(-TS / 2, -TS / 2); kerbPut(KERB_K.indexOf(k), i, 0, 0); ctx.restore(); }
function paveEdges(tx, ty, px, py, at) {
  const N = at(0, -1), E = at(1, 0), S = at(0, 1), W = at(-1, 0), put = (k, i) => kerbPut(KERB_K.indexOf(k), i, px, py), rd = c => c === 'road', soft = c => c === 'grass' || c === 'sand', me = gAt(tx, ty);
  if (me === 'm' || me === 'c' && inTXA(tx, ty)) {   // bare earth: the lawn grows over its rim, round at the corners
    const g = [N, E, S, W].map(c => c === 'grass');
    for (let d = 0; d < 4; d++) if (g[d] && !g[(d + 3) & 3] && !g[(d + 1) & 3]) lawnOver('G', d, tx, ty, px, py); else if (g[d] && g[(d + 3) & 3]) lawnOver('C', d, tx, ty, px, py);
    return;
  }
  // toward a lawn, the beach or the pool: a plaza has a border stone, the pavement's last joint closes it
  if (me === 'k') {
    const b = [N, E, S, W].map(c => soft(c) || c === 'water');
    for (let d = 0; d < 4; d++) {
      if (b[d]) kerbTurn('R', d, (d & 1 ? ty : tx) & 1, px, py);
      else if (!b[(d + 1) & 3] && at(...[[1, -1], [1, 1], [-1, 1], [-1, -1]][d]) === 'water') { const t = Math.round(TS * .19), S = Math.ceil(TS) + 1; ctx.save(); ctx.beginPath(); ctx.rect(d < 2 ? px + S - 1 - t : px, d === 1 || d === 2 ? py + S - 1 - t : py, t + 1, t + 1); ctx.clip(); kerbTurn('R', d, 0, px, py); ctx.restore(); }   // the pool's corner stone
    }
  }
  else if (me === ',') { ctx.fillStyle = '#6a5a4c'; const q = Math.max(1, TS / 24); if (soft(N)) ctx.fillRect(px, py, TS, q); if (soft(W)) ctx.fillRect(px, py, q, TS); }
  if (rd(E)) put('E', ty & 1); if (rd(W)) put('W', ty & 1); if (rd(N)) put('N', tx & 1); if (rd(S)) put('S', tx & 1);
  if (rd(at(1, 1)) && !rd(E) && !rd(S)) put('dSE', 0); if (rd(at(-1, 1)) && !rd(W) && !rd(S)) put('dSW', 0);
  if (rd(at(1, -1)) && !rd(E) && !rd(N)) put('dNE', 0); if (rd(at(-1, -1)) && !rd(W) && !rd(N)) put('dNW', 0);
}
// sides: 0 top, 1 right, 2 bottom, 3 left (rotation of the top-edge canvas)
const SIDES = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const EDGE_SOFT = false;   // true = the old curved/soft edges back
// World-aligned details, drawn only when a ground chunk is baked.
function streetSurface(tx, ty, px, py, walk) {
  const seed = hash(tx, ty), snow = SEA.k === 'w';
  ctx.save();
  ctx.translate(px,py);
  ctx.scale(TS/48,TS/48);
  const fill = (color,x,y,w,h) => { ctx.fillStyle=color; ctx.fillRect(x,y,w,h); };
  if (walk) {
    // Staggered sandstone flags with a narrow sunlit bevel.
    fill(snow ? '#999591' : '#927f70',0,0,49,49);
    for (let j=0;j<2;j++) {
      const y=j*24;
      for (const x of j ? [-24,24] : [0]) {
        const v=hash(tx*2+x/24,ty*2+j);
        const stone = snow ? ['#d5d3cb','#dbd9d4','#cfcfce'] : ['#cfbda4','#d6c5ae','#cbb9a2'];
        const left=Math.max(0,x), width=x===0?48:24;
        fill(stone[Math.floor(v*3)],left,y,width+.6,23);
        fill('#fff5dc99',left,y,width,1.3);
        if(x>=0) fill('#ffefcf80',x,y,1.2,22);
        if(x<=0) fill('#69533f55',x+46,y+1,1.8,22);
        fill('#70492d38',left,y+21,width,2);
        if (v<.24) fill('#81644866',left+7,y+20,3,2);
      }
    }
  } else {
    fill(snow?'#64686b':'#57585c',0,0,49,49);
    const horizontal = tileAt(tx-1,ty)==='=' && tileAt(tx+1,ty)==='=';
    const vertical = tileAt(tx,ty-1)==='=' && tileAt(tx,ty+1)==='=';
    if (horizontal !== vertical) for (const d of [8,32])
      fill('#25232a14',horizontal?0:d,horizontal?d:0,horizontal?48:7,horizontal?7:48);
    if(seed<.075) {
      ctx.strokeStyle='#29262977';ctx.lineWidth=1.1;
      ctx.beginPath();ctx.moveTo(9,14);ctx.lineTo(16,18);ctx.lineTo(15,22);
      ctx.lineTo(24,26);ctx.lineTo(27,33);ctx.moveTo(24,26);ctx.lineTo(31,25);ctx.stroke();
    }
  }
  for(let i=0;i<(walk?16:56);i++) {
    const x=hash(tx*59+i,ty)*46,y=hash(ty*61+i,tx+3)*46;
    fill(i%2?'#fff3d822':'#291d191e',x,y,1+i%3,.8+i%2*.5);
  }
  ctx.restore();
}

function waterRipples(tx,ty,px,py) {
  ctx.save(); ctx.translate(px,py); ctx.scale(TS/48,TS/48);
  const fill=(color,x,y,w,h)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h);};
  const dep=waterDepth(tx,ty);
  for(let i=0;i<3;i++) {
    const v=hash(tx*3+i,ty+1), x=3+v*26, y=i*14+4+hash(ty*3+i,tx)*8;
    fill('#11456025',x,y+1,6+v*9,1.6);
    fill(dep<2?'#c0fff47a':'#ace6f34d',x+2,y,5+v*8,1.3);
    if(v>.6) fill('#e5ffff96',x-2,y+2,3,1);
  }
  ctx.restore();
}

function drawEdges(tx, ty, px, py) {
  const me = MAT(gAt(tx, ty)); if (!me) return;
  if (!EDGE_SOFT) {   // 17 Dec (user): hard tile edges, no rounded corners or grass fringes; only the kerb stays
    const at = (a, b) => MAT(gAt(tx + a, ty + b));
    if (me === 'water') { if (inTXA(tx, ty)) return; waterRipples(tx,ty,px,py); if (!SNOW) { bankDraw(tx, ty, px, py); if (at(-1, 0) === 'sand' && gArea(tx, ty)?.id === 'town') kerbPut(9 + (ty & 3), 1, px, py); } pierWater(tx, ty, px, py); return; }   // 🌊 grassy bank round a pond (user 20 Dec) · foam along the beach
    if (me === 'sand') { if (!SNOW && at(1, 0) === 'water' && gArea(tx, ty)?.id === 'town') kerbPut(9 + (ty & 3), 0, px, py); return; }   // the last sand is wet
    if (me !== 'road' && me !== 'pave') return;
    if (me === 'road') { for (let d = 0; d < 4; d++) { const nb = at(...SIDES[d]); if (nb && nb !== 'road') edgeDraw('curbShadow', d, px, py); } return; }
    paveEdges(tx, ty, px, py, at);
    for (let d = 0; d < 4; d++) {
      if (at(...SIDES[d]) === 'grass') vergeDetail(tx, ty, px, py, d, false, inTXA(tx, ty));
    }
    return;
  }
  if (me === 'water') return;   // the shore is drawn as one smooth curve by coastPass
  if (me === 'sand' && !SNOW) return;   // beach beside a lawn: sandPass blends it along a curve
  if (!SNOW && PAVE_TEX[gAt(tx, ty)] && sandBy(tx, ty)) {   // stones by the beach: curvePass rounds them; a fringe only toward a lawn the curve leaves alone
    for (let d = 0; d < 4; d++) { const x = tx + SIDES[d][0], y = ty + SIDES[d][1]; if (MAT(gAt(x, y)) === 'grass' && lone(x, y)) edgeDraw('grassOver', d, px, py); }
    return;
  }
  if (me === 'pave' || me === 'soil' || me === 'sand') for (let q = 0; q < 4; q++) {   // lawn only on the diagonal: its rounded corner, so the path has no square notch
    const a = SIDES[q], b = SIDES[(q + 3) % 4];   // q 0 = top-left (up + left), 1 top-right, 2 bottom-right, 3 bottom-left
    if (MAT(gAt(tx + a[0] + b[0], ty + a[1] + b[1])) === 'grass' && MAT(gAt(tx + a[0], ty + a[1])) !== 'grass' && MAT(gAt(tx + b[0], ty + b[1])) !== 'grass' && (SNOW || MAT(gAt(tx + a[0], ty + a[1])) !== 'sand' && MAT(gAt(tx + b[0], ty + b[1])) !== 'sand')) edgeDraw('corner', q, px, py);   // (by the beach the stone curve rounds it)
  }
  for (let d = 0; d < 4; d++) {
    const nb = MAT(gAt(tx + SIDES[d][0], ty + SIDES[d][1])); if (!nb || nb === me) continue;
    if (me === 'road') edgeDraw('curbShadow', d, px, py);
    else if (me === 'pave' && nb === 'road') edgeDraw('curbLip', d, px, py);
    else if ((me === 'pave' || me === 'soil') && nb === 'grass') edgeDraw('grassOver', d, px, py);
    else if (me === 'sand' && nb === 'grass') edgeDraw('grassSand', d, px, py);
    else if (me === 'grass' && nb === 'road') edgeDraw('grassLift', d, px, py);   // (no light rim on paths/sand: it read as a paper cut-out)
  }
}
// 🪵 bigger lawn pieces (user 12 Dec: stumps, logs, dirt mounds over the whole map, and over the spots that don't blend):
// a few open lawn squares get a stump / log / mound / rock / bush, and the inner corners where a path meets the lawn get a
// tuft or a little bush. Baked into the ground pieces; each piece also draws its neighbours' items, so one cut by a piece's
// edge carries on in the next. Nothing here blocks walking (they lie flat on the lawn).
const OPEN = c => c === '.';
function lawnOpen(tx, ty) {   // a plain lawn square with lawn all round (no path, post, tree, building or field next to it)
  for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (!OPEN(tileAt(tx + a, ty + b))) return false;
  return !inTXA(tx, ty) && !roomGrid[ty * G.map.w + tx];
}
function decoSpr(name, x, y, sz) {   // an atlas picture, `sz` tiles wide, its foot at x,y (pixels in this piece)
  const s = atlas && atlasImg && atlas.sprites[name]; if (!s) {   // 🍂 a season's own picture (season.js): not in the atlas
    if (!seaSrc(name)) return; const b = bldImg(name); BLDI.get(name).keep = 1; if (!b) return void SOFTN.add(name);
    const w = TS * sz, h = w * b.naturalHeight / b.naturalWidth; ctx.drawImage(b, Math.round(x - w / 2), Math.round(y - h), Math.round(w), Math.round(h)); return;
  }
  if ((HALF_ATLAS || isHD(name)) && SHARP_OK(name, s)) { if (!bldImg(name)) SOFTN.add(name); BLDI.get(name).keep = 1; }   // (a few small pictures every lawn uses: they stay loaded)
  const w = TS * sz, h = w * s[3] / s[2]; aDraw(name, s, Math.round(x - w / 2), Math.round(y - h), Math.round(w), Math.round(h));
}
function decoShadow(x, y, rx, ry) { ctx.fillStyle = 'rgba(30,40,20,.22)'; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(30,40,20,.14)'; ctx.beginPath(); ctx.ellipse(x, y, rx * 1.25, ry * 1.35, 0, 0, 7); ctx.fill(); }
function drawLog(x, y, L, R, flip) {   // a fallen log lying across the lawn, cut end toward the light
  decoShadow(x, y + R * .75, L * .58, R * .55);
  ctx.save(); ctx.translate(x, y); if (flip) ctx.scale(-1, 1);
  const g = ctx.createLinearGradient(0, -R, 0, R); g.addColorStop(0, '#a77446'); g.addColorStop(.45, '#7d5230'); g.addColorStop(1, '#4b2f1a');
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-L / 2, -R); ctx.lineTo(L / 2, -R); ctx.lineTo(L / 2, R); ctx.lineTo(-L / 2, R); ctx.ellipse(-L / 2, 0, R * .45, R, 0, Math.PI / 2, Math.PI * 1.5); ctx.fill();
  ctx.strokeStyle = 'rgba(45,25,10,.5)'; ctx.lineWidth = Math.max(1, R / 5); ctx.beginPath();
  for (const [a, b, yy] of [[-.4, .1, -.35], [-.15, .35, .15], [-.45, -.05, .5], [.05, .4, -.6]]) { ctx.moveTo(L * a, R * yy); ctx.lineTo(L * b, R * yy + R * .08); } ctx.stroke();
  ctx.fillStyle = 'rgba(120,170,60,.85)'; ctx.beginPath(); ctx.ellipse(-L * .12, -R * .82, L * .14, R * .22, 0, 0, 7); ctx.fill();   // a little moss on top
  ctx.fillStyle = '#d8b07a'; ctx.beginPath(); ctx.ellipse(L / 2, 0, R * .45, R, 0, 0, 7); ctx.fill();   // the cut end and its rings
  ctx.strokeStyle = '#a3713f'; ctx.lineWidth = Math.max(1, R / 7); ctx.beginPath(); ctx.ellipse(L / 2, 0, R * .28, R * .62, 0, 0, 7); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(L / 2, 0, R * .12, R * .27, 0, 0, 7); ctx.stroke();
  ctx.strokeStyle = '#5a3820'; ctx.lineWidth = Math.max(1, R / 6); ctx.beginPath(); ctx.ellipse(L / 2, 0, R * .45, R, 0, 0, 7); ctx.stroke();
  ctx.restore();
}
function drawMound(x, y, r, q) {   // a low heap of dug-up earth with a few pebbles and sprigs
  decoShadow(x, y + r * .15, r * 1.15, r * .5);
  const g = ctx.createRadialGradient(x - r * .25, y - r * .45, r * .1, x, y - r * .1, r * 1.1); g.addColorStop(0, '#a77a4c'); g.addColorStop(.6, '#7a5232'); g.addColorStop(1, '#5c3c22');
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - r * 1.1, y + r * .1);
  ctx.bezierCurveTo(x - r * .9, y - r * .55, x - r * .3, y - r * .85, x + r * .1, y - r * .8); ctx.bezierCurveTo(x + r * .6, y - r * .75, x + r * 1.05, y - r * .3, x + r * 1.1, y + r * .1);
  ctx.bezierCurveTo(x + r * .5, y + r * .35, x - r * .5, y + r * .35, x - r * 1.1, y + r * .1); ctx.fill();
  for (let i = 0; i < 5; i++) { const a = q(20 + i) * 6.28, d = q(30 + i) * r * .7, px = x + Math.cos(a) * d, py = y - r * .35 + Math.sin(a) * d * .45, z = r * (.07 + .06 * q(40 + i));
    ctx.fillStyle = i % 2 ? '#5a3a20' : '#b48a5c'; ctx.beginPath(); ctx.ellipse(px, py, z * 1.3, z, 0, 0, 7); ctx.fill(); }
  ctx.strokeStyle = '#4f8f2a'; ctx.lineWidth = Math.max(1, r / 9); ctx.beginPath();
  for (const s of [-.8, .85]) { const bx = x + r * s, by = y + r * .05; ctx.moveTo(bx, by); ctx.quadraticCurveTo(bx - r * .05, by - r * .25, bx + r * .12 * Math.sign(s), by - r * .45); } ctx.stroke();
}
function bigDeco(tx, ty, px, py) {
  if (SNOW || tx < 0 || ty < 0 || tx >= G.map.w || ty >= G.map.h) return;
  const me = gAt(tx, ty), S = TS, q = i => hash(tx * 13 + i * 7 + 5, ty * 17 + i * 3 + 1);
  const inTown = gArea(tx, ty)?.id === 'town';
  // 🌷 lawn + toxic forest dressing from the new HUD-style art (user ask 13 Dec): baked into the ground pieces, so it costs nothing per frame
  const v = hash(tx * 31 + 7, ty * 29 + 3), x = px + S * (.35 + .3 * q(10)), y = py + S * (.55 + .25 * q(11)), t = q(9);
  if (inTXA(tx, ty)) {   // ☠️ toxic forest: dead bushes and violet toadstools
    if (v > .03 || tileAt(tx, ty) !== '.' || roomGrid[ty * G.map.w + tx]) return;
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (tileAt(tx + a, ty + b) !== '.') return;
    decoSpr(t < .55 ? 'tx_bush' : 'tx_mush', x, y, t < .55 ? 1.1 : .9);
    return;
  }
  if (seaPuddle(tx, ty, px, py)) return;
  if (!lawnOpen(tx, ty) || v > (inTown ? .025 : gArea(tx, ty)?.yard ? .016 : .03) * (SEA.k === 'a' || SEA.k === 'w' ? 1.5 : 1)) return;
  const L = SEA_DECO[SEA.k] || DECO_SET[inTown ? 2 : (gArea(tx, ty)?.id === 'temple') ? 1 : 0], k = L[Math.floor(t * L.length)];
  decoSpr(k[0], x, y, k[1] * (.85 + .3 * q(12)));
}
const DECO_SET = [   // [picture, tiles wide] · the village and home gardens / the temple grounds / the town: flowers, clover, a tuft (22 Dec, the user's flat lawn pieces)
  [['l_daisy', 1.9], ['l_clover', 1.9], ['l_daisy', 1.6], ['l_clover', 1.6], ['tuft', .7]],
  [['l_clover', 1.9], ['l_leaves', 2], ['l_clover', 1.6], ['l_daisy', 1.6], ['tuft', .7]],
  [['l_daisy', 1.8], ['l_clover', 1.8], ['l_clover', 1.5], ['tuft', .75]]];
// 🌸 what the trees let fall lies round their feet: petals under the blossom trees, leaves under some of the others
const FALL = { tree_pink: 'l_petals', tree_pink2: 'l_petals', tree_oak: 'l_leaves', tree_twin: 'l_leaves', tree: 'l_leaves' }; let fallOf = null, fallL = [];
function fallen(A, tx0, ty0) {
  const F = SEA_FALL[SEA.k] || FALL;   // (season.js; its look changes → fallOf is emptied there)
  if (fallOf !== G.props) { fallOf = G.props; fallL = [...G.props, ...G.trees.map(t => ({ s: t[2], x: t[0] + .5, y: t[1] + 1 }))].map(p => ({ s: F[seaAlt(p.s, p.x, p.y) || p.s], x: p.x, y: p.y })).filter(p => p.s && (/petals/.test(p.s) || hash(p.x * 7 | 0, p.y * 5 | 0) < (SEA.k === 'a' ? .6 : .35))); }
  for (const p of fallL) if (p.x >= A.x && p.x < A.x + A.w && p.y >= A.y && p.y <= A.y + A.h && p.x > tx0 - 2 && p.x < tx0 + GCH + 2 && p.y > ty0 - 2 && p.y < ty0 + GCH + 2) decoSpr(p.s, (p.x - tx0 + (hash(p.x | 0, p.y | 0) - .5) * .8) * TS, (p.y - ty0 + .6) * TS, p.s === 'leaves' ? 1.7 : 2.4);
}
// 🌲 past the edge of the village, the temple and the forest: woods (22 Dec, it was a rock cliff). Some lawn is kept clear in the south, and the road out through it
const WOOD = { housing: { s: ['tree', 'tree', 'tree_twin', 'pine', 'tree_oak'], road: 184 }, temple: { s: ['tree', 'tree', 'tree_twin', 'pine', 'tree_oak'], road: 206 }, toxic: { s: ['pine2', 'tx_tree', 'pine'] } };
function woods(A, tx0, ty0) {
  const W = WOOD[A.id], X1 = A.x + A.w, Y1 = A.y + A.h, L = []; if (!W || tx0 > A.x + 3 && ty0 > A.y + 1 && tx0 + GCH < X1 - 3 && ty0 + GCH + 5 < Y1) return;
  for (let j = (ty0 >> 1) - 1; j < (ty0 + GCH >> 1) + 4; j++) for (let i = (tx0 >> 1) - 2; i < (tx0 + GCH >> 1) + 2; i++) {   // one tree in every 2x2 tiles, a little off its place
    const h = hash(i * 3 + 1, j * 7 + 5), x = 2 * i + 1 + (j & 1) + (hash(i, j) - .5) * 1.3, y = 2 * j + 1 + (h - .5) * 1.1;
    if (x > A.x - 1.1 && x < X1 + 1.1 && y > A.y + .4 && y < Y1 + 4 || W.road && y >= Y1 && Math.abs(x - W.road) < 4) continue;
    L.push([W.s[Math.floor(hash(j * 5, i * 9 + 2) * W.s.length)], x, y]);
  }
  for (const [n, x, y] of L.sort((a, b) => a[2] - b[2])) { const s = atlas?.sprites[n]; if (s) decoSpr(n, (x - tx0) * TS, (y - ty0) * TS, s[2] / atlas.tile); }
}
let gAreaC = null; const gArea = (tx, ty) => (gAreaC && tx >= gAreaC.x && ty >= gAreaC.y && tx < gAreaC.x + gAreaC.w && ty < gAreaC.y + gAreaC.h) ? gAreaC : (gAreaC = areaOf(tx + .5, ty + .5));
