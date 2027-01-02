'use strict';
/* 🕒 a work shift (24 Dec, user pick): three minutes at your own workplace, the customers come to you. This file = the window before it, the clock, the stage and the end card;
   what each job does is its own file: shiftpolice.js, shiftchef.js, shiftmech.js, shiftdoctor.js, shiftcashier.js, shiftbartender.js, shiftteacher.js, and twelve that are games of their own (`own`: no queue, they bring in who comes themselves): shiftdetective.js, shiftrider.js, shiftrancher.js, shiftphotographer.js, shiftundertaker.js, shiftcourier.js, shiftoffice.js, shiftbeggar.js, shiftthug.js, shifttempleboy.js, shiftmonk.js, shiftbrahmin.js (SFTK; shiftmerchant.js and shiftshaman.js have a queue). Who comes, points and pay: server/shift.js. Design: docs/design/shift.md
   (part of game.js: the server puts this file back at its `//#part shift.js` line, inside game.js's wrapper) Pictures: tools/cut_shift.py → SFT_V. Look = public/css/shift.css */
const SFT_V = 10, SFTK = {}, SFT = { cur: null, lob: null, at: null, im: {}, top: {} };
const sftKind = car => Object.keys(G.wsh?.car || {}).find(k => G.wsh.car[k] === car && SFTK[k]) || '', sftUrl = f => `assets/shift/${f}.webp?v=${SFT_V}`, sftNow = () => performance.now();
const sftImg = f => SFT.im[f] || (SFT.im[f] = Object.assign(new Image(), { src: sftUrl(f) }));
const sftLoad = k => Promise.all([SFT.at || fetch(`assets/shift/shift.json?v=${SFT_V}`).then(r => r.json()).then(j => { SFT.at = j; }), ...['ui', k, k + '_bg'].map(f => sftImg(f).decode().catch(() => { }))]);
// one piece of a sheet: for the page (as wide or high as `em`, at most) and for the stage
const sftPic = (n, em, c = '') => { const [s, x, y, w, h] = SFT.at?.[n] || ['ui', 0, 0, 1, 1], z = em / Math.max(w, h); return `<i class="sftP ${c}" style="width:${(w * z).toFixed(3)}em;height:${(h * z).toFixed(3)}em;background:url(${sftUrl(s)}) ${(-x * z).toFixed(3)}em ${(-y * z).toFixed(3)}em/${(944 * z).toFixed(3)}em auto no-repeat"></i>`; };
const sftDraw = (g, n, cx, by, w) => { const [s, x, y, sw, sh] = SFT.at?.[n] || [], im = s && sftImg(s); if (im?.naturalWidth) g.drawImage(im, x, y, sw, sh, cx - w / 2, by - w * sh / sw, w, w * sh / sw); };
const sftLv = k => me.shift?.up?.[k] || 0, sftWait = k => Math.max(0, Math.ceil(((me.jgNext?.['sh_' + k] || 0) - Date.now() - clockOff) / 1000));
const sftAt = k => G.wsh.at?.[G.wsh.car[k]] || 'staff_' + G.wsh.car[k];
const sftHere = k => { const s = STN(sftAt(k)), p = P.get(myId); return !!(s && p && areaOf(p.x, p.y)?.id === s.area && (s.area !== 'town' || Math.hypot(p.x - s.x, p.y - s.y) < 11)); };
const sftOn = () => { mgStop(); if (!$('#sftBox')) $('#mg').append(Object.assign(document.createElement('div'), { id: 'sftBox' })); $('#mg').classList.remove('hidden'); $('#mg').classList.add('sftW'); };   // (its own box beside the games' paper sheet)

// 🚪 the window before a shift: the place with you in it, how it goes, your best, the helpers, the week's best
function sftOpen(k) { if (!SFTK[k]) return; closePanel(); sftOn(); SFT.lob = k; SFT.top[k] = SFT.top[k] || []; send({ t: 'sh', op: 'info', k }); sftLoad(k).then(() => { if (SFT.lob === k) sftLobby(); }); sftLobby(); }
function sftLobby() {
  const k = SFT.lob, K = SFTK[k]; if (!k) return; const up = sftLv(k), best = me.shift?.best?.[k] || 0, gr = me.shift?.g?.[k] || '', near = sftHere(k), e = Math.ceil(G.wsh.energy * (G.energyMul || 1)), top = SFT.top[k], pm = (1 + (me.jx?.pay || 0) / 100) / G.wsh.pm * (1 + (me.jx?.tool || 0) / 100), sc = ['.sftL', '.sftI'].map(s => $('#sftBox ' + s)?.scrollTop || 0);
  const pay = Math.round(G.wsh.pay.C * (G.wsh.mul[k] || 1) * pm), payS = Math.round(G.wsh.pay.S * (G.wsh.mul[k] || 1) * pm);
  $('#sftBox').innerHTML = `<div class="sftL"><div class="sftHero" style="background-image:url(${sftUrl(k + '_bg')})"><canvas></canvas><div><small>เข้ากะ 90 วินาที</small><h3>${K.name}</h3></div></div>
    <div class="sftI"><ol class="sftHow">${K.how.map(([p, t]) => `<li>${sftPic(p, 2.6)}<span>${t}</span></li>`).join('')}</ol>
    <div class="sftPay"><span><small>ค่าแรงต่อกะ</small><b>${pay === payS ? '' : `${pay.toLocaleString()} ถึง `}${money(payS)}</b></span><span><small>สถิติของคุณ</small><b>${best ? `${gr ? `เกรด ${gr} · ` : ''}${best.toLocaleString()} แต้ม` : 'ยังไม่เคยเข้ากะ'}</b></span></div>
    <div class="sftUp"><h4>ของช่วยงาน <small>ซื้อครั้งเดียว ใช้ได้ตลอด</small></h4>${K.up.map(([p, n, d], i) => `<div class="${i < up ? 'ok' : i > up ? 'lock' : ''}">${sftPic(p, 2.5)}<span><b>${n}</b><small>${d}</small></span>${i < up ? '<u>มีแล้ว</u>' : i > up ? `<u>${money(G.wsh.up[i])}</u>` : `<button data-up="${i}">${money(G.wsh.up[i])}</button>`}</div>`).join('')}</div>
    ${top.length ? `<div class="sftTop"><h4>แต้มสูงสุดสัปดาห์นี้</h4><ol>${top.map(([n, s, g]) => `<li><b data-raw>${esc(n)}</b><span>${g ? `เกรด ${g}` : ''}</span><u>${s.toLocaleString()}</u></li>`).join('')}</ol></div>` : ''}</div></div>
    <div class="sftGo"><button class="sftBack">ปิด</button>${near ? `<button class="sftStart"><b>เริ่มเข้ากะ</b><small>ใช้พลังงาน ${e}</small></button>` : `<button class="sftWay"><b>พาไปที่ทำงาน</b><small>${typeof K.at === 'string' ? K.at : 'เข้ากะได้ที่ที่ทำงานของคุณ'}</small></button>`}</div>`;
  const q = s => $('#sftBox ' + s), L = q('.sftL'); L.scrollTop = sc[0]; q('.sftI').scrollTop = sc[1];
  q('.sftBack').onclick = () => { FX.play('click'); mgClose(); };
  if (q('.sftWay')) q('.sftWay').onclick = () => { mgClose(); FN.guide({ key: sftAt(k) }); };
  if (q('.sftStart')) { const b = q('.sftStart'), tick = () => { if (!b.isConnected) return clearInterval(iv); const c = sftWait(k); b.disabled = c > 0; b.querySelector('b').textContent = c ? `พักอีก ${c} วินาที` : 'เริ่มเข้ากะ'; }, iv = setInterval(tick, 300); tick(); b.onclick = () => { FX.play('click'); b.disabled = true; send({ t: 'sh', op: 'start', k }); }; }
  L.querySelectorAll('[data-up]').forEach(b => b.onclick = () => {   // two taps on the button itself: a question of its own would open behind this window
    const n = +b.dataset.up, c = G.wsh.up[n]; if (n !== sftLv(k)) return sftLobby(); FX.play('click');
    if (!me.monInf && me.money + (me.bank || 0) < c) { b.textContent = 'เงินไม่พอ'; b.disabled = true; return; }
    if (!b.classList.contains('sure')) { b.classList.add('sure'); b.textContent = 'แตะอีกครั้งเพื่อซื้อ'; setTimeout(() => { if (b.isConnected && !b.disabled) { b.classList.remove('sure'); b.textContent = money(c); } }, 4000); return; }
    b.disabled = true; send({ t: 'sh', op: 'up', k, n });
  });
  sftYou(q('canvas'), k);
}
function sftYou(c, k) { const z = Math.min(3, devicePixelRatio || 1), w = c.width = c.clientWidth * z, h = c.height = c.clientHeight * z; if (w && h && chImg) drawCharTo(c.getContext('2d'), { ...pplMe(), of: G.wsh.car[k] }, w * .82, h * 1.02, Math.min(h * .82, 190 * z) / CH_REF, 'front', 0); }   // you, in the clothes of the job

// what the server says
function sftMsg(m) {
  const g = SFT.cur;
  if (m.op === 'info') { SFT.top[m.k] = m.top; if (SFT.lob === m.k && m.top.length) sftLobby(); return; }
  if (m.op === 'upno') { me.shift = { ...me.shift, up: { ...me.shift?.up, [m.k]: m.n } }; if (SFT.lob === m.k) sftLobby(); return; }
  if (m.op === 'up') { FX.play('prize'); me.shift = { ...me.shift, up: { ...me.shift?.up, [m.k]: m.n } }; if (SFT.lob === m.k) sftLobby(); return; }
  if (m.op === 'go') return sftLoad(m.k).then(() => sftStart(m));
  if (m.op === 'end') return sftEnd(m);
  if (m.op === 'pt' && g) {
    const c = g.all[m.i]; g.score = m.score; g.combo = m.combo;
    if (m.pts) { sftPop(g, c ? c.x : 200, c?.py ?? 96, '+' + m.pts, c?.vip ? '#ffd23e' : '#fff3b0', c?.vip ? 30 : 24); if (m.combo && m.combo % 5 === 0) { FX.play('chime'); sftBig(g, `ต่อเนื่อง ${m.combo}`, `แต้ม +${Math.min(3, m.combo / 5) * 10}%`); } else FX.play('ding'); }
    sftHud(g);
  }
}
const sftPop = (g, x, y, s, col, size = 20) => g.fx.push([x, y, window.tr ? tr(s) : s, col, sftNow(), size]);
const sftBig = (g, a, b = '') => { const e = $('#sftBox .sftBig'); if (!e) return; e.innerHTML = `<b>${a}</b>${b ? `<small>${b}</small>` : ''}`; e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); };
const sftTip = s => { const e = $('#sftBox .sftTip'); if (e && e._s !== s) { e._s = s; if (s) e.innerHTML = s; e.classList.toggle('on', !!s); } };

function sftStart(m) {
  const K = SFTK[m.k]; sftOn(); SFT.lob = null;
  const g = SFT.cur = { k: m.k, K, X: m.X, L: m.L, up: m.X.up, first: m.first, score: 0, combo: 0, all: {}, q: [], idx: [0, 0, 0, 0], slot: [], fx: [], t0: sftNow() + 2500, ph: 0, sel: null, n: 0, seed: (Math.random() * 1e6 | 0).toString(36) };
  $('#sftBox').innerHTML = `<div class="sft" data-k="${m.k}"><header><button class="sftX" aria-label="เลิกกะ">✕</button><div class="sftClk">${sftPic('watch', 1.9)}<b>3:00</b></div><div class="sftBar"><u></u></div><div class="sftCo">${sftPic('flame', 1.5)}<b></b></div><div class="sftSc"><i></i><b>0</b></div></header>
    <div class="sftSt"><canvas></canvas><div class="sftOv"></div><p class="sftTip"></p><div class="sftBig"></div></div><div class="sftDk"></div></div>`;
  const q = s => $('#sftBox ' + s); g.st = q('.sftSt'); g.c = q('canvas'); g.ov = q('.sftOv'); g.dk = q('.sftDk'); g.g = g.c.getContext('2d');
  K.desk(g); sftFit(g); const ro = new ResizeObserver(() => { if (SFT.cur === g) sftFit(g); }); ro.observe(q('.sft'));
  q('.sftX').onclick = () => sftAsk(g);
  g.st.onpointerdown = e => { if (e.target.closest('button')) return; const r = g.c.getBoundingClientRect(), x = (e.clientX - r.left) / g.z + g.vx, y = (e.clientY - r.top) / g.z + g.vy; K.tap?.(g, x, y); };
  const key = e => { if (SFT.cur !== g) return; if (/^(Digit|Numpad)[1-9]$/.test(e.code)) { const b = g.dk.querySelectorAll('[data-key]')[+e.code.slice(-1) - 1]; if (b && !e.repeat) b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); } else if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat) K.key?.(g, true); else if (e.code === 'Escape') sftAsk(g); else if (!/^(Arrow|Key)/.test(e.code)) return; else K.arrow?.(g, { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd' }[e.code], true); e.preventDefault(); e.stopImmediatePropagation(); };
  const keyup = e => { if (SFT.cur === g) K.arrow?.(g, { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd' }[e.code], false); if (SFT.cur === g && (e.code === 'Space' || e.code === 'Enter')) { K.key?.(g, false); e.preventDefault(); e.stopImmediatePropagation(); } };
  addEventListener('keydown', key, true); addEventListener('keyup', keyup, true);
  g.off = () => { ro.disconnect(); removeEventListener('keydown', key, true); removeEventListener('keyup', keyup, true); cancelAnimationFrame(g.raf); K.off?.(g); };
  sftBig(g, 'เตรียมตัว'); FX.play('invite'); sftHud(g);
  let last = sftNow(); const f = now => { if (SFT.cur !== g) return; const dt = Math.min(.06, (now - last) / 1000); last = now; sftStep(g, dt, now - g.t0); g.raf = requestAnimationFrame(f); }; g.raf = requestAnimationFrame(f);
}
// the desk is laid out in em: one size of type fits every screen
function sftFit(g) {
  const w = g.st.clientWidth, h = g.st.clientHeight, z = Math.min(3, Math.max(1, devicePixelRatio || 1)), K = g.K, S = K.all ? w / 400 : Math.max(w / 400, h / 300);   // (all = the whole width is always seen; a taller stage shows more sky or more grass)
  g.z = S; g.w = w; g.h = h;
  const H = h / S; SFT.vx = g.vx = (400 - w / S) / 2; const lo = Math.min(300, K.y1 + Math.max(0, H - K.h) * .7); g.vy = K.all ? K.all(H) : Math.max(0, Math.min(300 - H, lo - H)); g.H = H; g.c.width = Math.round(w * z); g.c.height = Math.round(h * z); g.g.setTransform(S * z, 0, 0, S * z, -g.vx * S * z, -g.vy * S * z); g.g.imageSmoothingQuality = 'high';
  const d = g.dk.parentNode, dw = g.dk.clientWidth, dh = g.dk.clientHeight; g.dk.style.setProperty('--e', Math.max(9, Math.min(24, Math.min(dw / K.em[0], dh / K.em[1]))) + 'px'); d.style.setProperty('--b', Math.max(11.5, Math.min(17, w / 30)) + 'px'); for (const c of g.q) sftBub(g, c);
}
const sftBub = (g, c) => { if (!c.el) return; const at = c.by ?? g.K.bub, x = Math.max(4, Math.min(g.w - c.el.offsetWidth - 4, (c.sx - g.vx) * g.z - c.el.offsetWidth / 2)); c.el.style.left = x + 'px'; c.el.style.bottom = Math.max(4, g.h - (at - g.vy) * g.z) + 'px'; };
const sftHud = g => {
  const q = s => $('#sftBox ' + s), par = G.wsh.par[g.k], cut = G.wsh.cut, gr = ['S', 'A', 'B', 'C'].find(x => g.score >= par * cut[x]) || ''; if (!q('.sftSc')) return; q('.sftSc b').textContent = g.score.toLocaleString();
  const jar = gr === 'S' || gr === 'A' ? 'jar2' : gr ? 'jar1' : 'jar0'; if (g.jar !== jar + gr) { g.jar = jar + gr; q('.sftSc i').innerHTML = sftPic(jar, 1.9) + (gr ? `<em>${gr}</em>` : ''); if (gr) { FX.play('coin'); q('.sftSc').classList.remove('hop'); void q('.sftSc').offsetWidth; q('.sftSc').classList.add('hop'); } }
  const n = Math.min(3, Math.floor(g.combo / 5)); q('.sftCo').classList.toggle('on', g.combo > 1); q('.sftCo b').textContent = g.combo > 1 ? `${g.combo}${n ? ` +${n * 10}%` : ''}` : '';
};
// who a made-up customer is: the same face every time for the same name; the ⭐ one is somebody the town knows
function sftFolk(seed, gd) {
  let h = 2166136261; for (const q of seed) { h ^= q.charCodeAt(0); h = Math.imul(h, 16777619); } h = (h ^ h >>> 13) >>> 0;
  return { id: 'sft' + seed, g: gd, of: '', lk: npcVary({ hair: ['black', 'brown', 'black', 'ginger', 'brown', 'silver'][h % 6], shirt: SHIRT_IDS[(h >>> 5) % SHIRT_IDS.length], pants: ['gray', '#3a4a6b', '#5b4636'][(h >>> 11) % 3] }, seed, gd) };
}
function sftWho(g, c) {
  if (c.vip) { const L = STAFF.filter(s => s.lk && s.short && s.career !== G.wsh.car[g.k] && !['monk', 'templeboy', 'thug'].includes(s.career)); if (L.length) { const s = L[(g.X.want ? 3 : 7) * (c.i + 1) * 13 % L.length]; c.n = s.short; c.g = s.g; return { id: 'v' + s.id, g: s.g, lk: s.lk, of: s.of }; } }
  return sftFolk(c.s + g.seed, c.g);
}
// ---- the picture and the people: they walk in, wait, and leave
function sftStep(g, dt, t) {
  const K = g.K, X = g.X, el = t / 1000, left = G.wsh.ms - t;
  if (t >= 0 && !g.on) { g.on = 1; sftBig(g, 'เริ่มงาน!'); }
  if (g.on && left > 0) {
    let ph = 0; while (ph < 3 && el >= X.at[ph + 1]) ph++; if (ph !== g.ph) { g.ph = ph; K.phase?.(g, ph); }
    if (left < G.wsh.rush && !g.rush) { g.rush = 1; $('#sftBox .sft').classList.add('rush'); FX.play('eventBell'); sftBig(g, 'ช่วงคนแน่น', `แต้ม x${G.wsh.rx}`); }
    if (!K.own) for (let i = 0; i < X.n[ph]; i++) if (!g.slot[i] && t > (g.free?.[i] || i * 1400) && g.L[ph * 100 + g.idx[ph]] && left > 3500) sftEnter(g, i, ph * 100 + g.idx[ph]++);
    for (const c of g.q) if (c.st === 'wait') {
      if (!g.hold) c.left -= dt; const p = c.left / c.pat, h = p > .66 ? 3 : p > .33 ? 2 : 1; if (h !== c.h) { c.h = h; if (c.el) c.el.dataset.h = h; if (h === 1) FX.play('pop'); }
      if (c.left <= 0) { send({ t: 'sh', op: 'lost', i: c.i }); g.combo = 0; sftHud(g); FX.play('fail'); sftPop(g, c.x, 90, K.gone || 'ไม่รอแล้ว', '#ffb3a6', 17); sftLeave(g, c, 0); }
    }
    K.tick?.(g, dt, t);
  }
  const s = Math.max(0, Math.ceil(left / 1000)); if (s !== g.s && t >= 0) { g.s = s; $('#sftBox .sftClk b').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; if (s <= 5 && s > 0) FX.play('tick99'); } $('#sftBox .sftBar u').style.transform = `scaleX(${Math.max(0, Math.min(1, left / G.wsh.ms))})`;
  if (left <= 0 && !g.over) { g.over = 1; send({ t: 'sh', op: 'end' }); sftBig(g, 'หมดเวลากะ'); FX.play('bell', .4); setTimeout(() => { if (SFT.cur === g) sftStop(); }, 6000); }
  for (const c of g.q) { c.t += dt; if (c.st === 'in') { const k = Math.min(1, c.t / K.walk); c.x = c.from + (c.sx - c.from) * (1 - (1 - k) ** 1.6); if (k >= 1) { c.st = 'wait'; c.t = 0; sftArrive(g, c); } } else if (c.st === 'out') { c.x += c.dir * dt * (400 / K.walk) * Math.min(1, c.t * 3); if (c.x < -90 || c.x > 490) c.gone = 1; } }
  g.q = g.q.filter(c => !c.gone);
  const x = g.g, bg = sftImg(g.k + '_bg'); if (bg.naturalWidth) K.back ? K.back(g, x, bg) : x.drawImage(bg, 0, 0, 400, 300); K.draw(g, x, t);
  g.fx = g.fx.filter(p => sftNow() - p[4] < 1300); for (const [a, b, str, col, at, size] of g.fx) { const k = (sftNow() - at) / 1300; x.globalAlpha = Math.min(1, 4 - k * 4); wgTxt(x, str, a, Math.max(g.vy + size, b - 26 * k), size, col); } x.globalAlpha = 1;
}
function sftEnter(g, i, id) {
  const c = g.all[id] = { ...g.L[id], i: id, slot: i, sx: g.K.slots[i], st: 'in', t: 0, h: 3 }; if (!c.s) return; c.p = sftWho(g, c); c.pat = c.left = g.X.pat[Math.floor(id / 100)] * (g.K.patOf?.(c) || 1); c.from = g.K.from?.(g, c) ?? (c.sx < 200 ? -50 : 450); c.x = c.from; g.slot[i] = c; g.q.push(c); g.n++; g.K.enter?.(g, c);
}
// a job with a flow of its own: the next one on the server's list (null = none left)
function sftNext(g, ph = g.ph, own) { const id = own ?? ph * 100 + g.idx[ph]; if (!g.L[id]) return null; if (own == null) g.idx[ph]++; g.n++; const c = g.all[id] = { ...g.L[id], i: id, x: 200, sx: 200, st: 'wait', t: 0 }; c.pat = c.left = g.X.pat[ph]; return c; }
const sftGone = (g, c, why, y) => { send({ t: 'sh', op: 'lost', i: c.i }); g.combo = 0; sftHud(g); FX.play('fail'); sftPop(g, c.x, y ?? 90, why, '#ffb3a6', 17); };
function sftArrive(g, c) {
  if (!g.K.bubble || g.over) return; const say = g.K.bubble(g, c); if (say === null) return void g.K.arrive?.(g, c);   // (nothing over the head: the player has to notice)
  const e = c.el = document.createElement('button'); e.className = 'sftB' + (c.vip ? ' vip' : ''); e.dataset.h = 3; e.dataset.i = c.i;
  e.innerHTML = `${say}<span class="sftH"><i></i><i></i><i></i></span>${c.vip ? `<em>${esc(c.n)} แต้ม x2</em>` : ''}`; g.ov.append(e); bindSpr(e); e.onpointerdown = ev => { ev.preventDefault(); g.K.pick?.(g, c); }; g.K.arrive?.(g, c); sftBub(g, c);
}
function sftLeave(g, c, ok, dir) { c.st = 'out'; c.t = 0; c.ok = ok; c.dir = dir ?? (c.sx < 200 ? -1 : 1); c.el?.remove(); c.el = null; g.slot[c.slot] = null; (g.free = g.free || {})[c.slot] = sftNow() - g.t0 + (g.K.gap || 500); if (g.sel === c) { g.sel = null; g.K.sel?.(g); } g.K.left?.(g, c, ok); }
const sftDone = (g, c, a, dir) => { send({ t: 'sh', op: 'do', i: c.i, a, p: +(Math.max(0, c.left) / c.pat).toFixed(2) }); c.mood = 1; sftLeave(g, c, 1, dir); };
const sftSlip = (g, c, why) => { c.left = Math.max(1.5, c.left - c.pat * .22); g.combo = 0; sftHud(g); send({ t: 'sh', op: 'slip', i: c.i }); FX.play('fail'); navigator.vibrate?.(40); sftPop(g, c.x, 100, why, '#ffb3a6', 17); c.no = sftNow(); };
// a person on the stage; k = how tall, y = the feet. Nods when pleased, shakes the head at a mistake
const sftMan = (g, x, c, y, h) => { if (!chImg) return; const mv = c.st !== 'wait', a = c.no && sftNow() - c.no < 420 ? Math.sin((sftNow() - c.no) / 32) * 3 : 0, b = c.st === 'wait' ? Math.sin(sftNow() / 520 + c.i) * .9 : 0; drawCharTo(x, c.p, c.x + a, y + b, h / CH_REF, mv ? 'side' : 'front', mv ? Math.floor(sftNow() / 130) % 4 : 0, mv ? (c.st === 'in' ? c.from > c.sx : c.dir < 0) : false); };
const sftMark = (x, a, b) => { const y = b + Math.sin(sftNow() / 180) * 2; x.beginPath(); x.moveTo(a - 9, y - 11); x.lineTo(a + 9, y - 11); x.lineTo(a, y); x.closePath(); x.lineJoin = 'round'; x.lineWidth = 5; x.strokeStyle = '#3a2412'; x.stroke(); x.fillStyle = '#ffcf3f'; x.fill(); };

// a stage taller than its picture: the ground goes on below, mirrored; and a finger (or the mouse) that leads something on the stage
const sftTall = (g, x, bg) => { x.drawImage(bg, 0, 0, 400, 300); if (g.vy + g.H > 300) { x.save(); x.translate(0, 599.5); x.scale(1, -1); x.drawImage(bg, 0, bg.naturalHeight * .5, bg.naturalWidth, bg.naturalHeight * .5, 0, 150, 400, 150); x.restore(); } };
const sftLead = (g, el, f) => { el.addEventListener('pointerdown', e => { e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch { } g.drag = e.pointerId; f(e, 1); }); el.addEventListener('pointermove', e => { if (g.drag === e.pointerId || el === g.c && e.pointerType === 'mouse') f(e); }); for (const n of ['pointerup', 'pointercancel']) el.addEventListener(n, () => { g.drag = null; }); };
const sftXY = (g, e) => { const r = g.c.getBoundingClientRect(); return [(e.clientX - r.left) / g.z + g.vx, (e.clientY - r.top) / g.z + g.vy]; };

// what somebody wants, over the head: words or a picture. X = the middle, Y = the foot of the bubble, ax = where its tail points
const sftSay = (x, ax, y, words, pic, vip) => {
  const s = words ? (window.tr ? tr(words) : words) : ''; x.font = `700 14px ${WG_F}`; const W = s ? x.measureText(s).width + 22 : 42, H = s ? 27 : 40, v = Math.max(0, SFT.vx || 0), X = Math.max(v + W / 2 + 4, Math.min(396 - v - W / 2, ax)), Y = Math.max(H + 6, y);
  x.fillStyle = '#fff6e0'; x.strokeStyle = '#3a2412'; x.lineWidth = 2.2; x.beginPath(); x.roundRect(X - W / 2, Y - H, W, H, 10); x.fill(); x.stroke(); x.beginPath(); x.moveTo(ax - 5, Y - 1); x.lineTo(ax + 5, Y - 1); x.lineTo(ax, Y + 6); x.fill();
  if (s) { x.fillStyle = '#3a2412'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(s, X, Y - H / 2 + 1); } else { const a = SFT.at[pic], k = 32 / Math.max(a[3], a[4]); sftDraw(x, pic, X, Y - (H - a[4] * k) / 2, a[3] * k); }
  if (vip) sftDraw(x, 'star', X + W / 2 - 2, Y - H + 9, 18);
};

function sftAsk(g) {
  if (g.over || $('#sftBox .sftAsk')) return; const e = document.createElement('div'); e.className = 'sftAsk'; e.innerHTML = '<div><b>เลิกกะตอนนี้?</b><p>ได้ค่าแรงเท่าที่ทำไปแล้ว</p><button data-v="0">ทำต่อ</button><button data-v="1">เลิกกะ</button></div>';
  $('#sftBox .sft').append(e); e.onclick = ev => { const v = ev.target.dataset?.v; if (v === '0' || ev.target === e) e.remove(); if (v === '1') { e.remove(); g.over = 1; send({ t: 'sh', op: 'end' }); setTimeout(() => { if (SFT.cur === g) sftStop(); }, 4000); } };
}
function sftStop() { const g = SFT.cur; if (!g) return; SFT.cur = null; g.off(); if (!g.over) send({ t: 'sh', op: 'end' }); $('#mg').classList.add('hidden'); $('#mg').classList.remove('sftW'); }
// 🏅 the end card: medal, points, what was paid
function sftEnd(m) {
  const g = SFT.cur, K = SFTK[m.k]; if (g) { SFT.cur = null; g.over = 1; g.off(); } else if ($('#mg').classList.contains('hidden')) { if (m.pay > 0) toast(`ค่าแรงจากกะ ${money(m.pay)}`, G.careers[G.wsh.car[m.k]].icon); return; }
  sftOn(); const par = G.wsh.par[m.k], nx = ['C', 'B', 'A', 'S'].find(x => m.score < par * G.wsh.cut[x]), med = { S: 'gold', A: 'silver', B: 'bronze' }[m.g] || 'wood'; FX.play(m.g === 'S' || m.best && m.g ? 'levelup' : m.g ? 'medal' : 'chime');
  const to = nx && Math.ceil(par * G.wsh.cut[nx]);
  $('#sftBox').innerHTML = `<div class="sftE" data-g="${m.g}"><div class="sftL"><div class="sftHero" style="background-image:url(${sftUrl(m.k + '_bg')})"><canvas></canvas><div><div class="sftM">${sftPic(med, 9)}<b>${m.g || '-'}</b></div><h3>${{ S: 'สุดยอด ไม่มีใครเทียบ', A: 'เก่งมาก', B: 'ทำได้ดี', C: 'ผ่านกะแล้ว' }[m.g] || 'กะนี้ยังไม่ผ่าน ลองอีกทีนะ'}</h3></div></div>
    <div class="sftI"><p class="sftPt"><b>${m.score.toLocaleString()}</b> แต้ม${m.best && m.was ? `<em>สถิติใหม่ เดิม ${m.was.toLocaleString()}</em>` : ''}</p>${nx ? `<p class="sftNx"><i><u style="width:${Math.min(100, m.score / to * 100).toFixed(1)}%"></u></i>อีก ${(to - m.score).toLocaleString()} แต้มได้เกรด ${nx}</p>` : ''}
    <div class="sftPay sftP3"><span><small>${K.unit}</small><b>${m.n}</b></span><span><small>พลาด</small><b>${m.miss}</b></span><span><small>ต่อเนื่องสูงสุด</small><b>${m.row}</b></span></div>
    <div class="sftGet"><small>ค่าแรง</small><b>+${money(m.pay)}</b>${m.xp > 0 ? `<em>+${m.xp} EXP อาชีพ</em>` : ''}</div></div></div>
    <div class="sftGo"><button class="sftBack">ปิด</button><button class="sftStart"><b>เข้ากะอีก</b><small>ของช่วยงาน · สถิติ</small></button></div></div>`;
  { const c = $('#sftBox .sftHero canvas'); sftYou(c, m.k); setTimeout(() => { if (c.isConnected) sftYou(c, m.k); }, 700); }   // (again: the clothes may still be loading)
  if (g) K.end?.(g, $('#sftBox .sftM'));
  $('#sftBox .sftBack').onclick = () => { FX.play('click'); mgClose(); }; $('#sftBox .sftStart').onclick = () => { FX.play('click'); sftOpen(m.k); };
}
FN.sftOpen = m => sftOpen(m.k);
// ways in: the person at the desk, the job's window, the job page
const sftGo = car => { const k = sftKind(car); return k && job(car) ? { label: `🕒 เข้ากะ: ${SFTK[k].name}`, fn: () => { dialogClose(); sftOpen(k); } } : null; };
const sftBox = car => { const k = sftKind(car); return k && job(car) ? `<button class="sftIn" style="--bg:url(${sftUrl(k + '_bg')})" data-m="${svJ({ fn: 'sftOpen', k })}"><span><small>เข้ากะ 90 วินาที</small><b>${SFTK[k].name}</b><em>${me.shift?.best?.[k] ? `สถิติ ${me.shift.best[k].toLocaleString()} แต้ม${me.shift.g?.[k] ? ` เกรด ${me.shift.g[k]}` : ''}` : SFTK[k].say}</em></span></button>` : ''; };
