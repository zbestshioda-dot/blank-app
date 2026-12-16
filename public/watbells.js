'use strict';
// 🔔 temple bells and more (part of game.js, split out 12 Dec: the server puts it back in place, see server/static.js)
// the bell rings by itself at dawn and at dusk while you are in the temple
// 🔔 temple bells: at 6:00 and 18:00 three strokes (loud in the temple, softer in town); and now and then a lone stroke in the temple
// (or faintly near the temple gate in town)
{ let lastH = -1, nextAmb = performance.now() + 20000; setInterval(() => { if (!G || !me) return; const h = Math.floor(hourNow()), m = P.get(myId), ar = m && areaOf(m.x, m.y)?.id, inT = ar === 'temple';
  const gate = STN('gate_temple'), dg = m && gate && ar === 'town' ? Math.hypot(m.x - gate.x, m.y - gate.y) : 1e9;
  if (lastH >= 0 && h !== lastH && (h === 6 || h === 18) && (inT || ar === 'town')) { const k = inT ? 1 : dg < 30 ? .5 : .25; for (let i = 0; i < 3; i++) setTimeout(() => { if (inT) bellT = performance.now(); FX.play('bell', k); }, i * 2600); }
  lastH = h;
  if (performance.now() > nextAmb) { nextAmb = performance.now() + 50000 + Math.random() * 60000; if (inT) { bellT = performance.now(); FX.play('bell', .7); } else if (dg < 18) FX.play('bell', .3); }
}, 1000); }
const WAT = { red: '#b8322a', red2: '#8e241e', green: '#2f7d4f', gold: '#e3b23c', gold2: '#b88516', white: '#f6f0e2', shade: '#d9cfba', wood: '#8a5a2b', wood2: '#6b421d' };
let bellT = 0;
function poly(pts, fill, stroke, lw = 2) { ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); } }
// a Thai gable roof seen from the front: stacked tiers, gold gable panel, chofa horns on top and naga tails at the eaves
function thaiRoof(cx, base, half, height, tiers = 3) {
  const u = TS;
  for (let i = tiers - 1; i >= 0; i--) {
    const hw = half * (1 - i * .16), b = base - i * height * .14, top = base - height - i * height * .05;
    poly([[cx - hw, b], [cx, top], [cx + hw, b]], i % 2 ? WAT.green : WAT.red, WAT.gold, Math.max(2, u * .08));
    poly([[cx - hw * .82, b - u * .12], [cx, top + height * .14], [cx + hw * .82, b - u * .12]], null, i % 2 ? '#4fa06e' : '#d9493c', Math.max(1, u * .05));
  }
  const top = base - height;
  poly([[cx - half * .42, base - height * .18], [cx, top + height * .3], [cx + half * .42, base - height * .18]], WAT.gold, WAT.gold2, 2);   // the gable panel
  ctx.fillStyle = WAT.gold2; ctx.beginPath(); ctx.arc(cx, base - height * .38, Math.max(3, half * .08), 0, 7); ctx.fill();
  ctx.strokeStyle = WAT.gold; ctx.lineWidth = Math.max(2, u * .12); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(cx, top + u * .1); ctx.quadraticCurveTo(cx + u * .1, top - u * .7, cx + u * .45, top - u * .55); ctx.stroke();   // chofa
  for (const sd of [-1, 1]) { const ex = cx + sd * half, ey = base; ctx.beginPath(); ctx.moveTo(ex, ey); ctx.quadraticCurveTo(ex + sd * u * .35, ey - u * .1, ex + sd * u * .3, ey - u * .55); ctx.stroke(); }   // naga tails
  ctx.lineCap = 'butt';
}
function drawWat(s, X, Y, t) {
  loadWat();
  const u = TS, x0 = (s.cx - s.w / 2) * u + X, y0 = (s.cy - s.h / 2) * u + Y, W = s.w * u, H = s.h * u, cx = x0 + W / 2, by = y0 + H;
  ctx.save();
  if (WIMG && WAT_SPR[s.k]) {
    const [wT, dy] = WAT_SPR[s.k], sw = s.k === 'bell' ? Math.max(0, 1 - (performance.now() - bellT) / 1600) : 0;
    ctx.fillStyle = 'rgba(0,0,0,.16)'; ctx.beginPath(); ctx.ellipse(cx + u * .2, by + dy * u - u * .25, wT * u * .42, u * .55, 0, 0, 7); ctx.fill();
    wdraw(WJ.s[s.k + '2'] ? s.k + '2' : s.k, cx + Math.sin(performance.now() / 45) * sw * u * .06, by + dy * u, wT);
    ctx.restore(); return;
  }
  if (s.k === 'bot') {                       // the ordination hall
    ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(x0 + u * .3, by - u * .1, W, u * .4);
    ctx.fillStyle = WAT.white; ctx.fillRect(x0, by - u * .9, W, u * .9); ctx.fillStyle = WAT.shade; ctx.fillRect(x0, by - u * .2, W, u * .2);   // platform
    for (let i = 0; i < 3; i++) { ctx.fillStyle = i % 2 ? WAT.shade : '#ece4d2'; ctx.fillRect(cx - u * (1.4 - i * .2), by - u * (.3 + i * .3), u * (2.8 - i * .4), u * .3); }   // steps
    const wl = x0 + u * .9, ww = W - u * 1.8, wt = by - u * 4.3;
    ctx.fillStyle = WAT.white; ctx.fillRect(wl, wt, ww, u * 3.4); ctx.fillStyle = 'rgba(0,0,0,.06)'; ctx.fillRect(wl, wt, ww, u * .5);
    for (let i = 0; i < 6; i++) { const px = wl + u * .1 + i * (ww - u * .5) / 5; ctx.fillStyle = '#efe6d2'; ctx.fillRect(px, wt + u * .2, u * .35, u * 3.2); ctx.fillStyle = WAT.gold; ctx.fillRect(px - u * .05, wt + u * .1, u * .45, u * .25); }   // columns
    ctx.fillStyle = WAT.red2; ctx.fillRect(cx - u * .95, by - u * 3.4, u * 1.9, u * 2.5); ctx.fillStyle = WAT.gold; ctx.fillRect(cx - u * .8, by - u * 3.25, u * 1.6, u * 2.35);   // the gilded door
    ctx.strokeStyle = WAT.gold2; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx, by - u * 3.25); ctx.lineTo(cx, by - u * .9); ctx.stroke();
    for (const sd of [-1, 1]) for (const k of [1.9, 3.6]) { const wx = cx + sd * u * k - u * .4; ctx.fillStyle = WAT.gold; ctx.fillRect(wx - u * .08, by - u * 3.1, u * .96, u * 1.5); ctx.fillStyle = WAT.red; ctx.fillRect(wx, by - u * 3, u * .8, u * 1.3); }
    thaiRoof(cx, wt + u * .2, W / 2 + u * .2, u * 5.2, 3);
  } else if (s.k === 'chedi') {              // a white bell-shaped chedi with a golden spire
    ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.ellipse(cx + u * .3, by, W * .55, u * .5, 0, 0, 7); ctx.fill();
    for (let i = 0; i < 4; i++) { const w = W * (1 - i * .14), h = u * .55; ctx.fillStyle = i % 2 ? WAT.shade : WAT.white; ctx.fillRect(cx - w / 2, by - h * (i + 1), w, h); ctx.fillStyle = WAT.gold; ctx.fillRect(cx - w / 2, by - h * (i + 1), w, u * .08); }
    const db = by - u * 2.2, dr = W * .36;
    ctx.fillStyle = WAT.white; ctx.beginPath(); ctx.moveTo(cx - dr, db); ctx.bezierCurveTo(cx - dr, db - dr * 1.6, cx + dr, db - dr * 1.6, cx + dr, db); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,.07)'; ctx.beginPath(); ctx.moveTo(cx + dr * .2, db); ctx.bezierCurveTo(cx + dr * .3, db - dr * 1.4, cx + dr, db - dr * 1.3, cx + dr, db); ctx.closePath(); ctx.fill();
    ctx.fillStyle = WAT.gold; ctx.fillRect(cx - dr, db - u * .18, dr * 2, u * .18);
    const sb = db - dr * 1.2; ctx.fillStyle = WAT.gold; ctx.fillRect(cx - u * .5, sb - u * .4, u, u * .45);
    for (let i = 0; i < 7; i++) { const w = u * (.8 - i * .1); ctx.fillStyle = i % 2 ? WAT.gold2 : WAT.gold; ctx.fillRect(cx - w / 2, sb - u * (.4 + (i + 1) * .32), w, u * .32); }
    poly([[cx - u * .1, sb - u * 2.6], [cx, sb - u * 4.6], [cx + u * .1, sb - u * 2.6]], WAT.gold);
    const gl = .5 + Math.sin(t / 600) * .5; ctx.fillStyle = `rgba(255,240,180,${.25 * gl})`; ctx.beginPath(); ctx.arc(cx, sb - u * 4.5, u * .35, 0, 7); ctx.fill();
  } else if (s.k === 'bell') {               // the bell tower; the bell swings for a moment when someone strikes it
    ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(x0 + u * .2, by - u * .1, W, u * .35);
    ctx.fillStyle = WAT.white; ctx.fillRect(x0, by - u * .7, W, u * .7);
    for (const px of [x0 + u * .2, x0 + W - u * .55]) { ctx.fillStyle = WAT.red; ctx.fillRect(px, by - u * 3.8, u * .35, u * 3.1); }
    ctx.fillStyle = WAT.wood; ctx.fillRect(x0 + u * .1, by - u * 3.9, W - u * .2, u * .25);
    const sw = Math.max(0, 1 - (performance.now() - bellT) / 1600), ang = Math.sin((performance.now() - bellT) / 90) * .35 * sw;
    ctx.save(); ctx.translate(cx, by - u * 3.65); ctx.rotate(ang);
    ctx.fillStyle = WAT.gold2; ctx.fillRect(-u * .05, 0, u * .1, u * .3);
    ctx.fillStyle = WAT.gold; ctx.beginPath(); ctx.moveTo(-u * .3, u * .3); ctx.quadraticCurveTo(-u * .35, u * 1.3, -u * .55, u * 1.4); ctx.lineTo(u * .55, u * 1.4); ctx.quadraticCurveTo(u * .35, u * 1.3, u * .3, u * .3); ctx.closePath(); ctx.fill();
    ctx.restore();
    thaiRoof(cx, by - u * 3.9, W / 2 + u * .4, u * 2.2, 2);
  } else if (s.k === 'shop') {               // the temple shop: a little wooden stall
    ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(x0 + u * .3, by - u * .1, W, u * .35);
    ctx.fillStyle = WAT.wood2; ctx.fillRect(x0, by - u * 2.6, W, u * 2.6); ctx.fillStyle = WAT.wood; ctx.fillRect(x0, by - u * 1.2, W, u * 1.2);
    for (let i = 0; i < 6; i++) { ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.fillRect(x0 + i * W / 6, by - u * 1.2, 2, u * 1.2); }
    ctx.font = `${Math.round(u * .62)}px 'Apple Color Emoji','Noto Color Emoji',serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
    ['🪷', '🌼', '🍙', '🍡', '🧋'].forEach((e, i) => ctx.fillText(e, x0 + u * .7 + i * (W - u * 1.4) / 4, by - u * 1.15));
    for (const px of [x0 + u * .1, x0 + W - u * .35]) { ctx.fillStyle = WAT.red; ctx.fillRect(px, by - u * 3.6, u * .25, u * 3.6); }
    poly([[x0 - u * .4, by - u * 3.2], [x0 + u * .6, by - u * 4.3], [x0 + W - u * .6, by - u * 4.3], [x0 + W + u * .4, by - u * 3.2]], WAT.red, WAT.gold, 2);
    ctx.fillStyle = WAT.gold; ctx.fillRect(cx - u * 1.5, by - u * 4.1, u * 3, u * .6); ctx.fillStyle = WAT.red2; ctx.font = `700 ${Math.round(u * .38)}px 'Kodchasan','Noto Sans Thai',sans-serif`; ctx.textBaseline = 'middle'; ctx.fillText('ร้านของวัด', cx, by - u * 3.8);
  } else if (s.k === 'sala') {               // the open sala: red posts and a Thai roof over a wooden floor (see-through when you are under it)
    const m = P.get(myId), under = m && m.rx > s.cx - s.w / 2 && m.rx < s.cx + s.w / 2 && m.ry > s.cy - s.h / 2 - .5 && m.ry < s.cy + s.h / 2;
    for (const [px, py] of [[0, 0], [9, 0], [0, 5], [9, 5]]) { ctx.fillStyle = WAT.red; ctx.fillRect(x0 + px * u + u * .3, y0 + py * u - u * 2.4, u * .4, u * 3.1); }
    ctx.globalAlpha = under ? .35 : 1;
    const rt = y0 - u * 2.6;
    poly([[x0 - u * .6, rt + u * 1.2], [x0 + u * 1.2, rt - u * 1.4], [x0 + W - u * 1.2, rt - u * 1.4], [x0 + W + u * .6, rt + u * 1.2]], WAT.red, WAT.gold, Math.max(2, u * .1));
    poly([[x0 + u * .6, rt - u * .2], [x0 + u * 2, rt - u * 2.4], [x0 + W - u * 2, rt - u * 2.4], [x0 + W - u * .6, rt - u * .2]], WAT.green, WAT.gold, Math.max(2, u * .08));
    ctx.strokeStyle = WAT.gold; ctx.lineWidth = Math.max(2, u * .1); ctx.lineCap = 'round';
    for (const sd of [-1, 1]) { const ex = sd < 0 ? x0 - u * .6 : x0 + W + u * .6; ctx.beginPath(); ctx.moveTo(ex, rt + u * 1.2); ctx.quadraticCurveTo(ex + sd * u * .3, rt + u, ex + sd * u * .2, rt + u * .5); ctx.stroke(); }
    ctx.lineCap = 'butt'; ctx.globalAlpha = 1;
  }
  ctx.restore();
}
// the white temple wall with a red cap and gold-tipped posts; a little Thai arch where the gate is
function drawWatWall(side, X, Y) {
  const T = AREA.temple; if (!T) return; const u = TS;
  const seg = (x0, y0, x1, y1) => { const a = [x0 * u + X, y0 * u + Y], b = [x1 * u + X, y1 * u + Y];
    if (y0 === y1) { ctx.fillStyle = WAT.white; ctx.fillRect(a[0], a[1] - u * .9, b[0] - a[0], u * 1.1); ctx.fillStyle = WAT.red; ctx.fillRect(a[0], a[1] - u * 1.05, b[0] - a[0], u * .22); ctx.fillStyle = 'rgba(0,0,0,.08)'; ctx.fillRect(a[0], a[1] + u * .05, b[0] - a[0], u * .15);
      for (let x = x0; x <= x1; x += 4) { const px = x * u + X; ctx.fillStyle = WAT.white; ctx.fillRect(px - u * .2, a[1] - u * 1.3, u * .4, u * 1.5); ctx.fillStyle = WAT.gold; ctx.beginPath(); ctx.arc(px, a[1] - u * 1.35, u * .14, 0, 7); ctx.fill(); } }
    else { ctx.fillStyle = WAT.white; ctx.fillRect(a[0] - u * .2, a[1] - u * .9, u * .55, b[1] - a[1] + u * .9); ctx.fillStyle = WAT.red; ctx.fillRect(a[0] - u * .25, a[1] - u * .9, u * .65, b[1] - a[1]); ctx.fillStyle = WAT.white; ctx.fillRect(a[0] - u * .15, a[1] - u * .7, u * .45, b[1] - a[1]); } };
  const L = T.x + .3, R = T.x + T.w - .7, top = T.y + .9, bot = T.y + T.h - .1;
  if (side === 'top') { seg(T.x, top, T.x + T.w, top); seg(L, top, L, T.y + 16); seg(L, T.y + 18, L, bot); seg(R, top, R, bot);
    const gx = (T.x + .5) * u + X, gy = (T.y + 18) * u + Y;                 // the arch over the gate
    for (const dy of [-2.1, .1]) { ctx.fillStyle = WAT.white; ctx.fillRect(gx - u * .3, gy + dy * u - u * 1.8, u * .6, u * 1.9); }
    poly([[gx - u * .7, gy - u * 3.8], [gx, gy - u * 5.4], [gx + u * .7, gy - u * 3.8]], WAT.red, WAT.gold, 2);
  } else seg(T.x, bot, T.x + T.w, bot);
}
