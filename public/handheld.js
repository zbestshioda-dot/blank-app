'use strict';
/* ☂️🎈 umbrella and balloon in the hand (25 Dec): one arm goes up (half of the raised-arms frame every outfit has), the fist closes over the shaft / the string because both are drawn behind the body;
   the balloon trails behind when you walk and swings back when you stop, the umbrella leans into the walk and rain bounces off it.
   hhHold = which hand holds what · umbUnder (behind the body: inside of the canopy + shaft) · umbTop (over the head)
   (part of game.js: the server puts this file back at its `//#part handheld.js` line) */
const UMB_COL = [['#e8505b', '#ffd2d5', '#9c2f3b'], ['#3d7be0', '#cfe0ff', '#234f99'], ['#f2b705', '#fff1b8', '#a67a00'], ['#2fb36a', '#c9f5da', '#1b7543'], ['#8a5cf0', '#e3d6ff', '#5636a3'], ['#ff8a3d', '#ffe0c7', '#b05519']];
function hhHold(p, umb, bl, view, left, sit, t, lean = false) {   // lean = both hands are busy with a garden tool: the umbrella stands on the shoulder by itself (28 Dec: it used to fold away)
  const S = p._hs || (p._hs = { x: p.rx, y: p.ry, t, l: 0, v: 0 }), dt = Math.min(.05, (t - S.t) / 1000);
  if (dt > .004) {   // a soft spring: the string lags behind the hand
    const vx = Math.max(-9, Math.min(9, (p.rx - S.x) / ((t - S.t) / 1000))); S.x = p.rx; S.y = p.ry; S.t = t;
    S.v += ((-vx * .1 - S.l) * 46 - S.v * 5) * dt; S.l = Math.max(-1, Math.min(1, S.l + S.v * dt));
  }
  const side = view === 'side', f = left ? -1 : 1;   // the hand, in body heights from the middle and from the feet up
  if (lean) return { umb, bl, lean, sit, l: S.l, ux: side ? f * -.14 : view === 'back' ? -.12 : .12, bx: 0, y: .34 };
  return { umb, bl, sit, l: S.l, ux: sit ? .16 : side ? f * -.1 : .35, bx: sit ? (umb ? -.16 : .16) : side ? f * -.1 : umb ? -.35 : .35, y: sit ? .3 : .5 };
}
// the body with one arm up (both when each hand holds something): the two halves come from two frames that differ only in the arms
function hhChar(p, o, px, py, k, view, frame, left) {
  if (!o || o.sit || o.lean || p.armsUp || p.hh && p.hd) return drawCharTo(ctx, p, px, py, k, view, frame, left);
  const up = v => { const was = p.armsUp; p.armsUp = v; const r = drawCharTo(ctx, p, px, py, k, view, frame, left); p.armsUp = was; return r; };
  if (view === 'side' || o.umb && o.bl) return up(true);
  const R = TS * 2; let r;
  for (const [x, v] of [[px - R, false], [px, true]]) { ctx.save(); ctx.beginPath(); ctx.rect(x, py - TS * 3, R, TS * 4); ctx.clip(); r = up(v); ctx.restore(); }
  return r;
}
function balloonShape(x, y, r, col, sh) {
  const path = () => { ctx.beginPath();
    if (sh === 'h') { ctx.moveTo(x, y + r * .95); ctx.bezierCurveTo(x - r * 1.6, y - r * .1, x - r * .75, y - r * 1.35, x, y - r * .5); ctx.bezierCurveTo(x + r * .75, y - r * 1.35, x + r * 1.6, y - r * .1, x, y + r * .95); }
    else if (sh === 's') { for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .55 : r * 1.1; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } ctx.closePath(); }
    else { ctx.moveTo(x, y + r * 1.05); ctx.bezierCurveTo(x - r * .5, y + r * .85, x - r * .92, y + r * .3, x - r * .92, y - r * .15); ctx.bezierCurveTo(x - r * .92, y - r * 1.25, x + r * .92, y - r * 1.25, x + r * .92, y - r * .15); ctx.bezierCurveTo(x + r * .92, y + r * .3, x + r * .5, y + r * .85, x, y + r * 1.05); } };
  ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x, y + r * .85); ctx.lineTo(x - r * .17, y + r * 1.22); ctx.lineTo(x + r * .17, y + r * 1.22); ctx.fill();   // the knot
  path(); ctx.fill(); ctx.save(); ctx.clip(); ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(60,10,50,.2)'; ctx.lineWidth = r * .55; ctx.beginPath(); ctx.arc(x - r * .22, y - r * .3, r * 1.2, -.35, 2.1); ctx.stroke();   // round: darker away from the light
  ctx.fillStyle = 'rgba(255,255,255,.2)'; ctx.beginPath(); ctx.ellipse(x - r * .25, y - r * .35, r * .5, r * .55, -.4, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.beginPath(); ctx.ellipse(x - r * .4, y - r * .5, r * .13, r * .25, .5, 0, 7); ctx.fill(); ctx.restore();
  path(); ctx.strokeStyle = 'rgba(45,20,30,.6)'; ctx.lineWidth = Math.max(1.2, r * .09); ctx.stroke();
}
function drawBalloon(id, px, top, H, pid, t, lift = 0, o = null, down = 0) {   // lift: float higher on a longer string, clear of the name tag
  const hx = px + (o ? o.bx * H : TS * .32), hy = o ? top + down + H * (.97 - o.y) + (o.sit ? -H * .19 : 0) : top + H * .5, r = TS * .27, n0 = id === 'bunch', sd = o && o.bx < 0 ? -1 : 1;
  const list = n0 ? ['red', 'blue', 'yellow', 'green', 'pink', 'heart', 'purple'] : [id];
  list.forEach((k, i) => {
    const B = G.balloons?.[k]; if (!B) return;
    const n = list.length, ph = (+pid || 0) % 13 + i * 1.7, lag = (o?.l || 0) * TS * 1.1, sw = Math.sin(t / 900 + ph) * TS * .09;
    const bx = hx + sw + lag + (n > 1 ? (i - (n - 1) / 2) * r * 1.1 : TS * .1 * sd), by = top - lift - TS * (n > 1 ? .55 + (i % 3) * .3 : .5) + Math.sin(t / 620 + ph) * TS * .04 + Math.abs(lag) * .35;
    const a = Math.atan2(bx - hx, hy - by) * .55 + Math.sin(t / 900 + ph + 1) * .05, kx = bx - Math.sin(a) * r * 1.2, ky = by + Math.cos(a) * r * 1.2;   // it hangs from its knot
    const L = [[2.4, 'rgba(255,255,255,.35)'], [1.1, 'rgba(70,55,60,.85)']]; for (const [w, c] of L) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(hx, hy + TS * .1); ctx.lineTo(hx, hy); ctx.bezierCurveTo(hx + sw * .5, hy - (hy - ky) * .35, kx - lag * .45 - sw, ky + (hy - ky) * .35, kx, ky); ctx.stroke(); }
    ctx.save(); ctx.translate(bx, by); ctx.rotate(a); balloonShape(0, 0, r, B.c, B.sh); ctx.restore();
  });
}
// ☂️ the canopy sits just above the hair; its shaft leans from the fist to its middle
function umbAt(p, o, px, top, H, t) {
  const hx = px + o.ux * H, hy = top + H * (.97 - o.y) + (o.sit ? -H * .19 : 0), cx = px + o.ux * H * .3, rim = top + H * .05, a = -o.l * .16 + Math.sin(t / 700 + (+p.id || 0)) * .025, ci = p.id === myId ? me?.umbc ?? -1 : p.um > 1 ? p.um - 2 : -1;
  return { hx, hy, cx, rim, a, r: TS * .82, C: UMB_COL[ci >= 0 && ci < UMB_COL.length ? ci : Math.abs(+p.id || 0) % UMB_COL.length] };
}
const umbTurn = (u, f) => { ctx.save(); ctx.translate(u.hx, u.hy); ctx.rotate(u.a); ctx.translate(-u.hx, -u.hy); f(); ctx.restore(); };
function umbUnder(p, o, px, top, H, t) {
  const u = umbAt(p, o, px, top, H, t), { cx, rim, r, hx, hy } = u;
  umbTurn(u, () => {
    ctx.fillStyle = u.C[2]; ctx.beginPath(); ctx.ellipse(cx, rim, r * .97, r * .24, 0, 0, 7); ctx.fill();   // the inside, seen from below, with its ribs
    ctx.strokeStyle = 'rgba(255,255,255,.3)'; ctx.lineWidth = 1; for (const k of [-.8, -.4, .4, .8]) { ctx.beginPath(); ctx.moveTo(cx, rim - r * .2); ctx.lineTo(cx + r * k, rim + r * .24 * Math.sqrt(1 - k * k)); ctx.stroke(); }
    const ex = hx + (hx - cx) * .3, ey = hy + H * .13, w = Math.max(2, TS * .055), draw = () => { ctx.beginPath(); ctx.moveTo(cx, rim - r * .4); ctx.lineTo(ex, ey); ctx.stroke(); };
    ctx.lineCap = 'round'; ctx.strokeStyle = '#2b2226'; ctx.lineWidth = w + 1.6; draw(); ctx.strokeStyle = '#b9b3bd'; ctx.lineWidth = w; draw();
    const s = hx < cx ? -1 : 1; for (const [c, q] of [['#2b2226', w + 3], ['#8a5a32', w + 1]]) { ctx.strokeStyle = c; ctx.lineWidth = q; ctx.beginPath(); ctx.moveTo(ex - (ex - hx) * .5, (ey + hy) / 2); ctx.lineTo(ex, ey); ctx.arc(ex + s * TS * .06, ey, TS * .06, s > 0 ? Math.PI : 0, s > 0 ? 0 : Math.PI, s > 0); ctx.stroke(); }   // the wooden crook
  });
}
function umbTop(p, o, px, top, H, t) {
  const u = umbAt(p, o, px, top, H, t), { cx, rim, r } = u, [c1, c2] = u.C, h = r * .8, e = r * .13, X = [-1, -.62, -.21, .21, .62, 1].map(k => cx + r * k), Y = X.map(x => rim + Math.sqrt(Math.max(0, 1 - ((x - cx) / r) ** 2)) * e);   // the rim bends towards you
  const edge = () => { for (let i = X.length - 1; i > 0; i--) ctx.quadraticCurveTo((X[i] + X[i - 1]) / 2, (Y[i] + Y[i - 1]) / 2 - r * .08, X[i - 1], Y[i - 1]); };
  const dome = () => { ctx.beginPath(); ctx.moveTo(X[0], Y[0]); ctx.bezierCurveTo(cx - r * .94, rim - h * .74, cx - r * .4, rim - h, cx, rim - h); ctx.bezierCurveTo(cx + r * .4, rim - h, cx + r * .94, rim - h * .74, X[5], Y[5]); edge(); ctx.closePath(); };
  umbTurn(u, () => {
    ctx.fillStyle = c1; dome(); ctx.fill(); ctx.save(); ctx.clip();
    const rib = i => { const k = (X[i] - cx) / r; ctx.quadraticCurveTo(cx + r * k * .95, rim - h * .72, X[i], Y[i] + 2); };
    ctx.fillStyle = c2; for (const i of [1, 3]) { ctx.beginPath(); ctx.moveTo(cx, rim - h); rib(i); ctx.lineTo(X[i + 1], Y[i + 1] + 2); const k = (X[i + 1] - cx) / r; ctx.quadraticCurveTo(cx + r * k * .95, rim - h * .72, cx, rim - h); ctx.fill(); }
    ctx.strokeStyle = 'rgba(40,20,30,.28)'; ctx.lineWidth = 1; for (const i of [1, 2, 3, 4]) { ctx.beginPath(); ctx.moveTo(cx, rim - h); rib(i); ctx.stroke(); }
    ctx.fillStyle = 'rgba(40,15,45,.16)'; ctx.beginPath(); ctx.ellipse(cx + r * .75, rim - h * .1, r * .55, h * .9, .3, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.beginPath(); ctx.ellipse(cx - r * .42, rim - h * .62, r * .2, h * .09, -.55, 0, 7); ctx.fill(); ctx.restore();
    ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(40,20,28,.85)'; ctx.lineWidth = Math.max(1.4, TS * .03); dome(); ctx.stroke();
    ctx.fillStyle = '#4a3a34'; ctx.beginPath(); ctx.roundRect?.(cx - TS * .025, rim - h - TS * .09, TS * .05, TS * .1, 2); ctx.fill();
    ctx.strokeStyle = 'rgba(235,247,255,.9)'; ctx.lineWidth = 1.2; ctx.lineCap = 'round';   // drops bounce off, two run over the rim
    for (let i = 0; i < 5; i++) { const q = (t / 420 + i * .37) % 1, j = Math.floor(t / 420 + i * .37), k = (((j * 7 + i * 13) % 17) / 8.5 - 1) * .8, x = cx + r * k, y = rim - h * Math.sqrt(1 - k * k) * .96; if (q < .5) { const d = q * TS * .22; ctx.globalAlpha = 1 - q * 2; ctx.beginPath(); ctx.moveTo(x - d, y - d * .8); ctx.lineTo(x - d - 1.5, y - d * .8 - 2); ctx.moveTo(x + d, y - d * .8); ctx.lineTo(x + d + 1.5, y - d * .8 - 2); ctx.stroke(); } }
    for (const [i, o1] of [[1, 0], [4, .5]]) { const q = (t / 900 + o1) % 1; ctx.globalAlpha = .9 - q * .6; ctx.beginPath(); ctx.moveTo(X[i], Y[i] + q * q * TS * .7); ctx.lineTo(X[i], Y[i] + q * q * TS * .7 + 3); ctx.stroke(); } ctx.globalAlpha = 1;
  });
}
