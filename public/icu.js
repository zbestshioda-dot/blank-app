'use strict';
// 🏥 ICU mini-games (CPR, surgery)
// (part of game.js, split out 12 Dec: the server puts this file back at its `//#part icu.js` line, inside game.js's wrapper)
// ------------------------------------------------------------------ ICU mini-games
// CPR: a ring closes in on the heart on every beat; press when it touches (20 beats). Surgery: a scalpel sweeps the
// incision bar; stop it inside the green zone, 5 steps, each faster with a narrower zone. Results go to the server.
let icuG = null, icuClosedT = 0;
function icuOpen() {
  const c = me?.icu; if (!c || icuG) return;
  closePanel(); dialogClose();
  let d = $('#icuG'); if (!d) { d = document.createElement('div'); d.id = 'icuG'; document.body.appendChild(d); }
  const cpr = c.kind === 'cpr';
  d.innerHTML = `<div class="icuBox"><div class="icuHead"><b>${cpr ? '💓 ปั๊มหัวใจ (CPR)' : '🔪 ผ่าตัดฉุกเฉิน'}</b><small>ผู้ป่วย: ${esc(c.who)}</small></div>
    <canvas id="icuC" width="560" height="300"></canvas><div class="icuMsg" id="icuMsg">${cpr ? 'กดปุ่มตอนวงแหวนหดมาแตะหัวใจ' : 'กดหยุดมีดตอนอยู่ในแถบเขียว'}</div>
    <div class="icuBtns"><button class="primary big" id="icuHit">${cpr ? '💓 ปั๊ม!' : '🔪 กรีด!'}</button><button id="icuQuit">ยืนทำแทน</button></div></div>`;
  d.classList.remove('hidden');
  icuG = { kind: c.kind, c, t0: performance.now() + 1800, taps: [], pos: [], step: 0, steps: c.zones?.length || 0, fb: [], done: false };
  if (cpr) { icuG.iv = 60000 / c.cpr.bpm; icuG.n = c.cpr.n; }
  const hit = () => icuHit(); $('#icuHit').onpointerdown = e => { e.preventDefault(); hit(); };
  $('#icuQuit').onclick = () => { doAct('icu', 'skip'); icuClosedT = 1; icuClose(); };   // no game: finish the step by standing
  const loop = () => { if (icuG) { icuDraw(); requestAnimationFrame(loop); } }; requestAnimationFrame(loop);
  d.onpointerdown = e => { if (e.target.id === 'icuC') { e.preventDefault(); hit(); } };
}
// the server hands out a game when the doctor reaches the ICU bed on a 💓 / 🔪 / 🧵 step (me.icu)
setInterval(() => { if (!me?.icu) { icuClosedT = 0; return; } if (!icuG && !icuClosedT) icuOpen(); }, 300);
function icuClose() { icuG = null; $('#icuG')?.classList.add('hidden'); }
function icuHit() {
  const g = icuG; if (!g || g.done) return;
  const t = performance.now(); if (t < g.t0 - 300) return;
  if (g.kind === 'cpr') {
    g.taps.push(t); const k = Math.round((t - g.t0) / g.iv), off = t - (g.t0 + k * g.iv), d = Math.abs(off);
    g.fb.push({ t, txt: d <= 70 ? 'เป๊ะ!' : d <= 140 ? 'ดี' : d <= 220 ? 'เกือบ' : 'พลาด', col: d <= 70 ? '#2ecc71' : d <= 140 ? '#f1c40f' : '#e67e22' });
    FX.play(d <= 140 ? 'click' : 'fail');
  } else {
    const p = icuPos(t), z = g.c.zones[g.step], ok = p >= z[0] && p <= z[1];
    g.pos.push(+p.toFixed(3)); g.fb.push({ t, txt: ok ? 'แม่นยำ!' : 'คลาดเคลื่อน', col: ok ? '#2ecc71' : '#e74c3c' }); FX.play(ok ? 'splash' : 'fail');
    g.step++; g.stepT = t + 500;
    if (g.step >= g.steps) icuFinish();
  }
}
const icuPos = t => { const g = icuG; if (!g || g.step >= g.steps) return 0; const st = Math.max(g.t0, g.stepT || 0), ph = ((t - st) / 1000 * g.c.speeds[g.step] * .9) % 2; return ph < 1 ? ph : 2 - ph; };
function icuFinish() {
  const g = icuG; if (!g || g.done) return; g.done = true;
  let payload;
  if (g.kind === 'cpr') {   // for every beat the closest press (ms off), each press counted once
    const used = new Set(), off = [];
    for (let k = 0; k < g.n; k++) { const bt = g.t0 + k * g.iv; let best = null, bi = -1; g.taps.forEach((tp, i) => { if (used.has(i)) return; const d = tp - bt; if (Math.abs(d) <= g.iv / 2 && (best === null || Math.abs(d) < Math.abs(best))) { best = d; bi = i; } }); if (bi >= 0) used.add(bi); off.push(best === null ? null : Math.round(best)); }
    payload = { off };
  } else payload = { pos: g.pos };
  $('#icuMsg').textContent = 'กำลังประเมินผล...';
  icuClosedT = 1; setTimeout(() => { doAct('icu', 'done', payload); icuClose(); }, 700);
}
function icuDraw() {
  const g = icuG; if (!g) return; const c = document.getElementById('icuC'); if (!c) return;
  const x = c.getContext('2d'), W = c.width, H = c.height, t = performance.now(); x.clearRect(0, 0, W, H);
  x.fillStyle = '#0d1b24'; x.fillRect(0, 0, W, H);
  // monitor grid
  x.strokeStyle = 'rgba(80,200,160,.12)'; x.lineWidth = 1; for (let i = 0; i < W; i += 28) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, H); x.stroke(); } for (let j = 0; j < H; j += 28) { x.beginPath(); x.moveTo(0, j); x.lineTo(W, j); x.stroke(); }
  x.textAlign = 'center'; x.textBaseline = 'middle';
  if (t < g.t0) { x.fillStyle = '#fff'; x.font = '800 64px sans-serif'; x.fillText(Math.ceil((g.t0 - t) / 600), W / 2, H / 2); return; }
  if (g.kind === 'cpr') {
    const k = (t - g.t0) / g.iv, beat = Math.round(k), ph = k - Math.floor(k), cx = W / 2, cy = H / 2 + 10;
    if (k > g.n - .5 && !g.done) return icuFinish();
    // ECG line
    x.strokeStyle = '#3ef0a0'; x.lineWidth = 2.5; x.beginPath();
    for (let i = 0; i < W; i += 3) { const u = ((t / 1000) * 1.8 - i / W * 3) % 1, y = u > .02 && u < .06 ? -40 : u > .06 && u < .09 ? 30 : 0; i ? x.lineTo(i, 52 + y * .6) : x.moveTo(i, 52); } x.stroke();
    // heart + closing ring
    const pulse = 1 + Math.max(0, .18 - Math.abs(ph < .5 ? ph : ph - 1) * .9);
    x.font = `${Math.round(86 * pulse)}px 'Apple Color Emoji','Noto Color Emoji',serif`; x.fillText('❤️', cx, cy);
    const rr = 46 + (1 - ph) * 90; x.strokeStyle = 'rgba(255,255,255,.85)'; x.lineWidth = 5; x.beginPath(); x.arc(cx, cy, rr, 0, 7); x.stroke();
    x.strokeStyle = 'rgba(62,240,160,.6)'; x.lineWidth = 3; x.beginPath(); x.arc(cx, cy, 46, 0, 7); x.stroke();
    x.fillStyle = '#9fe'; x.font = '700 18px sans-serif'; x.fillText(`ครั้งที่ ${Math.min(g.n, beat + 1)}/${g.n} · ${g.c.cpr.bpm} ครั้ง/นาที`, cx, H - 22);
  } else {
    const p = icuPos(t), z = g.c.zones[Math.min(g.step, g.steps - 1)], bx = 40, bw = W - 80, by = H / 2 - 22, bh = 44;
    x.fillStyle = '#f2d4c4'; x.beginPath(); x.roundRect(bx, by, bw, bh, 12); x.fill();   // skin
    x.setLineDash([8, 7]); x.strokeStyle = '#7a3b3b'; x.lineWidth = 2; x.beginPath(); x.moveTo(bx + 10, by + bh / 2); x.lineTo(bx + bw - 10, by + bh / 2); x.stroke(); x.setLineDash([]);
    x.fillStyle = 'rgba(46,204,113,.55)'; x.fillRect(bx + z[0] * bw, by - 6, (z[1] - z[0]) * bw, bh + 12);
    g.pos.forEach((q, i) => { x.fillStyle = '#c0392b'; x.fillRect(bx + q * bw - 2, by + 6, 4, bh - 12); });
    if (t > (g.stepT || 0) && g.step < g.steps) { const mx = bx + p * bw; x.font = '34px serif'; x.fillText('🔪', mx, by - 18); x.fillStyle = '#fff'; x.fillRect(mx - 2, by - 4, 4, bh + 8); }
    x.fillStyle = '#9fe'; x.font = '700 18px sans-serif'; x.fillText(`ขั้นที่ ${Math.min(g.step + 1, g.steps)}/${g.steps}`, W / 2, H - 26);
  }
  const f = g.fb[g.fb.length - 1]; if (f && t - f.t < 600) { x.globalAlpha = 1 - (t - f.t) / 600; x.fillStyle = f.col; x.font = '800 30px sans-serif'; x.fillText(f.txt, W / 2, 100 - (t - f.t) / 20); x.globalAlpha = 1; }
}
