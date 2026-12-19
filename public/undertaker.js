// ---- ⚱️ undertaker: cemetery deco (everyone), chores by day, spirit lantern at night (forage + chibi spirits),
// the lantern rite mini-game, the cemetery notebook (3 tabs), monk co-op button, pet radar. Rules: server/undertaker.js
const SPIRIT_IMG = (() => { let im; return () => { if (!im) { im = new Image(); im.src = 'assets/spirit.webp?v=1'; } return im.complete && im.naturalWidth ? im : null; }; })();
const CEM_V = 1, CEM_I = {}, CEM = n => { let im = CEM_I[n]; if (!im) { im = CEM_I[n] = new Image(); im.src = `assets/cem/${n}.webp?v=${CEM_V}`; } return im.complete && im.naturalWidth ? im : null; };
const CEM_CH = { weed: 'weeds', fence: 'fence_broken', flower: 'marigold', leaf: 'leaves' };
const cemDraw = (n, cx, bottom, w) => { const im = CEM(n); if (!im) return false; const h = w * im.naturalHeight / im.naturalWidth; ctx.drawImage(im, cx - w / 2, bottom - h, w, h); return true; };
const UTN = { tab: 0 }, UTBYE = [], UTRITE = { el: null, t0: 0, si: -1 }, UT_CH = { weed: ['🌿', 'ถอนหญ้า'], fence: ['🪵', 'ซ่อมรั้ว'], flower: ['🌼', 'เปลี่ยนดอกไม้'], leaf: ['🍂', 'กวาดใบไม้'] };
const utMe = () => me?.career === 'undertaker' ? me.ut : null;
const utAt = q => [me.ut.c[0] + q.x, me.ut.c[1] + q.y];
const utCorner = () => { const s = STN('cemetery'); return s ? [s.x - 8, s.y - 24.5] : null; };
const utNightNow = () => { const h = hourNow(); return h >= 18 || h < 5; };
function utEnts(A, ents, vis) {
  if (A.id !== 'temple') return;
  for (const st of G.stations) if (st.type === 'cemst' && vis(st.cx, st.cy, 3)) ents.push([st.cy + .45, 14, { fx: 'ut', k: 'chedi', x: st.cx, y: st.cy }]);
  const C = utCorner(); if (C) for (const y of [C[1] + 4.3, C[1] + 25.6]) for (const [a, b] of [[1.2, 7], [9, 14.8]]) if (vis(C[0] + 8, y, 9)) ents.push([y, 14, { fx: 'ut', k: 'fence', x0: C[0] + a, x1: C[0] + b, y }]);
  const u = utMe(); if (!u) return;
  u.ch.forEach(h => { if (h.done) return; const [x, y] = utAt(h); if (vis(x, y, 2)) ents.push([y + .2, 14, { fx: 'ut', k: 'chore', x, y, c: h.k }]); });
  u.f.forEach(f => { if (f.got) return; const [x, y] = utAt(f); if (vis(x, y, 2)) ents.push([y + .1, 14, { fx: 'ut', k: 'forage', x, y, id: f.id }]); });
  u.s.forEach((s, i) => { if (s.gone) return; const [x, y] = utAt(s); if (vis(x, y, 3)) ents.push([y + .3, 14, { fx: 'ut', k: 'spirit', x, y, i, rare: s.rare, name: s.name }]); });
}
function drawUtEnt(e, X, Y, t) {
  const px = x => x * TS + X, py = y => y * TS + Y, T = TS;
  ctx.save();
  if (e.k === 'chedi' && cemDraw('chedi', px(e.x), py(e.y + .5), T * 1.15)) { }
  else if (e.k === 'chedi') {   // (until the picture loads) a little white ash chedi drawn by code
    const x = px(e.x), y = py(e.y + .45);
    ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.ellipse(x, y, T * .42, T * .12, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#e9e4da'; ctx.strokeStyle = '#6b6258'; ctx.lineWidth = 1.5;
    ctx.fillRect(x - T * .38, y - T * .3, T * .76, T * .3); ctx.strokeRect(x - T * .38, y - T * .3, T * .76, T * .3);
    ctx.fillStyle = '#f4f0e8'; ctx.beginPath(); ctx.moveTo(x - T * .28, y - T * .3); ctx.quadraticCurveTo(x - T * .3, y - T * .85, x, y - T * .95); ctx.quadraticCurveTo(x + T * .3, y - T * .85, x + T * .28, y - T * .3); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#d9a63a'; ctx.strokeStyle = '#7a5418'; ctx.beginPath(); ctx.moveTo(x - T * .07, y - T * .93); ctx.lineTo(x, y - T * 1.45); ctx.lineTo(x + T * .07, y - T * .93); ctx.closePath(); ctx.fill(); ctx.stroke();
    for (const dx of [-.22, 0, .22]) { ctx.fillStyle = '#f08a1c'; ctx.beginPath(); ctx.arc(x + dx * T, y + T * .05, T * .075, 0, 7); ctx.fill(); ctx.fillStyle = '#ffc04a'; ctx.beginPath(); ctx.arc(x + dx * T, y + T * .04, T * .035, 0, 7); ctx.fill(); }
  } else if (e.k === 'fence' && CEM('fence')) {   // the picket fence picture, repeated along the run
    const im = CEM('fence'), w = T * 2, h = w * im.naturalHeight / im.naturalWidth, n = Math.max(1, Math.round((e.x1 - e.x0) / 2));
    for (let i = 0; i < n; i++) { const x0 = px(e.x0) + (px(e.x1) - px(e.x0)) * i / n; ctx.drawImage(im, x0, py(e.y) - h, (px(e.x1) - px(e.x0)) / n, h); }
  } else if (e.k === 'fence') {   // a low wooden picket fence
    const y = py(e.y); ctx.fillStyle = '#9a6a3c'; ctx.strokeStyle = '#4e3218'; ctx.lineWidth = 1;
    ctx.fillRect(px(e.x0), y - T * .32, px(e.x1) - px(e.x0), T * .07); ctx.fillRect(px(e.x0), y - T * .15, px(e.x1) - px(e.x0), T * .07);
    for (let x = e.x0; x <= e.x1 + .01; x += .5) { ctx.fillRect(px(x) - T * .05, y - T * .45, T * .1, T * .45); ctx.strokeRect(px(x) - T * .05, y - T * .45, T * .1, T * .45); }
  } else if (e.k === 'chore') {   // something to tidy: a bobbing icon over a soft ring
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
  if (u?.q?.k === 'tell' && u.q.stage === 'go') { const st = STN(u.q.st); if (st && st.area === here) { const d = Math.hypot(st.x - m.x, st.y - m.y); if (d <= 3.5) c(d, { id: 'utt', type: 'ut', op: 'tell', icon: '💌', label: 'ฝากข้อความวิญญาณ', x: st.x, y: st.y, r: 3.5, area: here }); } }
  if (me?.career === 'monk' && here === 'temple') for (const o of P.values()) if (o.utR && o.id !== myId) { const d = Math.hypot(o.utR[0] - m.x, o.utR[1] - m.y); if (d <= 4) c(d, { id: 'utj' + o.id, type: 'ut', op: 'join', uid: o.id, icon: '🙏', label: 'ร่วมพิธีส่งวิญญาณ', x: o.utR[0], y: o.utR[1], r: 4, area: here }); }
  return best ? { b: best, d: bd } : null;
}
function utTap(n) { if (n.op === 'join') return send({ t: 'ut', op: 'join', id: n.uid }); send({ t: 'ut', op: n.op, i: n.i }); }
// 🏮 the lantern rite: hold the lantern button, let go when the bar is in the gold zone
function utRite(m) {
  let el = UTRITE.el; if (!el) { el = UTRITE.el = document.createElement('div'); el.id = 'utRite'; document.body.appendChild(el); }
  el.innerHTML = `<div class="utrBox"><b>🏮 จุดโคมส่งวิญญาณ${m.rare ? ' ⭐' : ''}</b><small>แตะค้างที่โคม ปล่อยเมื่อแถบอยู่ในโซนสีทอง · ส่ง${esc(m.name)}ขึ้นฟ้า</small>
    <div class="utrBar"><i class="gold"></i><i class="fill"></i></div><button class="utrBtn">🏮</button><button class="mini utrX">ไว้ทีหลัง</button></div>`;
  el.classList.remove('hidden');
  const fill = el.querySelector('.fill'), btn = el.querySelector('.utrBtn'); let t0 = 0, raf = 0;
  const pw = () => (performance.now() - t0) / 2300;
  const tick = () => { const p = Math.min(1.1, pw()); fill.style.width = `${Math.min(100, p * 100)}%`; fill.classList.toggle('hot', p > .95); raf = requestAnimationFrame(tick); };
  btn.onpointerdown = e => { e.preventDefault(); t0 = performance.now(); FX.play('click'); tick(); };
  btn.onpointerup = btn.onpointerleave = () => { if (!t0) return; cancelAnimationFrame(raf); const p = pw(); t0 = 0; fill.style.width = '0'; if (p < .05) return;
    if (p >= .78 && p <= .95) el.classList.add('hidden'); send({ t: 'ut', op: 'release', p: Math.round(p * 1000) / 1000 }); };
  el.querySelector('.utrX').onclick = () => el.classList.add('hidden');
}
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
  el.classList.remove('hidden');
}
setInterval(() => { try { if (G && me) utHud(); } catch (e) { } }, 500);
FN.utTab = m => { UTN.tab = m.i; refreshPanel(); };
FN.utNav = m => { closePanel(); guide = { x: m.x, y: m.y, area: m.area || 'temple', label: m.label, mis: 1 }; autoNav = false; paintNav(); toast(`นำทางไป ${m.label} — เดินตามลูกศร`, '📍', false); };
function utPanel() {
  const u = utMe(); if (!u) return `<h2>📖 สมุดบันทึกสุสาน</h2><div class="sub">สำหรับอาชีพสัปเหร่อ · สมัครได้ที่หน้าประตูวัด</div>`;
  const tabs = ['🕯️ ความสงบ', '👻 คำขอวิญญาณ', '🧿 เครื่องราง'].map((l, i) => B(l, { fn: 'utTab', i }, `mini${UTN.tab === i ? ' on' : ''}`)).join('');
  let body = '';
  if (UTN.tab === 0) {
    const ch = u.night ? '<div class="sub">🌙 กลางคืน: จุดตะเกียงวิญญาณ (🏮 ขวาจอ) เพื่อเห็นของกลางคืนและดวงวิญญาณ</div>'
      : u.ch.map(h => { const [x, y] = utAt(h); return itemRowRaw(h.done ? '✅' : UT_CH[h.k][0], UT_CH[h.k][1], h.done ? 'เสร็จแล้ว' : 'ความสงบ +6 · เงิน · EXP', h.done ? '' : B('📍 นำทาง', { fn: 'utNav', x, y, label: UT_CH[h.k][1] }, 'mini')); }).join('');
    body = `<div class="utPeace"><b>🕊️ ความสงบของสุสาน ${u.peace}/100</b><div class="utBar"><i style="width:${u.peace}%"></i></div><small>ยิ่งสงบ ยิ่งเจอของกลางคืนเยอะ และเจอดวงวิญญาณหายาก ⭐ บ่อยขึ้น · ลดลงวันละนิดถ้าไม่ดูแล</small></div>
      <h3>${u.night ? '🌙 คืนนี้' : '☀️ งานดูแลสุสานวันนี้'}</h3><div class="list">${ch}</div><div class="sub">👻 ส่งวิญญาณขึ้นฟ้าแล้ว ${u.n} ดวง</div>`;
  } else if (UTN.tab === 1) {
    const q = u.q;
    if (!q) body = `<div class="jobbox">ยังไม่มีคำขอ · ${u.night ? 'เดินไปคุยกับดวงวิญญาณในลานสุสาน (จุดตะเกียงก่อน)' : 'ดวงวิญญาณออกมาตอนกลางคืน 18:00–05:00'}</div>`;
    else { const sp = u.s[q.si], spAt = sp && utAt(sp), st = q.st && STN(q.st);
      const step = q.stage === 'ready' ? '🏮 พร้อมแล้ว! กลับไปคุยกับวิญญาณเพื่อจุดโคมส่งขึ้นฟ้า' : q.k === 'bring' ? `🎁 หา${esc(G.items[q.item]?.name || q.item)} ${G.items[q.item]?.icon || ''} มาให้ (มี ${me.inv?.[q.item] || 0})` : `💌 ไปส่งข้อความที่${esc(st?.label || '')}`;
      body = `<div class="jobbox">👻 <b>${esc(q.name)}</b><br>"${esc(q.ask)}"</div><div class="sub">${step}${q.monk ? ` · 🙏 ${esc(q.monk)} ร่วมพิธี (×1.5)` : ' · ชวนพระมายืนใกล้ๆ ตอนทำพิธี รางวัล ×1.5'}</div>
        ${q.stage === 'go' && q.k === 'tell' && st ? B(`📍 นำทางไป${st.label}`, { fn: 'utNav', x: st.x, y: st.y, area: st.area, label: st.label }, 'primary') : spAt ? B(`📍 นำทางไปหา${q.name}`, { fn: 'utNav', x: spAt[0], y: spAt[1], label: q.name }, 'primary') : ''}`; }
  } else {
    const row = (id, need) => { const it = G.items[id], ok = Object.entries(need).every(([k, n]) => (me.inv?.[k] || 0) >= n);
      return itemRowRaw(it?.icon || '🧿', it?.name || id, `${esc(it?.desc || '')}<br>ใช้: ${Object.entries(need).map(([k, n]) => `${G.items[k]?.icon || ''}${G.items[k]?.name || k} ${me.inv?.[k] || 0}/${n}`).join(' · ')}<br>มีอยู่ ${me.inv?.[id] || 0}`, B('ทำ', { t: 'ut', op: 'craft', id }, 'good', !ok)); };
    body = `<div class="sub">ทำจากของที่เก็บได้ตอนกลางคืน · ใช้เองหรือขาย/แลกให้ผู้เล่นอาชีพอื่นได้</div><div class="list">${row('c_saisin', { n_jasmine: 2, n_firefly: 1 })}${row('c_lamp', { n_moonshroom: 2, n_moonstone: 1 })}</div>`;
  }
  return `<h2>📖 สมุดบันทึกสุสาน</h2><div class="detTabs utTabs">${tabs}</div>${body}`;
}
