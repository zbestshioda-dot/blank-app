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
// 🕵️ ใครคือคนร้าย (server/culprit.js): rules paper, role card, bar, vote list, 💎/🧩 on the map
let CU = { ph: 'off' }, cuSkip = 0, cuRead = 0;
const CU_RULES = `<div class="t">📜 ใครคือคนร้าย — กติกา</div>
<p><b>🎭 บทของคุณ</b><br>• ตอนเริ่ม ทุกคนได้การ์ดลับ 1 ใบ เห็นแค่ตัวเอง<br>• 🔍 ชาวเมือง (คนส่วนใหญ่) / 🤫 คนร้าย (1 คน ต่อผู้เล่นทุก 10 คน)<br>• พูดอะไรก็ได้ คนร้ายโกหกได้!</p>
<p><b>⏱ เล่น 3 รอบ</b> · รอบละ 5 นาที + โหวต 30 วินาที</p>
<p><b>🔍 ถ้าคุณเป็นชาวเมือง</b><br>1. เดินเก็บเบาะแส 🧩 ที่เรืองแสงทั่วเมือง เช่น "คนร้ายมีอาชีพตำรวจ"<br>2. เห็น 👀 "มีคนทำอะไรแปลก ๆ ใกล้คุณ" = คนร้ายอยู่ใกล้!<br>3. ตอนโหวต คุยกันในแชท แล้วโหวตคนที่สงสัยที่สุด</p>
<p><b>🤫 ถ้าคุณเป็นคนร้าย</b><br>1. ไปยืนนิ่งที่ 💎 3 วินาที = ขโมยได้ 1 ชิ้น<br>2. ระวัง! คนที่อยู่ใกล้ 3 ช่องจะรู้ว่ามีคนทำอะไรแปลก ๆ<br>3. ทำตัวเนียน เก็บเบาะแสเหมือนชาวเมือง และโหวตคนอื่นเบี่ยงความสงสัย</p>
<p><b>🗳️ การโหวต</b><br>• โหวตได้รอบละ 1 ครั้ง · โหวตตัวเองไม่ได้ · ไม่โหวตก็ได้<br>• คนได้โหวตมากสุดโดนจับ แล้วเฉลยทันทีว่าใช่คนร้ายไหม<br>• คะแนนเท่ากัน = ไม่มีใครโดนจับ<br>• คนโดนจับออกจากเกม แต่ดูต่อได้ (ห้ามบอกใบ้!)</p>
<p><b>🏆 ใครชนะ</b><br>• 🔍 ชาวเมือง: จับคนร้ายได้ครบ<br>• 🤫 คนร้าย: รอดครบ 3 รอบ หรือขโมยครบ 💎 5 ชิ้น หรือชาวเมืองเหลือเท่าคนร้าย</p>
<p><b>🎁 รางวัล</b> (ส่งทางจดหมาย ✉️)<br>• ชาวเมืองชนะ 300 LC · คนร้ายชนะ 800 LC<br>• โหวตถูกตัวคนร้าย +100 LC ต่อครั้ง<br>• ฝั่งแพ้ 80 LC (ต้องเก็บเบาะแสหรือขโมยได้อย่างน้อย 1)<br>• รับรางวัลได้วันละ 1 เกม</p>
<p><b>⚠️ ห้าม</b><br>• ใช้หลายบัญชีเล่นเกมเดียวกัน<br>• ออกเกมกลางคัน = ไม่ได้รางวัล</p>`;
function cuSheet(html, btns) {
  $('#cuSheet')?.remove();
  const d = document.createElement('div'); d.id = 'cuSheet';
  d.innerHTML = `<div class="cuPaper">${html}<div class="btns"></div></div>`;
  for (const [label, cls, fn] of btns) { const b = document.createElement('button'); b.className = cls; b.textContent = label; b.onclick = () => { FX.play('click'); d.remove(); fn?.(); }; d.querySelector('.btns').appendChild(b); }
  document.body.appendChild(d); if (joy) joyEnd(); keysUp();
}
const cuRules = (join) => cuSheet(CU_RULES, join ? [['อ่านแล้ว เข้าใจ ✅ เข้าร่วม', 'primary', () => { cuRead = 1; cuSkip = 0; send({ t: 'cujoin', ok: 1 }); }], ['ไม่เข้าร่วม', '', () => { cuSkip = 1; send({ t: 'cujoin', ok: 0 }); }]] : [['ปิด', 'primary']]);
function cuNotes() {
  const n = CU.notes || [];
  cuSheet(`<div class="t">🧩 เบาะแสของคุณ</div>${n.length ? n.map(s => `<p>• ${esc(s)}</p>`).join('') : '<p>ยังไม่มีเบาะแส เดินเก็บ 🧩 ที่เรืองแสงในเมือง</p>'}<p><small>💎 ถูกขโมยแล้ว ${CU.stolen || 0}/${CU.need || 5}</small></p>`, [['📜 ดูกติกา', '', () => cuRules(0)], ['ปิด', 'primary']]);
}
function cuVote() {
  const L = (CU.players || []).filter(([id]) => id !== myId);
  cuSheet(`<div class="t">🗳️ โหวตจับคนร้าย (รอบ ${CU.round}/${CU.rounds})</div><p><small>โหวตได้ครั้งเดียว · ไม่โหวตก็ได้ · คะแนนเท่ากัน = ไม่มีใครโดนจับ</small></p><div class="cuVL"></div>`, [['ยังไม่โหวต', '']]);
  const box = $('#cuSheet .cuVL');
  for (const [id, nm] of L) { const b = document.createElement('button'); b.textContent = `🫵 ${nm}${(CU.mates || []).includes(id) ? ' 🤫' : ''}`; b.className = CU.vote === id ? 'good' : ''; b.disabled = !!CU.vote;
    b.onclick = () => { FX.play('click'); send({ t: 'cuvote', id }); $('#cuSheet')?.remove(); }; box.appendChild(b); }
}
function cuMsg(m) {
  if (m.t === 'curole') { FX.play('eventBell'); if (navigator.vibrate) navigator.vibrate([80, 60, 160]); return wwCard(m.crook ? `<div style="font-size:60px">🤫</div><b>คุณคือคนร้าย!</b><p>ไปยืนนิ่งที่ 💎 3 วินาทีเพื่อขโมย อย่าให้ใครจับได้${m.n > 1 ? ` (มีคนร้าย ${m.n} คน เพื่อนมี 🤫 ในรายชื่อโหวต)` : ''}</p>` : `<div style="font-size:60px">🔍</div><b>คุณคือชาวเมือง</b><p>เก็บเบาะแส 🧩 แล้วโหวตจับคนร้ายให้ได้ (มีคนร้าย ${m.n} คน)</p>`, '', 5000); }
  if (m.t === 'cureveal') { FX.play(m.crook ? 'levelup' : 'fail'); return wwCard(`<div style="font-size:52px">${m.crook ? '🚔' : '😱'}</div><b>${esc(m.txt)}</b>`, '', 3500); }
  const was = CU.ph; CU = { ...m, endT: performance.now() + (m.left || 0) };
  if (m.ph === 'warn' && was !== 'warn' && !me?.guest) {   // 🕵️ a small card, like the werewolf night: the rules paper used to cover the whole screen, even mid-job or in a newcomer's first minute
    cuSkip = 0; FX.play('eventBell');
    if (me?.career !== 'none') popup('🕵️ <b>"ใครคือคนร้าย" กำลังจะเริ่ม!</b><br><small><span class="bL">เกมจับคนร้าย 3 รอบ มีรางวัลเงิน · อยากเล่นรอบนี้ไหม?</span><span class="bS">3 รอบ มีรางวัลเงิน อยากเล่นไหม?</span></small>', [['ดูกติกา · เล่น', 'primary', () => cuRules(1)], ['ไม่เข้าร่วม', '', () => { cuSkip = 1; send({ t: 'cujoin', ok: 0 }); cuHud(); }]], m.left || 60000, true);
  }
  if (m.ph === 'vote' && was !== 'vote' && m.me && m.me !== 'out') { FX.play('eventBell'); cuVote(); }
  if (m.ph === 'off' && was !== 'off') { $('#cuSheet')?.remove(); if (m.fin) { const won = (m.fin.w === 'crook') === (m.fin.mine === 'crook'); FX.play(won ? 'levelup' : 'chime'); cuSheet(`<div class="t">${won ? '🎉 ฝั่งคุณชนะ!' : '😢 ฝั่งคุณแพ้'}</div><p>${esc(m.fin.txt)}</p><p><small>รางวัลส่งไปที่จดหมาย ✉️</small></p>`, [['ปิด', 'primary']]); } }
  cuHud();
}
function cuHud() {
  let el = $('#cuBar');
  if (CU.ph === 'off' || (CU.ph === 'warn' && cuSkip && !CU.joined) || (CU.ph !== 'warn' && !CU.me)) { el?.classList.add('hidden'); return; }
  if (!el) { el = document.createElement('div'); el.id = 'cuBar'; document.body.appendChild(el); el.onclick = () => { FX.play('click'); CU.ph === 'warn' ? cuRules(!CU.joined) : CU.ph === 'vote' && CU.me !== 'out' && !CU.vote ? cuVote() : cuNotes(); }; }
  const left = Math.max(0, Math.ceil((CU.endT - performance.now()) / 1000)), mm = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
  const title = CU.ph === 'warn' ? `ใครคือคนร้าย เริ่มใน ${mm}` : CU.ph === 'vote' ? `🗳️ โหวต! ${mm}` : `รอบ ${CU.round}/${CU.rounds} · ${mm}`;
  const sub = CU.ph === 'warn' ? (CU.joined ? `✅ เข้าร่วมแล้ว (${CU.nj} คน) · แตะดูกติกา` : 'แตะเพื่ออ่านกติกาและเข้าร่วม') : CU.me === 'out' ? '👻 คุณโดนจับแล้ว ดูต่อได้ ห้ามบอกใบ้' :
    `${CU.me === 'crook' ? '🤫 คุณคือคนร้าย' : '🔍 คุณคือชาวเมือง'} · 💎 ${CU.stolen}/${CU.need} · 🧩 ${(CU.notes || []).length} · แตะดู${CU.ph === 'vote' && !CU.vote ? 'รายชื่อโหวต' : 'เบาะแส'}`;
  el.classList.remove('hidden'); el.classList.toggle('warn', CU.ph === 'vote');
  el.innerHTML = `<span style="font-size:22px">🕵️</span><div><b><span class="bN">${title}</span><span class="bT">${mm}</span></b><small class="bL">${esc(sub)}</small></div>`;
}
setInterval(() => { if (CU.ph !== 'off') cuHud(); }, 500);
function cuEnts(ents, vis) {
  if (CU.ph !== 'play' || !CU.me) return;
  for (const [x, y] of CU.gems || []) if (vis(x, y, 2)) ents.push([y, 41, { draw(X, Y, t) { cuMark(x * TS + X, y * TS + Y, t, '💎', '#5fd3ff'); } }]);
  for (const [x, y] of CU.clues || []) if (vis(x, y, 2)) ents.push([y, 41, { draw(X, Y, t) { cuMark(x * TS + X, y * TS + Y, t, '🧩', '#ffd24a'); } }]);
}
function cuMark(cx, cy, t, em, col) {
  const b = Math.sin(t / 300 + cx) * TS * .06;
  ctx.save(); ctx.globalAlpha = .35 + .2 * Math.sin(t / 250); ctx.fillStyle = col;
  ctx.beginPath(); ctx.ellipse(cx, cy, TS * .42, TS * .2, 0, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
  ctx.font = `${Math.round(TS * .62)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(em, cx, cy - TS * .45 + b); ctx.restore();
}
function wwHud(el) {
  if ((WW.ph === 'warn' && wwSkip && !WW.joined) || (WW.ph === 'on' && WW.me === 'out' && !specId)) { el.classList.add('hidden'); return; }
  const left = Math.max(0, Math.ceil(((WW.endT || 0) - performance.now()) / 1000)), mm = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
  const nw = (WW.wolves || []).length;
  const title = WW.ph === 'warn' ? `🌕 หมาป่าออกล่าใน ${mm}` : WW.me === 'wolf' ? `🐺 ${WW.boss ? 'คุณคือโฮสหมาป่า' : 'คุณคือหมาป่าลูกน้อง'} · ${mm}` : `🌕 รอดอีก ${mm}`;
  const sub = WW.ph === 'warn' ? (WW.joined ? '✅ เข้าร่วมแล้ว · เตรียมวิ่ง!' : '⏳ กดเลือกเข้าร่วมหรือไม่เข้าร่วม') : WW.me === 'wolf' ? `กัดมนุษย์ให้หมด · เหลือ ${WW.alive} คน${WW.boss ? ' · ห้ามยืนนิ่ง!' : ''}` : `หมาป่า ${nw} ตัว · มนุษย์ ${WW.alive} คน · แผนที่ไม่เห็นใคร ระวัง!`;
  el.classList.remove('hidden'); el.classList.toggle('warn', WW.ph === 'warn' || WW.me === 'wolf'); el.classList.toggle('dead', false);
  el.innerHTML = `<span style="font-size:24px">🐺</span><div><b><span class="bN">${title}</span><span class="bT">${mm}</span></b><small class="bL">${esc(sub + (WW.ph === 'on' ? watchTxt(WW) : ''))}</small></div>`;
}
const wwIsWolf = () => WW.ph === 'on' && WW.me === 'wolf';
const wwNow = () => Date.now() + clockOff;
const wwSniffing = () => wwIsWolf() && (WW.sk?.sniff || 0) > wwNow();
// while you are a wolf the bag / run / action buttons become 👃 sniff, ⚡ sprint and 📯 summon
const WW_BTN = { bagBtn: ['sniff', '🩸', 'ตามทางเลือด'], runBtn: ['sprint', '⚡', 'วิ่งไวมาก'], actBtn: ['summon', '📯', 'เรียกสมุน'] };
const wwHuman = () => WW.ph === 'on' && WW.me === 'alive';
const wwHidden = id => (WW.hid || []).some(([i, u]) => i === id && u > wwNow());
const wwBtnOf = id => wwIsWolf() ? WW_BTN[id] : wwHuman() && id === 'bagBtn' ? ['hide', '🎭', 'ปลอมตัว'] : null;   // humans: 🎭 pass for a nameless townsperson
function wwCdLeft(k) { return Math.max(0, Math.ceil(((WW.sk?.[k + 'Cd'] || 0) - wwNow()) / 1000)); }
function wwBtns() {
  if (WW.ph !== 'on' && !$('#bagBtn')?.dataset.ww) return;
  for (const id of Object.keys(WW_BTN)) {
    const b = $('#' + id); if (!b) continue;
    if (id === 'actBtn') continue;   // (the action button is relabelled in the frame loop)
    const sk = wwBtnOf(id), on = !!sk, [k, ic, lb] = sk || [];
    if (on) {
      const cd = wwCdLeft(k), label = cd ? cd + ' วิ' : lb;
      if (!b.dataset.ww) { b.dataset.ww = b.innerHTML; b.dataset.wwTitle = b.title; }
      if (b.dataset.skill !== k) {
        b.dataset.skill = k; b.title = lb;
        b.innerHTML = '<span aria-hidden="true"></span><small></small>';
        b.firstChild.textContent = ic;
      }
      if (b.lastChild.textContent !== label) b.lastChild.textContent = label;
      b.classList.toggle('wwCd', cd > 0); b.classList.add('wwSk');
    }
    else if (b.dataset.ww) { b.innerHTML = b.dataset.ww; b.title = b.dataset.wwTitle; delete b.dataset.wwTitle; delete b.dataset.skill; delete b.dataset.ww; b.classList.remove('wwCd', 'wwSk'); }
  }
}
setInterval(wwBtns, 250);
for (const id of Object.keys(WW_BTN)) {
  const b = $('#' + id);
  const stop = e => { if (!wwBtnOf(id)) return false; e.stopImmediatePropagation(); e.preventDefault(); return true; };
  b.addEventListener('pointerdown', e => { const sk = wwBtnOf(id); if (stop(e)) { FX.play('click'); if (running && wwIsWolf()) setRun(false); send({ t: 'wwskill', k: sk[0] }); } }, true);
  const up = e => { if (joy && joy.id === e.pointerId) joyEnd(); stop(e); };   // the finger on the stick may lift over a wolf button: still let go of the stick
  b.addEventListener('pointerup', up, true); b.addEventListener('pointercancel', up, true); b.addEventListener('click', stop, true);
}
// 🩸 Blood Trail skill + ⚡ Super-Sprint visual aura for wolves
function drawSniff(X, Y, t) {
  if (!wwIsWolf()) return;
  const m = P.get(myId); if (!m) return;
  // ⚡ Super-Sprint aura ring around wolf while sprinting
  if ((WW.sk?.sprint || 0) > wwNow()) {
    const cx = m.rx * TS + X, cy = m.ry * TS + Y, k = (t % 380) / 380;
    ctx.save();
    ctx.strokeStyle = `rgba(255,60,90,${.9 - k * .7})`; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.arc(cx, cy, TS * (.55 + k * .65), 0, 7); ctx.stroke();
    ctx.strokeStyle = `rgba(255,220,60,${.8 - k * .6})`; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cx, cy, TS * (.35 + k * .5), 0, 7); ctx.stroke();
    ctx.restore();
  }
  if (!wwSniffing()) return;
  // 🩸 Draw glowing crimson blood trails left by every non-disguised human
  const trails = WW.trails || [];
  if (trails.length) {
    ctx.save();
    const pul = .75 + Math.sin(t / 160) * .25;
    for (const tr of trails) {
      if (tr.length >= 2) {
        ctx.beginPath();
        for (let i = 0; i < tr.length; i++) {
          const sx = tr[i][0] * TS + X, sy = tr[i][1] * TS + Y;
          if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
        }
        ctx.strokeStyle = `rgba(180,10,20,${.45 * pul})`; ctx.lineWidth = Math.max(4, TS * .16); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke();
      }
      for (let i = 0; i < tr.length; i++) {
        const frac = (i + 1) / tr.length, sx = tr[i][0] * TS + X, sy = tr[i][1] * TS + Y;
        const r = Math.max(2.5, TS * (.08 + frac * .1));
        ctx.fillStyle = `rgba(220,18,28,${(.25 + frac * .7) * pul})`;
        ctx.beginPath(); ctx.ellipse(sx, sy, r * 1.2, r * .8, (i * 1.3) % 3, 0, 7); ctx.fill();
        if (i % 2 === 0) {
          ctx.fillStyle = `rgba(255,60,70,${(.2 + frac * .6) * pul})`;
          ctx.beginPath(); ctx.arc(sx + r * .9, sy - r * .5, r * .42, 0, 7); ctx.fill();
        }
      }
    }
    ctx.restore();
  }
  // 🩸 Blood-red pointer arrow to nearest human
  let best = null, bd = 1e9; for (const id of WW.humans || []) { const o = P.get(id); if (!o || wwHidden(id)) continue; const d = Math.hypot(o.x - m.x, o.y - m.y); if (d < bd) { bd = d; best = o; } }
  if (!best) return;
  const a = Math.atan2(best.ry - m.ry, best.rx - m.rx), cx = m.rx * TS + X, cy = m.ry * TS + Y, r = TS * 1.3 + Math.sin(t / 140) * 5;
  ctx.save(); ctx.translate(cx + Math.cos(a) * r, cy + Math.sin(a) * r); ctx.rotate(a);
  ctx.fillStyle = '#dc1428'; ctx.strokeStyle = 'rgba(0,0,0,.75)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(TS * .5, 0); ctx.lineTo(-TS * .28, -TS * .34); ctx.lineTo(-TS * .12, 0); ctx.lineTo(-TS * .28, TS * .34); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
  sign(`🩸 ${best.name || ''} · ${Math.round(bd)} ม.`, cx, cy + TS * 1.05, { size: TS * .3, bg: 'rgba(175,14,24,.94)' });
}
const znNewbie = () => !!me?.created && Date.now() + (clockOff || 0) - me.created < 10 * 60e3;   // first 10 minutes: no zombie warning (fishing tutorial first)
function znHud() {
  if (ZN.ph === 'off' && WW.ph === 'off') { const el = $('#znBar'); if (el && !el.classList.contains('hidden')) el.classList.add('hidden'); return; }
  const el = $('#znBar'); if (!el) return;
  znList();
  if (ZN.ph === 'off' && (WW.ph === 'warn' || WW.ph === 'on')) return wwHud(el);
  if (ZN.ph !== 'warn' && ZN.ph !== 'on') { el.classList.add('hidden'); return; }
  if ((ZN.ph === 'warn' && (znSkip || znNewbie()) && !ZN.joined) || (ZN.ph === 'on' && ZN.me === 'out' && !specId)) { el.classList.add('hidden'); return; }
  const left = Math.max(0, Math.ceil(((ZN.endT || 0) - performance.now()) / 1000)), mm = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
  let title, sub;
  if (ZN.ph === 'warn') { title = `ซอมบี้บุกใน ${mm}`; sub = ZN.joined ? (me && roomOf(me.x, me.y) ? '✅ เข้าร่วมแล้ว · ⚠️ ออกจากอาคารด่วน!' : '✅ เข้าร่วมแล้ว · เตรียมวิ่งหนี!') : '⏳ กดเลือกเข้าร่วมหรือไม่เข้าร่วม'; }
  else { title = `เอาตัวรอดอีก ${mm}`; sub = ZN.me === 'alive' ? `ระลอก ${ZN.wave || 1} · ผู้รอด ${ZN.alive} คน · ห้ามให้ซอมบี้ถึงตัว!` : `คุณสลบแล้ว · ผู้รอด ${ZN.alive} คน`; }
  el.classList.remove('hidden'); el.classList.toggle('warn', ZN.ph === 'warn'); el.classList.toggle('dead', ZN.me === 'dead');
  if (ZN.ph === 'on') sub += watchTxt(ZN);
  el.innerHTML = `${zIcon(ZN.ph === 'warn' ? 0 : ZN.me === 'dead' ? 6 : 1, 24)}<div><b><span class="bN">${title}</span><span class="bT">${mm}</span></b><small class="bL">${sub}</small></div>`;
}
setInterval(znHud, 250);
function znCard(html, cls, ms) {
  const d = document.createElement('div'); d.className = 'znCard ' + (cls || ''); d.innerHTML = html; document.body.appendChild(d);
  if (ZN.ph === 'on' || ZN.ph === 'warn') ms = Math.min(ms, 2600);   // short while you need to run
  d.onclick = () => d.remove(); setTimeout(() => d.classList.add('out'), ms); setTimeout(() => d.remove(), ms + 600);
}
function znMsg(m) {
  if (m.t === 'zn') {
    const was = ZN.ph, wasIn = ZN.me === 'alive' || ZN.me === 'dead';
    if (m.ph === 'end') {
      ZN = { ph: 'off' }; znSkip = 0; znHud();
      if (!wasIn && !m.won) return;
      FX.play(m.won ? 'levelup' : 'chime');
      znWinner(m);
      return;
    }
    ZN = { ...m, endT: performance.now() + Math.max(0, m.end - (Date.now() + clockOff)) };
    if (m.ph === 'warn' && was !== 'warn') { znSkip = 0; FX.play('eventBell'); if (!me?.guest && !me?.mis && !znNewbie()) popup('🧟 <b>คืนปล่อยผีกำลังจะเริ่ม!</b><br><small><span class="bL">ต้องการเข้าร่วมเอาตัวรอดจากซอมบี้รอบนี้ไหม? (ถ้าเข้าร่วมต้องออกมานอกอาคาร)</span><span class="bS">เข้าร่วมรอบนี้ไหม? ต้องออกมานอกอาคาร</span></small>', [['✅ เข้าร่วม', 'primary', () => { znSkip = 0; send({ t: 'znjoin', ok: 1 }); }], ['ไม่เข้าร่วม', '', () => { znSkip = 1; send({ t: 'znjoin', ok: 0 }); znHud(); }]], 30000, true); }
    if (m.ph === 'on' && was === 'warn' && m.me === 'alive') znCard(`${zIcon(1, 40)}<b>พวกมันมาแล้ว!</b><p>วิ่งหนี อย่าให้ซอมบี้เข้าใกล้ · ห้ามเข้าอาคาร</p>`, '', 2600);
    znHud();
  } else if (m.t === 'zspawn') {
    const t0 = performance.now();
    for (const [area, x, y] of m.p) { zDecals.push({ area, x, y, t: t0 + Math.random() * 300, i: Math.random() < .5 ? 0 : 3 }); if (Math.random() < .3) zDecals.push({ area, x: x + .4, y: y + .2, t: t0, i: Math.random() < .5 ? 1 : 4 }); }
  } else if (m.t === 'zdie') {
    FX.play('zbite');
    if (m.why === 'in') znCard(`<img src="assets/zoverrun.webp?v=1" alt=""><b>ซอมบี้ทะลักเข้ามาในอาคาร!</b><p>คุณโดนรุมจนสลบ ฟื้นขึ้นมาที่จัตุรัส</p>`, 'overrun', 4200);
    else znCard(`${zIcon(6, 40)}<b>โดนกัด!</b><p>คุณสลบไป ฟื้นขึ้นมาที่จัตุรัส · รอบนี้อดรางวัลผู้รอด</p>`, 'bite', 3600);
  }
}
// 👁 spectating: bitten on zombie night, or sitting out werewolf night, you can watch the players still running and flip to the next one
var specId = 0, specEl = null;
function specList() {
  const ids = ZN.ph === 'on' && ZN.me === 'dead' ? ZN.ids : null;
  return ids ? ids.filter(id => id !== myId && P.has(id)) : null;
}
function specGo(d) {
  const L = specList() || []; if (!L.length) return;
  const i = L.indexOf(specId); specId = L[i < 0 ? (d > 0 ? 0 : L.length - 1) : (i + d + L.length) % L.length]; FX.play('click'); specTick();
}
let specSent = 0;
function specTick() {
  if (ZN.ph !== 'on' && !specEl && !specId) return;
  const L = specList();
  { const want = specId && L?.includes(specId) ? specId : 0; if (want !== specSent && ws?.readyState === 1) { specSent = want; send({ t: 'spec', id: want }); } }   // tell the server who we watch (survivors see 👁 counts)
  if (!L?.length) { specId = 0; specEl?.remove(); specEl = null; return; }
  if (specId && !L.includes(specId)) specId = L[0];   // the one you watched got caught: on to the next
  if (!specEl) {
    specEl = document.createElement('div'); specEl.id = 'specBar';
    specEl.innerHTML = '<button data-d="-1">◀</button><button class="nm" data-d="1"></button><button data-d="1">▶</button><button class="x" data-d="0">✖</button>';
    specEl.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.d === '0') { specId = 0; FX.play('click'); specTick(); } else specGo(+b.dataset.d); });
    document.body.appendChild(specEl);
  }
  const p = specId && P.get(specId);
  specEl.querySelector('.nm').textContent = p ? `👁 ${p.name || 'ผู้เล่น'} (${L.indexOf(specId) + 1}/${L.length})` : `👁 ดูผู้เล่นที่ยังรอด (${L.length})`;
  specEl.querySelector('.x').style.display = specId ? '' : 'none';
}
setInterval(specTick, 300);
// ☂️ an open umbrella held over the head: a coloured canopy (panels + scalloped rim), a shaft down to the hand, swaying a little
const UMB_COL = [['#e8505b', '#ffd2d5'], ['#3d7be0', '#cfe0ff'], ['#f2b705', '#fff1b8'], ['#2fb36a', '#c9f5da'], ['#8a5cf0', '#e3d6ff'], ['#ff8a3d', '#ffe0c7']];
// 🎈 a balloon on a string from the hand (or a whole bunch for the seller)
function balloonShape(x, y, r, col, sh) {
  ctx.fillStyle = col; ctx.beginPath();
  if (sh === 'h') { ctx.moveTo(x, y + r * .9); ctx.bezierCurveTo(x - r * 1.5, y - r * .1, x - r * .7, y - r * 1.3, x, y - r * .45); ctx.bezierCurveTo(x + r * .7, y - r * 1.3, x + r * 1.5, y - r * .1, x, y + r * .9); }
  else if (sh === 's') { for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .5 : r * 1.1; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } ctx.closePath(); }
  else ctx.ellipse(x, y, r * .85, r, 0, 0, 7);
  ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = Math.max(1, r * .08); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.ellipse(x - r * .3, y - r * .35, r * .18, r * .28, -.5, 0, 7); ctx.fill();
  if (!sh) { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x, y + r * .95); ctx.lineTo(x - r * .14, y + r * 1.15); ctx.lineTo(x + r * .14, y + r * 1.15); ctx.fill(); }
}
function drawBalloon(id, px, top, H, pid, t, lift = 0) {   // lift: float higher on a longer string, clear of the name tag
  const hx = px + TS * .32, hy = top + H * .5, r = TS * .26;
  const list = id === 'bunch' ? ['red', 'blue', 'yellow', 'green', 'pink', 'heart', 'purple'] : [id];
  list.forEach((k, i) => {
    const B = G.balloons?.[k]; if (!B) return;
    const sw = Math.sin(t / 700 + (+pid || 0) % 13 + i * 1.7) * TS * .12, n = list.length;
    const bx = hx + sw + (n > 1 ? (i - (n - 1) / 2) * r * 1.1 : TS * .08), by = top - lift - TS * (n > 1 ? .55 + (i % 3) * .3 : .45);
    ctx.strokeStyle = 'rgba(60,60,60,.7)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(hx, hy); ctx.quadraticCurveTo(hx + sw * .3, (hy + by) / 2, bx, by + r); ctx.stroke();
    balloonShape(bx, by, r, B.c, B.sh);
  });
}
function drawUmbrella(px, top, H, id, t, ci = -1) {
  const [c1, c2] = UMB_COL[ci >= 0 && ci < UMB_COL.length ? ci : Math.abs(+id || 0) % UMB_COL.length], r = TS * .62, cx = px + TS * .2, cy = top - TS * .04, hand = top + H * .5;
  ctx.save(); ctx.translate(cx, hand); ctx.rotate(Math.sin(t / 650 + (+id || 0)) * .05); ctx.translate(-cx, -hand);
  ctx.strokeStyle = '#2a2a2a'; ctx.lineWidth = Math.max(2, TS * .05); ctx.lineCap = 'round';   // shaft and J handle
  ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx, hand); ctx.arc(cx - TS * .07, hand, TS * .07, 0, Math.PI); ctx.stroke();
  const n = 6, rim = cy, ry = r * .66, sw = 2 * r / n, X = i => cx - r + i * sw;   // canopy: a half-dome with a scalloped rim, panels in two colours
  ctx.beginPath(); ctx.moveTo(cx - r, rim); ctx.ellipse(cx, rim, r, ry, 0, Math.PI, 2 * Math.PI);
  for (let i = n - 1; i >= 0; i--) ctx.quadraticCurveTo(X(i) + sw / 2, rim - TS * .07, X(i), rim);
  ctx.closePath(); ctx.fillStyle = c1; ctx.fill();
  ctx.save(); ctx.clip(); ctx.fillStyle = c2;
  for (let i = 1; i < n; i += 2) { ctx.beginPath(); ctx.moveTo(cx, rim - ry); ctx.lineTo(X(i), rim + 2); ctx.lineTo(X(i + 1), rim + 2); ctx.closePath(); ctx.fill(); }
  ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.ellipse(cx - r * .35, rim - ry * .55, r * .2, ry * .14, -.6, 0, 7); ctx.fill();   // shine
  ctx.restore();
  ctx.strokeStyle = 'rgba(0,0,0,.45)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(cx - r, rim); ctx.ellipse(cx, rim, r, ry, 0, Math.PI, 2 * Math.PI);
  for (let i = n - 1; i >= 0; i--) ctx.quadraticCurveTo(X(i) + sw / 2, rim - TS * .07, X(i), rim);
  ctx.stroke();
  ctx.fillStyle = '#2a2a2a'; ctx.beginPath(); ctx.arc(cx, rim - ry - TS * .02, TS * .04, 0, 7); ctx.fill();   // tip
  ctx.restore();
}
const DISG_HAIR = ['black', 'brown', 'black', 'silver', 'brown'], DISG_SHIRT = ['white', 'blue', 'green', 'red', 'yellow', 'black'];
// ☠️ in the toxic forest a player with a PPE suit is drawn in it (assets/ppe1-3.webp: 120x112 frames, rows front / back / side walk / pickaxe swing)
const PPEI = [];
function drawPPE(p, px, py, H, view, frame, left, t) {
  if (areaOf(p.x, p.y)?.id !== 'toxic') return false;
  let lv = p.id === myId ? Object.keys(me?.inv || {}).reduce((b, k) => { const m = /^gr_ppe_(\d+)$/.exec(k); return m ? Math.max(b, +m[1]) : b; }, 0) : p.pp || 0;
  lv = Math.min(3, lv); if (!lv) return false;
  const im = PPEI[lv] || (PPEI[lv] = Object.assign(new Image(), { src: `assets/ppe${lv}.webp?v=1` })); if (!im.complete || !im.naturalWidth) return false;
  const sw = performance.now() - (p.swT || 0), swing = sw < 360;
  const row = swing ? 3 : view === 'front' ? 0 : view === 'back' ? 1 : 2, col = swing ? Math.min(2, Math.floor(sw / 120)) : [0, 1, 0, 2][frame % 4];
  const fh = H / .86, fw = fh * 120 / 112, flip = swing ? p.swF : left;
  ctx.save(); ctx.translate(Math.round(px), 0); if (flip) ctx.scale(-1, 1);
  ctx.drawImage(im, col * 120, row * 112, 120, 112, Math.round(-fw / 2), Math.round(py - fh), Math.round(fw), Math.round(fh)); ctx.restore();
  return true;
}

// ✨ v37 bespoke Canvas 2D RPG Walking Aura system (ground glow ring + world-space footstep trail + 3D orbiting particles)
function _auStar4(x, y, r, rot, col, core = '#fff') {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  ctx.fillStyle = col; ctx.beginPath();
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, d = i % 2 ? r * .24 : r; i ? ctx.lineTo(Math.cos(a) * d, Math.sin(a) * d) : ctx.moveTo(Math.cos(a) * d, Math.sin(a) * d); }
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = core; ctx.beginPath(); ctx.arc(0, 0, r * .22, 0, 7); ctx.fill();
  ctx.restore();
}
function _auPetal(x, y, sz, rot, al) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.globalAlpha = al;
  const g = ctx.createLinearGradient(0, -sz, 0, sz); g.addColorStop(0, '#ffe4f0'); g.addColorStop(1, '#ff6ea8');
  ctx.fillStyle = g; ctx.beginPath();
  ctx.moveTo(0, sz * .85);
  ctx.bezierCurveTo(-sz * .95, sz * .2, -sz * .8, -sz * .9, -sz * .18, -sz * .7);
  ctx.lineTo(0, -sz * .45); ctx.lineTo(sz * .18, -sz * .7);
  ctx.bezierCurveTo(sz * .8, -sz * .9, sz * .95, sz * .2, 0, sz * .85);
  ctx.fill(); ctx.restore();
}
// ⚡ aura pictures drawn once per tile size, then only stamped (was ~4 ms a frame on a phone)
const _auC = {};
function _auImg(k, w, h, draw) {
  const z = TS * DPR, c = _auC[k]; if (c && c.z === z) return c.cv;
  const cv = document.createElement('canvas'); cv.width = Math.ceil(w * DPR); cv.height = Math.ceil(h * DPR);
  const g = cv.getContext('2d'); g.scale(DPR, DPR); draw(g); _auC[k] = { z, cv }; return cv;
}
function _auCoin(x, y, r, spin, al) {
  const R = TS * .18, im = _auImg('coin', R * 2, R * 2, g => {
    g.translate(R, R); g.fillStyle = '#d48806'; g.beginPath(); g.arc(0, 0, R, 0, 7); g.fill();
    g.fillStyle = '#ffd94a'; g.beginPath(); g.arc(0, 0, R * .82, 0, 7); g.fill();
    g.strokeStyle = '#fff5b8'; g.lineWidth = Math.max(1, R * .16); g.beginPath(); g.arc(0, 0, R * .55, 0, 7); g.stroke();
    g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.ellipse(-R * .25, -R * .25, R * .22, R * .12, -.6, 0, 7); g.fill();
  }), sx = Math.max(.18, Math.abs(Math.cos(spin)));
  const a0 = ctx.globalAlpha; ctx.globalAlpha = a0 * al; ctx.drawImage(im, x - r * sx, y - r, r * 2 * sx, r * 2); ctx.globalAlpha = a0;
}
// 💸 luxury auras (defs from the server: G.auraFx): each has its own drawn look, stamped from pictures cached per tile size
// back = turning magic circle on the ground + what drops behind you; front = what floats around / above the body
const luxAura = au => au && au.startsWith('lux_') && G.auraFx?.[au] || null;
const LUX = {
  lux_rose: { c: [255, 60, 100], c2: '#ffd1dc', pts: 8 },
  lux_gem: { c: [90, 220, 255], c2: '#e8fbff', pts: 6 },
  lux_fire: { c: [255, 120, 30], c2: '#fff1a8', pts: 10 },
  lux_crown: { c: [255, 200, 40], c2: '#fff6cc', pts: 12 },
};
const _rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
function luxSigil(id) {   // a magic circle: glow, two rings, a star of `pts` points, small marks round the edge
  const L = LUX[id], R = TS * .95;
  return _auImg('lxs_' + id, R * 2, R * 2, g => {
    g.translate(R, R);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, R); gr.addColorStop(0, _rgba(L.c, .5)); gr.addColorStop(.6, _rgba(L.c, .18)); gr.addColorStop(1, _rgba(L.c, 0));
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, R, 0, 7); g.fill();
    g.strokeStyle = _rgba(L.c, .95); g.lineWidth = Math.max(1.5, TS * .045);
    g.beginPath(); g.arc(0, 0, R * .86, 0, 7); g.stroke();
    g.lineWidth = Math.max(1, TS * .025); g.beginPath(); g.arc(0, 0, R * .7, 0, 7); g.stroke();
    g.beginPath(); for (let k = 0; k <= L.pts; k++) { const a = k * 2 * Math.PI / L.pts * 2, x = Math.cos(a) * R * .7, y = Math.sin(a) * R * .7; k ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
    g.fillStyle = L.c2; for (let k = 0; k < L.pts * 2; k++) { const a = k * Math.PI / L.pts; g.beginPath(); g.arc(Math.cos(a) * R * .78, Math.sin(a) * R * .78, Math.max(1, TS * (k % 2 ? .018 : .032)), 0, 7); g.fill(); }
  });
}
function luxPetal(x, y, sz, rot, al) {   // 🌹 deep red petal
  const S = TS * .2, im = _auImg('lxpet', S * 2, S * 2, g => {
    g.translate(S, S); const gr = g.createLinearGradient(0, -S, 0, S); gr.addColorStop(0, '#ff9fb4'); gr.addColorStop(.5, '#e8193f'); gr.addColorStop(1, '#8a0020');
    g.fillStyle = gr; g.beginPath(); g.moveTo(0, S * .85); g.bezierCurveTo(-S * .95, S * .2, -S * .8, -S * .9, 0, -S * .55); g.bezierCurveTo(S * .8, -S * .9, S * .95, S * .2, 0, S * .85); g.fill();
    g.strokeStyle = 'rgba(120,0,30,.5)'; g.lineWidth = Math.max(.8, S * .06); g.beginPath(); g.moveTo(0, S * .7); g.lineTo(0, -S * .3); g.stroke();
  });
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.globalAlpha = al; ctx.drawImage(im, -sz, -sz, sz * 2, sz * 2); ctx.restore();
}
function luxGem(x, y, sz, spin, al) {   // 💎 faceted diamond, turning (narrower when edge-on)
  const S = TS * .22, im = _auImg('lxgem', S * 2, S * 2, g => {
    g.translate(S, S); const top = -S * .45, mid = -S * .05, bot = S * .9, w = S * .85;
    const f = (pts, c) => { g.fillStyle = c; g.beginPath(); pts.forEach(([a, b], k) => k ? g.lineTo(a, b) : g.moveTo(a, b)); g.fill(); };
    f([[-w * .55, top], [w * .55, top], [w, mid], [-w, mid]], '#c9f6ff');
    f([[-w * .55, top], [0, top], [-w * .3, mid], [-w, mid]], '#9eeaff');
    f([[-w, mid], [w, mid], [0, bot]], '#3fc4ef'); f([[-w, mid], [-w * .2, mid], [0, bot]], '#1b8fc4'); f([[w * .35, mid], [w, mid], [0, bot]], '#7fdcff');
    g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = Math.max(.8, S * .05); g.beginPath(); g.moveTo(-w * .55, top); g.lineTo(w * .55, top); g.lineTo(w, mid); g.lineTo(0, bot); g.lineTo(-w, mid); g.closePath(); g.stroke();
  }), sx = Math.max(.15, Math.abs(Math.cos(spin)));
  const a0 = ctx.globalAlpha; ctx.globalAlpha = a0 * al; ctx.drawImage(im, x - sz * sx, y - sz, sz * 2 * sx, sz * 2); ctx.globalAlpha = a0;
}
function luxFlame(x, y, h, al, k) {   // 🔥 one flame tongue (bottom at x,y), 3 cached shapes
  const W = TS * .24, H = TS * .6, im = _auImg('lxfl' + k, W * 2, H, g => {
    const gr = g.createLinearGradient(0, H, 0, 0); gr.addColorStop(0, 'rgba(255,60,0,.95)'); gr.addColorStop(.45, 'rgba(255,150,20,.9)'); gr.addColorStop(.8, 'rgba(255,235,120,.75)'); gr.addColorStop(1, 'rgba(255,255,220,0)');
    g.fillStyle = gr; const b = k * .12; g.beginPath(); g.moveTo(W, 0); g.bezierCurveTo(W * (1.5 + b), H * .35, W * 1.9, H * .7, W, H); g.bezierCurveTo(W * .1, H * .7, W * (.5 - b), H * .35, W, 0); g.fill();
    g.fillStyle = 'rgba(255,255,200,.7)'; g.beginPath(); g.ellipse(W, H * .78, W * .3, H * .16, 0, 0, 7); g.fill();
  });
  const a0 = ctx.globalAlpha; ctx.globalAlpha = a0 * al; ctx.drawImage(im, x - W * h, y - H * h, W * 2 * h, H * h); ctx.globalAlpha = a0;
}
function luxBack(au, tr, px, py, X, Y, t, w) {
  const L = LUX[au]; if (!L) return;
  const pulse = 1 + Math.sin(t / 380) * .05, sg = luxSigil(au), R = TS * .95;
  if (w & 1) { ctx.save(); ctx.translate(px, py); ctx.scale(pulse, .38 * pulse); ctx.rotate(t / (au === 'lux_fire' ? 900 : 2200)); ctx.globalAlpha = .9; ctx.drawImage(sg, -R, -R, R * 2, R * 2); ctx.restore(); }
  for (const q of tr) {   // what drops behind you while walking
    const age = (t - q.t) / 750, life = 1 - age; if (life <= 0) continue;
    const qx = q.x * TS + X, qy = q.y * TS + Y + TS * .2;
    if (au === 'lux_rose') luxPetal(qx + Math.sin(q.s + age * 5) * TS * .2, qy - age * TS * .3, TS * .14 * (.6 + life * .4), q.s + age * 5, life);
    else if (au === 'lux_gem') { const bz = Math.abs(Math.sin(age * 8 + q.s)) * TS * .2 * life; luxGem(qx, qy - bz, TS * .16 * (.6 + life * .4), q.s + t / 160, life); _auStar4(qx + TS * .1, qy - bz - TS * .12, TS * .12 * life, q.s, `rgba(230,252,255,${life.toFixed(2)})`); }
    else if (au === 'lux_fire') luxFlame(qx + Math.sin(q.s) * TS * .1, qy + TS * .05, .55 * life + .2, life * .9, (q.s * 3 | 0) % 3);
    else { ctx.fillStyle = `rgba(255,215,60,${(life * .9).toFixed(2)})`; for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(qx + Math.cos(q.s + k * 2) * TS * .15, qy - age * TS * .5 - k * TS * .05, TS * .035 * life + 1, 0, 7); ctx.fill(); } }
  }
  if (au === 'lux_fire' && w & 1) {   // a ring of flames on the ground, back half (the front half is drawn over the body)
    for (let k = 0; k < 10; k++) { const a = k * .628 + t / 900, sy = Math.sin(a); if (sy > 0) continue; const fl = .75 + .25 * Math.sin(t / 90 + k * 1.7);
      luxFlame(px + Math.cos(a) * TS * .62, py + sy * TS * .22, fl, .85, k % 3); }
  }
  if (au === 'lux_crown' && w & 2) {   // three golden light pillars rising from the circle
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 3; k++) { const a = k * 2.09 + t / 2200, ph = (t / 1400 + k / 3) % 1, x = px + Math.cos(a) * TS * .6, y = py + Math.sin(a) * TS * .22, h = TS * (1.1 + ph * .6);
      const gr = ctx.createLinearGradient(0, y, 0, y - h); gr.addColorStop(0, `rgba(255,215,80,${(.55 * (1 - ph)).toFixed(2)})`); gr.addColorStop(1, 'rgba(255,215,80,0)');
      ctx.fillStyle = gr; ctx.fillRect(x - TS * .06, y - h, TS * .12, h); }
    ctx.restore();
  }
}
function luxFront(au, px, py, t, w) {
  const L = LUX[au]; if (!L) return; const T = t / 1000;
  if (au === 'lux_fire' && w & 1) for (let k = 0; k < 10; k++) {   // front half of the flame ring
    const a = k * .628 + t / 900, sy = Math.sin(a); if (sy <= 0) continue; const fl = .75 + .25 * Math.sin(t / 90 + k * 1.7);
    luxFlame(px + Math.cos(a) * TS * .62, py + sy * TS * .22, fl, .9, k % 3); }
  if (!(w & 2)) return;
  if (au === 'lux_rose') {   // petals spiral up round the body, little hearts pop
    for (let k = 0; k < 7; k++) { const ph = (T * .45 + k / 7) % 1, a = ph * 9 + k, s = Math.sin(a); if (s < -.2) continue;
      luxPetal(px + Math.cos(a) * TS * .5, py - TS * (.15 + ph * 1.3) + s * TS * .08, TS * .18, a * 2, Math.sin(ph * Math.PI)); }
    const hp = (T * .8) % 1; ctx.fillStyle = `rgba(255,70,110,${(1 - hp).toFixed(2)})`; const hx = px + TS * .38, hy = py - TS * (1 + hp * .5), r = TS * .1;
    ctx.beginPath(); ctx.moveTo(hx, hy + r); ctx.bezierCurveTo(hx - r * 2, hy - r * .5, hx - r * .6, hy - r * 2, hx, hy - r * .6); ctx.bezierCurveTo(hx + r * .6, hy - r * 2, hx + r * 2, hy - r * .5, hx, hy + r); ctx.fill();
  } else if (au === 'lux_gem') {   // glints flash round the body (no orbiting gems: user-set 17 Dec)
    for (let k = 0; k < 4; k++) { const tw = Math.pow(Math.max(0, Math.sin(T * 3.4 + k * 2.2)), 4); if (tw < .1) continue; _auStar4(px + Math.cos(k * 1.7) * TS * .45, py - TS * (.45 + k * .22), TS * .2 * tw, k, 'rgba(190,240,255,' + tw.toFixed(2) + ')'); }
  } else if (au === 'lux_fire') {   // embers rising
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 6; k++) { const ph = (T * .6 + k / 6) % 1; ctx.fillStyle = `rgba(255,${150 + k * 15 | 0},40,${(1 - ph).toFixed(2)})`; ctx.beginPath(); ctx.arc(px + Math.sin(k * 2.3 + T * 2) * TS * .45, py - ph * TS * 1.6, TS * .035 * (1 - ph) + 1, 0, 7); ctx.fill(); }
    ctx.restore();
  } else if (au === 'lux_crown') {   // gold sparkles round the body (no crown over the head: user-set 17 Dec)
    for (let k = 0; k < 4; k++) { const tw = Math.pow(Math.max(0, Math.sin(T * 3 + k * 2.1)), 4); if (tw < .1) continue; _auStar4(px + Math.cos(k * 1.9) * TS * .42, py - TS * (.4 + k * .24), TS * .16 * tw, k, 'rgba(255,220,90,' + tw.toFixed(2) + ')'); }
  }
}
// 👀 try an aura on for 10 s (only you see it, nothing is bought)
let TRYAU = null; const auOf = p => TRYAU && p.id === myId && performance.now() < TRYAU.t ? TRYAU.id : p.au;
function drawWalkAuraBack(p, px, py, X, Y, t, w) {   // w: the places it has (fxplace.js): 1 the ring at the feet, 2 round the body, 4 the trail
  const au = auOf(p);
  const tr = (p._auTr ||= []), wx = p.rx ?? p.x, wy = p.ry ?? p.y;
  const last = tr[tr.length - 1];
  if (!(w & 4)) tr.length = 0;
  else if (!last || Math.hypot(wx - last.x, wy - last.y) > .24) {
    tr.push({ x: wx, y: wy, t, s: Math.random() * 6.28 });
    if (tr.length > 8) tr.shift();
  }
  while (tr.length && t - tr[0].t > 750) tr.shift();
  ctx.save();
  if (au === 'rainbow' && tr.length > 1) {
    ctx.lineCap = 'round';
    for (let i = 1; i < tr.length; i++) {
      const a = tr[i - 1], b = tr[i], life = 1 - (t - b.t) / 750; if (life <= 0) continue;
      ctx.strokeStyle = `hsla(${((t * .18) + i * 32) % 360},95%,65%,${(life * .55).toFixed(2)})`;
      ctx.lineWidth = Math.max(2, TS * .22 * life);
      ctx.beginPath(); ctx.moveTo(a.x * TS + X, a.y * TS + Y + TS * .24); ctx.lineTo(b.x * TS + X, b.y * TS + Y + TS * .24); ctx.stroke();
    }
  } else {
    for (const q of tr) {
      const age = (t - q.t) / 750, life = 1 - age; if (life <= 0) continue;
      const qx = q.x * TS + X + Math.sin(q.s + age * 4) * TS * .14, qy = q.y * TS + Y + TS * .2 - age * TS * .24;
      if (au === 'sakura') _auPetal(qx, qy, TS * .13 * (.6 + life * .4), q.s + age * 4, life * .8);
      else if (au === 'firefly') {
        ctx.fillStyle = `rgba(195,255,95,${(life * .32).toFixed(2)})`; ctx.beginPath(); ctx.arc(qx, qy, TS * .18 * life, 0, 7); ctx.fill();
        ctx.fillStyle = `rgba(255,252,180,${(life * .85).toFixed(2)})`; ctx.beginPath(); ctx.arc(qx, qy, TS * .08 * life, 0, 7); ctx.fill();
      } else if (au === 'sparkle') {
        _auStar4(qx, qy, TS * .17 * life, q.s + age * 2, `rgba(95,235,255,${(life * .85).toFixed(2)})`);
      } else if (au === 'coin') {   // 🪙 coins dropped behind you bounce and glint
        const bz = Math.abs(Math.sin(age * 7 + q.s)) * TS * .16 * life;
        _auCoin(qx, qy + age * TS * .2 - bz, TS * .12 * (.6 + life * .4), q.s + t / 120, life);
        if ((q.s * 10 | 0) % 2) _auStar4(qx + TS * .1, qy - bz - TS * .1, TS * .12 * life, q.s, `rgba(255,248,200,${(life * .9).toFixed(2)})`);
      }
    }
  }
  const pulse = 1 + Math.sin(t / 340) * .07, rx = TS * .54 * pulse, ry = TS * .2 * pulse;
  if (au === 'coin') {   // 👑 the priciest aura: a turning golden sunburst + glow under the feet
    const F = TS * 1.15, sun = _auImg('sun', F * 2, F * 2, g => {
      g.translate(F, F); const gr = g.createRadialGradient(0, 0, 0, 0, 0, TS * 1.1); gr.addColorStop(0, 'rgba(255,230,120,.55)'); gr.addColorStop(.5, 'rgba(255,190,40,.22)'); gr.addColorStop(1, 'rgba(255,170,0,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(0, 0, TS * 1.1, 0, 7); g.fill();
      for (let i = 0; i < 12; i++) { g.rotate(Math.PI / 6); g.fillStyle = `rgba(255,215,90,${i % 2 ? .18 : .32})`; g.beginPath(); g.moveTo(0, 0); g.lineTo(TS * (i % 2 ? .8 : 1.15), -TS * .09); g.lineTo(TS * (i % 2 ? .8 : 1.15), TS * .09); g.fill(); }
    });
    if (w & 1) { ctx.save(); ctx.translate(px, py); ctx.scale(pulse, .36 * pulse); ctx.rotate(t / 1600); ctx.drawImage(sun, -F, -F, F * 2, F * 2); ctx.restore(); }
    // ✨ a god's halo: a glowing golden wheel turning behind the body
    const hy = py - TS * 1.15, R = TS * 1.0, H = R * 1.25, halo = _auImg('halo', H * 2, H * 2, g => {
      g.translate(H, H); const hg = g.createRadialGradient(0, 0, 0, 0, 0, H);
      hg.addColorStop(0, 'rgba(255,240,170,.5)'); hg.addColorStop(.55, 'rgba(255,205,60,.28)'); hg.addColorStop(1, 'rgba(255,180,0,0)');
      g.fillStyle = hg; g.beginPath(); g.arc(0, 0, H, 0, 7); g.fill();
      for (let i = 0; i < 16; i++) { g.rotate(Math.PI / 8); g.fillStyle = `rgba(255,235,150,${i % 2 ? .14 : .26})`; g.beginPath(); g.moveTo(0, 0); g.lineTo(R * 1.15, -TS * .05); g.lineTo(R * 1.15, TS * .05); g.fill(); }
      g.strokeStyle = 'rgba(255,214,80,.6)'; g.lineWidth = Math.max(1.5, TS * .05); g.beginPath(); g.arc(0, 0, R, 0, 7); g.stroke();
    });
    if (w & 2) { ctx.save(); ctx.translate(px, hy); ctx.rotate(-t / 3000); ctx.drawImage(halo, -H, -H, H * 2, H * 2); ctx.restore(); }
  }
  if (luxAura(au)) { luxBack(au, tr, px, py, X, Y, t, w); ctx.restore(); return; }
  if (!(w & 1)) return ctx.restore();
  const col = au === 'sakura' ? '255,130,185' : au === 'firefly' ? '205,255,105' : au === 'sparkle' ? '95,230,255' : au === 'coin' ? '255,200,50' : null;
  const h0 = (t * .14) % 360;
  ctx.fillStyle = col ? `rgba(${col},.22)` : `hsla(${h0},95%,65%,.24)`;
  ctx.beginPath(); ctx.ellipse(px, py, rx * 1.1, ry * 1.15, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = col ? `rgba(${col},.55)` : `hsla(${h0},95%,70%,.65)`;
  ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(px, py, rx * .85, ry * .85, 0, 0, 7); ctx.stroke();
  ctx.restore();
}
function drawWalkAuraFront(p, px, py, t, w) {
  const au = auOf(p);
  if (luxAura(au)) return luxFront(au, px, py, t, w);
  if (!(w & 2)) return;
  ctx.save();
  const baseT = t / 1000;
  if (au === 'sakura') {
    for (let i = 0; i < 3; i++) {
      const a = baseT * 1.7 + i * 2.09, ox = Math.cos(a) * TS * .55, oy = -TS * (.35 + ((baseT * .55 + i * .33) % 1) * .9) + Math.sin(a * 2) * TS * .08;
      _auPetal(px + ox, py + oy, TS * .13, a * 1.6, .85);
    }
  } else if (au === 'firefly') {
    for (let i = 0; i < 4; i++) {
      const a = baseT * (1.3 + i * .18) + i * 1.57;
      const fx = px + Math.sin(a) * TS * (.4 + (i % 2) * .2), fy = py - TS * (.35 + i * .22) + Math.cos(a * 1.6) * TS * .16;
      const blink = .55 + .45 * Math.sin(baseT * 5 + i * 2.1);
      ctx.fillStyle = `rgba(195,255,95,${(blink * .35).toFixed(2)})`; ctx.beginPath(); ctx.arc(fx, fy, TS * .18 * blink, 0, 7); ctx.fill();
      ctx.fillStyle = `rgba(255,255,205,${blink.toFixed(2)})`; ctx.beginPath(); ctx.arc(fx, fy, TS * .08 * blink, 0, 7); ctx.fill();
    }
  } else if (au === 'sparkle') {
    for (let i = 0; i < 4; i++) {
      const a = baseT * 1.4 + i * 1.57, tw = Math.pow(Math.max(0, Math.sin(baseT * 3.8 + i * 1.7)), 2);
      if (tw < .15) continue;
      _auStar4(px + Math.cos(a) * TS * (.44 + (i % 2) * .16), py - TS * (.3 + i * .24) + Math.sin(a) * TS * .08, TS * .2 * tw, baseT + i, `rgba(110,238,255,${(.9 * tw).toFixed(2)})`);
    }
  } else if (au === 'rainbow') {
    for (let i = 0; i < 3; i++) {
      const a = baseT * 2.1 + i * 2.09;
      _auStar4(px + Math.cos(a) * TS * .52, py - TS * (.38 + i * .28) + Math.sin(a * 2) * TS * .08, TS * .17, a, `hsla(${(baseT * 140 + i * 120) % 360},95%,68%,.9)`);
    }
  } else if (au === 'coin') {   // 👑 coins gush up from the feet and rain back down, golden rings rise, glints around the head
    for (let i = 0; i < 2; i++) {
      const ph = (baseT * .7 + i * .5) % 1;
      ctx.strokeStyle = `rgba(255,214,80,${((1 - ph) * .7).toFixed(2)})`; ctx.lineWidth = Math.max(1.5, TS * .06 * (1 - ph));
      ctx.beginPath(); ctx.ellipse(px, py - TS * ph * 1.5, TS * (.55 - ph * .15), TS * (.2 - ph * .05), 0, 0, 7); ctx.stroke();
    }
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 4; i++) {
      const tw = Math.pow(Math.max(0, Math.sin(baseT * 4.2 + i * 1.9)), 3); if (tw < .1) continue;
      const a = i * 1.57 + baseT * .8;
      _auStar4(px + Math.cos(a) * TS * .5, py - TS * (1.1 + (i % 2) * .35) + Math.sin(a) * TS * .1, TS * .24 * tw, a, `rgba(255,240,170,${tw.toFixed(2)})`);
    }
  }
  ctx.restore();
}
// 👤 your own character stands out on a phone screen (18 Dec): tune these numbers
const ME_SHADOW = .5;            // ground shadow: darkness in the middle (fades to 0 at the edge)
const ME_SHADOW_RX = .46;        // ground shadow: half-width, in tiles
const ME_SHADOW_RY = .17;        // ground shadow: half-height, in tiles
const ME_RIM = .55;             // thin dark outline round your sprite (0 = off; public/vehicles.js rimOf)
const ME_LIFT = .14;             // brightness: the sprite drawn again with 'lighter' at this alpha (~+14%, no ctx.filter)
const ME_GLOW = .14;             // night glow: strength at full dark
const ME_GLOW_R = 1.9;           // night glow: radius, in tiles
const ME_GLOW_RGB = '255,235,190';   // night glow: warm white
function meShadow(px, py) {   // a soft black oval under the feet (a cached radial-gradient picture, drawn in place)
  const g = glowImg('28,20,40', 32), rx = TS * ME_SHADOW_RX, ry = TS * ME_SHADOW_RY, a = ctx.globalAlpha;
  ctx.globalAlpha = ME_SHADOW; ctx.drawImage(g, px - rx, py - ry, rx * 2, ry * 2); ctx.globalAlpha = a;
}
function meGlow(X, Y, dark) {   // called after the night darkness: a faint warm light round you
  const m = P.get(myId); if (!m || ME_GLOW <= 0) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  glowAt(glowImg(ME_GLOW_RGB, TS * ME_GLOW_R), m.rx * TS + X, (m.ry - .45) * TS + Y, ME_GLOW * Math.min(1, dark * 1.6));
  ctx.restore();
}
function drawPlayer(p, X, Y, t) {
  if (WW.ph === 'on' && p.id !== myId && wwHidden(p.id) && !p._disg) {   // 🎭 in disguise: drawn as a plain townsperson, no name, no balloon
    const keep = { lk: p.lk, of: p.of, bl: p.bl, dye: p.dye, adm: p.adm, wg: p.wg }, id = Math.abs(+p.id || 0);
    Object.assign(p, { lk: { hair: DISG_HAIR[id % 5], shirt: DISG_SHIRT[id % 6], pants: 'gray' }, of: '', bl: '', dye: 0, adm: false, wg: 0, _disg: 1 });
    try { drawPlayer(p, X, Y, t); } finally { Object.assign(p, keep); p._disg = 0; }
    return;
  }
  if (p.zb) return drawZombie(p, X, Y, t);
  if (p.hg) return drawHGhost(p, X, Y, t);
  if (p.wwm || WW.ph === 'on' && WW.wolves?.includes(p.id)) return drawWolf(p, X, Y, t, p.id === WW.wolf ? 1.05 : p.wwm ? .78 : .9);
  if (!chImg) return drawPlayerPixel(p, X, Y, t);
  const snap = v => Math.round(v * DPR) / DPR;
  const fo = p.pose === 'fun' && p.fn ? funPos(p) : null;   // on a park ride: drawn where the ride carries them
  const px0 = snap(fo ? fo.x * TS + X : (p.rx + (p.ox || 0) + dkSway(p, t)) * TS + X), py0 = snap(fo ? (fo.y - fo.lift) * TS + Y : (p.ry + (p.oy || 0)) * TS + Y + TS * .32) - (p.fl && !fo ? TS * (.8 + Math.sin(t / 260) * .08) : 0);
  const pose = p.pose, lying = pose === 'bed' || pose === 'hosp' || pose === 'veg', sitting = pose === 'seat' || pose === 'chair' || pose === 'rest' || pose === 'beg' || pose === 'jail' || pose === 'study' || !!fo?.sit;
  const RV = p.veh && !lying && !sitting && G.shop?.vehicles?.[p.veh] && !roomOf(p.x, p.y) ? G.shop.vehicles[p.veh] : null;
  const winged = wgOf(p) && wingsReady() && !lying && !fo && pose !== 'gym';
  // ✨ one effect in one place (fxplace.js): what is on right now → the places each one gets. In the air no ring, no walking aura, no mayor's (user-set 22 Dec); in a car or lying down no outfit light
  const { m: fxM, o: fxO, a: fxA, w: fxW } = fxShare(fxTry(p) || p.fx, p.mayo && !p.fl && !fo && !lying && !p._disg ? 3 : 0, RV || lying || p.crowd || fo && p.of === MASK_OF ? 0 : fxOutfit(p) & (p.fl ? 6 : 7), auOf(p) && !p.fl && !fo && !p.npc && !p._disg ? 7 : 0, winged && !RV ? 4 : 0);
  if (fxA) drawWalkAuraBack(p, px0, py0, X, Y, t, fxA);
  if (px0 < -80 || py0 < -140 || px0 > VW + 80 || py0 > VH + 140) return;
  const ang = (p.f / 8) * Math.PI * 2 - Math.PI, cx = Math.cos(ang), cy = Math.sin(ang);
  // facing from the 8-way index with hysteresis: on a diagonal keep the current facing if it is one of
  // the two neighbours, so a wobbling joystick does not flip the view (head turning) every frame
  const CARD = { 0: 'left', 2: 'up', 4: 'right', 6: 'down' }, DIAG = { 1: ['left', 'up'], 3: ['up', 'right'], 5: ['right', 'down'], 7: ['down', 'left'] };
  const f8 = ((p.f | 0) % 8 + 8) % 8;
  let dir = CARD[f8] || (DIAG[f8].includes(p.view) ? p.view : DIAG[f8].find(d => d === 'up' || d === 'down'));
  if (CARD[f8] && p.view && p.view !== dir && performance.now() - (p.viewT || 0) < 120) dir = p.view;   // tiny debounce
  if (dir !== p.view) { p.view = dir; p.viewT = performance.now(); }
  if (sitting || lying) dir = (pose === 'seat' && seatFace(p)) || 'down';
  if (fo?.back) dir = 'up';
  const moving = !sitting && !lying && (p.id === myId ? meMoving : Math.hypot(p.x - p.rx, p.y - p.ry) > .02);
  p.walk = (p.walk || 0) + (moving ? (p.id === myId && running ? .34 : .2) * FDT * 60 : 0);
  const glide = winged && !p.fl && !p.veh && !pose; p._wl = glide ? (p._wl || 0) + ((moving ? 1 : 0) - (p._wl || 0)) * Math.min(1, FDT * 7) : 0;   // 🕊️ wings: the walk turns into a glide just over the ground (public/wings.js)
  if (p._w0 === 0 && winged) wingOpen(p, t); p._w0 = winged ? 1 : 0;
  const frame = moving && p._wl < .5 ? Math.floor(p.walk / 1.4) % 4 : 0, bob = 0;   // the step frames already move; an extra bounce made the sprite shake
  const view = dir === 'down' ? 'front' : dir === 'up' ? 'back' : 'side';
  const k = TS * 1.55 / CH_REF * (p.small || 1), H = CH_REF * k;
  let px = px0, py = py0;
  const bed = lying && bedUnder(p), floor = pose === 'rest' || pose === 'beg' || pose === 'jail';
  if (pose === 'seat' && !fo) { py -= TS * (view === 'back' ? .3 : view === 'side' ? .26 : .42); if (view === 'side') px += TS * (dir === 'left' ? .14 : -.14); }   // on a bench: sit up on the seat, not on the ground in front of it
  const rvW = RV ? RV.kind !== 'moto' ? (view === 'side' ? 1.2 : .75) : view === 'side' ? .8 : .4 : 0;   // the ride's shadow, half its width
  if (p.fl && !fo) softShadow(px0, py0 + TS * .84, TS * (rvW || .36), TS * (RV ? .2 : .13), .4);   // 🕊️ admin flying: the shadow stays on the ground
  if (!fo?.high && !fo?.swim && !p.fl && !bed && pose !== 'seat') { const rx = TS * (lying ? .55 : rvW || .32); sunShadow(px, py, TS * 1.5, rx); if (p.id === myId && !RV && !lying) meShadow(px, py); softShadow(px, py, rx * 1.3, TS * .17, .4); softShadow(px, py, rx * .7, TS * .08, .35); }   // soft shadow + a darker core right under the feet
  // A short heel mark behind each stride. Running leaves a longer trail.
  if (moving && p.id === myId && !p.fl && !glide && !fo && !RV && !pose && !ECO && !FX_LOW && !townMotion.matches && drawArea?.id === 'town') {
    const phase = p.walk / 2.8, side = Math.floor(phase) % 2 ? 1 : -1;
    const reach = (running ? .56 : .34) * TS, offset = side * TS * .12;
    ctx.save();
    ctx.globalAlpha *= .38 * (1 - phase % 1);
    ctx.fillStyle = wd?.ev?.id === 'rain' ? '#dbf6ff' : '#775235';
    ctx.beginPath();
    ctx.ellipse(px - cx * reach - cy * offset, py - cy * reach + cx * offset, TS * .11, TS * .055, ang, 0, 7);
    ctx.fill();
    ctx.restore();
  }
  if (fxM) drawMayorFx(px, py, H, performance.now(), RV ? (view === 'side' ? 1.25 : .8) : 0, false, fxM);   // 🏛️ the elected mayor: gold ring + gold flames
  const fk = fo && fo.s.k, fcol = fo && (fo.car || RIDE_COL[(+String(p.fn).split(':')[1] || 0) % RIDE_COL.length]);
  if (fo && (fk === 'ferris' || fk === 'coaster' || fk === 'bumper' || fk === 'carousel')) drawSeatProp(fk, px, py + (fk === 'carousel' ? 0 : TS * .1), fk === 'coaster' ? '#ffd45e' : fcol, fo);
  if (RV) {
    const top0 = py - (RV.mount && SEAT_IN[p.veh] ? TS * .19 + (SEAT_IN[p.veh][view] || SEAT_IN[p.veh].side)[1] * vehH(p.veh, view) + H * .97 : RV.kind !== 'moto' ? vehH(p.veh, view) + TS * (RV.kind === 'heli' ? 1.35 : .15) : H * .97 + TS * (p.veh === 'escoot' ? .12 : p.veh === 'sleigh' ? .55 : .32));
    VEH_HUE = p.vc || 0; drawRide(p, RV, px, py, k, view, dir); VEH_HUE = 0; nameAndBubble(p, px, top0, p.id === myId, t);
    (PAX.get(p.id) || []).forEach((o, i) => nameAndBubble(o, px + (i - .5) * TS * .2, top0 - TS * (.62 + i * .5), o.id === myId, t));   // the passengers' names (and chat) over the driver's
    return;
  }
  if (glide) py -= TS * p._wl * (.2 + Math.sin(t / 300) * .04);
  const gold = auraOf(p), aura = fxO && gold !== undefined, now0 = performance.now(), mask = fxO && p.of === MASK_OF;
  if (aura) drawAura(px, py, H, now0, false, gold, fxO); if (mask) maskFx(p, px, py - bob, H, now0, false, view, dir === 'left', frame, moving, X, Y, fxO);
  const faR = !lying && !sitting && !fo ? faPre(p, px, py, H) : (p.armsUp = p.fUp = false, p._tip = null); if (!lying && !sitting && !fo) digPre(p, px, py, H, dir);   // ⛏️ dig swing: arms up, hoe behind when facing up   // 🎣 rod behind the body when facing up
  const wings = winged && wingAt(p, px, py, H, view, dir, moving, t); if (wings) { wingGlow(p, wings, t); if (view !== 'back') drawWings(p, wings, t); }   // behind the body, over it when it faces away
  ctx.save(); rideTilt(fo, px, py);
  if (pose === 'gym' && p.gk) drawGym(p, p.gk, px, py, k, H, now0);
  else if (bed) drawInBed(p, bed.x * TS + X, (bed.y + BED_DY) * TS + Y, k, now0);
  else if (lying) { ctx.translate(px, py - TS * .25); ctx.rotate(-Math.PI / 2); drawCharTo(ctx, p, H * .45, TS * .25, k, 'front', 0, false, false, true); }
  else if (fo?.swim) { ctx.beginPath(); ctx.rect(px - TS, py - H * 1.2, TS * 2, H * .78); ctx.clip(); drawCharTo(ctx, p, px, py + Math.sin(t / 380 + p.id) * TS * .05, k, 'front', 0); }   // swimming: only head and shoulders above the water
  else if (sitting) { const br = 1 + Math.sin(now0 / 800 + ((+p.id || 0) % 97)) * .012; ctx.translate(px, py); ctx.scale(2 - br, br); ctx.translate(-px, -py); p.shut = pose === 'rest'; drawCharTo(ctx, p, px, py, k, view, 0, dir === 'left', fo ? true : floor ? 'floor' : 'bench'); p.shut = false; }   // seated: whole body, legs folded (facing the way the bench does)
  else { const dg = !RV && digPose(p);   /* ⛏️ squash/stretch from the feet */ if (dg) { ctx.translate(px, py + dg[2]); ctx.scale(dg[0], dg[1]); ctx.translate(-px, -py); } else if (!moving) { const br = 1 + Math.sin(now0 / 650 + ((+p.id || 0) % 97)) * .012; ctx.translate(px, py); ctx.scale(2 - br, br); ctx.translate(-px, -py); } const ppe = drawPPE(p, px, py, H, view, frame, dir === 'left', t) || drawCharTo(ctx, p, px, py - bob, k, view, frame, dir === 'left') && 0;
    if (p.id === myId && ME_LIFT > 0 && !RV && !ppe) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = ME_LIFT; drawCharTo(ctx, p, px, py - bob, k, view, frame, dir === 'left'); }   // 👤 a little brighter (restored below)
  }   // standing still: a soft breath
  ctx.restore();
  if (wings) { if (view === 'back') drawWings(p, wings, t); wingDust(p, wings, moving, X, Y, t, fxW); }
  if (fo?.swim) { ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(px, py - H * .42, TS * .45 + Math.sin(t / 300) * 2, TS * .13, 0, 0, 7); ctx.stroke(); swimFx(p.id, fo.x, fo.y - .42 * H / TS, t); }
  if (fo) drawSeatFront(fk, px, py + (fk === 'carousel' ? 0 : TS * .1), fk === 'coaster' ? '#ffd45e' : fcol, fo);
  if (aura) drawAura(px, py, H, now0, true, gold, fxO); if (mask) maskFx(p, px, py - bob, H, now0, true, view, dir === 'left', frame, moving, X, Y, fxO);
  if (p.of === 'winter' && fxO & 2 && !fo) winterSnow(px, py, H, now0, +p.id || 0);   // ❄️ knit winter outfit: snow falls around the wearer
  if (fxM & 2) drawMayorFx(px, py, H, now0, 0, true, fxM);   // 🏛️ the front flames over the body
  if ((p.of === 'alien' || p.of === 'alien2') && fxO & 2 && !sitting && !fo && view !== 'back') eyeBeams(px, py - bob, H, now0 + (+p.id || 0) * 977, view === 'side' ? (dir === 'left' ? -1 : 1) : 0, p.of === 'alien' ? 112 : 282);
  if (!lying && !sitting && !fo) { drawFTool(p, px, py, H, dir); drawHeld(p, px, py, H, dir, view); faPost(p, faR, px, py, H); }
  const umb = !lying && !fo && wd?.ev?.id === 'rain' && (p.id === myId ? (me?.inv?.umbrella || 0) > 0 : p.um) && !roomOf(p.x, p.y);
  if (umb) drawUmbrella(px, py - H * .97 - bob + (sitting ? H * .19 : 0), H, p.id, now0, p.id === myId ? me?.umbc ?? -1 : p.um > 1 ? p.um - 2 : -1);   // ☂️ in the rain (the name tag moves up above it)
  const mine = p.id === myId, top = lying ? py0 - TS * .9 : py - H * .97 - bob + (sitting ? H * .19 : 0);
  if (p.bl && !lying && !fo?.swim) drawBalloon(p.bl, px, top + (umb ? -TS * .3 : 0), H, p.id, now0, p.crowd || NAME_MODE === 'none' ? 0 : TS * (p.title && NAME_MODE === 'all' ? .9 : .55));
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (pose === 'beg') { ctx.font = `${Math.round(TS * .45)}px 'Apple Color Emoji','Noto Color Emoji',serif`; ctx.fillText('🥣', px, py0 - TS * .05); }
  // little emote sprites from the sheet: dizzy when sick or knocked out, a light bulb over your head when you crave something
  const emote = pose === 'hosp' || pose === 'veg' || (p.dz || []).length ? '💫' : mine && me?.craving ? '💡' : pose === 'seat' ? '❤️' : null;
  if (emote) { ctx.font = `${Math.round(TS * .38)}px 'Apple Color Emoji','Noto Color Emoji',serif`; ctx.fillText(emote, px + TS * .42, top + TS * .05 + Math.sin(t / 300) * 3); }
  const badge = pose === 'jail' ? '⛓️' : pose === 'study' ? '📖' : pose === 'gym' ? '💪' : p.sg > Date.now() + clockOff ? '🎤' : dkLv(p) === 2 ? '🥴' : p.sad ? '😞' : '';
  if (badge) { ctx.font = `${Math.round(TS * .42)}px 'Apple Color Emoji','Noto Color Emoji',serif`; ctx.fillText(badge, px - TS * .42, top + Math.sin(t / 300) * 3); }
  if (pose === 'rest') drawZzz(px + TS * .3, top + TS * .2, now0, (+p.id || 0) % 7); else if (bed) drawZzz(px - TS * .45, py0 - TS * .8, now0, (+p.id || 0) % 7);
  if (fxA) drawWalkAuraFront(p, px, py0, t, fxA);
  nameAndBubble(p, px, (umb ? top - TS * .42 : top) - ((p.hh && p.hd || p.fUp) && !lying && !sitting && !fo ? TS * 1.1 : 0), mine, t);   // (🙌 above what's carried on the head)
}
