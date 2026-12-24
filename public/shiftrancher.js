'use strict';
/* 🐄 the rancher's shift: your finger leads the dog, the animals run from the dog: drive each into the pen with its picture. Chase the wolf away.
   (part of game.js: `//#part shiftrancher.js`; frame = shift.js; who comes and which pen is whose = server/shift.js) */
const RN_G = [75.5, 200, 324.5], RN_P = [76, 200, 325], RN_K = { cow: { v: 58, R: 64, w: 56, n: 'วัว' }, sheep: { v: 68, R: 66, w: 47, n: 'แกะ' }, chicken: { v: 82, R: 56, w: 25, n: 'ไก่' } };   // the gates and pens of the picture (400 x 300); how fast, how shy, how wide
const rnDraw = (x, k, a, b, w, f, left) => { x.save(); x.translate(a, b); if (left) x.scale(-1, 1); if (k === 'cow' || k === 'chicken') sftStand(x, sftBld(`an_${k}${f % (k === 'cow' ? 4 : 5)}`), 0, 0, w); else sftDraw(x, k + f % 4, 0, 0, w); x.restore(); };
SFTK.rancher = {
  name: 'ต้อนเข้าคอก', unit: 'ต้อนแล้ว', say: 'พาหมาไล่สัตว์เข้าคอก ระวังหมาป่า', own: 1, slots: [200], h: 300, y1: 300, em: [23, 15], walk: 1, all: H => H < 300 ? 300 - H : 0,
  how: [['dog0', 'ลากนิ้วพาหมาไป สัตว์จะวิ่งหนีหมา'], ['sheep0', 'อ้อมไปข้างล่าง แล้วไล่ขึ้นเข้าคอกที่มีรูปเดียวกัน'], ['wolf0', 'หมาป่ามา พาหมาวิ่งใส่ให้หนีไป']],
  up: [['sheep1', 'หญ้าหวาน', 'สัตว์อยู่ในทุ่งนานขึ้น 25%'], ['dog1', 'หมาแชมป์', 'หมาวิ่งเร็วขึ้น สัตว์กลัวจากไกลขึ้น'], ['bell', 'กระดิ่งหน้าคอก', 'สัตว์ใกล้คอกตัวเองจะเดินเข้าไปเอง']],
  desk(g) {
    Object.assign(g, { an: [], dog: { x: 200, y: 250, tx: 200, ty: 250, l: 0, r: 0 }, in: [[], [], []], nx: 0, kx: {} }); for (let i = 0; i < 5; i++) { if (i < 4) sftBld('an_cow' + i); sftBld('an_chicken' + i); }
    g.dk.innerHTML = '<div class="rnP"><i></i><b>ลากนิ้วตรงนี้ หรือบนทุ่งก็ได้</b></div>'; const p = g.dk.querySelector('.rnP');
    const pad = e => { const r = p.getBoundingClientRect(); this.aim(g, 6 + 388 * (e.clientX - r.left) / r.width, 130 + (this.fb(g) - 130) * (e.clientY - r.top) / r.height); }, fld = e => { const r = g.c.getBoundingClientRect(); this.aim(g, (e.clientX - r.left) / g.z + g.vx, (e.clientY - r.top) / g.z + g.vy); };
    for (const [el, f] of [[p, pad], [g.c, fld]]) { el.addEventListener('pointerdown', e => { e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch { } g.drag = e.pointerId; g.used = 1; p.classList.add('on'); f(e); }); el.addEventListener('pointermove', e => { if (g.drag === e.pointerId || el === g.c && e.pointerType === 'mouse') f(e); }); for (const n of ['pointerup', 'pointercancel']) el.addEventListener(n, () => { g.drag = null; }); }
  },
  fb: g => Math.min(400, g.vy + (g.H || 300)) - 8,
  aim(g, x, y) { g.dog.tx = Math.max(6, Math.min(394, x)); g.dog.ty = Math.max(130, Math.min(this.fb(g), y)); },
  arrow(g, d, on) { if (d) g.kx[d] = on; }, key() { }, left() { },
  phase(g, ph) { sftBig(g, ['', 'ระวังหมาป่า', 'ฝูงใหญ่มาแล้ว', 'ใกล้ค่ำแล้ว'][ph]); },
  enter1(g) {
    const c = sftNext(g); if (!c) return; const s = Math.random() < .5 ? -1 : 1, fb = this.fb(g); c.x = 200 + s * 225; c.y = 190 + Math.random() * (fb - 225); c.vx = -s * 40; c.vy = 0; c.l = s > 0; c.f = Math.random() * 9; c.st = 'in'; c.wt = 0; g.an.push(c);
    if (c.k === 'wolf') { c.wv = 40 + g.ph * 6; FX.play('groan'); sftPop(g, s < 0 ? 50 : 350, c.y - 30, 'หมาป่า!', '#ffb3a6', 18); }
  },
  away(c) { c.st = 'off'; c.vx = (c.x < 200 ? -1 : 1) * 150; c.vy = 25; },
  tick(g, dt, t) {
    const T = sftNow(), D = g.dog, fb = this.fb(g), U = g.up > 1; if (T > g.nx && g.an.filter(c => c.st === 'in' || c.st === 'wait').length < g.X.n[g.ph] && G.wsh.ms - t > 4000) { this.enter1(g); g.nx = T + (g.n < g.X.n[0] ? 500 : 1100); }
    const k = g.kx, ax = (k.r ? 1 : 0) - (k.l ? 1 : 0), ay = (k.d ? 1 : 0) - (k.u ? 1 : 0); if (ax || ay) { g.used = 1; this.aim(g, D.x + ax * 40, D.y + ay * 40); }
    { const dx = D.tx - D.x, dy = D.ty - D.y, d = Math.hypot(dx, dy), s = Math.min(d, (U ? 330 : 265) * dt); if (d > .5) { D.x += dx / d * s; D.y += dy / d * s; if (Math.abs(dx) > 2) D.l = dx < 0; D.r += s; } D.mv = d > 3; }
    for (const c of g.an) {
      if (c.st === 'off') { c.x += c.vx * dt; c.y += c.vy * dt; c.l = c.vx < 0; c.f += dt * 11; if (c.x < -50 || c.x > 450) c.gone = 1; continue; } if (c.st === 'pen') { c.y -= 60 * dt; c.x += (c.px - c.x) * dt * 4; c.f += dt * 8; if (c.y < c.pyy) { g.in[c.pen].push(c); if (g.in[c.pen].length > 6) g.in[c.pen].shift(); c.gone = 1; } continue; }
      c.left -= dt; const dx = c.x - D.x, dy = (c.y - D.y) * 1.15, d = Math.hypot(dx, dy) || 1;
      if (c.k === 'wolf') {
        if (d < 36) { c.py = c.y - 30; c.x = Math.max(40, Math.min(360, c.x)); sftDone(g, c, 'wolf'); FX.play('pet', ['dog', .8]); this.away(c); c.vx *= 1.4; continue; }
        const P = g.an.filter(o => o.k !== 'wolf' && o.st === 'wait').sort((a, b) => Math.hypot(a.x - c.x, a.y - c.y) - Math.hypot(b.x - c.x, b.y - c.y))[0], q = P ? [P.x - c.x, P.y - c.y] : [200 - c.x, 230 - c.y], n = Math.hypot(...q) || 1; c.x += q[0] / n * c.wv * dt; c.y += q[1] / n * c.wv * dt; c.l = q[0] < 0; c.f += dt * 9; c.st = 'wait';
        if (P && n < 16) { sftGone(g, P, 'โดนไล่หนีไป', P.y - 34); this.away(P); send({ t: 'sh', op: 'lost', i: c.i }); this.away(c); } continue;
      }
      if (c.left <= 0) { sftGone(g, c, 'หนีไปแล้ว', c.y - 34); this.away(c); continue; }
      const K = RN_K[c.k], R = K.R * (U ? 1.15 : 1), own = g.X.pens.indexOf(c.k), gi = RN_G.reduce((b, x, i) => Math.abs(x - c.x) < Math.abs(RN_G[b] - c.x) ? i : b, 0), gx = RN_G[gi], run = Math.max(0, 1 - d / R); let vx, vy;
      if (c.st === 'in') { vx = (c.x < 200 ? 1 : -1) * 46; vy = 0; if (c.x > 40 && c.x < 360) c.st = 'wait'; }
      else if (T < (c.shy || 0)) { vx = 0; vy = 70; }
      else if (run > 0) { const s = K.v * (.55 + run * 1.1); vx = dx / d * s; vy = dy / d * s; if (gi === own && vy < 0 && c.y < 185 && Math.abs(gx - c.x) < 34) vx += (gx - c.x) * 3; if (c.x < 36 || c.x > 364) vy += (dy < 0 ? -1 : 1) * 24; c.wt = 0; }
      else { if (T > c.wt) { c.wt = T + 900 + Math.random() * 1800; const a = Math.random() * 7, s = Math.random() < .45 ? 0 : 11; c.wx = Math.cos(a) * s; c.wy = Math.sin(a) * s; } vx = c.wx || 0; vy = c.wy || 0; if (c.k === 'sheep') { const o = g.an.find(o => o !== c && o.k === 'sheep' && o.st === 'wait'); if (o && Math.hypot(o.x - c.x, o.y - c.y) > 40) { vx += Math.sign(o.x - c.x) * 9; vy += Math.sign(o.y - c.y) * 5; } } if (c.y < 168) vy += 12; }
      if (g.up > 2 && T > (c.shy || 0) && c.st === 'wait') { const q = [RN_G[own] - c.x, 140 - c.y], n = Math.hypot(...q); if (n < 58) { vx = q[0] / n * 46; vy = q[1] / n * 46 - 12; } }
      for (const o of g.an) if (o !== c && o.st === 'wait') { const a = c.x - o.x, b = c.y - o.y, n = Math.hypot(a, b) || 1, m = (K.w + RN_K[o.k]?.w || 40) * .36; if (n < m) { vx += a / n * 26; vy += b / n * 26; } }
      const e = Math.min(1, dt * 9); c.vx += (vx - c.vx) * e; c.vy += (vy - c.vy) * e; c.x += c.vx * dt; c.y += c.vy * dt; const sp = Math.hypot(c.vx, c.vy); if (Math.abs(c.vx) > 4) c.l = c.vx < 0; c.f += dt * Math.min(12, sp * .16); c.mv = sp > 3;
      if (c.st === 'wait') { c.x = Math.max(26, Math.min(374, c.x)); c.y = Math.min(fb - 26, c.y); }
      if (c.y < 148) { if (Math.abs(c.x - gx) > 19) c.y = 148; else if (c.y < 140) { if (gi === own) { c.st = 'pen'; c.pen = own; c.px = RN_P[own] + (Math.random() - .5) * 78; c.pyy = 88 + Math.random() * 28; c.py = 112; c.x = gx; const y = c.y; sftDone(g, c, c.k); c.st = 'pen'; c.y = y; } else { c.y = 142; c.shy = T + 650; c.py = 0; sftSlip(g, c, 'ผิดคอก'); } } }
    }
    g.an = g.an.filter(c => !c.gone);
    const w = g.first && g.n <= 6; sftTip(!w ? '' : g.an.some(c => c.k === 'wolf' && c.st === 'wait') ? '<b>พาหมาไปหาหมาป่า</b> มันจะหนี' : g.used ? 'ให้หมาอยู่ <b>ใต้สัตว์</b> แล้วไล่ขึ้นเข้าคอกที่มีรูปเดียวกัน' : '<b>ลากนิ้ว</b>พาหมาไปไล่สัตว์');
  },
  back(g, x, bg) { x.drawImage(bg, 0, 0, 400, 300); if (g.vy + g.H > 300) { x.save(); x.translate(0, 599.5); x.scale(1, -1); x.drawImage(bg, 0, bg.naturalHeight * .5, bg.naturalWidth, bg.naturalHeight * .5, 0, 150, 400, 150); x.restore(); } },
  draw(g, x) {
    const T = sftNow(), sh = (a, b, w) => { x.fillStyle = '#2a3a1033'; x.beginPath(); x.ellipse(a, b - 1, w * .42, w * .12, 0, 0, 7); x.fill(); };
    g.in.forEach(L => L.slice().sort((a, b) => a.pyy - b.pyy).forEach(c => { sh(c.px, c.pyy, RN_K[c.k].w * .74); rnDraw(x, c.k, c.px, c.pyy, RN_K[c.k].w * .74, 0, c.i % 2); }));
    const L = [...g.an, g.dog].sort((a, b) => a.y - b.y);
    for (const c of L) {
      if (c === g.dog) { sh(c.x, c.y, 50); rnDraw(x, 'dog', c.x, c.y, 58, c.mv ? Math.floor(c.r / 13) : 2, c.l); continue; } const w = c.k === 'wolf' ? 62 : RN_K[c.k].w; sh(c.x, c.y, w); rnDraw(x, c.k, c.x, c.y, w, c.mv || c.st !== 'wait' || c.k === 'wolf' ? Math.floor(c.f) : 0, c.l);
      if (c.st === 'wait') { const y = c.y - w * (c.k === 'chicken' ? 1.25 : .8); if (c.vip) sftDraw(x, 'star', c.x, y, 17); else if (c.k !== 'wolf' && c.left < c.pat * .3 && Math.floor(T / 260) % 2) wgTxt(x, '!', c.x, y - 6, 19, '#ffb3a6'); if (c.k === 'wolf') sftMark(x, c.x, y - 6); }
    }
    g.X.pens.forEach((k, i) => { const a = RN_P[i], b = 36; x.fillStyle = '#fff6e0'; x.strokeStyle = '#6d4322'; x.lineWidth = 2.5; x.beginPath(); x.roundRect(a - 27, b - 17, 54, 34, 8); x.fill(); x.stroke(); const w = { cow: 38, sheep: 36, chicken: 23 }[k]; rnDraw(x, k, a, b + (k === 'chicken' ? 13 : 13), w, 0); });
  },
};
