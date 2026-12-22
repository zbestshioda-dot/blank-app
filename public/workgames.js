'use strict';
// 🧹 own work for the jobs that only had missions (22 Dec): the teacher marks homework, the temple boy sweeps the yard, the mechanic
// repairs cars, the tough guy arm-wrestles, the courier stacks parcels. Same frame, clock and pay as jobgames.js (D.JOBGAMES in
// server/data.js; pay rules: server/workpay.js).
// (part of game.js: the server puts this file back at its `//#part workgames.js` line, inside game.js's wrapper)
const WG_F = "'Kodchasan','Noto Sans Thai',sans-serif", WGI = {};
const wgImg = src => { const i = WGI[src] || (WGI[src] = Object.assign(new Image(), { src: `assets/${src}.webp?v=${AV}` })); return i.complete && i.naturalWidth ? i : null; };   // a sprite's own sharp file, asked for when a game first needs it
const wgPut = (x, src, cx, by, w) => { const i = wgImg(src); if (i) x.drawImage(i, cx - w / 2, by - w * i.naturalHeight / i.naturalWidth, w, w * i.naturalHeight / i.naturalWidth); };   // centred on cx, standing on by
const wgBox = (x, a, b, w, h, r, fill, line, lw = 2) => { x.beginPath(); x.roundRect(a, b, w, h, r); if (fill) { x.fillStyle = fill; x.fill(); } if (line) { x.strokeStyle = line; x.lineWidth = lw; x.stroke(); } };
const wgTxt = (x, s, a, b, size, col, edge = '#2a1a10') => { x.font = `700 ${size}px ${WG_F}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = Math.max(3, size / 5); x.lineJoin = 'round'; if (edge) { x.strokeStyle = edge; x.strokeText(s, a, b); } x.fillStyle = col; x.fillText(s, a, b); };
// the stage: score line, one line of how-to, a 400-wide picture and (sometimes) buttons under it
function wgStage(g, sub, foot = '', H = 300) {
  const q = Math.min(3, Math.max(1, devicePixelRatio || 1)), W = 400;
  $('#mgBody').innerHTML = jgHead(g) + `<div class="sub">${sub}</div><canvas id="jgC" class="jgCan wgC" width="${Math.round(W * q)}" height="${Math.round(H * q)}" style="aspect-ratio:${W}/${H}"></canvas>${foot ? `<div class="wgFoot">${foot}</div>` : ''}`;
  const c = $('#jgC'), x = c.getContext('2d'); x.scale(q, q); x.imageSmoothingQuality = 'high'; g.fx = [];
  return { c, x, W, H, foot: $('#mgBody .wgFoot'), at: e => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; } };
}
const wgPop = (g, a, b, text, col = '#ffe14d', size = 20) => g.fx.push([a, b, text, col, performance.now(), size]);
function wgRun(g, x, draw) {   // the picture loop; the little "+1" words float on top
  let last = performance.now();
  const f = now => {
    if (JG.cur !== g) return; const dt = Math.min(.05, (now - last) / 1000); last = now; draw(dt, (now - g.t0) / 1000);
    g.fx = g.fx.filter(p => now - p[4] < 900); for (const [a, b, s, col, t, size] of g.fx) { const k = (now - t) / 900; x.globalAlpha = Math.min(1, 2 - k * 2); wgTxt(x, s, a, b - 34 * k, size, col); x.globalAlpha = 1; }
    g.raf = requestAnimationFrame(f);
  }; g.raf = requestAnimationFrame(f);
}
const wgGood = (g, n, a, b, text, col) => { g.score += n; wgPop(g, a, b, text || '+' + n, col); jgScore(g); };
const wgBad = (g, ms, a, b, text) => { g.end -= ms; FX.play('fail'); if (navigator.vibrate) navigator.vibrate(40); wgPop(g, a, b, text, '#ff8a7a'); };
const wgFolk = (seed, g, of) => ({ id: seed, of: of || '', g, lk: npcVary({ hair: ['black', 'brown', 'black', 'ginger'][seed.length % 4], shirt: SHIRT_IDS[seed.charCodeAt(0) % 4], pants: 'gray' }, seed, g) });   // someone made up for a game, the same every time
const wgKeys = (g, fn) => { const f = e => { if (JG.cur !== g || e.repeat || !(e.code === 'Space' || e.code === 'Enter')) return; e.preventDefault(); e.stopImmediatePropagation(); fn(e.type === 'keydown'); }; addEventListener('keydown', f, true); addEventListener('keyup', f, true); return () => { removeEventListener('keydown', f, true); removeEventListener('keyup', f, true); }; };   // computers: the space bar works too

// 📝 teacher: a pupil hands in one line of homework: right or wrong? A mistake costs time and shows the answer
const WG_FACTS = [['โลกหมุนรอบดวงอาทิตย์'], ['น้ำเดือดที่ 100 องศา'], ['แมงมุมมี 8 ขา'], ['ผึ้งมี 6 ขา'], ['กรุงเทพเป็นเมืองหลวงของไทย'], ['หนึ่งชั่วโมงมี 60 นาที'], ['หนึ่งกิโลเมตรมี 1,000 เมตร'], ['ฟ้าแลบมาก่อนฟ้าร้อง'], ['เพนกวินเป็นนก'], ['วาฬเลี้ยงลูกด้วยนม'], ['หัวใจสูบฉีดเลือด'], ['น้ำทะเลมีรสเค็ม'],
  ['ดวงอาทิตย์ขึ้นทางทิศตะวันตก', 'ขึ้นทางทิศตะวันออก'], ['หนึ่งปีมี 10 เดือน', 'มี 12 เดือน'], ['ไทยอยู่ในทวีปยุโรป', 'อยู่ในทวีปเอเชีย'], ['สามเหลี่ยมมี 4 มุม', 'มี 3 มุม'], ['น้ำแข็งจมน้ำ', 'น้ำแข็งลอยน้ำ'], ['ค้างคาวเป็นนก', 'เป็นสัตว์เลี้ยงลูกด้วยนม'],
  ['ดวงจันทร์มีแสงในตัวเอง', 'สะท้อนแสงดวงอาทิตย์'], ['หนึ่งวันมี 12 ชั่วโมง', 'มี 24 ชั่วโมง'], ['แมวมี 6 ขา', 'มี 4 ขา'], ['ปลาหายใจด้วยปอด', 'หายใจด้วยเหงือก'], ['เดือนกุมภาพันธ์มี 31 วัน', 'มี 28 หรือ 29 วัน'], ['ขั้วโลกเหนือร้อนมาก', 'หนาวมาก']];
function wgSum(g, n) {   // a sum that gets harder with every page; half of them have a likely mistake
  const R = (a, b) => a + Math.floor(g.r() * (b - a + 1)), k = n < 5 ? R(0, 1) : R(0, 3), t = n > 12 ? 1 : 0;
  let q, v; if (k === 0) { const a = R(6, 40 + t * 40), b = R(5, 30 + t * 30); q = `${a} + ${b}`; v = a + b; } else if (k === 1) { const b = R(4, 20 + t * 20), a = b + R(3, 40); q = `${a} - ${b}`; v = a - b; } else if (k === 2) { const a = R(3, 9 + t * 3), b = R(3, 9); q = `${a} × ${b}`; v = a * b; } else { const b = R(2, 9), c = R(2, 9 + t * 3); q = `${b * c} ÷ ${b}`; v = c; }
  if (g.r() < .5) return [`${q} = ${v}`]; const off = [1, -1, 2, -2, 10, -10].filter(d => v + d >= 0)[R(0, 3)] || 1; return [`${q} = ${v + off}`, `${q} = ${v}`];
}
function wgTeach(g) {
  const S = wgStage(g, 'อ่านการบ้านบนกระดาน แล้วกด <b>ถูก</b> หรือ <b>ผิด</b> · ตรวจพลาด -3 วิ', '<div class="mgAns"><button class="ok" data-v="1">✓ ถูก</button><button class="bad" data-v="0">✗ ผิด</button></div>', 230), { x } = S;
  const kids = ['นักเรียนก้อง', 'นักเรียนมิ้น', 'นักเรียนต้น'].map((s, i) => ({ p: wgFolk(s, i === 1 ? 'f' : 'm', 'photographer'), x: 84 + i * 116, j: 0, sad: 0 })), facts = WG_FACTS.slice().sort(() => g.r() - .5);
  let n = 0, who = 0, line, lock = 0, show = '', t0 = 0;
  const next = () => { line = n % 3 === 2 && facts.length ? facts.pop() : wgSum(g, n); let w; do w = Math.floor(g.r() * 3); while (w === who); who = w; n++; lock = 0; show = ''; t0 = performance.now(); };
  const wrap = (s, size, max) => { x.font = `700 ${size}px ${WG_F}`; const t = window.tr ? tr(s) : s; if (x.measureText(t).width <= max) return [t]; const cut = t.includes(' ') ? t.split(' ') : [...new Intl.Segmenter('th', { granularity: 'word' }).segment(t)].map(q => q.segment), sp = t.includes(' ') ? ' ' : ''; let a = '', i = 0; while (i < cut.length && x.measureText(a + sp + cut[i]).width <= max) a += (a ? sp : '') + cut[i++]; return [a, cut.slice(i).join(sp)]; };
  const mark = v => {
    if (JG.cur !== g || lock || performance.now() - t0 < 180) return; const ok = !!v === !line[1], k = kids[who]; lock = 1;
    if (ok) { k.j = 1; FX.play('ding'); wgGood(g, 1, k.x, 120); setTimeout(next, 260); }
    else { k.sad = 1; show = line[1] || 'บรรทัดนี้ถูกอยู่แล้ว'; wgBad(g, 3000, k.x, 120, '-3 วิ'); setTimeout(next, 1300); }
  };
  S.foot.querySelectorAll('button').forEach(b => b.onpointerdown = e => { e.preventDefault(); mark(+b.dataset.v); });
  const key = e => { if (JG.cur !== g || !/^Arrow(Left|Right)$/.test(e.key)) return; e.preventDefault(); e.stopImmediatePropagation(); mark(e.key === 'ArrowLeft' ? 1 : 0); }; addEventListener('keydown', key, true); g.off = () => removeEventListener('keydown', key, true);
  g.s = () => ({ ok: !line[1], lock }); next(); jgClock(g, 45);   // g.s = what is on the stage (play-test tools)
  wgRun(g, x, dt => {
    x.fillStyle = '#e9d3a4'; x.fillRect(0, 0, 400, 230); x.fillStyle = '#c99e63'; x.fillRect(0, 176, 400, 54); x.fillStyle = '#b98c52'; for (let i = 0; i < 400; i += 44) x.fillRect(i, 176, 2, 54);
    wgBox(x, 26, 10, 348, 92, 6, '#2f5d46', '#7a4a22', 6); x.fillStyle = '#e8e0cf'; x.fillRect(300, 99, 26, 5);
    const L = wrap(line[0], show ? 21 : 27, 316); L.forEach((s, i) => wgTxt(x, s, 200, (show ? 36 : 56) + (i - (L.length - 1) / 2) * (show ? 24 : 32), show ? 21 : 27, show ? '#ffb3a6' : '#fff', 0));
    if (show) wgTxt(x, show, 200, 78, 19, '#ffe14d', 0);
    kids.forEach((k, i) => { k.j = Math.max(0, k.j - dt * 3); const on = i === who, hop = Math.sin(Math.min(1, k.j) * Math.PI) * 16, sh = k.sad ? Math.sin(performance.now() / 40) * 3 : 0; if (k.sad) k.sad = Math.max(0, k.sad - dt * 1.4);
      drawCharTo(x, k.p, k.x + sh, 224 - hop, 112 / CH_REF, 'front', 0); wgPut(x, 'bld/f_desk', k.x, 230, 92);
      if (on) { wgBox(x, k.x - 17, 176 - hop, 34, 24, 2, '#fffdf4', '#4a2a12', 2); x.fillStyle = '#8a9ab0'; for (let j = 0; j < 3; j++) x.fillRect(k.x - 12, 181 + j * 5 - hop, 24 - j * 5, 2); const b = Math.sin(performance.now() / 160) * 3; x.fillStyle = '#ffd34d'; x.strokeStyle = '#4a2a12'; x.lineWidth = 2; x.beginPath(); x.moveTo(k.x - 9, 104 + b); x.lineTo(k.x + 9, 104 + b); x.lineTo(k.x, 116 + b); x.closePath(); x.fill(); x.stroke(); } });
  });
}

// 🧹 temple boy: drag the broom; it pushes the leaves it touches. Into the basket = points; now and then the wind blows
const WG_LEAF = [[53, 0, 13, 12], [30, 3, 17, 16], [74, 7, 16, 15], [51, 13, 18, 17], [24, 21, 16, 12], [71, 28, 18, 18], [17, 37, 18, 18], [61, 46, 14, 16], [40, 47, 16, 19], [6, 51, 19, 15], [78, 54, 18, 15]];   // the single leaves of the l_leaves sprite
function wgSweep(g) {
  const S = wgStage(g, '<b>ลากนิ้วกวาดใบไม้</b>ลงตะกร้า · ใบโพธิ์ทองได้ 3 คะแนน'), { c, x, W, H } = S, L = [], BX = 200, BY = 246, specks = Array.from({ length: 60 }, () => [g.r() * W, 40 + g.r() * (H - 40), 1 + g.r() * 2]);
  let px = 110, py = 170, tilt = 0, down = 0, wind = 0, wNext = 9, drop = 0, shake = 0;
  const add = fall => L.push({ x: 26 + g.r() * (W - 52), y: 62 + g.r() * 130, vx: 0, vy: 0, a: g.r() * 6, s: Math.floor(g.r() * WG_LEAF.length), gold: g.r() < .08, f: fall ? 1 : 0 });
  for (let i = 0; i < 10; i++) add(0);
  const sweep = e => {   // every leaf within reach of the stroke moves along with it
    const [nx, ny] = S.at(e), dx = nx - px, dy = ny - py, len = Math.hypot(dx, dy); if (len < 1) return; const sp = Math.min(380, 120 + len * 12);
    for (const l of L) { if (l.f > .15) continue; const k = Math.max(0, Math.min(1, ((l.x - px) * dx + (l.y - py) * dy) / (len * len))), qx = px + dx * k, qy = py + dy * k, d = Math.hypot(l.x - qx, l.y - qy); if (d > 30) continue; l.vx = dx / len * sp + (l.x - qx) * 1.5; l.vy = dy / len * sp + (l.y - qy) * 1.5; }
    tilt += (Math.max(-.5, Math.min(.5, dx / 30)) - tilt) * .4; px = nx; py = ny; if (performance.now() - (g.swT || 0) > 190) { g.swT = performance.now(); FX.play('whoosh'); }
  };
  const dn = e => { e.preventDefault(); down = 1; [px, py] = S.at(e); c.setPointerCapture?.(e.pointerId); }, mv = e => { if (down) sweep(e); }, up = () => down = 0;
  c.addEventListener('pointerdown', dn); c.addEventListener('pointermove', mv); for (const k of ['pointerup', 'pointercancel']) c.addEventListener(k, up);
  g.s = () => ({ L, BX, BY }); jgClock(g, 35);
  wgRun(g, x, (dt, el) => {
    x.fillStyle = '#dcc593'; x.fillRect(0, 0, W, H); x.fillStyle = '#c9ae78'; for (const [a, b, r] of specks) x.fillRect(a, b, r, r);
    x.fillStyle = '#8f7a56'; x.fillRect(0, 0, W, 34); x.fillStyle = '#a8926b'; for (let i = 0; i < W; i += 40) x.fillRect(i + 1, 1, 38, 30); wgPut(x, 'bld/tree_oak', 44, 66, 74); wgPut(x, 'bld/tree_oak', 356, 66, 74);
    if (el > wNext) { wNext = el + 8 + g.r() * 3; wind = (g.r() < .5 ? -1 : 1) * 1.2; FX.play('whoosh'); wgPop(g, 200, 70, 'ลมพัด!', '#cfe8ff', 22); }
    if (wind) { const d = Math.sign(wind); wind = Math.abs(wind) <= dt ? 0 : wind - d * dt; x.strokeStyle = '#ffffff99'; x.lineWidth = 2; for (let i = 0; i < 5; i++) { const a = ((el * 340 * d + i * 97) % 460 + 460) % 460 - 30; x.beginPath(); x.moveTo(a, 90 + i * 34); x.lineTo(a - d * 40, 90 + i * 34); x.stroke(); } for (const l of L) l.vx += d * 150 * dt; }
    drop -= dt; if (drop <= 0 && L.length < 14) { add(1); drop = .65; }
    x.fillStyle = '#0003'; x.beginPath(); x.ellipse(BX, BY + 30, 46, 10, 0, 0, 7); x.fill();
    for (let i = L.length - 1; i >= 0; i--) { const l = L[i];
      if (l.f > 0) { l.f = Math.max(0, l.f - dt * 1.3); } else { l.x += l.vx * dt; l.y += l.vy * dt; const k = Math.exp(-3.4 * dt); l.vx *= k; l.vy *= k; l.a += l.vx * dt / 14; if (l.x < 14 || l.x > W - 14) { l.x = Math.max(14, Math.min(W - 14, l.x)); l.vx *= -.5; } if (l.y < 46 || l.y > H - 12) { l.y = Math.max(46, Math.min(H - 12, l.y)); l.vy *= -.5; } }
      if (!l.f && Math.hypot((l.x - BX) / 1.25, l.y - BY + 4) < 30) { L.splice(i, 1); shake = 1; FX.play(l.gold ? 'coin' : 'pop'); wgGood(g, l.gold ? 3 : 1, BX + (g.r() - .5) * 60, BY - 34, l.gold ? '+3' : '+1', l.gold ? '#ffd700' : '#fff'); if (l.gold) drop = 0; continue; }
      const im = wgImg('bld/l_leaves'), q = WG_LEAF[l.s], k = im ? im.naturalWidth / 106 : 1, sz = 1.55; if (!im) continue;
      x.save(); x.translate(l.x + Math.sin(l.f * 9 + l.a) * 14 * l.f, l.y - l.f * 90); x.rotate(l.a + l.f * 3); if (l.gold) { x.shadowColor = '#ffd700'; x.shadowBlur = 9; x.filter = 'saturate(1.6) brightness(1.35)'; } x.globalAlpha = 1 - l.f * .6; x.drawImage(im, q[0] * k, q[1] * k, q[2] * k, q[3] * k, -q[2] * sz / 2, -q[3] * sz / 2, q[2] * sz, q[3] * sz); x.restore(); }
    shake = Math.max(0, shake - dt * 5); wgPut(x, 'bld/x_basket', BX, BY + 36 - shake * 4, 82 + shake * 5);
    const br = wgImg('tools/templeboy' + Math.min(3, Math.max(1, me.tools?.templeboy || 1))) || wgImg('tools/templeboy1'); if (br) { x.save(); x.translate(px, py); x.rotate(-.95 + tilt); const w = 122, h = w * br.naturalHeight / br.naturalWidth; x.drawImage(br, -16, -h / 2, w, h); x.restore(); }
    if (!g.score && el < 5 && !down) { const k = (el * .9) % 1; x.globalAlpha = .85; wgTxt(x, 'ลากแบบนี้', 118 + k * 60, 122 + k * 66, 15, '#fff'); x.globalAlpha = 1; }
  });
}

// 🛠️ mechanic: a car rolls in with a fault: pick the right part, then tighten two bolts while the needle is in the green
const WG_FIX = [['tyre', 'ยางอะไหล่', 'ยางแบน!'], ['batt', 'แบตเตอรี่', 'สตาร์ตไม่ติด แบตหมด'], ['oil', 'น้ำมันเครื่อง', 'น้ำมันเครื่องรั่ว'], ['bulb', 'หลอดไฟ', 'ไฟหน้าไม่ติด'], ['cool', 'น้ำหล่อเย็น', 'เครื่องร้อนจนควันขึ้น'], ['brake', 'ผ้าเบรก', 'เบรกดังเอี๊ยด']];
function wgPart(x, id, a, b, s) {   // the six parts, drawn in the town's look: flat colours, a dark outline
  const o = '#2a1a10'; x.save(); x.translate(a, b); x.scale(s / 40, s / 40); x.lineJoin = 'round'; const R = (c, d, w, h, r, f) => wgBox(x, c, d, w, h, r, f, o, 2.6), C = (c, d, r, f) => { x.beginPath(); x.arc(c, d, r, 0, 7); x.fillStyle = f; x.fill(); x.strokeStyle = o; x.lineWidth = 2.6; x.stroke(); };
  if (id === 'tyre') { C(0, 0, 18, '#3b3b44'); C(0, 0, 10, '#c9ced6'); C(0, 0, 3, '#7d8590'); }
  else if (id === 'batt') { R(-13, -17, 7, 6, 1, '#d9a441'); R(6, -17, 7, 6, 1, '#d9a441'); R(-18, -12, 36, 27, 3, '#c8372a'); x.fillStyle = '#2f3440'; x.fillRect(-16.5, 0, 33, 13); x.fillStyle = '#fff'; x.fillRect(-13, -7, 8, 2.6); x.fillRect(6, -7, 8, 2.6); x.fillRect(8.7, -9.7, 2.6, 8); }
  else if (id === 'oil') { R(-6, -18, 12, 6, 2, '#5c3a1a'); R(-14, -12, 28, 29, 4, '#e0a72e'); x.fillStyle = '#3a2410'; x.beginPath(); x.moveTo(0, -6); x.quadraticCurveTo(9, 5, 0, 10); x.quadraticCurveTo(-9, 5, 0, -6); x.fill(); }
  else if (id === 'bulb') { C(0, -5, 13, '#ffe680'); R(-6, 7, 12, 10, 2, '#a7adb8'); x.strokeStyle = '#d98a1c'; x.lineWidth = 2; x.beginPath(); x.moveTo(-5, -4); x.lineTo(-2, -9); x.lineTo(2, -4); x.lineTo(5, -9); x.stroke(); }
  else if (id === 'cool') { R(-5, -18, 10, 6, 2, '#e8eef4'); R(-12, -12, 24, 29, 5, '#4fa3d9'); x.fillStyle = '#fff'; x.fillRect(-7, -2, 14, 3); x.fillRect(-1.5, -7.5, 3, 14); }
  else { C(-2, 0, 16, '#b4bac4'); C(-2, 0, 6, '#7d8590'); x.fillStyle = '#5b6270'; for (let i = 0; i < 6; i++) { x.beginPath(); x.arc(-2 + Math.cos(i * 1.05) * 11, Math.sin(i * 1.05) * 11, 1.7, 0, 7); x.fill(); } R(6, -13, 11, 26, 4, '#c8372a'); }
  x.restore();
}
function wgFix(g) {
  const S = wgStage(g, 'ดูอาการรถ <b>เลือกอะไหล่ให้ถูก</b> แล้วกดขันตอนเข็มอยู่ในช่องเขียว'), { x, W } = S, CARS = ['w_sedan_s', 'w_pickup_s', 'w_jag_s'], seat = document.createElement('div');
  seat.className = 'wgFoot wgTall'; $('#mgBody').appendChild(seat); S.foot = seat;
  let car = 0, st = 'in', t = 0, f = 0, bolts = 0, pos = 0, dir = 1, z = .4, zw = .24, order = [], smoke = 0;
  const parts = () => { seat.innerHTML = `<div class="wgParts">${WG_FIX.slice().sort(() => g.r() - .5).map(q => `<button data-p="${q[0]}"><canvas width="96" height="96"></canvas><small>${q[1]}</small></button>`).join('')}</div>`;
    seat.querySelectorAll('button').forEach(b => { const p = b.querySelector('canvas').getContext('2d'); p.scale(2, 2); wgPart(p, b.dataset.p, 24, 24, 42); b.onpointerdown = e => { e.preventDefault(); if (JG.cur !== g || st !== 'pick') return;
      if (b.dataset.p === WG_FIX[f][0]) { FX.play('ding'); wgGood(g, 1, 200, 100); st = 'bolt'; bolts = 0; zone(); boltBtn(); } else { b.disabled = true; wgBad(g, 2000, 200, 100, 'ไม่ใช่ชิ้นนี้ -2 วิ'); } }; }); };
  const zone = () => { zw = Math.max(.13, .25 - g.score * .005); z = .08 + g.r() * (.84 - zw); };
  const tight = () => { if (JG.cur !== g || st !== 'bolt') return; if (pos >= z && pos <= z + zw) { bolts++; FX.play('chop'); wgGood(g, 1, 60 + pos * 280, 214); if (bolts > 1) { st = 'out'; t = 0; smoke = 0; FX.play('chime'); wgPop(g, 200, 90, 'ซ่อมเสร็จ!', '#9be15d', 24); seat.innerHTML = '<div class="wgWait">คันต่อไปกำลังมา…</div>'; } else zone(); } else wgBad(g, 1200, 60 + pos * 280, 214, 'พลาด'); };
  const boltBtn = () => { seat.innerHTML = '<button class="wgBig">🛠️ ขันน็อต!</button>'; seat.firstChild.onpointerdown = e => { e.preventDefault(); tight(); }; };
  const next = () => { car++; st = 'in'; t = 0; if (!order.length) order = WG_FIX.map((_, i) => i).sort(() => g.r() - .5); f = order.pop(); parts(); };
  const off = wgKeys(g, d => d && tight()), tap = e => { e.preventDefault(); tight(); }; S.c.addEventListener('pointerdown', tap); g.off = off;
  g.s = () => ({ st, need: WG_FIX[f][0], pos, z, zw }); next(); jgClock(g, 48);
  wgRun(g, x, (dt, el) => {
    t += dt; if (st === 'in' && t > .5) { st = 'pick'; t = 0; } if (st === 'out' && t > .55) next();
    x.fillStyle = '#6f7f8a'; x.fillRect(0, 0, W, 180); x.fillStyle = '#61707a'; for (let i = 0; i < 180; i += 18) x.fillRect(0, i, W, 2); x.fillStyle = '#9aa3a8'; x.fillRect(0, 180, W, 120); x.fillStyle = '#8b949a'; for (let i = 0; i < W; i += 50) x.fillRect(i, 180, 2, 120);
    wgPut(x, 'bld/x_toolbox', 44, 190, 58); wgPut(x, 'bld/gr_tires', 360, 188, 52);
    const ease = 1 - (1 - Math.min(1, t / .5)) ** 3, cx = st === 'in' ? -160 + 360 * ease : st === 'out' ? 200 + 380 * Math.min(1, t / .55) ** 2 : 200, by = 206, jig = st === 'bolt' ? Math.sin(el * 34) * .6 : 0;
    x.fillStyle = '#0003'; x.beginPath(); x.ellipse(cx, by, 118, 10, 0, 0, 7); x.fill(); const flat = WG_FIX[f][0] === 'tyre' && st !== 'out';
    x.save(); x.translate(cx, by + jig); if (flat) x.rotate(.045); wgPut(x, 'bld/' + CARS[car % CARS.length], 0, 0, 244); x.restore();
    const id = WG_FIX[f][0], ill = st === 'pick' || st === 'in';
    if (ill && id === 'cool' && (smoke -= dt) < 0) { smoke = .16; g.puff = [...(g.puff || []).slice(-9), [cx - 78, by - 58, el]]; } for (const [a, b, s] of g.puff || []) { const k = (el - s) / 1.2; if (k > 1) continue; x.fillStyle = `rgba(235,240,245,${.7 * (1 - k)})`; x.beginPath(); x.arc(a + Math.sin(s * 9) * 8, b - k * 46, 7 + k * 13, 0, 7); x.fill(); }
    if (ill && id === 'oil') { x.fillStyle = '#2b2118'; x.beginPath(); x.ellipse(cx - 40, by + 8, Math.min(44, 10 + t * 26), 7, 0, 0, 7); x.fill(); }
    if (ill && id === 'brake') { x.strokeStyle = '#ffd34d'; x.lineWidth = 3; for (let i = 0; i < 3; i++) { x.beginPath(); x.arc(cx + 78, by - 20, 20 + i * 7 + (el * 30 % 7), -.9, .2); x.stroke(); } }
    if (st === 'pick' || st === 'in') { const s = WG_FIX[f][2]; x.font = `700 19px ${WG_F}`; const w = x.measureText(s).width + 28; wgBox(x, cx - w / 2, 34, w, 38, 10, '#fffdf4', '#4a2a12', 3); x.fillStyle = '#fffdf4'; x.beginPath(); x.moveTo(cx - 8, 70); x.lineTo(cx + 8, 70); x.lineTo(cx, 84); x.fill(); wgTxt(x, s, cx, 54, 19, '#8a1f14', 0); }
    if (st === 'bolt') { pos += dir * dt * (.95 + g.score * .035); if (pos > 1) { pos = 1; dir = -1; } if (pos < 0) { pos = 0; dir = 1; }
      wgBox(x, 54, 246, 292, 30, 9, '#4a2f18', '#2a1a10', 3); wgBox(x, 60 + z * 280, 250, zw * 280, 22, 5, '#7fd04a'); x.fillStyle = '#fff'; x.strokeStyle = '#2a1a10'; x.lineWidth = 2; x.beginPath(); x.rect(57 + pos * 280, 240, 6, 42); x.fill(); x.stroke();
      const wr = wgImg('tools/mechanic1'); if (wr) { x.save(); x.translate(cx - 76, by - 20); x.rotate(Math.sin(el * 7) * .5 - .6); x.drawImage(wr, -6, -42, 48, 48); x.restore(); } wgTxt(x, `น็อตตัวที่ ${bolts + 1}/2`, 200, 230, 16, '#fff'); }
  });
}

// 💪 tough guy: hold to push while the other is out of breath; let go the moment they brace (red). Nobody has to tap fast
const WG_ARM = [['พี่ขวด', 'm', 'rider'], ['เฮียตง', 'm', 'merchant'], ['น้องกล้าม', 'm', 'mechanic'], ['เจ๊ใหญ่', 'f', 'chef'], ['ไอ้เบิ้ม', 'm', 'thug'], ['ลุงยักษ์', 'm', 'farmer'], ['สารวัตรโต', 'm', 'police'], ['เจ้าถิ่นตลาด', 'm', 'bartender']];
const WG_SKIN = { fair: '#ffd9bd', light: '#f7c9a3', warm: '#e8b48a', brown: '#b97b4e', dark: '#8a5a3a' };
function wgArm(g) {
  const S = wgStage(g, '<b>กดค้างเพื่อดัน</b> · พอขึ้นสีแดงให้<b>ปล่อยทันที</b> ไม่งั้นโดนดันกลับ', '<button class="wgBig wgHold">💪 กดค้างเพื่อดัน</button>'), { x, W } = S;
  let win = 0, pos = 0, ph = 'rest', left = 1, hold = 0, pause = .7, msg = '', shake = 0, foe; const mine = P.get(myId) || {};
  const meet = () => { const q = WG_ARM[win % WG_ARM.length]; foe = { n: q[0], p: wgFolk('งัด' + q[0], q[1], q[2]) }; pos = 0; ph = 'rest'; left = 1.1; pause = .8; msg = ''; };
  const set = v => { if (JG.cur !== g) return; if (v && !hold) FX.play('click'); hold = v ? 1 : 0; S.foot.firstChild?.classList.toggle('on', !!hold); };
  const b = S.foot.firstChild, dn = e => { e.preventDefault(); e.target.setPointerCapture?.(e.pointerId); set(1); }, up = () => set(0); for (const el of [b, S.c]) { el.addEventListener('pointerdown', dn); for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(k, up); }
  g.s = () => ({ ph, pause, pos, win }); g.off = wgKeys(g, set); meet(); jgClock(g, 48);
  const R = (a, c) => a + g.r() * (c - a);
  wgRun(g, x, (dt, el) => {
    if (pause > 0) { pause -= dt; if (pause <= 0 && msg) meet(); }
    else {
      left -= dt; if (left <= 0) { if (ph === 'rest') { ph = 'warn'; left = Math.max(.34, .58 - win * .035); } else if (ph === 'warn') { if (win > 2 && g.r() < .28) { ph = 'rest'; left = R(.8, 1.3); } else { ph = 'push'; left = R(.75, 1.15); FX.play('notice'); } } else { ph = 'rest'; left = R(1.05, 1.6); } }
      pos += dt * (hold ? ph === 'push' ? -1.05 - win * .05 : ph === 'warn' ? .4 : .66 - win * .02 : ph === 'push' ? -.05 : -.11); shake = hold && ph === 'push' ? 1 : 0; if (shake && navigator.vibrate && Math.random() < .2) navigator.vibrate(12);
      if (pos >= 1) { win++; pos = 1; FX.play('levelup'); wgGood(g, 3, 200, 160, 'ชนะ! +3', '#9be15d'); msg = 'win'; pause = .85; } else if (pos <= -1) { pos = -1; msg = 'lose'; pause = 1.1; wgBad(g, 1500, 200, 160, 'เอาใหม่! -1.5 วิ'); }
    }
    x.fillStyle = '#5a3b2c'; x.fillRect(0, 0, W, 300); x.fillStyle = '#50332a'; for (let i = 0; i < W; i += 40) x.fillRect(i, 0, 3, 230); x.fillStyle = '#3f2a22'; x.fillRect(0, 230, W, 70);
    for (let i = 0; i < 9; i++) { x.fillStyle = ['#e2574c', '#f2b63c', '#5fae5a', '#4d9bd6'][i % 4]; x.beginPath(); x.moveTo(i * 46, 0); x.lineTo(i * 46 + 34, 0); x.lineTo(i * 46 + 17, 22); x.fill(); }
    const jx = shake ? Math.sin(el * 60) * 2.5 : 0, k = 196 / CH_REF; drawCharTo(x, mine, 96 + jx, 296, k, 'side', 0, false); drawCharTo(x, foe.p, 304 + jx, 296, k, 'side', 0, true);
    wgPut(x, 'bld/f_round_table', 200, 306, 178);
    const a = Math.max(-1, Math.min(1, pos)) * 1.12, ty = 214, hx = 200 + Math.sin(a) * 60 + jx, hy = ty - 6 - Math.cos(a) * 58, arm = (sx, sy, ex, col) => { for (const [w, q] of [[23, '#2a1a10'], [17, col]]) { x.strokeStyle = q; x.lineWidth = w; x.lineCap = 'round'; x.lineJoin = 'round'; x.beginPath(); x.moveTo(sx, sy); x.lineTo(ex, ty); x.lineTo(hx, hy); x.stroke(); } };
    const skin = p => WG_SKIN[p.lk?.skin] || WG_SKIN.warm; arm(118 + jx, 178, 156, skin(mine)); arm(282 + jx, 178, 244, skin(foe.p)); x.fillStyle = skin(mine); x.strokeStyle = '#2a1a10'; x.lineWidth = 3; x.beginPath(); x.arc(hx, hy, 15, 0, 7); x.fill(); x.stroke(); x.fillStyle = skin(foe.p); x.beginPath(); x.arc(hx + 6, hy - 2, 9, 0, 7); x.fill(); x.stroke();
    // the balance bar (mine from the left) and the sign that says what to do
    wgBox(x, 50, 30, 300, 16, 8, '#c8372a', '#2a1a10', 3); wgBox(x, 50, 30, Math.max(16, 150 + pos * 150), 16, 8, '#7fd04a'); x.fillStyle = '#fff'; x.fillRect(199, 27, 2, 22); wgTxt(x, 'คุณ', 28, 38, 15, '#fff'); wgTxt(x, foe.n, 360, 62, 15, '#fff');
    const sg = pause > 0 && !msg ? ['เตรียมตัว', '#e9d9b8', '#4a2a12'] : msg ? [msg === 'win' ? 'ล้มได้แล้ว!' : 'โดนกดลง', '#e9d9b8', '#4a2a12'] : ph === 'rest' ? ['ดันเลย!', '#6fc23a', '#fff'] : ph === 'warn' ? ['ระวัง…', '#f2b63c', '#3a2410'] : ['ปล่อย!', '#d63a2c', '#fff'];
    const pw = ph === 'push' && !pause ? 132 : 118; wgBox(x, 200 - pw / 2, 62, pw, 40, 12, sg[1], '#2a1a10', 3); wgTxt(x, sg[0], 200, 83, 22, sg[2], sg[2] === '#fff' ? '#2a1a10' : 0);
  });
}

// 📦 courier: the parcel swings over the hand cart; one tap drops it. Straight on top = 2 points; six on = off it goes
function wgStack(g) {
  const S = wgStage(g, '<b>แตะเพื่อปล่อยกล่อง</b>ให้ตรงกอง · ตรงเป๊ะได้ 2 คะแนน ครบ 6 กล่อง +3'), { c, x, W } = S, COL = ['#c99a62', '#d9b07a', '#b98552', '#cfa36c'], BH = 28, BASE = 262, bits = [];
  let pile = [], cur, cx0 = 200, roll = 0, t = 0, cart = 0;   // pile: {x, w, c} from the bottom, x measured from the cart
  const box = () => { cur = { w: 58 + Math.floor(g.r() * 4) * 7, c: COL[Math.floor(g.r() * 4)], x: 0, y: 44, v: 0, p: g.r() * 6 }; };
  const drop = () => { if (JG.cur !== g || roll || !cur || cur.v) return; cur.v = 1; FX.play('click'); };
  const tap = e => { e.preventDefault(); drop(); }; c.addEventListener('pointerdown', tap); g.off = wgKeys(g, d => d && drop()); g.s = () => ({ x: cur?.x, v: cur?.v, last: pile[pile.length - 1]?.x || 0, roll }); box(); jgClock(g, 42);
  const draw = (b, a, y, r = 0) => { x.save(); x.translate(a, y - BH / 2); x.rotate(r); wgBox(x, -b.w / 2, -BH / 2, b.w, BH, 3, b.c, '#3a2410', 2.5); x.fillStyle = '#f0dcae'; x.fillRect(-5, -BH / 2 + 1.5, 10, BH - 3); x.fillStyle = '#fffdf4'; x.fillRect(b.w / 2 - 20, -2, 14, 9); x.fillStyle = '#7a5a3a'; x.fillRect(b.w / 2 - 18, 1, 10, 1.6); x.restore(); };
  wgRun(g, x, dt => {
    t += dt; x.fillStyle = '#bcd9e6'; x.fillRect(0, 0, W, 300); x.fillStyle = '#d8c7a4'; x.fillRect(0, 60, W, 180); x.fillStyle = '#c7b48f'; for (let j = 0; j < 6; j++) for (let i = -1; i < 9; i++) x.fillRect(i * 50 + (j % 2) * 25, 60 + j * 30, 48, 2); x.fillStyle = '#8d8478'; x.fillRect(0, 240, W, 60); x.fillStyle = '#7d756a'; x.fillRect(0, 240, W, 4);
    wgPut(x, 'bld/crate', 38, 250, 46); wgPut(x, 'bld/c_boxes', 356, 250, 74);
    if (roll) { roll += dt; cx0 = roll < .45 ? 200 + (roll / .45) ** 2 * 330 : -120 + (1 - (1 - Math.min(1, (roll - .45) / .4)) ** 3) * 320; if (roll >= .45 && pile.length) { pile = []; } if (roll >= .85) { roll = 0; cx0 = 200; box(); } }
    // the cart: a flat bed with two wheels and a handle
    x.strokeStyle = '#5b2f22'; x.lineWidth = 6; x.lineCap = 'round'; x.beginPath(); x.moveTo(cx0 - 58, BASE + 4); x.lineTo(cx0 - 74, BASE - 78); x.stroke(); wgBox(x, cx0 - 62, BASE, 124, 10, 3, '#a4452f', '#3a1a12', 2.5); for (const d of [-40, 40]) { x.fillStyle = '#2f3138'; x.beginPath(); x.arc(cx0 + d, BASE + 18, 10, 0, 7); x.fill(); x.fillStyle = '#c9ced6'; x.beginPath(); x.arc(cx0 + d, BASE + 18, 4, 0, 7); x.fill(); }
    pile.forEach((b, i) => draw(b, cx0 + b.x, BASE - i * BH));
    for (let i = bits.length - 1; i >= 0; i--) { const b = bits[i]; b.vy += 900 * dt; b.y += b.vy * dt; b.a += b.vx * dt; b.r += b.vx / 60 * dt; draw(b, b.a, b.y, b.r); if (b.y > 360) bits.splice(i, 1); }
    if (cur && !roll) {
      const top = BASE - pile.length * BH, last = pile[pile.length - 1];
      if (!cur.v) { cur.x = Math.sin(t * (1.75 + Math.min(1.5, cart * .22 + pile.length * .07)) + cur.p) * 142; x.strokeStyle = '#6b4a2a'; x.lineWidth = 3; x.beginPath(); x.moveTo(200 + cur.x, 0); x.lineTo(200 + cur.x, cur.y - BH); x.stroke(); x.setLineDash([4, 7]); x.strokeStyle = '#3a241066'; x.lineWidth = 2; x.beginPath(); x.moveTo(200 + cur.x, cur.y + 4); x.lineTo(200 + cur.x, top); x.stroke(); x.setLineDash([]); draw(cur, 200 + cur.x, cur.y); }
      else { cur.v += 2300 * dt; cur.y += cur.v * dt; if (cur.y < top) draw(cur, 200 + cur.x, cur.y);
        else { const lx = last ? last.x : 0, off = cur.x - lx, room = last ? (last.w + cur.w) / 2 : 62, y = top - BH - 6;
          if (Math.abs(off) <= 6) { cur.x = lx; pile.push(cur); FX.play('coin'); wgGood(g, 2, 200 + cur.x, y, 'เป๊ะ! +2', '#ffd700'); }
          else if (Math.abs(off) < room * .56 && Math.abs(cur.x) < 62) { pile.push(cur); FX.play('pop'); wgGood(g, 1, 200 + cur.x, y, '+1', '#fff'); }
          else { bits.push({ ...cur, a: 200 + cur.x, vx: Math.sign(off || 1) * 90, vy: -120, r: 0 }); wgBad(g, 2000, 200 + cur.x, y, 'หล่น! -2 วิ'); }
          if (pile.length >= 6) { cur = null; cart++; roll = .001; FX.play('chime'); wgGood(g, 3, 200, 120, 'ครบคัน! +3', '#9be15d'); } else if (!roll) box(); } }
    }
    for (let i = 0; i < 6; i++) wgBox(x, 300 + i * 15, 10, 11, 11, 2, i < pile.length ? '#7fd04a' : '#fff8', '#3a2410', 1.5);
  });
}
const WG = { teach: wgTeach, sweep: wgSweep, fix: wgFix, arm: wgArm, stack: wgStack };

// where each of these is played and what it is, for the job's own page and its person (dialogbox.js, stockpanel.js, gang.js)
const WG_NOTE = { teach: 'นักเรียนส่งการบ้านมาทีละบรรทัด กดว่าถูกหรือผิด 45 วินาที', sweep: 'ลากนิ้วกวาดใบไม้ลงตะกร้า 35 วินาที', fix: 'รถเสียเข้ามาทีละคัน เลือกอะไหล่ให้ตรงอาการแล้วขันน็อต', arm: 'กดค้างเพื่อดัน ปล่อยเมื่อคู่แข่งเบ่งสวน', stack: 'แตะปล่อยกล่องให้ตรงกอง ครบ 6 กล่องเข็นออกไปเลย' };
const ownGame = car => Object.keys(WG).find(k => G.jobGames?.[k]?.career === car) || '';
const ownBox = car => { const k = ownGame(car); return k ? jgBox(k, WG_NOTE[k]) : ''; };
const ownGo = car => { const k = ownGame(car), J = G.jobGames?.[k]; return k && job(car) ? [{ label: `${J.icon} ${J.name} (⚡${Math.ceil(J.energy * (G.energyMul || 1))})`, fn: () => { dialogClose(); FN.jgGo({ k }); }, cls: 'good' }] : []; };
// 💼 the job page: what the job's own games are and the way there
const OWN_AT = { police: 'police', cashier: 'cstore', office: 'office', bartender: 'bar', merchant: 'warehouse', teacher: 'school' };
const ownRow = () => {
  const ks = Object.keys(G.jobGames || {}).filter(k => G.jobGames[k].career && G.jobGames[k].career === me.career); if (!ks.length) return '';
  return `<div class="jobbox">🛠️ <b>งานของอาชีพ</b>: ${ks.map(k => `${G.jobGames[k].icon} ${esc(G.jobGames[k].name)}`).join(' · ')}<div class="sub">เล่นต่อเนื่อง ค่าแรงเพิ่มรอบละ 5% สูงสุด 25%</div>${B('🧭 พาไปที่ทำงาน', { fn: 'guide', key: OWN_AT[me.career] || STAFF.find(x => x.career === me.career && !x.keeper)?.st }, 'good')}</div>`;
};
// 🎒 a pupil at every school desk (the seat beside them stays free for players), so a teacher always has homework to mark (client only; a player who sits down takes the seat)
let PUPILS = null;
const pupils = () => PUPILS || (PUPILS = G.stations.filter(s => s.type === 'sdesk' && s.idx % 2 === 0).map(s => ({ ...wgFolk('นักเรียนโต๊ะ' + s.idx, s.idx % 4 ? 'f' : 'm', 'photographer'), id: 990000 + s.idx, npc: 1, crowd: 1, name: 'นักเรียน', st: s.id, x: s.x, y: s.y, rx: s.x, ry: s.y, f: 4, pose: 'study' })));
const pupilAt = s => { const p = pupils().find(q => q.st === s?.id); return p && ![...P.values()].some(o => o.pose === 'study' && Math.hypot(o.x - p.x, o.y - p.y) < .5) ? p : null; };
const teachBox = () => ownBox('teacher') + '<div class="sub">👩‍🏫 เดินไปที่โต๊ะเรียนแล้วกดปุ่มใหญ่ได้เลย: นักเรียนส่งการบ้านให้ตรวจ ถ้าเป็นผู้เล่นที่กำลังเรียนอยู่จะช่วยสอนให้จบคาบเร็วขึ้น</div>';
