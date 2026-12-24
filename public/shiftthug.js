'use strict';
/* 😎 the strong arm: an arm-wrestling table. The rival shows what comes next: a puff of breath = he throws himself in (hold with the palm), an arrow = he twists (counter with the fist), sweat = he is tired (push, push, push).
   Right answers lean the arms his way, a slip leans them yours. Beat one and a stronger one sits down. (part of game.js: `//#part shiftthug.js`; frame = shift.js; the tells = server/shift.js) */
const TH_T = { palm: ['puff', 'รับแรง', 'เขากำลังโหม'], fist: ['turnb', 'สวนกลับ', 'เขากำลังบิดข้อ'], push: ['sweat', 'ดันรัวๆ', 'เขาหมดแรงแล้ว'] }, TH_N = [5, 6, 7, 8], TH_X = [122, 278];   // answer: [the tell, the button, in words]; taps a push takes; where the two sit
SFTK.thug = {
  name: 'ดวลงัดข้อ', unit: 'จังหวะที่แก้ได้', say: 'อ่านท่าคู่แข่งแล้วงัดให้ล้ม', own: 1, slots: [200], h: 226, y1: 268, em: [23, 12], walk: 1,
  how: [['puff', 'เห็นควัน เขากำลังโหม ให้กดรับแรง'], ['turnb', 'เห็นลูกศร เขากำลังบิดข้อ ให้กดสวนกลับ'], ['sweat', 'เห็นเหงื่อ เขาหมดแรงแล้ว ให้ดันรัวๆ']],
  up: [['chili', 'พริกขี้หนู', 'มีเวลาอ่านท่านานขึ้น 25%'], ['balm', 'ยาหม่อง', 'พลาดแล้วแขนเอียงแค่ครึ่งเดียว'], ['champ', 'เข็มขัดแชมป์', 'หลอกท่าคุณไม่ได้อีก']],
  desk(g) {
    Object.assign(g, { riv: null, lv: 0, p: 0, v: 0, tl: null, nt: 0, win: 0 });
    g.dk.innerHTML = `<div class="thB">${Object.entries(TH_T).map(([k, [p, n]], i) => `<button data-a="${k}" data-key="${i + 1}">${sftPic({ palm: 'palm', fist: 'fist', push: 'arm1' }[k], 4.4)}<b>${n}</b><u>${sftPic(p, 2)}</u></button>`).join('')}</div>`;
    g.dk.onpointerdown = e => { const b = e.target.closest('[data-a]'); if (!b || g.over || !g.on) return; e.preventDefault(); b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit'); this.press(g, b.dataset.a); };
  },
  key(g, d) { if (d) this.press(g, 'push'); }, arrow(g, d, on) { if (on && d !== 'u') this.press(g, { l: 'palm', d: 'fist', r: 'push' }[d]); }, left() { },
  phase(g, ph) { sftBig(g, ['', 'คู่แข่งเริ่มไวขึ้น', 'ระวังเขาหลอกท่า', 'ยกชิงแชมป์'][ph]); },
  press(g, k) {
    const c = g.tl, T = sftNow(); if (!g.on || g.over || !c) return void FX.play('tick99'); if (k !== c.a) return this.miss(g, k === 'push' ? 'ดันผิดจังหวะ!' : 'แก้ผิดท่า!');
    if (k === 'push') { c.hits = (c.hits || 0) + 1; g.p += .025; FX.play('chop'); if (c.hits < c.need) return; }
    c.left = c.pat * Math.max(0, 1 - (T - c.at) / c.ms); c.x = TH_X[0]; c.py = 78; g.tl = null; g.nt = T + 480 + Math.random() * 420; g.p += .34 / (1 + g.lv * .07); g.good = T; FX.play(k === 'fist' ? 'snap' : 'stamp'); navigator.vibrate?.(18); sftDone(g, c, c.a);
  },
  miss(g, why) { const c = g.tl, T = sftNow(); g.tl = null; c.x = TH_X[0]; sftGone(g, c, why, 78); c.st = 'off'; g.p -= .3 * (1 + g.lv * .04) * (g.up > 1 ? .5 : 1); g.nt = T + 750 + Math.random() * 350; g.bad = T; navigator.vibrate?.(50); },
  tick(g, dt, t) {
    const T = sftNow(), left = G.wsh.ms - t; let r = g.riv;
    if (!r) { if (left < 4000) return; r = g.riv = { p: sftFolk('thug' + g.lv + g.seed, g.lv % 3 === 2 ? 'f' : 'm'), x: 460, st: 'in', t: T }; g.p = 0; }
    if (r.st === 'in') { r.x = Math.max(TH_X[1], r.x - 210 * dt); if (r.x === TH_X[1]) { r.st = 'duel'; g.nt = T + 650; FX.play('invite'); if (g.lv) sftPop(g, 200, 118, `คนที่ ${g.lv + 1}`, '#fff3b0', 22); } }
    else if (r.st === 'out') { if (T - r.t > 1100) r.x += 230 * dt; if (r.x > 470) g.riv = null; }
    else if (r.st === 'set') { g.p *= Math.exp(-5 * dt); if (T - r.t > 1000) { r.st = 'duel'; g.nt = T + 400; } }
    else {
      if (!g.tl && T > g.nt && left > 2600 && g.idx[g.ph] < 90) { const c = g.tl = sftNext(g); if (c) { const push = c.a === 'push'; Object.assign(c, { at: T, need: TH_N[g.ph], ms: c.pat * 100 + (push ? 1100 : 0), sw: c.f && g.up < 3 ? T + 560 : 0 }); if (c.sw) c.ms += 560; FX.play(push ? 'plop' : 'whoosh'); } }
      if (g.tl && T > g.tl.at + g.tl.ms) this.miss(g, 'ช้าไป!'); if (!g.tl || g.tl.a !== 'push') g.p -= .012 * (1 + g.lv * .25) * dt;
      if (g.p >= 1) { g.p = 1; g.tl = null; const w = sftNext(g, g.ph, g.ph * 100 + 90 + g.lv % 9); if (w && !w.used) { w.x = 200; w.py = 130; sftDone(g, w, 'win'); w.st = 'off'; } r.st = 'out'; r.t = T; g.lv++; g.win++; sftBig(g, 'ล้มแล้ว!', `ชนะ ${g.win} คน`); FX.play('medal'); }
      else if (g.p <= -1) { g.p = -1; if (g.tl) { g.tl.st = 'off'; send({ t: 'sh', op: 'lost', i: g.tl.i }); g.tl = null; } r.st = 'set'; r.t = T; sftBig(g, 'แพ้ยกนี้', 'ตั้งแขนใหม่'); FX.play('lose'); }
    }
    g.v += (g.p - g.v) * Math.min(1, dt * 9);
    const a = g.tl && !(g.tl.sw && T < g.tl.sw) ? g.tl.a : ''; sftTip(!g.first || g.n > 9 || !a ? '' : `${TH_T[a][2]} กด <b>${TH_T[a][1]}</b>`);
  },
  draw(g, x) {
    const T = sftNow(), r = g.riv, shake = g.tl ? Math.sin(T / 34) * 1.2 : 0, tilt = g.v * 9;
    x.save(); x.beginPath(); x.rect(g.vx - 5, g.vy - 5, 410, 181.5 - g.vy + 5); x.clip();
    if (chImg) { drawCharTo(x, { ...pplMe(), of: 'thug' }, TH_X[0] + tilt + shake, 226, 150 / CH_REF, 'side', 0, false); if (r) { const mv = r.st === 'in' || r.st === 'out' && T - r.t > 1100; drawCharTo(x, r.p, r.x + (mv ? 0 : tilt - shake), 226 + (r.st === 'out' && !mv ? 14 : 0), (150 + Math.min(14, g.lv * 2)) / CH_REF, 'side', mv ? Math.floor(T / 130) % 4 : 0, r.st !== 'out' || !mv); } }
    x.restore(); if (!r) return;
    if (r.st !== 'in' && !(r.st === 'out' && T - r.t > 1100)) {   // the two arms: mine on the left; they lean together
      const arm = (n, a, m) => { const [, , , w, h] = SFT.at[n], H = 104; x.save(); x.translate(a, 0); x.rotate(m * .2); x.scale(m, 1); sftDraw(x, n, 4, 4, H * w / h); x.restore(); };
      x.fillStyle = '#3a200f44'; x.beginPath(); x.ellipse(200 + g.v * 30, 232, 66, 9, 0, 0, 7); x.fill(); x.save(); x.translate(200, 231); x.rotate(g.v * .98 + shake * .008); if (SFT.at) { arm(g.lv > 1 ? 'arm1' : 'arm0', 27, -1); arm('arm1', -27, 1); } x.restore();
    }
    const B = 118, bx = 200 - B / 2; x.fillStyle = '#3a2412'; x.beginPath(); x.roundRect(bx - 3, 246, B + 6, 13, 6); x.fill(); x.fillStyle = '#d8593a'; x.beginPath(); x.roundRect(bx, 249, B, 7, 3); x.fill(); x.fillStyle = '#8cc25a'; x.beginPath(); x.roundRect(bx, 249, Math.max(3, B * (g.v + 1) / 2), 7, 3); x.fill(); x.fillStyle = '#fff6e0'; x.fillRect(bx + B * (g.v + 1) / 2 - 1.5, 246, 3, 13);
    if (r.st === 'out') sftDraw(x, 'dizzy', r.x, 92 + Math.sin(T / 160) * 3, 62);
    const c = g.tl; if (!c) return; const f = c.sw && T < c.sw, a = f ? c.f : c.a, k = Math.max(0, 1 - (T - c.at) / c.ms), X = TH_X[1] + 46, Y = Math.max(g.vy + 36, 74), z = 1 + Math.max(0, 1 - (T - (c.sw && !f ? c.sw : c.at)) / 160) * .35;
    x.save(); x.translate(X, Y); x.scale(z, z); x.fillStyle = '#fff6e0'; x.beginPath(); x.arc(0, 0, 27, 0, 7); x.fill(); x.lineWidth = 7; x.strokeStyle = '#3a2412'; x.stroke(); x.lineWidth = 4; x.strokeStyle = k < .35 ? '#ff6a45' : '#ffcf3f'; x.beginPath(); x.arc(0, 0, 27, -Math.PI / 2, -Math.PI / 2 + k * Math.PI * 2); x.stroke(); { const n = TH_T[a][0], [, , , w, h] = SFT.at[n], q = 38 / Math.max(w, h); sftDraw(x, n, 0, h * q / 2, w * q); } x.restore();
    if (c.a === 'push' && !f) wgTxt(x, `${c.hits || 0}/${c.need}`, TH_X[0], Math.max(g.vy + 30, 80), 24, '#fff3b0');
  },
};
