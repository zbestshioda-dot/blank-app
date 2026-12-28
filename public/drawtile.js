// 🌉 piers (user 20 Dec): each run of plank tiles over water is drawn as one wooden pier from tools/cut_pier.py pieces
// Public interiors. Draw on a 32-pixel grid so the joinery stays aligned across cached tiles.
const roomFinishes = new Map();
function finishGroup(rooms, floor, wall, trim, pattern) {
  for (const key of rooms.split(' ')) roomFinishes.set(key, { floor, wall, trim, pattern });
}
finishGroup('toolshop warehouse garage rider', '#ba9069', '#c28461', '#76452d', 'brick');
finishGroup('restaurant bakery inn', '#d3a16b', '#ffe1af', '#965333', 'wood');
finishGroup('plantshop petshop furnshop school', '#d5ae80', '#aed1ab', '#76503a', 'wood');
finishGroup('hospital kitchen cstore', '#d4e1da', '#a3cecd', '#467d80', 'tile');
finishGroup('office police dealer gym jail', '#b5bbc0', '#a1b5c6', '#46576a', 'tile');
finishGroup('bank mayorhome condo', '#ddc9ab', '#628887', '#624134', 'stone');
finishGroup('barber fashion', '#e8cbb6', '#dfa7aa', '#774338', 'stone');
finishGroup('casino bar arcade adminroom', '#97614c', '#634563', '#472c37', 'club');
finishGroup('haunt', '#634533', '#705343', '#382623', 'aged');

function roomFinish(style, tx, ty, px, py, size, back) {
  const { floor, wall, trim, pattern } = style;
  const box = (x, y, w, h, color) => {
    ctx.fillStyle = color;
    const at = n => Math.round(n * TS / 32);
    ctx.fillRect(px + at(x), py + at(y), w === 32 ? size : at(x + w) - at(x), at(y + h) - at(y));
  };
  const tiled = pattern === 'tile' || pattern === 'stone';
  if (!back) {
    box(0, 0, 32, 32, shade(floor, (hash(tx, ty) - .5) * .065));
    if (tiled) {
      box(0, 0, 32, 1, '#44293238'); box(0, 0, 1, 32, '#44293238');
      box(1, 1, 31, 1, '#ffffff55'); box(1, 2, 1, 30, '#ffffff33');
      if (pattern === 'stone') for (const x of [0, 30]) for (const y of [0, 30]) box(x, y, 2, 2, trim);
    } else {
      for (let y = 0; y < 32; y += 8) {
        const row = ty * 4 + y / 8;
        box(0, y, 32, 1, '#32180e42'); box(0, y + 1, 32, 1, '#ffdfad38');
        if ((tx + row) % 2 === 0) box((row * 11) % 29, y, 1, 8, '#30142155');
        for (let i = 0; i < 3; i++) box(Math.floor(hash(tx + i, row) * 21), y + 3 + i, 3 + i * 3, 1, '#38180710');
      }
    }
    if (tileAt(tx, ty - 1) === '#') { box(0, 0, 32, 5, '#27112318'); box(0, 0, 32, 2, '#27112322'); }
    return;
  }
  box(0, -32, 32, 64, wall);
  if (pattern === 'brick' || pattern === 'tile') {
    for (let y = -27; y < 13; y += 8) {
      box(0, y, 32, 1, '#fff2d956');
      for (let x = (y + 27) % 16; x < 32; x += 16) {
        box(x, y, 1, 8, '#fff2d956'); box(x + 1, y + 1, 15, 1, '#321b221c');
      }
    }
  } else {
    for (let x = 0; x < 32; x += 8) {
      box(x, -27, 1, 40, '#27132420'); box(x + 1, -27, 1, 40, '#fff5d627');
      if (pattern !== 'aged') for (let y = -22; y < 11; y += 12) {
        box(x + 4, y, 1, 5, '#fff2cc66'); box(x + 3, y + 2, 3, 1, '#fff2cc66');
      }
    }
  }
  const dark = shade(trim, -.35), light = shade(trim, .22);
  box(0, 13, 32, 19, trim);
  for (const x of [2, 18]) {
    box(x, 17, 12, 10, light); box(x, 17, 12, 9, dark); box(x + 1, 18, 10, 8, trim);
  }
  for (const y of [-32, 12, 28]) {
    box(0, y, 32, 4, dark); box(0, y + 1, 32, 1, pattern === 'club' || pattern === 'stone' ? '#dfb567' : light);
    box(0, y + 2, 32, 1, trim);
  }
  box(0, -28, 32, 3, '#30182028');
}
const PIER_IMG = new Image(), PIER_C = new Map(); let PIER_M = null;
fetch('assets/pier.json?v=2').then(r => r.json()).then(m => { PIER_M = m; PIER_IMG.onload = () => { PIER_IMG.ok = 1; PIER_C.clear(); clearGroundCache(); PCACHE.clear(); };   /* phones keep shore tiles in PCACHE too: a pier baked before its art arrived stayed blank (user 21 Dec) */ PIER_IMG.src = 'assets/pier.webp?v=4'; }).catch(() => {});
// a built town project's walkway (the Soi 13 bridge) is drawn by its own art: piers see water there
function projWalk(x, y) { for (const d of PROJ?.done || []) for (const r of G.projPlace?.[d.id]?.walk || []) if (x >= r[0] && x <= r[2] && y >= r[1] && y <= r[3]) return true; return false; }
const pT = (x, y) => { const c = tileAt(x, y); return c === 'p' && projWalk(x, y) ? 'w' : c === 'o' && G.map.und?.[y]?.[x] === 'p' ? 'p' : c; };   // (planks under something solid, such as the lighthouse, are still the pier)
function pierRect(tx, ty) {
  let x0 = tx, x1 = tx, y0 = ty, y1 = ty;
  while (pT(x0 - 1, ty) === 'p') x0--; while (pT(x1 + 1, ty) === 'p') x1++;
  while (pT(tx, y0 - 1) === 'p') y0--; while (pT(tx, y1 + 1) === 'p') y1++;
  return { x0, y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}
const PU = 64;   // pier canvas: 64 px a tile, one tile of margin round it (shadow, piles in the water)
// Across the full span so plank joints stay continuous between cached tiles.
function timberBoards(g, width, length, seed) {
  const rows = Math.max(1, Math.round(length / 14)), pitch = length / rows;
  g.fillStyle = '#633e30';
  g.fillRect(0, 0, width, length);
  for (let i = 0; i < rows; i++) {
    const y = i * pitch, v = hash(seed, i + 9) * 2;
    g.fillStyle = v < .3 ? '#bd7b49' : v < .67 ? '#ce8c54' : '#da9c62';
    g.beginPath();
    g.roundRect(0, y, width, pitch - 1.4, 1.5);
    g.fill();
    g.fillStyle = '#ffdc94ac';
    g.fillRect(1, y + .5, width - 2, 1.4);
    g.fillStyle = '#81462e66';
    g.fillRect(1, y + pitch - 3, width - 2, 1.5);
    const mid = y + pitch * .46;
    g.strokeStyle = '#83442368';
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(width * .14, mid);
    g.bezierCurveTo(width * .38, mid - 4, width * .6, mid + 4, width * .84, mid - v);
    g.stroke();
    if (v > .63) {
      g.beginPath();
      g.ellipse(width * (.32 + hash(seed + 2, i) * .7), mid + 1, 4, 1.6, 0, 0, 7);
      g.stroke();
    }
    for (const x of [4, width - 4]) {
      g.fillStyle = '#583b30';
      g.beginPath();
      g.arc(x, mid, 1.45, 0, 7);
      g.fill();
      g.fillStyle = '#ffe1a0';
      g.fillRect(x - .7, mid - 1, 1, 1);
    }
  }
}
function pierCanvas(R) {
  const k = G.map.w + ':' + R.x0 + ',' + R.y0; if (PIER_C.has(k)) return PIER_C.get(k);
  let wet = false; for (let y = R.y0 - 1; y <= R.y0 + R.h && !wet; y++) for (let x = R.x0 - 1; x <= R.x0 + R.w; x++) if (pT(x, y) === 'w') { wet = true; break; }
  let c = null;
  if (wet) {
    const U = PU, W = R.w * U, H = R.h * U, c2 = document.createElement('canvas'); c2.width = W + 2 * U; c2.height = H + 2 * U;
    const g = c2.getContext('2d'), M = PIER_M, pc = (n, x, y, w, h) => g.drawImage(PIER_IMG, M[n][0], M[n][1], M[n][2], M[n][3], x, y, w, h);
    const pile = (x, y, h) => {   // a pile standing in the water: wood down to the water line, rings round its foot
      const w = U * .42; pc('pile', x - w / 2, y, w, h);
      g.globalAlpha = .75; pc('ripple', x - U * .42, y + h - U * .2, U * .84, U * .43); g.globalAlpha = 1;
    };
    const shade = (x, y, w, h) => { g.save(); g.filter = 'blur(6px)'; g.fillStyle = 'rgba(8,28,48,.32)'; g.fillRect(x, y, w, h); g.restore(); };
    g.translate(U, U);
    if (R.h >= R.w) {   // runs up-down: head with posts on the land end, deck, the far end on legs over the water
      const top = pT(R.x0, R.y0 - 1) !== 'w', sc = W / 128;
      if (!top) { g.translate(0, H); g.scale(1, -1); }
      let wy = R.h; for (let r = 0; r < R.h; r++) { const yy = top ? R.y0 + r : R.y0 + R.h - 1 - r; if (pT(R.x0 - 1, yy) === 'w' || pT(R.x0 + R.w, yy) === 'w') { wy = r; break; } }
      const y0 = wy * U, hEnd = M.end[3] * sc;
      shade(U * .18, Math.max(y0, U * 1.1), W + U * .12, H - Math.max(y0, U * 1.1) + U * .55);   // no shadow on the head (it rests on the land)
      for (let y = y0 + U * .35; y < H - U * .9; y += U * 1.5) { pile(U * .06, y, U * .85); pile(W - U * .06, y, U * .85); }   // piles along both sides
      const yEnd = H - hEnd * .8;   // the far end's deck stops at the last plank tile, its legs stand in the water below
      g.globalAlpha = .8; for (const fx of [.16, .87]) pc('ripple', W * fx - U * .45, yEnd + hEnd * .9, U * .9, U * .46); g.globalAlpha = 1;
      g.save(); g.beginPath(); g.rect(-U, -U, W + 2 * U, yEnd + hEnd * .5 + U); g.clip();
      for (let y = M.head[3] * sc * .85, i = 0; y < yEnd + hEnd * .5; i++) { const n = i % 3 === 1 ? 'post' : 'deck', h = M[n][3] * sc; pc(n, 0, y, W, h); y += h * .92; }
      g.restore();
      // Keep the original posts, approach and raised end over the boards.
      g.save();
      g.globalCompositeOperation = 'source-atop';
      g.translate(W * .18, 0);
      timberBoards(g, W * .64, Math.max(U, yEnd + hEnd * .4), R.x0 + R.y0);
      g.restore();
      pc('end', 0, yEnd, W, hEnd); pc('head', 0, 0, W, M.head[3] * sc);
    } else {   // runs left-right: planks across, piles along the front edge
      const sc = H / M.hdeck[3], w = M.hdeck[2] * sc;
      shade(0, H * .4, W + U * .1, H * .6 + U * .5);
      for (let x = U * .5; x < W; x += U * 1.5) if (pT(R.x0 + Math.floor(x / U), R.y0 + R.h) === 'w') pile(x, H - U * .45, U * .9);
      for (let x = 0; x < W; x += w - 2) pc('hdeck', x, 0, w, H);
      g.save();
      g.globalCompositeOperation = 'source-atop';
      g.translate(W, H * .16);
      g.rotate(Math.PI / 2);
      timberBoards(g, H * .63, W, R.x0 + R.y0);
      g.restore();
    }
    c = c2;
  }
  PIER_C.set(k, c); return c;
}
let PIER_L = null, PIER_LM = null;
function pierRects() {   // every pier on this map (a short list), found once
  if (PIER_LM === G.map) return PIER_L; PIER_LM = G.map; PIER_L = []; const seen = new Set();
  for (let y = 0; y < G.map.h; y++) for (let x = 0; x < G.map.w; x++) if (pT(x, y) === 'p' && !seen.has(x + y * 4096)) {
    const R = pierRect(x, y); for (let b = 0; b < R.h; b++) for (let a = 0; a < R.w; a++) seen.add(R.x0 + a + (R.y0 + b) * 4096); PIER_L.push(R);
  }
  return PIER_L;
}
function pierTile(tx, ty, px, py, tm) {
  if (!PIER_M || !PIER_IMG.ok) return false;
  const R = pierRect(tx, ty), c = pierCanvas(R); if (!c) return false;
  const v = R.h >= R.w, land = v && pT(R.x0, R.y0 - 1) !== 'w' ? pT(tx, R.y0 - 1) : v && pT(R.x0, R.y0 + R.h) !== 'w' ? pT(tx, R.y0 + R.h) : '';
  const head = v && land && (ty === R.y0 && pT(R.x0, R.y0 - 1) !== 'w' || ty === R.y0 + R.h - 1 && pT(R.x0, R.y0 + R.h) !== 'w');
  let un = head ? (pT(R.x0 - 1, ty) === '.' && pT(R.x0 + R.w, ty) === '.' ? '.' : land) : v ? pT(R.x0 - 1, ty) : pT(tx, R.y0 - 1);   // under the pier: the land it starts from at the head, else what lies beside it (water or the shore)
  if (un === '.') tex('g_grass', tx, ty, px, py); else drawTile(!un || un === 'p' || groundCh(un, tx, ty) === 'p' ? 'w' : un, tx, ty, px, py, tm);   /* a plaza tile next to planks reads as planks: never loop back here */
  const S = Math.ceil(TS) + 1; ctx.drawImage(c, (tx - R.x0 + 1) * PU, (ty - R.y0 + 1) * PU, PU, PU, px, py, S, S); return true;
}
function pierWater(tx, ty, px, py) {   // a water tile beside a pier: its shadow and piles
  if (!PIER_M || !PIER_IMG.ok) return;
  for (const R of pierRects()) {
    if (tx < R.x0 - 1 || ty < R.y0 - 1 || tx > R.x0 + R.w || ty > R.y0 + R.h) continue;
    const c = pierCanvas(R); if (!c) continue;
    const x0 = Math.round(px), y0 = Math.round(py);   // edge to edge, no overlap: the see-through shadow would double up on a seam
    ctx.drawImage(c, (tx - R.x0 + 1) * PU, (ty - R.y0 + 1) * PU, PU, PU, x0, y0, Math.round(px + TS) - x0, Math.round(py + TS) - y0);
  }
}
function lakeWalk(tx, ty) {   // cobbles within 2 tiles of a pond, with a lawn near (not a plaza in the sand)
  let w = 0, gr = 0;
  for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) { const c = tileAt(tx + a, ty + b); if (c === 'w') w = 1; else if (c !== 's' && MAT(c) === 'grass') gr = 1; }
  return w && gr;
}
function pondRim(tx, ty) {   // sand one tile wide between a lawn (or the walk beside it) and a pond (not a beach: no sand behind the water side)
  let w = 0, gr = 0;
  for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) { const c = tileAt(tx + a, ty + b); if (c === 'w' && Math.abs(a) < 2 && Math.abs(b) < 2) w = 1; else if (c !== 's' && MAT(c) === 'grass') gr = 1; }   // a lawn within 2 tiles (the lake's stone walk lies between)
  if (!w || !gr) return false;
  for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (tileAt(tx + a, ty + b) === 'w' && tileAt(tx - a, ty - b) === 's' && !wetBy(tx - a, ty - b)) return false;
  return true;
}
// Static outdoor details baked into the existing ground chunks. Neutral glazes
// let the seasonal texture underneath set the hue.
function fieldDetail(kind, tx, ty, px, py) {
  const seed = 2 * hash(tx + 51, ty - 73);
  if (seed > (kind === '.' ? .62 : .38)) return;
  ctx.save();
  ctx.translate(px + TS * (.2 + .6 * 2 * hash(tx - 19, ty)), py + TS * (.25 + .55 * 2 * hash(tx, ty + 41)));
  ctx.scale(TS / 48, TS / 48);
  const lawn = kind === '.' && SEA.k !== 'w';
  ctx.fillStyle = lawn ? 'rgba(36,70,34,.21)' : 'rgba(74,50,48,.16)';
  ctx.beginPath();
  ctx.ellipse(0, 1, 5, 1.4, 0, 0, 7);
  ctx.fill();
  if (lawn) {
    const lean = seed * 5 - 1;
    for (const i of [-1, 1, 0]) {
      const tip = i * 5 + lean, top = i ? -4 : -6 - seed * 4;
      ctx.fillStyle = 'rgba(32,74,29,.42)';
      ctx.beginPath();
      ctx.moveTo(i - 2, 1);
      ctx.quadraticCurveTo(i * 2 - 1, -3, tip, top);
      ctx.quadraticCurveTo(i * 2 + 2, -3, i + 2, 1);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,250,160,.62)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(i, -1);
      ctx.lineTo(tip, top + 1);
      ctx.stroke();
    }
  } else {
    // Wind marks in sand and snow, paired pebbles on the dirt paths.
    const stone = kind === 'm' && SEA.k !== 'w';
    for (const i of [0, 1]) {
      ctx.fillStyle = stone ? 'rgba(100,65,44,.39)' : 'rgba(255,255,255,.55)';
      ctx.beginPath();
      ctx.ellipse(i * 6 - 1, i * 3, (stone ? 3 : 5) - i * 1.5, stone ? 1.9 - i : .7, -.14, 0, 7);
      ctx.fill();
      if (stone) {
        ctx.fillStyle = '#ffe4ad';
        ctx.fillRect(i * 6 - 2, i * 3 - 1, 2 - i, 1);
      }
    }
  }
  ctx.restore();
}
// Preserve the atlas grain and seasonal colours beneath the bevels.
function plazaFinish(kind, tx, ty, px, py) {
  const clay = kind === 'k', cols = clay ? 2 : 3, w = 48 / cols, h = clay ? 24 : 12;
  ctx.save();
  ctx.translate(px, py);
  ctx.scale(TS / 48, TS / 48);
  ctx.beginPath();
  ctx.rect(0, 0, 48, 48);
  ctx.clip();
  for (let row = 0; row < 48 / h; row++) {
    const offset = !clay && row % 2 ? w / 2 : 0;
    for (let col = 0; col * w - offset < 48; col++) {
      const x = col * w - offset, y = row * h;
      const tone = 2 * hash(tx * cols + col, ty * (48 / h) + row);
      ctx.fillStyle = 'rgba(68,48,44,.28)';
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, clay ? 2 : 4);
      ctx.fill();
      ctx.fillStyle = SEA.k === 'w' ? '#e1ebf0b0' : clay
        ? (tone < .45 ? '#d98d62bb' : '#edac79bb')
        : (tone < .55 ? '#b6aba1bc' : '#d6cbb6bc');
      ctx.beginPath();
      ctx.roundRect(x + .6, y + .5, w - 1.2, h - 2, clay ? 1.5 : 3.5);
      ctx.fill();
      ctx.fillStyle = '#fff6dc80';
      ctx.fillRect(x + 3, y + 1, w - 6, 1);
      ctx.fillStyle = '#65463530';
      ctx.fillRect(x + 3 + tone * (w - 8), y + h * .62, 2, 1);
    }
  }
  ctx.restore();
}

function meadowLeaves(tx, ty, px, py, flowers) {
  if (SEA.k === 'w') return;
  ctx.save();
  ctx.translate(px + TS * (.3 + .8 * hash(tx + 17, ty)), py + TS * (.3 + .8 * hash(tx, ty + 27)));
  ctx.scale(TS / 48, TS / 48);
  ctx.rotate(4 * hash(tx + 6, ty));
  const petals = flowers ? 5 : 3;
  for (let i = 0; i < petals; i++) {
    ctx.rotate(2 * Math.PI / petals);
    ctx.fillStyle = flowers ? '#fff8da' : '#528b49';
    ctx.beginPath();
    ctx.ellipse(0, -2.4, flowers ? 1.35 : 2.4, 2.3, 0, 0, Math.PI * 2);
    ctx.fill();
    if (!flowers) {
      ctx.fillStyle = '#a4cd69';
      ctx.fillRect(-.4, -4, .8, 3);
    }
  }
  if (flowers) {
    ctx.fillStyle = '#edab38';
    ctx.beginPath();
    ctx.arc(0, 0, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
function drawTile(ch, tx, ty, px, py, tm) {
  ch = groundCh(ch, tx, ty);
  if (TXA === undefined) TXA = G.areas?.find(a => a.id === 'toxic') || null;
  if (TXA && tx >= TXA.x && ty >= TXA.y && tx < TXA.x + TXA.w && ty < TXA.y + TXA.h && tex(ch === 'm' || ch === 'c' ? 'tx_g2' : 'tx_g1', tx, ty, px, py)) return;   // ☠️ poisoned ground (the slime pools are props with their own rim: tx_puddle)
  const S = Math.ceil(TS) + 1;
  const hk = ch === 'i' || ch === '#' ? hTile(roomGrid[ty * G.map.w + tx], tx, ty) : '';   // 🏡 a home's ground floor not open yet
  if (hk === 'void') { ctx.fillStyle = '#1d1a22'; ctx.fillRect(px, py, S, S); return; }
  if (hk) ch = '#';
  switch (ch) {
    case 'm': if (tex('g_dirt', tx, ty, px, py)) return fieldDetail(ch, tx, ty, px, py);   // 🟫 dirt: the winding park paths + the ranch's pig yard (falls back to the lawn until the atlas has it)
    case '.': {   // one lawn under everything; clover / dots / flowers sit on it as soft patches (no tile squares)
      tex('g_grass', tx, ty, px, py); const v = hash(tx, ty);
      const o = ch === 'm' ? (v < .7 ? 'g_grass3' : v < .85 ? 'g_grass_dots' : '') : v < .1 ? 'g_grass_dots' : v < .16 ? 'g_grass_flowers' : v < .3 ? 'g_grass3' : '';
      if (o) {
        blendTex(o, "blob", tx, ty, px, py);
        if (ch === ".") meadowLeaves(tx, ty, px, py, o === "g_grass_flowers");
      }
      else fieldDetail(ch, tx, ty, px, py);
      return;
    }
    case 's': tex('g_sand', tx, ty, px, py); return fieldDetail(ch, tx, ty, px, py);
    case 'k': tex('g_terracotta', tx, ty, px, py); return plazaFinish(ch, tx, ty, px, py);
    case 'c': tex('g_cobble', tx, ty, px, py); return plazaFinish(ch, tx, ty, px, py);
    case 'p':
      if (!pierTile(tx, ty, px, py, tm)) {
        ctx.save();
        ctx.translate(Math.floor(px), Math.floor(py));
        ctx.scale(S / PU, S / PU);
        timberBoards(ctx, PU, PU, tx * 31 + ty);
        ctx.restore();
      }
      return;
    case ',': {
      const hz = tileAt(tx - 1, ty) === '=' && tileAt(tx + 1, ty) === '=', vt = tileAt(tx, ty - 1) === '=' && tileAt(tx, ty + 1) === '=';
      streetSurface(tx,ty,px,py,!(hz || vt));
      return;
    }
    case '=': {
      streetSurface(tx,ty,px,py,false);
      const zc = zebraAt(tx, ty);
      if (zc) { ctx.fillStyle = 'rgba(240,242,244,.92)'; for (let i = 0; i < 3; i++) zc === 'v' ? ctx.fillRect(px + (i + .2) * TS / 3, py + 1, TS / 6, TS - 2) : ctx.fillRect(px + 1, py + (i + .2) * TS / 3, TS - 2, TS / 6); return; }
      return;   // no yellow lane lines (user-set 17 Dec)
    }
    case 'w': {
      // deeper (darker) the further from land
      const dep = waterDepth(tx, ty);
      if (tex('g_water', tx, ty, px, py)) { if (dep) { ctx.fillStyle = `rgba(20,60,110,${dep * .07})`; ctx.fillRect(px, py, S, S); } }   // 🎨 painted water (tools/add_ground_cozy2.py), darker further out
      else { ctx.fillStyle = ['#5cb3e3', '#4aa2da', '#3d8fd1', '#3480c4', '#2c72b6'][dep]; ctx.fillRect(px, py, S, S); }
      const ph = Math.sin(tm * 1.5 + tx * .9 + ty * 1.7);
      if (dep >= 3 && hash(tx, ty) < .12) { const sp = (tm * .8 + hash(ty, tx) * 6) % 6; if (sp < 1) { ctx.fillStyle = `rgba(255,255,255,${.5 * (1 - sp)})`; ctx.fillRect(px + TS * .3, py + TS * .4, TS * .4 * (1 - sp * .5), Math.max(2, TS / 14)); } }
      ctx.fillStyle = 'rgba(255,255,255,.22)'; ctx.fillRect(px + TS * (.2 + ph * .1), py + TS * .3, TS * .35, Math.max(2, TS / 16));
      ctx.fillStyle = 'rgba(20,60,120,.18)'; ctx.fillRect(px + TS * .5, py + TS * (.7 + ph * .05), TS * .3, Math.max(2, TS / 16));
      if (',.sk'.includes(tileAt(tx, ty - 1))) { ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.fillRect(px, py, S, Math.max(2, TS / 12)); }
      return;
    }
    case 'i': { const rm = roomGrid[ty * G.map.w + tx]; const finish = roomFinishes.get(rm?.rk); if (finish) return roomFinish(finish, tx, ty, px, py, S, false);
      if (!tex((rm?.rk === 'house' && houseStyle(rm)[0]) || (rm?.rk === 'ghq' && ghqSt(rm, 0)) || FLOOR[rm?.rk] || 'fl_wood', tx, ty, px, py)) { ctx.fillStyle = '#b89a78'; ctx.fillRect(px, py, S, S); }
      if (!(rm?.rk === 'house' && houseStyle(rm)[0]) && !(rm?.rk === 'ghq' && ghqSt(rm, 0))) { ctx.fillStyle = 'rgba(112,80,59,.22)'; ctx.fillRect(px, py, S, S); }   // ☕ warm wash over shop floors (players' own floors stay as chosen)
      return; }
    case 'D': { tex('fl_wood', tx, ty, px, py); ctx.fillStyle = 'rgba(160,40,40,.55)'; ctx.fillRect(px + 2, py + TS * .2, TS - 4, TS * .6); return; }
    case '#': {
      const finish = roomFinishes.get(roomGrid[ty * G.map.w + tx]?.rk);
      const rm = roomGrid[ty * G.map.w + tx];
      if (rm && (hk === 'back' || !hk && ty === rm.y && tx > rm.x && tx < rm.x + rm.w - 1 || rm.rk === 'ghq' && ghqSt(rm, 1) && tileAt(tx, ty + 1) === 'i')) {   // 🎨 a gang HQ's wall sits inside its slot: the row above the floor
        if (finish) return roomFinish(finish, tx, ty, px, py, S, true);
        // back wall: wallpaper with a faint pattern, a chair rail, a darker wainscot and a skirting board
        const hw = rm.rk === 'house' ? G.shop.hwalls?.[houseStyle(rm)[1]] : rm.rk === 'ghq' && ghqSt(rm, 1) ? G.shop.hwalls?.[ghqSt(rm, 1)] : rm.rk === 'haunt' ? { c: '#5b3f2c', pat: 'plank' } : null, c = hw?.c || warmWall(WALL[rm.rk] || '#dddddd');   // 🏚️ the haunted house: old dark teak planks
        // the back wall stands taller than one tile: an upper band (with a cornice) above the room
        ctx.fillStyle = shade(c, .05); ctx.fillRect(px, py - TS, S, S);
        ctx.fillStyle = 'rgba(255,255,255,.10)'; for (let i = 0; i < 4; i++) ctx.fillRect(px + i * TS / 4 + TS / 8 - 1, py - TS + TS * .2, 2, TS * .8);
        ctx.fillStyle = shade(c, -.5); ctx.fillRect(px, py - TS, S, TS * .1);
        ctx.fillStyle = c; ctx.fillRect(px, py, S, S);
        ctx.fillStyle = 'rgba(255,255,255,.10)'; for (let i = 0; i < 4; i++) ctx.fillRect(px + i * TS / 4 + TS / 8 - 1, py + 3, 2, TS * .5);
        ctx.fillStyle = shade(c, -.18); ctx.fillRect(px, py + TS * .6, S, TS * .3);
        ctx.fillStyle = shade(c, .12); ctx.fillRect(px, py + TS * .58, S, Math.max(2, TS * .05));
        ctx.fillStyle = shade(c, -.45); ctx.fillRect(px, py + TS * .88, S, TS * .12);
        ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.fillRect(px, py, S, Math.max(2, TS * .06));
        if (hw?.pat) wallPat(hw, px, py, S, tx); else if (!hw && WALL_PAT[rm.rk]) wallPat({ c, pat: WALL_PAT[rm.rk] }, px, py, S, tx);
      } else if (rm) {
        // side and front walls: one solid wall with a wooden trim where it meets the floor
        ctx.fillStyle = '#2F2119'; ctx.fillRect(px, py, S, S);
        const fl = (dx, dy) => 'ioD'.includes(tileAt(tx + dx, ty + dy));
        ctx.fillStyle = finish?.trim || '#70503B';
        if (fl(1, 0)) ctx.fillRect(px + TS - TS * .14, py, TS * .14 + 1, S);
        if (fl(-1, 0)) ctx.fillRect(px, py, TS * .14, S);
        if (fl(0, -1)) ctx.fillRect(px, py, S, TS * .14);
      } else { ctx.fillStyle = '#2a2730'; ctx.fillRect(px, py, S, S); ctx.fillStyle = '#3a3542'; ctx.fillRect(px + 2, py + 2, TS - 4, TS - 4); }
      return;
    }
    case ' ': ctx.fillStyle = '#07090c'; ctx.fillRect(px, py, S, S); return;
    default: ctx.fillStyle = '#5e9b57'; ctx.fillRect(px, py, S, S);
  }
}
function houseInfo(b) {
  const h = wd?.houses?.[b.house]; if (!h) return { label: '🏠' };
  const [owner, cf] = h, mine = me && me.house === b.house;
  if (!owner) return { label: '🌱 ที่ว่าง' };
  return { label: `🏠 บ้าน${owner}`, stars: cf, mine };
}
// village homes take the look of their level; an empty plot is roped-off ground with a little sign
function homeSprite(b) {
  const i = b.house ?? b.yhouse; if (i === undefined) return b.sprite;
  const h = wd?.houses?.[i]; if (!h || !h[0]) return b.house !== undefined ? 'v_plot' : b.sprite;
  return G.homeLv?.[(h[11] || 1) - 1]?.spr || b.sprite;
}
// the words on a building's blank sign board: [name, small line, board's height above the foot in the picture's own tiles]
const BWORD = { b_police2_f: ['สถานีตำรวจ', 'POLICE', 2.24] };
function drawBuildingSprite(b, X, Y) {
  drawHome(b, X, Y);
  const w = BWORD[b.sprite]; if (w) { const cx = (b.x + b.w / 2) * TS + X, cy = (b.y + b.h - w[2] * (b.sc || 1)) * TS + Y, k = TS * (b.sc || 1); ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#6b2233';
    ctx.font = `700 ${Math.round(k * .32)}px 'Kodchasan','Noto Sans Thai',sans-serif`; ctx.fillText(w[0], cx, cy - k * .06); ctx.fillStyle = '#4a3a2c'; ctx.font = `700 ${Math.round(k * .15)}px 'Kodchasan',sans-serif`; ctx.fillText(w[1], cx, cy + k * .22); ctx.restore(); }
  if (b.house !== undefined && wd?.houses?.[b.house]?.[0]) spr('o_mailbox', b.x + b.w / 2 + 2.9, b.y + b.h + .3, X, Y);   // 📮 a letterbox where somebody lives
}
function drawHome(b, X, Y) {
  const sp = homeSprite(b), plot = sp === 'v_plot';
  const s = atlas && atlasImg && atlas.sprites[sp], cx = (b.x + b.w / 2) * TS + X, by = (b.y + b.h + .02) * TS + Y;
  if (s && !plot && !drawArea?.kind?.startsWith?.('room')) softShadow(cx, by - TS * .1, b.w * TS * .56, TS * .45, .3);   // the building's foot on the ground
  const k = b.sc && sp === b.sprite ? b.sc : 1;   // 📏 the new pictures grown to the characters' size (server/data.js BSC)
  if (plot && spr(sp, b.x + b.w / 2, b.y + b.h, X, Y)) return ctx.save(), ctx.font = `bold ${Math.round(TS * .32)}px sans-serif`, ctx.textAlign = 'center', ctx.textBaseline = 'middle', ctx.fillStyle = '#4a2a12', ctx.fillText('ที่ว่าง', cx, by - TS * 3), ctx.restore();   // written on its board
  if (s && !FX_LOW && spr(sp, b.x + b.w / 2, b.y + b.h + .02, X, Y, k)) { const w = s[2] / atlas.tile * TS * k, h = s[3] / atlas.tile * TS * k; bldShade(s, Math.round(cx - w / 2), Math.round(by - h), Math.round(w), Math.round(h)); return; }
  if (!spr(sp, b.x + b.w / 2, b.y + b.h + .02, X, Y, k)) { ctx.fillStyle = '#8a7a6a'; ctx.fillRect(b.x * TS + X, b.y * TS + Y, b.w * TS, b.h * TS); }
}
function drawBuildingSign(b, X, Y) {
  const sn = homeSprite(b), s = atlas?.sprites[sn]; const hTiles = s ? s[3] / atlas.tile * (b.sc && sn === b.sprite ? b.sc : 1) : b.h;
  const cx = (b.x + b.w / 2) * TS + X, top = (b.y + b.h - hTiles) * TS + Y;
  if (sn === 'v_plot') return;
  if (b.house !== undefined) {
    const h = houseInfo(b);
    sign(h.label + (h.stars ? ` ⭐${h.stars}` : ''), cx, top - TS * .1, { size: TS * .26, bg: h.mine ? 'rgba(255,201,77,.95)' : h.forSale ? 'rgba(40,120,70,.95)' : undefined, color: h.mine ? '#2F2119' : undefined, hang: !h.mine && !h.forSale });
    return;
  }
  if (b.deco && !b.label) return;
  if (b.renov) { sign(`🚧 ${b.label} · ปิดปรับปรุง`, cx, top - TS * .15, { size: TS * .32, bg: 'rgba(150,90,10,.92)', border: '#ffc94d88' }); return; }
  if (b.deco) { ctx.globalAlpha = .75; sign(`${b.icon} ${b.label}`, cx, top - TS * .1, { size: TS * .26, hang: 1 }); ctx.globalAlpha = 1; return; }
  const open = isOpen(b.id);
  sign(`${b.icon} ${b.label}${open ? '' : ' · ปิด'}`, cx, top - TS * .15, { size: TS * .34, bg: open ? undefined : 'rgba(110,40,32,.9)', hang: 1 });
  const o = G.hours[b.id]; if (o && o[1] - o[0] < 24) sign(`${hhmm(o[0])}–${hhmm(o[1])}`, cx, top + TS * .32, { size: TS * .22, bg: 'rgba(38,27,20,.7)' });
}

// Sheet cell and horizontal anchor, in tiles from the left wall.
const wallPlaques = {
  r_toolshop: [0, 10.36], r_dealer: [1, 5.65], r_school: [2, 11.98], r_bank: [3, 11.85], r_hospital: [4, 10.75], r_office: [5, 10.65],
  r_police: [6, 11.73], r_warehouse: [7, 9.8], r_restaurant: [8, 9.8], r_kitchen: [9, 5.75], r_rider: [10, 11.95], r_fashion: [11, 10.72],
  r_cstore: [12, 10.55], r_cstore3: [13, 10.8], r_cstore4: [14, 11.85], r_furnshop: [15, 8.75], r_barber: [16, 11], r_pet1: [17, 5.55],
  r_pet2: [18, 9.02], r_flower: [19, 9.02], r_casino: [20, 11.2], r_arcade: [21, 9.65], r_inn: [22, 11], r_bar: [23, 9.4],
  r_bakery: [24, 5.2], r_condo: [25, 13.85], r_gym1: [26, 11.1], r_jail: [27, 9.75], r_garage: [28, 8.85], r_mayorhome: [29, 9.75],
  r_admin: [21, 13.8]
};
const hauntedPlaques = [[30, 8.1], [31, 8.85], [32, 10.6], [33, 11.2], [34, 11.15], [35, 10]];
function drawWallPlaque(r, X, Y) {
  const slot = r.rk === 'haunt' ? hauntedPlaques[r.hk] : wallPlaques[r.id];
  if (!slot) return;
  const sheet = bldImg('indoor/plaques');
  if (!sheet) return;
  const [cell, anchor] = slot, size = Math.round(TS * 1.12);
  ctx.drawImage(sheet, cell % 6 * 96, Math.floor(cell / 6) * 96, 96, 96,
    Math.round(X + (r.x + anchor) * TS - size / 2), Math.round(Y + (r.y - .88) * TS), size, size);
}

const floorTextiles = /rug|carpet|welcome|^hf_mat$/;
function paintMount(sprite, key, x, y, w, h) {
  // These two racks also have freestanding variants. End at the shelf lip.
  const fraction = key === 'x_tools' ? .85 : key === 'x_helmets' ? .73 : 1;
  ctx.drawImage(sprite, 0, 0, sprite.naturalWidth, Math.round(sprite.naturalHeight * fraction),
    x, y, w, h * fraction);
}
const mountLayout = new WeakMap();
function drawMounts(r) {
  const cached = mountLayout.get(r);
  if (cached) {
    for (const [key, x, y, w, h] of cached) {
      const sprite = bldImg('indoor/' + key);
      if (sprite) paintMount(sprite, key, x, y, w, h);
    }
    return;
  }
  const layout = [];
  let ready = true;
  const plaque = r.rk === 'haunt' ? hauntedPlaques[r.hk] : wallPlaques[r.id];
  const taken = plaque ? [[plaque[1], .56]] : [];
  for (const [key, x, y] of r.furniture) {
    if (/door|elev/.test(key) && y - r.y < 1.3) taken.push([x - r.x, .64]);
  }
  for (const [key, x, , mount] of r.furniture) {
    if (mount !== 'wall') continue;
    const sprite = bldImg('indoor/' + key);
    if (!sprite) { ready = false; continue; }
    const small = /clock|cctv|cuffs|alarm|keys/.test(key);
    const wide = /board|neon|sign|shelf|hood|aircon|map|photos/.test(key);
    const scale = Math.min((small ? .68 : wide ? 1.88 : 1.22) / sprite.naturalWidth,
      (small ? .68 : 1.32) / sprite.naturalHeight);
    const k = G.roomSize?.[key] || 1; let w = sprite.naturalWidth * scale * k, h = sprite.naturalHeight * scale * k;   // 📏 data_sizes.js
    let best, score = Infinity;
    // Prefer the designed anchor, shrink only when the wall is crowded.
    for (let factor = 1; factor > .45; factor -= .1) {
      const radius = w * factor / 2;
      for (let cx = 1.32 + radius; cx < r.w - 1.32 - radius; cx += .05) {
        const cost = Math.abs(cx - (x - r.x)) + (1 - factor) * 4;
        if (cost >= score || taken.some(([p, a]) => Math.abs(cx - p) < radius + a + .06)) continue;
        score = cost;
        best = [cx, factor];
      }
    }
    const [cx, factor] = best || [r.w / 2, .45];
    w *= factor; h *= factor;
    taken.push([cx, w / 2]);
    const top = /lantern|hanging/.test(key) ? -.94 : (small ? -.32 : -.1) - h / 2;
    layout.push([key, cx - w / 2, top, w, h]);
    paintMount(sprite, key, cx - w / 2, top, w, h);
  }
  if (ready) mountLayout.set(r, layout);
}

function drawTextiles(r, mat) {
  for (const [key, wx, wy] of r.furniture) {
    if (!floorTextiles.test(key)) continue;
    const x = wx - r.x, y = wy - r.y;
    if (/welcome|c_rug/.test(key)) mat(x - 1, r.h - 2.12, 2, .92, key === 'c_rug2' ? 2 : 3);
    else if (/carpet/.test(key)) mat(x - 1.56, 3.6, 3.12, r.h - 5, 4);
    else if (key === 'hf_mat') mat(x - 2, y - 1.85, 4, 2.18, 6);
    else if (r.rk === 'bar') mat(x - 1.68, 6.56, 3.36, 2.18, 0);
    else if (r.rk === 'condo') mat(x - 2.1, 6.96, 4.2, 3.48, x < 8 ? 1 : 2);
    else if (r.rk === 'furnshop') mat(x < 7 ? 1.45 : 9, 4.24, 3.94, 2.48, x < 7 ? 1 : 2);
    else if (key === 'l_rug') mat(3.25, 7.1, 3.45, 2.6, 7);
    else {
      const cell = key === 'f_rug_round' ? 8 : key === 'f_rug_blue' ? 2 : 1;
      mat(x - 1.48, Math.min(y - 1.62, r.h - 3.18), 2.96, 1.94, cell);
    }
  }
}

// Textiles, inlaid borders and safety markings under the furniture, in room coordinates.
function interiorDetails(r, X, Y) {
  const style = roomFinishes.get(r.rk);
  if (!style) return;
  drawWallPlaque(r, X, Y);

  ctx.save();
  ctx.translate(X + r.x * TS, Y + r.y * TS);
  ctx.scale(TS, TS);
  const paint = (color, x, y, w, h) => { ctx.fillStyle = color; ctx.fillRect(x, y, w, h); };
  const line = (color, x, y, w, h, thickness) => {
    ctx.strokeStyle = color; ctx.lineWidth = thickness; ctx.strokeRect(x, y, w, h);
  };
  const cloth = bldImg('indoor/textiles');
  const mat = (x, y, w, h, cell) => {
    if (!cloth) return;
    const sx = cell % 3 * 192, sy = Math.floor(cell / 3) * 192;
    if (h <= w) {
      ctx.drawImage(cloth, sx, sy, 192, 192, x, y, w, h);
      return;
    }
    // Keep the woven ends in proportion and repeat only the centre of a runner.
    const cap = w * .23, length = h - 2 * cap, repeats = Math.ceil(length / (w * .25));
    ctx.drawImage(cloth, sx, sy, 192, 64, x, y, w, cap);
    for (let i = 0; i < repeats; i++) {
      ctx.drawImage(cloth, sx, sy + 64, 192, 64, x, y + cap + i * length / repeats, w, length / repeats);
    }
    ctx.drawImage(cloth, sx, sy + 128, 192, 64, x, y + h - cap, w, cap);

  };
  drawMounts(r);
  if (r.rk === 'haunt') {
    drawTextiles(r, mat);
    ctx.restore();
    return;
  }
  const mid = r.w / 2;
  const side = r.w - 1;
  // Shadowed wall posts with brass collars and a continuous floor border.
  for (const x of [1, side - .28]) {
    paint('#352028', x, -1, .28, 2);
    paint(style.trim, x + .045, -.94, .19, 1.9);
    paint('#ffffff38', x + .05, -.94, .04, 1.9);
    for (const y of [-.85, .7]) paint('#e7b269', x, y, .28, .085);
  }
  line('#40243145', 1.18, 1.18, r.w - 2.36, r.h - 2.36, .08);
  line('#ffe2a958', 1.26, 1.26, r.w - 2.52, r.h - 2.52, .035);
  switch (r.rk) {
    case 'casino':
      for (const x of [2, 10]) for (const y of [5, 8.25]) mat(x, y, 4, 2.3, 1);
      break;
    case 'cstore': {
      const accent = { cstore: '#50877a', cstore3: '#b06544', cstore4: '#577da0' }[r.bld] || '#50877a';
      for (const x of [1.4, 8.4]) for (const y of [5.65, 8.35]) {
        paint(accent, x, y, 4.2, .12);
        paint('#fff5da', x, y + .12, 4.2, .045);
      }
      break;
    }
    case 'kitchen':
      for (const x of [1.4, 8.6]) mat(x, 3.1, 4, .92, 3);
      break;
    case 'gym':
      for (const x of [1.55, 9.15]) {
        paint('#2b415939', x, 3.35, 5.3, 6.35);
        line('#fff2d7a8', x, 3.35, 5.3, 6.35, .07);
      }
      break;
    case 'jail':
      paint('#3d536329', 1.3, 1.3, 11.4, 2.15);
      line('#4c596579', 1.3, 1.3, 11.4, 2.15, .06);
      break;
    case 'mayorhome':
      for (const x of [5.8, 10.2]) {
        paint('#67312075', x, 4.3, .12, 4.6);
        paint('#ffe295', x + .04, 4.3, .04, 4.6);
      }
      break;
    case 'adminroom':
      for (const x of [1.45, 9.65]) line('#96e9eeac', x, 2, 4.9, 7.75, .075);
      break;
    case 'hospital':
      paint('#73b9ba42', 1.3, 3.7, 4.7, 5.1);
      line('#408f97', 6.35, 1.5, .8, 7.55, .07);
      paint('#67ac9e50', 7.6, 4.75, 7, 2.85);
      paint('#499e95', 7.4, 8.45, 1.2, .4); paint('#499e95', 7.8, 8.05, .4, 1.2);
      break;
    case 'toolshop':
      mat(5.85, 3.1, 2.3, 5.65, 3);
      for (const x of [1.35, 8.7]) {
        paint('#5c342235', x, 4.2, 3.95, 1.8);
        line('#f6d295', x, 4.2, 3.95, 1.8, .04);
      }
      break;
    case 'garage': case 'warehouse': case 'dealer': case 'rider':
      ctx.setLineDash([.38, .22]);
      for (const x of [1.5, 8.6]) line('#fff2b9ce', x, 3.5, 3.9, 4.95, .085);
      break;
    case 'restaurant': case 'bakery':
      for (const x of [2.05, 9.25]) for (const y of [4.35, 7.08]) mat(x, y, 2.7, 1.78, r.rk === 'restaurant' ? 7 : 6);
      break;
    case 'office': case 'school': case 'police': case 'bank':
      for (const x of [1.4, mid + 1.45]) line('#6b443775', x, 3.45, mid - 2.85, r.h - 5, .085);
      break;
    case 'plantshop': case 'petshop': case 'furnshop': case 'fashion': case 'barber':
      for (const x of [1.4, 8.6]) {
        paint('#61372920', x, 3.65, 4, 4.95);
        line('#ffedbbac', x, 3.65, 4, 4.95, .065);
      }
      break;
    case 'inn': case 'condo': case 'bar': case 'arcade':
      mat(mid - 1, 3.5, 2, r.h - 5.1, r.rk === 'arcade' ? 5 : 4);
      break;
  }
  drawTextiles(r, mat);
  ctx.restore();
}
