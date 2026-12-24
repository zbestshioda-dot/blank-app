'use strict';
/* 🙏 the monk: evening chanting. Lotus flowers drift along the floor to the bowl (upper row) and the small cymbals (lower row); strike as they arrive, hold through a long one. The nearer the better, and the hall fills with light.
   A miss is never scolded: a candle only grows dim. (part of game.js: `//#part shiftmonk.js`; frame = shift.js; the notes = server/shift.js) */
const MK_B = 620, MK_L = { bowl: [249, 'ขันระฆัง'], ching: [281, 'ฉิ่ง'] }, MK_W = 185, MK_V = 112, mkX = () => Math.max(0, SFT.vx) + 58;   // a beat in ms; the two rows; how early or late still counts; how fast the flowers drift; where they are struck
SFTK.monk = {
  name: 'สวดมนต์ทำวัตรเย็น', unit: 'จังหวะที่ตรง', say: 'เคาะระฆังให้ตรงบทสวด', own: 1, slots: [200], h: 238, y1: 300, em: [23, 11], walk: 1,
  how: [['lotus1', 'ดอกบัวลอยมาถึงระฆัง ให้แตะตอนนั้นพอดี'], ['lotus2', 'ดอกบัวมีหางยาว กดค้างไว้จนสุดหาง'], ['mcand3', 'ตรงจังหวะต่อเนื่อง เทียนยิ่งสว่าง แต้มยิ่งเยอะ']],
  up: [['censer', 'กระถางธูปหอม', 'ช่วงที่นับว่าตรงกว้างขึ้น 25%'], ['mcand2', 'เทียนพรรษา', 'พลาดแล้วไม่เสียต่อเนื่อง ทุก 20 วินาที'], ['lotus2', 'บัวบานนำทาง', 'เสียงยาวกดค้างแค่ครึ่งเดียวพอ']],
  desk(g) {
    Object.assign(g, { ns: [], nt: 1800, held: {}, fin: {}, li: .3, nn: 0, ok: 0, sv: 0, bl: [], hit: {} });
    g.dk.innerHTML = `<div class="mkB">${Object.entries(MK_L).map(([k, [, n]], i) => `<button data-m="${k}" data-key="${i + 1}">${sftPic(k, 6)}<b>${n}</b></button>`).join('')}</div>`;
    g.dk.querySelectorAll('button').forEach(b => { b.onpointerdown = e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch { } this.press(g, b.dataset.m); }; b.onpointerup = b.onpointercancel = () => this.free(g, b.dataset.m); });
  },
  key(g, d) { this[d ? 'press' : 'free'](g, 'bowl'); }, arrow(g, d, on) { const k = { l: 'bowl', u: 'bowl', r: 'ching', d: 'ching' }[d]; if (!k || !!g.fin[k] === on) return; g.fin[k] = on; this[on ? 'press' : 'free'](g, k); }, left() { },
  phase(g, ph) { sftBig(g, ['', 'เริ่มมีฉิ่งและเสียงยาว', 'บทสวดเร็วขึ้น', 'บทสุดท้าย'][ph]); },
  win: g => MK_W * (g.up > 0 ? 1.25 : 1),
  press(g, k) {
    if (!g.on || g.over) return; const t = sftNow() - g.t0, W = this.win(g), b = g.dk.querySelector(`[data-m=${k}]`); b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit'); g.hit[k] = sftNow();
    const c = g.ns.find(c => c.st === 'wait' && c.a === k && Math.abs(c.at - t) < W); FX.play('toll', [k, c ? c.no : 0, c ? 1 : .35]); if (!c) return; const d = Math.abs(c.at - t); c.q = d < W * .42 ? 1 : .35; if (c.h) { c.st = 'hold'; g.held[k] = c; FX.play('hum', [c.no, c.h * MK_B / 1000]); return; } this.good(g, c);
  },
  free(g, k) { const c = g.held[k]; if (!c) return; const t = sftNow() - g.t0; g.held[k] = null; if (t < c.at + c.h * MK_B * (g.up > 2 ? .5 : 1) - 280) { send({ t: 'sh', op: 'slip', i: c.i }); g.combo = 0; sftPop(g, mkX() + 62, MK_L[k][0] - 12, 'ปล่อยเร็วไป', '#ffd9c4', 16); c.q = 0; } this.good(g, c); },
  good(g, c) { g.held[c.a] = g.held[c.a] === c ? null : g.held[c.a]; const [y] = MK_L[c.a]; g.bl.push({ x: mkX(), y, t: sftNow(), q: c.q }); g.li = Math.min(1, g.li + (c.q === 1 ? .055 : .03)); c.left = c.pat * c.q; c.x = mkX() + 40; c.py = y - 18; g.ok++; sftDone(g, c, c.a); c.st = 'off'; if (navigator.vibrate) navigator.vibrate(c.q === 1 ? 16 : 8); },
  tick(g, dt, t) {
    const W = this.win(g), T = sftNow();
    while (g.nt < t + 3400 && g.L[g.ph * 100 + g.idx[g.ph]]) { const n = g.L[g.ph * 100 + g.idx[g.ph]], at = g.nt + n.d * MK_B; if (at + n.h * MK_B > G.wsh.ms - 1200) { g.nt = 1e9; break; } const c = sftNext(g); Object.assign(c, { at, no: g.nn++ }); g.ns.push(c); g.nt = at + n.h * MK_B; }
    for (const c of g.ns) { if (c.st === 'hold' && t > c.at + c.h * MK_B + 60) this.good(g, c); else if (c.st === 'wait' && t > c.at + W) { c.st = 'miss'; g.li = Math.max(.12, g.li - .11); FX.play('puff'); if (g.up > 1 && T > g.sv) { g.sv = T + 20e3; sftPop(g, mkX() + 40, MK_L[c.a][0] - 14, 'ไม่เป็นไร', '#fff3b0', 16); } else { send({ t: 'sh', op: 'lost', i: c.i }); g.combo = 0; sftHud(g); } } }
    g.ns = g.ns.filter(c => c.st !== 'off' && t < c.at + 1500 + c.h * MK_B); g.bl = g.bl.filter(b => T - b.t < 650);
    const n = g.ns.find(c => c.st === 'wait' || c.st === 'hold'); sftTip(!g.first || g.ok > 9 && !n?.h || g.ok > 40 || !n ? '' : n.st === 'hold' ? 'กดค้างไว้ก่อน' : n.h ? 'ดอกนี้มีหาง <b>กดค้าง</b>จนสุด' : g.ok < 4 ? 'แตะ <b>ขันระฆัง</b> ตอนดอกบัวมาถึง' : '');
  },
  draw(g, x, t) {
    const T = sftNow(), X0 = mkX(), li = g.li + Math.sin(T / 230) * .015, glow = (a, b, r, o) => { const q = x.createRadialGradient(a, b, 0, a, b, r); q.addColorStop(0, `rgba(255,205,110,${o})`); q.addColorStop(1, 'rgba(255,190,90,0)'); x.fillStyle = q; x.fillRect(a - r, b - r, r * 2, r * 2); };
    x.fillStyle = `rgba(20,10,24,${(.42 * (1 - li)).toFixed(3)})`; x.fillRect(g.vx, g.vy, 400, 320); glow(200, 150, 190, .1 + li * .26);
    if (chImg) drawCharTo(x, { ...pplMe(), of: 'monk' }, 200, 200, 122 / CH_REF, 'front', 0, false, true);
    [92, 124, 156, 244, 276, 308].forEach((a, i) => { const o = [2, 3, 1, 4, 0, 5].indexOf(i), v = Math.max(0, Math.min(3, Math.floor((li * 6.6 - o) * 2))), H = v ? 46 + v * 2 : 42; if (v) glow(a, 156, 16 + v * 9, .25 + v * .1); if (SFT.at) { const n = ['mcand0', 'mcand1', 'mcand2', 'mcand3'][v], [, , , w, h] = SFT.at[n]; sftDraw(x, n, a, 197, H * w / h); } });
    for (const [k, [y]] of Object.entries(MK_L)) {
      if (k === 'ching' && !g.ph && !g.ns.some(c => c.a === k)) continue; x.fillStyle = '#2a140c99'; x.beginPath(); x.roundRect(X0 - 24, y - 14, 420, 28, 14); x.fill(); const h = T - (g.hit[k] || 0) < 140 ? 3 : 0;
      x.lineWidth = 3; x.strokeStyle = '#ffd98a'; x.beginPath(); x.arc(X0, y, 14 + h, 0, 7); x.stroke(); const [, , , w, hh] = SFT.at?.[k] || [0, 0, 0, 1, 1]; sftDraw(x, k, X0 - 38, y + 15 * hh / w + h * .3, 30);
    }
    for (const c of g.ns.slice().reverse()) {
      const y = MK_L[c.a][0], a = X0 + (c.at - t) * MK_V / 1000, m = c.st === 'miss', p = c.st === 'hold' ? X0 : a; if (p > g.vx + 430) continue; x.globalAlpha = m ? Math.max(0, .5 - (t - c.at) / 1800) : 1;
      if (c.h) { const e = a + c.h * MK_B * MK_V / 1000; if (e > p) { x.fillStyle = c.st === 'hold' ? '#ffd76a' : '#f0a3b6'; x.beginPath(); x.roundRect(p, y - 6, e - p, 12, 6); x.fill(); } }
      const n = c.h ? 'lotus2' : c.at - t < 620 ? 'lotus1' : 'lotus0', w = c.h ? 36 : n === 'lotus1' ? 34 : 21, s = SFT.at?.[n]; if (s) sftDraw(x, n, p, y + w * s[4] / s[3] / 2, w); if (c.vip && !m) sftDraw(x, 'star', p + 13, y - 6, 15); x.globalAlpha = 1;
    }
    for (const b of g.bl) { const k = (T - b.t) / 650; x.globalAlpha = 1 - k; x.lineWidth = 3; x.strokeStyle = b.q === 1 ? '#ffe08a' : '#ffd3dc'; x.beginPath(); x.arc(b.x, b.y, 15 + k * 26, 0, 7); x.stroke(); if (b.q === 1) for (let i = 0; i < 6; i++) { const a = i * 1.047; x.fillStyle = '#ffb9c9'; x.beginPath(); x.ellipse(b.x + Math.cos(a) * (14 + k * 30), b.y + Math.sin(a) * (14 + k * 30), 5, 2.6, a, 0, 7); x.fill(); } x.globalAlpha = 1; }
  },
};
