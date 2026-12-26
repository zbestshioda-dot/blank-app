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