'use strict';
// 🗺️ full-screen map of an outdoor area
// (part of game.js, split out 12 Dec: the server puts this file back at its `//#part bigmap.js` line, inside game.js's wrapper)
// full-screen map of one outdoor area: a clean, simplified drawing with numbered markers
// and a legend underneath. Tap a marker or a legend row to get the yellow guide arrow.
const MAP_COL = { '=': '#5d636d', ',': '#c9c5b5', c: '#c4b494', w: '#5fb4e6', p: '#b48a5c', s: '#ecdcab', f: '#8a6040', B: '#9a8a7a', T: '#6fae5c', '.': '#8cc56f', o: '#8cc56f', m: '#a7d07a', k: '#e0b083', ' ': '#07090c' };
let mapZoom = 1, mapCur = null, mapMode = 'places', mapCat = 'fav';
// ⭐ the first tab is short (no scrolling): your home + workplace, today's quest places, where you went last, then the everyday places
const MAP_DAILY = ['cstore', 'market', 'bank', 'hospital', 'restaurant', 'sweets', 'fishclub', 'toolshop', 'craft', 'cave'];
const mapRecent = () => { try { const v = JSON.parse(localStorage.getItem('lt_mrec') || '[]'); return Array.isArray(v) ? v : []; } catch { return []; } };
const mapWent = k => { try { localStorage.setItem('lt_mrec', JSON.stringify([k, ...mapRecent().filter(x => x !== k)].slice(0, 4))); } catch { } };
// branches of one shop, bus stops, bike stands = one card that goes to the nearest one (the pins on the picture stay)
function mapGroup(places, x, y) {
  const by = new Map();
  for (const pl of places) {
    const name = pl.kind === 'home' || pl.kind === 'gate' || pl.hl ? pl.key : pl.label.split(/ · | สาขา/)[0], g = by.get(name), d = Math.hypot(pl.x - x, pl.y - y);
    if (!g) by.set(name, { ...pl, n2: 1, d, keys: [pl.key], all: pl.label, name: pl.kind === 'home' || pl.kind === 'gate' ? pl.label : pl.label.split(' · ')[0].split(' สาขา')[0] });
    else { g.n2++; g.keys.push(pl.key); g.all += ' ' + pl.label; if (d < g.d) Object.assign(g, { key: pl.key, sub: pl.sub, x: pl.x, y: pl.y, d }); }
  }
  return [...by.values()];
}
function mapFav(cards, mine, quests, recent, max = 13) {   // cards in order of use, no repeats
  const out = [], add = (k, tag) => { const c = cards.find(c => c.keys.includes(k) || c.keys.includes('door_' + k)); if (c && !out.some(o => o.key === c.key)) out.push({ ...c, tag }); };
  for (const c of cards) if (c.hl) add(c.key, 'ของฉัน');
  for (const k of mine) add(k, 'งานของฉัน'); for (const k of quests) add(k, 'เควสต์'); for (const k of recent) add(k, 'เพิ่งไป');
  for (const k of MAP_DAILY) add(k, '');
  for (const c of [...cards].filter(c => c.kind !== 'home').sort((a, b) => a.d - b.d)) { if (out.length >= max) break; add(c.key, ''); }
  return out.slice(0, max);
}
// 🗂️ place groups for the category tabs (building ids); homes, gates and spots count as services
const MAP_JOB = /^(office|police|hospital|kitchen|rider|school)$/, MAP_SVC = /^(bank|inn|mayorhome|gym1|casino|fortune|condo|arcade|warehouse|clawbooth)$/;
function zoomMap(z, cx, cy) {
  const box = $('#mapScroll'), old = mapZoom; mapZoom = clamp(z, 1, 5); if (mapZoom === old) return;
  const r = box.getBoundingClientRect(); cx = cx ?? r.width / 2; cy = cy ?? r.height / 2;
  const fx = (box.scrollLeft + cx) / old, fy = (box.scrollTop + cy) / old;     // keep the point under the finger/cursor still
  openMap(mapCur, true);
  box.scrollLeft = fx * mapZoom - cx; box.scrollTop = fy * mapZoom - cy;
}
$('#mapIn').onclick = () => zoomMap(mapZoom * 1.5); $('#mapOut').onclick = () => zoomMap(mapZoom / 1.5);
$('#mapScroll').addEventListener('wheel', e => { e.preventDefault(); const r = $('#mapScroll').getBoundingClientRect(); zoomMap(mapZoom * (e.deltaY < 0 ? 1.25 : 0.8), e.clientX - r.left, e.clientY - r.top); }, { passive: false });
{ // two-finger pinch to zoom, one finger drags the map when zoomed in
  const pts = new Map(); let pinch = 0, drag = null;
  const box = $('#mapScroll');
  box.addEventListener('pointerdown', e => { pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); } else drag = { x: e.clientX, y: e.clientY, sl: box.scrollLeft, st: box.scrollTop, moved: false }; });
  box.addEventListener('pointermove', e => {
    if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size === 2 && pinch) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), r = box.getBoundingClientRect(); if (Math.abs(d / pinch - 1) > 0.12) { zoomMap(mapZoom * d / pinch, (a[0] + b[0]) / 2 - r.left, (a[1] + b[1]) / 2 - r.top); pinch = d; } }
    else if (drag && e.pointerType !== 'mouse' || drag && e.buttons) { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.hypot(dx, dy) > 6) drag.moved = true; box.scrollLeft = drag.sl - dx; box.scrollTop = drag.st - dy; }
  });
  const up = e => { pts.delete(e.pointerId); if (pts.size < 2) pinch = 0; if (!pts.size) setTimeout(() => { drag = null; }, 0); };
  box.addEventListener('pointerup', up); box.addEventListener('pointercancel', up);
  box.addEventListener('click', e => { if (drag?.moved) { e.stopPropagation(); e.preventDefault(); } }, true);
}
// 🖼️ real pictures in place of symbols: a place = a square window of w tiles on the town's own picture (in the season's colours), a person = their face
function mapPic(A, cx, cy, w) {
  if (!mapArt(A.id)) return ''; const x = clamp(cx - A.x - w / 2, 0, A.w - w), y = clamp(cy - A.y - w / 2, 0, A.h - w), k = A.id !== 'toxic' && SEA.k;
  return `background-image:url(assets/maps/${A.id}${k ? '_' + k : ''}.webp?v=103${k ? 's' + SEA_V : ''});background-size:${A.w / w * 100}% ${A.h / w * 100}%;background-position:${x / (A.w - w) * 100}% ${y / (A.h - w) * 100}%`;
}
const mapLk = p => ({ g: p.g, lk: p.look || p.lk || {}, of: p.of || '' });
const mapFaceHtml = p => { const f = p.sf ? 'sv_' + p.sf : picOf(p.name); return f ? `<img src="assets/folk/${f}_h.webp?v=${FK_V}" alt="" draggable="false">` : pplFace(mapLk(p), p.name); };
const MAP_FC = new Map();
function mapFace(g, p, x, y, R) {   // the same face drawn into a round pin (a picture that is still on its way: drawn when it has come)
  const f = p.sf ? 'sv_' + p.sf : picOf(p.name), put = (im, sx, sy, sw) => { g.save(); g.beginPath(); g.arc(x, y, R, 0, 7); g.clip(); g.drawImage(im, sx, sy, sw, sw, x - R, y - R, R * 2, R * 2); g.restore(); };
  if (f) {
    let im = MAP_FC.get(f); if (!im) { im = new Image(); im.src = `assets/folk/${f}_h.webp?v=${FK_V}`; MAP_FC.set(f, im); }
    const go = () => im.naturalWidth && put(im, im.naturalWidth * .14, im.naturalHeight * .02, im.naturalWidth * .72); im.complete ? go() : im.addEventListener('load', go, { once: true }); return;
  }
  const c = document.createElement('canvas'); c.width = c.height = 56; const t = mapLk(p), sh = OUTFIT_SHEET[G.outfitDefs?.[t.of]?.base || t.of];
  if (!chImg || !CH_ATLAS || sh && !chStill(() => svChar(sh, t.g))) return; const s = 56 / 76;
  chStill(() => drawCharTo(c.getContext('2d'), t, 28, 106 * s, 114 * s / CH_REF, 'front', 0)); put(c, 0, 0, 56); c.width = 0;
}
function openMap(mapId, keepScroll) {
  const m = P.get(myId); if (!m) return;
  mapId = mapId || mapOf(areaOf(m.x, m.y)?.id); if (AREA[mapId]?.yard) mapId = 'housing';   // home yards are private: the big map shows the estate instead
  if (mapId !== mapCur && !keepScroll) mapZoom = Math.min(mapZoom, 5);
  mapCur = mapId;
  const A = AREA[mapId];
  $('#mapView').classList.remove('hidden');
  $('#mapTabs').innerHTML = G.areas.filter(a => a.id === mapId).map(a => `<button data-map="${a.id}" class="${a.id === mapId ? 'primary' : ''}">${a.name}</button>`).join('');
  $('#mapTitle').textContent = A.name || 'แผนที่';
  { const none = me.career === 'none', w = $('#mapWork'), h = $('#mapHome'), put = (b, t, s) => { b.querySelector('b').textContent = tr(t); b.querySelector('small').textContent = tr(s); };   // 💼🏠 the two trips everyone makes, on top
    put(w, none ? 'หางานแรก' : 'ไปทำงาน', none ? 'พี่ฟ้าพาไปสมัคร' : targetOf(workTarget(me.career))?.label || ''); put(h, 'กลับบ้าน', mapId === 'housing' && me.hown ? 'เดินไปหน้าบ้าน' : 'วินหรือป้ายรถเมล์ใกล้สุด');
    w.onclick = () => { FX.play('click'); closeMap(); goWork(); }; h.onclick = () => { FX.play('click'); closeMap(); goHome(); }; }
  $('#mapTabs').querySelectorAll('[data-map]').forEach(b => b.onclick = () => { mapZoom = 1; openMap(b.dataset.map); });
  // the map fills its own box (CSS decides: beside the list when the screen is wide, above it on a portrait phone); it covers the box, drag to look around
  const c = $('#bigMap'), W = A.w, H = A.h, box = $('#mapScroll'), bw = Math.max(120, box.clientWidth), bh = Math.max(120, box.clientHeight);
  const fitK = Math.min(bw / W, bh / H), k = Math.max(2, Math.min(Math.max(bw / W, bh / H), fitK * 1.6)) * mapZoom;
  $('#mapZoomLbl').textContent = `${Math.round(mapZoom * 100)}%`; $('#mapOut').disabled = mapZoom <= 1; $('#mapIn').disabled = mapZoom >= 5;
  const dpr = Math.min(2, devicePixelRatio || 1);
  c.width = W * k * dpr; c.height = H * k * dpr; c.style.width = W * k + 'px'; c.style.height = H * k + 'px';
  const g = c.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
  curMapId = A.id;
  const _bigArt = mapArt(A.id);
  if (_bigArt) {
    g.imageSmoothingEnabled = true; g.drawImage(_bigArt, 0, 0, W * k, H * k);
  } else {
    paintAtlasMap(g, A, k);
  }
  const L = (x, y) => [(x - A.x) * k, (y - A.y) * k];
  for (const d of DIST) if (d.at?.[A.id]) {   // 🗺️ gang districts: tinted in the holder's colour, the name where nothing else is
    const R = d.at[A.id] === 1 ? [[A.x, A.y, A.x + A.w, A.y + A.h]] : d.at[A.id], c = A.id === 'town' && DIST_AT[d.id], fs = Math.max(11, k * 1.45), F = '600 ' + fs + 'px Kodchasan,"Noto Sans Thai",sans-serif';
    g.save(); if (d.g) { g.globalAlpha = .16; g.fillStyle = d.g.color; for (const r of R) g.fillRect(...L(r[0], r[1]), (r[2] - r[0]) * k, (r[3] - r[1]) * k); }
    g.globalAlpha = .75; g.setLineDash([k * 1.2, k * .8]); g.lineWidth = 2; g.strokeStyle = d.g?.color || '#fff'; g.beginPath(); for (const e of distEdges(R)) { g.moveTo(...L(e[0], e[1])); g.lineTo(...L(e[2], e[3])); } g.stroke();
    g.globalAlpha = 1; g.setLineDash([]); g.font = F; g.textAlign = c ? 'center' : 'left'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    const [x, y] = c ? L(...c) : L(R[0][0], R[0][1]).map((v, i) => v + (i ? fs : 6)), row = (t, dy, col) => { g.lineWidth = fs * .36; g.strokeStyle = '#3a2016'; g.strokeText(t, x, y + dy); g.fillStyle = col; g.fillText(t, x, y + dy); };
    row('ย่าน' + d.n, d.g ? -fs * .1 : 0, '#ffe9a8'); if (d.g) { g.font = F.replace(fs, fs * .86); row(`${d.g.icon} ${d.g.name}`, fs * 1.1, '#fff'); } g.restore();
  }
  const places = [], dot = (x, y, r, col) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  // buildings as clean blocks (or subtle highlight rings when illustrated map art is active)
  for (const b of G.map.buildings) {
    if (b.x < A.x || b.x >= A.x + A.w || b.y < A.y || b.y >= A.y + A.h) continue;   // (the estate's houses sit above the temple: same columns)
    const [bx, by] = L(b.x, b.y), mineHouse = b.house !== undefined && (me.house === b.house || me.rent?.idx === b.house);
    if (false) {
      g.fillStyle = b.renov ? '#d9a21f' : b.deco ? '#b9a48f' : b.house !== undefined ? (mineHouse ? '#f2b636' : '#d98f6a') : isOpen(b.id) ? '#4d5b7a' : '#7a4a4a';
      g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 1;
      g.beginPath(); g.roundRect(bx + 1, by + 1, b.w * k - 2, b.h * k - 2, Math.min(6, k)); g.fill(); g.stroke();
    } else if (mineHouse) {
      g.strokeStyle = '#ffd43b'; g.lineWidth = 2.5;
      g.beginPath(); g.roundRect(bx, by, b.w * k, b.h * k, Math.min(6, k)); g.stroke();
    }
    if (!b.st) { if (b.label) { g.font = `${Math.max(9, k * .8)}px 'Apple Color Emoji','Noto Color Emoji',serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(b.icon, bx + b.w * k / 2, by + b.h * k / 2); } continue; }
    const h = b.house !== undefined ? houseInfo(b) : null;
    places.push({ key: STN('door_' + b.id) ? 'door_' + b.id : b.st, icon: b.house !== undefined ? '🏠' : b.icon, label: b.house !== undefined ? `บ้าน #${b.house + 1}` : b.label,
      sub: b.house !== undefined ? (mineHouse ? '⭐ บ้านของฉัน' : h.label.replace(/^\S+\s/, '')) : `${isOpen(b.id) ? '🟢 เปิด' : '🔴 ปิด'} ${hoursTxt(b.id).replace('เปิด ', '')}`,
      x: bx + b.w * k / 2, y: by + b.h * k / 2, hl: mineHouse, cat: b.house !== undefined || MAP_SVC.test(b.id) ? 'svc' : MAP_JOB.test(b.id) ? 'job' : 'shop', kind: b.house !== undefined ? 'home' : 'bld', box: [bx, by, b.w * k, b.h * k], pic: mapPic(A, b.x + b.w / 2, b.y + b.h / 2, Math.max(b.w, b.h) + 1) });
  }
  for (const s of G.stations) {
    if (s.area !== A.id || !/^(pier|gate|estate|fishclub|square|craft|transit)$/.test(s.type)) continue;
    const [x, y] = L(s.x, s.y);
    places.push({ key: s.id, icon: s.icon, label: s.label, sub: s.type === 'gate' ? 'ทางไปแผนที่อื่น' : s.type === 'pier' ? 'จุดตกปลา' : '', x, y, kind: s.type === 'gate' ? 'gate' : 'spot', pic: mapPic(A, s.x, s.y, 9) });
  }
  if (mapId === 'temple') { const s = STN('haunt'); if (s) { const [x, y] = L(s.x, s.y); places.push({ key: 'haunt', icon: '🏚️', label: 'บ้านผีสิง', sub: 'เล่นกับเพื่อน 2–3 คน · หาของทำพิธีแล้วหนีออกมา', x, y, kind: 'spot', pic: mapPic(A, s.x, s.y - 2, 9) }); } }
  if (mapId === 'town') { const [x, y] = L(50, 32); places.push({ key: 'seatbSW', icon: '⛲', label: 'จัตุรัสกลางเมือง', sub: 'นั่งเล่น พูดคุย', x, y, kind: 'spot', pic: mapPic(A, 50, 32, 11) }); }
  if (mapId === 'town') {   // the south district and the fountain square
    const pin = (key, icon, label, sub, tx, ty, kind = 'spot') => { const [x, y] = L(tx, ty); places.push({ key, icon, label, sub, x, y, kind, pic: mapPic(A, tx, ty, 11) }); };
    const pa = AREA.park, P0 = G.football?.pitch;
    if (pa) pin('ride_carousel', '🎡', 'สวนสนุก', 'เครื่องเล่น ร้านขนม ลูกโป่ง', pa.x + pa.w / 2, pa.y + pa.h / 2);
    if (P0) pin('seat_fb8_0', '⚽', 'สนามฟุตบอล', 'เตะบอลกับเพื่อน นั่งดูบนอัฒจันทร์', P0.x + P0.w / 2, P0.y + P0.h / 2);
    const cv = STN('cave'); if (cv) pin('cave', '🕳️', 'ถ้ำสมบัติ', 'ลงถ้ำหาสมบัติ สู้มอนสเตอร์', cv.x, cv.y);
    if (STN('pshop_sq')) pin('pshop_sq', '⛲', 'ลานน้ำพุ', 'ม้านั่ง · รถไอติม & ขนม', 56.5, 58.5);
    if (G.ranch && STN('ranch')) pin('ranch', '🐄', 'ฟาร์มปศุสัตว์', 'ไก่ หมู วัว · งานคนเลี้ยงสัตว์', (G.ranch.x0 + G.ranch.x1) / 2, (G.ranch.y0 + G.ranch.y1) / 2);
  }
  const staffPl = [];
  mapMode = mapCat === 'npc' ? 'npc' : 'places';
  for (const pl of places) pl.cat = pl.cat || 'svc';
  const [mx, my] = (q => L(q.x, q.y))(outPos(m.x, m.y)), cards = mapGroup(places, mx, my);
  const qk = (me.quests?.list || []).filter(q => !q.done).map(q => questTgt(q.type)).filter(Boolean), favs = mapFav(cards, [workTarget(me.career)].filter(Boolean), qk, mapRecent());
  if (mapCat !== 'fav' && mapCat !== 'npc') { const keep = places.filter(pl => pl.cat === mapCat); places.length = 0; places.push(...keep); }
  if (mapMode === 'npc' || mapMode === 'all') {
    for (const p of P.values()) {
      if (!p.npc || !p.name) continue;
      const q = outPos(p.x, p.y); if (mapOf(areaOf(q.x, q.y)?.id) !== mapId) continue;
      const [nx, ny] = L(q.x, q.y);
      staffPl.push({ key: '_npc_' + p.id, pid: p.id, ci: '🧑', icon: '🧑', label: p.name, sub: 'NPC ในเมือง', x: nx, y: ny, kind: 'spot', who: p });
    }
  }
  // place markers: the place's own symbol on a light badge (no numbered black dots); job staff are person pins with their career's symbol
  const r = clamp(k * .95, TOUCH_UI ? 10.5 : 8, 14), r0 = r;   // phones: bigger pins, easier to tap
  const favK = new Set(favs.flatMap(f => f.keys)), dim = mapCat === 'fav';
  (mapMode === 'npc' ? [] : dim ? [...places].sort((a, b) => favK.has(a.key) - favK.has(b.key)) : places).forEach(pl => {   // ⭐ tab: the listed places stand out, the rest are smaller
    pl.n = pl.icon; const r = dim && !favK.has(pl.key) ? r0 * .72 : r0;
    if (!_bigArt) dot(pl.x, pl.y, r + 2, pl.hl ? '#ffc94d' : pl.kind === 'gate' ? '#2f7fd1' : pl.kind === 'home' ? '#c0623e' : pl.kind === 'spot' ? '#2e8a57' : 'rgba(255,255,255,.55)');
    if (_bigArt) {   // the picture under the finger already shows the place: a plain round pin, no symbol over it
      dot(pl.x, pl.y, r * .62 + 2, '#4a2b14'); dot(pl.x, pl.y, r * .62, pl.hl ? '#ffc94d' : pl.kind === 'gate' ? '#4a9be0' : pl.kind === 'home' ? '#d9774d' : pl.kind === 'spot' ? '#3fa56b' : '#fff3da'); dot(pl.x, pl.y, r * .24, '#4a2b14'); return;
    }
    dot(pl.x, pl.y, r, 'rgba(255,255,255,.92)');
    g.font = `${Math.round(r * 1.25)}px 'Apple Color Emoji','Noto Color Emoji',serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(pl.n, pl.x, pl.y + 1);
  });
  staffPl.forEach(pl => {   // people: their own face in a round pin
    const R = r * 1.25; g.fillStyle = '#4a2b14'; g.beginPath(); g.moveTo(pl.x, pl.y + R * 1.55); g.arc(pl.x, pl.y - R * .2, R + 2, Math.PI * .75, Math.PI * 2.25); g.fill(); dot(pl.x, pl.y - R * .2, R, '#f3dcae');
    mapFace(g, pl.who, pl.x, pl.y - R * .2, R);
  });
  if (me.dogq?.kind === 'thief' && mapId === 'town') { const [x, y] = L(me.dogq.x, me.dogq.y); g.fillStyle = '#ff2a2a'; g.beginPath(); g.arc(x, y, r * 1.1, 0, 7); g.fill(); g.font = `${Math.round(r * 1.6)}px 'Apple Color Emoji','Noto Color Emoji',serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('🦹', x, y - r * 1.6); }
  if (me.dogq?.hc && mapId === 'town') { const [hx, hy, hr] = me.dogq.hc, [x, y] = L(hx, hy); g.strokeStyle = '#ffb300'; g.lineWidth = 3; g.setLineDash([8, 6]); g.beginPath(); g.arc(x, y, hr * k, 0, 7); g.stroke(); g.setLineDash([]); g.fillStyle = 'rgba(255,200,0,.12)'; g.fill(); g.font = `${Math.round(r * 1.6)}px 'Apple Color Emoji','Noto Color Emoji',serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('🐕', x, y); }
  // online players as coloured dots with their names; you are the big white dot with a ring
  let onHere = 0;
  for (const p of P.values()) {
    if (p.npc) continue;
    const q = outPos(p.x, p.y); if (mapOf(areaOf(q.x, q.y)?.id) !== mapId) continue;
    const mine = p.id === myId, [x, y] = L(q.x, q.y);
    if (mine) { g.strokeStyle = '#ff6b3d'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, r * 1.5, 0, 7); g.stroke(); dot(x, y, r * .8, '#fff'); continue; }
    onHere++;
    const col = p.adm && !p.nn ? `hsl(${(performance.now() / 8) % 360},90%,60%)` : COLORS[(p.id * 7 + (p.av || 0)) % COLORS.length];
    dot(x, y, r * .75, '#fff'); dot(x, y, r * .55, col);
    if (p.nn) continue;   // an admin without a name
    g.font = `700 ${Math.max(10, Math.round(r * .95))}px 'Kodchasan',sans-serif`; g.textAlign = 'center'; g.textBaseline = 'bottom';
    g.lineWidth = 3; g.strokeStyle = 'rgba(0,0,0,.7)'; g.strokeText(p.name, x, y - r * .8); g.fillStyle = '#fff'; g.fillText(p.name, x, y - r * .8);
  }
  if (guide) { const hop = guide.player ? null : guide; if (hop && mapOf(hop.area) === mapId) { const q = AREA[hop.area]?.kind === 'room' ? AREA[hop.area].outside : hop, [x, y] = L(q.x, q.y); g.strokeStyle = '#ffc94d'; g.lineWidth = 3; g.setLineDash([5, 4]); g.beginPath(); g.arc(x, y, r * 1.9, 0, 7); g.stroke(); g.setLineDash([]); } }
  // legend
  const here = roomOf(m.x, m.y);
  const row = pl => `<button data-key="${esc(pl.key)}" class="mCard ${pl.hl ? 'hl' : ''}${/^🔴/.test(pl.sub) ? ' shut' : ''}" title="${esc(pl.label)}">${pl.who ? `<i class="mpF">${mapFaceHtml(pl.who)}</i>` : pl.pic ? `<i class="mpP" style="${pl.pic}"></i>` : `<i class="k-${pl.kind}">${pl.icon || pl.n}</i>`}<b>${esc(pl.name || pl.label)}</b>${pl.tag || pl.n2 > 1 || /^🔴/.test(pl.sub) ? `<small>${/^🔴/.test(pl.sub) ? 'ปิดอยู่' : esc(pl.tag || `ใกล้สุดจาก ${pl.n2}`)}</small>` : ''}</button>`;
  $('#mapCats').innerHTML = [['fav', 'แนะนำ'], ['shop', 'ร้านค้า'], ['job', 'งาน'], ['svc', 'บริการ'], ['npc', 'ผู้คน']].map(([k, lb]) => `<button type="button" data-mc="${k}" class="${mapCat === k ? 'primary' : ''}">${lb}</button>`).join('');
  $('#mapCats').querySelectorAll('[data-mc]').forEach(b => b.onclick = () => { mapCat = b.dataset.mc; $('#mapQ').value = ''; openMap(mapId, true); $('#mapLegend').scrollTop = 0; });
  const visPl = mapMode === 'npc' ? staffPl : places, shown = mapMode === 'npc' ? staffPl : mapCat === 'fav' ? favs : cards.filter(c => c.cat === mapCat);
  const goMapKey = k => { closeMap(); if (k.startsWith('_npc_')) setGuide({ player: +k.slice(5) }, false, true); else { mapWent(k); setGuide(k, false, true); } };
  // typing searches every place on this map (all tabs), so nobody has to guess the tab; the map steps aside to show the answers
  const q = $('#mapQ'), doQ = () => { const t = q.value.trim().toLowerCase(), L2 = t ? [...cards, ...(mapMode === 'npc' ? staffPl : [])].filter(p => `${p.all || p.label} ${tr(p.name || p.label)} ${p.sub || ''}`.toLowerCase().includes(t)) : shown;
    $('#mapView').classList.toggle('mq', !!t);
    $('#mapLegend').innerHTML = `<div class="lgSub">${t ? `เจอ ${L2.length} ที่` : `แตะเพื่อเดินไป · คุณอยู่${here ? `ใน${esc(here.label)}` : 'ที่วงสีส้ม'}`} · ออนไลน์ที่นี่ ${onHere} คน</div>${L2.map(row).join('') || `<div class="sub">${t ? 'ไม่เจอสถานที่นี้' : 'ไม่มีจุดในหมวดนี้'}</div>`}`;
    ctcBind($('#mapLegend')); $('#mapLegend').querySelectorAll('[data-key]').forEach(b => b.onclick = () => goMapKey(b.dataset.key)); };
  q.oninput = doQ; if (!keepScroll) q.value = ''; doQ();
  places.length = 0; places.push(...visPl);
  if (!keepScroll) {   // open on yourself
    const q = outPos(m.x, m.y), [x, y] = L(q.x, q.y), box = $('#mapScroll'); $('#mapLegend').scrollTop = 0; box.scrollLeft = x - box.clientWidth / 2; box.scrollTop = y - box.clientHeight / 2; }
  c.onclick = e => {
    const rc = c.getBoundingClientRect(), x = (e.clientX - rc.left) * W * k / (rc.width || 1), y = (e.clientY - rc.top) * H * k / (rc.height || 1);   // CSS may shrink the canvas
    if (me.admin && me.god?.warp) { closeMap(); send({ t: 'god', op: 'warpto', x: +(A.x + x / k).toFixed(2), y: +(A.y + y / k).toFixed(2) }); return; }   // god mode: warp
    const hit = visPl.map(pl => [pl, Math.hypot(pl.x - x, pl.y - y)]).sort((a, b) => a[1] - b[1])[0];
    if (hit && hit[1] < r * 2.6) return goMapKey(hit[0].key);
    const inB = visPl.find(pl => pl.box && x >= pl.box[0] && x <= pl.box[0] + pl.box[2] && y >= pl.box[1] && y <= pl.box[1] + pl.box[3]);   // a tap anywhere on a building (its name tag on the picture) opens it
    if (inB) return goMapKey(inB.key);
    if (hit && hit[1] < r * 6) return goMapKey(hit[0].key);   // 🐞 bug report 19 Dec: a tap on the map picture went nowhere → the nearest place a bit further off,
    if (mapMode !== 'npc') { closeMap(); setGuide({ x: +(A.x + x / k).toFixed(2), y: +(A.y + y / k).toFixed(2), area: A.id, label: 'จุดที่แตะบนแผนที่' }, false, true); }   // else walk to the spot itself
  };
}
function closeMap() { $('#mapView').classList.add('hidden'); }
addEventListener('uifit', () => { if (me && mapCur && !$('#mapView').classList.contains('hidden') && document.activeElement?.id !== 'mapQ') openMap(mapCur); });   // turned the phone: lay the map out again (not while typing: the keyboard also resizes)

