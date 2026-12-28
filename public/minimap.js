// minimap: the map you are on (inside a building: the map outside it)
const miniBase = {};
const MINI_COLORS = { '=': '#555a63', ',': '#b7b4a6', c: '#a89c86', w: '#4aa3d1', p: '#a47b50', s: '#e3d19a', f: '#7b5538', B: '#c0643a', T: '#2f6b3a', '.': '#5e9b57', o: '#5e9b57', m: '#7fb04e', k: '#c98a5a', ' ': '#07090c' };
function paintAtlasMap(g, a, k) {
  const isTox = a.id === 'toxic', sn = false;
  for (let y = 0; y < a.h; y++) for (let x = 0; x < a.w; x++) {
    const ch = G.map.tiles[a.y + y][a.x + x];
    g.fillStyle = ch === 'w' ? (isTox ? '#2f6e52' : sn ? '#5cb8dc' : '#38b2d4')
      : ch === 's' ? (sn ? '#eae0c8' : '#ecd498')
      : ch === '=' ? (sn ? '#747882' : '#6c666a')
      : ch === ',' || ch === 'c' || ch === 'o' || ch === 'k' ? (sn ? '#dce2ec' : '#d8c29e')
      : ch === 'g' ? (sn ? '#c4b8aa' : '#9a6c40')
      : ch === 'm' ? (isTox ? '#7d6e50' : sn ? '#d8e0ea' : '#b08e62')
      : ch === 'p' ? '#b08054'
      : isTox ? '#426640' : sn ? '#e6eff8' : '#74ae48';
    g.fillRect(x * k, y * k, k + .5, k + .5);
    if (ch === 'T') { g.fillStyle = isTox ? '#284a2a' : sn ? '#6c9c78' : '#3d8236'; g.beginPath(); g.arc((x + .5) * k, (y + .5) * k, k * .48, 0, 7); g.fill(); }
  }
  drawZonesOnMap(g, a, k, false);
  const at = typeof atlas !== 'undefined' && atlas?.sprites ? atlas : null;
  const img = at && (typeof atlasImg !== 'undefined' ? atlasImg : null);
  const ok = !!(at && img && img.complete && img.naturalWidth);
  for (const b of G.map.buildings) {
    if (b.x < a.x || b.x >= a.x + a.w || b.y < a.y || b.y >= a.y + a.h) continue;
    const bx = (b.x - a.x) * k, by = (b.y - a.y) * k, bw = b.w * k, bh = b.h * k;
    const sp = ok && b.sprite && at.sprites[b.sprite];
    if (sp) {
      const dh = Math.max(bh, bw * (sp[3] / Math.max(1, sp[2])));
      g.drawImage(img, sp[0], sp[1], sp[2], sp[3], bx, by + bh - dh, bw, dh);
    } else {
      g.fillStyle = b.renov ? '#d9a21f' : b.deco ? '#b9a48f' : b.house !== undefined ? '#d98f6a' : '#4d5b7a';
      g.fillRect(bx, by, bw, bh);
    }
  }
}
function buildMini() {
  for (const a of G.areas.filter(a => a.kind === 'map')) {
    const c = document.createElement('canvas'); c.width = a.w * 4; c.height = a.h * 4; const g = c.getContext('2d');
    paintAtlasMap(g, a, 4);
    miniBase[a.id] = c;
  }
}
// the football pitch and the amusement park's rides painted onto a map canvas (minimap: k = 2 px per tile; big map: k = its scale)
function drawZonesOnMap(g, A, k, icons) {
  if (A.id !== 'town') return;
  const L = (x, y) => [(x - A.x) * k, (y - A.y) * k];
  const P0 = G.football?.pitch;
  if (P0) {
    const [px, py] = L(P0.x, P0.y), w = P0.w * k, h = P0.h * k;
    for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#5aa04f' : '#66ad5a'; g.fillRect(px + w * i / 6, py, w / 6 + .5, h); }
    g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = Math.max(1, k * .18); g.strokeRect(px, py, w, h);
    g.beginPath(); g.moveTo(px + w / 2, py); g.lineTo(px + w / 2, py + h); g.stroke();
    g.beginPath(); g.arc(px + w / 2, py + h / 2, Math.min(w, h) * .16, 0, 7); g.stroke();
    const gh = G.football.goalH * k; g.fillStyle = '#ffffff'; g.fillRect(px - k * .6, py + (h - gh) / 2, k * .6, gh); g.fillRect(px + w, py + (h - gh) / 2, k * .6, gh);
    for (const d of G.football.deco) if (d[0] === 'stands' || d[0] === 'dugout' || d[0] === 'score' || d[0] === 'kiosk') {
      const sw = d[0] === 'stands' ? 6 : d[0] === 'dugout' ? 4 : d[0] === 'score' ? 3 : 2, sh = d[0] === 'stands' ? 3 : 1.6, [x, y] = L(d[1] - sw / 2, d[2] - sh);
      g.fillStyle = d[0] === 'stands' ? '#5f8fb0' : d[0] === 'score' ? '#34383f' : '#b07a4a'; g.fillRect(x, y, sw * k, sh * k);
    }
    if (icons) { g.font = `${Math.max(10, k * 2.2)}px 'Apple Color Emoji','Noto Color Emoji',serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('⚽', px + w / 2, py + h / 2); }
  }
  const RC = { carousel: '#f29ac1', ferris: '#f7c25c', coaster: '#e0675a', pool: '#5fc2ea', bumper: '#9b86e0', shooting: '#f2a35c' };
  for (const st of G.stations) if (st.type === 'ride' && st.w) {
    const [x, y] = L(st.cx - st.w / 2, st.cy - st.h / 2);
    g.fillStyle = RC[st.k] || '#f29ac1'; g.beginPath(); g.roundRect ? g.roundRect(x, y, st.w * k, st.h * k, Math.min(6, k)) : g.rect(x, y, st.w * k, st.h * k); g.fill();
    if (icons) { g.font = `${Math.max(10, k * 1.6)}px 'Apple Color Emoji','Noto Color Emoji',serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(st.icon, x + st.w * k / 2, y + st.h * k / 2); }
  }
  if (G.parkArch) { const [x, y] = L(G.parkArch.x - 2, G.parkArch.y - .8); g.fillStyle = '#b5533c'; g.fillRect(x, y, 4 * k, .8 * k); }
  const R = G.ranch;
  if (R) {   // 🐄 the ranch: pasture, white fence with its gate, the three barns and the pigs' mud
    const [x0, y0] = L(R.x0, R.y0), w = (R.x1 - R.x0 + 1) * k, h = (R.y1 - R.y0 + 1) * k;
    g.fillStyle = SEA_MAPG[SEA.k] || '#8cc46a'; g.fillRect(x0, y0, w, h);
    g.fillStyle = '#7a5a3c'; { const [mx, my] = L(R.x0 + 9, 65); g.fillRect(mx, my, 7 * k, 6 * k); }
    g.strokeStyle = '#fbf6ea'; g.lineWidth = Math.max(1, k * .35); g.strokeRect(x0 + .5, y0 + .5, w - 1, h - 1);
    { const [gx, gy] = L(R.gate[0], R.y1); g.fillStyle = ranchOpen() ? (SEA_MAPG[SEA.k] || '#8cc46a') : '#a0703f'; g.fillRect(gx, gy, (R.gate[1] - R.gate[0] + 1) * k, k); }
    for (const b of R.barns) { const [bx, by] = L(b.x - 2, R.y0 + 1); g.fillStyle = b.k === 'cow' ? '#c8382f' : b.k === 'pig' ? '#9a8f80' : '#b8875a'; g.fillRect(bx, by, 4 * k, 4 * k); }
    if (icons) { g.font = `${Math.max(12, k * 3)}px 'Apple Color Emoji','Noto Color Emoji',serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('🐄', x0 + w / 2, y0 + h * .62); }
  }
  const T = STN('gate_temple')?.facade;
  if (T) {   // 🛕 the temple front in town: a gold block, the way in to the temple grounds
    const [tx, ty] = L(T.x0, T.by - 5.6); g.fillStyle = '#e2b13c'; g.fillRect(tx, ty, T.w * k, 5.6 * k); g.fillStyle = '#c9472f'; g.fillRect(tx, ty + 1.6 * k, T.w * k, 1.2 * k);
    if (icons) { g.font = `${Math.max(12, k * 2.6)}px 'Apple Color Emoji','Noto Color Emoji',serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('🛕', tx + T.w * k / 2, ty + 2.8 * k); }
  }
}
const outPos = (x, y) => { const r = roomOf(x, y); return r ? r.outside : { x, y }; };
const MAP_IMG = {};
let curMapId = '';
function mapArt(id) {
  if (!/^(town|housing|temple|toxic)$/.test(id || '')) return null;
  const sn = SEA.k && id !== 'toxic';   // 🍂 the same map in the season's colours (tools/cut_season.py maps)
  const key = sn ? `${id}_${SEA.k}` : id;
  if (!MAP_IMG[key]) {
    const im = new Image(); im._alt = 0;
    im.onload = () => { try { drawMini(); if (curMapId === id && !$('#mapView')?.classList.contains('hidden')) openMap(id, true); } catch {} };
    im.onerror = () => {
      if (im._alt === 0) { im._alt = 1; im.src = `assets/maps/${id}.webp?v=102`; }
    };
    im.src = `assets/maps/${key}.webp?v=102${sn ? 's' + SEA_V : ''}`;
    MAP_IMG[key] = im;
  }
  return MAP_IMG[key].complete && MAP_IMG[key].naturalWidth ? MAP_IMG[key] : null;
}
function drawMini() {
  const m = P.get(myId); if (!m) return;
  const mapId = mapOf(areaOf(m.x, m.y)?.id), A = AREA[mapId], base = miniBase[mapId]; if (!base) return;
  // a window that follows you (the town grew too big to show whole): 70 x 52 tiles around you, clamped to the map
  // drawn at the screen's pixel density (max 2x) so it stays sharp on phones
  const R = ECO ? 1 : Math.min(2, Math.max(1, Math.round(devicePixelRatio || 1))), MW = 140, MH = 104, mini = $('#mini'); if (mini.width !== MW * R || mini.height !== MH * R) { mini.width = MW * R; mini.height = MH * R; }
  const g = mini.getContext('2d'); g.setTransform(R, 0, 0, R, 0, 0); g.imageSmoothingEnabled = false; g.fillStyle = '#1b2a1e'; g.fillRect(0, 0, MW, MH);
  let mmK = 1;   // 🐺 a sniffing wolf sees the whole town shrunk into the minimap (dots stay big)
  const bw2 = A.w * 2, bh2 = A.h * 2;
  if (WW.ph === 'on' && wwSniffing() && mapId === 'town') { mmK = Math.min(MW / bw2, MH / bh2); g.setTransform(mmK * R, 0, 0, mmK * R, (MW - bw2 * mmK) / 2 * R, (MH - bh2 * mmK) / 2 * R); }
  else { const q = outPos(m.rx, m.ry), fit = (c, size, view) => size <= view ? (size - view) / 2 : clamp(c - view / 2, 0, size - view);
    const ox = Math.round(fit((q.x - A.x) * 2, bw2, MW)), oy = Math.round(fit((q.y - A.y) * 2, bh2, MH)); g.setTransform(R, 0, 0, R, -ox * R, -oy * R); }
  const _art = mapArt(mapId);
  g.imageSmoothingEnabled = true; g.drawImage(_art || base, 0, 0, bw2, bh2); g.imageSmoothingEnabled = false;
  const tNow = performance.now();
  const wwOnMap = WW.ph === 'on' && (WW.me === 'wolf' || WW.me === 'alive'), sniff = wwSniffing(), wolfMe = wwIsWolf();
  for (const p of P.values()) {
    if (!inMyDim(p)) continue;
    if (wwOnMap) {   // 🌕 werewolf night: humans see nobody; wolves see their pack (purple), and humans (red) while sniffing
      if (p.id === myId || mapId !== 'town') continue;
      const isW = p.wwm || WW.wolves?.includes(p.id), isH = WW.humans?.includes(p.id) && !wwHidden(p.id);
      if (!(wolfMe && (isW || sniff && isH))) continue;
      const mx = (p.rx - A.x) * 2, my = (p.ry - A.y) * 2, s = (isH ? 12 : 6) / mmK, blink = (tNow / 220 | 0) % 2;
      if (isH) { const k = (tNow % 700) / 700; g.strokeStyle = `rgba(255,40,40,${1 - k})`; g.lineWidth = 2 / mmK; g.beginPath(); g.arc(mx, my, s * (.6 + k * 1.2), 0, 7); g.stroke(); }   // a red pulse round every human
      g.fillStyle = '#fff'; g.fillRect(mx - s / 2 - 1 / mmK, my - s / 2 - 1 / mmK, s + 2 / mmK, s + 2 / mmK); g.fillStyle = isH ? (blink ? '#ff1a1a' : '#ff8080') : '#b44dff'; g.fillRect(mx - s / 2, my - s / 2, s, s);
      continue;
    }
    if (p.zb && areaOf(p.rx, p.ry)?.id === A?.id || p.zb && mapId === areaOf(p.rx, p.ry)?.id) { g.fillStyle = '#ff2b2b'; g.fillRect((p.rx - A.x) * 2 - 2, (p.ry - A.y) * 2 - 2, 4, 4); continue; }
    if (p.npc || p.id === myId) continue;
    const q = outPos(p.rx, p.ry); if (mapOf(areaOf(q.x, q.y)?.id) !== mapId) continue;
    const s = 5, mx = (q.x - A.x) * 2, my = (q.y - A.y) * 2;
    if (Math.hypot(q.x - (p._mmx ?? q.x), q.y - (p._mmy ?? q.y)) > .004) p._mmt = tNow; p._mmx = q.x; p._mmy = q.y;
    if (tNow - (p._mmt || 0) < 600) { const k = ((tNow + Math.abs(p.id) * 137) % 900) / 900; g.strokeStyle = `rgba(255,255,255,${.85 * (1 - k)})`; g.lineWidth = 1.5; g.beginPath(); g.arc(mx, my, 3 + k * 7, 0, 7); g.stroke(); }   // walking right now: a ripple
    g.fillStyle = '#fff'; g.fillRect(mx - s / 2 - 1, my - s / 2 - 1, s + 2, s + 2);
    g.fillStyle = p.adm && !p.nn ? `hsl(${(performance.now() / 8) % 360},90%,55%)` : COLORS[Math.abs(p.id * 7 + (p.av || 0)) % COLORS.length]; g.fillRect(mx - s / 2, my - s / 2, s, s);
  }
  misMini(g, A, mapId);
  eerMini(g, A, mapId);   // 🌙 eerie.js
  if (ZN.ph === 'on' && ZN.me === 'alive' && mapId === 'town') {   // 🧟 zombie night: the minimap goes dark, only a small circle around you is lit
    const q = outPos(m.rx, m.ry), mx = (q.x - A.x) * 2, my = (q.y - A.y) * 2, d = g.createRadialGradient(mx, my, 10, mx, my, 34);
    d.addColorStop(0, 'rgba(0,8,2,0)'); d.addColorStop(1, 'rgba(0,8,2,.93)'); g.fillStyle = d; g.fillRect(-2000, -2000, 6000, 6000);
  }
  if (me?.alms && mapId === 'town') { const b = (performance.now() / 350 | 0) % 2; me.alms.pts.forEach((q, i) => { if (me.alms.got[i]) return; const x = (q[0] - A.x) * 2, y = (q[1] - A.y) * 2; g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill(); g.fillStyle = b ? '#ffb300' : '#ffd84d'; g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); });
  }
  if (mapId === 'town') { const x = (74 - A.x) * 2, y = (67 - A.y) * 2, big = me?.alms?.got.every(Boolean); g.font = `${big ? 20 : 14}px 'Apple Color Emoji','Noto Color Emoji',serif`; g.textAlign = 'center'; g.fillText('🛕', x, y + 5); }
  if (mapId === 'town' && mmK === 1) { const c = STN('cave'); if (c) { const x = (c.x - A.x) * 2, y = (c.y - A.y) * 2, R0 = 7;   // 🗝️ the treasure cave: a dark arch in a gold ring (players could not find it)
    g.fillStyle = '#ffd45c'; g.beginPath(); g.arc(x, y, R0, 0, 7); g.fill(); g.fillStyle = '#6d5a4a'; g.beginPath(); g.arc(x, y, R0 - 1.6, 0, 7); g.fill(); g.fillStyle = '#140c10'; g.beginPath(); g.arc(x, y, 3, Math.PI, 0); g.lineTo(x + 3, y + 4); g.lineTo(x - 3, y + 4); g.closePath(); g.fill(); g.fillStyle = '#ffd45c'; g.fillRect(x - 1, y + 1, 2, 2); } }
  if (me?.dogq?.kind === 'thief' && mapId === 'town') { const b = (performance.now() / 300 | 0) % 2, x0 = (me.dogq.x - A.x) * 2, y0 = (me.dogq.y - A.y) * 2; g.fillStyle = '#fff'; g.beginPath(); g.arc(x0, y0, 8, 0, 7); g.fill(); g.fillStyle = b ? '#ff2a2a' : '#a80000'; g.beginPath(); g.arc(x0, y0, 6, 0, 7); g.fill(); }
  if (me?.dogq?.hc && mapId === 'town') { const [hx, hy, hr] = me.dogq.hc; g.strokeStyle = (performance.now() / 400 | 0) % 2 ? '#ffd23a' : '#ff9f1a'; g.lineWidth = 3; g.setLineDash([6, 4]); g.beginPath(); g.arc((hx - A.x) * 2, (hy - A.y) * 2, hr * 2, 0, 7); g.stroke(); g.setLineDash([]); g.font = '16px serif'; g.textAlign = 'center'; g.fillText('🐕', (hx - A.x) * 2, (hy - A.y) * 2 + 6); }
  { const q = PETST.get(myId); if (q && mapOf(areaOf(q.x, q.y)?.id) === mapId) { const mx = (q.x - A.x) * 2, my = (q.y - A.y) * 2; g.fillStyle = '#fff'; g.beginPath(); g.arc(mx, my, 4.5, 0, 7); g.fill(); g.fillStyle = '#ff7eb0'; g.beginPath(); g.arc(mx, my, 3, 0, 7); g.fill(); } }   // your pet: a pink dot
  { // you: drawn last, bigger, with a pulsing ring so you can always find yourself
    const q = outPos(m.rx, m.ry), mx = (q.x - A.x) * 2, my = (q.y - A.y) * 2, k = (performance.now() % 1200) / 1200;
    g.strokeStyle = `rgba(255,230,60,${1 - k})`; g.lineWidth = 2.5; g.beginPath(); g.arc(mx, my, 6 + k * 11, 0, 7); g.stroke();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(mx, my, 6, 0, 7); g.fill();
    g.fillStyle = '#ff2a10'; g.beginPath(); g.arc(mx, my, 4.2, 0, 7); g.fill();
  }
  g.setTransform(1, 0, 0, 1, 0, 0);
  $('#miniName').textContent = `🗺️ ${A.yard && wd?.houses?.[A.house]?.[0] ? 'บ้าน' + wd.houses[A.house][0] : A.name}`;
}


// 🙏 a soft warm glow around you while on the alms round
function drawAlmsGlow(X, Y) {
  const p = me?.alms && P.get(myId); if (!p || drawArea?.id !== 'town') return;
  const x = p.x * TS + X, y = (p.y - .4) * TS + Y, r = TS * (1.15 + Math.sin(Date.now() / 600) * .06);
  const g = ctx.createRadialGradient(x, y, TS * .15, x, y, r); g.addColorStop(0, 'rgba(255,214,120,.26)'); g.addColorStop(1, 'rgba(255,190,90,0)');
  ctx.save(); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.restore();
}
