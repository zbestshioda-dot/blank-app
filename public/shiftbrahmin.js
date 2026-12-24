'use strict';
/* 🔱 the brahmin: a kind ceremony at night. Trace the figure of light on the stone in one go (lifting the finger is fine: go on from the dot) before the candle has burnt down.
   Naughty spirits come to blow the candle out: hold the shelter button while they blow. The green one only teases. (part of game.js: `//#part shiftbrahmin.js`; frame = shift.js; figures = SHAPE in server/shift.js) */
const BR_N = 90, BR_C = [200, 142], BR_G = { spb: [1150, 900], spo: [700, 800], spg: [1300, 0] };   // points of a figure; the foot of the candle; each spirit: how long it breathes in, how long it blows (ms)
// a figure as a line through a square of -1..1 (plain shapes on purpose: no real sacred signs)
const BR_F = (() => {
  const C = Math.cos, S = Math.sin, P = Math.PI, poly = L => u => { const n = L.length - 1, i = Math.min(n - 1, Math.floor(u * n)), k = u * n - i; return [L[i][0] + (L[i + 1][0] - L[i][0]) * k, L[i][1] + (L[i + 1][1] - L[i][1]) * k]; };
  return {
    moon: u => u < .56 ? (a => [.15 + C(a) * .85, S(a) * .95])(-P * .33 - u / .56 * P * 1.34) : (a => [.42 + C(a) * .62, S(a) * .82])(P * .66 + (u - .56) / .44 * P * .68),
    leaf: u => { const a = u * 2, k = a < 1 ? a : 2 - a; return [-.95 + k * 1.9, (a < 1 ? -1 : 1) * S(k * P) * .8]; },
    wave: u => [-1 + u * 2, S(u * P * 4) * .72],
    eight: u => [S(u * 2 * P) * .98, S(u * 4 * P) * .78],
    star: poly([0, 2, 4, 1, 3, 0].map(i => [S(i * .4 * P) * .95, -C(i * .4 * P) * .98 + .06])),
    shell: u => { const a = u * P * 4.5, r = .12 + u * .86; return [C(a) * r, S(a) * r]; },
    lotus: u => { const a = -P / 2 + u * 2 * P, r = .5 + .5 * Math.abs(S(u * P * 5)); return [C(a) * r, S(a) * r]; },
  };
})();
const brPath = c => { const f = BR_F[c.k], raw = Array.from({ length: 601 }, (_, i) => { const [x, y] = f(i / 600); return [200 + (c.m ? -x : x) * 118, 205 + y * 57]; }), d = [0]; for (let i = 1; i < 601; i++) d.push(d[i - 1] + Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1])); let j = 0; return Array.from({ length: BR_N }, (_, i) => { const w = d[600] * i / (BR_N - 1); while (j < 600 && d[j] < w) j++; return raw[j]; }); };   // evenly spaced on the stone
SFTK.brahmin = {
  name: 'วงพิธีปัดเป่า', unit: 'พิธีที่สำเร็จ', say: 'วาดเส้นแสงให้ครบก่อนเทียนดับ', at: 'เข้ากะได้ที่พระอุโบสถในวัด', own: 1, slots: [200], h: 214, y1: 284, em: [23, 9], walk: 1,
  how: [['point', 'ลากนิ้วจากจุดสว่าง ไปตามเส้นแสงบนแท่น'], ['spb', 'ผีซนมาเป่าเทียน กดบังไฟค้างไว้'], ['spg', 'ผีตัวเขียวแค่มาแกล้ง ไม่ต้องบัง']],
  up: [['mcand3', 'เทียนขี้ผึ้งแท้', 'เทียนไหม้ช้าลง 25%'], ['thread', 'สายสิญจน์', 'ลากห่างเส้นได้มากขึ้น'], ['conch', 'หอยสังข์', 'เส้นแสงไม่จางหาย เห็นครบตลอด']],
  desk(g) {
    Object.assign(g, { cu: null, nt: 0, gh: null, ng: 9e3, sh: 0, pw: 1, wt: 0, sp: [], bl: 0, ls: null, nq: 70, wh: [], ok: 0 }); sftImg('monk');
    g.dk.innerHTML = `<div class="brD"><button data-s="1" data-key="1">${sftPic('bhand', 6)}<b>บังไฟ<small>กดค้างตอนผีเป่า</small></b><u><i></i></u></button></div>`;
    const b = g.sb = g.dk.querySelector('button'); b.onpointerdown = e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch { } this.shield(g, 1); }; b.onpointerup = b.onpointercancel = () => this.shield(g, 0);
    sftLead(g, g.c, (e, first) => { if (g.drag !== e.pointerId) return; const p = sftXY(g, e); if (first) g.ls = null; this.draw1(g, g.ls || p, p); g.ls = p; });
  },
  key(g, d) { this.shield(g, d ? 1 : 0); }, left() { },
  phase(g, ph) { g.nq = 70; sftBig(g, ['', 'ผีซนมาแล้ว', 'เส้นแสงเริ่มจาง', 'ผีมาถี่ขึ้น'][ph]); },
  shield(g, on) { if (on && (!g.on || g.over || g.pw < .12)) return; if (on && !g.sh) FX.play('whoosh'); g.sh = on; g.sb.classList.toggle('on', !!on); },
  // the finger went from a to b: take the light along
  draw1(g, a, b) {
    const c = g.cu; if (!c || !g.on || g.over || c.fin) return; const R = 19 * (g.up > 1 ? 1.35 : 1), n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 5)), was = c.at;
    for (let s = 1; s <= n; s++) {
      const x = a[0] + (b[0] - a[0]) * s / n, y = a[1] + (b[1] - a[1]) * s / n; let best = -1, bd = R; for (let i = c.at; i < Math.min(BR_N, c.at + 7); i++) { const d = Math.hypot(c.p[i][0] - x, c.p[i][1] - y); if (d <= bd) { bd = d; best = i; } }
      if (best >= 0) { c.at = Math.max(c.at, best); c.dv += bd; c.dn++; c.off = 0; } else if (c.at > 0 && Math.hypot(c.p[c.at][0] - x, c.p[c.at][1] - y) > R * 1.8 && !c.off) { c.off = 1; c.bad++; FX.play('puff'); }
    }
    if (c.at > was) { g.ink = sftNow(); if (Math.floor(c.at / 9) > Math.floor(was / 9)) FX.play('tick99'); }
    if (c.at >= BR_N - 2) this.finish(g, c);
  },
  finish(g, c) { const T = sftNow(); c.fin = T; g.ok++; c.left *= Math.max(.2, 1 - c.bad * .15 - Math.max(0, c.dv / c.dn - 5) * .05); c.x = 200; c.py = 196; g.nt = T + 620; FX.play('chime'); navigator.vibrate?.(18); sftDone(g, c, c.a); c.st = 'off'; },
  tick(g, dt, t) {
    const T = sftNow(), left = G.wsh.ms - t; let c = g.cu;
    if (c?.fin && T > g.nt) c = g.cu = null; if (!c && T > g.nt && left > 1500 && g.idx[g.ph] < 70 && (c = g.cu = sftNext(g))) { c.p = brPath(c); Object.assign(c, { at: 0, bad: 0, dv: 0, dn: 0, t0: T }); g.ls = null; }
    if (g.sh) { g.pw = Math.max(0, g.pw - dt / 2.4); if (!g.pw) this.shield(g, 0); } else g.pw = Math.min(1, g.pw + dt / 1.7);
    if (g.bs !== (g.pw * 50 | 0)) { g.bs = g.pw * 50 | 0; g.sb.querySelector('u i').style.transform = `scaleX(${g.pw})`; }
    let h = g.gh;
    if (!h && t > g.ng && left > 5000) { const r = Math.random(), k = g.ph > 1 && r < .25 ? 'spg' : g.ph && r < .55 ? 'spo' : 'spb', d = Math.random() < .5 ? -1 : 1; h = g.gh = { k, d, x: BR_C[0] + d * 240, y: 132, st: 'in', t: T, hit: 0, n: 0 }; FX.play('invite'); }
    if (h) {
      const B = BR_G[h.k]; if (h.st === 'in') { h.x -= h.d * 150 * dt; if ((h.x - BR_C[0]) * h.d <= 62) { h.st = 'puff'; h.t = T; } }
      else if (h.st === 'puff' && T - h.t > B[0]) { if (h.k === 'spg') { h.st = 'out'; h.t = T; sftPop(g, h.x, 70, 'คิกคัก', '#cfe9b8', 17); } else { h.st = 'blow'; h.t = T; h.hit = 0; FX.play('fwup'); } }
      else if (h.st === 'blow') {
        if (!g.sh) { h.hit += dt; if (c && !c.fin) c.left -= c.pat * dt * .62; g.bl = T; }
        if (T - h.t > B[1]) { if (h.hit < .3) { h.st = 'calm'; h.t = T; const w = g.nq < 99 && sftNext(g, g.ph, g.ph * 100 + g.nq++); if (w) { w.x = h.x; w.py = 74; w.left = w.pat * (1 - h.hit * 2); sftDone(g, w, 'calm'); w.st = 'off'; } } else { h.st = 'out'; h.t = T; } }
      }
      else if (h.st === 'out') { h.x += h.d * 190 * dt; if (Math.abs(h.x - 200) > 240) h.st = 'gone'; } else if (h.st === 'calm') { h.y -= 46 * dt; if (T - h.t > 1500) h.st = 'gone'; }
      if (h.st === 'gone') { g.gh = null; g.ng = t + [6000, 5200, 4300, 3200][g.ph] * (.7 + Math.random() * .6); }
    }
    g.sb.classList.toggle('todo', !!h && !g.sh && (h.st === 'blow' || h.st === 'puff' && h.k !== 'spg'));
    if (c && !c.fin) { c.left -= dt; if (c.left <= 0) { c.x = 200; sftGone(g, c, 'เทียนดับ จุดใหม่', 120); c.st = 'off'; g.cu = null; g.nt = T + 900; g.dark = T; } }
    sftTip(!g.first && !(h && g.ph < 2) || g.ok > 8 ? '' : h?.st === 'blow' || h?.st === 'puff' ? h.k === 'spg' ? 'ตัวเขียวแค่แกล้ง <b>วาดต่อได้เลย</b>' : 'กด <b>บังไฟ</b> ค้างไว้' : c && !c.fin && g.ok < 3 ? c.at ? 'ลากตามเส้นต่อไป' : 'แตะ <b>จุดสว่าง</b> แล้วลากตามเส้น' : '');
  },
  draw(g, x) {
    const T = sftNow(), c = g.cu, h = g.gh, [cx, cy] = BR_C, li = c ? c.fin ? 1 : Math.max(0, c.left / c.pat) : 0, line = (a, b) => { x.beginPath(); for (let i = a; i <= b; i++) x[i === a ? 'moveTo' : 'lineTo'](c.p[i][0], c.p[i][1]); x.stroke(); }, glow = (a, b, r, o) => { const q = x.createRadialGradient(a, b, 0, a, b, r); q.addColorStop(0, `rgba(255,214,120,${o})`); q.addColorStop(1, 'rgba(255,190,90,0)'); x.fillStyle = q; x.fillRect(a - r, b - r, r * 2, r * 2); };
    x.fillStyle = `rgba(14,14,34,${(.34 * (1 - li)).toFixed(3)})`; x.fillRect(g.vx - 2, g.vy - 2, 404, 304);
    sftDraw(x, 'baisri', 74, 160, 40); sftDraw(x, 'hwater', 322, 158, 42); if (chImg) drawCharTo(x, { ...pplMe(), of: 'brahmin' }, 118, 158, 84 / CH_REF, 'front', 0, false);
    glow(cx, cy - 34, 30 + li * 46, .2 + li * .4);
    if (g.sh) sftDraw(x, 'bhand', cx, cy + 4, 62); else { const n = li > .66 ? 'mcand3' : li > .33 ? 'mcand2' : li > 0 ? 'mcand1' : 'mcand0', s = SFT.at?.[n]; if (s) { x.save(); x.translate(cx, cy); if (T - g.bl < 120) x.transform(1, 0, Math.sin(T / 24) * .05, 1, 0, 0); sftDraw(x, n, 0, 0, 58 * s[3] / s[4]); x.restore(); } }
    if (c) { const k = Math.PI * 2 * li; x.lineWidth = 5; x.strokeStyle = '#3a2412aa'; x.beginPath(); x.arc(cx + 34, cy - 40, 10, 0, 7); x.stroke(); x.lineWidth = 3.4; x.strokeStyle = li < .3 ? '#ff7a50' : '#ffd76a'; x.beginPath(); x.arc(cx + 34, cy - 40, 10, -Math.PI / 2, -Math.PI / 2 + k); x.stroke(); }
    if (c) {
      x.lineJoin = x.lineCap = 'round'; const N = BR_N - 1, seen = c.f && g.up < 3 ? Math.min(N, Math.max(c.at + 14, T - c.t0 < 1300 ? N : 0)) : N, al = c.fin ? Math.max(0, 1 - (T - c.fin) / 600) : 1; x.globalAlpha = al;
      if (!c.fin) { x.lineWidth = 9; x.strokeStyle = '#1c2636'; line(c.at, seen); x.lineWidth = 5; x.strokeStyle = '#b9cdea'; line(c.at, seen); x.fillStyle = '#4d6488'; for (let i = c.at + 6; i < seen - 2; i += 9) { const a = Math.atan2(c.p[i + 2][1] - c.p[i][1], c.p[i + 2][0] - c.p[i][0]), [u, v] = c.p[i]; x.beginPath(); x.moveTo(u + Math.cos(a) * 5, v + Math.sin(a) * 5); x.lineTo(u + Math.cos(a + 2.5) * 4.4, v + Math.sin(a + 2.5) * 4.4); x.lineTo(u + Math.cos(a - 2.5) * 4.4, v + Math.sin(a - 2.5) * 4.4); x.fill(); } }
      if (c.at) { const e = c.fin ? N : c.at; x.globalAlpha = al * .35; x.lineWidth = 17 + (c.fin ? (T - c.fin) / 40 : 0); x.strokeStyle = '#ffcf5a'; line(0, e); x.globalAlpha = al; x.lineWidth = 6.5; x.strokeStyle = '#ffdf7c'; line(0, e); x.lineWidth = 2.6; x.strokeStyle = '#fffbe6'; line(0, e); }
      if (!c.fin) { const [u, v] = c.p[c.at], q = 8 + Math.sin(T / 150) * 2.4; glow(u, v, 26, .7); x.fillStyle = '#fff6cf'; x.strokeStyle = '#c47a1c'; x.lineWidth = 2.4; x.beginPath(); x.arc(u, v, q, 0, 7); x.fill(); x.stroke(); if (g.first && !g.ok && !c.at) sftDraw(x, 'point', u + 12, v + 52 + Math.sin(T / 200) * 3, 24); }
      if (c.vip) sftDraw(x, 'star', cx - 32, cy - 30, 20); x.globalAlpha = 1;
    }
    if (h) {
      const n = h.st === 'calm' ? 'spw' : h.k, z = h.st === 'puff' && h.k !== 'spg' ? 1 + (T - h.t) / BR_G[h.k][0] * .16 : 1, W = h.st === 'calm' ? 70 : 58; x.globalAlpha = h.st === 'calm' ? Math.max(0, 1 - (T - h.t) / 1500) : 1;
      x.save(); x.translate(h.x, h.y + Math.sin(T / 260) * 4); x.scale(h.d * z, z); sftDraw(x, n, 0, 0, W); x.restore();
      if (h.st === 'blow') { x.save(); x.translate(h.x - h.d * 38, h.y - 10); x.scale(-h.d, 1); x.globalAlpha = .65 + Math.sin(T / 60) * .3; sftDraw(x, 'gust', (T / 9) % 9, 0, 40); x.restore(); } x.globalAlpha = 1;
    }
  },
};
