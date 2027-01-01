'use strict';
/* 🏋️ the gym: its window (coach, day pass, energy ceiling, four machines) and a game on every machine. Hurdles on the treadmill, cadence on the bike, the bar on the bench, breathing on the mat.
   Every good move = one 'gymbeat' (rules + gains: server/gymbeat.js), ten in a row = double. The machine works on its own too: the game only makes it faster.
   (part of game.js: `//#part gymgame.js`) Look = public/css/gymgame.css */
const GY_PIC = { tread: 'x_treadmill_s', bike: 'x_ebike_s', bench: 'x_wbench', yoga: 'x_yoga' };
const GY_G = { tread: ['โดดข้ามรั้ว', 'กดเพื่อกระโดด', 'โดด!'], bike: ['ปั่นคุมรอบขา', 'แตะให้เข็มอยู่ในแถบเขียว', 'ปั่น!'], bench: ['ยกบาร์', 'กดค้างยกขึ้น ปล่อยในแถบเขียว', 'กดค้างเพื่อยก'], yoga: ['หายใจตามดอกบัว', 'บานกดค้าง หุบปล่อย', 'หายใจเข้า'] };
function gyRoom(x, plain) {   // brick wall, mirrors, rubber floor (400 × 220)
  x.fillStyle = '#b9bfc2'; x.fillRect(0, 0, 400, 150); x.fillStyle = '#a7aeb2'; for (let r = 0; r < 10; r++) { x.fillRect(0, r * 15, 400, 1.6); for (let i = 0; i < 14; i++) x.fillRect(i * 32 + (r % 2) * 16, r * 15, 1.6, 15); }
  if (!plain) for (const X of [62, 200, 338]) { x.fillStyle = '#5b4632'; x.fillRect(X - 50, 22, 100, 96); const g = x.createLinearGradient(X - 46, 26, X + 46, 114); g.addColorStop(0, '#dcebf0'); g.addColorStop(.5, '#a9c3cc'); g.addColorStop(1, '#c9dde3'); x.fillStyle = g; x.fillRect(X - 46, 26, 92, 88); x.fillStyle = '#ffffff70'; x.beginPath(); x.moveTo(X - 30, 114); x.lineTo(X + 8, 26); x.lineTo(X + 24, 26); x.lineTo(X - 14, 114); x.fill(); }
  x.fillStyle = '#6d4a30'; x.fillRect(0, 144, 400, 8); x.fillStyle = '#54585c'; x.fillRect(0, 152, 400, 68); x.fillStyle = '#4a4e52'; for (let i = 0; i < 9; i++) x.fillRect(i * 50, 152, 1.6, 68); x.fillRect(0, 184, 400, 1.6);
}
let GY_BG = ''; const gyBg = () => { if (!GY_BG) { const c = document.createElement('canvas'); c.width = 800; c.height = 440; const x = c.getContext('2d'); x.scale(2, 2); gyRoom(x); GY_BG = c.toDataURL('image/webp', .85); } return GY_BG; };
const gyPass = () => (me.gymPass || 0) > Date.now() + clockOff, gyNo = k => [...Array(12)].map((_, i) => STN('gym' + i)).filter(s => s && s.k === k);
FN.gyGo = m => { const m0 = P.get(myId), busy = s => [...P.values()].some(q => q.id !== myId && q.pose === 'gym' && Math.hypot(q.x - s.x, q.y - s.y) < .6), L = gyNo(m.k), s = L.filter(q => !busy(q)).sort((a, b) => Math.hypot(a.x - m0.x, a.y - m0.y) - Math.hypot(b.x - m0.x, b.y - m0.y))[0] || L[0]; if (s) FN.guide({ key: s.id }); };
function gymHtml() {
  const cap = me.eCap || 100, on = me.gymK, pass = gyPass(), left = (me.gymT || 0) + 2 * 3600e3 - Date.now() - clockOff, C = G.gymPass || {}, pc = v => clamp((v - 100) / 60 * 100, 0, 100);
  const say = me.pose === 'gym' ? 'สวยมาก! กดเล่นเกมด้วย เห็นผลไวขึ้นสองเท่า' : cap >= 160 ? 'ฟิตสุดในเมืองแล้ว อย่าลืมมารักษาหุ่นนะ' : cap > 100 ? 'แรงดีขึ้นเยอะเลย ไปต่ออีกนิด' : 'อยากมีแรงเกิน 100 เริ่มที่ลู่วิ่งหรือจักรยานเลย';
  const eff = g => [[g.energy > 0 ? 'u' : 'd', `พลังงาน ${g.energy > 0 ? '+' : ''}${Math.round(g.energy * 60)}/นาที`], g.cap ? ['c', `เพดานถึง ${100 + g.max}`] : g.health > .1 ? ['h', 'สุขภาพขึ้นเร็ว'] : ['h', 'มีความสุข']];
  return `<div class="fk pol gym">${fkName('ฟิตเนส')}<div class="poS gyS" style="--bg:url(${gyBg()})"><img src="${tcSrc('big', on || cap > 100 ? 'h' : 'n')}" alt="" draggable="false"><p><b>โค้ชบิ๊ก</b>${say}</p></div>
    <div class="gyP${pass ? ' ok' : ''}"><i>🎫</i><p>${pass ? `<b>บัตรรายวันใช้ได้อยู่</b>ถึง ${new Date(me.gymPass - clockOff).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' })} น. เล่นได้ทุกเครื่อง` : `<b>บัตรรายวัน ${money(C.price || 0)}</b>เล่นได้ทุกเครื่อง ${C.hours || 24} ชั่วโมง จ่ายตอนขึ้นเครื่องแรก`}</p></div>
    <div class="gyC"><b>⚡ เพดานพลังงาน <u>${cap}</u></b><i style="--p:${pc(cap)}%"><s style="left:25%"></s></i><small><span>100</span><span style="left:25%">ลู่วิ่ง 115</span><span>จักรยาน 160</span></small>${cap > 100 ? `<p>${left > 0 ? `อยู่ตัวอีก ${Math.floor(left / 3600e3)} ชม. ${Math.ceil(left % 3600e3 / 60e3)} นาที แล้วค่อยๆ ลดถ้าไม่ออกกำลัง` : 'กำลังลดลง 1 ทุก 20 นาที ออกกำลังเพื่อหยุดการลด'}</p>` : ''}</div>
    <h4>เลือกเครื่อง</h4><div class="gyM">${Object.entries(G.gym || {}).map(([k, g]) => `<div class="${on === k ? 'on' : ''}"><span><img src="assets/bld/${GY_PIC[k]}.webp?v=${AV}${bldTag(GY_PIC[k])}" alt="" draggable="false"></span><b>${esc(g.name)}</b>${eff(g).map(([c, t]) => `<em class="${c}">${t}</em>`).join('')}<small>เกม: ${GY_G[k][0]}${me.gymB?.[k] ? `<br>สถิติติดกัน ${me.gymB[k]} ครั้ง` : ''}</small>${on === k ? B('เล่นเกม', { fn: 'gyPlay' }, 'primary') : B('พาไป', { fn: 'gyGo', k })}</div>`).join('')}</div>
    <p class="poH">เดินออกจากเครื่องเมื่อไหร่ก็หยุด</p></div>`;
}
FN.gyPlay = () => { closePanel(); gymPlay(); };
function gymPlay(test) {
  const k = test || me?.gymK; if (!GY_G[k] || !test && me.pose !== 'gym') return; $('#miniG')?.remove();
  const el = document.createElement('div'); el.id = 'miniG'; el.className = 'miniG mgCook mgGym mgNew'; setTimeout(() => el.classList.remove('mgNew'), 350); document.body.appendChild(el);
  for (const e of ['pointerdown', 'pointerup', 'click', 'touchstart']) el.addEventListener(e, q => q.stopPropagation());
  el.innerHTML = `<button class="mgX" aria-label="ปิด">✕</button><div class="mgH">${G.gym[k].icon} ${GY_G[k][0]}</div><div class="mgHint">${GY_G[k][1]}${TOUCH_UI ? '' : ' · กด Space ได้'}</div><canvas width="800" height="440"></canvas><button class="mgBig">${GY_G[k][2]}</button>`;
  const c = el.querySelector('canvas'), x = c.getContext('2d'), big = el.querySelector('.mgBig'), me0 = pplMe(), fx = [], MS = 30000; sftLoad('rider'); sftLoad('beggar');
  let T0 = 0, n = 0, hits = 0, top = 0, over = 0, down = false, S = {}; const start = () => { T0 = performance.now() + 900; n = hits = top = over = 0; down = false; S = { y: 0, vy: 0, O: [], nx: 900, v: .35, way: 0, h: 0, ph: 0, ok: 0, all: 0, inT: 0, outT: 0, rep: 0, z: .5 }; big.textContent = tr(GY_G[k][2]); }; start();
  const good = (s, X = 200, Y = 70) => { n++; hits++; top = Math.max(top, n); const m = !(n % 10); FX.play(m ? 'levelup' : 'ding'); navigator.vibrate?.(m ? 30 : 12); fx.push([m ? `${n} ${tr('ครั้งติด!')}` : tr(s), X, Y, m ? '#ffd23f' : '#b8f09a', performance.now()]); if (!test) send({ t: 'gymbeat' }); };
  const bad = (s, X = 200, Y = 70) => { if (n && !test) send({ t: 'gymbeat', miss: 1 }); n = 0; FX.play('fail'); fx.push([tr(s), X, Y, '#ffb09a', performance.now()]); };
  const press = on => { if (el.classList.contains('mgNew')) return; if (over) { if (on && performance.now() - over > 700) { FX.play('click'); start(); } return; } if (performance.now() < T0) return; if (on === down) return; down = on;
    if (on && k === 'tread' && S.y >= 0) { S.vy = -330; FX.play('whoosh'); } if (on && k === 'bike') { S.v = Math.min(1, S.v + .085); FX.play('step'); } if (!on && k === 'bench' && S.h > .05 && !S.drop) { const q = S.h >= S.z && S.h <= S.z + .17; S.drop = 1; S.rep++; q ? good('สวย!') : bad(S.h < S.z ? 'ยังไม่สุด' : 'สูงไป'); } };
  for (const q of [c, big]) { q.addEventListener('pointerdown', e => { e.preventDefault(); if (e.isTrusted) q.setPointerCapture?.(e.pointerId); press(true); }); for (const e of ['pointerup', 'pointercancel', 'lostpointercapture']) q.addEventListener(e, () => press(false)); }
  el.querySelector('.mgX').addEventListener('click', () => el.remove()); el._key = (q, up) => q === 'Escape' ? (up || el.remove(), 1) : /^(e| |Enter)$/.test(q) ? (press(!up), 1) : 0;
  el._gym = () => k === 'tread' ? S.O.some(o => !o.off && o.x > 150 && o.x < 176) : k === 'bike' ? S.v < S.g + .02 : k === 'bench' ? !S.drop && S.h < S.z + .06 : S.up;
  const man = (X, Y, h, view, st, o = {}) => drawCharTo(x, { ...me0, armsUp: o.up }, X, Y, h / CH_REF, view, st, false, o.sit), at = (n2, X, Y, w) => wgPut(x, 'bld/' + n2, X, Y, w);
  const G_ = {
    tread(t, dt, T) {   // hurdles come along the belt
      const sp = 165 + t / MS * 110; S.way += sp * dt; if (t > S.nx && t < MS - 1200) { S.nx = t + 1250 - t / MS * 450 + Math.random() * 300; S.O.push({ x: 440, n: Math.random() < .5 ? 'barrier' : 'crate' }); }
      S.vy += 1080 * dt; S.y = Math.min(0, S.y + S.vy * dt); if (!S.y) S.vy = 0;
      x.fillStyle = '#23272b'; x.fillRect(0, 172, 400, 30); x.fillStyle = '#3a4046'; for (let i = -1; i < 12; i++) x.fillRect(i * 40 - S.way % 40, 174, 16, 26); x.fillStyle = '#8f979d'; x.fillRect(0, 168, 400, 4); x.fillRect(0, 202, 400, 5);
      for (const o of S.O) { o.x -= sp * dt; if (o.x > -40) sftDraw(x, o.n, o.x, 193, 36); if (!o.off && o.x < 132) { o.off = 1; S.y < -13 ? good('ข้ามได้!', 130, 60) : (S.bump = T, bad('สะดุด!', 130, 60)); } }
      x.fillStyle = '#0004'; x.beginPath(); x.ellipse(120, 193, 24 + S.y * .1, 5, 0, 0, 7); x.fill(); man(120 + (T - (S.bump || -1e9) < 300 ? Math.sin(T / 20) * 4 : 0), 194 + S.y, 98, 'side', S.y ? 1 : Math.floor(T / 85) % 4);
    },
    bike(t, dt, T) {   // the needle falls by itself; the green field wanders
      S.v = Math.max(0, S.v - (.33 + S.v * .22) * dt); S.g = .5 + Math.sin(t / 3100) * .2; const w = .24, ok = S.v >= S.g && S.v <= S.g + w; if (t > 1500) { if (ok) { S.outT = 0; if ((S.inT += dt) >= 1) { S.inT = 0; good('จังหวะดี!'); } } else if ((S.outT += dt) >= 1.3) { S.outT = S.inT = 0; bad(S.v < S.g ? 'ช้าไป' : 'เร็วไป'); } }
      S.way += S.v * 260 * dt; const im = sftImg('beggar_bg'), o = S.way * .6 % 600; x.fillStyle = '#2b2119'; x.fillRect(182, 14, 206, 122); x.save(); x.beginPath(); x.rect(188, 20, 194, 110); x.clip(); if (im.naturalWidth) for (let i = 0; i < 3; i++) { x.save(); x.translate(188 + i * 300 - o, 0); if (i % 2) { x.translate(300, 0); x.scale(-1, 1); } x.drawImage(im, 0, 110, 1200, 460, 0, 20, 300, 110); x.restore(); } x.restore();
      at('x_ebike_s', 100, 206, 150); man(84, 176 + Math.sin(S.way / 9) * 1.4, 98, 'side', 0, { sit: true }); x.strokeStyle = '#f3ead6'; x.lineWidth = 4; const a = S.way / 14; x.beginPath(); x.moveTo(90 - Math.cos(a) * 10, 176 - Math.sin(a) * 10); x.lineTo(90 + Math.cos(a) * 10, 176 + Math.sin(a) * 10); x.stroke();
      const X = 196, W = 184; x.fillStyle = '#2a1a10e8'; x.beginPath(); x.roundRect(X - 6, 164, W + 12, 32, 12); x.fill(); x.fillStyle = '#6b513b'; x.beginPath(); x.roundRect(X, 170, W, 20, 7); x.fill(); x.fillStyle = ok ? '#7fe57a' : '#4f9e4c'; x.beginPath(); x.roundRect(X + S.g * W, 170, w * W, 20, 5); x.fill(); x.fillStyle = '#fff'; x.strokeStyle = '#3a2010'; x.lineWidth = 2; x.beginPath(); x.roundRect(X + S.v * W - 4, 161, 8, 38, 4); x.fill(); x.stroke();
    },
    bench(t, dt, T) {   // hold = the bar goes up, let go inside the green
      if (S.drop) { S.h -= 2.6 * dt; if (S.h <= 0) { S.h = 0; S.drop = 0; down = false; S.z = .5 + Math.random() * .27; } } else if (down) { S.h += (.62 + Math.min(.5, S.rep * .04)) * dt; if (S.h > 1) { S.drop = 1; S.rep++; S.shake = T; bad('สูงไป'); } }
      at('x_wbench', 150, 204, 176); const X = 150, Y = 186, j = down ? Math.sin(T / 30) * (S.h * 1.5) : 0; man(X + j, Y, 112, 'front', 0, { up: S.h > .3 }); const by = Y - 58 - S.h * 72, w = 74 + Math.min(4, Math.floor(S.rep / 3)) * 5; x.strokeStyle = '#d5dade'; x.lineWidth = 5; x.beginPath(); x.moveTo(X - w + j, by); x.lineTo(X + w + j, by); x.stroke();
      for (const q of [-1, 1]) for (let i = 0; i < 2 + Math.min(2, Math.floor(S.rep / 4)); i++) { x.fillStyle = ['#c8402c', '#2f6fb0', '#e0a92e', '#3f8f4a'][i]; x.strokeStyle = '#2a1a10'; x.lineWidth = 2; x.beginPath(); x.roundRect(X + j + q * (w - 6 - i * 10) - 4, by - 22 + i * 3, 8, 44 - i * 6, 3); x.fill(); x.stroke(); }
      const H = 150, Q = 330; x.fillStyle = '#2a1a10e8'; x.beginPath(); x.roundRect(Q - 6, 36, 36, H + 12, 12); x.fill(); x.fillStyle = '#6b513b'; x.fillRect(Q, 42, 24, H); x.fillStyle = '#6ed36a'; x.fillRect(Q, 42 + H * (1 - S.z - .17), 24, H * .17); x.fillStyle = '#fff'; x.strokeStyle = '#3a2010'; x.lineWidth = 2; x.beginPath(); x.roundRect(Q - 7, 38 + H * (1 - S.h), 38, 8, 4); x.fill(); x.stroke();
    },
    yoga(t, dt, T) {   // the lotus opens = breathe in (hold), closes = breathe out (let go)
      const L = 2100 - t / MS * 500; S.ph += dt * 1000 / L; if (S.ph >= 1) { if (S.all && t > L * 1.5) S.ok / S.all > .66 ? good(S.up ? 'หายใจเข้าดี' : 'หายใจออกดี', 290, 34) : bad('ผิดจังหวะ', 290, 34); S.ph = 0; S.up = !S.up; S.ok = S.all = 0; big.textContent = tr(S.up ? 'กดค้าง หายใจเข้า' : 'ปล่อย หายใจออก'); }
      S.all += dt; if (down === !!S.up) S.ok += dt; const u = (1 - Math.cos(S.ph * Math.PI)) / 2, z = S.up ? u : 1 - u; at('x_yoga', 126, 208, 200); const st = Math.floor(t / 4200) % 3; x.save(); x.translate(126, 196); x.rotate(st ? (st > 1 ? -1 : 1) * .13 * z : 0); x.scale(1 - z * .03, 1 + z * .06); man(0, 0, 108, 'front', 0, { up: z > .45 }); x.restore();
      const X = 292, Y = 108, r = 24 + z * 34; x.fillStyle = '#ffffff30'; x.beginPath(); x.arc(X, Y, 64, 0, 7); x.fill(); for (const [q, col] of [[9, '#f7b7cf'], [6, '#ffd9e6']]) for (let i = 0; i < q; i++) { x.save(); x.translate(X, Y); x.rotate(i / q * 6.283 + (q > 6 ? 0 : .5)); x.fillStyle = col; x.strokeStyle = '#a8486f'; x.lineWidth = 1.6; x.beginPath(); x.ellipse(0, -r * (q > 6 ? .55 : .36), 6 + z * 7, r * (q > 6 ? .5 : .36), 0, 0, 7); x.fill(); x.stroke(); x.restore(); } x.fillStyle = '#ffcf3f'; x.beginPath(); x.arc(X, Y, 8 + z * 3, 0, 7); x.fill(); x.strokeStyle = down === !!S.up ? '#7fd04a' : '#e0785a'; x.lineWidth = 5; x.beginPath(); x.arc(X, Y, 66, -1.571, -1.571 + S.ph * 6.283); x.stroke();
    },
  };
  jmLoop(el, (T, dt) => {
    if (!test && me?.pose !== 'gym') return el.remove(); const t = T - T0; x.setTransform(2, 0, 0, 2, 0, 0); gyRoom(x, k === 'bike'); G_[k](Math.max(0, over ? MS : t), t > 0 && !over ? dt : 0, T);
    jmBar(x, 12, 9, 130, 1 - Math.max(0, t) / MS); if (n > 1 && !over) mgSay(x, n >= 10 ? `x2  ${n}` : `x1.5  ${n}`, 200, 24, 17, n >= 10 ? '#ffb347' : '#ffe28a'); jmPop(x, fx, T); if (t < 0) mgSay(x, tr(GY_G[k][1]), 200, 90, 20, '#ffe28a');
    if (!over && t > MS) { over = T; down = false; FX.play('levelup'); big.textContent = tr('เล่นอีกรอบ'); } if (over) { x.fillStyle = '#1a120cb8'; x.fillRect(0, 0, 400, 220); mgSay(x, hits > 17 ? 'ฟิตมาก!' : hits > 8 ? 'เยี่ยม!' : 'ดีมาก สู้ต่อ!', 200, 84, 30, '#ffe28a'); mgSay(x, tr(`ทำได้ ${hits} ครั้ง ติดกันสูงสุด ${top}`), 200, 124, 19, '#fff6e0'); if (!test && top >= (me.gymB?.[k] || 0) && top > 2) mgSay(x, 'สถิติใหม่ของคุณ', 200, 156, 17, '#b8f09a'); }
  });
}
