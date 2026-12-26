'use strict';
// 🐺 werewolf night (part of game.js, split out 12 Dec: the server puts it back in place, see server/static.js)
// ---- 🐺 WEREWOLF NIGHT (full moon, 21:00): one player is the werewolf; a painted sheet (assets/werewolf.*, same layout as the zombie
// sheet: rows walk/run, columns down0-2 up0-2 side0-2) when it exists, else a big wolf drawn from the emoji
let WW = { ph: 'off' }, WWB = null, wwImg = null;
let wwAsked = false; const wwLoad = () => { if (wwAsked) return; wwAsked = true; fetch('assets/werewolf.json?v=1').then(r => r.ok ? r.json() : null).then(j => { if (!j) return; const im = new Image(); im.onload = () => { WWB = j; wwImg = im; }; im.src = 'assets/werewolf.webp?v=1'; }).catch(() => {}); };   // only on a werewolf night
const wwSilC = {};
function wwSil(row, col) {   // a solid purple copy of one werewolf frame (cached) for the outline
  const key = row * 16 + col; if (wwSilC[key]) return wwSilC[key];
  const c = document.createElement('canvas'); c.width = WWB.w; c.height = WWB.h; const g = c.getContext('2d');
  g.drawImage(wwImg, col * WWB.w, row * WWB.h, WWB.w, WWB.h, 0, 0, WWB.w, WWB.h); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#b44dff'; g.fillRect(0, 0, WWB.w, WWB.h);
  return (wwSilC[key] = c);
}
function drawWolf(p, X, Y, t, sc = 1) {
  const px = Math.round(p.rx * TS + X), py = Math.round(p.ry * TS + Y + TS * .32);
  if (px < -120 || py < -160 || px > VW + 120 || py > VH + 160) return;
  const moving = Math.hypot(p.x - p.rx, p.y - p.ry) > .02, f8 = ((p.f | 0) % 8 + 8) % 8, dir = { 0: 'left', 1: 'left', 2: 'up', 3: 'right', 4: 'right', 5: 'right', 6: 'down', 7: 'left' }[f8];
  p.walk = (p.walk || 0) + (moving ? .3 * FDT * 60 : 0);
  const pul = .75 + Math.sin(t / 160) * .25;
  ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(px, py, TS * .45, TS * .15, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = `rgba(180,77,255,${.8 * pul})`; ctx.lineWidth = Math.max(2, TS * .07); ctx.beginPath(); ctx.ellipse(px, py, TS * .62, TS * .22, 0, 0, 7); ctx.stroke();
  let top; if (!wwImg) wwLoad();
  if (wwImg) {
    const fi = moving ? [1, 0, 2, 0][Math.floor(p.walk / 1.4) % 4] : 0, col = (dir === 'down' ? 0 : dir === 'up' ? 3 : 6) + fi, row = WWB.rows?.[moving ? 'run' : 'walk'] || 0;
    const k = TS * 1.6 * sc / 96, w = WWB.w * k, h = WWB.h * k, sil = wwSil(row, col), o = Math.max(3, Math.round(TS * .08));
    ctx.save(); ctx.translate(px, py); if (dir === 'left') ctx.scale(-1, 1);
    ctx.globalAlpha = .85 + pul * .15; for (const [dx, dy] of [[-o, 0], [o, 0], [0, -o], [0, o], [-o, -o], [o, -o], [-o, o], [o, o]]) ctx.drawImage(sil, -WWB.feet[0] * k + dx, -WWB.feet[1] * k + dy, w, h); ctx.globalAlpha = 1;   // thick purple outline: easy to spot
    ctx.drawImage(wwImg, col * WWB.w, row * WWB.h, WWB.w, WWB.h, -WWB.feet[0] * k, -WWB.feet[1] * k, w, h); ctx.restore();
    top = py - WWB.feet[1] * k;
  } else {
    const s = TS * 1.35, hop = moving ? Math.abs(Math.sin(p.walk / 2)) * TS * .12 : 0;
    ctx.save(); ctx.translate(px, py - hop); if (dir === 'right') ctx.scale(-1, 1);
    ctx.font = `${Math.round(s)}px 'Apple Color Emoji','Noto Color Emoji',serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom'; ctx.shadowColor = 'rgba(255,40,20,.9)'; ctx.shadowBlur = 14 * pul; ctx.fillText('🐺', 0, TS * .1); ctx.restore();
    top = py - s - hop;
  }
  nameAndBubble(p, px, top + TS * .1, p.id === myId, t);
}
function wwCard(html, cls, ms) { if (joy) joyEnd(); keysUp(); znCard(html, cls, ms); }   // a card over the stick must not leave you walking
let wwSkip = 0, znSkip = 0;
function wwMsg(m) {
  if (m.t === 'wwturn') { FX.play('eventBell'); if (navigator.vibrate) navigator.vibrate([80, 60, 160]); wwCard('<div style="font-size:64px">🐺</div><b>คุณกลายเป็นหมาป่า (โฮส)!</b><p>วิ่งชนมนุษย์เพื่อกัด คนที่โดนกัดจะกลายเป็นลูกน้องคุณ · ปุ่มเปลี่ยนเป็นสกิล 🩸 ตามทางเลือด ⚡ วิ่งไวมาก 📯 เรียกสมุน · <b>ห้ามยืนนิ่งเกิน 3 วินาที!</b></p>', 'warn', 5000); return; }
  if (m.t === 'wwdie') { FX.play('zbite'); if (navigator.vibrate) navigator.vibrate([60, 40, 120]); wwCard(`<div style="font-size:56px">🐺</div><b>โดนกัด! คุณกลายเป็นหมาป่าลูกน้อง</b><p>${esc(m.by || '')} กัดคุณ · ไล่กัดมนุษย์ที่เหลือต่อ ถ้ากัดหมดเมือง หมาป่าแบ่งเงินรางวัลกัน · ใช้สกิล 🩸 ⚡ 📯 ได้</p>`, 'bite', 4000); return; }
  const was = WW.ph, wasIn = WW.me === 'wolf' || WW.me === 'alive';
  if (m.ph === 'end') {
    WW = { ph: 'off' }; wwBtns(); wwSkip = 0;
    if (!wasIn && !m.won) return;
    FX.play(m.won ? 'levelup' : 'chime'); if (m.won && !m.wolfWon) shareOffer({ k: 'ww' });
    const d = document.createElement('div'); d.className = 'znWin';
    d.innerHTML = m.wolfWon ? `<div class="t">🐺 หมาป่าชนะ! 🐺</div><div class="y">ไม่มีใครรอดถึงเช้า · โฮสหมาป่า <b>${esc(m.host)}</b> ได้การ์ดบริษัทมากที่สุด</div>`
      : `<div class="t">🌅 ผู้รอดชีวิตคืนจันทร์เต็มดวง</div><div class="n">${(m.names || []).slice(0, 10).map(n => `<span>${esc(n)}</span>`).join('')}</div>${m.won ? '<div class="y">คุณรอด! รางวัลส่งเข้าจดหมายแล้ว 📬</div>' : ''}`;
    document.body.appendChild(d); setTimeout(() => d.remove(), 8200); return;
  }
  WW = { ...m, endT: performance.now() + Math.max(0, (m.end || 0) - (Date.now() + clockOff)) }; wwBtns();
  if (m.ph === 'warn' && was !== 'warn') { wwSkip = 0; FX.play('eventBell'); if (!me?.guest) popup('🌕🐺 <b>คืนหมาป่ากำลังจะเริ่ม!</b><br><small><span class="bL">ต้องการเข้าร่วมล่า/หนีหมาป่ารอบนี้ไหม? (ถ้าเข้าร่วมจะถูกพาออกมาในเมือง)</span><span class="bS">เข้าร่วมรอบนี้ไหม? จะถูกพาออกมาในเมือง</span></small>', [['✅ เข้าร่วม', 'primary', () => { wwSkip = 0; send({ t: 'wwjoin', ok: 1 }); }], ['ไม่เข้าร่วม', '', () => { wwSkip = 1; send({ t: 'wwjoin', ok: 0 }); znHud(); }]], 25000, true); }
  if (m.ph === 'on' && was === 'warn' && m.me === 'alive') wwCard(`<div style="font-size:56px">🐺</div><b>${esc(m.wname)} คือหมาป่า!</b><p>วิ่งหนีอย่าให้โดนตัว รอดถึงเช้า = ได้รางวัลเต็ม</p>`, 'warn', 3000);
}