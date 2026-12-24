'use strict';
/* ⚱️ the undertaker's shift: the graveyard at night. Your finger leads the torch; a ghost says what it wants only in the light. Give it that. The grumpy one blows the candles out: keep the light on it until it goes.
   (part of game.js: `//#part shiftundertaker.js`; frame = shift.js; who comes and what they want = server/shift.js) */
const UT_G = { incense: ['ธูป', 'อยากได้กลิ่นหอมๆ'], garland: ['พวงมาลัย', 'อยากได้อะไรคล้องคอ'], reddrink: ['น้ำแดง', 'คอแห้งจัง'], rice: ['ข้าวไข่ดาว', 'หิวจัง ท้องร้อง'] }, UT_W = { gshy: 58, ghungry: 44, gchild: 54, ggrump: 60 };
const UT_C = [[118, 178], [282, 178], [42, 232], [358, 232], [200, 262]], UT_S = [[62, 182, 78], [200, 168, 78], [338, 182, 78]];   // candles; chedis [x, foot, width]
const utPic = n => SFT.im['m:' + n] || (SFT.im['m:' + n] = Object.assign(new Image(), { src: `assets/cem/${n}.webp?v=${AV}` }));
SFTK.undertaker = {
  name: 'เฝ้าสุสานกลางคืน', unit: 'ผีที่กลับไปสบายใจ', say: 'ส่องไฟหาผี แล้วให้ของที่เขาอยากได้', own: 1, slots: [200], h: 300, y1: 300, em: [23, 11.5], walk: 1, all: H => H < 300 ? 300 - H : 0,
  how: [['gshy', 'ลากไฟฉายส่องหาผีในความมืด'], ['rice', 'ผีอยากได้อะไร แตะของชิ้นนั้นให้เขา'], ['ggrump', 'ผีดื้อชอบเป่าเทียน ส่องไฟค้างไว้จนมันไป']],
  up: [['incense', 'ธูปดอกใหญ่', 'ผีรอได้นานขึ้น 25%'], ['candle1', 'ไฟฉายดวงใหญ่', 'ส่องได้กว้างขึ้น'], ['bcat', 'แมวดำนำทาง', 'เห็นเงาผีในความมืดชัดขึ้น']],
  desk(g) {
    Object.assign(g, { gh: [], li: { x: 200, y: 215, tx: 200, ty: 215 }, ca: UT_C.map(([x, y]) => ({ x, y, on: 1, v: 0 })), nx: 0, kx: {}, fly: [], wind: 16e3, cat: null, cn: 9e3, dk2: document.createElement('canvas') }); utPic('chedi');
    g.dk.innerHTML = `<div class="utB">${Object.entries(UT_G).map(([k, n], i) => `<button data-o="${k}" data-key="${i + 1}">${sftPic(k, 4)}<b>${n[0]}</b></button>`).join('')}</div>`;
    g.dk.onpointerdown = e => { const b = e.target.closest('[data-o]'); if (!b || g.over || !g.on) return; e.preventDefault(); this.give(g, b.dataset.o); };
    sftLead(g, g.c, e => { const [x, y] = sftXY(g, e); this.aim(g, x, y - (e.pointerType === 'touch' ? 24 : 0)); g.used = 1; });
  },
  fb: g => Math.min(400, g.vy + (g.H || 300)) - 12, R: g => g.up > 1 ? 76 : 58,
  aim(g, x, y) { g.li.tx = Math.max(8, Math.min(392, x)); g.li.ty = Math.max(g.vy + 20, Math.min(this.fb(g), y)); },
  arrow(g, d, on) { if (d) g.kx[d] = on; }, key() { }, left() { },
  phase(g, ph) { sftBig(g, ['', 'ผีดื้อมาแล้ว', 'ฟังให้ดีว่าเขาอยากได้อะไร', 'ใกล้เที่ยงคืนแล้ว'][ph]); },
  come(g) {
    const c = sftNext(g); if (!c) return; const fb = this.fb(g); let x, y, n = 0; do { x = 36 + Math.random() * 328; y = 190 + Math.random() * (fb - 200); } while (++n < 40 && (Math.hypot(x - g.li.x, y - g.li.y) < 95 || g.gh.some(o => Math.hypot(o.x - x, o.y - y) < 80) || UT_C.some(([a, b]) => Math.hypot(a - x, b - y) < 42)));
    Object.assign(c, { x, y, lt: 0, a0: 0, wt: 0, vx: 0, vy: 0, hold: 0 }); g.gh.push(c); FX.play(c.k === 'ggrump' ? 'groan' : 'creak');
  },
  lit(g, c) { return Math.hypot(c.x - g.li.x, c.y - 24 - g.li.y) < this.R(g) ? 2 : g.ca.some(q => q.on && Math.hypot(q.x - c.x, q.y - 14 - (c.y - 24)) < 46) ? 1 : 0; },
  give(g, k) {
    const L = g.gh.filter(c => c.st === 'wait' && this.lit(g, c)), T = sftNow(), c = L.sort((a, b) => Math.hypot(a.x - g.li.x, a.y - 24 - g.li.y) - Math.hypot(b.x - g.li.x, b.y - 24 - g.li.y))[0];
    if (!c) { FX.play('pop'); return sftPop(g, g.li.x, g.li.y, 'ส่องไฟหาผีก่อน', '#ffe7b0', 17); } g.fly.push({ k, c, t: T, x: 200, y: g.vy + g.H, ok: k === c.a }); FX.play('whoosh');
    if (k === c.a) { c.st = 'bye'; c.t = 0; c.py = c.y - 60; sftDone(g, c, k); c.st = 'bye'; c.t = 0; } else { c.py = c.y; sftSlip(g, c, c.k === 'ggrump' ? 'ผีดื้อไม่เอา ส่องไฟค้างไว้' : 'ไม่ใช่อันนี้'); }
  },
  tick(g, dt, t) {
    const T = sftNow(), D = g.li, fb = this.fb(g), k = g.kx, ax = (k.r ? 1 : 0) - (k.l ? 1 : 0), ay = (k.d ? 1 : 0) - (k.u ? 1 : 0); if (ax || ay) { g.used = 1; this.aim(g, D.x + ax * 30, D.y + ay * 30); }
    { const q = Math.min(1, dt * 14); D.x += (D.tx - D.x) * q; D.y += (D.ty - D.y) * q; }
    if (T > g.nx && g.gh.filter(c => c.st === 'wait').length < g.X.n[g.ph] && G.wsh.ms - t > 5000) { this.come(g); g.nx = T + (g.n < g.X.n[0] ? 600 : 900); }
    if (t > g.wind) { g.wind = t + 15e3 - g.ph * 2500 + Math.random() * 6e3; const L = g.ca.filter(q => q.on); if (L.length > 1) { const q = L[Math.random() * L.length | 0]; q.on = 0; q.v = 0; FX.play('whoosh'); } }
    for (const q of g.ca) if (!q.on) { q.v = Math.hypot(q.x - D.x, q.y - 16 - D.y) < 34 ? q.v + dt : Math.max(0, q.v - dt); if (q.v > .7) { q.on = 1; q.v = 0; q.lt = T; FX.play('fwup'); } }
    if (!g.cat && t > g.cn) g.cat = { x: 50 + Math.random() * 300, y: 200 + Math.random() * (fb - 215), v: 0 }; if (g.cat) { const c = g.cat; if (!c.v && Math.hypot(c.x - D.x, c.y - 18 - D.y) < 40) { c.v = c.x < 200 ? -260 : 260; FX.play('pet', ['cat', .7]); } c.x += c.v * dt; if (c.x < -40 || c.x > 440) { g.cat = null; g.cn = t + 9e3 + Math.random() * 9e3; } }
    for (const c of g.gh) {
      c.t += dt; if (c.st === 'bye') { c.y -= 34 * dt; if (c.t > 1.1) c.gone = 1; continue; } if (c.st === 'off') { if (c.t > .7) c.gone = 1; continue; }
      c.a0 = Math.min(1, c.a0 + dt * 2); const l = c.li = this.lit(g, c); c.lt = l ? Math.min(1, c.lt + dt * 5) : Math.max(0, c.lt - dt * 1.6); c.left -= dt; if (c.left <= 0) { sftGone(g, c, c.k === 'ggrump' ? 'ผีดื้อหนีไปได้' : 'น้อยใจ หายไปแล้ว', c.y - 60); c.st = 'off'; c.t = 0; continue; }
      if (c.k === 'ggrump') {
        if (l === 2) { c.hold += dt; if (c.hold > 1.6) { c.py = c.y - 60; sftDone(g, c, 'light'); c.st = 'bye'; c.t = 0; FX.play('fwoom'); continue; } } else c.hold = Math.max(0, c.hold - dt * .5);
        const q = g.ca.filter(q => q.on).sort((a, b) => Math.hypot(a.x - c.x, a.y - c.y) - Math.hypot(b.x - c.x, b.y - c.y))[0]; if (q && l !== 2) { const a = q.x - c.x, b = q.y + 4 - c.y, n = Math.hypot(a, b) || 1; if (n < 24) { q.on = 0; q.v = 0; FX.play('whoosh'); } else { c.x += a / n * 24 * dt; c.y += b / n * 24 * dt; } } continue;
      }
      if (T > c.wt) { c.wt = T + 1500 + Math.random() * 2200; const a = Math.random() * 7, s = 6 + Math.random() * 7; c.vx = Math.cos(a) * s; c.vy = Math.sin(a) * s * .6; }
      const sh = c.k === 'gshy' && l === 2 && g.ph ? 17 : 0, a = c.x - D.x || 1, b = c.y - 24 - D.y, n = Math.hypot(a, b) || 1; c.x = Math.max(28, Math.min(372, c.x + (c.vx + a / n * sh) * dt)); c.y = Math.max(178, Math.min(fb, c.y + (c.vy + b / n * sh) * dt));   // the shy one backs away from the light
    }
    g.gh = g.gh.filter(c => !c.gone); g.fly = g.fly.filter(f => T - f.t < 330);
    const m = g.first && g.n < 6, z = g.gh.find(c => c.st === 'wait' && c.li); sftTip(!m ? '' : z?.k === 'ggrump' ? '<b>ส่องไฟค้างไว้</b>ที่ผีดื้อจนมันไป' : z ? 'เขาอยากได้อะไร <b>แตะของชิ้นนั้น</b>ข้างล่าง' : g.ca.some(q => !q.on) && g.used ? 'เทียนดับ ส่องไฟที่เทียนเพื่อจุดใหม่' : '<b>ลากไฟฉาย</b>ส่องหาผี');
  },
  back: sftTall,
  say(x, c, y, T) {   // what it wants, over its head
    const w = c.w && c.k !== 'ggrump', s = w ? (window.tr ? tr(UT_G[c.a][1]) : UT_G[c.a][1]) : ''; x.font = `700 14px ${WG_F}`; const W = w ? x.measureText(s).width + 22 : 42, H = w ? 27 : 40, X = Math.max(W / 2 + 4, Math.min(396 - W / 2, c.x)), Y = Math.max(H + 6, y);
    x.fillStyle = '#fff6e0'; x.strokeStyle = '#3a2412'; x.lineWidth = 2.2; x.beginPath(); x.roundRect(X - W / 2, Y - H, W, H, 10); x.fill(); x.stroke(); x.beginPath(); x.moveTo(c.x - 5, Y - 1); x.lineTo(c.x + 5, Y - 1); x.lineTo(c.x, Y + 6); x.fill();
    if (w) { x.fillStyle = '#3a2412'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(s, X, Y - H / 2 + 1); } else { const a = SFT.at[c.a], k = 32 / Math.max(a[3], a[4]); sftDraw(x, c.a, X, Y - (H - a[4] * k) / 2, a[3] * k); }
    if (c.vip) sftDraw(x, 'star', X + W / 2 - 2, Y - H + 9, 18);
  },
  ghost(x, c, T, al) { const w = UT_W[c.k], b = Math.sin(T / 420 + c.i) * 3, n = c.no && T - c.no < 420 ? Math.sin((T - c.no) / 32) * 4 : 0; x.globalAlpha = al; sftDraw(x, c.k, c.x + n + (c.hold && c.li === 2 ? Math.sin(T / 24) * 2 : 0), c.y + b, w * (c.k === 'ghungry' ? .8 : 1)); x.globalAlpha = 1; },
  draw(g, x) {
    const T = sftNow(), H = g.H || 300, D = g.li, R = this.R(g), im = utPic('chedi');
    const S = [...UT_S.map(([a, y, w]) => ({ y, f: () => sftStand(x, im, a, y, w) })), { y: 158, f: () => sftDraw(x, 'coffin', 130, 158, 58) }, ...g.ca.map(q => ({ y: q.y, f: () => sftDraw(x, q.on ? 'candle1' : 'candle0', q.x, q.y, q.on ? 25 : 25) })), ...(g.cat ? [{ y: g.cat.y, f: () => sftDraw(x, 'bcat', g.cat.x, g.cat.y, 38) }] : []), ...g.gh.map(c => ({ y: c.y, f: () => this.ghost(x, c, T, .92 * c.a0 * (c.st === 'bye' ? Math.max(0, 1 - c.t / 1.1) : c.st === 'off' ? 1 - c.t / .7 : 1)) }))];
    S.sort((a, b) => a.y - b.y).forEach(s => s.f());
    // the dark: one small canvas with holes of light
    const C = g.dk2, Z = .5; if (C.width !== 200 || C.height !== Math.ceil(H * Z)) { C.width = 200; C.height = Math.ceil(H * Z); } const d = C.getContext('2d'); d.setTransform(1, 0, 0, 1, 0, 0); d.globalCompositeOperation = 'source-over'; d.clearRect(0, 0, 200, C.height); d.fillStyle = '#0a1028dd'; d.fillRect(0, 0, 200, C.height); d.setTransform(Z, 0, 0, Z, 0, -g.vy * Z); d.globalCompositeOperation = 'destination-out';
    const hole = (a, b, r, k) => { const q = d.createRadialGradient(a, b, r * .3, a, b, r); q.addColorStop(0, `rgba(0,0,0,${k})`); q.addColorStop(.72, `rgba(0,0,0,${k * .85})`); q.addColorStop(1, 'rgba(0,0,0,0)'); d.fillStyle = q; d.fillRect(a - r, b - r, r * 2, r * 2); };
    hole(D.x, D.y, R + 10, 1); for (const q of g.ca) if (q.on) hole(q.x, q.y - 16, 46 + Math.sin(T / 110 + q.x) * 2, .8); x.drawImage(C, 0, g.vy, 400, C.height / Z);
    { const q = x.createRadialGradient(D.x, D.y, 5, D.x, D.y, R + 10); q.addColorStop(0, '#ffeeb038'); q.addColorStop(1, '#ffeeb000'); x.fillStyle = q; x.fillRect(D.x - R - 10, D.y - R - 10, R * 2 + 20, R * 2 + 20); }
    for (const c of g.ca) if (c.on) { const q = x.createRadialGradient(c.x, c.y - 20, 2, c.x, c.y - 20, 44); q.addColorStop(0, '#ffb84a55'); q.addColorStop(1, '#ffb84a00'); x.fillStyle = q; x.fillRect(c.x - 44, c.y - 64, 88, 88); }
    if (g.cat && !g.cat.v) { x.fillStyle = '#ffe14a'; for (const s of [-7.6, 1.2]) { x.beginPath(); x.ellipse(g.cat.x + s, g.cat.y - 25, 1.8, T % 3100 < 130 ? .3 : 2.1, 0, 0, 7); x.fill(); } }
    for (const q of g.ca) { if (!q.on && q.v > 0) { x.strokeStyle = '#ffcf3f'; x.lineWidth = 4; x.beginPath(); x.arc(q.x, q.y - 14, 20, -1.57, -1.57 + q.v / .7 * 6.28); x.stroke(); } }
    for (const c of g.gh) {
      const top = c.y - UT_W[c.k] * { gshy: 1.12, ghungry: 1.85, gchild: 1.08, ggrump: 1.3 }[c.k] - 5; if (c.st === 'bye') { const q = c.t / 1.1; x.globalAlpha = 1 - q; sftDraw(x, c.a === 'light' ? 'flame' : c.a, c.x, c.y - 18, 26); x.globalAlpha = 1; continue; } if (c.st !== 'wait') continue;
      if (!c.li) this.ghost(x, c, T, (g.up > 2 ? .34 : .09) * c.a0); if (c.lt > .5 && c.k !== 'ggrump') this.say(x, c, top, T); if (c.k === 'ggrump' && c.hold > 0) { x.strokeStyle = '#0008'; x.lineWidth = 8; x.beginPath(); x.arc(c.x, c.y - 34, 42, 0, 7); x.stroke(); x.strokeStyle = '#ffcf3f'; x.lineWidth = 5; x.beginPath(); x.arc(c.x, c.y - 34, 42, -1.57, -1.57 + c.hold / 1.6 * 6.28); x.stroke(); }
      if (c.left < c.pat * .3 && Math.floor(T / 260) % 2) wgTxt(x, '!', c.x + (c.lt > .5 ? 30 : 0), c.lt > .5 ? c.y - 30 : top, 24, '#ffb3a6');
    }
    for (const f of g.fly) { const q = Math.min(1, (T - f.t) / 330), a = f.x + (f.c.x - f.x) * q, b = f.y + (f.c.y - 20 - f.y) * q - Math.sin(q * Math.PI) * 40; sftDraw(x, f.k, a, b, 30); }
  },
};
