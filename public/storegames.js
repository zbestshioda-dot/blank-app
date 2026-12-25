'use strict';
/* 🏪 the two games of the convenience store, drawn on one canvas each (tall on a phone held upright, wide when it lies down).
   🧾 jgCash: a customer puts things on the counter, a finger sweeps them past the scanner, the change comes out of the real cash drawer, note by note.
   📦 jgStock: things pop out of the box: onto the shelf they belong to, spoiled ones into the bin; a full shelf sells out, customers wait for what is missing.
   Score, pay and time check stay on the server (JOBGAMES). Pictures: tools/cut_shift.py (sgoods, sthings). (part of game.js: `//#part storegames.js`) Look = the "🏪 Store games" block at the end of style.css */
const ST_G = { gwater: [10, 14], gmilk: [15, 25], gcoffee: [30, 45], gjuice: [12, 20], gbread: [25, 38], gnoodle: [13, 18], gchips: [20, 32], gchoc: [18, 29], gsoap: [16, 24], gshamp: [45, 69], gtissue: [12, 22], gpaste: [35, 49] };   // what it costs, from – to
const ST_ROW = [['gwater', 'gmilk', 'gcoffee', 'gjuice'], ['gbread', 'gnoodle', 'gchips', 'gchoc'], ['gsoap', 'gshamp', 'gtissue', 'gpaste']], ST_BAD = ['xcan', 'xmilk', 'xchips', 'xbread'], ST_LBL = ['เครื่องดื่ม', 'ของกิน', 'ของใช้'];
const ST_CASH = [['note1000', 1000], ['note500', 500], ['note100', 100], ['note50', 50], ['note20', 20], ['coin10', 10], ['coin5', 5], ['coin2', 2], ['coin1', 1]];
const stWide = () => innerWidth > innerHeight && innerHeight < 620;
const stFit = (x, n, cx, by, w, h, a = 0, c = 0) => { const s = SFT.at?.[n]; if (!s) return; const k = Math.min(w / s[3], h / s[4]), W = s[3] * k, H = s[4] * k; if (!a && !c) return sftDraw(x, n, cx, by, W); x.save(); x.translate(cx, c ? by : by - H / 2); x.rotate(a); sftDraw(x, n, 0, H / 2, W); x.restore(); };   // as big as fits; c = by is the middle
const stPop = (x, fx, T) => { for (let i = fx.length - 1; i >= 0; i--) { const [s, X, Y, col, t, z = 18] = fx[i], u = (T - t) / 900; if (u > 1) { fx.splice(i, 1); continue; } if (u < 0) continue; x.globalAlpha = 1 - u * u * u; mgSay(x, s, X, Y - u * 26, z, col); x.globalAlpha = 1; } };
function stOpen(g, note, H, wW, wH, extra = '') {   // the canvas, and where a finger is on it
  const w = stWide(), W = w ? wW : 400, h = w ? wH : H; $('#mgBody').innerHTML = jgHead(g, extra) + `<div class="stw${w ? ' wide' : ''}" style="--r:${W / h}"><canvas width="${W * 2}" height="${h * 2}"></canvas></div><div class="sub">${note}</div>`;
  const c = $('#mgBody .stw canvas'); return { w, W, h, c, x: c.getContext('2d'), xy: e => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * h / r.height]; } };
}
// what this customer buys and pays with; how: '' plain, 'rush' in a hurry, 'coin' wants coins only, 'even' has the exact money
function stBill(r, i, how) {
  for (;;) {
    const n = Math.min(4, 2 + Math.floor(r() * (i > 3 ? 3 : 2))), it = Array.from({ length: n }, () => { const k = Object.keys(ST_G)[Math.floor(r() * 12)], [a, b] = ST_G[k]; return { n: k, p: a + Math.floor(r() * (b - a + 1)) }; }), sum = it.reduce((t, q) => t + q.p, 0);
    const pay = how === 'even' ? sum : [20, 50, 100, 500, 1000].filter(v => v > sum).slice(0, how === 'coin' || i < 3 ? 1 : 3).sort(() => r() - .5)[0], ch = pay - sum; let left = ch, k = 0;
    for (const [, v] of ST_CASH) if (how !== 'coin' || v < 20) while (left >= v) { left -= v; k++; }
    if (k <= (i < 3 ? 5 : 7) && (how !== 'coin' || ch < 50)) return { it, sum, pay, ch };
  }
}
function jgCash(g) {
  const V = stOpen(g, 'ปาดของผ่านเครื่องสแกน แล้วแตะเงินในลิ้นชักให้ครบเงินทอน (หยิบเกิน -3 วิ)', 500, 800, 300, ' · ลูกค้า <b id="stN">1</b>/10'), { x, c, w } = V, TX = w ? 400 : 0, TY = w ? 0 : 200, S = w ? 200 : 140, fx = [], fly = [], big = w ? 1.18 : 1;   // S = the counter's back edge
  let cu = null, old = null, n = 0, row = 0, down = 0, flash = [], line = Array.from({ length: 3 }, () => spoMake(g.r, 2, 'mask').L[0].p);
  const say = (s, X, Y, col, z) => fx.push([tr(s), X, Y, col, performance.now(), z]);
  const next = () => {
    if (JG.cur !== g) return; if (g.score >= 10) { g.endWhy = 'คิดเงินครบ 10 คน ร้านนี้ขาดคุณไม่ได้!'; return jgFinish(g); }
    const q = g.r(), how = n < 2 ? '' : q < .22 ? 'rush' : q < .42 ? 'coin' : q < .52 ? 'even' : '', b = stBill(g.r, n, how); line.push(spoMake(g.r, 2, 'mask').L[0].p);
    cu = { ...b, how, p: line.shift(), st: 'in', t: performance.now(), got: 0, seen: 0, tray: [], lim: how === 'rush' ? 9000 : 11000, hide: n > 4 && how === '' }; cu.it.forEach((o, i) => { o.x = 34 + i * 40; o.st = 0; }); n++; const e = $('#stN'); if (e) e.textContent = g.score + 1; FX.play('pop');
  };
  const bye = (ok, T) => { old = { p: cu.p, t: T, ok }; cu = null; setTimeout(next, 420); };
  const scan = o => { if (cu.st !== 'scan' || o.st) return; o.st = 1; o.t = performance.now(); };
  const paid = T => {   // the last piece is in the tray: is it right?
    const q = T - cu.t0 < cu.lim * .6, tip = q ? 2000 : 0; g.score++; row++; g.end += tip + (row % 3 ? 0 : 3000); FX.play('coin'); say(cu.how === 'even' ? 'จ่ายพอดี!' : q ? 'ไว! +2 วิ' : 'ทอนถูก!', 215, S - 92, q ? '#ffe28a' : '#b8f09a', 21); if (row % 3 === 0) { say(`${tr('ถูกติดกัน')} ${row} · +3 ${tr('วิ')}`, 215, S - 66, '#9be36a', 16); FX.play('chime'); } jgScore(g); bye(1, T);
  };
  const take = i => {
    const T = performance.now(); if (!cu || cu.st !== 'pay' || i < 0) return; const [nm, v] = ST_CASH[i], sent = cu.tray.reduce((t, q) => t + q.v, 0), no = cu.how === 'coin' && v >= 20; flash = [i, T, no || sent + v > cu.ch];
    if (flash[2]) { row = 0; g.end -= 3000; FX.play('fail'); navigator.vibrate?.(40); return say(no ? 'ขอเหรียญล้วนครับ' : 'เกินแล้ว! -3 วิ', TX + 200, TY + 100, '#ffb09a', 22); }
    const k = cu.tray.length, q = { n: nm, v, x: 26 + k % 4 * 44, y: S + 14 + Math.floor(k / 4) * 17, on: 0 }; cu.tray.push(q); FX.play(v < 20 ? 'ding' : 'whoosh'); fly.push({ q, x: i < 5 ? TX + 52 + i * 75 : TX + 62 + (i - 5) * 93, y: i < 5 ? TY + 105 : TY + 244, t: T }); if (sent + v === cu.ch) { cu.st = 'done'; cu.t2 = T + 300; }
  };
  const cell = (X, Y) => { X -= TX; Y -= TY; return X < 0 || Y < 0 ? -1 : Y < 194 ? clamp(Math.floor((X - 13) / 75.5), 0, 4) : 5 + clamp(Math.floor((X - 12) / 94), 0, 3); };
  const sweep = e => { if (!cu || cu.st !== 'scan') return; const [X, Y] = V.xy(e); for (const o of cu.it) if (!o.st && Math.abs(X - o.x) < 24 && Y > S - 30 && Y < S + 46) scan(o); };
  c.addEventListener('pointerdown', e => { if (JG.cur !== g) return; e.preventDefault(); down = 1; const [X, Y] = V.xy(e); if (cu?.st === 'pay') take(cell(X, Y)); else sweep(e); }); c.addEventListener('pointermove', e => { if (JG.cur === g && (down || e.pointerType === 'mouse' && e.buttons)) sweep(e); });
  const up = () => { down = 0; }, key = e => { if (JG.cur !== g || e.repeat) return; if (e.key === ' ' && cu?.st === 'scan') { e.preventDefault(); const o = cu.it.findLast(q => !q.st); if (o) scan(o); } else if (/^[1-9]$/.test(e.key)) take(e.key - 1); }; addEventListener('pointerup', up); addEventListener('keydown', key); g.off = () => { removeEventListener('pointerup', up); removeEventListener('keydown', key); };
  g.at = () => { if (cu?.st === 'scan') { const o = cu.it.findLast(q => !q.st); return o && [o.x, S + 10, V.W, V.h]; } if (cu?.st !== 'pay') return null; const left = cu.ch - cu.tray.reduce((t, q) => t + q.v, 0), i = ST_CASH.findIndex(q => q[1] <= left && (cu.how !== 'coin' || q[1] < 20)); return i < 0 ? null : [i < 5 ? TX + 52 + i * 75 : TX + 62 + (i - 5) * 93, i < 5 ? TY + 105 : TY + 244, V.W, V.h]; };
  const man = (p, X, Y, h, mv, T, l) => chImg && drawCharTo(x, p, X, Y, h / CH_REF, mv ? 'side' : 'front', mv ? Math.floor(T / 120) % 4 : 0, l);
  const loop = T => {
    if (JG.cur !== g) return; const bg = sftImg('cashier_bg'), till = sftImg('sthings_bg'); x.setTransform(2, 0, 0, 2, 0, 0); x.imageSmoothingQuality = 'high'; x.fillStyle = '#e8d9b4'; x.fillRect(0, 0, V.W, V.h); if (bg.naturalWidth) x.drawImage(bg, 0, (200 - S) * 3, 1200, (w ? 300 : 200) * 3, 0, 0, 400, w ? 300 : 200);
    // who stands at the counter, and who waits behind
    x.save(); x.beginPath(); x.rect(0, 0, 400, S + 1); x.clip(); line.slice(0, 2).forEach((p, i) => { x.globalAlpha = .96; man(p, 372 - i * 46, S + 12 - i * 4, 104 * big, 0, T); x.globalAlpha = 1; });
    if (old) { const u = (T - old.t) / 700; if (u > 1) old = null; else man(old.p, 215 - Math.max(0, u - .15) * 330, S + 24, 142 * big, u > .15, T, true); }
    if (cu) { const u = Math.min(1, (T - cu.t) / 380), late = cu.how === 'rush' && cu.t0 && T - cu.t0 > cu.lim * .6; man(cu.p, 215 + (1 - u) * 150 + (late ? Math.sin(T / 30) * 1.6 : 0), S + 24 + Math.sin(T / 480) * .8, 142 * big, u < 1, T, true); if (u >= 1 && cu.st === 'in') { cu.st = 'scan'; cu.t0 = T; } } x.restore();
    // the scanner in the middle of the counter, the bag at the end
    const hot = cu?.it.some(o => o.st === 1); x.fillStyle = '#4a3a2c'; x.beginPath(); x.roundRect(8, S + 5, 186, 25, 5); x.fill(); x.fillStyle = '#6a5744'; for (let i = 0; i < 9; i++) x.fillRect(12 + ((i * 21 + (hot ? T / 6 : 0)) % 178), S + 7, 10, 21);
    if (cu?.st === 'scan' || hot) { x.globalAlpha = hot ? .85 : .3 + Math.sin(T / 160) * .15; x.fillStyle = '#ff3b2f'; x.fillRect(233, S - 24, 3, 52); x.globalAlpha = 1; } stFit(x, 'scanner', 262, S + 32, 40, 50); stFit(x, 'pbag', 340, S + 36, 62, 64);
    if (cu) for (const o of cu.it) {
      const u = clamp((T - cu.t - 120) / 260, 0, 1); if (!o.st) { if (u > 0) { x.globalAlpha = u; stFit(x, o.n, o.x, S + 25 - (1 - u) * 20, 38, 46); x.globalAlpha = 1; } }
      else if (o.st === 1) { const v = (T - o.t) / 300, X = o.x + (340 - o.x) * v; if (X > 234 && !o.b) { o.b = 1; cu.seen += o.p; cu.got++; FX.play('ding'); fx.push([`${o.p}`, 236, S - 32, '#ffe28a', T, 20]); } if (v >= 1) o.st = 2; else stFit(x, o.n, X, S + 25 - Math.sin(v * 3.14) * 16 + Math.max(0, v - .8) * 60, 38 * (1 - Math.max(0, v - .7)), 46); }
    }
    if (cu?.st === 'scan' && cu.it.every(o => o.st === 2)) { if (cu.how === 'even') { cu.st = 'done'; cu.t2 = T + 350; } else { cu.st = 'pay'; cu.t1 = T; FX.play('pop'); } }
    if (cu?.st === 'done' && T > cu.t2) paid(T); if (cu?.how === 'rush' && cu.st !== 'done' && cu.t0 && T - cu.t0 > cu.lim) { row = 0; g.end -= 3000; FX.play('fail'); say('ช้าไป ไม่ซื้อแล้ว! -3 วิ', 215, S - 92, '#ffb09a', 20); bye(0, T); }
    if (cu) for (const q of cu.tray) if (q.on) q.v < 20 ? stFit(x, q.n, q.x, q.y + 10, 24, 24) : stFit(x, q.n, q.x + 3, q.y + 10, 42, 25);
    // the display: sum, what was paid, what goes back
    wgBox(x, 8, 8, 134, 76, 9, '#1f3a2b', '#c9a15a', 3); const L = (a, b, y, col, z) => { x.font = `600 13px ${WG_F}`; x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillStyle = '#b9d8bf'; x.fillText(tr(a), 17, y); x.font = `700 ${z}px ${WG_F}`; x.textAlign = 'right'; x.fillStyle = col; x.fillText(b, 134, y); };
    const pay = cu && (cu.st === 'pay' || cu.st === 'done'), sent = cu ? cu.tray.reduce((t, q) => t + q.v, 0) : 0, show = pay && (!cu.hide || T - cu.t1 > 5000 || cu.st === 'done'); L('รวม', cu ? `${cu.seen}` : '-', 23, '#fff6df', 17); L('รับมา', pay ? `${cu.pay}` : '-', 44, '#fff6df', 17); L('ต้องทอน', pay ? show ? `${cu.ch - sent}` : '?' : '-', 67, '#ffe28a', 20);
    if (cu?.t0) { const u = 1 - (T - cu.t0) / cu.lim; if (u > 0) jmBar(x, 176, S - 118 * big + 6, 78, u, u > .45 ? '#8cc25a' : cu.how === 'rush' ? '#ff6a4a' : '#ffcf3f'); }
    if (cu?.how && cu.st !== 'in') { const s = tr({ rush: 'รีบมากค่ะ!', coin: 'ทอนเหรียญล้วนนะ', even: 'มีเงินพอดีเลย' }[cu.how]); x.font = `700 14px ${WG_F}`; const W = x.measureText(s).width + 20; wgBox(x, 262, w ? 66 : 14, W, 27, 10, cu.how === 'rush' ? '#ffe1d6' : '#fffaf0', '#3a2412', 2); wgTxt(x, s, 262 + W / 2, w ? 80 : 28, 14, cu.how === 'rush' ? '#a52f22' : '#3a2412', 0); }
    // the drawer
    if (till.naturalWidth) x.drawImage(till, TX, TY, 400, 300); ST_CASH.forEach(([nm, v], i) => {
      const X = i < 5 ? TX + 52 + i * 74.5 : TX + 62 + (i - 5) * 93, bad = flash[0] === i && T - flash[1] < 320, j = bad && flash[2] ? Math.sin(T / 22) * 4 : 0, lift = bad && !flash[2] ? -6 * Math.sin((T - flash[1]) / 320 * 3.14) : 0, off = pay && cu.how === 'coin' && v >= 20;
      x.globalAlpha = off ? .35 : 1; if (i < 5) { for (let k = 2; k >= 0; k--) stFit(x, nm, X + j + k * 1.2, TY + 98 - k * 3 + (k ? 0 : lift), 116, 58, 1.5708, 1); } else for (const [a, b] of [[-18, -10], [16, -12], [-10, 10], [15, 9]]) stFit(x, nm, X + a + j, TY + 243 + b + lift, 33, 33, 0, 1);
      wgBox(x, X - (v > 99 ? 27 : 21), TY + (i < 5 ? 158 : 258), v > 99 ? 54 : 42, 23, 8, '#fff6dfee', '#3a2412', 2); wgTxt(x, `${v}`, X, TY + (i < 5 ? 170 : 270), 17, '#3a2412', 0); x.globalAlpha = 1;
    });
    if (!pay) { x.fillStyle = '#1a0f0866'; x.fillRect(TX, TY, 400, 300); if (cu?.st === 'scan') mgSay(x, tr('สแกนของก่อน'), TX + 200, TY + 104, 22, '#fff6e0'); }
    for (let i = fly.length - 1; i >= 0; i--) { const f = fly[i], u = (T - f.t) / 240; if (u >= 1) { f.q.on = 1; fly.splice(i, 1); continue; } const e = 1 - (1 - u) ** 2; stFit(x, f.q.n, f.x + (f.q.x - f.x) * e, f.y + (f.q.y - f.y) * e - Math.sin(u * 3.14) * 24, 100 - 64 * e, f.q.v < 20 ? 34 - 15 * e : 56 - 34 * e, f.q.v < 20 ? 0 : 1.5708 * (1 - e), 1); }
    stPop(x, fx, T); g.raf = requestAnimationFrame(loop);
  };
  jgClock(g, 65); sftLoad('cashier'); sftLoad('sgoods'); sftLoad('sthings'); next(); g.raf = requestAnimationFrame(loop);
}
function jgStock(g) {
  const V = stOpen(g, 'ปาดหรือแตะชั้นที่ถูกหมวด · ของบุบ รั่ว ขึ้นรา ทิ้งถัง · เต็มแถว +2 (ผิด -3 วิ)', 432, 600, 300), { x, c, w } = V, BY = [74, 171, 264], AT = w ? { box: [462, 294], it: [462, 218], bin: [560, 294], cu: [550, 126], by: 200 } : { box: [214, 428], it: [214, 362], bin: [352, 428], cu: [62, 432], by: 330 }, fx = [], sh = BY.map(() => Array(6).fill(null)), Q = [], out = [];
  let it = null, drag = null, streak = 0, want = null, wNext = performance.now() + 5000, sold = [0, 0, 0], shake = [], went = null;
  const say = (s, X, Y, col, z) => fx.push([s, X, Y, col, performance.now(), z]), rnd = a => a[Math.floor(g.r() * a.length)];
  const roll = () => g.r() < (performance.now() - g.t0 < 8000 ? .1 : .22) ? { n: rnd(ST_BAD), r: 3 } : (r => ({ n: rnd(ST_ROW[r]), r }))(Math.floor(g.r() * 3)), fill = () => { while (Q.length < 4) { const q = roll(); if (Q.length && Q.at(-1).n === q.n) continue; Q.push(q); } }, pull = () => { fill(); it = { ...Q.shift(), t: performance.now(), x: AT.it[0], y: AT.it[1] }; fill(); };
  for (const [r, k] of sh.entries()) for (let i = 0; i < 6; i++) if (g.r() < .33) k[i] = { n: rnd(ST_ROW[r]), t: 0 }; pull();
  const sx = i => 48 + i * 60.8, put = (r, X, Y) => {   // r = a shelf 0–2, 3 = the bin
    const T = performance.now(); if (!it || T - it.t < 90) return; if (r < 3 && T < sold[r]) return;
    if (r !== it.r) { streak = 0; g.end -= 3000; shake = [T]; it.x = AT.it[0]; it.y = AT.it[1]; FX.play('fail'); navigator.vibrate?.(40); return say(tr(r === 3 ? 'ของดีอยู่! -3 วิ' : it.r === 3 ? 'ของเสีย! -3 วิ' : 'ผิดชั้น! -3 วิ'), clamp(X, 60, V.W - 60), Math.max(40, Y - 20), '#ffb09a', 20); }
    g.score++; streak++;
    if (r === 3) { out.push({ n: it.n, x: it.x, y: it.y, t: T, bin: 1 }); FX.play('plop'); say('+1', AT.bin[0], AT.bin[1] - 74, '#ffe28a'); }
    else {
      let b = -1; for (let i = 0; i < 6; i++) if (!sh[r][i] && (b < 0 || Math.abs(sx(i) - X) < Math.abs(sx(b) - X))) b = i; sh[r][b] = { n: it.n, t: T, x: it.x, y: it.y }; FX.play('stamp');
      if (sh[r].every(Boolean)) { sold[r] = T + 750; g.score += 2; say(tr('เต็มชั้น! +2'), 200, BY[r] - 22, '#ffe28a', 24); setTimeout(() => FX.play('levelup'), 150); }
    }
    if (streak % 8 === 0) { g.end += 3000; say(`${streak} ${tr('ชิ้นติด · +3 วิ')}`, 200, 150, '#9be36a', 20); FX.play('chime'); } jgScore(g); if (JG.cur === g) pull();
  };
  const where = (X, Y) => X < 400 && Y < 300 ? Y < 92 ? 0 : Y < 189 ? 1 : 2 : Math.hypot(X - AT.bin[0], Y - AT.bin[1] + 36) < 56 ? 3 : -1;
  c.addEventListener('pointerdown', e => { if (JG.cur !== g || !it) return; e.preventDefault(); if (e.isTrusted) c.setPointerCapture?.(e.pointerId); const [X, Y] = V.xy(e), r = where(X, Y); if (Math.hypot(X - AT.it[0], Y - AT.it[1] + 24) < 52 && r < 0) drag = [X, Y, performance.now()]; else if (r >= 0) put(r, X, Y); });
  c.addEventListener('pointermove', e => { if (!drag || !it) return; const [X, Y] = V.xy(e); it.x = X; it.y = Y + 10; });
  const end = e => {   // let go: where it is, or, flicked, the way it was going
    if (!drag) return; const [X, Y] = V.xy(e), [a, b, t] = drag, d = Math.hypot(X - a, Y - b); drag = null; if (!it) return; let r = d > 16 ? where(X, Y) : -1, px = X;
    if (r < 0 && d > 22 && performance.now() - t < 420) { if (X > a + 20 && Math.abs(Y - b) < (X - a) * .9) r = 3; else if (!w && Y < b) r = 2; } if (r >= 0) put(r, px, Y); else { it.x = AT.it[0]; it.y = AT.it[1]; }
  }; c.addEventListener('pointerup', end); c.addEventListener('pointercancel', () => { drag = null; if (it) { it.x = AT.it[0]; it.y = AT.it[1]; } });
  const key = e => { if (JG.cur === g && !e.repeat && /^[1-4]$/.test(e.key)) put(e.key - 1, 200, e.key < 4 ? BY[e.key - 1] : 380); }; addEventListener('keydown', key); g.off = () => removeEventListener('keydown', key);
  g.at = () => it && performance.now() - it.t > 120 && (it.r < 3 ? performance.now() > sold[it.r] ? [sx(3), BY[it.r] - 20, V.W, V.h] : null : [AT.bin[0], AT.bin[1] - 30, V.W, V.h]);
  const loop = T => {
    if (JG.cur !== g) return; const bg = sftImg('sgoods_bg'), sc = sftImg('cashier_bg'); x.setTransform(2, 0, 0, 2, 0, 0); x.imageSmoothingQuality = 'high'; x.fillStyle = '#b98550'; x.fillRect(0, 0, V.W, V.h); if (bg.naturalWidth) x.drawImage(bg, 0, 0, 400, 300); if (sc.naturalWidth) w ? x.drawImage(sc, 250, 0, 600, 900, 400, 0, 200, 300) : x.drawImage(sc, 0, 600, 1200, 300, 0, 300, 400, 132);
    for (let r = 0; r < 3; r++) {
      if (sold[r] && T > sold[r]) { sold[r] = 0; sh[r].forEach((q, i) => out.push({ n: q.n, x: sx(i), y: BY[r], t: T + i * 45 })); sh[r].fill(null); FX.play('coin'); }
      if (drag && it && where(it.x, it.y - 10) === r) { x.fillStyle = '#fff3b044'; x.fillRect(31, BY[r] - 58, 338, 62); }
      for (let i = 0; i < 6; i++) { const q = sh[r][i]; if (!q) { x.strokeStyle = '#8a6a3a66'; x.lineWidth = 1.5; x.setLineDash([4, 4]); x.beginPath(); x.roundRect(sx(i) - 20, BY[r] - 46, 40, 46, 7); x.stroke(); x.setLineDash([]); continue; } const u = q.t ? Math.min(1, (T - q.t) / 170) : 1, hop = sold[r] ? -Math.abs(Math.sin((T - sold[r]) / 90 + i * .6)) * 8 : 0; stFit(x, q.n, u < 1 ? q.x + (sx(i) - q.x) * u : sx(i), (u < 1 ? q.y + (BY[r] - q.y) * u : BY[r]) + hop, 46, 52); }
      const s = tr(ST_LBL[r]); x.font = `700 14px ${WG_F}`; const W = x.measureText(s).width + 20; wgBox(x, 200 - W / 2, BY[r] + 5, W, 20, 6, '#fffaf0', '#3f6b34', 2); wgTxt(x, s, 200, BY[r] + 15.5, 14, '#2f5226', 0);
    }
    // a customer waits for one thing
    if (!want && T > wNext) { fill(); const k = [it, ...Q].filter(q => q?.r < 3); if (k.length) { want = { n: k[k.length - 1].n, p: spoMake(g.r, 2, 'mask').L[0].p, t: T, x: 0 }; FX.play('pop'); } }
    const person = (o, u, l) => { x.save(); x.beginPath(); if (w) x.rect(400, 0, 200, AT.by); else x.rect(0, 300, 400, 132); x.clip(); const X = AT.cu[0] - (1 - u) * (w ? -140 : 110), Y = w ? AT.by + 20 : AT.cu[1] + 26; if (chImg) drawCharTo(x, o.p, X, Y, 118 / CH_REF, u < 1 ? 'side' : 'front', u < 1 ? Math.floor(T / 120) % 4 : 0, l); if (!w || u < 1) stFit(x, 'gbasket', X + 26, Y - 18, 34, 30); x.restore(); return [X, Y]; };
    if (went) { const u = 1 - (T - went.t) / 500; if (u < 0) went = null; else person(went, u, !w); }
    if (want) {
      const age = T - want.t, u = Math.min(1, age / 350), [X, Y] = person(want, u, w); if (u === 1) { const bx = X + (w ? -54 : 50), byy = Y - (w ? 100 : 112); wgBox(x, bx - 25, byy - 25, 50, 52, 13, '#fffaf0', '#3a2412', 2.5); stFit(x, want.n, bx, byy + 20, 34, 38); jmBar(x, bx - 21, byy + 32, 42, 1 - age / 9000, age > 6000 ? '#ff7a4d' : '#8cc25a'); }
      if (age > 500) for (let r = 0; r < 3; r++) { const i = sh[r].findIndex(q => q && q.n === want.n && T - q.t > 250); if (i < 0 || sold[r]) continue; out.push({ n: want.n, x: sx(i), y: BY[r], t: T, to: [X + 20, Y - 40] }); sh[r][i] = null; g.score++; jgScore(g); if (JG.cur !== g) return; say(tr('ขอบคุณ! +1'), X + (w ? 0 : 46), Y - 122, '#b8f09a', 17); FX.play('chime'); went = { p: want.p, t: T + 250 }; want = null; wNext = T + 3500; break; }
      if (want && age > 9000) { went = { p: want.p, t: T }; want = null; wNext = T + 3500; }
    }
    // the box, what comes next, what is in the hand
    const nx = Q[0]; if (nx) { x.save(); x.beginPath(); x.rect(AT.box[0] - 60, 0, 120, AT.box[1] - 44); x.clip(); stFit(x, nx.n, AT.box[0] + 27, AT.box[1] - 40, 38, 42, .2); x.restore(); } stFit(x, 'obox', ...AT.box, 104, 78); stFit(x, 'tbin', ...AT.bin, 62, 80);
    if (it) { const u = Math.min(1, (T - it.t) / 160), j = T - shake[0] < 300 ? Math.sin(T / 20) * 6 : 0; if (it.r === 3 && T - g.t0 < 12000) { x.strokeStyle = '#ff6a4a'; x.lineWidth = 3; x.beginPath(); x.arc(AT.bin[0], AT.bin[1] - 36, 46 + Math.sin(T / 120) * 3, 0, 7); x.stroke(); } if (!drag) { x.fillStyle = '#fff6df66'; x.beginPath(); x.ellipse(it.x, it.y - 24, 38, 38, 0, 0, 7); x.fill(); } stFit(x, it.n, it.x + j, it.y + (1 - u) * 34 + (drag ? 0 : Math.sin(T / 240) * 2), 58 * (.6 + .4 * u), 64 * (.6 + .4 * u)); }
    for (let i = out.length - 1; i >= 0; i--) { const o = out[i], u = (T - o.t) / 380; if (u >= 1) { out.splice(i, 1); continue; } if (u < 0) { stFit(x, o.n, o.x, o.y, 46, 52); continue; } const [a, b] = o.bin ? [AT.bin[0], AT.bin[1] - 44] : o.to || [o.x, o.y - 70]; x.globalAlpha = o.to || o.bin ? 1 : 1 - u; stFit(x, o.n, o.x + (a - o.x) * u, o.y + (b - o.y) * u - Math.sin(u * 3.14) * (o.bin ? 50 : 20), 46 - 20 * u, 52 - 22 * u, o.bin ? u * 4 : 0); x.globalAlpha = 1; }
    stPop(x, fx, T); g.raf = requestAnimationFrame(loop);
  };
  jgClock(g, 45); sftLoad('cashier'); sftLoad('sgoods'); sftLoad('sthings'); g.raf = requestAnimationFrame(loop);
}
// the store window's cards that start them
function stGame(k, pics, note) {
  const J = G.jobGames?.[k]; if (!J) return ''; if (!SFT.at) sftLoad('sgoods').then(() => { if (panel) refreshPanel(true); });
  const s = poSecs(me.jgNext?.[k]), zz = deskSleeps(J.career);
  return `<div class="stB"><span>${pics.map(([n, z]) => sftPic(n, z)).join('')}</span><div><b>${esc(J.name)}</b><small>${note}</small><small>ได้ราว <b>${money(J.per * J.max)}</b> ถ้าคะแนนเต็ม</small></div>${B(zz ? `เปิด ${hhmm(G.hours[G.deskOf[J.career]][0])} น.` : s > 0 ? `พัก ${s} วิ` : `เล่น ${poE(J.energy)}`, { fn: 'jgGo', k }, 'primary', zz || s > 0)}</div>`;
}
