'use strict';
/* 💼 the office shift: type what the screen asks for, and rest in secret in between: hold the button, let go before the boss sees you. A colleague is no danger.
   (part of game.js: `//#part shiftoffice.js`; frame = shift.js; the jobs = server/shift.js) */
const OF_K = [['doc', 'พิมพ์'], ['folder', 'เก็บแฟ้ม'], ['chart', 'ทำกราฟ'], ['mug', 'ชงกาแฟ']], OF_R = [['cat', 'เล่นมือถือ'], ['chips', 'กินขนม'], ['mirror', 'ส่องกระจก'], ['zmask', 'แอบงีบ']], OF_J = ['งานด่วน', 'ส่งก่อนเที่ยง', 'ลูกค้ารออยู่', 'แก้รอบที่ 7', 'ประชุมบ่ายนี้'];
SFTK.office = {
  name: 'เอาตัวรอดในออฟฟิศ', unit: 'งานเสร็จกับแอบอู้', say: 'ปั่นงานให้ทัน แอบอู้อย่าให้หัวหน้าเห็น', own: 1, slots: [200], h: 200, y1: 288, em: [23, 17.5], walk: .8,
  how: [['doc', 'แตะปุ่มตามลำดับบนจอ'], ['cat', 'กดปุ่มแอบอู้ค้างไว้ ได้แต้มเยอะกว่างาน'], ['mugx', 'เห็นเงาที่ประตู รีบปล่อยปุ่ม โดนจับได้ต้องหยุดงาน']],
  up: [['mug', 'กาแฟเข้มๆ', 'งานแต่ละชิ้นมีเวลาทำนานขึ้น 25%'], ['folder', 'แม่แบบสำเร็จรูป', 'งานแต่ละชิ้นกดน้อยลงหนึ่งปุ่ม'], ['telx', 'เพื่อนช่วยดูต้นทาง', 'เตือนก่อนนานขึ้น บอกด้วยว่าใครมา']],
  desk(g) {
    Object.assign(g, { iw: [0, 0, 0, 0], is: [0, 0, 0, 0], sk: null, sl: 0, sv: 0, sAt: 0, wAt: 0, sn: 0, bs: null, bt: 9e3, lock: 0, tel: 0, telAt: 48e3 }); const F = (i, gd, hair, of) => ({ id: 'of' + i, g: gd, of, lk: npcVary({ hair, shirt: 'white', pants: '#3a3a3a' }, 'of' + i + g.seed, gd) }); g.boss = F('boss', 'm', 'silver', 'tuxedo'); g.mate = F('mate', 'f', 'ginger', 'office');
    g.dk.innerHTML = `<div class="ofK">${OF_K.map(([p, n], i) => `<button data-n="${i}" data-key="${i + 1}">${sftPic(p, 3.4)}<b>${n}</b></button>`).join('')}</div><button class="ofS"><u></u><span></span><b></b></button>`;
    const S = g.dk.querySelector('.ofS'), off = () => { if (g.sl) { g.sl = 0; S.classList.remove('on'); } };
    g.dk.onpointerdown = e => { const n = e.target.closest('[data-n]'); if (g.over || !g.on) return; if (n) { e.preventDefault(); this.type(g, n); } else if (e.target.closest('.ofS')) { e.preventDefault(); try { S.setPointerCapture(e.pointerId); } catch { } this.hold(g, 1); } }; for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) S.addEventListener(n, off); S.oncontextmenu = e => e.preventDefault(); this.rest(g);
  },
  hold(g, on) { const S = g.dk.querySelector('.ofS'); if (on && (g.lock > sftNow() || !g.sk)) return; g.sl = on ? sftNow() : 0; g.used = on || g.used; S.classList.toggle('on', !!on); }, key(g, d) { this.hold(g, d); }, arrow(g, d, on) { if (on && d === 'd') this.pick(g); }, left() { },
  phase(g, ph) { sftBig(g, ['', 'โทรศัพท์ดัง รีบรับนะ', 'งานยาวขึ้น', 'ใกล้เลิกงานแล้ว'][ph]); },
  take(g, s) { const p = s ? g.is : g.iw, q = p[g.ph]++; return sftNext(g, g.ph, g.ph * 100 + (s ? q * 3 + 2 : Math.floor(q / 2) * 3 + q % 2)); },   // (on the server's list every third one is a rest)
  rest(g) { const [p, n] = OF_R[g.sn % 4], S = g.dk.querySelector('.ofS'); S.querySelector('span').innerHTML = sftPic(p, 4.6); S.querySelector('b').innerHTML = `${n}<small>กดค้างไว้</small>`; },
  type(g, b) {
    const c = g.sel, T = sftNow(); if (!c || T < g.lock) return; if (g.sl) return void sftPop(g, 200, 160, 'ปล่อยปุ่มแอบอู้ก่อน', '#ffe7b0', 16); b.classList.remove('hop'); void b.offsetWidth; b.classList.add('hop');
    if (b.dataset.n !== c.sq[c.at]) return sftSlip(g, c, 'ผิดปุ่ม'); c.at++; FX.play('tick99'); if (c.at >= c.sq.length) { c.x = 200; c.py = 150; FX.play('stamp'); sftDone(g, c, c.a); g.sel = null; g.wAt = T + 320; }
  },
  pick(g) { if (!g.tel) return; g.tel = 0; g.telAt = sftNow() - g.t0 + 15e3 + Math.random() * 9e3; FX.play('pop'); sftPop(g, 92, 206, 'รับสายแล้ว', '#c9f0a0', 17); },
  tap(g, x, y) { if (g.tel && Math.hypot(x - 92, y - 236) < 44) this.pick(g); },
  tick(g, dt, t) {
    const T = sftNow(), S = g.dk.querySelector('.ofS'), slow = g.up > 2 ? 1.6 : 1; let c = g.sel, b = g.bs;
    if (!c && T > g.wAt && T > g.lock && G.wsh.ms - t > 2500) { c = g.sel = this.take(g); if (c) { c.at = 0; c.sq = g.up > 1 ? c.a.slice(1) : c.a; c.nm = OF_J[Math.random() * 5 | 0]; FX.play('pop'); } } if (c) { c.left -= dt; if (c.left <= 0) { c.x = 200; sftGone(g, c, 'ส่งงานไม่ทัน', 150); g.sel = null; g.wAt = T + 500; } }
    if (!g.sk && T > g.sAt) { g.sk = this.take(g, 1); g.sv = 0; g.sn++; this.rest(g); FX.play('pop'); }
    if (g.sl && g.sk) { g.sv += dt / 1.9; if (g.sv >= 1) { g.sk.x = 200; g.sk.py = 120; g.sk.left = g.sk.pat; sftDone(g, g.sk, 'slack'); g.sk = null; g.sAt = T + 2600; this.hold(g, 0); } } S.classList.toggle('wait', !g.sk || T < g.lock); S.firstChild.style.transform = `scaleX(${g.sk ? g.sv : 0})`;
    // somebody at the door
    if (!b && t > g.bt && G.wsh.ms - t > 3000) { const boss = g.rush1 || !g.ph || Math.random() < .68; g.rush1 = 0; b = g.bs = { who: boss ? 'boss' : 'mate', st: 'warn', t: 0, x: 351, again: boss && g.ph > 1 && Math.random() < .4 }; FX.play('creak'); if (g.up > 2) sftPop(g, 300, 62, boss ? 'หัวหน้ามา!' : 'แค่เพื่อนร่วมงาน', boss ? '#ffb3a6' : '#c9f0a0', 18); }
    if (b) {
      b.t += dt; const V = b.who === 'boss' ? 118 : 150; if (b.st === 'warn' && b.t > (1.15 - g.ph * .1) * slow) { b.st = 'in'; b.t = 0; FX.play('door'); } else if (b.st === 'in') { b.x -= V * dt; if (b.x <= 206) { b.st = 'look'; b.t = 0; } } else if (b.st === 'look' && b.t > (b.who === 'boss' ? 1.1 + g.ph * .2 : .6)) { b.st = 'out'; b.t = 0; } else if (b.st === 'out') { b.x += V * dt; if (b.again && b.x > 300) { b.again = 0; b.st = 'in'; } if (b.x >= 351) { g.bs = null; g.bt = t + 6800 - g.ph * 900 + Math.random() * 5500; } }
      if (b.who === 'boss' && b.st !== 'warn' && g.sl && T - g.sl > 90 && !b.got) { b.got = 1; const s = g.sk; this.hold(g, 0); g.lock = T + 2400; g.sv = 0; if (s) { s.x = 200; sftGone(g, s, 'โดนจับได้!', 118); g.sk = null; g.sAt = T + 3400; } FX.play('groan'); navigator.vibrate?.(120); g.sorry = T; b.st = 'look'; b.t = -.9; }
    }
    if (g.ph && !g.tel && t > g.telAt) { g.tel = T; g.rg = 0; } if (g.tel) { if (T > g.rg) { g.rg = T + 1100; FX.play('ding'); } if (T - g.tel > 5200) { g.tel = 0; g.telAt = t + 18e3; sftPop(g, 92, 206, 'ไม่มีใครรับสาย', '#ffb3a6', 17); if (!g.bs) { g.bt = t; g.rush1 = 1; } } }
    g.dk.querySelector('.ofK').classList.toggle('off', T < g.lock); sftTip(!g.first || g.n > 9 ? (g.tel && g.first ? 'โทรศัพท์ดัง <b>แตะที่โทรศัพท์</b>' : '') : g.bs?.who === 'boss' && g.used ? 'หัวหน้ามา <b>อย่าเพิ่งอู้</b>' : g.n > 3 && !g.used ? 'กดปุ่ม <b>แอบอู้</b> ค้างไว้ ได้แต้มเยอะกว่า' : 'แตะปุ่ม<b>ตามลำดับ</b>บนจอ');
  },
  // the door must always be seen: the whole width, a taller stage has more wall and more desk
  all: H => H > 300 ? -(H - 300) * .55 : Math.max(0, Math.min(300 - H, 288 - H)), back(g, x, bg) { x.drawImage(bg, 0, 0, 400, 300); const e = g.vy + g.H; if (g.vy < 0) x.drawImage(bg, 0, 0, bg.naturalWidth, 4, 0, g.vy, 400, -g.vy + .5); if (e > 300) x.drawImage(bg, 0, bg.naturalHeight - 5, bg.naturalWidth, 4, 0, 299.5, 400, e - 299); },
  draw(g, x) {
    const T = sftNow(), b = g.bs, c = g.sel, bg = sftImg('office_bg'), sorry = g.sorry && T - g.sorry < 2300;
    if (b?.st === 'warn') { x.save(); x.beginPath(); x.rect(334, 73, 34, 44); x.clip(); x.fillStyle = '#3a4a5ab0'; x.beginPath(); const a = 351 + Math.max(0, .5 - b.t) * 50; x.arc(a, 92, 11, 0, 7); x.rect(a - 15, 102, 30, 30); x.fill(); x.restore(); wgTxt(x, '!', 351, 44 + Math.sin(T / 60) * 2, 30, '#ffcf3f'); }
    if (b && b.st !== 'warn') { x.fillStyle = '#4a3a2a'; x.fillRect(321, 60, 60, 131); }
    if (b && b.st !== 'warn' && chImg) {   // behind the desk and the screen
      const mv = b.st !== 'look'; x.save(); x.beginPath(); x.rect(0, 0, 400, 213); x.clip(); drawCharTo(x, g[b.who], b.x, 193, 138 / CH_REF, mv ? 'side' : 'front', mv ? Math.floor(T / 130) % 4 : 0, b.st === 'in'); x.restore(); if (bg.naturalWidth) { const k = bg.naturalWidth / 400; x.drawImage(bg, 116 * k, 121 * k, 168 * k, 106 * k, 116, 121, 168, 106); }
      if (sorry) sftSay(x, b.x, 47, 'อู้งานเหรอ!'); else if (!mv && b.who === 'boss') sftSay(x, b.x, 47, 'ทำงานกันอยู่ใช่ไหม'); else if (!mv) sftSay(x, b.x, 47, 'กาแฟไหม');
    }
    x.save(); if (g.tel) x.translate(Math.sin(T / 24) * 1.6, 0); sftDraw(x, g.tel ? 'telx' : 'tel', 92, 254, 46); x.restore(); if (g.tel) sftMark(x, 92, 200); sftDraw(x, sorry ? 'mugx' : 'mug', 312, 252, sorry ? 44 : 32);
    x.save(); x.beginPath(); x.rect(124.5, 129.5, 151.5, 87.5); x.clip();
    if (g.sl && g.sk) { x.fillStyle = '#ffd9d1'; x.fillRect(124, 129, 153, 90); const p = OF_R[g.sn % 4][0], a = SFT.at[p], z = 74 / Math.max(a[3], a[4]); x.save(); x.translate(200, 173); x.rotate(Math.sin(T / 170) * .1); sftDraw(x, p, 0, a[4] * z / 2, a[3] * z); x.restore(); }
    else if (T < g.lock) { x.fillStyle = '#5a6672'; x.fillRect(124, 129, 153, 90); wgTxt(x, window.tr ? tr('โดนดุอยู่...') : 'โดนดุอยู่...', 200, 173, 19, '#fff'); }
    else if (c) {
      x.fillStyle = '#4a7a9a'; x.fillRect(124, 129, 153, 20); x.fillStyle = '#fff'; x.font = `700 12.5px ${WG_F}`; x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillText(window.tr ? tr(c.nm) : c.nm, 131, 139.5); if (c.vip) sftDraw(x, 'star', 266, 147, 16);
      const n = c.sq.length, w = Math.min(34, 146 / n), l = 200 - w * (n - 1) / 2; for (let i = 0; i < n; i++) { const X = l + i * w, on = i === c.at; if (on) { x.fillStyle = '#fff'; x.strokeStyle = '#e59a1f'; x.lineWidth = 3; x.beginPath(); x.roundRect(X - w / 2 + 1.5, 158, w - 3, 36, 6); x.fill(); x.stroke(); } const p = OF_K[c.sq[i]][0], a = SFT.at[p], z = (w - 7) / Math.max(a[3], a[4]); x.globalAlpha = i < c.at ? .25 : 1; sftDraw(x, p, X, 176 + a[4] * z / 2, a[3] * z); x.globalAlpha = 1; }
      const q = Math.max(0, c.left / c.pat); x.fillStyle = '#0002'; x.fillRect(132, 204, 136, 6); x.fillStyle = q < .33 ? '#ee6b3b' : '#5f9f3c'; x.fillRect(132, 204, 136 * q, 6);
    } x.restore();
  },
};
