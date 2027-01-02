'use strict';
// 📸 the photographer's viewfinder (part of game.js: `//#part photogame.js`). The one you photograph wanders about and strikes poses; you move the frame
// after it, call it if you like, and press. Three pictures come out as prints. Where it is and when it poses = server/photo.js (the same sums here, so the server can check).
const PG_PET = { cat: ['tabby', 'blackcat', 'whitecat', 'siamese'], dog: ['golden', 'corgi', 'husky', 'pug'], rabbit: ['rabbit'], hamster: ['hamster'], duck: ['duck'] };
const PG_CALL = { cat: ['🐟', 'จุ๊ๆ'], dog: ['🦴', 'มานี่!'], rabbit: ['🥕', 'ทางนี้'], hamster: ['🌻', 'ทางนี้'], duck: ['🍞', 'ก้าบๆ'] };
const pgClock = (s, ms, L) => (ms - L.reduce((n, l) => n + Math.max(0, Math.min(s.call, ms - l)), 0)) % s.K[s.K.length - 1][0];
function pgAt(s, ms, L) {   // -> { x, go: which way it walks (0 = standing), pose }
  const t = pgClock(s, ms, L), i = Math.max(1, s.K.findIndex(k => k[0] >= t)), [a, p] = s.K[i - 1], [b, q] = s.K[i], call = L.some(l => ms >= l + 150 && ms <= l + s.call);
  return { x: b > a ? p + (q - p) * (t - a) / (b - a) : q, go: call ? 0 : Math.sign(q - p), pose: call || s.C.some(c => t >= c[0] && t <= c[1]) };
}
function pgPet(g, id, x, y, h, o, t) {
  const m = PET_AT?.pets[id]; if (!m || !petGet()) return; const C = PET_AT.cell, grp = o.go ? 2 : 0, fr = o.go ? Math.floor(t / 110) % Math.max(1, m.n[grp]) : 0, up = o.pose ? Math.abs(Math.sin(t / 130)) * h * .14 : o.go ? Math.abs(Math.sin(t / 110)) * h * .03 : 0, sq = o.pose ? 1 + Math.sin(t / 65) * .03 : 1;
  g.save(); g.translate(x, y - up); if (o.go && o.go < 0) g.scale(-1, 1); g.imageSmoothingEnabled = true; petDraw(g, (grp * 4 + fr) * C, m.row * C, C, C, -h / 2 * sq, -h * .97 / sq, h * sq, h / sq); g.restore();
}
function phGame(el, s, head, done) {
  runArt(); el.classList.add('mgPh'); const pet = PG_PET[s.subj], id = pet && pet[(s.K[0][1] * 1000 | 0) % pet.length], call = PG_CALL[s.subj] || ['👋', 'ยิ้มหน่อย!'], R = s.K[0][1] * 1e4 | 0;
  const who = pet ? [] : s.subj === 'family' ? [[wgFolk('พ่อ' + R, 'm'), -.44, 1], [wgFolk('ลูก' + R, R % 2 ? 'f' : 'm'), 0, .7], [wgFolk('แม่' + R, 'f'), .44, .97]] : s.subj === 'grad' ? [[wgFolk('บัณฑิต' + R, R % 2 ? 'f' : 'm'), 0, 1]] : [[wgFolk('เขา' + R, 'm'), -.26, 1], [wgFolk('เธอ' + R, 'f'), .26, .97]];
  el.innerHTML = `${head}<div class="phVF"><canvas></canvas></div><div class="phRoll">${Array.from({ length: s.n }, () => '<span></span>').join('')}</div><div class="phBt"><button class="phCall"><i>${call[0]}</i><b>${call[1]} x${s.calls}</b></button><button class="mgBig">📸 ถ่าย</button></div>`;
  const cv = el.querySelector('canvas'), g = cv.getContext('2d'), box = el.querySelector('.phVF'), roll = el.querySelectorAll('.phRoll span'), btn = el.querySelector('.mgBig'), cb = el.querySelector('.phCall'), L = [], taps = [], t0 = performance.now(), bg = Object.assign(new Image(), { src: `/assets/photo/${PH_BG.includes(s.bg) ? s.bg : 'p_square'}.webp` });
  let aim = .5, to = .5, key = 0, fl = -1e9, last = t0, W = 0, H = 0, msg = null, over = 0;
  const now = () => performance.now() - t0, drag = e => { const r = box.getBoundingClientRect(); to = Math.max(.1, Math.min(.9, (e.clientX - r.left) / r.width)); };
  box.addEventListener('pointerdown', e => { e.preventDefault(); if (e.isTrusted) box.setPointerCapture?.(e.pointerId); drag(e); box._on = 1; }); box.addEventListener('pointermove', e => { if (box._on || e.pointerType === 'mouse') drag(e); }); for (const k of ['pointerup', 'pointercancel']) box.addEventListener(k, () => { box._on = 0; });
  const ringing = () => L.length && now() < L[L.length - 1] + s.call;
  cb.addEventListener('pointerdown', e => { e.preventDefault(); if (over || L.length >= s.calls || ringing()) return; L.push(Math.round(now())); cb.querySelector('b').textContent = `${call[1]} x${s.calls - L.length}`; cb.disabled = L.length >= s.calls; FX.play('ding'); });
  const view = w => ({ w: W * .34, h: H * .72, x: aim * W - W * .17, y: H * .2 });
  const paint = (ms, clean) => {   // the scene; clean = without the frame (what the print shows)
    const o = pgAt(s, ms, L), k = Math.max(W, H * 1.6) / 240, iw = 240 * k; g.fillStyle = '#9fc48a'; g.fillRect(0, 0, W, H); if (bg.naturalWidth) g.drawImage(bg, (W - iw) / 2, (H - iw) * .62, iw, iw);
    const x = o.x * W, y = H * .87, h = pet ? H * .46 : Math.min(H * .5, W * .34 / [0, .62, .86, 1.2][who.length]), t = performance.now(); g.fillStyle = '#1c140a44'; g.beginPath(); g.ellipse(x, y, h * (pet ? .3 : who.length * .19), h * .07, 0, 0, 7); g.fill();
    if (pet) pgPet(g, id, x, y, h * (PET_AT?.pets[id]?.sz || 1), o, t); else if (chImg) for (const [p, dx, kk] of who) { const up = o.pose ? Math.abs(Math.sin(t / 150 + dx * 3)) * h * .08 : 0; drawCharTo(g, o.pose ? { ...p, armsUp: 1 } : p, x + dx * h, y - up, h * kk / CH_REF, o.go ? 'side' : 'front', o.go ? Math.floor(t / 130) % 4 : 0, o.go < 0); if (s.subj === 'grad') sftDraw(g, 'gradcap', x, y - up - h * .84, h * .42); }
    if (o.pose) for (let i = 0; i < 3; i++) { const q = (t / 900 + i / 3) % 1; g.globalAlpha = 1 - q; runPower(g, 'heart', x + (i - 1) * h * .32, y - h * (.95 + q * .35), h * .15); } g.globalAlpha = 1;
    if (clean) return o; const v = view(), off = s.want?.[taps.length] || 0, on = Math.abs(o.x - aim - off) < (s.want ? .035 : .055); if (s.want && taps.length < s.n) { const X = v.x + v.w / 2 + off * W; g.fillStyle = '#ffd34d55'; g.fillRect(X - W * .03, v.y + 4, W * .06, v.h - 8); } g.fillStyle = '#140c0699'; g.beginPath(); g.rect(0, 0, W, H); g.rect(v.x, v.y, v.w, v.h); g.fill('evenodd');
    g.strokeStyle = on && o.pose ? '#ffd34d' : on ? '#c8f7a8' : '#fff6dc'; g.lineWidth = 3; const c = v.w * .2; g.beginPath(); for (const [X, Y, a, b] of [[v.x, v.y, 1, 1], [v.x + v.w, v.y, -1, 1], [v.x, v.y + v.h, 1, -1], [v.x + v.w, v.y + v.h, -1, -1]]) { g.moveTo(X + a * c, Y); g.lineTo(X, Y); g.lineTo(X, Y + b * c); } g.moveTo(v.x + v.w / 2 - 7, v.y + v.h / 2); g.lineTo(v.x + v.w / 2 + 7, v.y + v.h / 2); g.moveTo(v.x + v.w / 2, v.y + v.h / 2 - 7); g.lineTo(v.x + v.w / 2, v.y + v.h / 2 + 7); g.stroke();
    const m = msg && t - msg.t < 900 ? msg.s : ringing() ? call[1] : !taps.length && o.pose ? (on ? 'ถ่ายเลย!' : 'โพสแล้ว รีบเล็ง') : s.want && taps.length < s.n ? s.want[taps.length] ? s.want[taps.length] < 0 ? 'ลูกค้าขอ: ยืนซ้ายรูป' : 'ลูกค้าขอ: ยืนขวารูป' : 'ลูกค้าขอ: อยู่กลางรูป' : ''; if (m) { let f = Math.max(16, H * .09); g.font = `900 ${f}px Kodchasan,sans-serif`; f *= Math.min(1, (W - 24) / g.measureText(tr(m)).width); g.font = `900 ${f}px Kodchasan,sans-serif`; g.textAlign = 'center'; g.lineWidth = f / 4; g.strokeStyle = '#3e2414'; g.fillStyle = '#ffe28a'; g.strokeText(m, W / 2, H * .145); g.fillText(m, W / 2, H * .145); }
    const q = (t - fl) / 260; if (q < 1) { g.fillStyle = `rgba(255,255,255,${1 - q})`; g.fillRect(0, 0, W, H); } return o;
  };
  const acc = (o, a) => Math.min(1, Math.max(0, 1.15 - Math.abs(o.x - a - (s.want?.[taps.length] || 0)) / .22)) * (o.pose ? 1 : .72);
  btn.addEventListener('pointerdown', e => {
    e.preventDefault(); if (over || taps.length >= s.n || performance.now() - fl < 450) return; const ms = Math.round(now()), a = +aim.toFixed(4), o = paint(ms, 1), v = view(), q = acc(o, a), sp = roll[taps.length], c = document.createElement('canvas'), d = cv.width / W;
    c.width = 120; c.height = 110; const vw = v.w * d, vh = Math.min(v.h * d, vw * 110 / 120), vy = Math.max(v.y * d, H * .9 * d - vh); c.getContext('2d').drawImage(cv, v.x * d, vy, vw, vh, 0, 0, 120, 110); sp.append(c); sp.className = 'on'; const b = document.createElement('b'); b.textContent = q >= .85 ? 'เป๊ะ!' : q >= .6 ? 'สวย' : q > .2 ? 'เบี้ยว' : 'หลุดเฟรม'; b.className = q >= .85 ? 'g' : q >= .6 ? '' : 'b'; sp.append(b);
    taps.push([ms, a]); fl = performance.now(); msg = { t: fl, s: q >= .85 ? 'ได้ช็อตเด็ด!' : q >= .6 ? 'สวย! รอตอนโพสได้คะแนนเต็ม' : 'เล็งใหม่นะ' }; FX.play('shot'); if (q >= .85) FX.play('ding'); if (navigator.vibrate) navigator.vibrate(q >= .85 ? 40 : 15);
    if (taps.length >= s.n) { over = 1; btn.disabled = cb.disabled = true; setTimeout(() => el.isConnected && done({ taps, call: L }), 1300); }
  });
  const kd = e => { if (!el.isConnected) { removeEventListener('keydown', kd, true); removeEventListener('keyup', kd, true); return; } const k = e.key, d = k === 'ArrowLeft' || k === 'a' || k === 'A' ? -1 : k === 'ArrowRight' || k === 'd' || k === 'D' ? 1 : 0; if (d) { e.preventDefault(); e.stopImmediatePropagation(); if (e.type === 'keydown') key = d; else if (key === d) key = 0; } else if ((k === 'q' || k === 'Q' || k === 'ArrowUp') && e.type === 'keydown' && !e.repeat) { e.preventDefault(); e.stopImmediatePropagation(); cb.dispatchEvent(new PointerEvent('pointerdown', { cancelable: true })); } };
  addEventListener('keydown', kd, true); addEventListener('keyup', kd, true);
  const tick = () => {
    if (!el.isConnected) return; const n = performance.now(), dt = Math.min(.05, (n - last) / 1000), d = Math.min(2, devicePixelRatio || 1); last = n; W = box.clientWidth; H = box.clientHeight; if (cv.width !== Math.round(W * d) || cv.height !== Math.round(H * d)) { cv.width = Math.round(W * d); cv.height = Math.round(H * d); }
    g.setTransform(d, 0, 0, d, 0, 0); if (key) to = Math.max(.1, Math.min(.9, to + key * dt * .8)); aim += (to - aim) * Math.min(1, dt * 13); if (W) paint(now()); requestAnimationFrame(tick);
  }; tick();
}
