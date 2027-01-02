// ---- ⚱️ undertaker: cemetery deco (everyone), chores by day, spirit lantern at night (forage + chibi spirits),
// the lantern rite mini-game, the cemetery notebook (3 tabs), monk co-op button, pet radar. Rules: server/undertaker.js
const SPIRIT_IMG = (() => { let im; return () => { if (!im) { im = new Image(); im.src = 'assets/spirit.webp?v=1'; } return im.complete && im.naturalWidth ? im : null; }; })();
const CEM_V = 2, CEM_I = {}, CEM = n => { let im = CEM_I[n]; if (!im) { im = CEM_I[n] = new Image(); im.src = `assets/cem/${n}.webp?v=${CEM_V}`; } return im.complete && im.naturalWidth ? im : null; };
const CEM_CH = { weed: 'weeds', fence: 'fence_broken', flower: 'marigold', leaf: 'leaves' };
const cemDraw = (n, cx, bottom, w) => { const im = CEM(n); if (!im) return false; const h = w * im.naturalHeight / im.naturalWidth; ctx.drawImage(im, cx - w / 2, bottom - h, w, h); return true; };
const UTN = { tab: 0 }, UTBYE = [], UTRITE = { el: null }, UT_CH = { weed: ['🌿', 'ถอนหญ้า'], fence: ['🪵', 'ซ่อมรั้ว'], flower: ['🌼', 'เปลี่ยนดอกไม้'], leaf: ['🍂', 'กวาดใบไม้'] };
const utMe = () => me?.career === 'undertaker' ? me.ut : null;
const utAt = q => [me.ut.c[0] + q.x, me.ut.c[1] + q.y];
const utCorner = () => { const s = STN('cemetery'); return s ? [s.x - 8, s.y - 24.5] : null; };
const utNightNow = () => { const h = hourNow(); return h >= 18 || h < 5; };
function utEnts(A, ents, vis) {
  if (A.id !== 'temple') return;
  for (const st of G.stations) if (st.type === 'cemst' && vis(st.cx, st.cy, 3)) ents.push([st.cy + .45, 14, { fx: 'ut', k: 'chedi', x: st.cx, y: st.cy }]);
  const u = utMe(); if (!u) return;
  u.ch.forEach(h => { if (h.done) return; const [x, y] = utAt(h); if (vis(x, y, 2)) ents.push([y + .2, 14, { fx: 'ut', k: 'chore', x, y, c: h.k }]); });
  u.f.forEach(f => { if (f.got) return; const [x, y] = utAt(f); if (vis(x, y, 2)) ents.push([y + .1, 14, { fx: 'ut', k: 'forage', x, y, id: f.id }]); });
  u.s.forEach((s, i) => { if (s.gone) return; const [x, y] = utAt(s); if (vis(x, y, 3)) ents.push([y + .3, 14, { fx: 'ut', k: 'spirit', x, y, i, rare: s.rare, name: s.name }]); });
}
function drawUtEnt(e, X, Y, t) {
  const px = x => x * TS + X, py = y => y * TS + Y, T = TS;
  ctx.save();
  if (e.k === 'chedi') spr('wt_ash', e.x, e.y + .5, X, Y);
  else if (e.k === 'chore') {   // something to tidy: a bobbing icon over a soft ring
    const x = px(e.x), y = py(e.y), b = Math.sin(t / 250) * T * .06;
    ctx.strokeStyle = 'rgba(255,214,120,.8)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(x, y + T * .2, T * .38, T * .13, 0, 0, 7); ctx.stroke();
    if (!cemDraw(CEM_CH[e.c], x, y + T * .3, T * (e.c === 'fence' ? 1.5 : .95))) { ctx.font = `${Math.round(T * .5)}px system-ui`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(UT_CH[e.c]?.[0] || '❓', x, y - T * .15 + b); }
    else { ctx.font = `${Math.round(T * .3)}px system-ui`; ctx.textAlign = 'center'; ctx.fillText('✋', x + T * .4, y - T * .55 + b); }
  } else if (e.k === 'forage') {   // a night find: soft teal glow + the item
    const x = px(e.x), y = py(e.y), p = .6 + .4 * Math.sin(t / 300 + e.x);
    const g = ctx.createRadialGradient(x, y, 1, x, y, T * .6); g.addColorStop(0, `rgba(150,255,235,${.55 * p})`); g.addColorStop(1, 'rgba(150,255,235,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, T * .6, 0, 7); ctx.fill();
    if (!cemDraw(e.id, x, y + T * .3, T * .62)) { ctx.font = `${Math.round(T * .42)}px system-ui`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(G.items[e.id]?.icon || '✨', x, y); }
  } else if (e.k === 'spirit') {   // a chibi spirit floating gently (front row of the sheet)
    const im = SPIRIT_IMG(), x = px(e.x), y = py(e.y) - T * .5 + Math.sin(t / 500 + e.i) * T * .12, s = T * 1.1, fr = Math.floor(t / 260) % 3;
    if (e.rare) { const g = ctx.createRadialGradient(x, y, 2, x, y, T * .9); g.addColorStop(0, 'rgba(255,220,120,.45)'); g.addColorStop(1, 'rgba(255,220,120,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, T * .9, 0, 7); ctx.fill(); }
    ctx.globalAlpha = .82; if (im) ctx.drawImage(im, fr * 64, 0, 64, 64, x - s / 2, y - s / 2, s, s); else { ctx.font = `${Math.round(T * .7)}px system-ui`; ctx.textAlign = 'center'; ctx.fillText('👻', x, y); }
    ctx.globalAlpha = 1; ctx.font = `700 ${Math.round(T * .24)}px system-ui`; ctx.textAlign = 'center'; ctx.fillStyle = '#e8fbff'; ctx.strokeStyle = 'rgba(20,30,60,.8)'; ctx.lineWidth = 3;
    const nm = `${e.rare ? '⭐ ' : ''}${e.name}`; ctx.strokeText(nm, x, y - s * .55); ctx.fillText(nm, x, y - s * .55);
    const q = me.ut?.q; if (!q || q.si === e.i) { const mk = !q ? '💬' : q.stage === 'ready' ? '🏮' : '…'; ctx.font = `${Math.round(T * .34)}px system-ui`; ctx.fillText(mk, x + s * .42, y - s * .38); }
  }
  ctx.restore();
}
// lantern glow around you, the pet radar toward the nearest find, spirits flying home
function drawUtFx(X, Y) {
  const t = Date.now(), p = P.get(myId), u = utMe();
  if (p && u?.lamp && drawArea?.id === 'temple') {
    const x = p.x * TS + X, y = (p.y - .4) * TS + Y, r = TS * (2.1 + Math.sin(t / 700) * .1);
    const g = ctx.createRadialGradient(x, y, TS * .2, x, y, r); g.addColorStop(0, 'rgba(255,236,170,.30)'); g.addColorStop(.55, 'rgba(120,230,210,.14)'); g.addColorStop(1, 'rgba(120,230,210,0)');
    ctx.save(); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
    if (me.pet) {   // 🐾 the pet senses the nearest find: a faint radar wave that way + "!"
      let b = null, bd = 1e9; for (const q of [...u.f.filter(f => !f.got), ...u.s.filter(s => !s.gone)]) { const [qx, qy] = utAt(q), d = Math.hypot(qx - p.x, qy - p.y); if (d < bd) { bd = d; b = [qx, qy]; } }
      if (b && bd > 1.2) {
        const a = Math.atan2(b[1] - p.y, b[0] - p.x), k = (t % 1400) / 1400;
        ctx.strokeStyle = `rgba(160,255,230,${.55 * (1 - k)})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y + TS * .4, TS * (.6 + k * 1.8), a - .45, a + .45); ctx.stroke();
        ctx.font = `900 ${Math.round(TS * .4)}px system-ui`; ctx.textAlign = 'center'; ctx.fillStyle = '#ffe27a'; ctx.strokeStyle = '#3a2508'; ctx.lineWidth = 3;
        const ex = x + TS * .55, ey = y - TS * 1.05 + Math.sin(t / 200) * 3; ctx.strokeText('!', ex, ey); ctx.fillText('!', ex, ey);
      }
    }
    ctx.restore();
  }
  for (let i = UTBYE.length - 1; i >= 0; i--) {   // 🏮 the send-off: the spirit smiles and floats up with 3 sky lanterns
    const b = UTBYE[i], k = (t - b.at) / 3500; if (k > 1) { UTBYE.splice(i, 1); continue; }
    const x = b.x * TS + X, y0 = (b.y - .5) * TS + Y, up = k * k * TS * 6, im = SPIRIT_IMG(), s = TS * 1.1;
    ctx.save(); ctx.globalAlpha = Math.min(1, (1 - k) * 2.5);
    for (const [dx, ph] of [[-.9, 0], [.9, .4], [0, .8]]) { const lx = x + dx * TS + Math.sin(t / 400 + ph * 6) * 4, ly = y0 - up * (1.1 + ph * .3) - TS * .3;
      const g = ctx.createRadialGradient(lx, ly, 1, lx, ly, TS * .5); g.addColorStop(0, 'rgba(255,210,110,.8)'); g.addColorStop(1, 'rgba(255,170,60,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(lx, ly, TS * .5, 0, 7); ctx.fill();
      if (!cemDraw('skylamp', lx, ly + TS * .25, TS * .42)) { ctx.fillStyle = '#ffcf6a'; ctx.strokeStyle = '#a5561c'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(lx, ly, TS * .14, TS * .2, 0, 0, 7); ctx.fill(); ctx.stroke(); } }
    if (im) ctx.drawImage(im, 128, 0, 64, 64, x - s / 2, y0 - up - s / 2, s, s);
    ctx.font = `700 ${Math.round(TS * .26)}px system-ui`; ctx.textAlign = 'center'; ctx.fillStyle = '#fff8e2'; ctx.strokeStyle = 'rgba(40,25,10,.85)'; ctx.lineWidth = 3;
    const ty = y0 - up - s * .7; ctx.strokeText(b.say, x, ty); ctx.fillText(b.say, x, ty); ctx.restore();
  }
}
// what the action button does here (chore / forage / spirit / message / monk joins / the cemetery sign)
function utNearest(m, here) {
  let best = null, bd = 1e9; const c = (d, b) => { if (d < bd) { bd = d; best = b; } };
  const u = utMe();
  if (u && here === 'temple') {
    u.ch.forEach((h, i) => { if (h.done) return; const [x, y] = utAt(h), d = Math.hypot(x - m.x, y - m.y); if (d <= 2.2) c(d, { id: 'utc' + i, type: 'ut', op: 'chore', i, icon: UT_CH[h.k][0], label: UT_CH[h.k][1], x, y, r: 2.2, area: here }); });
    u.f.forEach((f, i) => { if (f.got) return; const [x, y] = utAt(f), d = Math.hypot(x - m.x, y - m.y); if (d <= 2.2) c(d, { id: 'utf' + i, type: 'ut', op: 'forage', i, icon: G.items[f.id]?.icon || '✨', label: 'เก็บ', x, y, r: 2.2, area: here }); });
    u.s.forEach((s, i) => { if (s.gone) return; const [x, y] = utAt(s), d = Math.hypot(x - m.x, y - m.y); if (d <= 2.4) c(d - .3, { id: 'uts' + i, type: 'ut', op: 'talk', i, icon: u.q?.si === i && u.q.stage === 'ready' ? '🏮' : '💬', label: `คุยกับ${s.name}`, x, y, r: 2.4, area: here }); });
  }
  if (u?.q?.k === 'find' && u.q.stage === 'go' && u.lamp && here === 'temple') { const [x, y] = utAt(u.q), d = Math.hypot(x - m.x, y - m.y); if (d <= 1.9) c(d - .5, { id: 'utq', type: 'ut', op: 'find', icon: u.q.icon, label: 'คุ้ยดูตรงนี้', x, y, r: 1.9, area: here }); }
  if (u?.q?.k === 'tell' && u.q.stage === 'go') { const st = STN(u.q.st); if (st && st.area === here) { const d = Math.hypot(st.x - m.x, st.y - m.y); if (d <= 3.5) c(d, { id: 'utt', type: 'ut', op: 'tell', icon: '💌', label: 'ฝากข้อความวิญญาณ', x: st.x, y: st.y, r: 3.5, area: here }); } }
  if (me?.career === 'monk' && here === 'temple') for (const o of P.values()) if (o.utR && o.id !== myId) { const d = Math.hypot(o.utR[0] - m.x, o.utR[1] - m.y); if (d <= 4) c(d, { id: 'utj' + o.id, type: 'ut', op: 'join', uid: o.id, icon: '🙏', label: 'ร่วมพิธีส่งวิญญาณ', x: o.utR[0], y: o.utR[1], r: 4, area: here }); }
  return best ? { b: best, d: bd } : null;
}
function utTap(n) { if (n.op === 'join') return send({ t: 'ut', op: 'join', id: n.uid }); send({ t: 'ut', op: n.op, i: n.i }); }
// 👻 a spirit speaks: its picture, what it wants, and the way there
const UT_GHOST = ['gshy', 'gchild'];
function utSay(m) {
  const q = me.ut?.q, mine = q && q.name === m.name, st = mine && q.k === 'tell' && q.stage === 'go' && STN(q.st), it = mine && q.k === 'bring' && G.items[q.item], ch = [];
  if (st) ch.push({ label: `📍 พาไป${st.label}`, fn: () => { dialogClose(); FN.utNav({ x: st.x, y: st.y, area: st.area, label: st.label }); } });
  if (mine && q.k === 'find') ch.push({ label: '🏮 ออกตามหา', fn: () => { dialogClose(); toast('ยิ่งใกล้ แถบที่ขอบบนจะยิ่งร้อน', '🏮'); } });
  dialog({ name: m.name, icon: '👻', lines: [m.say, ...(it ? [`อยากได้${it.name} ${it.icon || ''} (ในกระเป๋ามี ${me.inv?.[q.item] || 0})`] : [])], choices: [...ch, { label: '📖 สมุดสุสาน', fn: () => { dialogClose(); openPanel({ kind: 'utbook' }); } }, { label: '👋 ไว้คุยกันใหม่', fn: dialogClose }] });
  Promise.resolve(runArt()).then(() => { const e = $('#dlg .dlgIco'); if (e && SFT.at) e.innerHTML = sftPic(UT_GHOST[(m.name.charCodeAt(2) || 0) % 2], 1); });
}
// 🏮 the send-off: the spirit rides its lantern up through the night. Steer it into the lights; three of them are its memories.
// It always arrives: more light only means more thanks (server/undertaker.js). Rain clouds blow some of the light out
let UTR = null;
function utRite(m) {
  runArt(); closePanel(); let el = UTRITE.el; if (!el) { el = UTRITE.el = document.createElement('div'); el.id = 'utRite'; document.body.appendChild(el); }
  el.innerHTML = `<canvas></canvas><div class="utrH"><b>ส่ง${esc(m.name)}ขึ้นฟ้า${m.rare ? ' ⭐' : ''}</b><u><s></s></u></div><button class="utrX" aria-label="ไว้ทีหลัง">✕</button><div class="utrT"></div>`; el.classList.remove('hidden');
  const cv = el.querySelector('canvas'), R = UTR = { ...m, t0: performance.now(), last: performance.now(), t: 0, x: .5, to: .5, key: 0, L: [], stars: 0, mems: 0, hit: -9, pop: [], done: 0, say: null }; let p = .5, d = 1;
  for (let i = 0; i < m.n; i++) { if (i % 6 === 0) d = Math.random() < .5 ? -1 : 1; p += d * (.05 + Math.random() * .05); if (p < .15 || p > .85) { d = -d; p = Math.max(.15, Math.min(.85, p)); } R.L.push({ at: 1.6 + i * (m.ms / 1000 - 4) / m.n, x: p, k: 's' }); }   // the lights: a winding trail
  [5.2, 10.4, 15.4].forEach((at, i) => R.L.push({ at, x: .2 + Math.random() * .6, k: 'm', i })); for (const at of [4, 7.2, 9.2, 12.2, 14, 16.6]) { const near = R.L.filter(o => o.k !== 'c' && Math.abs(o.at - at) < 1.1).map(o => o.x), c = [.15, .32, .5, .68, .85].sort((a, b) => Math.min(...near.map(n => Math.abs(n - b))) - Math.min(...near.map(n => Math.abs(n - a)))); R.L.push({ at, x: c[Math.random() * 2 | 0], k: 'c', v: (Math.random() - .5) * .05 }); }   // clouds keep off the trail
  const aim = e => { R.to = Math.max(.08, Math.min(.92, (e.clientX - cv.getBoundingClientRect().left) / cv.clientWidth)); }; cv.onpointerdown = e => { e.preventDefault(); R.on = 1; aim(e); }; cv.onpointermove = e => { if (R.on || e.pointerType === 'mouse') aim(e); }; cv.onpointerup = cv.onpointercancel = () => { R.on = 0; };
  const shut = () => { if (UTR === R) UTR = null; el.classList.add('hidden'); removeEventListener('keydown', kd, true); removeEventListener('keyup', kd, true); };
  const kd = e => { const k = e.key, v = /^(ArrowLeft|a|A)$/.test(k) ? -1 : /^(ArrowRight|d|D)$/.test(k) ? 1 : 0; e.stopImmediatePropagation(); if (k !== 'Tab') e.preventDefault(); if (e.type === 'keyup') { if (v === R.key) R.key = 0; return; } if (v) R.key = v; if (k === 'Escape') shut(); }; addEventListener('keydown', kd, true); addEventListener('keyup', kd, true);
  el.querySelector('.utrX').onclick = shut; R.end = () => { shut(); send({ t: 'ut', op: 'rise', stars: R.stars, mem: R.mems }); };
  FX.play('chime'); const say = t => { const e = el.querySelector('.utrT'); e.textContent = t; e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); }; say(TOUCH_UI ? 'ลากนิ้วพาโคมเก็บแสง หลบเมฆฝน' : 'เลื่อนเมาส์หรือกด ← → พาโคมเก็บแสง หลบเมฆฝน');
  const step = n => {
    if (UTR !== R) return; const dt = Math.max(0, Math.min(.05, (n - R.last) / 1000)); R.last = n; R.t += dt; const T = m.ms / 1000, S = R.t;
    if (R.key) R.to = Math.max(.08, Math.min(.92, R.to + R.key * dt * 1.1)); R.x += (R.to - R.x) * Math.min(1, dt * 6);
    for (const o of R.L) { o.y = .7 - (o.at - S) * .3; if (o.v) o.x += o.v * dt; if (o.got || Math.abs(o.y - .7) > .045) continue; const W = cv.clientWidth, H = cv.clientHeight, r = Math.min(W * .5, H * .4), dx = Math.abs(o.x - R.x) * W; if (dx > r * (o.k === 'c' ? .3 : o.k === 'm' ? .36 : .27)) continue;
      o.got = n; if (o.k === 's') { R.stars++; if (R.stars % 3 === 0) FX.play('ding'); } else if (o.k === 'm') { const t = m.mem?.[R.mems]; R.mems++; FX.play('levelup'); if (t) say(t); } else if (S - R.hit > 1) { R.hit = S; R.stars = Math.max(0, R.stars - 2); R.pop.push({ t: n, s: 'ฝนโดนโคม!' }); FX.play('splash'); if (navigator.vibrate) navigator.vibrate(40); } }
    if (S > T - 1.2 && !R.done) { R.done = 1; say(m.bye || ''); FX.play('levelup'); } if (S > T + 2.4) return R.end();
    utrDraw(cv, R, n, S / T); el.querySelector('.utrH s').style.transform = `scaleX(${(Math.min(1, R.stars / m.n) * .7 + R.mems * .1).toFixed(3)})`; requestAnimationFrame(step);
  }; requestAnimationFrame(step);
}
function utrDraw(cv, R, n, k) {
  const W = cv.clientWidth, H = cv.clientHeight, d = Math.min(TOUCH_UI ? 1.5 : 2, devicePixelRatio || 1); if (cv.width !== Math.round(W * d) || cv.height !== Math.round(H * d)) { cv.width = Math.round(W * d); cv.height = Math.round(H * d); } const g = cv.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0);
  const u = Math.min(W * .5, H * .4), sky = g.createLinearGradient(0, 0, 0, H), up = Math.min(1, k * 1.1); sky.addColorStop(0, runMix('#1a2350', '#0f1233', up)); sky.addColorStop(.7, runMix('#4a4f88', '#2c2f68', up)); sky.addColorStop(1, runMix('#8b6f9a', '#4d4a86', up)); g.fillStyle = sky; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 60; i++) { const x = (i * 97.3) % 1000 / 1000 * W, y = ((i * 53.7) % 1000 / 1000 * H + R.t * (14 + i % 3 * 12)) % H; g.globalAlpha = .35 + .4 * Math.abs(Math.sin(n / 700 + i)); g.fillStyle = '#fff3d0'; g.fillRect(x, y, 1 + i % 3, 1 + i % 3); } g.globalAlpha = 1;
  const mx = W * .17, my = H * (-.16 + k * .58); g.fillStyle = '#fff1c4'; g.beginPath(); g.arc(mx, my, u * .17, 0, 7); g.fill(); g.globalAlpha = .16; g.beginPath(); g.arc(mx, my, u * .27, 0, 7); g.fill(); g.globalAlpha = 1;
  const down = R.t * H * .16; if (down < H * .6) { const y = H + down; g.fillStyle = '#1b2436'; g.fillRect(0, y - H * .07, W, H); const gd = (nm, x, w) => { const im = CEM(nm); if (im) g.drawImage(im, x - w / 2, y - H * .05 - w * im.naturalHeight / im.naturalWidth, w, w * im.naturalHeight / im.naturalWidth); }; g.globalAlpha = .85; for (let x = 0; x < W + u * .5; x += u * .52) gd('fence', x, u * .54); gd('chedi', W * .2, u * .42); gd('chedi', W * .82, u * .34); gd('chedi', W * .62, u * .24); g.globalAlpha = 1; }
  const glow = (x, y, r, c) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, c); q.addColorStop(1, 'rgba(255,200,90,0)'); g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }, lamp = (x, y, w) => { const im = CEM('skylamp'); if (im) g.drawImage(im, x - w / 2, y - w * .58, w, w * im.naturalHeight / im.naturalWidth); };
  for (let i = 0; i < 7; i++) { const x = ((i * 37 + 13) % 100) / 100 * W + Math.sin(n / 1300 + i) * 8, y = H * 1.2 - ((R.t * (9 + i * 3) + i * 41) % 140) / 100 * H, w = u * (.09 + i % 3 * .03); g.globalAlpha = .45; glow(x, y, w * 1.4, 'rgba(255,190,90,.5)'); lamp(x, y, w); } g.globalAlpha = 1;   // other lanterns, far off
  const px = R.x * W, py = H * .7;
  for (const o of R.L) {
    if (o.y === undefined || o.y < -.15 || o.y > 1.2) continue; const x = o.x * W, y = o.y * H;
    if (o.got && o.k !== 'c') { const q = (n - o.got) / 350; if (q < 1) { g.globalAlpha = 1 - q; glow(x + (px - x) * q, y + (py - y) * q, u * (o.k === 'm' ? .3 : .13) * (1 + q), 'rgba(255,240,170,.9)'); g.globalAlpha = 1; } continue; }
    if (o.k === 's') { glow(x, y, u * .11, 'rgba(255,224,130,.75)'); g.fillStyle = '#fff6d0'; const s = u * .035 * (1 + .25 * Math.sin(n / 160 + o.at * 5)); g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = i % 2 ? s * .45 : s * 1.5; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.fill(); }
    else if (o.k === 'm') { const b = Math.sin(n / 300) * u * .015; glow(x, y + b, u * .3, 'rgba(190,220,255,.8)'); const im = CEM('n_spiritpearl'), w = u * .19; if (im) g.drawImage(im, x - w / 2, y + b - w / 2, w, w); }
    else { g.fillStyle = '#3c4468'; g.strokeStyle = '#8fa8d8'; for (const [a, b, r] of [[-.13, .02, .085], [0, -.03, .12], [.14, .02, .08], [.02, .04, .1]]) { g.beginPath(); g.arc(x + a * u, y + b * u, r * u, 0, 7); g.fill(); } g.lineWidth = 2; g.globalAlpha = .7; for (let i = 0; i < 5; i++) { const q = (n / 500 + i * .23) % 1, X = x + (i - 2) * u * .06; g.beginPath(); g.moveTo(X, y + u * (.1 + q * .16)); g.lineTo(X - 2, y + u * (.13 + q * .16)); g.stroke(); } g.globalAlpha = 1; }
  }
  // the spirit on its lantern: the more light it has, the brighter
  const li = Math.min(1, R.stars / R.n), wet = R.t - R.hit < .9, sw = Math.sin(n / 420) * .05 + (R.to - R.x) * .5 + (wet ? Math.sin(n / 40) * .08 : 0), fly = R.done ? Math.max(0, R.t - R.ms / 1000 + 1.2) : 0, Y = py - fly * fly * H * .035; g.globalAlpha = R.done ? Math.max(0, 1 - fly / 3.8) : 1;
  glow(px, Y, u * (.36 + li * .4), wet ? 'rgba(140,160,220,.4)' : `rgba(255,205,110,${.5 + li * .4})`); g.save(); g.translate(px, Y); g.rotate(sw); lamp(0, 0, u * .3); if (SFT.at) sftDraw(g, UT_GHOST[(R.name.charCodeAt(2) || 0) % 2], 0, u * .46 + Math.sin(n / 300) * u * .012, u * .24); g.restore(); g.globalAlpha = 1;
  R.pop = R.pop.filter(p => n - p.t < 900); g.textAlign = 'center'; for (const p of R.pop) { const q = (n - p.t) / 900; g.globalAlpha = 1 - q; g.font = '900 22px Kodchasan,sans-serif'; g.lineWidth = 5; g.strokeStyle = '#1a2350'; g.fillStyle = '#cfe0ff'; g.strokeText(p.s, px, Y - u * .3 - q * 30); g.fillText(p.s, px, Y - u * .3 - q * 30); } g.globalAlpha = 1;
}
// 🔥 looking for a lost thing: cold … hot, at the top edge while the lantern is lit
const utHeat = () => { const u = utMe(), q = u?.q, p = P.get(myId); if (!q || q.k !== 'find' || q.stage !== 'go' || !u.lamp || !p) return null; const [x, y] = utAt(q); return Math.max(0, Math.min(1, 1 - (Math.hypot(p.x - x, p.y - y) - 1) / 13)); };
function utBye(m) { UTBYE.push({ x: m.x, y: m.y, say: m.say, at: Date.now() }); FX.play('levelup'); }
// HUD: 🏮 lantern switch (night) + 📖 notebook, while you are an undertaker at the temple
function utHud() {
  let el = $('#utHud'); const u = utMe(), p = P.get(myId), here = p && areaOf(p.x, p.y)?.id, show = u && here === 'temple' && !panel && !obOn?.();
  if (u && !!u.night !== utNightNow() && Date.now() - (utHud.at || 0) > 5000) { utHud.at = Date.now(); send({ t: 'ut', op: 'view' }); }
  if (!show) { if (el) el.classList.add('hidden'); return; }
  if (!el) { el = document.createElement('div'); el.id = 'utHud'; document.body.appendChild(el);
    el.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; FX.play('click'); if (b.dataset.k === 'lamp') send({ t: 'ut', op: 'lamp' }); else openPanel({ kind: 'utbook' }); }); }
  const html = `${u.night ? `<button data-k="lamp" class="${u.lamp ? 'on' : ''}"><img src="assets/cem/${u.lamp ? 'lamp_on' : 'lamp_off'}.webp?v=${CEM_V}" alt=""><small>${u.lamp ? 'ดับ' : 'จุด'}ตะเกียง</small></button>` : ''}<button data-k="book">📖<small>สมุดสุสาน</small></button>`;
  if (el.dataset.h !== html) { el.dataset.h = html; el.innerHTML = html; }
  const h = utHeat(); let b = $('#utHeat'); if (h !== null && !b) { b = document.createElement('div'); b.id = 'utHeat'; b.innerHTML = '<b></b><u><s></s></u>'; el.appendChild(b); }
  if (b) { b.classList.toggle('hidden', h === null); if (h !== null) { b.firstChild.textContent = `${u.q.icon} ${h > .92 ? 'อยู่ตรงนี้แหละ!' : h > .75 ? 'ร้อนมาก' : h > .5 ? 'อุ่นขึ้นแล้ว' : h > .25 ? 'ยังเย็นอยู่' : 'เย็นเฉียบ'}`; b.querySelector('s').style.transform = `scaleX(${h.toFixed(2)})`; } }
  el.classList.remove('hidden');
}
setInterval(() => { try { if (G && me) utHud(); } catch (e) { } }, 500);
FN.utTab = m => { UTN.tab = m.i; refreshPanel(); };
FN.utNav = m => { closePanel(); guide = { x: m.x, y: m.y, area: m.area || 'temple', label: m.label, mis: 1 }; autoNav = false; paintNav(); toast(`นำทางไป ${m.label} — เดินตามลูกศร`, '📍', false); };
function utPanel() {
  const u = utMe(); if (!u) return `<h2>📖 สมุดบันทึกสุสาน</h2><div class="sub">สำหรับอาชีพสัปเหร่อ · สมัครได้ที่หน้าประตูวัด</div>${B('พาไปหาลุงสัป', { fn: 'guide', key: 'staff_undertaker' }, 'primary')}`;
  const cem = f => `<img src="assets/cem/${f}.webp" alt="" draggable="false">`, PIC = { weed: 'weeds', fence: 'fence_broken', flower: 'marigold', leaf: 'leaves' };
  let body = '';
  if (UTN.tab === 0) {
    const ch = u.night ? `<div class="rwL">${cem('lamp_on')}<b>คืนนี้วิญญาณออกมาแล้ว</b><p>จุดตะเกียงวิญญาณที่ขวาจอ จะเห็นของกลางคืนและดวงวิญญาณ</p></div>`
      : `<div class="rwG">${u.ch.map(h => { const [x, y] = utAt(h); return `<div class="rwC${h.done ? ' ok' : ''}"><span>${cem(PIC[h.k] || 'weeds')}</span><b>${UT_CH[h.k][1]}</b>${h.done ? '<small>เสร็จแล้ว</small>' : B('นำทาง', { fn: 'utNav', x, y, label: UT_CH[h.k][1] })}</div>`; }).join('')}</div>`;
    body = `<div class="rwM"><span><b>ความสงบของสุสาน</b><em>${u.peace}/100</em></span><i><s style="width:${u.peace}%"></s></i><small>ยิ่งสงบ ยิ่งเจอของกลางคืนและวิญญาณหายากบ่อย</small></div>
      <div class="secT">${u.night ? 'คืนนี้' : 'งานวันนี้ ทำแล้วได้เงินและความสงบ'}</div>${ch}<div class="sub">ส่งวิญญาณขึ้นฟ้าแล้ว ${u.n} ดวง</div>`;
  } else if (UTN.tab === 1) {
    const q = u.q;
    if (!q) body = `<div class="rwL">${cem('wisp')}<b>ยังไม่มีคำขอ</b><p>${u.night ? 'จุดตะเกียง แล้วเดินไปคุยกับดวงวิญญาณในลานสุสาน' : 'ดวงวิญญาณออกมาตอนกลางคืน 18:00–05:00'}</p></div>`;
    else { const sp = u.s[q.si], spAt = sp && utAt(sp), st = q.st && STN(q.st), rd = q.stage === 'ready', hv = me.inv?.[q.item] || 0;
      const step = rd ? [cem('skylamp'), 'พร้อมแล้ว', 'กลับไปหาวิญญาณ จุดโคมส่งขึ้นฟ้า'] : q.k === 'find' ? [q.icon, `หา${esc(q.thing)}`, 'จุดตะเกียงแล้วเดินหาในลานสุสาน แถบยิ่งร้อนยิ่งใกล้'] : q.k === 'bring' ? [itemIco(q.item), `หา${esc(G.items[q.item]?.name || q.item)}มาให้`, hv ? `มีแล้ว ${hv} ชิ้น เอาไปให้ได้เลย` : 'ยังไม่มีในกระเป๋า'] : ['💌', `ไปส่งข้อความที่${esc(st?.label || '')}`, 'เดินไปถึงแล้วกดปุ่มใหญ่'];
      body = `<div class="rwSp">${cem('wisp')}<p><b>${esc(q.name)}</b>"${esc(q.ask)}"</p></div><div class="rwJ"><span>${step[0]}</span><p><b>${step[1]}</b>${step[2]}</p></div>
        ${q.stage === 'go' && q.k === 'tell' && st ? B(`นำทางไป${st.label}`, { fn: 'utNav', x: st.x, y: st.y, area: st.area, label: st.label }, 'primary big') : spAt ? B(`นำทางไปหา${q.name}`, { fn: 'utNav', x: spAt[0], y: spAt[1], label: q.name }, 'primary big') : ''}<div class="sub">${q.monk ? `${esc(q.monk)} ร่วมพิธี รางวัล ×1.5` : 'ชวนพระมายืนใกล้ๆ ตอนทำพิธี รางวัล ×1.5'}</div>`; }
  } else {
    const row = (id, need) => { const it = G.items[id], ok = Object.entries(need).every(([k, n]) => (me.inv?.[k] || 0) >= n);
      return `<div class="rwC wide"><span>${cem(id)}</span><b>${esc(it?.name || id)}</b><small>${esc(it?.desc || '')}</small><div class="rwNd">${Object.entries(need).map(([k, n]) => { const h = me.inv?.[k] || 0; return `<span class="${h >= n ? 'ok' : ''}">${cem(k)}<small>${esc(G.items[k]?.name || k)}</small><b>${h}/${n}</b></span>`; }).join('')}</div>${B(ok ? 'ทำ' : 'ของยังไม่ครบ', { t: 'ut', op: 'craft', id }, 'good', !ok)}<small>มีอยู่ ${me.inv?.[id] || 0}</small></div>`; };
    body = `<div class="rwG">${row('c_saisin', { n_jasmine: 2, n_firefly: 1 })}${row('c_lamp', { n_moonshroom: 2, n_moonstone: 1 })}</div><div class="sub">ของพวกนี้เก็บได้ตอนกลางคืน ใช้เองหรือขายให้ผู้เล่นคนอื่นก็ได้</div>`;
  }
  return `<h2>📖 สมุดบันทึกสุสาน</h2>${rwTabs([['ความสงบ', `${u.peace}/100`], ['วิญญาณ', u.q ? '1 เรื่อง' : ''], ['เครื่องราง', '']], UTN.tab, i => `data-m="${svJ({ fn: 'utTab', i })}"`)}${body}`;
}
