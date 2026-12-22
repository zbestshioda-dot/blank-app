'use strict';
// 🎪 temple fair stalls + the stall / game-centre mini-games (fairPlay)
// (part of game.js, split out 12 Dec: the server puts this file back at its `//#part fair.js` line, inside game.js's wrapper)
// ------------------------------------------------------------------ 🎪 the temple fair: stalls and lights drawn from assets/fair.webp, and the
// three stall games played in a small overlay (the server checks the time it took and pays by score)
let FAJ = null, FAIMG = null, faAsked = false;
function faLoad() { if (faAsked) return; faAsked = true; fetch('assets/fair.json?v=1').then(r => r.json()).then(j => { const im = new Image(); im.onload = () => { FAJ = j; FAIMG = im; }; im.src = 'assets/fair.webp?v=2'; }).catch(() => { faAsked = false; }); }
function fairEnts(ents, vis) {
  faLoad(); if (!FAIMG) return;
  for (const d of G.fair.deco) if (vis(d[1], d[2], 6)) ents.push([d[3] ? d[2] + 3 : d[2], 18, { s: d[0], x: d[1], y: d[2], z: d[3] }]);   // light strings hang over everyone
}
function drawFair(e, X, Y, t) {
  const s = FAJ.sprites[e.s]; if (!s) return;
  const w = s[4] * TS, h = w * s[3] / s[2], px = Math.round(e.x * TS + X - w / 2), py = Math.round((e.y - e.z) * TS + Y - h);
  ctx.imageSmoothingEnabled = false; ctx.drawImage(FAIMG, s[0], s[1], s[2], s[3], px, py, Math.round(w), Math.round(h));
  const night = nightLevel();
  if (night > .15 && (e.s === 'f_lights' || e.s === 'f_pole' || e.s.startsWith('s_'))) { const g = ctx.createRadialGradient(px + w / 2, py + h * .4, 0, px + w / 2, py + h * .4, w * .7); g.addColorStop(0, `rgba(255,210,130,${night * .55})`); g.addColorStop(1, 'rgba(255,180,80,0)'); ctx.fillStyle = g; ctx.fillRect(px - w * .2, py - h * .3, w * 1.4, h * 1.4); }
}
// 🕹️ game-centre mini-game art (assets/mg.webp + the scrolling road), loaded the first time an arcade panel or game opens
let MGJ = null, MGI = null, MGR = null, mgAsked = false;
function mgLoad() {
  if (mgAsked) return; mgAsked = true;
  fetch('assets/mg.json?v=2').then(r => r.json()).then(j => { const im = new Image(); im.onload = () => { MGJ = j; MGI = im; }; im.src = 'assets/mg.webp?v=2'; }).catch(() => { mgAsked = false; });
  const r = new Image(); r.onload = () => { MGR = r; }; r.src = 'assets/mg_road.webp?v=2';
}
let clawHold = null;
function fairPlay(m) {
  mgLoad();
  const W = 340, H = 400, el = document.createElement('div'); el.id = 'fairG';
  el.innerHTML = `<div class="fgBox"><div class="fgH">${m.icon || '🎪'} ${esc(m.name)} <span id="fgInfo"></span></div><canvas width="${W}" height="${H}"></canvas><div class="fgTip"></div></div>`;
  document.body.appendChild(el);
  const c = el.querySelector('canvas'), g = c.getContext('2d'), info = el.querySelector('#fgInfo'), tip = el.querySelector('.fgTip');
  const t0 = performance.now(); let score = 0, done = false, raf = 0, ptr = { x: W / 2, y: H / 2 }, dropX = 0;
  const finish = () => { if (done) return; done = true; cancelAnimationFrame(raf); setTimeout(() => { send({ t: 'fair', op: 'end', id: m.id, score, x: dropX }); el.remove(); }, 1100); };
  // a mini-game sprite: w = width in canvas px (h keeps the ratio unless given); anchor c = centre, b = bottom, t = top. false until the art has loaded
  const mg = (name, x, y, w, an = 'c', h0) => { const s = MGJ?.sprites?.[name]; if (!s || !MGI) return false; const h = h0 || w * s[3] / s[2]; g.drawImage(MGI, s[0], s[1], s[2], s[3], x - w / 2, an === 'b' ? y - h : an === 't' ? y : y - h / 2, w, h); return true; };
  const spr = (name, cx, by, w, a = 1) => { const s = atlas?.sprites?.[name]; if (!s || !atlasImg) return; const h = w * s[3] / s[2]; g.globalAlpha = a; g.drawImage(atlasImg, s[0], s[1], s[2], s[3], cx - w / 2, by - h, w, h); g.globalAlpha = 1; };
  const txt = (t, x, y, sz = 20, c = '#fff', al = 'left') => { g.fillStyle = c; g.font = `bold ${sz}px sans-serif`; g.textAlign = al; g.fillText(t, x, y); };
  const pos = e => { const r = c.getBoundingClientRect(); return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height }; };
  const COL = ['#ff5a6e', '#ffd23a', '#4fb3ff', '#7ee07a', '#c88cff', '#ff9a3c'];
  let tap = null;
  c.onpointerdown = e => { e.preventDefault(); ptr = pos(e); tap = { ...ptr }; };
  c.onpointermove = e => { ptr = pos(e); };
  // ---- the three games
  const G1 = {
    darts: () => { const balls = []; for (let r = 0; r < 4; r++) for (let q = 0; q < 5; q++) balls.push({ x: 50 + q * 60, y: 70 + r * 62, c: COL[(r * 5 + q) % 6], pop: 0 }); let darts = 6, fx = [];
      tip.textContent = 'กดเพื่อปาลูกดอก — เล็งตอนเป้าอยู่บนลูกโป่ง';
      return tt => {
        g.fillStyle = '#7a5230'; g.fillRect(0, 0, W, H); g.fillStyle = '#9a6a3e'; g.fillRect(14, 30, W - 28, 280);
        for (const b of balls) { if (b.pop) continue; g.fillStyle = b.c; g.beginPath(); g.ellipse(b.x, b.y, 22, 26, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.arc(b.x - 7, b.y - 9, 5, 0, 7); g.fill(); }
        const ax = W / 2 + Math.sin(tt * 1.7) * 130 + Math.sin(tt * 4.3) * 18, ay = 170 + Math.sin(tt * 2.3 + 1) * 110;
        g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.arc(ax, ay, 14, 0, 7); g.moveTo(ax - 22, ay); g.lineTo(ax + 22, ay); g.moveTo(ax, ay - 22); g.lineTo(ax, ay + 22); g.stroke();
        for (const f of fx) { const k = (tt - f.t) * 3; if (k < 1) { g.strokeStyle = `rgba(255,255,255,${1 - k})`; g.beginPath(); g.arc(f.x, f.y, 10 + k * 30, 0, 7); g.stroke(); } }
        g.fillStyle = '#fff'; g.font = 'bold 20px sans-serif'; g.textAlign = 'left'; g.fillText('🎯'.repeat(darts), 16, 350);
        if (tap && darts > 0) { darts--; const hit = balls.find(b => !b.pop && Math.hypot(b.x - ax, b.y - ay) < 26); if (hit) { hit.pop = 1; score++; FX.play('pop', 'cartoon'); } else FX.play('click'); fx.push({ x: ax, y: ay, t: tt }); if (!darts) finish(); }
        info.textContent = `แตก ${score} ลูก`;
      }; },
    ring: () => { let rings = 3, phase = 0, res = []; tip.textContent = 'กดตอนเข็มอยู่ในช่องสีเขียว';
      return tt => {
        g.fillStyle = '#3a2a4e'; g.fillRect(0, 0, W, H); g.fillStyle = '#7a5230'; g.fillRect(20, 200, W - 40, 30);
        for (let i = 0; i < 3; i++) { const x = 80 + i * 90; g.fillStyle = ['#7ee07a', '#4fb3ff', '#ffd23a'][i]; g.fillRect(x - 9, 130, 18, 70); g.fillRect(x - 5, 110, 10, 22); if (res[i] === 1) { g.strokeStyle = '#ff5a6e'; g.lineWidth = 6; g.beginPath(); g.ellipse(x, 176, 22, 8, 0, 0, 7); g.stroke(); } else if (res[i] === 0) { g.fillStyle = '#fff'; g.font = '26px sans-serif'; g.textAlign = 'center'; g.fillText('✗', x, 100); } }
        const lvl = 3 - rings, sp = 2.2 + lvl * 1.3, zw = 0.22 - lvl * .05, zc = .5 + Math.sin(lvl * 2.1) * .2, k = (Math.sin(tt * sp) + 1) / 2;
        g.fillStyle = '#222'; g.fillRect(30, 290, W - 60, 30); g.fillStyle = '#5ed17a'; g.fillRect(30 + (W - 60) * (zc - zw / 2), 290, (W - 60) * zw, 30);
        g.fillStyle = '#fff'; g.fillRect(30 + (W - 60) * k - 3, 280, 6, 50);
        g.font = 'bold 20px sans-serif'; g.textAlign = 'left'; g.fillText('⭕'.repeat(rings), 16, 370);
        if (tap && rings > 0) { const ok = Math.abs(k - zc) < zw / 2; res.push(ok ? 1 : 0); if (ok) { score++; FX.play('coin'); } else FX.play('fail'); rings--; if (!rings) finish(); }
        info.textContent = `ลง ${score} ห่วง`;
      }; },
    fish: () => { const ducks = Array.from({ length: 6 }, (_, i) => ({ a: i, r: 60 + (i % 3) * 40, sp: .5 + (i % 2) * .4, ph: i * 1.1 })); let hookUp = 0;
      tip.textContent = 'ลากเบ็ดไปเหนือเป็ด แล้วกดเพื่อเกี่ยว · 20 วินาที';
      return tt => {
        const left = Math.max(0, 20 - tt); g.fillStyle = '#5aa8e0'; g.fillRect(0, 0, W, H); g.fillStyle = '#8fd0f5'; g.beginPath(); g.ellipse(W / 2, 190, 160, 160, 0, 0, 7); g.fill();
        for (const d of ducks) { const ang = d.ph + tt * d.sp * (d.a % 2 ? 1 : -1); d.x = W / 2 + Math.cos(ang) * d.r; d.y = 190 + Math.sin(ang) * d.r * .8;
          g.fillStyle = '#ffd23a'; g.beginPath(); g.ellipse(d.x, d.y, 18, 13, 0, 0, 7); g.fill(); g.beginPath(); g.arc(d.x + (Math.sin(ang) > 0 ? -12 : 12), d.y - 10, 8, 0, 7); g.fill(); g.fillStyle = '#ff8a3c'; g.fillRect(d.x + (Math.sin(ang) > 0 ? -22 : 18), d.y - 11, 6, 4); }
        g.strokeStyle = '#333'; g.lineWidth = 2; g.beginPath(); g.moveTo(ptr.x, 0); g.lineTo(ptr.x, ptr.y - 8); g.stroke(); g.strokeStyle = '#c0c0c0'; g.lineWidth = 3; g.beginPath(); g.arc(ptr.x, ptr.y, 7, 0, Math.PI); g.stroke();
        if (tap) { const d = ducks.find(q => Math.hypot(q.x - ptr.x, q.y - ptr.y) < 22); if (d) { score++; d.ph += 2 + Math.random() * 2; d.r = 50 + Math.random() * 100; FX.play('coin'); } else FX.play('click'); }
        g.fillStyle = '#fff'; g.font = 'bold 22px sans-serif'; g.textAlign = 'left'; g.fillText(`⏱ ${left.toFixed(1)}`, 14, 380);
        info.textContent = `ได้ ${score} ตัว`; if (!left) finish();
      }; },
    // ---- 🕹️ game centre (art: assets/mg.webp; plain shapes until it has loaded)
    claw: () => { clawHold = null; const toys = m.toys || [], L = 40, R = W - 40, FL = 330; let st = 0, t1 = 0, cx = W / 2, cy = 56, pick = -1, toyY = 0, drop = 0;
      tip.textContent = 'ก้ามคีบเลื่อนไปมา — กดปล่อยตอนอยู่เหนือตุ๊กตา';
      score = -1;
      return tt => {
        g.fillStyle = '#2b2140'; g.fillRect(0, 0, W, H);
        if (!mg('claw_wall', W / 2, FL + 12, W - 20, 'b')) { g.fillStyle = '#cfe9ff'; g.fillRect(16, 30, W - 32, FL - 10); }
        if (!mg('claw_floor', W / 2, FL + 52, W - 20, 'b')) { g.fillStyle = '#f3b6d0'; g.fillRect(16, FL + 10, W - 32, 50); }
        mg('chute', W - 36, FL + 6, 54, 'b');
        g.fillStyle = '#888'; g.fillRect(16, 22, W - 32, 8);
        if (st === 0) { cx = L + (R - L) * (.5 + .5 * Math.sin(tt * 1.7)); info.textContent = `⏱ ${Math.max(0, 15 - tt).toFixed(0)}`; if (tap || tt > 15) { st = 1; t1 = tt; dropX = +((cx - L) / (R - L)).toFixed(3); let best = 1; toys.forEach((q, i) => { const d = Math.abs(q.x - dropX); if (d < best) { best = d; pick = i; } }); if (best > .085) pick = -1; send({ t: 'fair', op: 'grab', id: m.id, x: dropX }); FX.play('click'); } }
        else if (st === 1) { cy = 56 + Math.min(1, (tt - t1) / 1.1) * (FL - 120); if (tt - t1 > 1.3) { st = 2; t1 = tt; } }
        else if (st === 2) { const k = Math.min(1, (tt - t1) / 1.2); cy = FL - 64 - k * (FL - 120); const hold = pick >= 0 && clawHold?.i === pick && !!clawHold.hold;
          if (pick >= 0) { if (hold || k < .45) toyY = FL - cy - 64; else { drop = Math.min(1, drop + .08); toyY = (FL - (56 + (FL - 120) * .55) - 64) * (1 - drop * drop); } }
          if (k >= 1) { st = 3; t1 = tt; if (pick >= 0 && !hold) FX.play('fail'); } }
        else if (st === 3) { const hold = pick >= 0 && clawHold?.i === pick && !!clawHold.hold; if (hold) { cx += (R + 10 - cx) * .08; if (tt - t1 > 1) { score = pick; FX.play('levelup'); info.textContent = '🎉 ได้แล้ว!'; finish(); } } else { if (!done) info.textContent = pick >= 0 ? 'หลุดซะได้!' : 'พลาด!'; finish(); } }
        toys.forEach((q, i) => { const x = L + q.x * (R - L); if (i === pick && st >= 2) spr(q.id, st === 3 && clawHold?.i === pick && clawHold.hold ? cx : x, FL - toyY, q.id === 'py_gold' ? 62 : 50); else spr(q.id, x, FL, q.id === 'py_gold' ? 62 : 50); });
        g.strokeStyle = '#9aa'; g.lineWidth = 3; g.beginPath(); g.moveTo(cx, 26); g.lineTo(cx, cy); g.stroke();
        const open = st <= 1;
        if (!mg(open ? 'claw_open' : 'claw_shut', cx, cy - 6, open ? 64 : 44, 't')) { g.strokeStyle = '#aaa'; g.lineWidth = 5; g.beginPath(); g.moveTo(cx - 12, cy + 10); g.lineTo(cx - 14 - (open ? 10 : 0), cy + 34); g.moveTo(cx + 12, cy + 10); g.lineTo(cx + 14 + (open ? 10 : 0), cy + 34); g.stroke(); }
        txt('🧸 คีบได้ไปเลย!', W / 2, 392, 16, '#ffd6ea', 'center');
      }; },
    hoop: () => { let balls = 6, fly = null, swish = 0; tip.textContent = 'กดตอนเข็มอยู่ในช่องสีเขียว เพื่อชู้ตลงห่วง';
      const HX = W / 2, HY = 128;
      return tt => {
        g.fillStyle = '#1d2a55'; g.fillRect(0, 0, W, H);
        mg('hoop_wall', W / 2, 0, W, 't'); mg('court', W / 2, H, W + 40, 'b') || (g.fillStyle = '#c98a4b', g.fillRect(0, 300, W, 100));
        if (!mg('board', HX, 26, 150, 't')) { g.fillStyle = '#fff'; g.fillRect(HX - 50, 40, 100, 70); g.strokeStyle = '#ff7a2e'; g.lineWidth = 4; g.beginPath(); g.ellipse(HX, 112, 26, 6, 0, 0, 7); g.stroke(); }
        if (tt < swish) mg('net_swish', HX, 96, 64, 't');
        const lvl = 6 - balls, sp = 2.4 + lvl * .5, zw = .24 - lvl * .025, k = (Math.sin(tt * sp) + 1) / 2;
        g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(26, 318, W - 52, 30); g.fillStyle = '#222'; g.fillRect(30, 322, W - 60, 22); g.fillStyle = '#5ed17a'; g.fillRect(30 + (W - 60) * (.5 - zw / 2), 322, (W - 60) * zw, 22); g.fillStyle = '#fff'; g.fillRect(30 + (W - 60) * k - 3, 314, 6, 38);
        if (fly) { const q = Math.min(1, (tt - fly.t) / .75), x = HX + fly.off * q, y = 300 - Math.sin(q * Math.PI * .9) * 230 - q * 70, s = 34 - q * 10;
          if (!mg(q < .3 ? 'ball_blur' : 'ball', x, y, q < .3 ? 52 : s, 'c')) { g.fillStyle = '#f08a24'; g.beginPath(); g.arc(x, y, s / 2, 0, 7); g.fill(); }
          if (q >= 1) { if (fly.ok) swish = tt + .5; fly = null; } }
        else if (balls > 0) mg('ball', HX, 290, 34, 'c');
        g.font = '18px sans-serif'; g.textAlign = 'left'; g.fillText('🏀'.repeat(balls), 14, 388);
        if (tap && balls > 0 && !fly) { const ok = Math.abs(k - .5) < zw / 2; fly = { t: tt, ok, off: ok ? 0 : (k - .5) * 170 }; if (ok) { score++; FX.play('coin'); } else FX.play('fail'); balls--; if (!balls) setTimeout(finish, 900); }
        info.textContent = `ลง ${score} ลูก`;
      }; },
    mole: () => { const holes = Array.from({ length: 9 }, (_, i) => ({ x: 70 + (i % 3) * 100, y: 120 + Math.floor(i / 3) * 95, up: 0, until: 0, t0: 0, gold: 0 })); let next = 0, bonk = null;
      tip.textContent = 'แตะตัวตุ่นที่โผล่ขึ้นมา (ตัวทองได้ 3 แต้ม) · 15 วินาที';
      return tt => {
        const left = Math.max(0, 15 - tt); g.fillStyle = '#4c8a3a'; g.fillRect(0, 0, W, H);
        mg('grass', W / 2, 0, W + 10, 't', H);
        if (tt > next && left > .6) { const h = holes[Math.floor(Math.random() * 9)]; if (!h.up) { h.up = 1; h.t0 = tt; h.gold = Math.random() < .08; h.until = tt + (h.gold ? .55 : .75 + Math.random() * .5); } next = tt + .32 + Math.random() * .33; }
        for (const h of holes) { if (h.up && tt > h.until) h.up = 0;
          const name = !h.up ? 'hole' : h.up === 2 ? 'mole_hit' : h.gold ? 'mole_gold' : tt - h.t0 < .12 ? 'mole_peek' : 'mole_up';
          if (h.up && h.gold && h.up === 1) { mg('hole', h.x, h.y + 26, 80, 'b'); mg('mole_gold', h.x, h.y + 22, 56, 'b'); }
          else if (!mg(name, h.x, h.y + 26, 80, 'b')) { g.fillStyle = '#2b1d12'; g.beginPath(); g.ellipse(h.x, h.y + 18, 34, 11, 0, 0, 7); g.fill(); if (h.up) { g.fillStyle = '#8a5a3a'; g.beginPath(); g.ellipse(h.x, h.y, 24, 28, 0, Math.PI, 0); g.fill(); g.fillRect(h.x - 24, h.y, 48, 18); } } }
        if (tap) { const h = holes.find(q => q.up === 1 && Math.hypot(q.x - tap.x, q.y - tap.y) < 42); bonk = { x: tap.x, y: tap.y, t: tt }; if (h) { h.up = 2; h.until = tt + .3; score += h.gold ? 3 : 1; FX.play(h.gold ? 'coin' : 'pop'); } else FX.play('click'); }
        if (bonk && tt - bonk.t < .18) { g.save(); g.translate(bonk.x + 20, bonk.y - 10); g.rotate(-.5 + (tt - bonk.t) * 4); mg('mallet', 0, 0, 56, 'c'); g.restore(); }
        txt(`⏱ ${left.toFixed(1)}`, 14, 30, 20); info.textContent = `ทุบได้ ${score} แต้ม`; if (!left) finish();
      }; },
    dance: () => { const AR = ['ar_l', 'ar_d', 'ar_u', 'ar_r'], SL = ['sl_l', 'sl_d', 'sl_u', 'sl_r'], lanes = ['⬅️', '⬇️', '⬆️', '➡️'], arrows = [], fx = []; let next = .5; const HY = 320, lw = (W - 40) / 4;
      tip.textContent = 'แตะช่องของลูกศรตอนมันซ้อนกับลูกศรเทา · 20 วินาที';
      return tt => {
        const left = Math.max(0, 20 - tt); g.fillStyle = '#1a1030'; g.fillRect(0, 0, W, H);
        if (!mg('stage', W / 2, 0, W * 1.6, 't')) for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#24183f' : '#2c1d4d'; g.fillRect(20 + i * lw, 0, lw, H); }
        g.fillStyle = 'rgba(10,0,30,.35)'; g.fillRect(0, 0, W, H);
        if (tt > next && left > 1) { arrows.push({ l: Math.floor(Math.random() * 4), t: tt }); next = tt + Math.max(.38, .8 - tt * .02); }
        const sp = 170 + tt * 4;
        for (let i = 0; i < 4; i++) { const x = 20 + i * lw + lw / 2; if (!mg(SL[i], x, HY, 52, 'c')) { g.font = '26px sans-serif'; g.textAlign = 'center'; g.globalAlpha = .45; g.fillText(lanes[i], x, HY + 10); g.globalAlpha = 1; } }
        for (let i = arrows.length - 1; i >= 0; i--) { const a = arrows[i]; a.y = (tt - a.t) * sp; if (a.y > HY + 40) { arrows.splice(i, 1); continue; } const x = 20 + a.l * lw + lw / 2; if (!mg(AR[a.l], x, a.y, 52, 'c')) { g.font = '30px sans-serif'; g.textAlign = 'center'; g.fillText(lanes[a.l], x, a.y + 10); } }
        for (let i = fx.length - 1; i >= 0; i--) { const f = fx[i], k = (tt - f.t) * 3; if (k > 1) { fx.splice(i, 1); continue; } g.globalAlpha = 1 - k; mg('burst', f.x, HY, 70 + k * 40, 'c'); g.globalAlpha = 1; }
        if (tap) { const l = Math.floor((tap.x - 20) / lw), i = arrows.findIndex(a => a.l === l && Math.abs(a.y - HY) < 34); if (i >= 0) { arrows.splice(i, 1); score++; fx.push({ x: 20 + l * lw + lw / 2, t: tt }); FX.play('coin'); } else FX.play('click'); }
        txt(`⏱ ${left.toFixed(1)}`, 14, 30, 18); info.textContent = `${score} ครั้ง`; if (!left) finish();
      }; },
    race: () => { let lane = 1, cars = [], next = .8, crash = 0, road = 0, cx = 0; const lx = l => W / 2 + (l - 1) * 82, CY = 330, CAR = ['car_blue', 'car_yellow', 'car_green', 'car_purple', 'car_taxi'], OB = ['cone', 'oil', 'barrier_s'];
      tip.textContent = 'แตะซ้าย/ขวาของจอเพื่อเปลี่ยนเลน หลบรถ — จะมีช่องว่างให้หลบเสมอ';
      cx = lx(lane);
      // a new car never closes the last open lane: within one car-and-a-half of the top, at least one lane stays free
      const canSpawn = l => { const near = new Set(cars.filter(c => c.y < 130).map(c => c.l)); near.add(l); return near.size < 3; };
      return tt => {
        const sp = crash ? 0 : 4 + Math.min(tt, 40) * .12;
        road = (road + sp) % H;
        if (MGR) { const rh = MGR.height * W / MGR.width; for (let y = road - rh; y < H; y += rh) g.drawImage(MGR, 0, y, W, rh); }
        else { g.fillStyle = '#3a3a3a'; g.fillRect(0, 0, W, H); g.fillStyle = '#5a9a3a'; g.fillRect(0, 0, 40, H); g.fillRect(W - 40, 0, 40, H); g.fillStyle = '#fff'; for (const x of [W / 2 - 41, W / 2 + 41]) for (let y = road % 60 - 60; y < H; y += 60) g.fillRect(x - 3, y, 6, 30); }
        if (!crash) {
          if (tap) { lane = Math.max(0, Math.min(2, lane + (tap.x < W / 2 ? -1 : 1))); FX.play('click'); }
          if (tt > next) {
            const l = Math.floor(Math.random() * 3), ob = Math.random() < .25;
            if (canSpawn(l)) { cars.push({ l, y: -50, s: ob ? OB[Math.floor(Math.random() * 3)] : CAR[Math.floor(Math.random() * 5)], ob }); next = tt + Math.max(.42, 1.05 - tt * .03); }
            else next = tt + .12;
          }
          for (let i = cars.length - 1; i >= 0; i--) { const c = cars[i]; c.y += sp; /* everything moves together, so a gap that opened at the top stays open all the way down */ if (c.y > H + 60) { cars.splice(i, 1); score++; continue; } if (c.l === lane && Math.abs(c.y - CY) < (c.ob ? 40 : 56)) { crash = tt; FX.play('fail'); } }
          if (tt > 40) crash = tt;
        }
        cx += (lx(lane) - cx) * .35;
        for (const c of cars) if (!mg(c.s, lx(c.l), c.y, c.ob ? (c.s === 'oil' ? 56 : 36) : 50, 'c')) { g.fillStyle = '#4fb3ff'; g.fillRect(lx(c.l) - 22, c.y - 34, 44, 68); }
        if (!mg('car_me', cx, CY, 50, 'c')) { g.fillStyle = '#e0473a'; g.fillRect(cx - 22, CY - 34, 44, 68); }
        if (crash) { mg('crash', cx, CY - 20, 90, 'c'); txt('💥 ชน!', W / 2, 200, 40, '#fff', 'center'); finish(); }
        info.textContent = `หลบได้ ${score} คัน`;
      }; },
    hockey: () => { let px = W / 2, py = 120, vx = 2.4, vy = 3.2, lives = 3, ex = W / 2; const PY = 350;
      tip.textContent = 'ลากนิ้วซ้าย-ขวา ใช้ไม้ตีรับลูกพัค · พลาด 3 ครั้งจบ';
      return tt => {
        g.fillStyle = '#1b1b24'; g.fillRect(0, 0, W, H);
        if (!mg('table', W / 2, H / 2, W - 10, 'c', H - 4)) { g.fillStyle = '#e8f4ff'; g.fillRect(0, 0, W, H); g.strokeStyle = '#e0473a'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, H / 2); g.lineTo(W, H / 2); g.stroke(); }
        px += vx; py += vy; if (px < 28 || px > W - 28) { vx = -vx; px = Math.max(28, Math.min(W - 28, px)); } if (py < 40) { vy = Math.abs(vy); FX.play('click'); }
        ex += (Math.max(40, Math.min(W - 40, px)) - ex) * .08;
        const mx = Math.max(40, Math.min(W - 40, ptr.x));
        if (vy > 0 && py > PY - 30 && py < PY + 6 && Math.abs(px - mx) < 42) { vy = -Math.abs(vy) * 1.05; vx += (px - mx) / 12; score++; FX.play('coin'); }
        if (py > H + 20) { lives--; FX.play('fail'); px = W / 2; py = 120; vy = 3.2 + score * .1; vx = (Math.random() - .5) * 5; if (!lives) finish(); }
        if (!mg('mallet_b', ex, 40, 48, 'c')) { g.fillStyle = '#3a6fe0'; g.beginPath(); g.arc(ex, 40, 22, 0, 7); g.fill(); }
        if (!mg('puck', px, py, 28, 'c')) { g.fillStyle = '#222'; g.beginPath(); g.arc(px, py, 13, 0, 7); g.fill(); }
        if (!mg('mallet_r', mx, PY, 52, 'c')) { g.fillStyle = '#e0473a'; g.beginPath(); g.arc(mx, PY, 26, 0, 7); g.fill(); }
        txt('❤️'.repeat(lives), 14, 390, 18); info.textContent = `ตีรับได้ ${score} ครั้ง`;
      }; },
  }[m.k]();
  const loop = () => { if (done) return; G1((performance.now() - t0) / 1000); tap = null; raf = requestAnimationFrame(loop); };
  loop();
}
