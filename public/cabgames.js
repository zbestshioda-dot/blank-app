'use strict';
/* 🕹️ the two games of the arcade machine of the town (29 Dec, second story of the week): the tower (drop each floor on the last one) and the bus of line 99 (pick people up, never run into your own bus).
   (part of game.js: the server puts this file back at its `//#part cabgames.js` line) The server times the game and checks the score: server/cab.js, town_cab.js. Rest of the machine = cabview.js, look = css/cabview.css */
const TGM_W = 340, TGM_H = 440;
let TGM = null;   // the game on the screen: { m, k, sc, t, el, g, over, raf, S its own state }
const tgmPix = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
const tgmTxt = (g, t, x, y, sz, c = '#fff', al = 'center') => { t = tr(t); g.font = `700 ${sz}px ${getComputedStyle(document.body).fontFamily}`; g.textAlign = al; g.textBaseline = 'alphabetic'; g.fillStyle = '#0a1230'; g.fillText(t, x + 2, y + 2); g.fillStyle = c; g.fillText(t, x, y); };
const tgmSky = (g, k, off = 0) => {   // a night over the town: k = how high we are, the roofs sink away
  const G0 = g.createLinearGradient(0, 0, 0, TGM_H); G0.addColorStop(0, '#0d1440'); G0.addColorStop(1, k > .5 ? '#1c2a6b' : '#5b3a86'); g.fillStyle = G0; g.fillRect(0, 0, TGM_W, TGM_H);
  for (let i = 0; i < 34; i++) { const y = (i * 97 + off * (.2 + i % 3 * .1)) % TGM_H; tgmPix(g, (i * 53) % TGM_W, y, i % 4 ? 2 : 3, i % 4 ? 2 : 3, i % 5 ? '#aebcff' : '#ffe9a8'); }
};
// ---- ต่อตึกเสียดฟ้า
const TGM_C = ['#e8694a', '#f0a63c', '#5fb36a', '#4aa3c7', '#8a6fd0', '#d8608f'], TFH = 26;
const tgmTower = {
  tip: 'แตะเพื่อวางชั้นต่อไป ตรงเป๊ะตึกไม่หด',
  start: () => ({ L: [{ x: 95, w: 150 }], x: 0, d: 1, cam: 0, bits: [], per: 0, fl: 0 }),
  speed: n => 120 + Math.min(210, n * 7),
  tap(c) {
    const S = c.S, top = S.L.at(-1), l = Math.max(S.x, top.x), r = Math.min(S.x + top.w, top.x + top.w), w = r - l;
    if (w <= 0) { S.bits.push({ x: S.x, y: 0, w: top.w, v: 0, n: S.L.length }); FX.play('fail'); return tgmOver(c); }
    if (Math.abs(S.x - top.x) < 6) { S.per++; const g = S.per >= 3 && top.w < 150 ? Math.min(12, 150 - top.w) : 0; S.L.push({ x: Math.max(0, top.x - g / 2), w: top.w + g }); S.fl = 1; S.say = S.per > 1 ? `ตรงเป๊ะ x${S.per}` : 'ตรงเป๊ะ'; FX.play('coin'); }
    else { S.per = 0; S.L.push({ x: l, w }); const cut = top.w - w; S.bits.push({ x: S.x < top.x ? S.x : r, y: 0, w: cut, v: 0, n: S.L.length - 1 }); FX.play('pop'); }
    c.sc++; S.d = -S.d; S.x = S.d > 0 ? -S.L.at(-1).w * .6 : TGM_W - S.L.at(-1).w * .4;
  },
  floor(g, x, y, w, i) {
    const c = TGM_C[i % 6]; tgmPix(g, x, y, w, TFH, '#1a1230'); tgmPix(g, x + 2, y + 2, w - 4, TFH - 4, c); tgmPix(g, x + 2, y + 2, w - 4, 4, 'rgba(255,255,255,.35)'); tgmPix(g, x + 2, y + TFH - 6, w - 4, 4, 'rgba(0,0,0,.18)');
    for (let q = 10; q + 10 < w - 4; q += 20) tgmPix(g, x + q, y + 9, 10, 9, (i * 7 + q) % 3 ? '#ffe9a0' : '#33406e');
  },
  draw(c, g, dt) {
    const S = c.S, n = S.L.length, top = S.L.at(-1), want = Math.max(0, n - 7) * TFH; S.cam += (want - S.cam) * Math.min(1, dt * 6);
    if (!c.over && c.on) { S.x += S.d * this.speed(n) * dt; if (S.x > TGM_W - top.w * .3) S.d = -1; if (S.x < -top.w * .7) S.d = 1; }
    tgmSky(g, n / 30, S.cam); const y0 = TGM_H - 60 + S.cam;
    for (let i = 0; i < 9; i++) tgmPix(g, i * 40 - 6, y0 - 20 - (i * 37 % 46), 38, 200, i % 2 ? '#241a4a' : '#2d2158');
    tgmPix(g, 0, y0 + TFH, TGM_W, 200, '#3f7a45'); tgmPix(g, 0, y0 + TFH, TGM_W, 5, '#6cc06b');
    for (let i = Math.max(0, n - 16); i < n; i++) this.floor(g, S.L[i].x, y0 - i * TFH, S.L[i].w, i);
    const ty = y0 - n * TFH; if (!c.over) { tgmPix(g, S.x + top.w / 2 - 1, 0, 3, Math.max(0, ty), '#c9d2ff'); this.floor(g, S.x, ty, top.w, n); }
    for (const b of S.bits) { b.v += 900 * dt; b.y += b.v * dt; if (b.y < 500) this.floor(g, b.x, y0 - b.n * TFH + b.y, b.w, b.n); } S.bits = S.bits.filter(b => b.y < 500);
    if (S.fl > 0) { S.fl -= dt * 1.6; g.globalAlpha = Math.max(0, Math.min(1, S.fl * 2)); g.strokeStyle = '#fff6c0'; g.lineWidth = 4; g.strokeRect(top.x - 3, y0 - (n - 1) * TFH - 3, top.w + 6, TFH + 6); tgmTxt(g, S.say, TGM_W / 2, y0 - (n - 1) * TFH + 64, 20, '#ffe27a'); g.globalAlpha = 1; }
  },
};
// ---- รถเมล์สาย 99
const TCC = 34, TCX = 10, TCY = 12, TGM_F = ['dam', 'may', 'joe', 'somjai', 'james', 'nuan', 'tonkla', 'mprang', 'daeng', 'fah', 'focus', 'lek'], TGM_I = {};
const tgmFace = k => TGM_I[k] || (TGM_I[k] = Object.assign(new Image(), { src: `assets/folk/${k}_h.webp` }));
const TGM_D = { u: [0, -1], d: [0, 1], l: [-1, 0], r: [1, 0] }, TGM_B = { u: 'd', d: 'u', l: 'r', r: 'l' };
const tgmBus = {
  tip: 'ปัดนิ้วเลี้ยวรถ ไปรับคนที่ป้าย ห้ามชนท้ายตัวเอง',
  start() { const S = { B: [[4, 7], [3, 7], [2, 7]], f: [], d: 'r', q: [], at: 0, stop: null, n: 0 }; this.stop(S); return S; },
  stop(S) { const free = []; for (let y = 0; y < TCY; y++) for (let x = 0; x < TCX; x++) if (!S.B.some(b => b[0] === x && b[1] === y) && Math.abs(x - S.B[0][0]) + Math.abs(y - S.B[0][1]) > 2) free.push([x, y]); const p = free[Math.floor(Math.random() * free.length)]; S.stop = p ? { x: p[0], y: p[1], k: TGM_F[S.n++ % TGM_F.length] } : null; if (S.stop) tgmFace(S.stop.k); },
  turn(c, d) { const S = c.S, last = S.q.at(-1) || S.d; if (d !== last && d !== TGM_B[last] && S.q.length < 2) S.q.push(d); },
  every: n => Math.max(.1, .2 - n * .003),
  step(c) {
    const S = c.S; if (S.q.length) S.d = S.q.shift(); const [dx, dy] = TGM_D[S.d], h = S.B[0], x = (h[0] + dx + TCX) % TCX, y = (h[1] + dy + TCY) % TCY, eat = S.stop && S.stop.x === x && S.stop.y === y;
    S.prev = S.B.map(b => b.slice()); if (!eat) S.B.pop(); if (S.B.some(b => b[0] === x && b[1] === y)) { S.B = S.prev; S.hit = [x, y]; FX.play('fail'); return tgmOver(c); }
    S.B.unshift([x, y]); if (eat) { S.f.unshift(S.stop.k); c.sc++; FX.play('coin'); this.stop(S); }
  },
  draw(c, g, dt) {
    const S = c.S, oy = 16; if (!c.over && c.on) { S.at += dt; const ev = this.every(c.sc); while (S.at >= ev && !c.over) { S.at -= ev; this.step(c); } }
    tgmPix(g, 0, 0, TGM_W, TGM_H, '#2f3a57'); for (let y = 0; y < TCY; y++) for (let x = 0; x < TCX; x++) { tgmPix(g, x * TCC, oy + y * TCC, TCC, TCC, (x + y) % 2 ? '#4a5678' : '#46516f'); if ((x * 5 + y * 3) % 7 === 0) tgmPix(g, x * TCC + 15, oy + y * TCC + 13, 4, 8, '#7f8bb0'); }
    tgmPix(g, 0, 0, TGM_W, oy, '#7a5a8c'); tgmPix(g, 0, oy + TCY * TCC, TGM_W, TGM_H, '#7a5a8c');
    const face = (k, X, Y, r) => { const im = tgmFace(k); g.save(); g.beginPath(); g.arc(X, Y, r, 0, 7); g.fillStyle = '#ffe9c4'; g.fill(); g.clip(); if (im.complete && im.naturalWidth) { const w = im.naturalWidth, q = Math.min(w, im.naturalHeight); g.drawImage(im, 0, 0, w, q, X - r, Y - r, r * 2, r * 2 * q / w); } g.restore(); };
    if (S.stop) { const X = S.stop.x * TCC + TCC / 2, Y = oy + S.stop.y * TCC + TCC / 2, b = Math.sin(c.t * 6) * 2; g.globalAlpha = .4; g.fillStyle = '#ffe27a'; g.beginPath(); g.arc(X, Y, 19 + b, 0, 7); g.fill(); g.globalAlpha = 1; face(S.stop.k, X, Y + b * .5, 15); }
    for (let i = S.B.length - 1; i >= 0; i--) {
      const [x, y] = S.B[i], X = x * TCC, Y = oy + y * TCC, bad = S.hit && c.over; tgmPix(g, X + 2, Y + 2, TCC - 4, TCC - 4, '#231a3c'); tgmPix(g, X + 4, Y + 4, TCC - 8, TCC - 8, i ? '#f3b532' : '#ffd24a'); tgmPix(g, X + 4, Y + TCC - 11, TCC - 8, 4, bad ? '#a02a2a' : '#d2542f');
      const w = S.B[i - 1]; if (w) { const ax = w[0] - x, ay = w[1] - y; if (Math.abs(ax) + Math.abs(ay) === 1) tgmPix(g, X + TCC / 2 + ax * TCC / 2 - 5, Y + TCC / 2 + ay * TCC / 2 - 5, 10, 10, '#231a3c'); }
      if (!i) { const [dx, dy] = TGM_D[S.d]; tgmPix(g, X + TCC / 2 - 7 + dx * 6, Y + TCC / 2 - 7 + dy * 6, 14, 14, '#bfe8ff'); for (const s of [-1, 1]) tgmPix(g, X + TCC / 2 - 3 + dx * 13 + (dy ? s * 8 : 0), Y + TCC / 2 - 3 + dy * 13 + (dx ? s * 8 : 0), 6, 6, '#fff6c0'); }
      else if (S.f[i - 1]) face(S.f[i - 1], X + TCC / 2, Y + TCC / 2 - 1, 11);
    }
  },
};
const TGMS = { tower: tgmTower, bus: tgmBus };
// ---- the machine's screen
function cabPlay(m) {
  cabShut(); const el = document.createElement('div'); el.id = 'cabG'; el.innerHTML = `<div class="tgmBox"><div class="tgmTop"><b>${esc(CAB_G[m.k])}</b><span></span><button type="button" class="tgmX" aria-label="ปิด"></button></div><div class="tgmScr"><canvas width="${TGM_W}" height="${TGM_H}"></canvas><div class="tgmEnd hidden"></div></div><p>${TGMS[m.k].tip}</p></div>`;
  document.body.appendChild(el); const cv = el.querySelector('canvas'), c = TGM = { m, k: m.k, sc: 0, t: 0, el, g: cv.getContext('2d'), over: 0, on: 0, S: TGMS[m.k].start(), last: performance.now() }, G0 = TGMS[m.k]; c.g.imageSmoothingEnabled = true;
  el.querySelector('.tgmX').onclick = () => { if (c.over) cabShut(); else tgmOver(c); };   // giving up still sends what was reached
  let from = null; const go = d => { c.on = 1; G0.turn(c, d); };
  const down = e => { if (e.target.closest('button') || c.over) return; e.preventDefault(); from = [e.clientX, e.clientY]; if (G0.tap) { if (c.on) G0.tap(c); c.on = 1; } else c.on = 1; };
  const move = e => { if (!from || !G0.turn || c.over) return; const dx = e.clientX - from[0], dy = e.clientY - from[1]; if (Math.max(Math.abs(dx), Math.abs(dy)) < 16) return; go(Math.abs(dx) > Math.abs(dy) ? dx > 0 ? 'r' : 'l' : dy > 0 ? 'd' : 'u'); from = [e.clientX, e.clientY]; };
  el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move); el.addEventListener('pointerup', () => { from = null; });
  c.key = e => { const d = { ArrowUp: 'u', ArrowDown: 'd', ArrowLeft: 'l', ArrowRight: 'r', w: 'u', s: 'd', a: 'l', d: 'r' }[e.key]; if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); return c.over ? cabShut() : tgmOver(c); } if (c.over || e.repeat && !d) return; if (G0.turn && d) { e.preventDefault(); e.stopPropagation(); go(d); } else if (G0.tap && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); e.stopPropagation(); if (c.on) G0.tap(c); c.on = 1; } };
  addEventListener('keydown', c.key, true);
  const loop = now => { if (TGM !== c) return; const dt = Math.min(.05, (now - c.last) / 1000); c.last = now; c.t += dt; G0.draw(c, c.g, dt); tgmTxt(c.g, String(c.sc), TGM_W / 2, 46, 34); if (!c.on && !c.over) { tgmPix(c.g, 0, TGM_H / 2 - 34, TGM_W, 58, 'rgba(10,14,44,.72)'); tgmTxt(c.g, G0.tap ? 'แตะเพื่อเริ่ม' : 'ปัดเพื่อออกรถ', TGM_W / 2, TGM_H / 2 + 4, 24, '#ffe27a'); }
    el.querySelector('.tgmTop span').textContent = c.sc > m.p0 ? 'ชนะ PLAYER 0 แล้ว' : `PLAYER 0: ${m.p0}`; c.raf = requestAnimationFrame(loop); };
  c.raf = requestAnimationFrame(loop);
}
function cabShut() { const c = TGM; if (!c) return; if (!c.over) send({ t: 'fair', op: 'end', id: c.m.id, score: c.sc }); TGM = null; cancelAnimationFrame(c.raf); removeEventListener('keydown', c.key, true); c.el.remove(); }
function tgmOver(c) { if (c.over) return; c.over = 1; send({ t: 'fair', op: 'end', id: c.m.id, score: c.sc }); }
// the server has counted it: what it brought, who is on top, once more
function cabEnd(m) {
  const c = TGM; if (!c) return; const V = CABV, price = G.cab.price, h = m.first ? 'ขึ้นที่ 1 ของเมือง!' : m.beat ? 'ชนะ PLAYER 0!' : m.best ? 'สถิติใหม่ของคุณ' : `${m.sc} คะแนน`;
  const e = c.el.querySelector('.tgmEnd'); e.innerHTML = `<b>${h}</b>${h.startsWith(m.sc + ' ') ? '' : `<em>${m.sc} คะแนน</em>`}<small>${m.sc > c.m.p0 ? '' : `อีก ${c.m.p0 + 1 - m.sc} คะแนนชนะ PLAYER 0`}</small><span>${m.gems ? fkGem(m.gems) : ''}${m.tix ? `ตั๋ว ${m.tix} ใบ` : ''}</span>
    <ol data-raw>${(V?.top || []).slice(0, 3).map(([n, s]) => `<li><u>${esc(n)}</u><s>${s}</s></li>`).join('')}</ol><button type="button" class="go">เล่นอีก ${fkCoin(price)}</button><button type="button" class="no">พอแล้ว</button>`;
  setTimeout(() => { if (TGM !== c) return; e.classList.remove('hidden'); if (m.beat || m.first) FX.play('levelup'); e.querySelector('.go').onclick = () => { if ((me.money || 0) < price) return; cabShut(); send({ t: 'cab', op: 'start' }); }; e.querySelector('.no').onclick = () => cabShut(); }, 650);
}
