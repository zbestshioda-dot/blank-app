'use strict';
/* 📷 the photographer's shift: a group wants its picture. Hand over what they came for, wait until everybody looks, smiles and has open eyes with nothing in the way, press.
   The duck calls dreamers, the bell sends the cat and the pigeon off. (part of game.js: `//#part shiftphotographer.js`; frame = shift.js; who comes and what for = server/shift.js) */
const PH_W = {   // what they came for: the thing, its name, three ways to say it
  gradcap: ['หมวกครุย', ['เรียนจบแล้ว!', 'วันนี้รับปริญญา', 'จบสี่ปีพอดี ขอรูปหน่อย']], bouquet: ['ช่อดอกไม้', ['เพิ่งแต่งงานกัน', 'วันครบรอบแต่งงาน', 'พาแฟนมาเจอที่บ้าน']],
  cake: ['เค้ก', ['วันนี้วันเกิด!', 'เป่าเทียนกันมาแล้ว', 'อายุครบอีกปีแล้ว']], phat: ['หมวกปาร์ตี้', ['คืนนี้มีปาร์ตี้', 'ฉลองปีใหม่กัน', 'รวมแก๊งเที่ยวกลางคืน']] };
const PH_BAD = { blink: 'มีคนหลับตา', look: 'มีคนไม่มองกล้อง', dream: 'มีคนใจลอย', sulk: 'มีคนไม่ยิ้ม', cat: 'แมวบังกล้อง', bird: 'นกบังกล้อง', ball: 'ลูกบอลบังกล้อง' };
SFTK.photographer = {
  name: 'สตูดิโอรูปหมู่', unit: 'รูปที่ถ่ายได้', say: 'กดตอนทุกคนยิ้มพร้อมกัน', own: 1, slots: [200], h: 200, y1: 292, em: [23, 21], walk: .7,
  how: [['bouquet', 'ให้ของที่ตรงกับงานของเขา'], ['duck', 'บีบเป็ดเรียกคนใจลอย สั่นกระดิ่งไล่แมวกับนก'], ['instant', 'ทุกคนลืมตา ยิ้ม มองกล้องพร้อมกัน ค่อยกดถ่าย']],
  up: [['album', 'อัลบั้มให้ดูเล่น', 'ลูกค้ารอได้นานขึ้น 25%'], ['duck', 'เป็ดเสียงดัง', 'คนมองกล้องนานขึ้น บีบซ้ำได้เร็วขึ้น'], ['instant', 'ไฟเขียวบนกล้อง', 'กรอบเป็นสีเขียวตอนที่ถ่ายได้']],
  desk(g) {
    Object.assign(g, { at: 0, ob: [], obAt: 9e3, duck: 0, bell: 0, flash: 0, best: null });
    g.dk.innerHTML = `<div class="phO"><b></b><u><s></s></u></div><div class="phP">${Object.entries(PH_W).map(([k, w], i) => `<button data-p="${k}" data-key="${i + 1}">${sftPic(k, 3.5)}<b>${w[0]}</b></button>`).join('')}</div>
      <div class="phT"><button data-h="duck">${sftPic('duck', 4)}<b>เรียก</b></button><button data-h="shot"><svg viewBox="0 0 48 40"><path d="M6 11h9l4-6h10l4 6h9v24H6z"/><circle cx="24" cy="22" r="8"/></svg><b>ถ่าย</b></button><button data-h="bell">${sftPic('pbell', 4)}<b>ไล่</b></button></div>`;
    g.dk.onpointerdown = e => { const p = e.target.closest('[data-p]'), t = e.target.closest('[data-h]'); if (!p && !t || g.over || !g.on) return; e.preventDefault(); if (p) this.prop(g, p); else this[t.dataset.h](g, t); };
  },
  phase(g, ph) { sftBig(g, ['', 'ระวังแมวเดินผ่าน', 'กลุ่มใหญ่มาแล้ว', 'คนเยอะ ใจเย็นๆ'][ph]); },
  hop(b) { b.classList.remove('hop'); void b.offsetWidth; b.classList.add('hop'); },
  prop(g, b) {
    const c = g.sel; if (!c || c.got) return; if (b.dataset.p !== c.a) { this.hop(b); return sftSlip(g, c, 'ไม่ใช่งานนี้'); }
    c.got = 1; b.classList.add('ok'); FX.play('pop'); const T = sftNow(); for (const m of g.grp.m) { m.st = 'ok'; m.at = T; m.end = T + 700 + Math.random() * 2200; }
  },
  duck(g, b) { const T = sftNow(), c = g.sel; if (T < g.duck) return; g.duck = T + (g.up > 1 ? 3200 : 4600); FX.play('giggle'); this.hop(b); b.style.setProperty('--cd', g.duck - T + 'ms'); b.classList.remove('cool'); void b.offsetWidth; b.classList.add('cool'); g.quack = T; if (c?.got) for (const m of g.grp.m) { if (m.st !== 'blink' && m.st !== 'ok') { m.st = 'ok'; m.at = T; } if (m.st === 'ok') m.end = T + (g.up > 1 ? 2300 : 1500) + Math.random() * 900; } },
  bell(g, b) { const T = sftNow(); if (T < g.bell) return; g.bell = T + 1500; FX.play('bell', .4); this.hop(b); for (const o of g.ob) if (o.k !== 'ball' && !o.off) { o.off = 1; o.v *= 3.4; if (o.k === 'cat') FX.play('pet', ['cat', .7]); } },
  wrong(g) { const T = sftNow(), L = g.grp.m, m = L.find(m => m.st !== 'ok' && T - m.at > 170), a = L[0].x - 24, b = L[L.length - 1].x + 24, o = g.ob.find(o => o.x > a - o.w * .3 && o.x < b + o.w * .3); return m ? [PH_BAD[m.st], m] : o ? [PH_BAD[o.k], o] : null; },
  shot(g, b) {
    const c = g.sel, T = sftNow(); if (b) this.hop(b); if (!c || T < g.flash + 450) return; if (!c.got) { g.dk.querySelector('.phP').classList.remove('nudge'); void g.dk.offsetWidth; g.dk.querySelector('.phP').classList.add('nudge'); return sftPop(g, 200, 110, 'ให้ของเขาก่อน', '#ffe7b0', 17); }
    g.flash = T; FX.play('snap'); const w = this.wrong(g); g.snap = w ? 0 : 1; if (w) { c.x = w[1].x; w[1].hit = T; return sftSlip(g, c, w[0]); }
    c.x = 200; g.good = c;   // (the picture is kept at the end of this frame, before the flash)
  },
  key(g, d) { if (d) this.shot(g, g.dk.querySelector('[data-h=shot]')); }, arrow(g, d, on) { if (on && d === 'l') this.duck(g, g.dk.querySelector('[data-h=duck]')); if (on && d === 'r') this.bell(g, g.dk.querySelector('[data-h=bell]')); },
  left() { },
  group(g, c) { const n = c.n, w = n > 4 ? 56 : n > 3 ? 65 : 74; return { c, st: 'in', t: 0, dx: 420, m: Array.from({ length: n }, (_, i) => { const gd = (i + c.i) % 2 ? 'f' : 'm', p = !i && c.vip ? sftWho(g, c) : sftFolk(`${c.s}${i}${g.seed}`, gd), lk = p.lk, F = f => ({ ...p, id: p.id + f, lk: { ...lk, face: f } }); return { x: 200 + (i - (n - 1) / 2) * w, b: i % 2 && n > 2 ? 9 : 0, st: 'ok', at: 0, end: 0, ok: F(gd === 'f' ? 'f7' : 'f4'), blink: F('f15'), dream: F('f10'), sulk: F('f14'), look: p, l: Math.random() < .5 }; }) }; },
  mood(g, m, T) {   // somebody's face changes
    if (m.st !== 'ok') { m.st = 'ok'; m.at = T; m.end = T + 1500 + Math.random() * (3000 - g.ph * 350); return; }
    const L = ['blink', 'blink', 'look', ...(g.ph ? ['dream'] : []), ...(g.ph > 1 ? ['sulk', 'dream'] : [])], s = m.st = L[Math.random() * L.length | 0]; m.at = T; m.l = Math.random() < .5; m.end = T + (s === 'blink' ? 550 + Math.random() * 400 : s === 'look' ? 1000 + Math.random() * 900 : 4500);
  },
  tick(g, dt, t) {
    const T = sftNow(); let G1 = g.grp;
    if (!G1 && T > g.at && G.wsh.ms - t > 3000) { const c = sftNext(g); if (c) { G1 = g.grp = this.group(g, c); g.dk.querySelectorAll('.phP .ok').forEach(b => b.classList.remove('ok')); g.dk.querySelector('.phO b').textContent = ''; } }
    if (G1) {
      G1.t += dt; if (G1.st === 'in') { G1.dx = 420 * Math.max(0, 1 - G1.t / .8) ** 1.5; if (G1.t >= .8) { G1.st = 'on'; g.sel = G1.c; g.dk.querySelector('.phO b').innerHTML = `“${PH_W[G1.c.a][1][G1.c.w]}”${G1.c.vip ? ' <em>คนดัง แต้ม x2</em>' : ''}`; FX.play('pop'); } } else if (G1.st === 'out' && G1.t > (G1.ok ? .95 : .3)) { G1.dx -= dt * 620; if (G1.dx < -430) { g.grp = null; g.at = T + 100; } }
      const c = g.sel; if (c) { if (c.got) for (const m of G1.m) if (T > m.end) this.mood(g, m, T); c.left -= dt; const u = g.dk.querySelector('.phO s'); u.style.transform = `scaleX(${Math.max(0, c.left / c.pat)})`; u.classList.toggle('low', c.left < c.pat * .33); if (c.left <= 0) { c.x = 200; sftGone(g, c, 'ไม่ถ่ายแล้ว', 120); g.sel = null; G1.st = 'out'; G1.t = 0; } }
    }
    if (g.ph && t > g.obAt && g.sel?.got && g.ob.length < (g.ph > 2 ? 2 : 1)) { g.obAt = t + 5200 - g.ph * 700 + Math.random() * 3000; const k = ['cat', 'bird', 'ball'][Math.random() * (g.ph > 1 ? 3 : 2) | 0], s = Math.random() < .5 ? 1 : -1; g.ob.push({ k, x: 200 - s * 250, y: k === 'cat' ? 288 : 175, v: s * { cat: 62, bird: 74, ball: 150 }[k], w: { cat: 92, bird: 60, ball: 46 }[k], f: 0 }); }
    for (const o of g.ob) { o.x += o.v * dt; o.f += dt * (o.off ? 14 : 7); if (o.k === 'bird' && o.off) o.y -= 120 * dt; } g.ob = g.ob.filter(o => Math.abs(o.x - 200) < 260 && o.y > 0);
    const c = g.sel, m = g.first && g.n < 4 && c; sftTip(!m ? '' : !c.got ? 'อ่านว่าเขามาทำไม แล้ว<b>ให้ของที่ตรงกัน</b>' : g.grp.m.some(m => m.st === 'dream' || m.st === 'sulk') ? 'มีคนใจลอย <b>บีบเป็ด</b>เรียก' : g.ob.length ? '<b>สั่นกระดิ่ง</b>ไล่ตัวที่บังกล้อง' : 'ทุกคนลืมตา ยิ้ม มองกล้อง ค่อยกด <b>ถ่าย</b>');
  },
  draw(g, x) {
    const T = sftNow(), G1 = g.grp, H = 140, hd = H * .93;
    if (G1) for (const m of G1.m.slice().sort((a, b) => b.b - a.b)) {
      const c = G1.c, st = G1.st === 'on' && c.got ? m.st : 'ok', a = m.x + G1.dx, y = 262 - m.b, mv = G1.st === 'in' || G1.st === 'out' && G1.dx < 0, sd = mv || st === 'look', sh = m.hit && T - m.hit < 420 ? Math.sin((T - m.hit) / 30) * 3 : 0, up = st === 'ok' && !mv ? Math.sin(T / 480 + m.x) * .8 : st === 'dream' ? 1.5 : 0;
      x.fillStyle = '#7a5a3a30'; x.beginPath(); x.ellipse(a, y - 1, 21, 5, 0, 0, 7); x.fill(); if (chImg) drawCharTo(x, m[st] || m.ok, a + sh, y + up, H / CH_REF, sd ? 'side' : 'front', mv ? Math.floor(T / 130) % 4 : 0, mv ? true : m.l);
      if (c.got) { if (c.a === 'gradcap') sftDraw(x, 'gradcap', a + sh, y - hd * .86 + up, 50); if (c.a === 'phat') sftDraw(x, 'phat', a + sh, y - hd * .93 + up, 23); }
      if (mv) continue; if (st === 'dream') for (let i = 0; i < 3; i++) { const q = (T / 1500 + i / 3) % 1; x.globalAlpha = 1 - q; wgTxt(x, 'z', a + 16 + q * 12, y - hd - 2 - q * 22, 11 + q * 9, '#fff'); x.globalAlpha = 1; } if (st === 'sulk') { x.strokeStyle = '#d8402c'; x.lineWidth = 3; x.lineCap = 'round'; const u = a + 20, v = y - hd - 3; x.beginPath(); x.moveTo(u - 7, v - 3); x.lineTo(u - 2, v - 2); x.lineTo(u - 3, v - 8); x.moveTo(u + 7, v + 3); x.lineTo(u + 2, v + 2); x.lineTo(u + 3, v + 8); x.stroke(); }
    }
    if (G1?.c.got) { if (G1.c.a === 'cake') sftDraw(x, 'cake', 200 + G1.dx, 278, 62); if (G1.c.a === 'bouquet') sftDraw(x, 'bouquet', 200 + G1.dx + (G1.m.length % 2 ? 0 : 0), 252, 40); }
    for (const o of g.ob) { x.save(); const b = o.k === 'ball' ? -Math.abs(Math.sin(o.f * .6)) * 60 : 0; x.translate(o.x, o.y + b + (o.k === 'ball' ? 70 : 0)); if (o.v < 0) x.scale(-1, 1); if (o.k === 'ball') { x.translate(0, -23); x.rotate(o.f * .9); x.translate(0, 23); } sftDraw(x, o.k === 'cat' ? 'pcat' : o.k === 'ball' ? 'pball' : Math.floor(o.f) % 2 ? 'pup' : 'pdown', 0, o.k === 'cat' ? Math.abs(Math.sin(o.f)) * -3 : 0, o.w); x.restore(); }
    if (g.good) { const c = g.good; g.good = null; this.keep(g, c); g.sel = null; G1.st = 'out'; G1.ok = 1; G1.t = 0; G1.dx = 0; sftDone(g, c, c.a); }
    // the finder, the flash, the picture coming out
    const ok = g.up > 2 && g.sel?.got && !this.wrong(g), t = g.vy + 9, b = Math.min(300, g.vy + g.H) - 9, l = 34, r = 366; x.strokeStyle = ok ? '#8fe05a' : '#ffffffd8'; x.lineWidth = ok ? 5 : 3; x.lineCap = 'square'; x.beginPath(); for (const [a, c, p, q] of [[l, t, 1, 1], [r, t, -1, 1], [l, b, 1, -1], [r, b, -1, -1]]) { x.moveTo(a + p * 20, c); x.lineTo(a, c); x.lineTo(a, c + q * 20); } x.stroke();
    if (g.quack && T - g.quack < 600) { const q = (T - g.quack) / 600; x.globalAlpha = 1 - q; x.strokeStyle = '#ffd23e'; x.lineWidth = 4; for (const k of [0, 18]) { x.beginPath(); x.arc(200, b + 20, 30 + q * 130 + k, -2.5, -.64); x.stroke(); } x.globalAlpha = 1; }
    const f = T - g.flash; if (f < 260) { x.fillStyle = `rgba(255,255,255,${(1 - f / 260) * (g.snap ? .95 : .55)})`; x.fillRect(g.vx, g.vy, 400, 400); }
    if (g.last && f < 1500 && g.snap) { const q = Math.min(1, f / 240), o = f > 1150 ? (f - 1150) / 350 : 0; x.save(); x.globalAlpha = 1 - o; x.translate(200, g.vy + g.H * .5 + (1 - q) * 60 - o * 30); x.rotate(-.05); x.scale(.8 + q * .2, .8 + q * .2); x.drawImage(g.last, -78, -86, 156, 172); x.restore(); }
  },
  keep(g, c) {   // the canvas as it is now, in a white frame
    const P = document.createElement('canvas'), W = P.width = 312, H = P.height = 344, x = P.getContext('2d'), z = g.c.width / g.w * g.z, h = Math.min(g.H, 230), y = Math.min(300, g.vy + g.H) - h - 4, w = Math.min(300, h * 282 / 262), hh = w * 262 / 282; x.fillStyle = '#fbf6ea'; x.fillRect(0, 0, W, H); x.imageSmoothingQuality = 'high'; x.drawImage(g.c, (200 - w / 2 - g.vx) * z, (y + (h - hh) - g.vy) * z, w * z, hh * z, 15, 15, 282, 262); x.strokeStyle = '#b9a98a'; x.lineWidth = 3; x.strokeRect(1.5, 1.5, W - 3, H - 3);
    x.fillStyle = '#6d4322'; x.font = `700 27px ${WG_F}`; x.textAlign = 'center'; x.fillText(window.tr ? tr(PH_W[c.a][1][0]) : PH_W[c.a][1][0], W / 2, 320); g.last = P; const v = c.n + (c.vip ? 9 : 0); if (!g.best || v >= g.best.v) g.best = { v, P };
  },
  end(g, el) { if (!g.best) return; const d = document.createElement('div'); d.className = 'phE'; el.before(d); d.append(g.best.P, el); },
};
