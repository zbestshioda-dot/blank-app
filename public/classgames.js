'use strict';
/* 🎓 the games of the classes at the university: every class is one, no two alike and none like the games of the jobs (user-set 25 Dec). Here: the four of ม.6 = water rocket, the town's own map, sharing a cake, jumping the rubber band.
   classgames2.js + classgames3.js have the degree and the police course. (parts of game.js; opened by classroom.js; which class gets which = GAMES in server/study.js; each answers { in: 0..1 })
   A game = CGS[name](g, S), the same shape as CGM in careergames.js: S = the stage (canvas 400 x 220), bot = what a tester would do next (tools/class_bot.js). Pictures: study_a, study_b (tools/cut_shift.py) */
const CGS = {}, csField = (x, y = 160) => mgScene(x, 'study_a_bg', y);
const csArrow = (x, X, Y, a, r, col) => { x.save(); x.translate(X, Y); x.rotate(a); x.beginPath(); x.moveTo(0, -r); x.lineTo(r * .85, r * .15); x.lineTo(r * .34, r * .15); x.lineTo(r * .34, r); x.lineTo(-r * .34, r); x.lineTo(-r * .34, r * .15); x.lineTo(-r * .85, r * .15); x.closePath(); x.fillStyle = col; x.fill(); x.strokeStyle = '#2a1a10'; x.lineWidth = 2; x.lineJoin = 'round'; x.stroke(); x.restore(); };   // points up at a = 0
const csTag = (x, s, X, Y, z = 15, fill = '#fffaf0', col = '#47290f') => { x.font = `700 ${z}px ${WG_F}`; const w = x.measureText(s).width + z * 1.5; wgBox(x, X - w / 2, Y - z * .95, w, z * 1.9, z * .7, fill, '#2a1d14', 2); wgTxt(x, s, X, Y + .5, z, col, 0); return w; };

// ---- 🚀 water rocket: tilt it, hold to pump, let go. The wind changes with every shot
const RK_G = 150, RK_O = [58, 172], RK_Y = 184;
const rkV = p => 80 + p * 150, rkFly = (a, p, w, f) => { let X = RK_O[0], Y = RK_O[1], vx = Math.cos(a) * rkV(p), vy = -Math.sin(a) * rkV(p), n = 0; while ((Y < RK_Y || vy < 0) && n++ < 900) { vx += w * .01; vy += RK_G * .01; X += vx * .01; Y += vy * .01; f?.(X, Y, vx, vy); } return X; };
CGS.rocket = (g, S) => {
  const N = 4, TX = cgMix([190, 250, 310, 352]).map(v => v + cgR(-12, 12)), W = [0, cgR(8, 16), -cgR(8, 16), cgR(-22, 22)]; let k = 0, a = .9, p = 0, pump = 0, tilt = 0, fly = null, tot = 0, ghost = [], boom = null, tk = 0;
  const next = T => { k++; fly = null; if (k >= N) S.fin(tot / N, tot / N > .75 ? 'แม่นเหมือนวิศวกร!' : ''); };
  const fire = T => { pump = 0; if (p < .06) { p = 0; return; } const path = []; rkFly(a, p, W[k], (X, Y, u, v) => path.push([X, Y, Math.atan2(v, u)])); fly = { path, t: T, u: 0 }; p = 0; FX.play('whoosh'); };
  return { say: 'ลากหมุนจรวด แล้วกดปุ่มค้างเพื่อปั๊มลม ปล่อย = ยิง', secs: 60, bare: 1, sh: ['study_a'], only: 1, big: 'กดค้างปั๊มลม', sayY: 70, y: 0, press: T => { if (!fly && !boom && k < N) pump = T; }, release: T => { if (pump) fire(T); },
    down: (X, Y) => { tilt = 1; a = clamp(Math.atan2(RK_O[1] - Y, X - RK_O[0]), .35, 1.35); }, move: (X, Y) => { if (tilt && !pump) a = clamp(Math.atan2(RK_O[1] - Y, X - RK_O[0]), .35, 1.35); }, up: () => { tilt = 0; }, score: () => tot / N,
    bot: () => { if (fly || boom || k >= N) return null; let q = .1, e = 1e9; for (let i = 6; i < 100; i++) { const d = Math.abs(rkFly(.85, i / 100, W[k]) - TX[k]); if (d < e) { e = d; q = i / 100; } } if (Math.abs(a - .85) > .02) return ['tap', RK_O[0] + Math.cos(.85) * 60, RK_O[1] - Math.sin(.85) * 60]; return p >= q - .012 ? ['free'] : ['hold']; },
    draw(x, T, dt, t) {
      csField(x, 130); const i = Math.min(k, N - 1);
      stFit(x, 'starget', TX[i], RK_Y + 12, 58, 40); for (const [X, Y] of ghost) cgDot(x, X, Y, 1.6, '#ffffffbb');
      if (pump) { p = Math.min(1.04, (T - pump) / 1500); if (Math.floor(p * 9) !== tk) { tk = Math.floor(p * 9); FX.play('tick99'); } if (p >= 1.04) { pump = 0; p = 0; boom = T; S.bad('อัดลมแรงไป ขวดแตก!', 110, 110); } } if (boom && T - boom > 1000) { boom = null; next(T); }
      stFit(x, 'spump', 22, 200, 30, 58 - (pump ? Math.abs(Math.sin(T / 90)) * 6 : 0)); stFit(x, 'sstand', RK_O[0] - 2, 204, 46, 46);
      const wd = W[i]; if (wd && k < N) { csArrow(x, 344, 34, wd > 0 ? Math.PI / 2 : -Math.PI / 2, 9 + Math.abs(wd) * .25, '#bfe0ee'); wgTxt(x, `${tr('ลม')} ${Math.round(Math.abs(wd) / 2)}`, 344, 58, 14, '#fff'); }
      if (!fly && !boom && k < N) { for (let q = 1; q < 6; q++) cgDot(x, RK_O[0] + Math.cos(a) * (34 + q * 11), RK_O[1] - Math.sin(a) * (34 + q * 11) + q * q * .35, 2.4, '#fff6df', '#2a1a10', 1); x.save(); x.translate(...RK_O); x.rotate(Math.PI / 2 - a); if (pump) x.translate(cgR(-1, 1) * p * 2, 0); stFit(x, 'srocket', 0, 8, 26, 50); x.restore(); wgTxt(x, `${Math.round(a * 57.3)}°`, RK_O[0] + 32, 196, 14, '#ffe28a'); }
      if (boom) for (let q = 0; q < 10; q++) { const u = (T - boom) / 500, z = q * .63; if (u < 1) cgDot(x, RK_O[0] + Math.cos(z) * u * 46, RK_O[1] - 20 + Math.sin(z) * u * 40, 4 * (1 - u) + 1, '#bfe0ee', '#2a1a10', 1); }
      if (fly) { const n = Math.floor((T - fly.t) / 6.6), L = fly.path, q = L[Math.min(n, L.length - 1)]; for (let i2 = Math.max(0, n - 60); i2 < Math.min(n, L.length - 1); i2 += 9) cgDot(x, L[i2][0], L[i2][1], 1 + (i2 - n + 60) / 18, '#d8f0f8cc'); x.save(); x.translate(q[0], q[1]); x.rotate(q[2] + Math.PI / 2); stFit(x, 'srocket', 0, 0, 24, 44, 0, 1); x.restore();
        if (n >= L.length && !fly.end) { fly.end = T; const d = Math.abs(q[0] - TX[k]), v = clamp(1.12 - d / 60, 0, 1); tot += v; ghost = L.filter((_, j) => j % 12 === 0); d < 9 ? S.ok('กลางเป้า!', TX[k], 150, 'coin') : d < 26 ? S.ok('เข้าเป้า', TX[k], 150) : S.bad(q[0] < TX[k] ? 'สั้นไป' : 'ไกลไป', clamp(q[0], 40, 360), 150); FX.play('splash'); } if (fly.end && T - fly.end > 900) next(T); }
      wgBox(x, 10, 30, 18, 104, 8, '#2a1a10e0', '#5a3a20'); x.save(); x.beginPath(); x.roundRect(13, 33, 12, 98, 5); x.clip(); const G1 = x.createLinearGradient(0, 131, 0, 33); G1.addColorStop(0, '#7fc06a'); G1.addColorStop(.7, '#f2c14b'); G1.addColorStop(1, '#d8402f'); x.fillStyle = G1; x.fillRect(13, 131 - 98 * Math.min(1, p), 12, 98); x.restore();
      for (let i2 = 0; i2 < N; i2++) stFit(x, 'srocket', 150 + i2 * 20, 46, 14, 24, i2 < k ? .7 : 0); for (let i2 = 0; i2 < Math.min(k, N); i2++) cgLine(x, [[143 + i2 * 20, 26], [157 + i2 * 20, 44]], '#a5432a', 3);
    } };
};

// ---- 🗺️ the town's own map: put the pin where the place is
const CM_Y = 59, cmSee = y0 => s => { const X = s.x * 4, Y = (s.y - y0) * 4; return X > 14 && X < 386 && Y > 26 && Y < 214 && !(Math.abs(X - 200) < 104 && Y < 66); };   // (nothing under the question is asked for)
CGS.citymap = (g, S) => {
  const all = (G.stations || []).filter(s => s.type === 'door' && s.area === 'town' && !/cstore|pet2|mayorhome|condo/.test(s.id)).map(s => ({ n: s.label.split(' · ')[0].replace(/ \(.*/, ''), x: s.x, y: s.y - 3.6 })), hi = cgMix(all.filter(s => s.y < 57 && cmSee(2)(s))), lo = cgMix([...all, { n: 'สวนสนุก', x: 23, y: 99 }, { n: 'ทะเลสาบ', x: 31, y: 69 }, { n: 'วัด', x: 60, y: 66 }].filter(cmSee(CM_Y))), Q = [...hi.slice(0, 4), ...lo.slice(0, 3)];
  const W = 100, H = 55, Y0 = () => k < 4 ? 2 : CM_Y, at = s => [s.x * 4, (s.y - Y0()) * 4]; let k = 0, pin = null, tot = 0, hold = null;
  const put = (X, Y, T) => { if (pin || k >= Q.length) return; const [a, b] = at(Q[k]), d = Math.hypot(X - a, Y - b) / 4, v = clamp(1.2 - d / 26, 0, 1); tot += v; pin = { X, Y, T, d, v }; d < 6 ? S.ok(d < 3 ? 'เป๊ะ!' : 'ใช่เลย!', a, b - 18, 'coin') : d < 16 ? S.ok('ใกล้แล้ว', a, b - 18) : S.bad('คนละทาง!', a, b - 18); };
  return { say: 'แตะปักหมุดให้ถูกที่ บนแผนที่เมืองเราเอง', secs: 50, bare: 1, sh: [], only: 1, down: (X, Y) => { if (!pin) { hold = [X, Y]; FX.play('click'); } }, move: (X, Y) => { if (hold) hold = [X, Y]; }, up: (X, Y, T) => { if (hold) put(...hold, T); hold = null; }, score: () => tot / Q.length,
    bot: () => { if (pin || k >= Q.length) return null; const [a, b] = at(Q[k]); return ['tap', a + 4, b + 4]; },
    draw(x, T, dt, t) {
      const im = mapArt('town'), y0 = Y0(); x.fillStyle = '#7fae55'; x.fillRect(0, 0, 400, 220); x.imageSmoothingQuality = 'high'; if (im) { const z = im.naturalWidth / 110; x.drawImage(im, 0, y0 * z, W * z, H * z, 0, 0, 400, 220); }
      x.fillStyle = '#e9d9ae38'; x.fillRect(0, 0, 400, 220); for (let i = 1; i < 5; i++) { cgLine(x, [[i * 80, 0], [i * 80, 220]], '#fff8e044', 1); if (i < 3) cgLine(x, [[0, i * 73.3], [400, i * 73.3]], '#fff8e044', 1); }
      const flag = (X, Y, col, z = 1) => { cgLine(x, [[X, Y], [X, Y - 24 * z]], '#2a1d14', 4); cgLine(x, [[X, Y], [X, Y - 24 * z]], '#e9d9ae', 1.6); cgDot(x, X, Y - 27 * z, 7.5 * z, col, '#2a1d14', 2); cgDot(x, X - 2, Y - 29 * z, 2.2 * z, '#ffffffaa'); };
      if (pin) { const [a, b] = at(Q[k]), u = clamp((T - pin.T) / 350, 0, 1); x.setLineDash([5, 5]); cgLine(x, [[pin.X, pin.Y], [pin.X + (a - pin.X) * u, pin.Y + (b - pin.Y) * u]], '#fff6df', 3); x.setLineDash([]); cgDot(x, a, b, 20 + Math.sin(T / 140) * 2, '#ffe28a44', '#ffd23f', 3); flag(pin.X, pin.Y, pin.v > .6 ? '#5aa552' : '#d8402f', 1 + (1 - Math.min(1, (T - pin.T) / 160)) * .5); if (T - pin.T > 1250) { pin = null; k++; if (k >= Q.length) S.fin(tot / Q.length, tot / Q.length > .75 ? 'เจ้าถิ่นตัวจริง!' : ''); else if (k === 4) S.pop('ครึ่งล่างของเมือง', 200, 120); } }
      else if (hold && S.on) { flag(hold[0], hold[1], '#d8402f'); cgDot(x, hold[0], hold[1], 3, '#fff'); }
      if (k < Q.length && t > -.4) { csTag(x, tr(Q[k].n) + ' ' + tr('อยู่ไหน?'), 200, 40, 17); wgTxt(x, `${k + 1}/${Q.length}`, 372, 206, 15, '#fff'); }
    } };
};

// ---- 🎂 sharing a cake: the first cut is there, bring the knife round to the part the child asks for
const CK_C = [128, 118], CK_R = [81, 75];
CGS.cake = (g, S) => {
  const L = [['1/4', .25], ['1/3', 1 / 3], cgMix([['1/2', .5], ['1/6', 1 / 6]])[0], cgMix([['2/5', .4], ['3/8', .375], ['1/5', .2]])[0], cgMix([['2/3', 2 / 3], ['3/4', .75], ['5/8', .625]])[0], ['', cgMix([2, 3, 5, 7])[0] / 12]], N = L.length, A0 = Math.PI / 12; let k = 0, a = 1, drag = 0, cut = null, tot = 0;
  const ang = (X, Y) => { const v = Math.atan2((X - CK_C[0]) / CK_R[0], -(Y - CK_C[1]) / CK_R[1]) - A0; return (v + Math.PI * 4) % (Math.PI * 2); }, pt = (v, r) => [CK_C[0] + Math.sin(v + A0) * CK_R[0] * r, CK_C[1] - Math.cos(v + A0) * CK_R[1] * r];
  const piece = (x, v, on) => { x.beginPath(); x.moveTo(...CK_C); const n = Math.max(2, Math.ceil(v / .1)); for (let i = 0; i <= n; i++) x.lineTo(...pt(v * i / n, 1.6)); x.closePath(); if (on) x.clip(); else { x.rect(0, 0, 400, 220); x.clip('evenodd'); } }, pic = x => stFit(x, 'scake', CK_C[0], CK_C[1] + 97, 183, 186);
  const want = i => L[i][0] || `${Math.round(L[i][1] * 12)} ${tr('ลูก')}`;
  return { say: 'ลากมีดรอบเค้ก แล้วปล่อย ให้ได้ชิ้นเท่าที่เด็กขอ', secs: 55, bare: 1, sh: ['study_a'], only: 1, sayY: 64, down: (X, Y) => { if (cut || k >= N) return; drag = 1; a = ang(X, Y); FX.play('click'); }, move: (X, Y) => { if (drag) a = ang(X, Y); },
    up: (X, Y, T) => { if (!drag) return; drag = 0; if (a < .12 || a > 6.2) return; const p = a / (Math.PI * 2), e = Math.abs(p - L[k][1]), v = clamp(1.15 - e / .11, 0, 1); tot += v; cut = { t: T, a, p, e }; FX.play('stamp'); e < .02 ? S.ok('พอดีเป๊ะ!', 300, 70, 'coin') : e < .06 ? S.ok(p > L[k][1] ? 'เกินนิดนึง' : 'ขาดนิดนึง', 300, 70) : S.bad(p > L[k][1] ? 'ชิ้นใหญ่ไป!' : 'ชิ้นเล็กไป!', 300, 70); }, score: () => tot / N,
    bot: () => { if (cut || k >= N) return null; return ['drag', ...pt(.5, .8), ...pt(L[k][1] * Math.PI * 2, .8)]; },
    draw(x, T, dt, t) {
      jmDraw(x, 'teacher', 200); wgBox(x, 14, 28, 372, 210, 12, '#d9b483', '#8a5a30', 3); x.fillStyle = '#fff'; x.beginPath(); x.ellipse(CK_C[0], CK_C[1] + 10, 102, 88, 0, 0, 7); x.fill(); x.strokeStyle = '#c9b48a'; x.lineWidth = 2; x.stroke();
      const u = cut ? clamp((T - cut.t - 120) / 500, 0, 1) : 0, sh = cut?.a ?? a, mid = sh / 2 + A0;
      if (cut) { x.save(); piece(x, sh, 0); pic(x); x.restore(); x.save(); x.translate(u * (Math.sin(mid) * 14 + 0), -u * Math.cos(mid) * 12); piece(x, sh, 1); pic(x); x.restore(); } else pic(x);
      const line = (v, col) => { cgLine(x, [CK_C, pt(v, 1.17)], '#8a5a30', 5); cgLine(x, [CK_C, pt(v, 1.17)], col, 2.4); }; if (!cut) { if (drag) { x.save(); x.globalAlpha = .3; x.fillStyle = '#e0662f'; x.beginPath(); x.moveTo(...CK_C); const n = Math.ceil(a / .1) + 1; for (let i = 0; i <= n; i++) x.lineTo(...pt(a * i / n, 1.16)); x.closePath(); x.fill(); x.restore(); line(a, '#fff'); } line(0, '#fff'); }
      if (drag) { const [X, Y] = pt(a, .72); x.save(); x.translate(X, Y); x.rotate(a + A0 + Math.PI / 2); stFit(x, 'sknife', -22, 0, 104, 20, 0, 1); x.restore(); }
      if (k < N) { const kid = cgWho(k + 3); cgMan(x, kid, 318, 214 - (cut && cut.e < .03 ? Math.abs(Math.sin((T - cut.t) / 90)) * 10 : 0), 92); wgBox(x, 262, 78, 112, 46, 13, '#fffaf0', '#2a1d14', 2.5); x.beginPath(); x.moveTo(306, 123); x.lineTo(318, 134); x.lineTo(324, 123); x.fillStyle = '#fffaf0'; x.fill(); wgTxt(x, cut ? L[k][0] ? `${Math.round(cut.p * 100)}%` : `${(cut.p * 12).toFixed(1)}` : want(k), 318, 101, L[k][0] || cut ? 27 : 19, cut ? cut.e < .06 ? '#3d7a34' : '#a5432a' : '#47290f', 0); if (!cut && !L[k][0]) wgTxt(x, tr('ขอสตรอว์เบอร์รี'), 318, 66, 13, '#ffe28a'); wgTxt(x, `${k + 1}/${N}`, 46, 48, 15, '#fff'); }
      if (cut && T - cut.t > 1500) { cut = null; k++; a = 1; if (k >= N) S.fin(tot / N, tot / N > .75 ? 'แบ่งได้เป๊ะมาก!' : ''); }
    } };
};

// ---- 🤸 the rubber band: your classmates hold it, you run back and forth over it, higher every time. A longer press = a higher jump
const HP_L = [16, 24, 33, 42, 51, 60, 69, 78], HP_G = 620, HP_V = 240, HP_X = 200, HP_Y = 196;
CGS.hop = (g, S) => {
  const me0 = pplMe(), N = HP_L.length; let k = 0, X = -20, d = 1, y = 0, vy = 0, air = 0, held = 0, miss = 0, fall = 0, wob = 0, over = 0, done = 0, dust = [];
  const H = () => HP_L[Math.min(k, N - 1)], V = () => 92 + k * 7, jump = T => { if (air || fall || k >= N) return; air = 1; vy = HP_V; held = 1; over = 0; dust.push([X, T]); FX.play('whoosh'); };
  return { say: 'แตะเพื่อกระโดด กดค้าง = โดดสูงขึ้น', secs: 60, bare: 1, sh: ['study_a'], only: 1, big: 'กระโดด!', sayY: 74, press: jump, release: () => { held = 0; }, down: (a, b, T) => jump(T), up: () => { held = 0; }, score: () => clamp(k / N - miss * .05, 0, 1),
    bot: () => { if (fall || k >= N) return ['free']; if (!air) { const q = (HP_X - X) * d, lead = V() * (.3 + H() * .0045); return q > 0 && q < lead ? ['hold'] : ['free']; } return y > H() + 16 ? ['free'] : ['hold']; },
    draw(x, T, dt, t) {
      csField(x, 150); const h = H(), bob = k > 3 ? Math.sin(T / 420) * (k - 2) * .8 : 0, h1 = h + bob;
      if (t > 0 && !S.over && !fall) { X += d * V() * dt; if (air) { vy -= HP_G * (held && vy > 0 ? .52 : 1.25) * dt; y += vy * dt; if (y <= 0) { y = 0; air = 0; dust.push([X, T]); } }
        const q = (X - HP_X) * d; if (!over && q > -4 && q < 6) { over = 1; if (y < h1 - 3) { fall = T; miss++; wob = T; S.bad('ติดยาง!', HP_X, 90); } else { done = 1; if (y < h1 + 9) S.ok('เฉียดฉิว!', HP_X, 80 - h * .2, 'zing'); else S.ok('ข้ามแล้ว!', HP_X, 80 - h * .2); } }
        if (d > 0 ? X > 386 : X < 14) { d = -d; over = 0; if (done) { done = 0; k++; if (k >= N) S.fin(clamp(1 - miss * .08, .3, 1), 'แชมป์กระโดดยาง!'); } } }
      if (fall && T - fall > 900) { fall = 0; y = 0; air = 0; X = d > 0 ? 14 : 386; over = 0; held = 0; }
      const w = wob && T - wob < 700 ? Math.sin((T - wob) / 28) * 8 * (1 - (T - wob) / 700) : 0, bx = HP_X, by = HP_Y;   // seen a little from above: one friend behind, one in front
      const A = [bx + 42, by - 26 - h1], B = [bx - 42, by + 8 - h1]; cgMan(x, cgWho(2), bx + 50, by - 24, 82); x.fillStyle = '#0003'; x.beginPath(); x.ellipse(X, HP_Y - 6, 15 - y * .06, 4, 0, 0, 7); x.fill();
      const band = () => { x.lineCap = 'round'; for (const [c, l] of [['#2a1d14', 6.5], ['#e0662f', 3.6]]) { x.strokeStyle = c; x.lineWidth = l; x.beginPath(); x.moveTo(...A); x.quadraticCurveTo(bx + w, (A[1] + B[1]) / 2 + 3, ...B); x.stroke(); } }, me1 = () => { const run = !air && !fall && t > 0; cgMan(x, me0, X, HP_Y - y, 80, 'side', d < 0, run ? Math.floor(T / 85) % 4 : air ? 1 : 0); };
      band(); me1(); cgMan(x, cgWho(5), bx - 54, by + 16, 88, 'back');
      dust = dust.filter(q => T - q[1] < 350); for (const [a, b] of dust) { const u = (T - b) / 350; for (const s of [-1, 1]) cgDot(x, a + s * (6 + u * 16), HP_Y - 2 - u * 5, 4 * (1 - u) + 1, '#efe6cbaa'); }
      for (let i = 0; i < N; i++) wgBox(x, 132 + i * 17, 30, 13, 9, 4, i < k ? '#8cc25a' : i === k ? '#ffd23f' : '#fff6df88', '#2a1a10', 1.5); wgTxt(x, tr(['ข้อเท้า', 'หน้าแข้ง', 'เข่า', 'ต้นขา', 'เอว', 'อก', 'ไหล่', 'หัว'][Math.min(k, N - 1)]), 200, 54, 15, '#fff');
    } };
};
