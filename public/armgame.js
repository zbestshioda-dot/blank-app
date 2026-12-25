'use strict';
/* 💪 the tough guy's own game: arm wrestling at the back of the market. Hold = push. The rival draws breath (let go!), throws himself in, and when you gave way in time he is off balance for a moment: push then, it counts double. Arms tire when you never let go.
   Every rival has a trick of his own. (part of game.js: `//#part armgame.js`; frame = workgames.js, pictures = the work shift's `thug` sheet) Also the stare-down of the tough guy's missions: `coolMini` (server/misfun.js) */
const WG_ARM = [['พี่ขวด', 'm', 'rider', 'เบาๆ นะน้อง พี่เพิ่งกินข้าว', ''], ['เฮียตง', 'm', 'merchant', 'เฮียหลอกเก่งนะ ระวังไว้', 'fake'], ['น้องกล้าม', 'm', 'mechanic', 'ผมโหมสองที ไหวไหมพี่', 'twice'], ['เจ๊ใหญ่', 'f', 'chef', 'เจ๊ไม่ออมมือให้หรอก', 'quick'], ['ไอ้เบิ้ม', 'm', 'thug', 'เจอของจริงแล้ว!', 'long'], ['ลุงยักษ์', 'm', 'farmer', 'ลุงแบกข้าวสารมา 40 ปี', 'twice'], ['สารวัตรโต', 'm', 'police', 'แพ้แล้วห้ามร้องนะ', 'fake'], ['เจ้าถิ่นตลาด', 'm', 'bartender', 'ไม่เคยมีใครล้มผมได้', 'long']];
const AR_S = { rest: ['ดันเลย!', '#6fc23a', '#fff', 'sweat'], warn: ['ปล่อย!', '#f2b63c', '#3a2410', 'puff'], push: ['รอก่อน', '#d63a2c', '#fff', 'puff'], gold: ['เขาเสียหลัก! ดัน!', '#ffe14d', '#3a2410', 'dizzy'] };
function wgArm(g) {
  const S = wgStage(g, '<b>กดค้างเพื่อดัน</b> เขาสูดลมเมื่อไหร่ให้<b>ปล่อย</b> หลบทันแล้วดันซ้ำ แรงเป็นสองเท่า', '<button class="wgBig wgHold">💪 กดค้างเพื่อดัน</button>'), { x } = S, T0 = performance.now();
  let win = 0, pos = 0, v = 0, ph = 'rest', left = 1, hold = 0, pause = 1.4, msg = '', heat = 0, tired = 0, clean = 1, again = 0, foe, fx0 = 460, slam = 0, cheer = 0; const mine = { ...pplMe() }, dust = [];
  const R = (a, c) => a + g.r() * (c - a), crowd = ['แม่ค้าปลา', 'เด็กวิน', 'ป้าผัก', 'ลุงน้ำแข็ง'].map((n, i) => ({ p: wgFolk('เชียร์' + n, i % 2 ? 'm' : 'f', ['merchant', 'rider', 'chef', 'farmer'][i]), x: [40, 172, 228, 362][i], o: i * 1.7 }));
  const meet = () => { const q = WG_ARM[win % WG_ARM.length]; foe = { n: q[0], p: wgFolk('งัด' + q[0], q[1], q[2]), say: q[3], tr: win < 1 ? '' : q[4] }; fx0 = 460; pos = 0; ph = 'rest'; left = 1.2; pause = 1.5; msg = ''; again = 0; };
  const set = h => { if (JG.cur !== g) return; if (h && !hold) FX.play('click'); hold = h ? 1 : 0; S.foot.firstChild?.classList.toggle('on', !!hold); };
  const b = S.foot.firstChild, dn = e => { e.preventDefault(); e.target.setPointerCapture?.(e.pointerId); set(1); }, up = () => set(0); for (const el of [b, S.c]) { el.addEventListener('pointerdown', dn); for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(k, up); }
  g.s = () => ({ ph, pause, pos, win }); g.at = () => pause <= 0 && (ph === 'rest' || ph === 'gold') && !tired ? 1 : 0; g.off = wgKeys(g, set); sftLoad('thug'); meet(); jgClock(g, 48);
  const turn = () => {   // what the rival does next
    if (ph === 'rest') { ph = 'warn'; left = foe.tr === 'quick' ? .42 : Math.max(.42, .62 - win * .03); clean = 1; FX.play('whoosh'); }
    else if (ph === 'warn') { if (foe.tr === 'fake' && !again && g.r() < .45) { again = 1; ph = 'rest'; left = R(.7, 1.1); wgPop(g, 290, 74, 'หลอก!', '#ffe7b0', 18); } else { ph = 'push'; left = foe.tr === 'long' ? 1.35 : R(.7, .95); FX.play('notice'); } }
    else if (ph === 'push') { if (foe.tr === 'twice' && !again && g.r() < .6) { again = 1; ph = 'warn'; left = .4; return; } again = 0; if (clean) { ph = 'gold'; left = .85; FX.play('ding'); wgPop(g, 122, 96, 'หลบทัน!', '#b8f09a', 18); } else { ph = 'rest'; left = R(1, 1.4); } }
    else { ph = 'rest'; left = R(1, 1.5); }
  };
  wgRun(g, x, (dt, el) => {
    const T = performance.now();
    if (pause > 0) { pause -= dt; if (!msg) fx0 = Math.max(278, fx0 - 260 * dt); else if (msg === 'win' && pause < .5) fx0 += 300 * dt; if (pause <= 0 && msg === 'win') meet(); else if (pause <= 0) { msg = ''; } }
    else {
      left -= dt; if (left <= 0) turn();
      if (tired) { heat -= dt * .6; if (heat < .35) tired = 0; } else heat = clamp(heat + dt * (hold ? ph === 'gold' ? 0 : .36 : -.75), 0, 1); if (heat >= 1 && !tired) { tired = 1; FX.play('fail'); wgPop(g, 122, 96, 'แขนล้า! ปล่อยพักก่อน', '#ffb09a', 17); }
      const h = hold && !tired; if (h && ph === 'push') { if (clean) navigator.vibrate?.(40); clean = 0; }
      pos += dt * (h ? ph === 'push' ? -.95 - win * .04 : ph === 'warn' ? .1 : ph === 'gold' ? .66 : .37 - win * .01 : ph === 'push' ? -.05 : -.05);
      if (pos >= 1) { win++; pos = 1; slam = cheer = T; FX.play('stamp'); FX.play('levelup'); navigator.vibrate?.([30, 30, 60]); for (let i = 0; i < 14; i++) dust.push([238, 226, (Math.random() - .5) * 190, -40 - Math.random() * 120, T, i % 3]); wgGood(g, 3, 200, 130, 'ชนะ! +3', '#9be15d'); msg = 'win'; pause = 1.25; }
      else if (pos <= -1) { slam = T; msg = 'lose'; pause = 1.1; wgBad(g, 1500, 200, 130, 'เอาใหม่! -1.5 วิ'); setTimeout(() => { pos = 0; }, 700); ph = 'rest'; left = 1.1; }
    }
    v += (pos - v) * Math.min(1, dt * 10); const hot = hold && ph === 'push' && !pause, sh = Math.max(0, 1 - (T - slam) / 350) * (slam ? 1 : 0), jx = hot ? Math.sin(el * 60) * 2.5 : pause > 0 ? 0 : Math.sin(el * 34) * .8;
    x.save(); x.translate(Math.sin(T / 18) * 7 * sh, Math.cos(T / 15) * 5 * sh);
    const bg = sftImg('thug_bg'); x.fillStyle = '#8a5a3c'; x.fillRect(-9, -9, 418, 318); if (bg.naturalWidth) x.drawImage(bg, -6, -5, 412, 310);
    x.save(); x.beginPath(); x.rect(-9, -9, 418, 190); x.clip();
    for (const c of crowd) { const j = T - cheer < 1300 && cheer ? Math.abs(Math.sin(T / 110 + c.o)) * 13 : Math.abs(Math.sin(T / 420 + c.o)) * 2.5; drawCharTo(x, c.p, c.x, 205 - j, 100 / CH_REF, 'front', 0, false); }
    const tilt = v * 9, away = msg === 'win' && pause < .5; drawCharTo(x, mine, 122 + tilt + jx, 226, 150 / CH_REF, 'side', 0, false); drawCharTo(x, foe.p, fx0 + (fx0 === 278 ? tilt - jx : 0), 226, (150 + Math.min(16, win * 2)) / CH_REF, 'side', fx0 !== 278 ? Math.floor(T / 130) % 4 : 0, !away); x.restore();
    if (fx0 === 278) { x.fillStyle = '#3a200f44'; x.beginPath(); x.ellipse(200 + v * 30, 232, 66, 9, 0, 0, 7); x.fill(); x.save(); x.translate(200, 231); x.rotate(v * .98 + jx * .008); const arm = (n, a, m) => { const [, , , w, h] = SFT.at[n], H = 104; x.save(); x.translate(a, 0); x.rotate(m * .2); x.scale(m, 1); sftDraw(x, n, 4, 4, H * w / h); x.restore(); }; if (SFT.at) { arm(win > 1 ? 'arm1' : 'arm0', 27, -1); arm('arm1', -27, 1); } x.restore(); }
    for (let i = dust.length - 1; i >= 0; i--) { const [a, c, p, q, t, k] = dust[i], u = (T - t) / 700; if (u > 1) { dust.splice(i, 1); continue; } x.globalAlpha = 1 - u; x.fillStyle = ['#ffe9a8', '#e8c48a', '#fff'][k]; x.beginPath(); x.arc(a + p * u, c + q * u + 130 * u * u, 5 - u * 3, 0, 7); x.fill(); } x.globalAlpha = 1;
    // who leans on whom, how tired my arm is, whom I have beaten
    const bar = (X, Y, w, u, c1, c2) => { x.fillStyle = '#3a2412'; x.beginPath(); x.roundRect(X - 3, Y - 3, w + 6, 15, 7); x.fill(); x.fillStyle = c2; x.beginPath(); x.roundRect(X, Y, w, 9, 4); x.fill(); if (u > .02) { x.fillStyle = c1; x.beginPath(); x.roundRect(X, Y, Math.max(6, w * Math.min(1, u)), 9, 4); x.fill(); } };
    bar(120, 249, 160, (v + 1) / 2, '#8cc25a', '#d8593a'); x.fillStyle = '#fff6e0'; x.fillRect(118.5 + 80 * (v + 1), 245, 3, 17); bar(20, 249, 74, heat, tired ? '#ff5a3a' : heat > .7 ? '#ff9a3f' : '#ffd23f', '#5d4630'); wgTxt(x, 'แขนล้า', 57, 278, 14, '#fff'); wgTxt(x, foe.n, 340, 254, 16, '#fff');
    for (let i = 0; i < Math.min(8, win); i++) sftDraw(x, 'champ', 22 + i * 26, 26, 25);
    if (msg === 'win') sftDraw(x, 'dizzy', fx0, 92 + Math.sin(T / 160) * 3, 58);
    if (pause > 0 && !msg && fx0 === 278) { x.font = '600 15px Kodchasan,sans-serif'; const s = tr(foe.say), w = x.measureText(s).width + 24, X = Math.min(392 - w, 282 - w / 2); x.fillStyle = '#fffaf0'; x.strokeStyle = '#3a2412'; x.lineWidth = 3; x.beginPath(); x.roundRect(X, 40, w, 30, 13); x.fill(); x.stroke(); wgTxt(x, foe.say, X + w / 2, 56, 15, '#47290f', 0); }
    else if (!pause || pause <= 0) {
      const s = AR_S[tired ? 'push' : ph], n = tired ? 'พักแขนก่อน' : s[0], z = ph === 'gold' ? 1 + Math.sin(T / 70) * .06 : 1; x.font = '700 21px Kodchasan,sans-serif'; const w = x.measureText(tr(n)).width + 34; x.save(); x.translate(200, 62); x.scale(z, z); wgBox(x, -w / 2, -20, w, 40, 13, s[1], '#2a1a10', 3); wgTxt(x, n, 0, 1, 21, s[2], s[2] === '#fff' ? '#2a1a10' : 0); x.restore();
      if (SFT.at) { x.fillStyle = '#fff6e0'; x.strokeStyle = ph === 'push' || ph === 'warn' ? '#e0512e' : '#3a2412'; x.lineWidth = 4; const z2 = ph === 'warn' ? 1.15 : 1; x.beginPath(); x.arc(342, 84, 24 * z2, 0, 7); x.fill(); x.stroke(); const [, , , w2, h2] = SFT.at[s[3]], q = 34 * z2 / Math.max(w2, h2); sftDraw(x, tired ? AR_S[ph][3] : s[3], 342, 84 + h2 * q / 2, w2 * q); }
    }
    x.restore(); if (hot) { x.strokeStyle = '#e0312acc'; x.lineWidth = 9; x.strokeRect(0, 0, 400, 300); }
  });
}
// 😎 the stare-down: no fists. The other one shouts, cries or fibs; answer each with the right face before the ring runs out
const CL_A = [['palm', 'ปลอบใจ'], ['balm', 'นิ่งไว้'], ['fist', 'เสียงเข้ม']], CL_R = ['ขอบคุณนะพี่', 'เอ่อ... ใจเย็นก็ได้', 'ค..ครับพี่ ยอมแล้ว'];
function coolMini(el, g, head, done) {
  el.classList.add('mgCook'); el.innerHTML = `${head}<canvas width="800" height="440"></canvas><div class="mgOpts mgCool"></div>`; const x = el.querySelector('canvas').getContext('2d'), bx = el.querySelector('.mgCool'), mine = pplMe(), foe = wgFolk('จ้อง' + (g.label || ''), 'm', ['rider', 'mechanic', 'merchant'][(g.label || '').length % 3]), ans = [];
  let k = 0, t0 = performance.now() + 500, say = 0, got = -1, mood = 0; const MS = g.ms || 5000;
  sftLoad('thug').then(() => { if (!el.isConnected) return; bx.innerHTML = CL_A.map(([p, n], i) => `<button data-i="${i}">${sftPic(p, 2.6)}<b>${n}</b></button>`).join(''); bindSpr?.(bx); bx.querySelectorAll('button').forEach(b => b.addEventListener('pointerdown', e => { e.preventDefault(); give(+b.dataset.i); })); });
  const give = i => { const now = performance.now(); if (say || now < t0 || k >= g.rounds.length) return; got = i; ans.push(i); const ok = g.rounds[k].a === i; mood += ok ? 1 : 0; FX.play(ok ? 'ding' : 'fail'); navigator.vibrate?.(ok ? 15 : 45); say = now; };
  const bub = (s, X, Y, c) => { x.font = '600 16px Kodchasan,sans-serif'; const L = []; let l = ''; for (const w of tr(s).split(/(\s+)/)) { if (x.measureText(l + w).width > 190 && l) { L.push(l); l = ''; } l += w; } L.push(l); const w = Math.max(...L.map(q => x.measureText(q).width)) + 26, h = L.length * 20 + 14, A = clamp(X - w / 2, 6, 394 - w); x.fillStyle = c; x.strokeStyle = '#3a2412'; x.lineWidth = 3; x.beginPath(); x.roundRect(A, Y, w, h, 13); x.fill(); x.stroke(); x.beginPath(); x.moveTo(X - 7, Y + h - 1.5); x.lineTo(X, Y + h + 10); x.lineTo(X + 7, Y + h - 1.5); x.fill(); x.textAlign = 'center'; x.fillStyle = '#47290f'; L.forEach((q, i) => x.fillText(q.trim(), A + w / 2, Y + 22 + i * 20)); };
  const loop = () => {
    if (!el.isConnected) return; const T = performance.now(), r = g.rounds[k], u = clamp((T - t0) / MS, 0, 1), bg = sftImg('thug_bg'); if (r && !say && u >= 1) give(-1);
    if (say && T - say > 1050) { say = 0; k++; t0 = T + 250; if (k >= g.rounds.length) { FX.play(mood > 3 ? 'levelup' : 'pop'); return done({ ans }); } }
    const q = g.rounds[k], ok = say && got === q.a, sk = q.a === 1 && !say && T > t0 ? Math.sin(T / 28) * 2 : 0; x.setTransform(2, 0, 0, 2, 0, 0); x.fillStyle = '#8a5a3c'; x.fillRect(0, 0, 400, 220); if (bg.naturalWidth) x.drawImage(bg, 0, 0, 1200, 660, 0, 0, 400, 220);
    x.save(); x.beginPath(); x.rect(0, 0, 400, 181); x.clip(); drawCharTo(x, mine, 112, 226, 150 / CH_REF, 'side', 0, false); drawCharTo(x, foe, 288 + sk + (say && !ok ? -14 : 0), 226 + (ok ? 6 : 0), 150 / CH_REF, 'side', 0, true); x.restore();
    if (T > t0 || say) bub(say ? ok ? CL_R[q.a] : 'ไม่ฟังหรอก!' : q.q, 276, 8, say ? ok ? '#e2f3d2' : '#ffd9cc' : '#fffaf0'); if (say) sftPic && SFT.at && got >= 0 && sftDraw(x, CL_A[got][0], 112, 84, 46);
    g.rounds.forEach((_, i) => { x.fillStyle = i < ans.length ? ans[i] === g.rounds[i].a ? '#7fd04a' : '#e0512e' : '#fff6e0'; x.strokeStyle = '#3a2412'; x.lineWidth = 2.5; x.beginPath(); x.arc(200 + (i - (g.rounds.length - 1) / 2) * 20, 206, 6.5, 0, 7); x.fill(); x.stroke(); });
    if (!say && T > t0) { x.fillStyle = '#3a2412'; x.fillRect(100, 187, 200, 8); x.fillStyle = u > .65 ? '#ff6a45' : '#ffcf3f'; x.fillRect(101.5, 188.5, 197 * (1 - u), 5); }
    requestAnimationFrame(loop);
  }; loop();
}
