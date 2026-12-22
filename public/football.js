'use strict';
// ⚽ the football ground: pitch picture, goals, ball
// (part of game.js, split out 12 Dec: the server puts this file back at its `//#part football.js` line, inside game.js's wrapper)
// ------------------------------------------------------------------ ⚽ the football ground: the pitch picture, goals, stands and the shared
// ball. The server moves the ball (10 Hz); here it glides between updates (same friction) and rolls as it goes.
let FBJ = null, FBIMG = null, PITCHIMG = null, fbAsked = false, FBALL = null, fbAim = null, lastZone = null;
function fbLoad() {
  if (fbAsked) return; fbAsked = true;
  fetch('assets/football.json?v=2').then(r => r.json()).then(j => { const im = new Image(); im.onload = () => { FBJ = j; FBIMG = im; }; im.src = 'assets/football.webp?v=2'; }).catch(() => { fbAsked = false; });
  const p = new Image(); p.onload = () => { PITCHIMG = p; }; p.src = 'assets/pitch.webp?v=3';
}
function fbMsg(m) {
  const b = FBALL || (FBALL = { rx: m.x, ry: m.y, rot: 0 });
  Object.assign(b, { x: m.x, y: m.y, vx: m.vx, vy: m.vy, t0: performance.now(), sc: m.sc, gk: m.gk || null });
  if (m.save) { FX.play('pop'); FX.float(m.x, m.y - 1.2, '🧤 เซฟ!', '#ffe27a', .8); }
  if (Math.hypot(b.rx - m.x, b.ry - m.y) > 3) { b.rx = m.x; b.ry = m.y; }
  if (m.kick) FX.play(m.kick === myId ? 'pop' : 'click');
  if (m.goal !== undefined) {
    const P0 = G.football.pitch, gx = m.goal ? P0.x - .6 : P0.x + P0.w + .6, gy = P0.y + P0.h / 2;
    FX.burst(gx, gy - .5, m.goal ? '#ff8fc4' : '#7cc4ff', 30); FX.burst(gx, gy - 1, '#ffe27a', 20); FX.play('levelup');
    FX.float(gx, gy - 1.6, `⚽ โกล! ${m.by}`, '#fff', .9);
  }
}
function fbStep(dt) {
  const b = FBALL; if (!b) return;
  const P0 = G.football.pitch, tau = (performance.now() - b.t0) / 1000, k = (1 - Math.exp(-1.1 * tau)) / 1.1;
  let px = b.x + b.vx * k, py = b.y + b.vy * k;
  if (Math.abs(py - (P0.y + P0.h / 2)) > G.football.goalH / 2) px = clamp(px, P0.x + .22, P0.x + P0.w - .22);
  py = clamp(py, P0.y + .22, P0.y + P0.h - .22);
  const ox = b.rx, oy = b.ry, a = Math.min(1, dt * 12); b.rx += (px - b.rx) * a; b.ry += (py - b.ry) * a;
  b.rot += Math.hypot(b.rx - ox, b.ry - oy) * 4 * (b.rx >= ox ? 1 : -1);
}
function fbKick() {
  const m = P.get(myId); if (!m || !FBALL) return;
  const t = performance.now(); if (t < actCd) return; actCd = t + 350;
  let dx = FBALL.rx - m.x, dy = FBALL.ry - (m.y - .1);
  if (fbAim && t - fbAim[2] < 400) { dx = fbAim[0]; dy = fbAim[1]; }   // running: shoot the way you run
  send({ t: 'kick', dx: +dx.toFixed(3), dy: +dy.toFixed(3), p: 1 });
  FX.play('whoosh');
}
function pitchOnScreen(r, X, Y) { return (r.x + r.w + 2) * TS + X > 0 && (r.x - 2) * TS + X < VW && (r.y + r.h + 2) * TS + Y > 0 && (r.y - 2) * TS + Y < VH; }
function drawPitch(X, Y) {
  fbLoad(); const P0 = G.football.pitch;
  if (!PITCHIMG) { ctx.fillStyle = 'rgba(120,170,110,.5)'; ctx.fillRect(P0.x * TS + X, P0.y * TS + Y, P0.w * TS, P0.h * TS); return; }
  const W = P0.w / .955, H = P0.h / .9408;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(PITCHIMG, Math.round((P0.x - .0225 * W) * TS + X), Math.round((P0.y - .0296 * H) * TS + Y), Math.round(W * TS), Math.round(H * TS));
}
function fbEnts(ents, vis) {
  const P0 = G.football.pitch, cy = P0.y + P0.h / 2, gh = G.football.goalH / 2;
  for (const d of G.football.deco) if (vis(d[1], d[2], 8)) ents.push([d[0] === 'stands' ? G.football.standTop - .2 : d[2], 15, { k: 'deco', s: d[0], x: d[1], y: d[2] }]);
  ents.push([cy + gh, 15, { k: 'goal', side: 0 }], [cy + gh, 15, { k: 'goal', side: 1 }]);
  if (FBALL?.gk) FBALL.gk.forEach((y, sd) => { const x = sd ? P0.x + P0.w - .5 : P0.x + .5; if (vis(x, y, 2)) ents.push([y + .3, 15, { k: 'keeper', sd, x, y }]); });   // 🧤 NPC keepers
  if (FBALL) { fbStep(Math.min(.1, (performance.now() - (FBALL.ft || performance.now())) / 1000)); FBALL.ft = performance.now(); if (vis(FBALL.rx, FBALL.ry, 2)) ents.push([FBALL.ry + .05, 15, { k: 'ball' }]); }
}
function fbSpr(name, x, y, X, Y, sc = 1) {
  const s = FBJ?.sprites[name]; if (!s) return null;
  const w = s[4] * TS * sc, h = w * s[3] / s[2], px = Math.round(x * TS + X - w / 2), py = Math.round(y * TS + Y - h);
  ctx.drawImage(FBIMG, s[0], s[1], s[2], s[3], px, py, Math.round(w), Math.round(h)); return { px, py, w, h };
}
const FB_KEEPER = [{ g: 'm', of: '', lk: { hair: 'black', shirt: '#2f6fd6', pants: '#1d2b44' }, dz: [] }, { g: 'm', of: '', lk: { hair: 'brown', shirt: '#e0559a', pants: '#3a1d33' }, dz: [] }];
function drawFb(e, X, Y, t) {
  if (e.k === 'keeper') { const k = TS * 1.55 / CH_REF, px = e.x * TS + X, py = (e.y + .3) * TS + Y; drawCharTo(ctx, FB_KEEPER[e.sd], px, py, k, 'side', Math.floor(t / 160) % 4, !!e.sd); ctx.font = `${Math.round(TS * .34)}px 'Apple Color Emoji','Noto Color Emoji',serif`; ctx.textAlign = 'center'; ctx.fillText('🧤', px, py - TS * 1.6); return; }
  if (e.k === 'deco') {
    const r = fbSpr(e.s, e.x, e.y, X, Y); if (!r || e.s !== 'score') return;
    const sc = FBALL?.sc || [0, 0], cx = r.px + r.w / 2, cy = r.py + r.h * .355;   // the middle of the board's dark panel
    ctx.font = `bold ${Math.round(TS * .62)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#7cc4ff'; ctx.fillText(sc[0], cx - r.w * .22, cy); ctx.fillStyle = '#ff8fc4'; ctx.fillText(sc[1], cx + r.w * .22, cy);
    ctx.fillStyle = '#ffe27a'; ctx.font = `bold ${Math.round(TS * .4)}px sans-serif`; ctx.fillText('-', cx, cy);
    ctx.font = `bold ${Math.round(TS * .22)}px sans-serif`; ctx.fillStyle = '#cfd8e3'; ctx.fillText('ฟ้า      ชมพู', cx, cy + TS * .46);
    return;
  }
  if (e.k === 'goal') {   // seen from the side: two posts, a crossbar and a net that slopes back
    const P0 = G.football.pitch, cy = P0.y + P0.h / 2, gh = G.football.goalH / 2, dir = e.side ? 1 : -1;
    const gx = (e.side ? P0.x + P0.w : P0.x) * TS + X, bx = gx + dir * 1.3 * TS, y0 = (cy - gh) * TS + Y, y1 = (cy + gh) * TS + Y, z = 1.35 * TS, zb = .7 * TS;
    ctx.fillStyle = 'rgba(255,255,255,.16)'; ctx.beginPath(); ctx.moveTo(gx, y0 - z); ctx.lineTo(bx, y0 - zb); ctx.lineTo(bx, y1 - zb); ctx.lineTo(gx, y1 - z); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,.13)'; ctx.fillRect(Math.min(gx, bx), y0, Math.abs(bx - gx), y1 - y0);
    ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 1; ctx.beginPath();
    for (let i = 1; i < 10; i++) { const yy = y0 + (y1 - y0) * i / 10; ctx.moveTo(gx, yy - z); ctx.lineTo(bx, yy - zb); ctx.lineTo(bx, yy); }
    for (let i = 1; i < 4; i++) { const xx = gx + (bx - gx) * i / 4, zz = z + (zb - z) * i / 4; ctx.moveTo(xx, y0 - zz); ctx.lineTo(xx, y1 - zz); }
    ctx.stroke();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath();
    ctx.moveTo(gx, y0); ctx.lineTo(gx, y0 - z); ctx.lineTo(gx, y1 - z); ctx.lineTo(gx, y1);
    ctx.moveTo(gx, y0 - z); ctx.lineTo(bx, y0 - zb); ctx.lineTo(bx, y0); ctx.moveTo(gx, y1 - z); ctx.lineTo(bx, y1 - zb); ctx.lineTo(bx, y1); ctx.moveTo(bx, y0 - zb); ctx.lineTo(bx, y1 - zb);
    ctx.strokeStyle = '#2a1d14'; ctx.lineWidth = Math.max(2, TS * .11) + Math.max(2, TS / 12); ctx.stroke(); ctx.strokeStyle = '#f4f6fa'; ctx.lineWidth = Math.max(2, TS * .11); ctx.stroke(); ctx.lineCap = 'butt'; ctx.lineJoin = 'miter';   // the town's dark line outside the white posts
    return;
  }
  if (e.k === 'ball') {
    const b = FBALL, px = b.rx * TS + X, py = b.ry * TS + Y, r = TS * .26;
    ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.ellipse(px, py + r * .15, r * 1.05, r * .45, 0, 0, 7); ctx.fill();
    const s = FBJ?.sprites.ball;
    ctx.save(); ctx.translate(px, py - r); ctx.rotate(b.rot);
    if (s) ctx.drawImage(FBIMG, s[0], s[1], s[2], s[3], -r, -r, r * 2, r * 2);
    else { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill(); ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(0, 0, r * .35, 0, 7); ctx.fill(); }
    ctx.restore();
  }
}
