'use strict';
/* 🧹 the temple boy: sweep the leaves of the old tree into the basket. A dog wants to knock it over, a hen scratches the leaves about: sweep at them; the wind blows; the bell must ring when its circle closes.
   (part of game.js: `//#part shifttempleboy.js`; frame = shift.js; what counts = server/shift.js: five leaves = one, an animal sent off = one, a bell on time = one) */
const TB_B = [330, 246], TB_RING = 2600;   // the basket; how long a bell's circle takes to close
SFTK.templeboy = {
  name: 'กวาดลานวัด', unit: 'งานที่เสร็จ', say: 'ต้อนใบไม้ลงเข่ง ตีระฆังให้ตรงเวลา', own: 1, slots: [200], h: 236, y1: 300, em: [23, 9.4], walk: 1,
  how: [['broom', 'ลากนิ้วบนลาน กวาดใบไม้ไปลงเข่ง'], ['dogb', 'หมากับไก่มาคุ้ย เอาไม้กวาดไล่'], ['tbell', 'กดตีระฆังตอนวงกลมหดมาพอดี']],
  up: [['broom', 'ไม้กวาดด้ามใหญ่', 'กวาดได้กว้างขึ้น 25%'], ['tbasket', 'เข่งใบใหญ่', 'ใบไม้ใกล้เข่งไหลลงเอง'], ['dogb', 'ขนมหมา', 'หมากับไก่มาน้อยลงครึ่งหนึ่ง']],
  desk(g) {
    Object.assign(g, { lf: [], b: { x: 200, y: 210, vx: 0, vy: 0, side: 1 }, to: [200, 210], kd: {}, got: 0, sum: 0, nl: 0, an: null, na: 21e3, ns: 70, nb: 85, bl: null, bt: 15e3, wind: null, wt: 0, sw: 0 });
    for (let i = 0; i < 12; i++) this.leaf(g, 50 + Math.random() * 240, 124 + Math.random() * 150, 0);
    g.dk.innerHTML = `<div class="twD"><div class="twC">${sftPic('tbasket', 4)}<div><b>ใบไม้ลงเข่ง</b><u>${'<i></i>'.repeat(5)}</u></div></div><button data-b="1" data-key="1">${sftPic('tbell', 4.4)}<i></i><b>ตีระฆัง</b></button></div>`;
    g.dk.onpointerdown = e => { if (!e.target.closest('[data-b]') || g.over || !g.on) return; e.preventDefault(); this.bell(g); };
    sftLead(g, g.c, e => { g.to = sftXY(g, e); g.used = 1; });
  },
  key(g, d) { if (d && g.on && !g.over) this.bell(g); }, arrow(g, d, on) { g.kd[d] = on; if (on) g.used = 1; }, left() { },
  phase(g, ph) { sftBig(g, ['', 'หมากับไก่มาแล้ว', 'ลมเริ่มแรง', 'ญาติโยมใกล้มาถึง'][ph]); if (ph > 1) g.wt = sftNow() + 5000; },
  leaf(g, x, y, z = 80) { const q = Math.random(); g.lf.push({ x, y, vx: 0, vy: 0, z, r: Math.random() * 6, k: q < .07 ? 'bodhi' : q < .55 ? 'leaf0' : 'leaf1' }); },
  own(g, n, a, x, y) { const c = sftNext(g, g.ph, g.ph * 100 + n); if (!c) return; c.x = x; c.py = y; sftDone(g, c, a); c.st = 'off'; },
  gone(g, n, why, x, y) { const c = sftNext(g, g.ph, g.ph * 100 + n); if (c) { c.x = x; sftGone(g, c, why, y); c.st = 'off'; } },
  bell(g) {
    const T = sftNow(), b = g.bl, e = g.dk.querySelector('[data-b]'); FX.play('bell', .5); g.hit = T; if (!b) return; const d = T - b.at; if (d < -1100) return; g.bl = null; e.classList.remove('todo');
    if (Math.abs(d) > 330) return this.gone(g, g.nb++, 'ยังไม่ถึงเวลา', 200, 150); const c = sftNext(g, g.ph, g.ph * 100 + g.nb++); if (c) { c.x = 200; c.py = 150; c.left = c.pat * (1 - Math.abs(d) / 330); sftDone(g, c, 'bell'); c.st = 'off'; }
  },
  shoo(g) { const a = g.an; if (!a || a.st === 'off') return; a.st = 'off'; a.v = a.x < 200 ? -200 : 200; FX.play('pet', [a.k === 'dog' ? 'dog' : 'bird', .7]); g.shood = 1; if (g.ns < 85) this.own(g, g.ns++, 'shoo', a.x, a.y - 46); },
  tick(g, dt, t) {
    const T = sftNow(), left = G.wsh.ms - t, B = g.b, R = 32 * (g.up > 0 ? 1.25 : 1), K = g.kd; if (g.ps !== g.ph) { g.ps = g.ph; g.ns = 70; g.nb = 85; }
    if (K.l || K.r || K.u || K.d) { g.to = [B.x + ((K.r ? 1 : 0) - (K.l ? 1 : 0)) * 46, B.y + ((K.d ? 1 : 0) - (K.u ? 1 : 0)) * 40]; }
    const tx = Math.max(18, Math.min(382, g.to[0])), ty = Math.max(104, Math.min(292, g.to[1])), dx = tx - B.x, dy = ty - B.y, n = Math.hypot(dx, dy), m = Math.min(n, 430 * dt * Math.min(1, .25 + n / 40)); B.vx = n ? dx / n * m / dt : 0; B.vy = n ? dy / n * m / dt : 0; B.x += B.vx * dt; B.y += B.vy * dt; if (Math.abs(B.vx) > 30) B.side = Math.sign(B.vx); const sp = Math.hypot(B.vx, B.vy);
    if (g.lf.length < g.X.n[g.ph] && T > g.nl && left > 5000) { g.nl = T + 260; const near = Math.random() < .55; this.leaf(g, near ? 40 + Math.random() * 150 : 90 + Math.random() * 190, 124 + Math.random() * 150); }
    if (g.wt && T > g.wt && left > 5000) { g.wind = { d: Math.random() < .7 ? -1 : 1, t: T }; g.wt = T + 15e3 + Math.random() * 6e3; FX.play('fwup'); } if (g.wind && T - g.wind.t > 2300) g.wind = null; let hit = 0;
    for (const l of g.lf) {
      if (l.z > 0) { l.z -= 105 * dt; l.x += Math.sin(T / 190 + l.r) * 22 * dt; continue; } const a = l.x - B.x, b = l.y - B.y, d = Math.hypot(a, b) || 1;
      if (d < R && sp > 25) { l.vx = B.vx + (B.x + B.vx / sp * 17 - l.x) * 5; l.vy = B.vy + (B.y + B.vy / sp * 17 - l.y) * 5; hit = 1; } if (g.wind) l.vx += g.wind.d * 210 * dt;
      const p = TB_B[0] - l.x, q = TB_B[1] - 12 - l.y, e = Math.hypot(p, q); if (g.up > 1 && e < 72) { l.vx += p / e * 420 * dt; l.vy += q / e * 420 * dt; }
      l.x += l.vx * dt; l.y += l.vy * dt; l.r += l.vx * dt * .05; const f = Math.exp(-4.2 * dt); l.vx *= f; l.vy *= f; if (l.x < 14 || l.x > 386) { l.x = Math.max(14, Math.min(386, l.x)); l.vx *= -.4; } if (l.y < 108 || l.y > 292) { l.y = Math.max(108, Math.min(292, l.y)); l.vy *= -.4; }
      if (e < 34) { l.in = 1; const k = l.k === 'bodhi' ? 3 : 1; g.got += k; g.sum += k; g.used = 2; FX.play('pop'); if (k > 1) sftPop(g, l.x - 40, l.y - 30, 'ใบโพธิ์ x3', '#c9f0a0', 17); }
    }
    g.lf = g.lf.filter(l => !l.in); while (g.got >= 5) { g.got -= 5; if (g.idx[g.ph] < 70) { const c = sftNext(g); c.x = TB_B[0] - 20; c.py = TB_B[1] - 62; sftDone(g, c, 'leaf'); c.st = 'off'; } } if (hit && T > g.sw) { g.sw = T + 330; FX.play('sweep'); }
    if (g.pg !== g.got) { g.pg = g.got; g.dk.querySelectorAll('.twC u i').forEach((e, i) => e.classList.toggle('on', i < g.got)); }
    // animals
    let a = g.an; if (!a && g.ph && t > g.na && left > 8000) { const s = Math.random() < .62 ? -1 : 1, k = Math.random() < .6 ? 'dog' : 'hen'; a = g.an = { k, x: 200 + s * 235, y: 170 + Math.random() * 70, v: 0, st: 'come', t: T, to: k === 'dog' ? [TB_B[0] - 40, TB_B[1] + 4] : [90 + Math.random() * 170, 160 + Math.random() * 100], f: 0 }; FX.play('pet', [k === 'dog' ? 'dog' : 'bird', .4]); }
    if (a) {
      const s = a.k === 'dog' ? 88 + g.ph * 10 : 62; if (a.st === 'come') { const p = a.to[0] - a.x, q = a.to[1] - a.y, d = Math.hypot(p, q); if (d < 5) { a.st = 'dig'; a.t = T; } else { a.v = p / d * s; a.x += a.v * dt; a.y += q / d * s * dt; } }
      else if (a.st === 'dig') { for (const l of g.lf) if (l.z <= 0 && Math.hypot(l.x - a.x, l.y - a.y) < 46 && Math.random() < dt * 5) { l.vx += (Math.random() - .5) * 260; l.vy += (Math.random() - .5) * 200; } if (T - a.t > (a.k === 'dog' ? 2400 : 5200)) { a.st = 'off'; a.v = a.x < 200 ? -150 : 150; if (a.k === 'dog') for (let i = 0; i < 6; i++) { this.leaf(g, TB_B[0] - 24, TB_B[1] - 6, 0); const l = g.lf[g.lf.length - 1]; l.vx = -120 - Math.random() * 220; l.vy = -160 + Math.random() * 260; } if (g.ns < 85) this.gone(g, g.ns++, a.k === 'dog' ? 'เข่งล้ม!' : 'ไก่คุ้ยหมด!', a.x, a.y - 50); } }
      else { a.x += a.v * dt; if (Math.abs(a.x - 200) > 245) { g.an = null; g.na = t + (14e3 - g.ph * 1800 + Math.random() * 6e3) * (g.up > 2 ? 2 : 1); } } a.f += dt * 11; if (a.st !== 'off' && Math.hypot(a.x - B.x, a.y - 8 - B.y) < 42 && sp > 40) this.shoo(g);
    }
    // the bell
    const e = g.dk.querySelector('[data-b]'); if (!g.bl && t > g.bt && left > 5000 && g.nb < 99) { g.bl = { at: T + TB_RING }; g.bt = t + 19e3 + Math.random() * 6e3; e.classList.add('todo'); FX.play('notice'); }
    e.style.setProperty('--r', g.bl ? Math.max(.6, 1 + Math.max(-.4, (g.bl.at - T) / TB_RING * 1.5)) : 0); if (g.bl && T > g.bl.at + 330) { g.bl = null; e.classList.remove('todo'); this.gone(g, g.nb++, 'ลืมตีระฆัง', 200, 150); }
    sftTip(!g.first || g.n > 12 ? '' : g.bl ? 'กด <b>ตีระฆัง</b> ตอนวงกลมหดมาพอดี' : a && a.st !== 'off' && !g.shood ? 'เอา<b>ไม้กวาด</b>ไปไล่มัน' : g.used !== 2 ? '<b>ลากนิ้ว</b>กวาดใบไม้ไปลงเข่ง' : '');
  },
  draw(g, x) {
    const T = sftNow(), B = g.b, L = [], sh = (a, b, w) => { x.fillStyle = '#8a643433'; x.beginPath(); x.ellipse(a, b, w, w * .3, 0, 0, 7); x.fill(); }, sp = Math.hypot(B.vx, B.vy);
    for (const l of g.lf) L.push([l.z > 0 ? 999 : l.y - 8, () => { sh(l.x, l.y + 4, l.k === 'bodhi' ? 9 : 7); x.save(); x.translate(l.x, l.y - Math.max(0, l.z)); x.rotate(l.r); const w = l.k === 'bodhi' ? 21 : 18; sftDraw(x, l.k, 0, w / 2, w); x.restore(); }]);
    L.push([TB_B[1] + 12, () => { const [X, Y] = TB_B; sh(X, Y + 13, 34); sftDraw(x, 'tbasket', X, Y + 16, 66); if (g.sum) sftDraw(x, ['pile0', 'pile1', 'pile2'][Math.min(2, Math.floor(g.sum / 25))], X, Y - 22, 22 + Math.min(26, g.sum * .4)); }]);
    const mx = B.x - B.side * 20, my = Math.max(150, B.y - 3); L.push([my, () => { sh(mx, my, 17); if (chImg) drawCharTo(x, { ...pplMe(), of: 'templeboy' }, mx, my, 78 / CH_REF, 'side', sp > 25 ? Math.floor(T / 120) % 4 : 0, B.side < 0); }]);
    L.push([my + 1, () => { x.save(); x.translate(B.x, B.y + 4); x.rotate(B.side * (.3 + (sp > 25 ? Math.sin(T / 70) * .14 : 0)) * -1); const [, , , w, h] = SFT.at?.broom || [0, 0, 0, 1, 3]; sftDraw(x, 'broom', 0, 0, 72 * (g.up > 0 ? 1.12 : 1) * w / h); x.restore(); }]);
    const a = g.an; if (a) L.push([a.y, () => { const n = a.k === 'dog' ? a.st === 'dig' ? 'dogb' : 'doga' : 'hen', w = a.k === 'dog' ? 66 : 44; sh(a.x, a.y, w * .4); x.save(); x.translate(a.x, a.y - (a.st === 'dig' ? Math.abs(Math.sin(T / 90)) * 2 : Math.abs(Math.sin(a.f)) * 4)); if (a.st === 'dig' ? a.x > 330 : a.v < 0) x.scale(-1, 1); sftDraw(x, n, 0, 1, w); x.restore(); if (a.st !== 'off') sftMark(x, a.x, a.y - w * .95); }]);
    L.sort((p, q) => p[0] - q[0]).forEach(p => p[1]());
    if (g.wind) { const k = (T - g.wind.t) / 2300; x.strokeStyle = '#ffffffb0'; x.lineWidth = 2.4; x.lineCap = 'round'; for (let i = 0; i < 9; i++) { const X = 200 + g.wind.d * (((k * 700 + i * 83) % 520) - 260), Y = 118 + i * 19; x.beginPath(); x.moveTo(X, Y); x.quadraticCurveTo(X + 22, Y - 6, X + 44, Y); x.stroke(); } }
  },
};
