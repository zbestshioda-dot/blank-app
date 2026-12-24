'use strict';
/* 🎸 the street musician: people walk by with a tune in mind. Play it and they stop; press on the beat and they are happy sooner, then a coin lands in the hat. Shoo the dog, put the umbrella up when it rains.
   (part of game.js: `//#part shiftbeggar.js`; frame = shift.js; who comes and what they like = server/shift.js) */
const BG_T = { gtr: ['กีตาร์', 'อยากร้องเพลงตาม'], khaen: ['แคน', 'คิดถึงบ้านที่อีสาน'], drums: ['กลอง', 'อยากเต้นจัง'], flute: ['ขลุ่ย', 'อยากฟังเพลงเย็นๆ'] }, BG_S = [52, 104, 150, 250, 296, 348], bgS = i => 200 + (BG_S[i] - 200) * Math.min(1, (170 - SFT.vx) / 148) /* a narrow stage: closer together */, BG_B = 820;   // where listeners stand; a beat in ms
SFTK.beggar = {
  name: 'เปิดหมวกริมถนน', unit: 'คนที่ถูกใจเพลง', say: 'เล่นเพลงให้ถูกใจคนที่เดินผ่าน', own: 1, slots: [200], h: 210, y1: 292, em: [23, 17.5], walk: 1,
  how: [['gtr', 'ดูว่าคนเดินผ่านอยากฟังอะไร แล้วเลือกเครื่องดนตรี'], ['gcoin', 'กดดีดให้ตรงจังหวะ คนฟังถูกใจเร็วขึ้น'], ['pup1', 'หมามาคาบหมวก แตะที่หมาเพื่อไล่ ฝนตกให้กางร่ม']],
  up: [['hat1', 'เสื่อนั่งฟังเพลง', 'คนเดินผ่านช้าลง 25%'], ['drums', 'ลำโพงเก่า', 'คนฟังถูกใจเร็วขึ้น 30%'], ['khaen', 'ป้ายขอเพลง', 'บอกเครื่องดนตรีให้เห็นเลย']],
  desk(g) {
    Object.assign(g, { ws: [], cur: 'gtr', nx: 0, bn: 0, hit: -1, sw: 0, dog: null, dt: 24e3, hat: 1, umb: 0, rain: 0, rt: 0, fly: [], note: [], coin: 0 });
    g.dk.innerHTML = `<div class="bgI">${Object.entries(BG_T).map(([k, n], i) => `<button data-n="${k}" data-key="${i + 1}" class="${i ? '' : 'on'}">${sftPic(k, 3.8)}<b>${n[0]}</b></button>`).join('')}</div><div class="bgB"><button data-b="1"><i></i><b>ดีด!</b></button><button data-u="1" disabled>${sftPic('brolly', 3.6)}<b>กางร่ม</b></button></div>`;
    g.dk.onpointerdown = e => { const n = e.target.closest('[data-n]'), b = e.target.closest('[data-b]'), u = e.target.closest('[data-u]'); if (!n && !b && !u || g.over || !g.on) return; e.preventDefault(); if (n) this.swap(g, n.dataset.n); else if (b) this.beat(g); else this.brolly(g); };
  },
  key(g, d) { if (d && g.on && !g.over) this.beat(g); }, arrow(g, d, on) { if (!on) return; if (d === 'u') this.brolly(g); if (d === 'd') this.shoo(g); }, left() { },
  phase(g, ph) { sftBig(g, ['', 'คนเริ่มเยอะ', 'ฟังดีๆ ว่าเขาอยากฟังอะไร', 'ตลาดเลิก คนกลับบ้าน'][ph]); if (ph > 1) g.rt = sftNow() + 5000 + Math.random() * 9000; },
  swap(g, k) { if (k === g.cur) return; const T = sftNow(); for (const c of g.ws) if (c.st === 'hear') { if (c.joy > .15) { sftGone(g, c, 'กำลังเพลินเลย!', c.y - 104); c.st = 'off'; } else c.st = 'wait'; g.sp[c.spot] = 0; } g.cur = k; g.sw = T; g.used = 1; FX.play('strum', [k, 0]); g.dk.querySelectorAll('[data-n]').forEach(b => b.classList.toggle('on', b.dataset.n === k)); },
  beat(g) {
    const T = sftNow(), q = (T - g.t0) / BG_B, n = Math.round(q), ok = Math.abs(q - n) < .23 && g.hit !== n, b = g.dk.querySelector('[data-b]'), L = g.ws.filter(c => c.st === 'hear'); b.classList.remove('bgOk', 'bgNo'); void b.offsetWidth; b.classList.add(ok ? 'bgOk' : 'bgNo');
    if (g.hit === n) return; g.hit = n; if (!ok) return void FX.play('tick99'); FX.play('strum', [g.cur, n + 2]); g.beats = (g.beats || 0) + 1; for (let i = 0; i < 3; i++) g.note.push({ x: 200 + (i - 1) * 26, t: T + i * 60, l: i % 2 }); for (const c of L) c.joy += .15 * (g.up > 1 ? 1.3 : 1);
  },
  brolly(g) { if (!g.rain || g.umb) return; g.umb = 1; FX.play('fwup'); g.dk.querySelector('[data-u]').classList.remove('todo'); g.dk.querySelector('[data-u]').disabled = true; },
  shoo(g) { const d = g.dog; if (!d || d.st === 'off') return; if (d.st === 'run') { g.hat = 1; sftPop(g, d.x, 220, 'ได้หมวกคืนแล้ว', '#c9f0a0', 17); } d.st = 'off'; d.v = (d.x < 200 ? -1 : 1) * 210; FX.play('pet', ['dog', .8]); g.shood = 1; },
  tap(g, x, y) { const d = g.dog; if (d && d.st !== 'off' && Math.abs(x - d.x) < 52 && y > 205) this.shoo(g); },
  tick(g, dt, t) {
    const T = sftNow(), q = (T - g.t0) / BG_B, n = Math.floor(q); g.sp = g.sp || []; if (n !== g.bn && t > 0) { g.bn = n; if (g.hit !== n) FX.play('strum', [g.cur, n]); } g.dk.querySelector('.bgB i').style.transform = `scale(${1 + (1 - (q - n)) * .55})`;
    if (T > g.nx && g.ws.filter(c => c.st === 'wait' || c.st === 'hear').length < g.X.n[g.ph] && G.wsh.ms - t > 6000) { const c = sftNext(g); if (c) { const s = Math.random() < .5 ? -1 : 1; Object.assign(c, { p: sftWho(g, c), x: 200 + s * 235, y: 190 + Math.random() * 14, d: -s, joy: 0, v: 470 / c.pat }); c.st = 'wait'; g.ws.push(c); g.nx = T + 900 + Math.random() * 900; } }
    const L = g.ws.filter(c => c.st === 'hear'), wet = g.rain && !g.umb, rate = .15 * (g.up > 1 ? 1.3 : 1) * (1 + .15 * Math.max(0, L.length - 1));
    for (const c of g.ws) {
      if (c.st === 'wait') {
        c.left -= dt; c.x += c.d * c.v * (wet ? 1.7 : 1) * dt; const go = i => (bgS(i) - c.x) * c.d > -6; if (c.a === g.cur && !wet && T - g.sw > 250 && Math.abs(c.x - 200) < 195) { const s = BG_S.map((_, i) => i).filter(i => !g.sp[i] && go(i)).sort((a, b) => Math.abs(bgS(a) - c.x) - Math.abs(bgS(b) - c.x))[0]; if (s !== undefined) { c.st = 'hear'; c.spot = s; g.sp[s] = 1; FX.play('pop'); } }
        if (Math.abs(c.x - 200) > 245) c.gone = 1;
      } else if (c.st === 'hear') { const a = bgS(c.spot) - c.x; c.mv = Math.abs(a) > 2; if (c.mv) c.x += Math.sign(a) * Math.min(Math.abs(a), 75 * dt); if (!wet) c.joy += rate * dt; else if (T - g.rain > 3200) { g.sp[c.spot] = 0; c.st = 'wait'; } if (c.joy >= 1) { if (!g.hat) { c.joy = .98; continue; } g.sp[c.spot] = 0; g.fly.push({ x: c.x, y: c.y - 50, t: T }); c.py = c.y - 100; sftDone(g, c, c.a); c.st = 'off'; c.ok = 1; } }
      else { c.x += c.d * 95 * dt; if (Math.abs(c.x - 200) > 245) c.gone = 1; }
    }
    g.ws = g.ws.filter(c => !c.gone); g.fly = g.fly.filter(f => { if (T - f.t < 420) return true; FX.play('coin'); g.coin++; return false; }); g.note = g.note.filter(o => T - o.t < 1100);
    // the dog and the rain
    if (!g.dog && t > g.dt && G.wsh.ms - t > 7000) { const s = Math.random() < .5 ? -1 : 1; g.dog = { x: 200 + s * 235, v: -s * (62 + g.ph * 9), st: 'come', f: 0 }; FX.play('pet', ['dog', .4]); } const d = g.dog;
    if (d) { d.x += d.v * dt; d.f += dt * Math.abs(d.v) / 14; if (d.st === 'come' && Math.abs(d.x - 200) < 24) { if (g.hat) { g.hat = 0; d.st = 'run'; d.v = Math.sign(d.v) * 112; FX.play('whoosh'); sftPop(g, 200, 220, 'หมาคาบหมวก!', '#ffb3a6', 19); } else d.st = 'off'; } if (Math.abs(d.x - 200) > 240) { if (d.st === 'run') { send({ t: 'sh', op: 'slip', i: -1 }); g.combo = 0; sftHud(g); FX.play('fail'); g.back = T + 2500; } g.dog = null; g.dt = t + 15e3 - g.ph * 1500 + Math.random() * 7e3; } }
    if (!g.hat && !g.dog && T > (g.back || 0)) { g.hat = 1; g.coin = 0; } const U = g.dk.querySelector('[data-u]');
    if (g.rt && T > g.rt && !g.rain) { g.rain = T; g.rt = 0; g.umb = 0; U.disabled = false; U.classList.add('todo'); FX.play('splash'); sftPop(g, 200, 120, 'ฝนตก!', '#cfe8ff', 22); } if (g.rain && T - g.rain > 11e3) { g.rain = 0; g.umb = 0; U.disabled = true; U.classList.remove('todo'); }
    sftTip(!g.first ? '' : g.dog && g.dog.st !== 'off' && !g.shood ? '<b>แตะที่หมา</b>เพื่อไล่' : wet ? 'ฝนตก กด <b>กางร่ม</b>' : g.n > 8 ? '' : !L.length ? 'ดูเหนือหัว แล้วเลือก<b>เครื่องดนตรี</b>ที่เขาอยากฟัง' : 'กด <b>ดีด</b> ตอนวงกลมหดเข้ามาพอดี');
  },
  draw(g, x) {
    const T = sftNow(), H = 104, sh = (a, b, w) => { x.fillStyle = '#5a4a3a33'; x.beginPath(); x.ellipse(a, b - 1, w, w * .24, 0, 0, 7); x.fill(); }, bob = Math.abs(Math.sin((T - g.t0) / BG_B * Math.PI));
    for (const c of g.ws.slice().sort((a, b) => a.y - b.y)) { const mv = c.st !== 'hear' || c.mv, hop = c.st === 'hear' && !c.mv ? bob * -4 : 0; sh(c.x, c.y, 17); if (chImg) drawCharTo(x, c.p, c.x, c.y + hop, H / CH_REF, mv ? 'side' : 'front', mv ? Math.floor(T / 140) % 4 : 0, mv ? (c.st === 'hear' ? bgS(c.spot) < c.x : c.d < 0) : false); }
    const me1 = { ...pplMe(), of: 'beggar' }, py = 252; x.fillStyle = '#9a6a45'; x.strokeStyle = '#5b3820'; x.lineWidth = 2; x.beginPath(); x.ellipse(200, py + 2, 56, 13, 0, 0, 7); x.fill(); x.stroke(); if (chImg) drawCharTo(x, me1, 200, py - bob * 1.5, 112 / CH_REF, 'front', 0, false, true);
    const I = g.cur, A = { gtr: [204, 250, 25, -.95], khaen: [204, 236, 14, .12], drums: [200, 262, 56, 0], flute: [212, 224, 36, .1] }[I], a = SFT.at[I], w = A[2], h = w * a[4] / a[3], hit = g.hit === Math.round((T - g.t0) / BG_B) ? .05 : 0; x.save(); x.translate(A[0], A[1] - (I === 'drums' ? 0 : 14)); x.rotate(A[3] + Math.sin(T / 130) * (.02 + hit)); if (I === 'drums') sftDraw(x, I, 0, 4, w); else sftDraw(x, I, 0, h / 2, w); x.restore();
    if (g.umb) sftDraw(x, 'brolly', 200, 238, 128);
    if (g.hat) { sh(200, 289, 20); sftDraw(x, ['hat0', 'hat1', 'hat2', 'hat3'][Math.min(3, Math.ceil(g.coin / 9))], 200, 291, 52); }
    for (const f of g.fly) { const q = Math.min(1, (T - f.t) / 420); sftDraw(x, 'gcoin', f.x + (200 - f.x) * q, f.y + (276 - f.y) * q - Math.sin(q * Math.PI) * 46, 15); }
    const d = g.dog; if (d) { sh(d.x, 288, 30); x.save(); x.translate(d.x, 288 - Math.abs(Math.sin(d.f)) * 3); if (d.v < 0) x.scale(-1, 1); sftDraw(x, d.st === 'run' ? 'pup1' : 'pup0', 0, 0, 74); x.restore(); if (d.st !== 'off') sftMark(x, d.x, 226); }
    for (const c of g.ws) { const y = c.y - H - 4; if (c.st === 'wait' && Math.abs(c.x - 200) < 205) sftSay(x, c.x, y, c.w && g.up < 3 && BG_T[c.a][1], c.a, c.vip); if (c.st === 'hear') { x.fillStyle = '#3a2412'; x.beginPath(); x.roundRect(c.x - 23, y - 9, 46, 11, 5); x.fill(); x.fillStyle = '#ff8f7a'; x.beginPath(); x.roundRect(c.x - 21, y - 7, Math.max(4, 42 * Math.min(1, c.joy)), 7, 3); x.fill(); if (c.vip) sftDraw(x, 'star', c.x, y - 9, 18); } }
    for (const o of g.note) { const q = (T - o.t) / 1100; if (q < 0) continue; x.globalAlpha = 1 - q; const X = o.x + Math.sin(q * 7 + o.x) * 9, Y = 158 - q * 58; x.fillStyle = '#fff3b0'; x.strokeStyle = '#3a2412'; x.lineWidth = 2; x.beginPath(); x.rect(X + 3, Y - 17, 2.6, 17); x.ellipse(X, Y, 5.4, 4, -.3, 0, 7); x.stroke(); x.fill(); x.globalAlpha = 1; }
    if (g.rain) { x.fillStyle = '#2a3a5a30'; x.fillRect(g.vx, g.vy, 400, 300); x.strokeStyle = '#d8ecffa0'; x.lineWidth = 1.6; x.beginPath(); for (let i = 0; i < 46; i++) { const a = (i * 97 + T * .05) % 420 - 10, b = (i * 61 + T * .62) % 320 - 10; x.moveTo(a, b); x.lineTo(a - 3, b + 12); } x.stroke(); }
  },
};
