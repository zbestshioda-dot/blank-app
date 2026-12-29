'use strict';
/* 🧑‍💼 the desk of every job (type 'staff'): the giver in front of the job's own workplace; not your job yet = a hiring poster with you in the uniform, what the work is, what is still missing; your job = level, three missions to choose from (me.misO, server/misoffer.js), the shift, the job's own game.
   (part of game.js: `//#part staffview.js`) Look = public/css/staffview.css. Also the cooking game of the chef's missions: `cookMini` (score: server/misfun.js) */
const SF_BG = { mechanic: 'mech' }, SF_K = { go: 'เดินทาง', find: 'ตามหา', collect: 'เก็บของ', deliver: 'ส่งของ', work: 'ลงมือทำ', chase: 'ไล่จับ', escort: 'พาคนไปส่ง', talk: 'พูดคุย' };
const sfGame = car => { const k = ownGame(car), J = G.jobGames?.[k]; if (!J) return ''; const w = poSecs(me.jgNext?.[k]), zz = deskSleeps(car);
  return `<h4>เกมของอาชีพนี้</h4><div class="poD"><span>${J.icon}</span><div><b>${esc(J.name)}</b><small>${WG_NOTE[k] || ''}</small><small>ได้ราว <b>${money(J.per * J.max)}</b> ถ้าคะแนนเต็ม</small></div>${B(zz ? 'ปิดอยู่' : w > 0 ? `พัก ${w} วิ` : `เล่น ${poE(J.energy)}`, { fn: 'jgGo', k }, 'primary', zz || w > 0)}</div>`; };
function staffHtml(p) {
  const st = p.st, S = STN(st), k = S.career, c = G.careers[k], n = STAFF.find(x => x.st === st && !x.keeper) || jbWho(k); if (!c) return '<h2>เจ้าหน้าที่</h2>';
  if (!SFT.at) sftLoad(SFTK[k] ? k : 'police').then(() => { if (panel?.st === st) refreshPanel(true); });
  const mine = me.career === k, pic = picOf(n?.name || ''), zz = deskSleeps(k), line = unmood(n?.lineRaw ? n.lineRaw(me) : '').trim();
  const hero = `<div class="poS sfS" style="--bg:url(${sftUrl((SF_BG[k] || (SFTK[k] || G.careers[k] ? k : 'police')) + '_bg')})">${TACHIE.has(pic) ? `<img src="${tcSrc(pic, 'h')}" alt="" draggable="false">` : ''}<p><b>${esc(n?.name || 'เจ้าหน้าที่')}</b>${esc(line)}</p></div>`;
  if (!mine) {
    const miss = (c.need || []).filter(l => !lic(l)), gT = G.gear?.types?.[k], hasT = !gT || Object.keys(me.inv || {}).some(i => (me.inv[i] || 0) > 0 && G.items[i]?.kind === 'gear' && G.items[i].gt === k) || (me.gup || []).some(u => u && u.t === k), wait = me.jobWait > 0 ? Math.ceil(me.jobWait / 60000) : 0;
    const need = (ok, t, b = '') => `<li class="${ok ? 'ok' : ''}"><i>${ok ? '✓' : '!'}</i><span>${t}</span>${ok ? '' : b}</li>`;
    const L = [...(c.need || []).map(l => need(lic(l), esc(G.licenses[l].name), B('ไปเรียน', { fn: 'guide', key: G.licenses[l].where === 'dealer' ? 'dealer' : 'school' }))), ...(gT ? [need(hasT, `${esc(gT.name)}${hasT ? '' : ` ${money(gT.price)}`}`, B('ไปซื้อ', { fn: 'guide', key: 'toolshop' }))] : []), ...(k === 'rider' ? [need(lic('driving'), 'ใบขับขี่ ใช้ตอนรับออเดอร์', B('ไปสอบ', { fn: 'guide', key: 'dealer' }))] : []), ...(wait ? [need(0, `เพิ่งเปลี่ยนงาน รออีก ${wait} นาที`)] : [])];
    const does = String(c.desc || '').split(' · ').filter(Boolean).slice(0, 4);
    return `<div class="fk pol stf">${fkName(esc(c.name))}${hero}<div class="hiP"><h3>รับสมัคร${esc(c.name)}</h3><div>${pplPic({ bg: JB_BG[k] ?? 0, L: [{ f: jbMe(k), x: 50 }], h: .84, d: .03 })}<ul>${does.map(t => `<li>${esc(t)}</li>`).join('')}</ul></div>${L.length ? `<h4>ต้องมีก่อนเริ่มงาน</h4><ol class="hiN">${L.join('')}</ol>` : '<p class="sfOk">ไม่ต้องมีใบอะไร เริ่มงานได้เลย</p>'}
      ${me.career !== 'none' ? `<p class="sfW">ตอนนี้คุณเป็น${esc(G.careers[me.career].name)} สมัครแล้วจะออกจากงานเดิม เลเวลเดิมยังเก็บไว้</p>` : ''}${B(`สมัครเป็น${c.name}`, { t: 'act', st, a: 'apply', career: k }, 'primary big', !hasT || miss.length > 0 || wait > 0)}</div></div>`;
  }
  const x = me.jx, r = me.rank, w = misWait(), O = me.misO || [];
  const lv = `<div class="sfL">${pplPic({ bg: JB_BG[k] ?? 0, L: [{ f: { ...pplMe() }, x: 50 }], h: .86, d: .02 })}<div><small>${esc(r?.t || c.name)}</small><b>เลเวล ${me.lv}</b>${x ? jbBar(x.cur, x.need) : ''}${x?.pay ? `<em>ค่าแรงเพิ่ม ${x.pay}%</em>` : ''}</div></div>`;
  const mis = !MIS_CAREERS.includes(k) ? '' : me.mis ? `<h4>ภารกิจที่ทำอยู่</h4><div class="sfM">${jbMis(k)}</div>` : `<h4>เลือกภารกิจ <small>ใช้พลังงาน ${poE(5)}</small></h4>${zz ? `<p class="poH">พักผ่อนอยู่ มารับงานได้ตั้งแต่ ${hhmm(G.hours[G.deskOf[k]][0])} น.</p>` : w > 0 ? `<p class="poH">งานชุดใหม่มาในอีก ${w} วินาที</p>` : `${sfPick(k, st, O)}<p class="poH">ทำได้ 3 ดาว ลูกค้าให้ทิปเพิ่ม 25%</p>`}`;
  return `<div class="fk pol stf">${fkName(esc(c.name))}${hero}${lv}${mis}${zz ? '' : `<div class="poI">${sftBox(k)}</div>`}${sfGame(k)}</div>`;
}
// 📋 the three missions to choose from (the desk, and the jobs window right after one is done: jobview.js)
const sfPick = (k, st, O, go = { t: 'mission', op: 'start' }) => `<div class="sfO">${O.map(o => `<button data-m="${svJ({ ...go, car: k, st, idx: o.i })}"><i>${o.icon}</i><span><b>${esc(o.t)}</b><small>${esc(o.s)}</small><u>${o.k.map(q => `<s class="${q}">${q === 'work' && k === 'chef' ? 'ทำอาหาร' : SF_K[q]}</s>`).join('')}</u></span></button>`).join('')}</div>`;
// 🍳 three pans at once: tap when the ring is in the green, once to turn it over, once more to put it on the plate. Black = lost
function cookMini(el, g, head, done) {
  el.classList.add('mgCook'); el.innerHTML = `${head}<canvas width="800" height="440"></canvas><div class="mgQ"></div>`; const c = el.querySelector('canvas'), x = c.getContext('2d'), q = el.querySelector('.mgQ'), T0 = performance.now() + 700;
  const A = .56, Z = .8, pans = [0, 1, 2].map(i => ({ X: 72 + i * 128, k: i, side: 0, t: T0 + i * 650, v: .27 + Math.random() * .1, hit: 0, flip: 0, end: 0 })), fx = []; let hits = 0, over = 0;
  sftLoad('chef'); sftImg('chef_bg');
  const mix = (a, b, u) => { const h = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)), A1 = h(a), B1 = h(b); return `rgb(${A1.map((v, i) => Math.round(v + (B1[i] - v) * clamp(u, 0, 1))).join()})`; };
  const say = (p, s, col) => fx.push([p.X, 88, s, col, performance.now()]);
  const next = p => { p.side++; p.t = performance.now() + 350; p.flip = performance.now(); p.v += .06; if (p.side > 1) p.end = performance.now(); };
  const tap = i => { const p = pans[i], now = performance.now(); if (!p || p.end || over || now < p.t) return; const v = (now - p.t) / 1000 * p.v; if (v < .12) return; const ok = v >= A && v <= Z; if (ok) hits++; say(p, tr(ok ? p.side ? 'หอมมาก!' : 'เหลืองสวย!' : v < A ? 'ยังดิบอยู่' : 'เกรียมไป'), ok ? '#b8f09a' : '#ffb09a'); FX.play(ok ? 'sizzle' : 'fail'); if (navigator.vibrate) navigator.vibrate(ok ? 15 : 40); next(p); };
  c.addEventListener('pointerdown', e => { e.preventDefault(); const r = c.getBoundingClientRect(); tap(clamp(Math.floor((e.clientX - r.left) / r.width * 3), 0, 2)); });
  const key = el._key; el._key = (k, up) => /^[123]$/.test(k) ? (up || tap(k - 1), 1) : key(k, up);
  el._cook = () => { const now = performance.now(), i = pans.findIndex(p => { const v = (now - p.t) / 1000 * p.v; return !p.end && v > .6 && v < .78; }); return i < 0 ? null : [pans[i].X, 150]; };   // 🧪 for tools
  const food = (p, v) => {   // an egg, a pork chop, a pancake: from raw to golden to black
    const a = p.side ? Math.max(v, .1) : v, col = (raw, gold) => a < A ? mix(raw, gold, a / A) : a < Z ? gold : mix(gold, '#2a1a12', (a - Z) / .2); x.lineWidth = 2; x.strokeStyle = '#5a3518';
    if (p.k === 0) { x.fillStyle = col('#fffdf4', '#fff0c8'); x.beginPath(); x.ellipse(0, 0, 32, 20, 0, 0, 7); x.ellipse(13, 7, 20, 13, 0, 0, 7); x.fill(); x.strokeStyle = col('#eadfc4', '#c98832'); x.lineWidth = 3; x.beginPath(); x.ellipse(0, 0, 32, 20, 0, 0, 7); x.stroke(); if (!p.side) { x.fillStyle = col('#ffd23f', '#ffb21f'); x.beginPath(); x.ellipse(-3, -3, 12, 9, 0, 0, 7); x.fill(); x.fillStyle = '#ffffff99'; x.beginPath(); x.ellipse(-7, -6, 3.5, 2, 0, 0, 7); x.fill(); } }
    else if (p.k === 1) { x.fillStyle = col('#f0a3a0', '#b8682f'); x.beginPath(); x.moveTo(-32, 2); x.bezierCurveTo(-32, -22, 6, -24, 26, -13); x.bezierCurveTo(42, 0, 24, 21, 2, 19); x.bezierCurveTo(-16, 21, -32, 17, -32, 2); x.fill(); x.stroke(); if (a > .4 || p.side) { x.strokeStyle = '#6d3514'; x.lineWidth = 3; for (const d of [-14, 0, 14]) { x.beginPath(); x.moveTo(d - 6, 11); x.lineTo(d + 7, -11); x.stroke(); } } }
    else { x.fillStyle = col('#fbe9b8', '#d9963f'); x.beginPath(); x.ellipse(0, 0, 31, 20, 0, 0, 7); x.fill(); x.strokeStyle = col('#ecd394', '#a8651f'); x.lineWidth = 4; x.stroke(); }
  };
  const loop = () => {
    if (!el.isConnected) return; const now = performance.now(), im = sftImg('chef_bg'); x.setTransform(2, 0, 0, 2, 0, 0); x.imageSmoothingQuality = 'high'; x.textAlign = 'center'; x.fillStyle = '#c9a36b'; x.fillRect(0, 0, 400, 220); if (im.naturalWidth) x.drawImage(im, 0, 190, 1200, 660, 0, 0, 400, 220);
    for (const p of pans) {
      const v = Math.max(0, (now - p.t) / 1000 * p.v); if (!p.end && v >= 1) { say(p, tr('ไหม้แล้ว!'), '#ff8a70'); FX.play('fail'); next(p); if (p.side === 1) next(p); continue; }
      const Y = 160; if (p.end) { sftDraw(x, 'plate', p.X, Y + 24, 106); x.save(); x.translate(p.X, Y - 5); food(p, .65); x.restore(); continue; }
      sftDraw(x, 'burner', p.X, Y + 42, 96); sftDraw(x, 'pan', p.X, Y + 26, 122); const u = Math.min(1, (now - p.flip) / 330), up = p.flip && u < 1 ? Math.sin(u * Math.PI) : 0;
      x.save(); x.translate(p.X - 3, Y - 12 - up * 54); x.scale(1, up ? Math.max(.12, Math.abs(Math.cos(u * Math.PI))) : 1); food(p, v); x.restore();
      if (v > .1) { x.fillStyle = v > Z ? '#5557' : '#ffffff66'; for (let i = 0; i < 3; i++) { const f = (now / 900 + i / 3) % 1; x.globalAlpha = 1 - f; x.beginPath(); x.arc(p.X - 14 + i * 14 + Math.sin(f * 6) * 4, Y - 26 - f * 36, 4 + f * 6, 0, 7); x.fill(); } x.globalAlpha = 1; }
      const R = 19, cy = 34, a0 = -Math.PI / 2, W = Math.PI * 2; x.fillStyle = '#2a1a10e0'; x.beginPath(); x.arc(p.X, cy, R + 9, 0, 7); x.fill(); x.lineWidth = 9; x.strokeStyle = '#6b513b'; x.beginPath(); x.arc(p.X, cy, R, 0, 7); x.stroke(); x.strokeStyle = '#6ed36a'; x.beginPath(); x.arc(p.X, cy, R, a0 + A * W, a0 + Z * W); x.stroke(); const h = a0 + Math.min(1, v) * W; x.strokeStyle = '#fff'; x.lineWidth = 4; x.beginPath(); x.moveTo(p.X, cy); x.lineTo(p.X + Math.cos(h) * (R + 5), cy + Math.sin(h) * (R + 5)); x.stroke();
      if (v >= A && v <= Z) { x.fillStyle = '#fff6d6'; x.font = '700 15px Kodchasan,sans-serif'; x.strokeStyle = '#3a2010'; x.lineWidth = 4; const s = tr(p.side ? 'ตักขึ้น!' : 'พลิก!'); x.strokeText(s, p.X, 82); x.fillText(s, p.X, 82); }
    }
    for (const [X, Y, s, col, t] of fx) { const u = (now - t) / 900; if (u > 1) continue; x.globalAlpha = 1 - u * u; x.font = '700 17px Kodchasan,sans-serif'; x.lineWidth = 5; x.strokeStyle = '#2a170b'; x.strokeText(s, X, Y + 14 - u * 26); x.fillStyle = col; x.fillText(s, X, Y + 14 - u * 26); x.globalAlpha = 1; }
    q.textContent = `${tr('ทำได้สวย')} ${hits}/${g.n}`; if (!over && pans.every(p => p.end)) { over = 1; FX.play(hits > 3 ? 'levelup' : 'pop'); setTimeout(() => { if (el.isConnected) done({ hits }); }, 900); } requestAnimationFrame(loop);
  }; loop();
}
// 🍲 the pot: hold = more fire, let go = less. Keep the needle in the green (it wanders); what is cooked well counts
function stewMini(el, g, head, done) {
  el.classList.add('mgCook'); el.innerHTML = `${head}<canvas width="800" height="440"></canvas><button class="mgBig">กดค้างเร่งไฟ</button>`; const x = el.querySelector('canvas').getContext('2d'), b = el.querySelector('.mgBig'), T0 = performance.now() + 600; let h = .35, v = 0, on = 0, good = 0, last = performance.now(), over = 0, snd = 0;
  sftLoad('chef'); sftImg('chef_bg'); const set = q => e => { e.preventDefault(); on = q; }; b.addEventListener('pointerdown', e => { if (e.isTrusted) b.setPointerCapture?.(e.pointerId); set(1)(e); }); for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(k, set(0));
  const loop = () => {
    if (!el.isConnected) return; const T = performance.now(), dt = Math.min(.05, (T - last) / 1000), t = (T - T0) / 1000; last = T; const c = .56 + Math.sin(t * .95) * .17, w = .13; el._stew = c > h;
    if (t > 0 && !over) { v += (on ? 1.5 : -1.35) * dt; v *= 1 - 2.4 * dt; h = clamp(h + v * dt, 0, 1); if (h === 0 || h === 1) v = 0; const ok = Math.abs(h - c) < w; if (ok) { good += dt; if (T - snd > 700) { snd = T; FX.play('sizzle'); } } if (t * 1000 > g.ms) { over = 1; const s = Math.min(1, good / (g.ms / 1000 * .75)); FX.play(s > .8 ? 'levelup' : 'pop'); setTimeout(() => { if (el.isConnected) done({ in: s }); }, 700); } }
    const im = sftImg('chef_bg'); x.setTransform(2, 0, 0, 2, 0, 0); x.fillStyle = '#c9a36b'; x.fillRect(0, 0, 400, 220); if (im.naturalWidth) x.drawImage(im, 0, 190, 1200, 660, 0, 0, 400, 220);
    sftDraw(x, 'burner', 170, 206, 128); for (let i = -2; i < 3; i++) sftDraw(x, 'flame', 170 + i * 19, 184, 10 + h * 20 + Math.sin(T / 60 + i) * 2); sftDraw(x, 'pot', 170 + (h > c + w ? Math.sin(T / 25) * 2 : 0), 176, 142);
    for (let i = 0; i < 6; i++) { const f = (T / 1300 + i / 6) % 1; x.globalAlpha = (1 - f) * (.25 + h * .5); x.fillStyle = h > c + w ? '#6b5a50' : '#fff'; x.beginPath(); x.arc(130 + i * 16 + Math.sin(f * 7 + i) * 5, 72 - f * 52, 6 + f * 9, 0, 7); x.fill(); } x.globalAlpha = 1;
    const X = 318, Y = 22, H = 172; x.fillStyle = '#2a1a10e0'; x.beginPath(); x.roundRect(X - 6, Y - 6, 40, H + 12, 12); x.fill(); x.fillStyle = '#6b513b'; x.beginPath(); x.roundRect(X, Y, 28, H, 7); x.fill(); x.fillStyle = '#6ed36a'; x.fillRect(X, Y + H * (1 - c - w), 28, H * w * 2); x.fillStyle = '#fff'; x.beginPath(); x.roundRect(X - 9, Y + H * (1 - h) - 4, 46, 8, 4); x.fill(); x.strokeStyle = '#3a2010'; x.lineWidth = 2; x.stroke();
    x.textAlign = 'center'; x.font = '700 18px Kodchasan,sans-serif'; x.lineWidth = 5; x.strokeStyle = '#2a170b'; const s = tr(over ? 'เสร็จแล้ว!' : h > c + w ? 'ไฟแรงไป!' : h < c - w ? 'ไฟอ่อนไป' : 'กำลังดี!'); x.strokeText(s, 170, 26); x.fillStyle = h > c + w ? '#ffb09a' : h < c - w ? '#ffe7b0' : '#b8f09a'; x.fillText(s, 170, 26);
    x.fillStyle = '#3a2412'; x.fillRect(28, 206, 260, 8); x.fillStyle = '#8cc25a'; x.fillRect(29.5, 207.5, 257 * Math.min(1, good / (g.ms / 1000 * .75)), 5); requestAnimationFrame(loop);
  }; loop();
}
