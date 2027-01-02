'use strict';
/* 👮 the two drills of the police station.
   🔍 jgSpot: two camera pictures of the same street; between them one passer-by has put on a mask, picked up a bag, changed clothes, turned away… tap them (either picture), 8 pictures, a mugshot each.
   🎯 jgShoot: the practice street: cardboard crooks (mask) and townsfolk pop up in doorways, on the balcony and on rails; six rounds in the gun, then load again; the head and the middle of a target count double.
   Score, pay and time check stay on the server (JOBGAMES, jobGame). (part of game.js: `//#part policegames.js`) Look = public/css/policegames.css */
const SPO_BG = [['beggar_bg', 150, 118], ['templeboy_bg', 40, 88], ['rancher_bg', 130, 100], ['undertaker_bg', 180, 78]];   // picture, top of the cut (of 900), first row of feet (240 high)
const SPO_WHY = { mask: 'ใส่หน้ากากมา', bag: 'มีถุงของกลาง', who: 'เปลี่ยนเป็นคนอื่น', back: 'หันหลังหนี', shirt: 'เปลี่ยนเสื้อหนี', hair: 'ย้อมผมหนี', hs: 'เปลี่ยนทรงผม' };
const SPO_N = [6, 7, 8, 8, 9, 10, 10, 10], SPO_HAIR = { black: 'ginger', brown: 'silver', ginger: 'black', silver: 'black' }, SPO_HS = { f: ['f_bob', 'pony', 'f_bun', 'wavy', 'odango'], m: ['m_spiky', 'swept', 'm_wild', 'topknot', 'afro'] };
function spoPlan(r) {   // which trick in which picture: the easy ones first
  const mix = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  return [...mix(['mask', 'bag']), ...mix(['who', 'back', 'shirt']), ...mix(['hair', 'hs', 'who'])];
}
function spoMake(r, n, kind) {   // n people, one of them the thief; what the second picture shows of the thief
  const hair = Object.keys(SPO_HAIR), one = () => { const g = r() < .5 ? 'f' : 'm'; return { g, of: '', lk: { hair: hair[Math.floor(r() * 4)], hs: SPO_HS[g][Math.floor(r() * 5)], shirt: SHIRT_IDS[Math.floor(r() * SHIRT_IDS.length)], pants: ['gray', '#3a4a6b', '#5b4636'][Math.floor(r() * 3)], skin: ['fair', 'warm', 'light', 'brown'][Math.floor(r() * 4)], face: 'f' + Math.floor(r() * 12) } }; };
  const a = Math.ceil(n / 2), L = Array.from({ length: n }, (_, i) => { const up = i < a, k = up ? i : i - a, m = up ? a : n - a; return { p: one(), up, x: 400 * (k + .5 + (n % 2 ? 0 : up ? -.2 : .2)) / m + (r() - .5) * 8, v: r() < .84 ? 'front' : 'side', l: r() < .5 }; });
  const at = Math.floor(r() * n), t = L[at], d = { ...t, p: { ...t.p, lk: { ...t.p.lk } } }, HS = SPO_HS[t.p.g];
  t.v = d.v = 'front';
  if (kind === 'mask') d.mask = 1; if (kind === 'bag') d.bag = 1; if (kind === 'back') d.v = 'back';
  if (kind === 'hair' || kind === 'who') d.p.lk.hair = SPO_HAIR[t.p.lk.hair];
  if (kind === 'hs' || kind === 'who') d.p.lk.hs = HS[(HS.indexOf(t.p.lk.hs) + 2) % 5];
  if (kind === 'shirt' || kind === 'who') d.p.lk.shirt = SHIRT_IDS[(SHIRT_IDS.indexOf(t.p.lk.shirt) + 1 + Math.floor(r() * (SHIRT_IDS.length - 1))) % SHIRT_IDS.length];
  return { L, at, R: L.map((o, i) => i === at ? d : o), kind };
}
const SPO_H = 86;   // how tall a person stands in the 400 x 240 picture
function spoFig(x, o, X, Y, H) {
  x.fillStyle = '#0003'; x.beginPath(); x.ellipse(X, Y, H * .2, H * .05, 0, 0, 7); x.fill();
  if (chImg) drawCharTo(x, o.p, X, Y, H / CH_REF, o.v, 0, o.l);
  if (o.mask) sftDraw(x, 'mask', X, Y - H * .385, H * .36); if (o.bag) sftDraw(x, 'loot', X + H * .27, Y + 1, H * .3);
}
function jgSpot(g) {
  const plan = spoPlan(g.r), caught = []; g.round = 0; g.hint = 2; let S = null, B0 = null, lock = 0, bad = null, spot = 0;
  $('#mgBody').innerHTML = jgHead(g, ' · ภาพ <b id="spoN">1</b>/8') + `<div class="spo"><div class="spoP"><canvas width="800" height="480"></canvas><em>กล้องตัวที่ 1</em></div><div class="spoP"><canvas width="800" height="480"></canvas><em class="now">อีก 3 นาทีต่อมา</em><strong></strong></div></div>
    <div class="spoB"><div class="spoW">${'<canvas width="60" height="66"></canvas>'.repeat(8)}</div><button class="spoH">${sftPic('lens', 1.7)}<span>ใบ้ 2</span></button></div><div class="sub">แตะคนที่ไม่เหมือนเดิม · แตะผิด -4 วิ</div>`;
  const cs = [...$('#mgBody').querySelectorAll('.spoP canvas')], tag = $('#mgBody .spoP strong'), hb = $('#mgBody .spoH');
  const feet = o => o.up ? B0[2] + 24 : 230;
  const next = () => {
    if (JG.cur !== g) return; lock = 0; bad = null; spot = 0; tag.className = '';
    if (g.round >= 8) { g.endWhy = 'จับโจรได้ครบทุกภาพ!'; return jgFinish(g); }
    S = spoMake(g.r, SPO_N[g.round], plan[g.round]); B0 = SPO_BG[Math.floor(g.round / 2)]; sftImg(B0[0]); g.shown = performance.now(); const n = $('#spoN'); if (n) n.textContent = g.round + 1;
  };
  const draw = () => {
    if (JG.cur !== g || !S) return; const T = performance.now(), im = sftImg(B0[0]);
    cs.forEach((c, k) => {
      const x = c.getContext('2d'); x.setTransform(2, 0, 0, 2, 0, 0); x.imageSmoothingQuality = 'high'; x.fillStyle = '#cdbb95'; x.fillRect(0, 0, 400, 240); if (im.naturalWidth) x.drawImage(im, 0, B0[1], 1200, 720, 0, 0, 400, 240);
      const L = k ? S.R : S.L; L.forEach((o, i) => { const j = bad && bad[0] === i && T - bad[1] < 500 ? Math.sin((T - bad[1]) / 28) * 4 : 0; spoFig(x, o, o.x + j, feet(o) + Math.sin(T / 460 + i * 1.7) * .7, SPO_H); if (j) { x.fillStyle = '#fffdf7'; x.beginPath(); x.roundRect(clamp(o.x - 34, 2, 330), feet(o) - SPO_H - 9, 68, 19, 9); x.fill(); x.fillStyle = '#a52f22'; x.font = '700 12px Kodchasan,sans-serif'; x.textAlign = 'center'; x.fillText(tr('ไม่ใช่ผม!'), clamp(o.x, 36, 364), feet(o) - SPO_H + 5); } });
      const o = L[S.at];
      if (T < spot && !lock) { x.save(); x.fillStyle = '#0a1024b8'; x.beginPath(); x.rect(0, 0, 400, 240); x.moveTo(clamp(o.x + S.off, 66, 334) + 74, feet(o) - 44); x.arc(clamp(o.x + S.off, 66, 334), feet(o) - 44, 74, 0, 7, true); x.fill('evenodd'); x.restore(); }
      if (lock) { const u = Math.min(1, (T - lock) / 180); x.strokeStyle = '#e23b2b'; x.lineWidth = 4.5; x.beginPath(); x.arc(o.x, feet(o) - 40, 46 + (1 - u) * 40, 0, 7); x.stroke(); }
    });
  };
  const mug = (c, o) => { const x = c.getContext('2d'); x.fillStyle = '#d9cbb0'; x.fillRect(0, 0, 60, 66); x.strokeStyle = '#a8977744'; for (let y = 10; y < 66; y += 11) { x.beginPath(); x.moveTo(0, y); x.lineTo(60, y); x.stroke(); } spoFig(x, { ...o, v: 'front', bag: 0 }, 30, 108, 100); };
  const tap = (k, e) => {
    if (JG.cur !== g || lock || !S) return; const c = cs[k], r = c.getBoundingClientRect(), px = (e.clientX - r.left) * 400 / r.width, py = (e.clientY - r.top) * 240 / r.height;
    const L = k ? S.R : S.L, hit = L.map((o, i) => [i, Math.abs(px - o.x) / 30, (py - feet(o) + SPO_H * .45) / 52]).filter(h => h[1] < 1 && Math.abs(h[2]) < 1).sort((a, b) => a[1] + Math.abs(a[2]) - b[1] - Math.abs(b[2]))[0]; if (!hit) return;
    if (hit[0] !== S.at) { bad = [hit[0], performance.now()]; g.end -= 4000; FX.play('fail'); if (navigator.vibrate) navigator.vibrate(40); return; }
    lock = performance.now(); const q = lock - g.shown < 4000; g.end += q ? 3000 : 1000; caught.push(S.R[S.at]); mug($('#mgBody').querySelectorAll('.spoW canvas')[g.round], S.R[S.at]); $('#mgBody').querySelectorAll('.spoW canvas')[g.round].className = 'on';
    tag.textContent = tr(SPO_WHY[S.kind]) + (q ? ` · ${tr('จับไว +2 วิ')}` : ''); tag.className = 'on'; g.score++; g.round++; jgScore(g); FX.play('ding'); setTimeout(next, 1000);
  };
  cs.forEach((c, k) => c.addEventListener('pointerdown', e => { e.preventDefault(); tap(k, e); }));
  hb.onclick = () => { if (JG.cur !== g || lock || g.hint < 1 || performance.now() < spot) return; g.hint--; S.off = (g.r() - .5) * 70; spot = performance.now() + 2600; g.end -= 2000; FX.play('chime'); hb.querySelector('span').textContent = `${tr('ใบ้')} ${g.hint}`; hb.disabled = !g.hint; };
  const iv = setInterval(draw, 70); g.off = () => clearInterval(iv);
  g.at = () => S && [S.R[S.at].x, feet(S.R[S.at]) - 40];   // 🧪 for tools
  g.wall = el => { if (!caught.length) return; const d = document.createElement('div'); d.className = 'spoW big'; d.innerHTML = caught.map(() => '<canvas width="60" height="66" class="on"></canvas>').join(''); el.prepend(d); d.querySelectorAll('canvas').forEach((c, i) => mug(c, caught[i])); };
  jgClock(g, 48); sftLoad('police').then(() => { if (JG.cur !== g) return; hb.querySelector('.sftP').outerHTML = sftPic('lens', 1.7); draw(); }); next(); draw();
}

// where a cardboard figure can pop up on the street picture (400 x 300): x range, feet, height, what stands in front of it [x, y, w, h of the picture drawn again]
const SHO_AT = [{ x: [74, 118], y: 149, h: 66 }, { x: [180, 222], y: 149, h: 66 }, { x: [288, 330], y: 149, h: 66 }, { x: [172, 228], y: 46, h: 62, over: [146, 20, 110, 32] }, { x: [60, 340], y: 296, h: 128, big: 1 }];
function jgShoot(g) {
  $('#mgBody').innerHTML = jgHead(g, ' <em id="shoC"></em>') + `<div class="sho"><canvas width="800" height="600"></canvas><strong></strong></div><div class="shoB"><div class="shoM">${'<i></i>'.repeat(6)}</div><button class="shoR">บรรจุกระสุน</button></div><div class="sub">ยิงโจรใส่หน้ากาก +1 · โดนหัวหรือกลางเป้า +2 · ดาวทอง +3 · โดนชาวบ้าน -2</div>`;
  const c = $('#mgBody .sho canvas'), x = c.getContext('2d'), say = $('#mgBody .sho strong'), T = [], fx = [], holes = [], mag = [...$('#mgBody').querySelectorAll('.shoM i')], rb = $('#mgBody .shoR'); let ammo = 6, load = 0, spawn = .5, last = performance.now(), wave = -1, shake = 0, combo = 0;
  const ammoUi = () => { mag.forEach((e, i) => e.classList.toggle('no', i >= ammo)); rb.classList.toggle('go', ammo < 1 || !!load); rb.classList.toggle('rl', !!load); };
  const reload = () => { if (load || ammo > 5) return; load = performance.now() + 750; FX.play('click'); ammoUi(); };
  const pop = (a, b, t, col) => fx.push([a, clamp(b, 26, 290), t, col, performance.now()]);
  const wave0 = n => { wave = n; say.textContent = tr(['โจรอยู่ในตึก', 'เป้าเลื่อนมาแล้ว', 'บุกมาทุกทาง!'][n]); say.className = ''; void say.offsetWidth; say.className = 'on'; FX.play(n ? 'chime' : 'work'); };
  const spawnOne = now => {
    const r = g.r, q = r(), el = (now - g.t0) / 1000, life = Math.max(.62, 1 - el / 75);
    if (q < .07) return T.push({ k: 'star', x: 50 + r() * 300, y: 175 + r() * 40, r: 17, born: now, life: 950, vx: 0 });
    if (wave > 0 && q < .4) { const d = r() < .5 ? 1 : -1; return T.push({ k: 'ring', x: d > 0 ? -24 : 424, y: 178 + Math.floor(r() * 2) * 48, r: 23, born: now, life: 4200, vx: d * (105 + r() * 50 + el * 1.5) }); }
    const free = SHO_AT.filter((s, i) => (i < 4 || wave > 1) && !T.some(t => t.s === s)); if (!free.length) return;
    const s = free[Math.floor(r() * free.length)], civ = r() < .27, P = spoMake(r, 2, 'mask').L[0].p; if (civ && r() < .5) P.lk.skin = 'warm';
    T.push({ k: civ ? 'civ' : 'bad', s, p: P, x: s.x[0] + r() * (s.x[1] - s.x[0]), y: s.y, h: s.h, born: now, life: (1250 + r() * 650) * life });
  };
  const hit = e => {
    if (JG.cur !== g) return; e.preventDefault(); const r = c.getBoundingClientRect(), px = (e.clientX - r.left) * 400 / r.width, py = (e.clientY - r.top) * 300 / r.height, now = performance.now();
    if (load) return; if (ammo < 1) return reload(); ammo--; ammoUi(); FX.play('chop'); shake = now; fx.push([px, py, '', '#fff3b0', now]);
    let got = null; for (let i = T.length - 1; i >= 0 && !got; i--) { const t = T[i]; if (t.dead) continue; if (t.s ? Math.abs(px - t.x) < t.h * .3 && py < t.y && py > t.y - t.h * .98 : Math.hypot(px - t.x, py - t.y) < t.r + 5) got = t; }
    if (!got) { combo = 0; holes.push([px, py, now]); if (holes.length > 14) holes.shift(); }
    else {
      got.dead = now; const mid = got.s ? py < got.y - got.h * .5 : Math.hypot(px - got.x, py - got.y) < 10;
      if (got.k === 'civ') { combo = 0; g.score = Math.max(0, g.score - 2); FX.play('fail'); pop(got.x, got.y - got.h, tr('ชาวบ้าน! -2'), '#ff6a55'); if (navigator.vibrate) navigator.vibrate(60); }
      else { const n = got.k === 'star' ? 3 : mid ? 2 : 1; g.score += n; combo++; FX.play(n > 1 ? 'coin' : 'ding'); pop(px, py - 14, n === 2 ? `${tr('แม่น!')} +2` : `+${n}`, n > 1 ? '#ffd94a' : '#fff'); if (combo % 5 === 0) { g.score++; ammo = 6; ammoUi(); pop(200, 120, `${combo} ${tr('นัดติด +1 กระสุนเต็ม')}`, '#9be36a'); FX.play('chime'); } }
      jgScore(g);
    }
    const q = $('#shoC'); if (q) q.textContent = combo > 1 ? `x${combo}` : ''; if (ammo < 1) reload();
  };
  const board = (t, now) => {
    const age = now - t.born, u = Math.min(1, age / 130, (t.life - age) / 130), d = t.dead ? Math.min(1, (now - t.dead) / 260) : 0; if (u <= 0) return;
    x.save(); if (t.s?.over) { x.beginPath(); x.rect(140, 0, 122, 60); x.clip(); }
    if (t.s) {   // painted on a board that swings up from the ground, and falls flat when hit
      x.translate(t.x, t.y); x.scale(1, Math.max(.03, u * (1 - d))); const w = t.h * .56, h = t.h;
      x.fillStyle = '#7a4d26'; x.beginPath(); x.roundRect(-w / 2 - 2, -h - 1, w + 4, h + 1, w * .32); x.fill(); x.fillStyle = '#fff6df'; x.beginPath(); x.roundRect(-w / 2, -h + 1, w, h - 1, w * .3); x.fill();
      if (chImg) drawCharTo(x, t.p, 0, -2, h * 1.02 / CH_REF, 'front', 0); if (t.k === 'bad') { sftDraw(x, 'mask', 0, -2 - h * .39, h * .37); sftDraw(x, 'loot', h * .2, -1, h * .25); }
    } else { x.translate(t.x, t.y); x.scale(1 - d, 1); if (t.k === 'ring') { x.fillStyle = '#7a4d26'; x.fillRect(-2.5, 10, 5, 26); } else { x.scale(u, u); x.rotate(Math.sin(now / 180) * .18); }
      if (t.k === 'star') { sftDraw(x, 'star', 0, t.r, t.r * 2); } else for (const [q, col] of [[1, '#fffaf0'], [.78, '#d8402f'], [.52, '#fffaf0'], [.28, '#d8402f']]) { x.fillStyle = col; x.beginPath(); x.arc(0, 0, t.r * q, 0, 7); x.fill(); } }
    x.restore(); if (t.s?.over) { const im = sftImg('beggar_bg'), o = t.s.over; if (im.naturalWidth) x.drawImage(im, o[0] * 3, o[1] * 3, o[2] * 3, o[3] * 3, ...o); }
  };
  const loop = now => {
    if (JG.cur !== g) return; const dt = Math.min(.05, (now - last) / 1000), el = (now - g.t0) / 1000; last = now; spawn -= dt; const w = Math.min(2, Math.floor(el / 10)); if (w !== wave) wave0(w);
    if (load && now > load) { load = 0; ammo = 6; FX.play('pop'); ammoUi(); }
    if (spawn <= 0) { spawn = [.5, .42, .36][wave] + g.r() * .3; spawnOne(now); }
    const im = sftImg('beggar_bg'), k = now - shake < 90 ? Math.sin(now) * 1.6 : 0; x.setTransform(2, 0, 0, 2, k * 2, 0); x.imageSmoothingQuality = 'high'; x.fillStyle = '#c9b48c'; x.fillRect(-4, 0, 408, 300); if (im.naturalWidth) x.drawImage(im, 0, 0, 1200, 900, -2, 0, 404, 300);
    if (wave > 0) { x.fillStyle = '#6b4726'; x.fillRect(-4, 213, 408, 3); x.fillRect(-4, 261, 408, 3); }
    for (const [a, b, t] of holes) if (now - t < 2500) { x.fillStyle = '#2b1c10'; x.beginPath(); x.arc(a, b, 2.6, 0, 7); x.fill(); x.strokeStyle = '#fff6'; x.lineWidth = .8; x.stroke(); }
    for (let i = T.length - 1; i >= 0; i--) { const t = T[i]; t.x += (t.vx || 0) * dt * (t.dead ? 0 : 1); if (now - t.born > t.life || t.dead && now - t.dead > 260 || t.vx && (t.x < -40 || t.x > 440)) T.splice(i, 1); }
    T.sort((a, b) => a.y - b.y).forEach(t => board(t, now));
    for (let i = fx.length - 1; i >= 0; i--) { const [a, b, s, col, t0] = fx[i], u = (now - t0) / (s ? 750 : 110); if (u > 1) { fx.splice(i, 1); continue; } x.globalAlpha = 1 - u * u; if (!s) { x.fillStyle = col; x.beginPath(); x.arc(a, b, 5 + 13 * u, 0, 7); x.fill(); } else { x.font = '700 19px Kodchasan,sans-serif'; x.textAlign = 'center'; x.lineWidth = 4; x.strokeStyle = '#3a2412'; x.strokeText(s, clamp(a, 50, 350), b - 26 * u); x.fillStyle = col; x.fillText(s, clamp(a, 50, 350), b - 26 * u); } x.globalAlpha = 1; }
    g.raf = requestAnimationFrame(loop);
  };
  const key = e => { if (e.key === 'r' || e.key === 'R' || e.key === ' ') { e.preventDefault(); reload(); } };
  g.at = () => { const t = T.find(t => !t.dead && t.k !== 'civ' && t.x > 10 && t.x < 390); return t && [t.x, t.s ? t.y - t.h * .6 : t.y]; };
  c.addEventListener('pointerdown', hit); rb.onclick = reload; addEventListener('keydown', key); g.off = () => removeEventListener('keydown', key);
  ammoUi(); jgClock(g, 30); sftLoad('police'); sftImg('beggar_bg'); sftImg('teacher'); g.raf = requestAnimationFrame(loop);
}
