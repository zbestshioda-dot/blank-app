'use strict';
/* 🎭 the walking and talking of missions as the player sees it (rules: server/misplay.js): the talk window with a mood, warm and cold with footprints, what happens to whoever walks along, fragile / hot / secret cargo and the watchers' sight. (part of game.js) */
const MPL = { t: 0, heat: 0, beat: 0, ev: '', eye: {} }, MP_EMO = { sad: '💧', mad: '💢', shy: '😰', fun: '🎵', sly: '🤫' }, MP_WARM = ['เย็นเฉียบ', 'เริ่มอุ่น', 'อุ่นแล้ว', 'ร้อน!', 'ร้อนจี๋!'];
const mpLive = k => { const c = me?.mis?.cur; return c?.k === k ? misLive?.k === k ? misLive : c : null; };
// ---- 💬 the talk window: portrait + trust, what you see, four ways to speak, then the question
function misAsk(m) {
  MISNPC = misPerson(m.who, 0, 0); const md = m.md, send1 = (op, i) => { FX.play('click'); send({ t: 'mission', op, i }); };
  if (!md) return dialog({ name: m.who.name, npc: 'misnpc', lines: [m.q], choices: m.ans.map((a, i) => ({ label: a, fn: () => { dialogClose(); send1('answer', i); } })) });
  const old = $('#miniG'), was = old?.classList.contains('mpT'); if (old && !was) return; closePanel(); const el = old || document.createElement('div'), n = MISNPC;
  if (!was) { el.id = 'miniG'; el.className = 'miniG mpT mgNew'; el._mi = me?.mis ? me.mis.t0 + ':' + me.mis.i : ''; setTimeout(() => el.classList.remove('mgNew'), 400); document.body.appendChild(el); for (const k of ['pointerdown', 'pointerup', 'click', 'touchstart']) el.addEventListener(k, e => e.stopPropagation()); FX.play('greet', 'ask'); }
  else FX.play(md.d >= 20 ? 'ding' : md.d > 0 ? 'pop' : 'fail');
  const L = md.act || m.ans, face = md.act ? md.e : md.v >= 60 ? 'fun' : md.v < 30 ? 'mad' : '';
  el.innerHTML = `<button class="mgX" aria-label="ปิด">✕</button><div class="mpTop"><canvas width="168" height="168"></canvas><div><b class="mpN">${esc(m.who.name)}</b><small>ความไว้ใจ</small><i class="mpBar"><b style="width:${was ? el._v : md.v}%"></b></i>${md.say ? `<em class="${md.d >= 20 ? 'up' : md.d > 0 ? '' : 'dn'}">${esc(tr(md.say))}</em>` : ''}</div></div>
    <p class="mpQ${md.act ? ' see' : ''}">${esc(tr(md.act ? md.cue : m.q))}</p>${md.act ? '<small class="mpH">ดูท่าทางแล้วเลือกวิธีพูด</small>' : ''}<div class="mgOpts mpA${md.act ? ' four' : ''}">${L.map((s, i) => `<button data-i="${i}">${esc(tr(s))}</button>`).join('')}</div>`;
  el._v = md.v; setTimeout(() => { const b = el.querySelector('.mpBar b'); if (b) { b.style.width = md.v + '%'; b.className = md.v >= 60 ? 'hi' : md.v < 30 ? 'lo' : ''; } }, 60);
  const go = i => { if (el._go) return; el._go = 1; if (md.act) send1('feel', i); else { el.remove(); send1('answer', i); } }, bye = () => { el.remove(); send({ t: 'mission', op: 'unask' }); }; el._go = 0;
  el.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.classList.contains('mgX')) return bye(); go(+b.dataset.i); };
  el._key = (k, up) => { if (up) return 1; if (k === 'Escape') { bye(); return 1; } const b = /^[123]$/.test(k) && el.querySelectorAll('.mgOpts button')[k - 1]; if (!b) return 0; b.click(); return 1; };
  const c = el.querySelector('canvas'), x = c.getContext('2d');
  whenChars(() => { const step = () => { if (!c.isConnected) return; const T = performance.now(), sh = face === 'shy' ? Math.sin(T / 28) * 1.6 : face === 'mad' ? Math.sin(T / 45) * 1.2 : 0, dy = face === 'fun' ? Math.abs(Math.sin(T / 240)) * -5 : face === 'sad' ? 4 : 0; x.setTransform(2, 0, 0, 2, 0, 0); x.clearRect(0, 0, 84, 84); drawCharTo(x, n, 40 + sh, 142 + dy, 140 / CH_REF, 'front', 0); if (face) jmIco(x, MP_EMO[face], 68, 18 + Math.sin(T / 300) * 3, 25); requestAnimationFrame(step); }; step(); });
}
// ---- what is drawn in town
const mpF = a => Math.round((a + Math.PI) / (Math.PI / 4)) % 8;
function mpEnts(ents, vis, c, s) {
  const near = (x, y, r) => Math.hypot(s.rx - x, s.ry - y) < r;
  if (c.k === 'find') {
    if (c.ft?.length) ents.push([-1e8, 7, { k: 'mpft', L: c.ft, x: c.x, y: c.y }]); if (MPL.heat > 0) ents.push([-9e7, 7, { k: 'mpwarm', x: s.rx, y: s.ry }]);
    for (const [x, y, off] of [[c.x, c.y, 0], ...(c.fk || [])]) if (!off && near(x, y, 4.5)) ents.push([y + .2, 7, { k: 'mpglint', x, y }]);
  }
  if (c.k === 'deliver' && c.cg) {
    ents.push([1e9, 7, { k: 'mpcg', x: s.rx, y: s.ry, cg: c.cg }]);
    (c.cg.eyes || []).forEach((e, i) => { if (!vis(e.x, e.y, 6)) return; const a = e.b + Math.sin((Date.now() + clockOff) / 1500 + e.h) * e.s, id = me.mis.t0 + ':' + me.mis.i + ':' + i; if (MPL.eye.k !== me.mis.t0 + ':' + me.mis.i) MPL.eye = { k: me.mis.t0 + ':' + me.mis.i }; const n = MPL.eye[id] ||= { ...misPerson({ g: i % 2 ? 'f' : 'm', lk: { hair: 'black', shirt: ['white', 'green', 'blue'][i % 3], pants: 'black' }, name: tr('คนช่างสังเกต') }, e.x, e.y), id: 'mpeye' + i }; n.f = mpF(a); ents.push([e.y + .3, 4, n]); ents.push([-1e8, 7, { k: 'mpeye', x: e.x, y: e.y, a, r: e.r, w: e.a }]); });
  }
  if (c.k === 'escort') { const L = mpLive('escort'); if (L?.ev) ents.push([1e9, 7, { k: 'mpev', x: MISNPC?.rx ?? L.fx, y: MISNPC?.ry ?? L.fy, ev: L.ev }]); }
}
const mpPlate = (px, py, s, col = '#fff6df') => { ctx.font = `700 ${Math.round(TS * .27)}px ${WG_F}`; const w = ctx.measureText(s).width + TS * .4, h = TS * .48; ctx.fillStyle = col; ctx.strokeStyle = '#3b2410'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.roundRect(px - w / 2, py - h / 2, w, h, h * .4); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#3b2410'; ctx.fillText(s, px, py + 1); return w; };
const mpMeter = (px, py, w, u, col) => { ctx.fillStyle = '#2a1a10e0'; ctx.beginPath(); ctx.roundRect(px - w / 2 - 2, py - 2, w + 4, TS * .16 + 4, 6); ctx.fill(); ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(px - w / 2, py, Math.max(3, w * clamp(u, 0, 1)), TS * .16, 4); ctx.fill(); };
function drawMisPlay(e, X, Y, t) {   // (inside drawMisThing: saved, centred)
  const px = e.x * TS + X, py = e.y * TS + Y;
  if (e.k === 'mpft') { const s = P.get(myId); e.L.forEach(([x, y], i) => { const d = Math.hypot(s.rx - x, s.ry - y); if (d > 6) return; const [a, b] = e.L[i + 1] || [e.x, e.y], q = Math.atan2(b - y, a - x); ctx.globalAlpha = Math.min(.62, (6 - d) / 4); ctx.fillStyle = '#3f2614'; for (const k of [-1, 1]) { ctx.save(); ctx.translate(x * TS + X + Math.cos(q) * k * TS * .22, y * TS + Y + Math.sin(q) * k * TS * .22); ctx.rotate(q); ctx.beginPath(); ctx.ellipse(0, k * TS * .12, TS * .13, TS * .07, 0, 0, 7); ctx.fill(); ctx.beginPath(); ctx.ellipse(-TS * .17, k * TS * .12, TS * .06, TS * .055, 0, 0, 7); ctx.fill(); ctx.restore(); } }); }
  else if (e.k === 'mpwarm') { const h = MPL.heat, u = Math.min(1, (t - MPL.beat) / 520); ctx.strokeStyle = `hsla(${210 - h * 210},90%,60%,${(1 - u) * .9})`; ctx.lineWidth = 3 + h * 3; ctx.beginPath(); ctx.ellipse(px, py + TS * .3, TS * (.4 + u * (.5 + h)), TS * (.18 + u * (.22 + h * .4)), 0, 0, 7); ctx.stroke(); }
  else if (e.k === 'mpglint') { const u = .5 + .5 * Math.sin(t / 180 + e.x); ctx.fillStyle = `rgba(255,224,120,${.3 + u * .3})`; ctx.beginPath(); ctx.arc(px, py + TS * .1, TS * (.3 + u * .1), 0, 7); ctx.fill(); wgTxt(ctx, '?', px, py - TS * .1 + Math.sin(t / 240) * 3, TS * .55, '#ffe28a', '#3b2410'); }
  else if (e.k === 'mpeye') { const r = TS * e.r, hot = (mpLive('deliver')?.cg?.w || 0) > 0, g = ctx.createRadialGradient(px, py, TS * .3, px, py, r), c = hot ? '255,90,70' : '255,214,90'; g.addColorStop(0, `rgba(${c},.5)`); g.addColorStop(1, `rgba(${c},.12)`); ctx.fillStyle = g; ctx.strokeStyle = `rgba(${c},.7)`; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(px, py); ctx.arc(px, py, r, e.a - e.w, e.a + e.w); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  else if (e.k === 'mpcg') { const L = mpLive('deliver')?.cg || e.cg, k = e.cg.k, w = TS * 1.35, y = py - TS * 2.55, v = (L.v ?? 100) / 100, q = L.w || 0; if (k === 'hot') mpMeter(px, y, w, v, `hsl(${v * 24},90%,${62 - v * 8}%)`); else mpMeter(px, y, w, q, q > .7 ? '#ff5a46' : '#ffc04a'); ctx.font = `${Math.round(TS * .42)}px serif`; ctx.fillText({ frag: '📦', hot: '🔥', sly: '🤫' }[k], px - w / 2 - TS * .3, y + TS * .08); wgTxt(ctx, k === 'frag' && q > .7 ? tr('หยุดก่อน!') : Math.round(v * 100) + '%', px, y - TS * .22, TS * .26, v > .6 ? '#d8f5b8' : v > .3 ? '#ffe28a' : '#ffb09a'); }
  else if (e.k === 'mpev') { const y = py - TS * 3.05, w = mpPlate(px, y, tr(e.ev.say)); ctx.font = `${Math.round(TS * .5)}px serif`; ctx.fillText(e.ev.icon, px - w / 2 - TS * .3, y + Math.sin(t / 200) * 3); if (e.ev.m !== 'fetch') mpMeter(px, y + TS * .34, TS * 1.4, e.ev.p, '#8cc25a'); if (e.ev.m === 'still') wgTxt(ctx, tr(e.ev.btn), px, y - TS * .42, TS * .26, '#ffe28a'); }
}
// a beat that quickens as you get near, once every 100 ms
setInterval(() => {
  const c = me?.mis?.cur, s = P.get(myId), t = performance.now(), el = $('#miniG.mpT'); if (el && (!c || c.k !== 'talk' || s && Math.hypot(s.x - c.x, s.y - c.y) > 4.4)) el.remove();
  { const L = mpLive('escort'), k = L?.ev ? me.mis.i + L.ev.k : ''; if (k !== MPL.ev) { MPL.ev = k; if (k) { FX.play('notice'); navigator.vibrate?.(40); } } }
  if (c?.k !== 'find' || !s || areaOf(s.x, s.y)?.id !== 'town' || document.hidden) { MPL.heat = 0; return; }
  const d = Math.hypot(s.rx - c.x, s.ry - c.y); MPL.heat = d > 17 ? 0 : clamp(1 - (d - 1) / 16, .02, 1); if (!MPL.heat || t - MPL.beat < 180 + d * 95) return; MPL.beat = t; FX.play('warm', MPL.heat); if (d < 6) navigator.vibrate?.(d < 3 ? 22 : 10);
}, 100);
const mpWarm = () => MPL.heat ? tr(MP_WARM[Math.min(4, Math.floor(MPL.heat * 5))]) : '';
function mpGot(m) { FX.float(m.x, m.y - 1.6, tr(m.s) + (m.p > 0 ? ` +${m.p}%` : ''), m.good ? '#b8f09a' : '#ffb09a', .42); if (m.good) { FX.burst(m.x, m.y - .4, '#ffd34d', m.good > 1 ? 14 : 9); FX.play('ding'); } else { FX.play('fail'); navigator.vibrate?.([30, 30, 30]); } }
// the hand you give: the big button while something happens
function mpNear(m) { const L = mpLive('escort'), e = L?.ev; return e && e.m !== 'still' && Math.hypot(L.fx - m.x, L.fy - m.y) < 2.4 ? { id: 'miscare', type: 'miscare', icon: e.icon, label: e.btn, x: L.fx, y: L.fy } : null; }
function mpCare(t) { if (t < actCd) return; actCd = t + 95; FX.play('pop'); navigator.vibrate?.(10); send({ t: 'mission', op: 'care' }); }
