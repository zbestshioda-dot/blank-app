'use strict';
// 🕯️ the hooded stranger by the temple hall
// (part of game.js, split out 12 Dec: the server puts this file back at its `//#part stranger.js` line, inside game.js's wrapper)
// 🕯️ the hooded stranger: waits by the temple hall from the newcomer's 2nd day (after the egg cliffhanger) until you talk once
const HOOD_IMG = new Image(); HOOD_IMG.src = 'assets/hooded.webp?v=1';
const HOOD = { x: 191.8, y: 66.8 };   // by the temple gate, where you walk in
const lsGet = k => { try { return localStorage.getItem(k); } catch { return null; } }, lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch { } };
const hoodDay = () => new Date().toDateString();
const hoodOn = () => !!me && !lsGet('lt_hoodMet') && (!!me.nb?.g2 || !!lsGet('lt_hoodDue') && lsGet('lt_hoodDue') !== hoodDay());
function drawHood(X, Y, t) {
  if (!HOOD_IMG.complete || !HOOD_IMG.naturalWidth) return;
  const u = TS, px = HOOD.x * u + X, py = (HOOD.y + .3) * u + Y, h = u * 1.85, w = h * 96 / 112;
  ctx.save(); ctx.imageSmoothingEnabled = false; ctx.globalAlpha = .85 + Math.sin(t / 600) * .1;
  ctx.drawImage(HOOD_IMG, 96, 0, 96, 112, px - w / 2, py - h, w, h); ctx.restore();
  ctx.fillStyle = `rgba(255,200,90,${.18 + Math.sin(t / 260) * .06})`; ctx.beginPath(); ctx.arc(px - w * .22, py - h * .22, u * .45, 0, 7); ctx.fill();   // lantern glow
  sign('❓ ไม่ระบุชื่อ', px, py - h - u * .15, { size: u * .28 });
}
function hoodTalk() {
  lsSet('lt_hoodMet', 1); FX.play('chime');
  const S = x => ({ s: 'hood', nm: '❓ ไม่ระบุชื่อ', pf: '<i class="hoodFace"></i>', x });
  msShow({ side: 1, title: '📖 คนที่รออยู่ที่วัด', lines: [
    { x: 'ตรงทางเข้าวัด มีคนคลุมฮู้ดถือตะเกียงยืนรออยู่ ทั้งที่ฟ้ายังไม่มืด' },
    S('มาจริงด้วย... นึกว่าเธอจะกลัวซะแล้ว'),
    S('ขวดที่เธอตกได้ ฉันเป็นคนโยนลงน้ำเอง'),
    S('ตั๋วสาย 99 ที่นั่ง 13 ในกระเป๋าเธอ... ไม่ได้มีแค่เธอที่ถือมันอยู่'),
    S('คนในเมืองนี้หลายคนถือตั๋วแบบเดียวกัน แต่ไม่มีใครกล้าพูดถึงมัน'),
    S('ถ้าเจอที่ไหนที่รู้สึกเหมือนเคยไป ทั้งที่ไม่เคย... จำไว้ให้ดี มีความลับซ่อนอยู่ 5 ที่'),
    { x: 'ลมพัดวูบเดียว ตะเกียงดับ พอสว่างอีกที เขาหายไปแล้ว เหลือแค่รอยเท้าเปียกน้ำ' },
    { x: '📖 ตามเรื่องต่อได้ที่แถบ "บทที่" เหนือเควสต์วันนี้', sys: 1 }] });
}
function drawShaman(X, Y, t) {
  const s = SHM, u = TS, px = s.x * u + X, py = (s.y + .3) * u + Y, h = u * 1.85, w = h * 96 / 112;
  if (SHM_IMG.complete && SHM_IMG.naturalWidth) {
    const row = [0, 2, 1, 2][s.f], col = s.wait > 0 ? 1 : [0, 1, 2, 1][Math.floor(s.walk) % 4];
    ctx.save(); ctx.translate(px, py); if (s.f === 3) ctx.scale(-1, 1);
    ctx.imageSmoothingEnabled = false; if (!TOUCH_UI && !ECO && !FX_LOW) { ctx.shadowColor = `rgba(200,20,30,${.55 + Math.sin(t / 350) * .2})`; ctx.shadowBlur = u * .35; }   // faint smoky red aura round his outline
    ctx.drawImage(SHM_IMG, col * 96, row * 112, 96, 112, -w / 2, -h, w, h); ctx.shadowBlur = u * .12; ctx.drawImage(SHM_IMG, col * 96, row * 112, 96, 112, -w / 2, -h, w, h); ctx.restore();
    for (let k = 0; k < 4; k++) { const ph = (t / 2600 + k / 4) % 1; ctx.globalAlpha = (1 - ph) * .22; ctx.fillStyle = '#8a1420'; ctx.beginPath(); ctx.arc(px + Math.sin(t / 700 + k * 1.7) * w * .35, py - h * (.15 + ph * .8), u * (.12 + ph * .18), 0, 7); ctx.fill(); } ctx.globalAlpha = 1;   // drifting smoke
    const nm = 'หมอผีสายดำ', fs = Math.max(10, Math.round(u * .28)); ctx.font = `bold ${fs}px 'Kodchasan','Noto Sans Thai',sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const nw = textW(nm) + 14, ny = py - h - fs * .2; ctx.fillStyle = 'rgba(30,6,10,.82)'; ctx.beginPath(); ctx.roundRect(px - nw / 2, ny - fs * .75, nw, fs * 1.5, fs * .75); ctx.fill();
    if (!TOUCH_UI && !ECO && !FX_LOW) { ctx.shadowColor = '#ff2a3a'; ctx.shadowBlur = 8; } ctx.fillStyle = '#ff4a55'; ctx.fillText(nm, px, ny + 1); ctx.shadowBlur = 0;
    ctx.globalAlpha = .35 + Math.sin(t / 300) * .15; ctx.fillStyle = '#7a1e2a'; ctx.beginPath(); ctx.arc(px + Math.sin(t / 500) * u * .5, py - h * .55 + Math.cos(t / 400) * u * .3, u * .07, 0, 7); ctx.fill(); ctx.globalAlpha = 1;   // a dark wisp circling him
  }
  if (s.say && performance.now() / 1000 < s.st) chatOnly({ bubble: s.say, bt: performance.now() + 1 }, px, py - h - u * .55, t);
}
const NO_PIGEONS = true;   // 🕊️ pigeons in the square and the temple switched off (user asked, 17 Dec)
//   temple pigeons, town-square pigeons, town cats and dogs
function crowdEnts(A, ents, vis) {
  const L = CROWD[A.id] || crowdMake(A), now0 = performance.now(), dt = Math.min(.1, (now0 - (CROWD['t' + A.id] || now0)) / 1000); CROWD['t' + A.id] = now0;
  for (const m of L) {
    if (m.crowd && !m.seller) continue;   // 👽 the nameless alien walkers were removed (user, 14 Dec); the park's balloon seller stays
    if (m.path) {
      if (m.wait > 0) m.wait -= dt;
      else { const [tx, ty] = m.path[m.i], dx = tx - m.x, dy = ty - m.y, d = Math.hypot(dx, dy);
        if (d < .05) { m.i = (m.i + 1) % m.path.length; if (Math.random() < .3) m.wait = 1.5 + Math.random() * 4; }
        else { const st = Math.min(d, m.sp * dt); m.x += dx / d * st; m.y += dy / d * st; m.f = Math.round((Math.atan2(dy, dx) + Math.PI) / (Math.PI / 4)) % 8; } }
      m.rx += (m.x - m.rx) * .3; m.ry += (m.y - m.ry) * .3;
    }
    if (!vis(m.rx, m.ry, 3)) continue;
    if (A.id === 'town' && m.n % 3 && (hourNow() >= 22 || hourNow() < 5)) continue;   // the late-night streets are quieter
    ents.push([m.ry + .3, 4, m]);
    if (m.balloon || m.seller) ents.push([m.ry + .31, 14, { fx: 'balloon', m }]);
  }
  if (A.id === 'park') { const Y0 = A.y - 52; ents.push([Y0 + 62.1, 14, { fx: 'bunting', y: Y0 + 62.1 }], [Y0 + 65, 14, { fx: 'bunting', y: Y0 + 65 }], [Y0 + 74.1, 14, { fx: 'bunting', y: Y0 + 74.1 }], [1e5, 14, { fx: 'bubbles', x: A.x + 7, y: Y0 + 60.6 }]); }
  if (A.id === 'temple' && hoodOn() && vis(HOOD.x, HOOD.y, 3)) ents.push([HOOD.y + .3, 14, { fx: 'hood' }]);   // 🕯️
  if (A.id === 'town') {   // town critters: pigeons in the square, cats and dogs on the pavements
    for (const c of TWNC) {
      if (c.wait > 0) c.wait -= dt; else { const dx = c.tx - c.x, dy = c.ty - c.y, d = Math.hypot(dx, dy); if (d < .1) { c.wait = 2 + Math.random() * 6; c.tx = c.x + (Math.random() - .5) * 8; c.ty = c.home; c.tx = clamp(c.tx, 8, 90); } else { const st = Math.min(d, (c.e === '🐈' ? .9 : 1.3) * dt); c.x += dx / d * st; c.y += dy / d * st; c.dir = dx < 0 ? -1 : 1; } }
      if (vis(c.x, c.y, 2)) ents.push([c.y + .2, 14, { fx: 'critter', c }]);
    }
    shamanStep(dt); if (vis(SHM.x, SHM.y, 3)) ents.push([SHM.y + .3, 14, { fx: 'shaman' }]);
    lottoStep(dt); if (vis(LTS.x, LTS.y, 3)) ents.push([LTS.y + .3, 14, { fx: 'lotto' }]);
  }
  for (const g of GHOSTS) if (g.area === A.id && vis(g.x, g.y, 2)) ents.push([g.y + .3, 14, { fx: 'ghostw', g }]);
  spiritBtn();
  if (NO_PIGEONS) { } else if (A.id === 'temple' || A.id === 'town') { const me0 = P.get(myId), PIG = A.id === 'temple' ? WATB : TWNB;
    for (const b of PIG) {   // pigeons peck about the courtyard and take off when someone walks up
      const near = me0 && Math.hypot(me0.rx - b.x, me0.ry - b.y) < 1.8 || L.some(m => Math.hypot(m.rx - b.x, m.ry - b.y) < .9);
      if (near && !b.fly) { b.fly = 1; b.vx = (Math.random() - .5) * 6; b.vy = -2 - Math.random() * 2; FX.play('pop'); }
      if (b.fly === 1) { b.x += b.vx * dt; b.y += b.vy * dt * .4; b.z += 3.2 * dt; if (b.z > 4) { b.fly = 2; b.back = now0 + 6000 + Math.random() * 6000; } }
      else if (b.fly === 2) { if (now0 > b.back) { b.fly = 3; b.x = b.hx + (Math.random() - .5) * 6; b.y = b.hy - 3; } }
      else if (b.fly === 3) { b.x += (b.hx - b.x) * dt * 1.2; b.y += (b.hy - b.y) * dt * 1.2; b.z = Math.max(0, b.z - 2.2 * dt); if (b.z <= 0 && Math.hypot(b.x - b.hx, b.y - b.hy) < .3) b.fly = 0; }
      if (b.fly !== 2 && vis(b.x, b.y, 2)) ents.push([b.y + .1, 14, { fx: 'pigeon', b }]);
    }
    if (A.id === 'temple') ents.push([1e5, 14, { fx: 'butterflies' }]);
  }
}
function drawCrowdFx(e, X, Y, t) {
  const u = TS, T = t / 1000;
  if (e.fx === 'balloon') {   // a balloon on a string (the seller holds a whole bunch)
    const m = e.m, hx = m.rx * u + X + u * .22 * (m.small || 1), hy = (m.ry + .32) * u + Y - u * .78 * (m.small || 1);
    const list = m.seller ? BALLOON.map((c, i) => [c, (i - 2.5) * .26, 1.5 + (i % 2) * .3]) : [[m.balloon, .05, 1.25]];
    for (const [col, ox, hgt] of list) {
      const bx = hx + ox * u + Math.sin(T * 1.6 + ox * 5 + m.rx) * u * .08, by = hy - hgt * u;
      ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(hx, hy); ctx.quadraticCurveTo((hx + bx) / 2 + u * .06, (hy + by) / 2, bx, by + u * .22); ctx.stroke();
      ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(bx, by, u * .2, u * .25, 0, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.ellipse(bx - u * .07, by - u * .09, u * .05, u * .08, -.5, 0, 7); ctx.fill();
      ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(bx - u * .04, by + u * .27); ctx.lineTo(bx + u * .04, by + u * .27); ctx.lineTo(bx, by + u * .22); ctx.fill();
    }
  } else if (e.fx === 'bunting') {   // festival flags strung along the main walk, little bulbs glowing at night
    const A = AREA.park, y = e.y, h0 = 2.3, dark = Math.max(0, Math.min(1, (Math.abs(hourNow() - 12.5) - 5.2) / 1.2));
    for (let x0 = A.x + 2; x0 < A.x + A.w - 3; x0 += 6) {
      const x1 = x0 + 6, P = k => [(x0 + (x1 - x0) * k) * u + X, (y - h0 + Math.sin(k * Math.PI) * .55) * u + Y];
      ctx.fillStyle = '#7a5a3a'; ctx.fillRect(x0 * u + X - u * .05, (y - h0) * u + Y, u * .1, h0 * u);
      ctx.strokeStyle = 'rgba(60,40,30,.8)'; ctx.lineWidth = 1.2; ctx.beginPath(); for (let k = 0; k <= 1.001; k += .1) { const [px, py] = P(k); k ? ctx.lineTo(px, py) : ctx.moveTo(px, py); } ctx.stroke();
      for (let k = .06, i = 0; k < 1; k += .11, i++) { const [px, py] = P(k), fl = Math.sin(T * 3 + k * 9 + x0) * u * .04;
        ctx.fillStyle = BALLOON[(i + x0) % BALLOON.length]; ctx.beginPath(); ctx.moveTo(px - u * .13, py); ctx.lineTo(px + u * .13, py); ctx.lineTo(px + fl, py + u * .32); ctx.fill();
        if (dark > 0) { ctx.fillStyle = `rgba(255,236,150,${.9 * dark})`; ctx.beginPath(); ctx.arc(px + u * .2, py + u * .02, u * .05, 0, 7); ctx.fill(); ctx.fillStyle = `rgba(255,220,120,${.18 * dark})`; ctx.beginPath(); ctx.arc(px + u * .2, py, u * .22, 0, 7); ctx.fill(); } }
    }
  } else if (e.fx === 'bubbles') {   // a bubble machine by the carousel
    for (let k = 0; k < 9; k++) { const ph = (T * .18 + k / 9) % 1, x = e.x + Math.sin(T * .8 + k * 2.1) * 1.4 + ph * 2.2, y = e.y - ph * 4.5, r = u * (.08 + (k % 3) * .04);
      ctx.globalAlpha = Math.min(1, (1 - ph) * 2.5) * .8; ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(x * u + X, y * u + Y, r, 0, 7); ctx.stroke();
      ctx.fillStyle = `hsla(${(k * 40 + T * 60) % 360},90%,75%,.25)`; ctx.fill(); ctx.globalAlpha = 1; }
  } else if (e.fx === 'critter') {   // a cat or dog trotting along the pavement
    const c = e.c, px = c.x * u + X, py = c.y * u + Y, moving = c.wait <= 0, bob = moving ? Math.abs(Math.sin(T * 9 + c.ph)) * u * .06 : Math.sin(T * 1.6 + c.ph) * u * .012;
    ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.ellipse(px, py, u * .2, u * .06, 0, 0, 7); ctx.fill();
    ctx.save(); ctx.translate(px, py - bob); ctx.scale(-c.dir, 1); ctx.font = `${Math.round(u * .5)}px 'Apple Color Emoji','Noto Color Emoji',serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom'; ctx.fillText(c.e, 0, u * .06); ctx.restore();
  } else if (e.fx === 'pigeon') {
    const b = e.b, px = b.x * u + X, py = b.y * u + Y, flying = b.fly === 1 || b.fly === 3, z = b.z * u;
    ctx.save(); ctx.translate(px, py); ctx.scale(1.8, 1.8); ctx.translate(-px, -py);
    if (!flying || b.z < .3) { ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.ellipse(px, py, u * .14, u * .05, 0, 0, 7); ctx.fill(); }
    const peck = !flying && Math.sin(T * 3 + b.ph) > .6 ? u * .05 : 0, wing = flying ? Math.sin(T * 30 + b.ph) * u * .14 : 0;
    ctx.fillStyle = '#8d93a0'; ctx.beginPath(); ctx.ellipse(px, py - u * .1 - z, u * .13, u * .08, 0, 0, 7); ctx.fill();
    if (flying) { ctx.fillStyle = '#a7adb9'; ctx.beginPath(); ctx.moveTo(px - u * .02, py - u * .12 - z); ctx.lineTo(px - u * .2, py - u * .16 - z - wing); ctx.lineTo(px + u * .05, py - u * .1 - z); ctx.fill(); ctx.beginPath(); ctx.moveTo(px + u * .02, py - u * .12 - z); ctx.lineTo(px + u * .2, py - u * .16 - z + wing); ctx.lineTo(px - u * .05, py - u * .1 - z); ctx.fill(); }
    ctx.fillStyle = '#6f7685'; ctx.beginPath(); ctx.arc(px + u * .1, py - u * .17 - z + peck, u * .055, 0, 7); ctx.fill();
    ctx.fillStyle = '#e8a33a'; ctx.fillRect(px + u * .14, py - u * .17 - z + peck, u * .04, u * .02); ctx.restore();
  } else if (e.fx === 'butterflies') {
    const A = AREA.temple;
    for (let k = 0; k < 5; k++) { const cx = A.x + [17.5, 26.5, 3, 11, 38][k], cy = A.y + [12, 12, 14.5, 14.5, 19.5][k], x = cx + Math.sin(T * .7 + k * 3) * 1.2, y = cy - 1 + Math.sin(T * 1.1 + k) * .5, fl = Math.abs(Math.sin(T * 14 + k)) * u * .1;
      const px = x * u + X, py = y * u + Y; ctx.fillStyle = ['#ffd23a', '#ff8ec3', '#ffffff', '#8fd3ff', '#ffb347'][k];
      ctx.beginPath(); ctx.ellipse(px - fl * .6, py, fl, u * .07, -.4, 0, 7); ctx.fill(); ctx.beginPath(); ctx.ellipse(px + fl * .6, py, fl, u * .07, .4, 0, 7); ctx.fill(); }
  }
}
