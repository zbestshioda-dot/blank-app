'use strict';
// ⛩️ temple gate in town (part of game.js, split out 12 Dec: the server puts it back in place, see server/static.js)
// the way in from town: a small Thai arch at the end of the south-west lane
let GATE_IMG = null;   // the arch alone (assets/watgate.webp, cut from temple.webp): seen from town, so it must not pull in the 23 MB temple sheet
function gateImg() { if (!GATE_IMG) { GATE_IMG = new Image(); GATE_IMG.src = 'assets/watgate.webp?v=4'; } return GATE_IMG.complete && GATE_IMG.naturalWidth ? GATE_IMG : null; }
function drawWatTownGate(e, X, Y) {
  const s = e.s, F = s.facade;
  const GI = gateImg();
  if (GI && F && e.i !== undefined) {
    const r = [0, 0, GI.naturalWidth, GI.naturalHeight], k = r[2] / F.w, sx = r[0] + e.i * k, sw = Math.min(k, r[0] + r[2] - sx); if (sw <= 0) return;
    const h = r[3] / k, x0 = Math.floor((F.x0 + e.i) * TS + X), x1 = Math.ceil((F.x0 + e.i + sw / k) * TS + X) + 1, y0 = (F.by - h) * TS + Y;
    ctx.drawImage(GI, sx, r[1], sw, r[3], x0, y0, x1 - x0, h * TS); return;
  }
  const u = TS, gx = s.x * u + X, gy = (s.y + .9) * u + Y;
  for (const dy of [-1.3, 1.3]) { ctx.fillStyle = WAT.white; ctx.fillRect(gx - u * .25, gy + dy * u - u * 2.6, u * .5, u * 2.6); ctx.fillStyle = WAT.gold; ctx.fillRect(gx - u * .3, gy + dy * u - u * 2.75, u * .6, u * .2); }
  thaiRoof(gx, gy - u * 3.6, u * 1.9, u * 1.8, 2);
  ctx.fillStyle = WAT.gold; ctx.fillRect(gx - u * 1.1, gy - u * 3.5, u * 2.2, u * .55); ctx.fillStyle = WAT.red2; ctx.font = `700 ${Math.round(u * .36)}px 'Kodchasan','Noto Sans Thai',sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('🛕 วัด', gx, gy - u * 3.22);
}
// the arch over the way in (town side and park side), with the park's name on its board
function drawParkGate(x, y, X, Y, town) {
  const sp = town && atlas?.sprites?.b_parkgate;
  if (sp && atlasImg) {                              // the big painted entrance by the south avenue (seen from town)
    const W = 7.2, w = W * TS, h = w * sp[3] / sp[2], px = x * TS + X, py = (y + .8) * TS + Y;
    aDraw('b_parkgate', sp, Math.round(px - w / 2), Math.round(py - h), Math.round(w), Math.round(h));
    ctx.font = `700 ${Math.round(TS * .5)}px 'Kodchasan','Noto Sans Thai',sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#b4467a';
    ctx.fillText('🎡 สวนสนุก', px, py - h * (1 - .256)); return;
  }
  if (!RIDE_IMG()) return;
  const W = 4.4, H = rH('park_gate', W), px = x * TS + X, py = y * TS + Y;
  rdraw('park_gate', px, py, W);
  const fs = Math.round(TS * .42); ctx.font = `700 ${fs}px 'Kodchasan','Noto Sans Thai',sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#b4467a'; ctx.fillText('🎡 สวนสนุก', px, py - H * TS * (1 - .205));
}
function drawRideThing(s, X, Y, t) {
  const T = t / 1000, u = TS, P2 = (x, y) => [x * TS + X, y * TS + Y], b = rideBottom(s), used0 = ridersOf(s.k), npcs = (RIDE_NPC_ON[s.k] || []).filter(i => !used0.has(i)), used = new Set([...used0, ...npcs]);
  if (RIDE_IMG() && drawRideImg(s, X, Y, t, used)) { /* painted */ }
  else if (s.k === 'carousel') {
    const [cx, by] = P2(s.cx, b - 1.15), rx = (s.w / 2 - .3) * u;
    ctx.fillStyle = '#b9894a'; ctx.beginPath(); ctx.ellipse(cx, by + u * .25, rx, u * 1.05, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#f6e0b0'; ctx.beginPath(); ctx.ellipse(cx, by, rx, u * 1.0, 0, 0, 7); ctx.fill();
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; ctx.fillStyle = (Math.floor(T * 3) + i) % 2 ? '#fff6a8' : '#ffb347'; ctx.beginPath(); ctx.arc(cx + Math.cos(a) * rx * .97, by + u * .18 + Math.sin(a) * u * .97, u * .07, 0, 7); ctx.fill(); }
    ctx.fillStyle = '#e8c45a'; ctx.fillRect(cx - u * .12, by - u * 4.2, u * .24, u * 4.2);
    for (let i = 0; i < 6; i++) if (!used.has(i)) { const q = seatPos(s, i, T); if (Math.sin(q.a) < 0) { const [x, y] = P2(q.x, q.y - q.lift); drawSeatProp('carousel', x, y, RIDE_COL[i]); } }
    for (let i = 0; i < 6; i++) if (!used.has(i)) { const q = seatPos(s, i, T); if (Math.sin(q.a) >= 0) { const [x, y] = P2(q.x, q.y - q.lift); drawSeatProp('carousel', x, y, RIDE_COL[i]); } }
    const [rx0, ry0] = P2(s.cx, b - 5.3), n = 12;            // the striped tent roof, turning slowly
    for (let i = 0; i < n; i++) {
      const a0 = i / n * Math.PI * 2 + T * .3, a1 = (i + 1) / n * Math.PI * 2 + T * .3;
      ctx.fillStyle = i % 2 ? '#ff8fb8' : '#fff1dc'; ctx.beginPath(); ctx.moveTo(rx0, ry0 - u * 1.6);
      ctx.lineTo(rx0 + Math.cos(a0) * rx * 1.05, ry0 + Math.sin(a0) * u * .55); ctx.lineTo(rx0 + Math.cos(a1) * rx * 1.05, ry0 + Math.sin(a1) * u * .55); ctx.closePath(); ctx.fill();
    }
    ctx.strokeStyle = '#a8506e'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(rx0, ry0, rx * 1.05, u * .55, 0, 0, Math.PI); ctx.stroke();
    ctx.fillStyle = '#ffd45e'; ctx.beginPath(); ctx.moveTo(rx0, ry0 - u * 2.3); ctx.lineTo(rx0 + u * .5, ry0 - u * 2.05); ctx.lineTo(rx0, ry0 - u * 1.8); ctx.fill();
  } else if (s.k === 'ferris') {
    const [cx, cy] = P2(s.cx, b - 4.5), R = 3.1 * u, [bx, by] = P2(s.cx, b);
    ctx.strokeStyle = '#8a8fa8'; ctx.lineWidth = Math.max(3, u * .14);
    ctx.beginPath(); ctx.moveTo(bx - u * 2.6, by - u * .2); ctx.lineTo(cx, cy); ctx.lineTo(bx + u * 2.6, by - u * .2); ctx.stroke();
    ctx.strokeStyle = '#f2f2ff'; ctx.lineWidth = Math.max(2, u * .1); ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.stroke();
    ctx.strokeStyle = '#d8d8ec'; ctx.lineWidth = 1.5;
    for (let i = 0; i < 16; i++) { const a = T * .22 + i * Math.PI / 8; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); ctx.stroke(); }
    for (let i = 0; i < 24; i++) { const a = T * .22 + i * Math.PI / 12; ctx.fillStyle = (Math.floor(T * 2) + i) % 3 ? '#fff6a8' : '#ff8fb8'; ctx.beginPath(); ctx.arc(cx + Math.cos(a) * R, cy + Math.sin(a) * R, u * .06, 0, 7); ctx.fill(); }
    ctx.fillStyle = '#c86b98'; ctx.beginPath(); ctx.arc(cx, cy, u * .3, 0, 7); ctx.fill();
    for (let i = 0; i < 8; i++) { const q = seatPos(s, i, T), [x, y] = P2(q.x, q.y); drawSeatProp('ferris', x, y, RIDE_COL[i]); if (!used.has(i)) drawSeatFront('ferris', x, y, RIDE_COL[i]); }
    ctx.fillStyle = '#7a5a46'; ctx.fillRect(bx - u * 1.2, by - u * .9, u * 2.4, u * .9); ctx.fillStyle = '#ffd45e'; ctx.fillRect(bx - u * 1.3, by - u * 1.15, u * 2.6, u * .3);
  } else if (s.k === 'coaster') {
    const pts = []; for (let i = 0; i <= 80; i++) pts.push(coasterPt(s, i / 80));
    ctx.strokeStyle = '#d9dce8'; ctx.lineWidth = 2;
    for (let i = 0; i < 80; i += 5) { const [x, y] = P2(pts[i].x, pts[i].y), [, gy] = P2(0, b - .2); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, gy); ctx.stroke(); }
    ctx.strokeStyle = '#e0484f'; ctx.lineWidth = Math.max(3, u * .16); ctx.beginPath();
    pts.forEach((p, i) => { const [x, y] = P2(p.x, p.y); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); ctx.stroke();
    for (let i = 0; i < 6; i++) if (!used.has(i)) { const q = seatPos(s, i, T), [x, y] = P2(q.x, q.y); drawSeatProp('coaster', x, y, '#ffd45e'); drawSeatFront('coaster', x, y, '#ffd45e'); }
    const [sx, sy] = P2(s.cx, b - .2); ctx.fillStyle = '#7a5a46'; ctx.fillRect(sx - u * 1.6, sy - u * 1.1, u * 3.2, u * 1.1);
    for (let i = 0; i < 6; i++) { ctx.fillStyle = i % 2 ? '#fff' : '#e0484f'; ctx.fillRect(sx - u * 1.8 + i * u * .6, sy - u * 1.45, u * .6, u * .35); }
  } else if (s.k === 'bumper') {
    const [x0, y0] = P2(s.cx - s.w / 2, s.cy - s.h / 2), W2 = s.w * u, H2 = s.h * u;
    ctx.fillStyle = '#3b3f52'; ctx.fillRect(x0, y0, W2, H2);
    ctx.strokeStyle = 'rgba(255,255,255,.07)'; ctx.lineWidth = 1; for (let i = 1; i < s.w; i++) { ctx.beginPath(); ctx.moveTo(x0 + i * u, y0); ctx.lineTo(x0 + i * u, y0 + H2); ctx.stroke(); }
    ctx.strokeStyle = '#ffd45e'; ctx.lineWidth = Math.max(4, u * .2); ctx.strokeRect(x0 + 2, y0 + 2, W2 - 4, H2 - 4);
    for (let i = 0; i < 4; i++) if (!used.has(i)) { const q = seatPos(s, i, T), [x, y] = P2(q.x, q.y); drawSeatProp('bumper', x, y, q.car); drawSeatFront('bumper', x, y, q.car); }
    ctx.strokeStyle = 'rgba(200,200,220,.6)'; ctx.lineWidth = 2; for (const fx of [0, 1]) for (const fy of [0, 1]) { ctx.beginPath(); ctx.moveTo(x0 + 4 + fx * (W2 - 8), y0 + 4 + fy * (H2 - 8)); ctx.lineTo(x0 + 4 + fx * (W2 - 8), y0 - u * 1.4 + fy * (H2 - 8)); ctx.stroke(); }
  } else if (s.k === 'shooting') {
    const [x0, y0] = P2(s.cx - s.w / 2, s.cy - s.h / 2), W2 = s.w * u, H2 = s.h * u;
    ctx.fillStyle = '#8a5a3c'; ctx.fillRect(x0, y0 + H2 * .55, W2, H2 * .45);                  // counter (north side faces the promenade)
    ctx.fillStyle = '#f6e0b0'; ctx.fillRect(x0 + u * .2, y0 + H2 * .55, W2 - u * .4, u * .25);
    ctx.fillStyle = '#4a3a5c'; ctx.fillRect(x0, y0 - u * 1.4, W2, H2 * .55 + u * 1.4);             // back wall with the targets
    for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) {
      const x = x0 + ((i * 1.4 + T * (r ? -.9 : .9)) % (s.w)) * u, y = y0 - u * .9 + r * u * .9;
      ctx.fillStyle = r ? '#ffffff' : '#ffd45e'; ctx.beginPath(); ctx.arc(((x - x0) % W2 + W2) % W2 + x0, y, u * .22, 0, 7); ctx.fill();
      ctx.fillStyle = '#e0484f'; ctx.beginPath(); ctx.arc(((x - x0) % W2 + W2) % W2 + x0, y, u * .1, 0, 7); ctx.fill();
    }
    for (let i = 0; i < Math.ceil(s.w / .8); i++) { ctx.fillStyle = i % 2 ? '#fff' : '#e0484f'; ctx.fillRect(x0 + i * u * .8, y0 - u * 1.9, u * .8, u * .5); }
  } else if (s.k === 'pool') {
    const [x0, y0] = P2(s.cx - s.w / 2, s.cy - s.h / 2);
    ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 2; ctx.setLineDash([6, 5]);
    for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(x0 + u * .3, y0 + i * s.h * u / 4); ctx.lineTo(x0 + s.w * u - u * .3, y0 + i * s.h * u / 4); ctx.stroke(); }
    ctx.setLineDash([]);
    ctx.strokeStyle = '#d8dde8'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x0 + u * 1.2, y0 - u * .3); ctx.lineTo(x0 + u * 1.2, y0 + u * .8); ctx.moveTo(x0 + u * 1.7, y0 - u * .3); ctx.lineTo(x0 + u * 1.7, y0 + u * .8); ctx.stroke();
    ctx.strokeStyle = '#ff5a5a'; ctx.lineWidth = u * .16; ctx.beginPath(); ctx.arc(x0 + s.w * u - u * 1.5, y0 + s.h * u + u * .45, u * .3, 0, 7); ctx.stroke();
  }
  if (chImg) for (const i of npcs) drawRideNpc(s, i, X, Y, t);
  const ty = RIDE_IMG() && { carousel: 1, ferris: 1, coaster: 1, shooting: 1 }[s.k] ? b - { carousel: 12.4, ferris: 12.9, coaster: 10.6, shooting: 7.9 }[s.k] : s.top ? s.cy - s.h / 2 - (s.k === 'shooting' ? 2.6 : .9) : b - (s.k === 'ferris' ? 8.2 : s.k === 'carousel' ? 7.9 : s.k === 'coaster' ? 4.6 : .5);
  const [lx, ly] = P2(s.cx, ty); sign(`${s.icon} ${s.label}`, lx, ly, { size: TS * .3, bg: 'rgba(160,50,110,.92)' });
}
const npcPatients = {};
function npcPatient(b, s) {
  const key = b[1]; let n = npcPatients[key];
  if (!n) { const h = [...String(b[0])].reduce((a, c) => a * 31 + c.charCodeAt(0) >>> 0, 7); n = npcPatients[key] = { id: key, npc: 1, name: b[0], g: h % 2 ? 'f' : 'm', lk: { hair: ['brown', 'black', 'blonde', 'ginger'][h % 4], shirt: SHIRT_IDS[(h >> 3) % 4], pants: ['gray', 'jeans', 'brown'][(h >> 5) % 3] }, pose: 'hosp', dz: ['🤒'] }; }
  n.rx = n.x = s.x; n.ry = n.y = s.y; return n;
}
