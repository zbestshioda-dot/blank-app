'use strict';
// 🎭 the smiling-mask cloak's own effect, all violet (part of game.js, see server/static.js): ghost fire and smoke off the hem, a ring of light on the ground, small smiling masks circling the wearer with a tail of light;
// now and then it laughs (eyes and mouth light up, everything swells), and on the move the wearer's own shadow comes along behind. maskFx draws it twice: behind the body (front = false) and over it.
// drawWorn(g, who, …): somebody standing in a window in an outfit, with its light and effect · <canvas data-wear="outfit id">: you in it, alive (gacha window, the win, the shop's card)
const MASK_OF = 'smilemask', MASK_TX = 'หน้ากากจิ๋วลอยรอบตัว แสงม่วงกับไฟวิญญาณ เดินแล้วมีเงาตาม', MK_SIL = new Map(); let MK_CV = null;
function maskPic() {   // the little mask: cut out of the outfit's own front picture, a dark line round it
  if (MK_CV) return MK_CV; const s = chSrc(MASK_OF + ':down0'); if (!s) return null;
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 80; c.height = 82; g.imageSmoothingEnabled = false;
  g.save(); g.beginPath(); g.ellipse(40, 41, 34.5, 35.5, 0, 0, 7); g.clip(); g.drawImage(s.img, 42.7, s.y + 49.3, 40, 41, 0, 0, 80, 82); g.restore();
  g.lineWidth = 4; g.strokeStyle = '#1d1430'; g.beginPath(); g.ellipse(40, 41, 35.5, 36.5, 0, 0, 7); g.stroke(); return MK_CV = c;
}
function maskSil(view, step, H) {   // the wearer as one flat violet shadow (looking left when seen from the side)
  const key = `${view}|${step % 4}|${Math.round(H)}`; let c = MK_SIL.get(key); if (c) return c; if (!chSrc(MASK_OF + ':down0')) return null;
  if (MK_SIL.size > 40) MK_SIL.clear(); c = document.createElement('canvas'); c.width = Math.ceil(H * 1.3); c.height = Math.ceil(H * 1.25);
  const g = c.getContext('2d'); drawCharTo(g, { g: 'm', lk: {}, of: MASK_OF }, c.width / 2, c.height - 2, H / CH_REF, view, step, true);
  const q = g.createLinearGradient(0, 0, 0, c.height); q.addColorStop(0, '#a56bff'); q.addColorStop(1, '#5a1fd0'); g.globalCompositeOperation = 'source-in'; g.fillStyle = q; g.fillRect(0, 0, c.width, c.height);
  MK_SIL.set(key, c); return c;
}
function maskFx(p, px, py, H, t, front, view = 'front', left = false, step = 0, moving = false, X = 0, Y = 0, w = 7) {   // w: the places it has (fxplace.js)
  const id = (+p.id || 0) % 97, low = FX_LOW, pic = maskPic(), a0 = ctx.globalAlpha, dir = moving && view === 'side' ? (left ? 1 : -1) : 0;   // dir: smoke and flames are left behind
  const spr = (im, x, y, w, h, a) => { ctx.globalAlpha = a0 * a; ctx.drawImage(im, x - w, y - h, w * 2, h * 2); };
  const c = (t + id * 977) % 4600, grin = c < 1200 ? Math.sin(c / 1200 * Math.PI) : 0;   // now and then it laughs: everything swells and lights up
  ctx.save(); ctx.imageSmoothingEnabled = true;
  if (!front) {
    if (!low && w & 4) {   // the shadows that follow: where the wearer was a moment ago
      const L = p._mk ||= []; if (moving && t - (p._mkT || 0) > 95) { p._mkT = t; L.push({ x: (px - X) / TS, y: (py - Y) / TS, view, step, left, t }); }
      for (let i = L.length - 1; i >= 0; i--) { const q = L[i], a = (t - q.t) / 560; if (a >= 1 || a < 0) { L.splice(i, 1); continue; } const s = maskSil(q.view, q.step, H); if (!s) continue;
        ctx.globalAlpha = a0 * .55 * (1 - a); ctx.save(); ctx.translate(q.x * TS + X, q.y * TS + Y); if (q.view === 'side' && !q.left) ctx.scale(-1, 1); ctx.drawImage(s, -s.width / 2, -s.height + 2 - a * H * .06); ctx.restore(); }
    }
    if (w & 1) {   // on the ground: a pool of violet light and a ring that turns
      spr(glowImg('112,40,230', H * .5, H * .17, [[0, .95, '190,120,255'], [.5, .6], [1, 0]]), px, py - H * .03, H * (.58 + grin * .1), H * .2, .9);
const rx = H * (.45 + grin * .08), ry = rx * .33, gy = py - H * .03; ctx.globalAlpha = a0 * (.8 + grin * .2); ctx.strokeStyle = '#cfa0ff'; ctx.lineWidth = Math.max(1.5, H * .018); ctx.beginPath(); ctx.ellipse(px, gy, rx, ry, 0, 0, 7); ctx.stroke(); ctx.lineWidth = Math.max(1, H * .009); ctx.beginPath(); ctx.ellipse(px, gy, rx * .82, ry * .82, 0, 0, 7); ctx.stroke();
      for (let i = 0; i < 8; i++) { const b = t / 1500 + i * .7854, s = H * (i % 2 ? .018 : .03); ctx.save(); ctx.translate(px + Math.cos(b) * rx * .91, gy + Math.sin(b) * ry * .91); ctx.scale(1, .62); ctx.rotate(.7854); ctx.fillStyle = i % 2 ? '#d9b3ff' : '#fff'; ctx.fillRect(-s, -s, s * 2, s * 2); ctx.restore(); }   // little stones on it, going round
    }
    if (w & 2) spr(glowImg('138,58,255', H * .6, H * .75, [[0, .95, '214,160,255'], [.42, .62], [.72, .24], [1, 0]]), px, py - H * .47, H * (.6 + grin * .08), H * (.76 + Math.sin(t / 430) * .03 + grin * .08), .85);
  }
  if (!(w & 2)) return ctx.restore();
  const fire = glowImg('132,50,255', 18, 18, [[0, 1, '246,226,255'], [.3, .95, '196,132,255'], [.66, .5], [1, 0]]), n = low ? 8 : 16;
  for (let i = 0; i < n; i++) {   // violet ghost fire: tongues off the hem, going up, thinner and thinner
    const a = i * 2.39996 + id, z = Math.sin(a); if ((z > 0) !== front || front && Math.abs(Math.cos(a)) < .5) continue;   // (in front only at the sides: the legs stay clear)
    const u = (t / (900 + i % 4 * 110) + i * .618) % 1, x = px + Math.cos(a) * H * .34 * (1 - u * .25) + Math.sin(t / 240 + i) * H * .03 + dir * u * H * .34, y = py + z * H * .09 - u * H * (front ? .42 : .92), w = H * .085 * (1 - u * .5);
    spr(fire, x, y, w, w * 2.7, (1 - u) * (front ? .6 : .95));
  }
  const puff = glowImg('126,62,226', 28, 28, [[0, .8, '92,36,176'], [.5, .55], [.82, .2, '190,140,255'], [1, 0]]);
  if (!front) for (let i = 0, m = low ? 3 : 7; i < m; i++) {   // and smoke curling up between them
    const u = (t / 2700 + i / m + id * .13) % 1, s = i % 2 ? 1 : -1, r = H * (.1 + u * .14);
    spr(puff, px + s * H * (.2 + u * .24) + Math.sin(t / 520 + i * 1.7) * H * .05 + dir * u * H * .3, py - H * (.05 + u * .85), r * 1.1, r, Math.sin(u * Math.PI) * .75);
  }
  const lit = glowImg('150,80,255', H * .2, H * .2, [[0, .95, '236,205,255'], [.45, .55], [1, 0]]);
  if (pic) for (let i = 0; i < 3; i++) {   // the little masks, each with a tail of light: near ones big and over the body, far ones small and behind it
    const at = b => { const z = Math.sin(b); return [px + Math.cos(b) * H * (.52 + grin * .1), py - H * .42 + z * H * .14 + Math.sin(t / 470 + i * 2) * H * .03, z]; }, a = t / 1050 + i * 2.0944 + id, [x, y, z] = at(a); if ((z > 0) !== front) continue;
    const r = H * (.105 + z * .022) * (1 + grin * .15);
    for (let k = low ? 3 : 6; k > 0; k--) { const [tx, ty] = at(a - k * (low ? .2 : .13)), q = r * (1.05 - k * (low ? .24 : .13)); spr(lit, tx, ty, q, q, .62); }
    spr(lit, x, y, r * 1.75, r * 1.75, .85);
    ctx.save(); ctx.globalAlpha = a0; ctx.translate(x, y); ctx.rotate(Math.sin(t / 620 + i * 2.1) * .24); ctx.drawImage(pic, -r, -r * 1.025, r * 2, r * 2.05); ctx.restore();
  }
  if (front) {
    for (let i = 0, m = low ? 4 : 9; i < m; i++) {   // sparks going up
      const u = (t / 1900 + i * .37 + id * .2) % 1; _auStar4(px + Math.sin(i * 2.4 + t / 800) * H * .5, py - H * (.05 + u * 1.05), H * (.05 + i % 3 * .018) * Math.sin(u * Math.PI), 0, i % 3 ? '#b76bff' : '#ff8be6');
    }
    if (grin && view !== 'back') {   // eyes and mouth light up (their places in the sheet, measured from the feet)
      const k = H / CH_REF * NW_K, P3 = view === 'front' ? [[-9.1, -52.2, 5], [8.3, -52.2, 5], [-.4, -39.2, 7]] : [[-14, -52.8, 5], [-17.4, -40, 5.5]], im = glowImg('170,70,255', H * .1, H * .1, [[0, 1, '250,215,255'], [.4, .8], [1, 0]]);
      for (const [x, y, r] of P3) spr(im, px + x * k * (view === 'side' && !left ? -1 : 1), py + y * k, r * k * 1.25, r * k, grin);
    }
  }
  ctx.restore();
}
function drawWorn(g, q, x, y, h, t, step = 0) {
  const oc = ctx, ot = TS, gold = auraOf(q), mk = q.of === MASK_OF; ctx = g; TS = h / 1.55;
  try { if (gold !== undefined) drawAura(x, y, h, t, false, gold); if (mk) maskFx(q, x, y, h, t, false); drawCharTo(g, q, x, y, h / CH_REF, 'front', step); if (mk) maskFx(q, x, y, h, t, true); if (gold !== undefined) drawAura(x, y, h, t, true, gold); }
  finally { ctx = oc; TS = ot; }
}
function wearShow(c) {
  const g = c.getContext('2d'), W = c.width, H = c.height, q = { id: 3, g: c.dataset.og || me.gender, lk: me.look || {}, of: c.dataset.wear }, sh = OUTFIT_SHEET[G.outfitDefs[q.of]?.base || q.of], live = q.of === MASK_OF || auraOf(q) !== undefined, h = Math.min(H * .82, W * (q.of === MASK_OF ? .62 : .82)); let at = 0, vis = true;   // (the little masks need room at the sides)
  if (live) new IntersectionObserver(e => vis = e[0].isIntersecting).observe(c);   // scrolled away: nothing is drawn
  const loop = t => {
    if (!c.isConnected) return; if (!chImg || !chSrc(`${q.g === 'f' && CH_ATLAS.rows[`f${sh}:down0`] !== undefined ? 'f' : ''}${sh}:down0`) || q.of === MASK_OF && !chSrc(MASK_OF + ':down0')) return void setTimeout(() => requestAnimationFrame(loop), 200);
    if (live) { requestAnimationFrame(loop); if (t - at < 32 || !vis) return; at = t; }
    g.clearRect(0, 0, W, H); drawWorn(g, q, W / 2, Math.min(H * .95, H / 2 + h * .53), h, t);
  };
  requestAnimationFrame(loop);
}
// 👗 its show window at the top of the fashion shop, until you own it
function maskBox() {
  const o = G.outfitDefs?.[MASK_OF]; if (!o?.gems || (me.outfits || []).includes(MASK_OF)) return '';
  return `<div class="foxBan mkBan"><canvas data-wear="${MASK_OF}" width="400" height="360"></canvas><div class="foxTx"><b>${esc(ofName(o))}</b><div><span class="rtag r9">${RAR[9]}</span></div><small>${MASK_TX}</small><div class="foxPr"><b>💎${o.gems.toLocaleString()}</b></div></div>${B(`💎${o.gems.toLocaleString()} ซื้อเลย`, { t: 'act', st: 'fashion', a: 'outfit', id: MASK_OF }, 'primary')}</div>`;
}
