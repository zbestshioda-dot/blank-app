'use strict';
/* 🏥 the doctor's hands-on games in an emergency (rules + judge: server/icugame.js). One at each treatment step; half right = the step is done at once.
   cpr: press as the ring reaches the heart · surg: stop the blade / needle in the green · xray: tap the crack in three films · dose: hold to draw the medicine, let go in the green · hold: steady pressure on the wound.
   (part of game.js: `//#part icu.js`) Look = the "🚨 ICU" block at the end of style.css */
let icuG = null, icuClosedT = 0;
const IC_T = { cpr: ['ปั๊มหัวใจ', 'กดตอนวงแหวนหดมาแตะหัวใจ', 'ปั๊ม!'], surg: ['ผ่าตัด', 'กดหยุดตอนอยู่ในแถบเขียว', 'กรีด!'], xray: ['อ่านฟิล์มเอกซเรย์', 'แตะตรงรอยร้าวของกระดูก', ''], dose: ['ตวงยา', 'กดค้างไว้ แล้วปล่อยตรงแถบเขียว', 'กดค้าง'], hold: ['กดแผลให้นิ่ง', 'กดค้างแล้วผ่อน ให้เข็มอยู่ในแถบเขียว', 'กดแผล'] };
const icIcon = () => me?.mis?.cur?.icon || '';
const IC_NAME = { '🧵': ['เย็บแผล', '', 'เย็บ!'], '🫁': ['ให้ออกซิเจน'], '💧': ['ให้น้ำเกลือ'], '🧴': ['ฉีดยาชา'], '💉': ['ฉีดยา'], '🦴': ['จัดกระดูก', '', 'ประคอง'] };
function icuOpen() {
  const c = me?.icu; if (!c || icuG) return;
  closePanel(); dialogClose(); sftLoad('doctor'); sftImg('doctor_bg');
  let d = $('#icuG'); if (!d) { d = document.createElement('div'); d.id = 'icuG'; document.body.appendChild(d); }
  const T = IC_T[c.kind], N = IC_NAME[icIcon()] || [];
  d.innerHTML = `<div class="icuBox"><div class="icuHead"><b>${N[0] || T[0]}</b><small>${esc(c.who)}</small></div><canvas id="icuC" width="1120" height="680"></canvas><div class="icuMsg" id="icuMsg">${T[1]}</div>
    <div class="icuBtns"><button id="icuQuit">ให้ผู้ช่วยทำ</button>${T[2] ? `<button class="primary big" id="icuHit">${N[2] || T[2]}</button>` : ''}</div></div>`;
  d.classList.remove('hidden');
  const g = icuG = { kind: c.kind, c, ic: icIcon(), t0: performance.now() + 1800, taps: [], pos: [], at: [], step: 0, steps: (c.zones || c.spots)?.length || 0, fb: [], good: 0, done: false, v: 0, inT: 0, allT: 0, last: performance.now(), p: { ...npcPatient([c.who, 'icu_' + c.who], { x: 0, y: 0 }) } };
  if (c.kind === 'cpr') { g.iv = 60000 / c.cpr.bpm; g.n = c.cpr.n; }
  $('#icuQuit').onclick = () => { doAct('icu', 'skip'); icuClosedT = 1; icuClose(); };   // no game: finish the step by standing
  const down = e => { if (e.target.id === 'icuQuit') return; e.preventDefault(); try { d.setPointerCapture(e.pointerId); } catch { } icuDown(e); };
  d.onpointerdown = e => { if (e.target.id === 'icuC' || e.target.closest('#icuHit')) down(e); }; d.onpointerup = d.onpointercancel = icuUp;
  const loop = () => { if (icuG === g) { icuDraw(); requestAnimationFrame(loop); } }; requestAnimationFrame(loop);
}
// the server hands out a game when the doctor reaches the place of a treatment step (me.icu)
setInterval(() => { if (!me?.icu) { icuClosedT = 0; if (icuG) icuClose(); return; } if (!icuG && !icuClosedT) icuOpen(); }, 300);
const icuKey = e => { if (!icuG || e.code !== 'Space' && e.code !== 'Enter' || icuG.kind === 'xray') return; e.preventDefault(); e.stopPropagation(); if (e.repeat) return; e.type === 'keydown' ? icuDown() : icuUp(); };
addEventListener('keydown', icuKey, true); addEventListener('keyup', icuKey, true);
function icuClose() { icuG = null; $('#icuG')?.classList.add('hidden'); }
const icSay = (g, txt, ok) => { g.fb.push({ t: performance.now(), txt, col: ok ? '#8ff0a8' : '#ffb09a' }); if (ok) g.good++; };
function icuDown(e) {
  const g = icuG; if (!g || g.done) return; const t = performance.now();
  if (g.kind === 'cpr') {
    if (t < g.t0 - 300) return; g.taps.push(t); const k = Math.round((t - g.t0) / g.iv), d = Math.abs(t - (g.t0 + k * g.iv));
    icSay(g, d <= 70 ? 'เป๊ะ!' : d <= 140 ? 'ดี' : d <= 220 ? 'เกือบ' : 'หลุดจังหวะ', d <= 140); g.push = t; FX.play(d <= 140 ? 'click' : 'fail'); return;
  }
  if (t < g.t0) return;
  if (g.kind === 'surg') {
    if (t < (g.stepT || 0) || g.step >= g.steps) return; const p = icuPos(t), z = g.c.zones[g.step], ok = p >= z[0] && p <= z[1];
    g.pos.push(+p.toFixed(3)); icSay(g, ok ? 'แม่นมาก!' : 'เบี้ยวไปนิด', ok); FX.play(ok ? 'splash' : 'fail'); icNext(g, 550);
  } else if (g.kind === 'xray') {
    if (!e || t < (g.stepT || 0) || g.step >= g.steps) return; const r = $('#icuC').getBoundingClientRect(), x = (e.clientX - r.left) * 560 / r.width, y = (e.clientY - r.top) * 340 / r.height; if (y < 60 || y > 285) return;
    const u = +clamp((x - 60) / 440, 0, 1).toFixed(3), b = y < 172 ? 0 : 1, s = g.c.spots[g.step], ok = Math.abs(u - s[0]) <= .08 && b === s[1];
    g.at.push([u, b]); g.mark = [x, y, ok]; icSay(g, ok ? 'เจอรอยร้าวแล้ว!' : 'ไม่ใช่ตรงนี้', ok); FX.play(ok ? 'ding' : 'fail'); icNext(g, 900);
  } else if (t >= (g.stepT || 0) && g.step < g.steps || g.kind === 'hold') { g.dn = t; if (g.kind === 'dose') FX.play('work'); }
}
function icuUp() {
  const g = icuG; if (!g?.dn || g.done) return; const t = performance.now(), d = g.dn; g.dn = 0; if (g.kind !== 'dose') return;
  const p = Math.min(1, (t - d) / 1000 * g.c.speeds[g.step]); if (p < .08) return;   // (a slip of the finger is no try)
  const z = g.c.zones[g.step], ok = p >= z[0] && p <= z[1]; g.v = p; g.pos.push(+p.toFixed(3)); icSay(g, ok ? 'พอดีเป๊ะ!' : p < z[0] ? 'น้อยไป' : 'มากไป', ok); FX.play(ok ? 'ding' : 'fail'); icNext(g, 750);
}
function icNext(g, wait) { g.stepT = performance.now() + wait; const last = g.step + 1 >= g.steps; g.was = g.step; setTimeout(() => { if (icuG !== g) return; g.step++; g.mark = null; g.v = 0; if (last) icuFinish(); }, wait); }
const icuPos = t => { const g = icuG; if (!g || g.step >= g.steps) return 0; const st = Math.max(g.t0, g.stepT || 0), ph = ((t - st) / 1000 * g.c.speeds[g.step] * .9) % 2; return ph < 1 ? Math.max(0, ph) : 2 - ph; };
function icuFinish() {
  const g = icuG; if (!g || g.done) return; g.done = true;
  let payload = g.kind === 'xray' ? { at: g.at } : g.kind === 'hold' ? { in: +(g.inT / Math.max(1, g.allT)).toFixed(3) } : { pos: g.pos };
  if (g.kind === 'cpr') {   // for every beat the closest press (ms off), each press counted once
    const used = new Set(), off = [];
    for (let k = 0; k < g.n; k++) { const bt = g.t0 + k * g.iv; let best = null, bi = -1; g.taps.forEach((tp, i) => { if (used.has(i)) return; const d = tp - bt; if (Math.abs(d) <= g.iv / 2 && (best === null || Math.abs(d) < Math.abs(best))) { best = d; bi = i; } }); if (bi >= 0) used.add(bi); off.push(best === null ? null : Math.round(best)); }
    payload = { off };
  }
  const share = g.kind === 'cpr' ? payload.off.filter(o => o !== null && Math.abs(o) <= 140).length / g.n : g.kind === 'hold' ? payload.in : g.good / g.steps;
  $('#icuMsg').textContent = tr(share >= .85 ? 'ยอดเยี่ยม คุณหมอ!' : share >= .5 ? 'ผ่าน คนไข้ดีขึ้นแล้ว' : 'ยังไม่นิ่ง ยืนรักษาต่ออีกหน่อย'); FX.play(share >= .5 ? 'levelup' : 'fail');
  icuClosedT = 1; setTimeout(() => { doAct('icu', 'done', payload); icuClose(); }, 1000);
}
const icPill = (x, s, X, Y, col = '#fff', px = 17) => { x.font = `700 ${px}px Kodchasan,sans-serif`; s = tr(s); const w = x.measureText(s).width + 22; x.fillStyle = '#0f2530d9'; x.beginPath(); x.roundRect(X - w / 2, Y - px * .85, w, px * 1.7, 11); x.fill(); x.fillStyle = col; x.fillText(s, X, Y + 1); };
const icHeart = (x, X, Y, s) => { x.beginPath(); x.moveTo(X, Y + s * .9); x.bezierCurveTo(X - s * 1.5, Y - s * .1, X - s * .8, Y - s * 1.15, X, Y - s * .35); x.bezierCurveTo(X + s * .8, Y - s * 1.15, X + s * 1.5, Y - s * .1, X, Y + s * .9); x.closePath(); };
function icBed(x, g, dy = 0) {   // the room, the bed from the side, the patient on it
  const im = sftImg('doctor_bg'); x.fillStyle = '#d5e6d8'; x.fillRect(0, 0, 560, 340); if (im.naturalWidth) x.drawImage(im, 0, 60, 1200, 729, 0, 0, 560, 340); x.fillStyle = '#17364a73'; x.fillRect(0, 0, 560, 340);
  x.fillStyle = '#7f929b'; x.fillRect(70, 262, 9, 60); x.fillRect(481, 262, 9, 60); x.fillRect(52, 168, 10, 118); x.fillStyle = '#b9c8cd'; x.fillRect(52, 262, 456, 14);
  x.fillStyle = '#f7fbfa'; x.beginPath(); x.roundRect(58, 232, 446, 34, 12); x.fill(); x.fillStyle = '#dfeaea'; x.beginPath(); x.roundRect(66, 208, 112, 32, 15); x.fill();
  if (chImg) { x.save(); x.translate(392, 188 + dy); x.rotate(-Math.PI / 2); drawCharTo(x, g.p, 0, 0, 270 / CH_REF, 'front', 0, false, false, true); x.restore(); }
}
function icMon(x, t, beat) {   // the monitor over the bed: beat(age) = height of the line that many ms ago
  x.fillStyle = '#0c1d26'; x.beginPath(); x.roundRect(12, 12, 536, 62, 12); x.fill(); x.strokeStyle = '#46606c'; x.lineWidth = 3; x.stroke();
  x.save(); x.beginPath(); x.rect(18, 14, 524, 58); x.clip(); x.strokeStyle = '#4af2a5'; x.lineWidth = 3; x.lineJoin = 'round'; x.beginPath(); for (let i = 0; i <= 520; i += 3) { const y = 46 - beat((520 - i) * 6); i ? x.lineTo(20 + i, y) : x.moveTo(20, y); } x.stroke(); x.restore();
}
const icQrs = d => d < 0 || d > 190 ? 0 : d < 45 ? -d * .15 : d < 95 ? (d - 45) * .66 : d < 145 ? 33 - (d - 95) * .95 : -14 + (d - 145) * .31;
const IC_D = {
  cpr(x, g, t) {
    const k = (t - g.t0) / g.iv, ph = k - Math.floor(k), pd = t - (g.push || 0), dy = pd < 200 ? 7 * Math.sin(pd / 200 * Math.PI) : 0, X = 326, Y = 188; if (k > g.n - .5 && !g.done) return icuFinish();
    icBed(x, g, dy); icMon(x, t, ago => { let y = Math.sin((t - ago) / 40) * .8; for (const tp of g.taps.slice(-9)) y += icQrs(t - ago - tp); return y; });
    const s = 25 + Math.max(0, .2 - Math.min(ph, 1 - ph)) * 38; x.fillStyle = '#e4455a'; icHeart(x, X, Y + dy, s); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 3; x.stroke();
    x.strokeStyle = '#8ff0a8'; x.lineWidth = 5; x.beginPath(); x.arc(X, Y, 46, 0, 7); x.stroke(); x.strokeStyle = '#fff'; x.lineWidth = 6; x.globalAlpha = .35 + ph * .65; x.beginPath(); x.arc(X, Y, 46 + (1 - ph) * 78, 0, 7); x.stroke(); x.globalAlpha = 1;
    icPill(x, `${Math.min(g.n, Math.max(1, Math.floor(k) + 1))}/${g.n}`, 505, 306);
  },
  surg(x, g, t) {
    const st = Math.min(g.step, g.steps - 1), z = g.c.zones[st], sew = g.ic === '🧵', X = 60, W = 440, Y = 180; x.fillStyle = '#3e8f86'; x.fillRect(0, 0, 560, 340); x.strokeStyle = '#36807833'; x.lineWidth = 9; for (let i = -300; i < 560; i += 34) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 300, 340); x.stroke(); }
    x.fillStyle = '#2f766e'; x.beginPath(); x.roundRect(32, 88, 496, 192, 46); x.fill(); x.fillStyle = '#efc3a2'; x.beginPath(); x.roundRect(42, 98, 476, 172, 38); x.fill(); x.fillStyle = '#f7d3b6'; x.beginPath(); x.roundRect(58, 108, 444, 56, 26); x.fill();
    x.fillStyle = '#4fc07599'; x.beginPath(); x.roundRect(X + z[0] * W, 104, (z[1] - z[0]) * W, 160, 9); x.fill(); x.strokeStyle = '#2f9a55'; x.lineWidth = 2.5; x.stroke();
    if (sew) { x.strokeStyle = '#a8323a'; x.lineWidth = 9; x.lineCap = 'round'; x.beginPath(); x.moveTo(X, Y); x.lineTo(X + W, Y); x.stroke(); } else { x.setLineDash([9, 8]); x.strokeStyle = '#6a55a8'; x.lineWidth = 3; x.beginPath(); x.moveTo(X, Y); x.lineTo(X + W, Y); x.stroke(); x.setLineDash([]); }
    g.pos.forEach(q => { const px = X + q * W; x.lineCap = 'round'; if (sew) { x.strokeStyle = '#25304a'; x.lineWidth = 4; for (const d of [-9, 9]) { x.beginPath(); x.moveTo(px + d, Y - 17); x.lineTo(px - d, Y + 17); x.stroke(); } } else { x.strokeStyle = '#a8323a'; x.lineWidth = 8; x.beginPath(); x.moveTo(px - 24, Y); x.lineTo(px + 24, Y); x.stroke(); x.strokeStyle = '#d9606a'; x.lineWidth = 3; x.stroke(); } }); x.lineCap = 'butt';
    if (t >= (g.stepT || 0) && g.step < g.steps && !g.done) { const px = X + icuPos(Math.max(t, g.t0)) * W; x.save(); x.translate(px, Y); if (sew) { x.strokeStyle = '#e9eef1'; x.lineWidth = 5; x.beginPath(); x.arc(0, -26, 26, .4, 2.75); x.stroke(); x.strokeStyle = '#25304a'; x.lineWidth = 2.5; x.beginPath(); x.moveTo(-24, -36); x.quadraticCurveTo(-60, -80, -20, -110); x.stroke(); }
      else { x.rotate(.42); x.fillStyle = '#f2f6f8'; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(15, -20, 9, -46); x.lineTo(-5, -46); x.closePath(); x.fill(); x.strokeStyle = '#6d7f8a'; x.lineWidth = 2; x.stroke(); x.fillStyle = '#8fa1ac'; x.beginPath(); x.roundRect(-6, -122, 16, 78, 6); x.fill(); x.stroke(); } x.restore(); }
    icPill(x, `${st + 1}/${g.steps}`, 505, 306);
  },
  xray(x, g, t) {
    const i = Math.min(g.step, g.steps - 1), s = g.c.spots[i]; x.fillStyle = '#20323d'; x.fillRect(0, 0, 560, 340); x.fillStyle = '#eef7fb'; x.beginPath(); x.roundRect(22, 40, 516, 262, 12); x.fill(); const G0 = x.createLinearGradient(0, 50, 0, 292); G0.addColorStop(0, '#0f2a3f'); G0.addColorStop(1, '#173d57'); x.fillStyle = G0; x.beginPath(); x.roundRect(32, 50, 496, 242, 7); x.fill();
    x.fillStyle = '#8fc3dd1f'; x.beginPath(); x.roundRect(36, 68, 488, 208, 80); x.fill();
    for (const [b, Y, w] of [[0, 126, 38], [1, 222, 25]]) {   // two long bones; hairlines that are only shadows lie about, the crack is dark and jagged
      const gg = x.createLinearGradient(0, Y - w, 0, Y + w); gg.addColorStop(0, '#9fc6d8'); gg.addColorStop(.5, '#edf8fc'); gg.addColorStop(1, '#8fb8cc'); x.fillStyle = gg; x.beginPath(); x.moveTo(46, Y - w * .95); x.bezierCurveTo(90, Y - w * 1.15, 96, Y - w * .5, 150, Y - w * .48); x.lineTo(410, Y - w * .48); x.bezierCurveTo(464, Y - w * .5, 470, Y - w * 1.15, 514, Y - w * .95); x.lineTo(514, Y + w * .95); x.bezierCurveTo(470, Y + w * 1.15, 464, Y + w * .5, 410, Y + w * .48); x.lineTo(150, Y + w * .48); x.bezierCurveTo(96, Y + w * .5, 90, Y + w * 1.15, 46, Y + w * .95); x.closePath(); x.save(); x.shadowColor = '#cfefff'; x.shadowBlur = 12; x.fill(); x.restore();
      x.strokeStyle = '#7fa9bd99'; x.lineWidth = 2; for (let q = 0; q < 4; q++) { const px = 110 + ((i * 97 + b * 53 + q * 101) % 340); x.beginPath(); x.moveTo(px, Y - w * .3); x.quadraticCurveTo(px + 14, Y, px + 2, Y + w * .28); x.stroke(); }
      if (s[1] === b) { const px = 60 + s[0] * 440, h = Math.abs(px - 280) > 175 ? w * .95 : w * .5; x.strokeStyle = '#163a52'; x.lineWidth = 3.4; x.lineJoin = 'miter'; x.beginPath(); x.moveTo(px - 4, Y - h); [[5, -.55], [-5, -.15], [6, .2], [-3, .6], [4, 1]].forEach(([a, c]) => x.lineTo(px + a, Y + c * h)); x.stroke(); }
    }
    if (g.mark) { x.strokeStyle = g.mark[2] ? '#8ff0a8' : '#ff8a70'; x.lineWidth = 5; x.beginPath(); x.arc(g.mark[0], g.mark[1], 32, 0, 7); x.stroke(); if (!g.mark[2]) { x.setLineDash([7, 6]); x.strokeStyle = '#8ff0a8'; x.beginPath(); x.arc(60 + s[0] * 440, s[1] ? 222 : 126, 32, 0, 7); x.stroke(); x.setLineDash([]); } }
    icPill(x, `${i + 1}/${g.steps}`, 505, 316);
  },
  dose(x, g, t) {
    const i = Math.min(g.step, g.steps - 1), z = g.c.zones[i], gas = g.ic === '🫁', col = { '🫁': '#9ad9ee', '💧': '#7cc4ea', '🧴': '#c7a4e6' }[g.ic] || '#f0a24e'; if (g.dn) { g.v = Math.min(1, (t - g.dn) / 1000 * g.c.speeds[i]); if (g.v >= 1) icuUp(); }
    icBed(x, g); x.fillStyle = '#0f2530a6'; x.fillRect(0, 0, 560, 340); const X = 96, W = 340, Y = 118, H = 84;
    x.fillStyle = '#c9d6db'; x.fillRect(X + W * (1 - g.v) + 6 - W * 0, Y + 34, 74 + W * g.v, 16); x.beginPath(); x.roundRect(X + W + 74, Y + 6, 15, 72, 6); x.fill();   // the plunger
    x.fillStyle = '#eef6f8e6'; x.beginPath(); x.roundRect(X, Y, W, H, 14); x.fill(); x.fillStyle = col; x.save(); x.beginPath(); x.roundRect(X, Y, W, H, 14); x.clip(); x.fillRect(X, Y, W * g.v, H); if (gas) { x.fillStyle = '#ffffff99'; for (let q = 0; q < 9; q++) { x.beginPath(); x.arc(X + (q * 71 + t / 18) % Math.max(1, W * g.v), Y + 14 + q * 29 % 58, 5, 0, 7); x.fill(); } } x.fillStyle = '#5f7680'; x.fillRect(X + W * g.v, Y, 9, H); x.restore();
    x.fillStyle = '#3fae6266'; x.fillRect(X + z[0] * W, Y - 11, (z[1] - z[0]) * W, H + 22); x.strokeStyle = '#8ff0a8'; x.lineWidth = 3; x.strokeRect(X + z[0] * W, Y - 11, (z[1] - z[0]) * W, H + 22);
    x.strokeStyle = '#4b626d'; x.lineWidth = 2.5; for (let q = 1; q < 10; q++) { x.beginPath(); x.moveTo(X + W * q / 10, Y + H - (q % 5 ? 13 : 23)); x.lineTo(X + W * q / 10, Y + H); x.stroke(); } x.strokeStyle = '#eef6f8'; x.lineWidth = 4; x.beginPath(); x.roundRect(X, Y, W, H, 14); x.stroke(); x.fillStyle = '#c9d6db'; x.fillRect(X - 20, Y + 30, 20, 24); x.fillRect(X - 72, Y + 40, 54, 4);
    icPill(x, `${i + 1}/${g.steps}`, 505, 306); if (!g.dn && t > g.t0 && t > (g.stepT || 0)) icPill(x, 'กดค้างเพื่อเติมยา', 266, 250, '#ffe9a8', 19);
  },
  hold(x, g, t) {
    const dt = Math.min(60, t - g.last), z = g.c.zone, e = t - g.t0, all = g.c.secs * 1000; if (t > g.t0) { g.v = clamp(g.v + dt / 1000 * (g.dn ? .95 : -.8) + dt / 1000 * Math.sin(t / 330) * .16, 0, 1); if (e > 900) { g.allT += dt; if (g.v >= z[0] && g.v <= z[1]) g.inT += dt; } }
    const ok = g.v >= z[0] && g.v <= z[1]; if (e > all + 900 && !g.done) { g.good = 1; return icuFinish(); }
    icBed(x, g, g.v * 7); const X = 326, Y = 196; sftDraw(x, 'bandage', X, Y + 36 + g.v * 8, 82); x.strokeStyle = ok ? '#8ff0a8' : '#ff9a80'; x.lineWidth = 6; x.beginPath(); x.arc(X, Y, 58 - g.v * 14, 0, 7); x.stroke();
    x.fillStyle = '#0c1d26e6'; x.beginPath(); x.roundRect(456, 20, 84, 274, 16); x.fill(); const y = v => 278 - v * 242; x.fillStyle = '#35505c'; x.beginPath(); x.roundRect(480, 36, 24, 242, 9); x.fill(); x.fillStyle = '#4fc075'; x.fillRect(480, y(z[1]), 24, (z[1] - z[0]) * 242); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(500, y(g.v)); x.lineTo(530, y(g.v) - 12); x.lineTo(530, y(g.v) + 12); x.closePath(); x.fill();
    x.fillStyle = '#0c1d26e6'; x.beginPath(); x.roundRect(24, 22, 410, 24, 12); x.fill(); x.fillStyle = '#4fc075'; x.beginPath(); x.roundRect(28, 26, Math.max(8, 402 * clamp(g.inT / all, 0, 1)), 16, 8); x.fill();
  },
};
function icuDraw() {
  const g = icuG, c = g && document.getElementById('icuC'); if (!c) return;
  const x = c.getContext('2d'), t = performance.now(); x.setTransform(2, 0, 0, 2, 0, 0); x.imageSmoothingQuality = 'high'; x.clearRect(0, 0, 560, 340); x.textAlign = 'center'; x.textBaseline = 'middle';
  IC_D[g.kind](x, g, g.kind === 'cpr' && t < g.t0 ? g.t0 - g.iv + 1 : t); if (icuG !== g) return; g.last = t;
  if (t < g.t0) { x.fillStyle = '#0a1a24a6'; x.fillRect(0, 0, 560, 340); x.fillStyle = '#fff'; x.font = '700 96px Kodchasan,sans-serif'; x.fillText(Math.ceil((g.t0 - t) / 600), 280, 172); }
  const f = g.fb[g.fb.length - 1]; if (f && t - f.t < 750) { x.globalAlpha = Math.min(1, 2 - (t - f.t) / 375); icPill(x, f.txt, 280, 112 - (t - f.t) / 40, f.col, 25); x.globalAlpha = 1; }
}
