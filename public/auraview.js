// ☂️🎈 the umbrella and the balloon in the hand: handheld.js
const DISG_HAIR = ['black', 'brown', 'black', 'silver', 'brown'], DISG_SHIRT = ['white', 'blue', 'green', 'red', 'yellow', 'black'];
// ☠️ in the toxic forest a player with a PPE suit is drawn in it (assets/ppe1-3.webp: 120x112 frames, rows front / back / side walk / pickaxe swing)
const PPEI = [];
function drawPPE(p, px, py, H, view, frame, left, t) {
  if (areaOf(p.x, p.y)?.id !== 'toxic') return false;
  let lv = p.id === myId ? Object.keys(me?.inv || {}).reduce((b, k) => { const m = /^gr_ppe_(\d+)$/.exec(k); return m ? Math.max(b, +m[1]) : b; }, 0) : p.pp || 0;
  lv = Math.min(3, lv); if (!lv) return false;
  const im = PPEI[lv] || (PPEI[lv] = Object.assign(new Image(), { src: `assets/ppe${lv}.webp?v=1` })); if (!im.complete || !im.naturalWidth) return false;
  const sw = performance.now() - (p.swT || 0), swing = sw < 360;
  const row = swing ? 3 : view === 'front' ? 0 : view === 'back' ? 1 : 2, col = swing ? Math.min(2, Math.floor(sw / 120)) : [0, 1, 0, 2][frame % 4];
  const fh = H / .86, fw = fh * 120 / 112, flip = swing ? p.swF : left;
  ctx.save(); ctx.translate(Math.round(px), 0); if (flip) ctx.scale(-1, 1);
  ctx.drawImage(im, col * 120, row * 112, 120, 112, Math.round(-fw / 2), Math.round(py - fh), Math.round(fw), Math.round(fh)); ctx.restore();
  return true;
}

// ✨ v37 bespoke Canvas 2D RPG Walking Aura system (ground glow ring + world-space footstep trail + 3D orbiting particles)
function _auStar4(x, y, r, rot, col, core = '#fff') {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  ctx.fillStyle = col; ctx.beginPath();
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, d = i % 2 ? r * .24 : r; i ? ctx.lineTo(Math.cos(a) * d, Math.sin(a) * d) : ctx.moveTo(Math.cos(a) * d, Math.sin(a) * d); }
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = core; ctx.beginPath(); ctx.arc(0, 0, r * .22, 0, 7); ctx.fill();
  ctx.restore();
}
function _auPetal(x, y, sz, rot, al) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.globalAlpha = al;
  const g = ctx.createLinearGradient(0, -sz, 0, sz); g.addColorStop(0, '#ffe4f0'); g.addColorStop(1, '#ff6ea8');
  ctx.fillStyle = g; ctx.beginPath();
  ctx.moveTo(0, sz * .85);
  ctx.bezierCurveTo(-sz * .95, sz * .2, -sz * .8, -sz * .9, -sz * .18, -sz * .7);
  ctx.lineTo(0, -sz * .45); ctx.lineTo(sz * .18, -sz * .7);
  ctx.bezierCurveTo(sz * .8, -sz * .9, sz * .95, sz * .2, 0, sz * .85);
  ctx.fill(); ctx.restore();
}
// ⚡ aura pictures drawn once per tile size, then only stamped (was ~4 ms a frame on a phone)
const _auC = {};
function _auImg(k, w, h, draw) {
  const z = TS * DPR, c = _auC[k]; if (c && c.z === z) return c.cv;
  const cv = document.createElement('canvas'); cv.width = Math.ceil(w * DPR); cv.height = Math.ceil(h * DPR);
  const g = cv.getContext('2d'); g.scale(DPR, DPR); draw(g); _auC[k] = { z, cv }; return cv;
}
function _auCoin(x, y, r, spin, al) {
  const R = TS * .18, im = _auImg('coin', R * 2, R * 2, g => {
    g.translate(R, R); g.fillStyle = '#d48806'; g.beginPath(); g.arc(0, 0, R, 0, 7); g.fill();
    g.fillStyle = '#ffd94a'; g.beginPath(); g.arc(0, 0, R * .82, 0, 7); g.fill();
    g.strokeStyle = '#fff5b8'; g.lineWidth = Math.max(1, R * .16); g.beginPath(); g.arc(0, 0, R * .55, 0, 7); g.stroke();
    g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.ellipse(-R * .25, -R * .25, R * .22, R * .12, -.6, 0, 7); g.fill();
  }), sx = Math.max(.18, Math.abs(Math.cos(spin)));
  const a0 = ctx.globalAlpha; ctx.globalAlpha = a0 * al; ctx.drawImage(im, x - r * sx, y - r, r * 2 * sx, r * 2); ctx.globalAlpha = a0;
}
// 💸 luxury auras (defs from the server: G.auraFx): each has its own drawn look, stamped from pictures cached per tile size
// back = turning magic circle on the ground + what drops behind you; front = what floats around / above the body
const luxAura = au => au && au.startsWith('lux_') && G.auraFx?.[au] || null;
const LUX = {
  lux_rose: { c: [255, 60, 100], c2: '#ffd1dc', pts: 8 },
  lux_gem: { c: [90, 220, 255], c2: '#e8fbff', pts: 6 },
  lux_fire: { c: [255, 120, 30], c2: '#fff1a8', pts: 10 },
  lux_crown: { c: [255, 200, 40], c2: '#fff6cc', pts: 12 },
};
const _rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
function luxSigil(id) {   // a magic circle: glow, two rings, a star of `pts` points, small marks round the edge
  const L = LUX[id], R = TS * .95;
  return _auImg('lxs_' + id, R * 2, R * 2, g => {
    g.translate(R, R);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, R); gr.addColorStop(0, _rgba(L.c, .5)); gr.addColorStop(.6, _rgba(L.c, .18)); gr.addColorStop(1, _rgba(L.c, 0));
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, R, 0, 7); g.fill();
    g.strokeStyle = _rgba(L.c, .95); g.lineWidth = Math.max(1.5, TS * .045);
    g.beginPath(); g.arc(0, 0, R * .86, 0, 7); g.stroke();
    g.lineWidth = Math.max(1, TS * .025); g.beginPath(); g.arc(0, 0, R * .7, 0, 7); g.stroke();
    g.beginPath(); for (let k = 0; k <= L.pts; k++) { const a = k * 2 * Math.PI / L.pts * 2, x = Math.cos(a) * R * .7, y = Math.sin(a) * R * .7; k ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
    g.fillStyle = L.c2; for (let k = 0; k < L.pts * 2; k++) { const a = k * Math.PI / L.pts; g.beginPath(); g.arc(Math.cos(a) * R * .78, Math.sin(a) * R * .78, Math.max(1, TS * (k % 2 ? .018 : .032)), 0, 7); g.fill(); }
  });
}
function luxPetal(x, y, sz, rot, al) {   // 🌹 deep red petal
  const S = TS * .2, im = _auImg('lxpet', S * 2, S * 2, g => {
    g.translate(S, S); const gr = g.createLinearGradient(0, -S, 0, S); gr.addColorStop(0, '#ff9fb4'); gr.addColorStop(.5, '#e8193f'); gr.addColorStop(1, '#8a0020');
    g.fillStyle = gr; g.beginPath(); g.moveTo(0, S * .85); g.bezierCurveTo(-S * .95, S * .2, -S * .8, -S * .9, 0, -S * .55); g.bezierCurveTo(S * .8, -S * .9, S * .95, S * .2, 0, S * .85); g.fill();
    g.strokeStyle = 'rgba(120,0,30,.5)'; g.lineWidth = Math.max(.8, S * .06); g.beginPath(); g.moveTo(0, S * .7); g.lineTo(0, -S * .3); g.stroke();
  });
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.globalAlpha = al; ctx.drawImage(im, -sz, -sz, sz * 2, sz * 2); ctx.restore();
}
function luxGem(x, y, sz, spin, al) {   // 💎 faceted diamond, turning (narrower when edge-on)
  const S = TS * .22, im = _auImg('lxgem', S * 2, S * 2, g => {
    g.translate(S, S); const top = -S * .45, mid = -S * .05, bot = S * .9, w = S * .85;
    const f = (pts, c) => { g.fillStyle = c; g.beginPath(); pts.forEach(([a, b], k) => k ? g.lineTo(a, b) : g.moveTo(a, b)); g.fill(); };
    f([[-w * .55, top], [w * .55, top], [w, mid], [-w, mid]], '#c9f6ff');
    f([[-w * .55, top], [0, top], [-w * .3, mid], [-w, mid]], '#9eeaff');
    f([[-w, mid], [w, mid], [0, bot]], '#3fc4ef'); f([[-w, mid], [-w * .2, mid], [0, bot]], '#1b8fc4'); f([[w * .35, mid], [w, mid], [0, bot]], '#7fdcff');
    g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = Math.max(.8, S * .05); g.beginPath(); g.moveTo(-w * .55, top); g.lineTo(w * .55, top); g.lineTo(w, mid); g.lineTo(0, bot); g.lineTo(-w, mid); g.closePath(); g.stroke();
  }), sx = Math.max(.15, Math.abs(Math.cos(spin)));
  const a0 = ctx.globalAlpha; ctx.globalAlpha = a0 * al; ctx.drawImage(im, x - sz * sx, y - sz, sz * 2 * sx, sz * 2); ctx.globalAlpha = a0;
}
function luxFlame(x, y, h, al, k) {   // 🔥 one flame tongue (bottom at x,y), 3 cached shapes
  const W = TS * .24, H = TS * .6, im = _auImg('lxfl' + k, W * 2, H, g => {
    const gr = g.createLinearGradient(0, H, 0, 0); gr.addColorStop(0, 'rgba(255,60,0,.95)'); gr.addColorStop(.45, 'rgba(255,150,20,.9)'); gr.addColorStop(.8, 'rgba(255,235,120,.75)'); gr.addColorStop(1, 'rgba(255,255,220,0)');
    g.fillStyle = gr; const b = k * .12; g.beginPath(); g.moveTo(W, 0); g.bezierCurveTo(W * (1.5 + b), H * .35, W * 1.9, H * .7, W, H); g.bezierCurveTo(W * .1, H * .7, W * (.5 - b), H * .35, W, 0); g.fill();
    g.fillStyle = 'rgba(255,255,200,.7)'; g.beginPath(); g.ellipse(W, H * .78, W * .3, H * .16, 0, 0, 7); g.fill();
  });
  const a0 = ctx.globalAlpha; ctx.globalAlpha = a0 * al; ctx.drawImage(im, x - W * h, y - H * h, W * 2 * h, H * h); ctx.globalAlpha = a0;
}
function luxBack(au, tr, px, py, X, Y, t, w) {
  const L = LUX[au]; if (!L) return;
  const pulse = 1 + Math.sin(t / 380) * .05, sg = luxSigil(au), R = TS * .95;
  if (w & 1) { ctx.save(); ctx.translate(px, py); ctx.scale(pulse, .38 * pulse); ctx.rotate(t / (au === 'lux_fire' ? 900 : 2200)); ctx.globalAlpha = .9; ctx.drawImage(sg, -R, -R, R * 2, R * 2); ctx.restore(); }
  for (const q of tr) {   // what drops behind you while walking
    const age = (t - q.t) / 750, life = 1 - age; if (life <= 0) continue;
    const qx = q.x * TS + X, qy = q.y * TS + Y + TS * .2;
    if (au === 'lux_rose') luxPetal(qx + Math.sin(q.s + age * 5) * TS * .2, qy - age * TS * .3, TS * .14 * (.6 + life * .4), q.s + age * 5, life);
    else if (au === 'lux_gem') { const bz = Math.abs(Math.sin(age * 8 + q.s)) * TS * .2 * life; luxGem(qx, qy - bz, TS * .16 * (.6 + life * .4), q.s + t / 160, life); _auStar4(qx + TS * .1, qy - bz - TS * .12, TS * .12 * life, q.s, `rgba(230,252,255,${life.toFixed(2)})`); }
    else if (au === 'lux_fire') luxFlame(qx + Math.sin(q.s) * TS * .1, qy + TS * .05, .55 * life + .2, life * .9, (q.s * 3 | 0) % 3);
    else { ctx.fillStyle = `rgba(255,215,60,${(life * .9).toFixed(2)})`; for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(qx + Math.cos(q.s + k * 2) * TS * .15, qy - age * TS * .5 - k * TS * .05, TS * .035 * life + 1, 0, 7); ctx.fill(); } }
  }
  if (au === 'lux_fire' && w & 1) {   // a ring of flames on the ground, back half (the front half is drawn over the body)
    for (let k = 0; k < 10; k++) { const a = k * .628 + t / 900, sy = Math.sin(a); if (sy > 0) continue; const fl = .75 + .25 * Math.sin(t / 90 + k * 1.7);
      luxFlame(px + Math.cos(a) * TS * .62, py + sy * TS * .22, fl, .85, k % 3); }
  }
  if (au === 'lux_crown' && w & 2) {   // three golden light pillars rising from the circle
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 3; k++) { const a = k * 2.09 + t / 2200, ph = (t / 1400 + k / 3) % 1, x = px + Math.cos(a) * TS * .6, y = py + Math.sin(a) * TS * .22, h = TS * (1.1 + ph * .6);
      const gr = ctx.createLinearGradient(0, y, 0, y - h); gr.addColorStop(0, `rgba(255,215,80,${(.55 * (1 - ph)).toFixed(2)})`); gr.addColorStop(1, 'rgba(255,215,80,0)');
      ctx.fillStyle = gr; ctx.fillRect(x - TS * .06, y - h, TS * .12, h); }
    ctx.restore();
  }
}
function luxFront(au, px, py, t, w) {
  const L = LUX[au]; if (!L) return; const T = t / 1000;
  if (au === 'lux_fire' && w & 1) for (let k = 0; k < 10; k++) {   // front half of the flame ring
    const a = k * .628 + t / 900, sy = Math.sin(a); if (sy <= 0) continue; const fl = .75 + .25 * Math.sin(t / 90 + k * 1.7);
    luxFlame(px + Math.cos(a) * TS * .62, py + sy * TS * .22, fl, .9, k % 3); }
  if (!(w & 2)) return;
  if (au === 'lux_rose') {   // petals spiral up round the body, little hearts pop
    for (let k = 0; k < 7; k++) { const ph = (T * .45 + k / 7) % 1, a = ph * 9 + k, s = Math.sin(a); if (s < -.2) continue;
      luxPetal(px + Math.cos(a) * TS * .5, py - TS * (.15 + ph * 1.3) + s * TS * .08, TS * .18, a * 2, Math.sin(ph * Math.PI)); }
    const hp = (T * .8) % 1; ctx.fillStyle = `rgba(255,70,110,${(1 - hp).toFixed(2)})`; const hx = px + TS * .38, hy = py - TS * (1 + hp * .5), r = TS * .1;
    ctx.beginPath(); ctx.moveTo(hx, hy + r); ctx.bezierCurveTo(hx - r * 2, hy - r * .5, hx - r * .6, hy - r * 2, hx, hy - r * .6); ctx.bezierCurveTo(hx + r * .6, hy - r * 2, hx + r * 2, hy - r * .5, hx, hy + r); ctx.fill();
  } else if (au === 'lux_gem') {   // glints flash round the body (no orbiting gems: user-set 17 Dec)
    for (let k = 0; k < 4; k++) { const tw = Math.pow(Math.max(0, Math.sin(T * 3.4 + k * 2.2)), 4); if (tw < .1) continue; _auStar4(px + Math.cos(k * 1.7) * TS * .45, py - TS * (.45 + k * .22), TS * .2 * tw, k, 'rgba(190,240,255,' + tw.toFixed(2) + ')'); }
  } else if (au === 'lux_fire') {   // embers rising
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 6; k++) { const ph = (T * .6 + k / 6) % 1; ctx.fillStyle = `rgba(255,${150 + k * 15 | 0},40,${(1 - ph).toFixed(2)})`; ctx.beginPath(); ctx.arc(px + Math.sin(k * 2.3 + T * 2) * TS * .45, py - ph * TS * 1.6, TS * .035 * (1 - ph) + 1, 0, 7); ctx.fill(); }
    ctx.restore();
  } else if (au === 'lux_crown') {   // gold sparkles round the body (no crown over the head: user-set 17 Dec)
    for (let k = 0; k < 4; k++) { const tw = Math.pow(Math.max(0, Math.sin(T * 3 + k * 2.1)), 4); if (tw < .1) continue; _auStar4(px + Math.cos(k * 1.9) * TS * .42, py - TS * (.4 + k * .24), TS * .16 * tw, k, 'rgba(255,220,90,' + tw.toFixed(2) + ')'); }
  }
}
// 👀 try an aura on for 10 s (only you see it, nothing is bought)
let TRYAU = null; const auOf = p => TRYAU && p.id === myId && performance.now() < TRYAU.t ? TRYAU.id : p.au;
function drawWalkAuraBack(p, px, py, X, Y, t, w) {   // w: the places it has (fxplace.js): 1 the ring at the feet, 2 round the body, 4 the trail
  const au = auOf(p);
  const tr = (p._auTr ||= []), wx = p.rx ?? p.x, wy = p.ry ?? p.y;
  const last = tr[tr.length - 1];
  if (!(w & 4)) tr.length = 0;
  else if (!last || Math.hypot(wx - last.x, wy - last.y) > .24) {
    tr.push({ x: wx, y: wy, t, s: Math.random() * 6.28 });
    if (tr.length > 8) tr.shift();
  }
  while (tr.length && t - tr[0].t > 750) tr.shift();
  ctx.save();
  if (au === 'rainbow' && tr.length > 1) {
    ctx.lineCap = 'round';
    for (let i = 1; i < tr.length; i++) {
      const a = tr[i - 1], b = tr[i], life = 1 - (t - b.t) / 750; if (life <= 0) continue;
      ctx.strokeStyle = `hsla(${((t * .18) + i * 32) % 360},95%,65%,${(life * .55).toFixed(2)})`;
      ctx.lineWidth = Math.max(2, TS * .22 * life);
      ctx.beginPath(); ctx.moveTo(a.x * TS + X, a.y * TS + Y + TS * .24); ctx.lineTo(b.x * TS + X, b.y * TS + Y + TS * .24); ctx.stroke();
    }
  } else {
    for (const q of tr) {
      const age = (t - q.t) / 750, life = 1 - age; if (life <= 0) continue;
      const qx = q.x * TS + X + Math.sin(q.s + age * 4) * TS * .14, qy = q.y * TS + Y + TS * .2 - age * TS * .24;
      if (au === 'sakura') _auPetal(qx, qy, TS * .13 * (.6 + life * .4), q.s + age * 4, life * .8);
      else if (au === 'firefly') {
        ctx.fillStyle = `rgba(195,255,95,${(life * .32).toFixed(2)})`; ctx.beginPath(); ctx.arc(qx, qy, TS * .18 * life, 0, 7); ctx.fill();
        ctx.fillStyle = `rgba(255,252,180,${(life * .85).toFixed(2)})`; ctx.beginPath(); ctx.arc(qx, qy, TS * .08 * life, 0, 7); ctx.fill();
      } else if (au === 'sparkle') {
        _auStar4(qx, qy, TS * .17 * life, q.s + age * 2, `rgba(95,235,255,${(life * .85).toFixed(2)})`);
      } else if (au === 'coin') {   // 🪙 coins dropped behind you bounce and glint
        const bz = Math.abs(Math.sin(age * 7 + q.s)) * TS * .16 * life;
        _auCoin(qx, qy + age * TS * .2 - bz, TS * .12 * (.6 + life * .4), q.s + t / 120, life);
        if ((q.s * 10 | 0) % 2) _auStar4(qx + TS * .1, qy - bz - TS * .1, TS * .12 * life, q.s, `rgba(255,248,200,${(life * .9).toFixed(2)})`);
      }
    }
  }
  const pulse = 1 + Math.sin(t / 340) * .07, rx = TS * .54 * pulse, ry = TS * .2 * pulse;
  if (au === 'coin') {   // 👑 the priciest aura: a turning golden sunburst + glow under the feet
    const F = TS * 1.15, sun = _auImg('sun', F * 2, F * 2, g => {
      g.translate(F, F); const gr = g.createRadialGradient(0, 0, 0, 0, 0, TS * 1.1); gr.addColorStop(0, 'rgba(255,230,120,.55)'); gr.addColorStop(.5, 'rgba(255,190,40,.22)'); gr.addColorStop(1, 'rgba(255,170,0,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(0, 0, TS * 1.1, 0, 7); g.fill();
      for (let i = 0; i < 12; i++) { g.rotate(Math.PI / 6); g.fillStyle = `rgba(255,215,90,${i % 2 ? .18 : .32})`; g.beginPath(); g.moveTo(0, 0); g.lineTo(TS * (i % 2 ? .8 : 1.15), -TS * .09); g.lineTo(TS * (i % 2 ? .8 : 1.15), TS * .09); g.fill(); }
    });
    if (w & 1) { ctx.save(); ctx.translate(px, py); ctx.scale(pulse, .36 * pulse); ctx.rotate(t / 1600); ctx.drawImage(sun, -F, -F, F * 2, F * 2); ctx.restore(); }
    // ✨ a god's halo: a glowing golden wheel turning behind the body
    const hy = py - TS * 1.15, R = TS * 1.0, H = R * 1.25, halo = _auImg('halo', H * 2, H * 2, g => {
      g.translate(H, H); const hg = g.createRadialGradient(0, 0, 0, 0, 0, H);
      hg.addColorStop(0, 'rgba(255,240,170,.5)'); hg.addColorStop(.55, 'rgba(255,205,60,.28)'); hg.addColorStop(1, 'rgba(255,180,0,0)');
      g.fillStyle = hg; g.beginPath(); g.arc(0, 0, H, 0, 7); g.fill();
      for (let i = 0; i < 16; i++) { g.rotate(Math.PI / 8); g.fillStyle = `rgba(255,235,150,${i % 2 ? .14 : .26})`; g.beginPath(); g.moveTo(0, 0); g.lineTo(R * 1.15, -TS * .05); g.lineTo(R * 1.15, TS * .05); g.fill(); }
      g.strokeStyle = 'rgba(255,214,80,.6)'; g.lineWidth = Math.max(1.5, TS * .05); g.beginPath(); g.arc(0, 0, R, 0, 7); g.stroke();
    });
    if (w & 2) { ctx.save(); ctx.translate(px, hy); ctx.rotate(-t / 3000); ctx.drawImage(halo, -H, -H, H * 2, H * 2); ctx.restore(); }
  }
  if (luxAura(au)) { luxBack(au, tr, px, py, X, Y, t, w); ctx.restore(); return; }
  if (!(w & 1)) return ctx.restore();
  const col = au === 'sakura' ? '255,130,185' : au === 'firefly' ? '205,255,105' : au === 'sparkle' ? '95,230,255' : au === 'coin' ? '255,200,50' : null;
  const h0 = (t * .14) % 360;
  ctx.fillStyle = col ? `rgba(${col},.22)` : `hsla(${h0},95%,65%,.24)`;
  ctx.beginPath(); ctx.ellipse(px, py, rx * 1.1, ry * 1.15, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = col ? `rgba(${col},.55)` : `hsla(${h0},95%,70%,.65)`;
  ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(px, py, rx * .85, ry * .85, 0, 0, 7); ctx.stroke();
  ctx.restore();
}
function drawWalkAuraFront(p, px, py, t, w) {
  const au = auOf(p);
  if (luxAura(au)) return luxFront(au, px, py, t, w);
  if (!(w & 2)) return;
  ctx.save();
  const baseT = t / 1000;
  if (au === 'sakura') {
    for (let i = 0; i < 3; i++) {
      const a = baseT * 1.7 + i * 2.09, ox = Math.cos(a) * TS * .55, oy = -TS * (.35 + ((baseT * .55 + i * .33) % 1) * .9) + Math.sin(a * 2) * TS * .08;
      _auPetal(px + ox, py + oy, TS * .13, a * 1.6, .85);
    }
  } else if (au === 'firefly') {
    for (let i = 0; i < 4; i++) {
      const a = baseT * (1.3 + i * .18) + i * 1.57;
      const fx = px + Math.sin(a) * TS * (.4 + (i % 2) * .2), fy = py - TS * (.35 + i * .22) + Math.cos(a * 1.6) * TS * .16;
      const blink = .55 + .45 * Math.sin(baseT * 5 + i * 2.1);
      ctx.fillStyle = `rgba(195,255,95,${(blink * .35).toFixed(2)})`; ctx.beginPath(); ctx.arc(fx, fy, TS * .18 * blink, 0, 7); ctx.fill();
      ctx.fillStyle = `rgba(255,255,205,${blink.toFixed(2)})`; ctx.beginPath(); ctx.arc(fx, fy, TS * .08 * blink, 0, 7); ctx.fill();
    }
  } else if (au === 'sparkle') {
    for (let i = 0; i < 4; i++) {
      const a = baseT * 1.4 + i * 1.57, tw = Math.pow(Math.max(0, Math.sin(baseT * 3.8 + i * 1.7)), 2);
      if (tw < .15) continue;
      _auStar4(px + Math.cos(a) * TS * (.44 + (i % 2) * .16), py - TS * (.3 + i * .24) + Math.sin(a) * TS * .08, TS * .2 * tw, baseT + i, `rgba(110,238,255,${(.9 * tw).toFixed(2)})`);
    }
  } else if (au === 'rainbow') {
    for (let i = 0; i < 3; i++) {
      const a = baseT * 2.1 + i * 2.09;
      _auStar4(px + Math.cos(a) * TS * .52, py - TS * (.38 + i * .28) + Math.sin(a * 2) * TS * .08, TS * .17, a, `hsla(${(baseT * 140 + i * 120) % 360},95%,68%,.9)`);
    }
  } else if (au === 'coin') {   // 👑 coins gush up from the feet and rain back down, golden rings rise, glints around the head
    for (let i = 0; i < 2; i++) {
      const ph = (baseT * .7 + i * .5) % 1;
      ctx.strokeStyle = `rgba(255,214,80,${((1 - ph) * .7).toFixed(2)})`; ctx.lineWidth = Math.max(1.5, TS * .06 * (1 - ph));
      ctx.beginPath(); ctx.ellipse(px, py - TS * ph * 1.5, TS * (.55 - ph * .15), TS * (.2 - ph * .05), 0, 0, 7); ctx.stroke();
    }
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 4; i++) {
      const tw = Math.pow(Math.max(0, Math.sin(baseT * 4.2 + i * 1.9)), 3); if (tw < .1) continue;
      const a = i * 1.57 + baseT * .8;
      _auStar4(px + Math.cos(a) * TS * .5, py - TS * (1.1 + (i % 2) * .35) + Math.sin(a) * TS * .1, TS * .24 * tw, a, `rgba(255,240,170,${tw.toFixed(2)})`);
    }
  }
  ctx.restore();
}