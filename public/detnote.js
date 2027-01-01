// ---- 🕵️ detective notebook (3 tabs: case file · statements · name the culprit) + 🐾 pet sniff trail to the nearest clue
const DETN = { tab: 0, s: -1, e: -1 }, SNIFF = { until: 0, next: 0, x: 0, y: 0 };
function detPanel() {
  const k = me.case; if (!k) return `<h2>🗂️ สมุดนักสืบ</h2><div class="sub">ยังไม่มีคดี · รับคดีได้ที่ผู้กองเดชในหอสมุดเมือง</div>${B('พาไปหาผู้กองเดช', { fn: 'guide', key: 'staff_detective' }, 'primary')}`;
  const nav = (x, y, label) => `<button class="mini" data-detnav="${x},${y}" data-label="${esc(label)}">📍 นำทาง</button>`;
  const found = k.clues.filter(q => q.found).length, asked = k.sus.filter(q => q.said).length;
  const tabs = ['📁 แฟ้มคดี', `💬 คำให้การ ${asked}/${k.sus.length}`, '👉 ชี้ตัวคนร้าย'].map((l, i) => `<button class="mini${DETN.tab === i ? ' on' : ''}" data-dtab="${i}">${l}</button>`).join('');
  let body = '';
  if (DETN.tab === 0) {
    const cl = k.clues.map((q, i) => itemRowRaw(q.found ? q.icon : '❓', q.found ? esc(q.text) : `เบาะแสจุดที่ ${i + 1} (ยังไม่เจอ)`, q.found ? 'เก็บแล้ว' : 'ไปตรวจที่จุดเรืองแสง', q.found ? '' : nav(q.x, q.y, 'เบาะแส'))).join('');
    const pet = me.pet && G.pets?.[me.pet], sn = Math.max(0, Math.ceil((SNIFF.next - Date.now()) / 1000));
    body = `<div class="jobbox">📍 ที่เกิดเหตุ: <b>${esc(k.scene)}</b> · เหลือเวลา <b class="miscd"></b><br>💡 เก็บเบาะแส → สอบปากคำ (คนร้ายจะโกหกว่าอยู่ที่ไหน) → ชี้ตัวพร้อมหลักฐาน 1 ชิ้น${k.hr ? '<br>⚠️ คดียาก: มีเบาะแสหลอก 1 ชิ้น · ค่าจ้าง +25%' : ''}</div>
      ${pet && found < k.clues.length ? B(sn ? `🐾 ${pet.icon} พักจมูก ${sn} วิ` : `🐾 ให้${esc(pet.name)}ดมกลิ่นหาเบาะแส`, { fn: '_sniff' }, 'good', !!sn) : ''}
      <h3>🔎 เบาะแส ${found}/${k.clues.length}</h3><div class="list">${cl}</div>`;
  } else if (DETN.tab === 1) {
    body = `<div class="list">${k.sus.map((q, i) => { const x = DETX.has(i);
      return itemRowRaw(x ? '❌' : '🧑', `<span style="${x ? 'text-decoration:line-through;opacity:.55' : ''}">${esc(q.name)}</span>`,
        `${esc(q.desc)}<br>${q.said ? `💬 "${esc(q.said)}"` : `<i>ยังไม่ได้สอบปากคำ · เดินไปคุยกับ${esc(q.name)}</i>`}${q.sign ? `<br>🔍 ${esc(q.sign)}` : ''}`,
        `<div class="col2">${q.said ? '' : nav(q.x, q.y, q.name)}<button class="mini" data-detx="${i}">${x ? '↩️ คืน' : '✖️ ตัดออก'}</button></div>`); }).join('')}</div>
      <div class="sub">🎩 คุยแล้วกด 🔍 สังเกต: ร่องรอยบนตัวบอกว่าไปไหนมาจริง · ชี้ถูกโดยไม่ใช้กล้อง 📹 ได้ +20%</div>`;
  } else {
    const ok = found > 0 && asked > 0;
    const su = k.sus.map((q, i) => `<button class="mini${DETN.s === i ? ' on' : ''}${DETX.has(i) ? ' dim' : ''}" data-dsus="${i}">🧑 ${esc(q.name)}</button>`).join('');
    const ev = k.clues.map((q, i) => q.found ? `<button class="mini${DETN.e === i ? ' on' : ''}" data-dev="${i}">${q.icon} ${esc(q.text.replace(/^\S+\s*/, '').slice(0, 34))}</button>` : '').join('');
    body = ok ? `<h3>1. ใครคือคนร้าย?</h3><div class="detPick">${su}</div><h3>2. หลักฐานที่มัดตัว</h3><div class="detPick">${ev}</div>
      ${B('⚖️ ยืนยันปิดคดี!', { fn: '_detacc' }, 'primary big', DETN.s < 0 || DETN.e < 0)}<div class="sub">ชี้ผิดก็ได้ค่าเหนื่อย 20% · ผู้กองเฉลยให้ทุกคดี</div>`
      : `<div class="jobbox">🔒 ต้องเจอเบาะแสอย่างน้อย 1 ชิ้น (${found}) และสอบปากคำอย่างน้อย 1 คน (${asked}) ก่อน</div>`;
  }
  return `<h2>🗂️ ${k.icon} ${esc(k.title)}</h2><div class="detTabs">${tabs}</div>${body}${B('🏳️ ส่งคดีคืน', { t: 'det', op: 'quit' }, 'warn')}`;
}
FN._sniff = () => {
  const k = me.case, t = Date.now(), p = P.get(myId); if (!k || !p || SNIFF.next > t) return;
  let b = null, bd = 1e9; for (const q of k.clues) { const d = Math.hypot(q.x - p.x, q.y - p.y); if (!q.found && d < bd) { bd = d; b = q; } }
  if (!b) return; Object.assign(SNIFF, { until: t + 4000, next: t + 30000, x: b.x, y: b.y });
  closePanel(); FX.play('pop'); toast('🐾 ฟุดฟิด... ตามรอยเท้าเรืองแสงไปเลย!', '🐾', false);
};
FN._detacc = () => { const q = me.case?.sus[DETN.s], e = DETN.e; if (!q) return;
  popup(`⚖️ ชี้ตัว <b>${esc(q.name)}</b> เป็นคนร้าย?<br><small>ผิด = คนร้ายหนี</small>`, [['⚖️ ปิดคดี', 'warn', () => { DETX.clear(); closePanel(); send({ t: 'det', op: 'accuse', i: DETN.s, e }); DETN.s = DETN.e = -1; DETN.tab = 0; }], ['ยังก่อน', 'good', () => { }]], 15000); };
// glowing pawprints from you toward the nearest unfound clue, for 4 seconds
function drawDetSniff(X, Y) {
  const t = Date.now(), P0 = P.get(myId); if (SNIFF.until < t || !me?.case || !P0 || drawArea?.id !== 'town') return;
  const dx = SNIFF.x - P0.x, dy = SNIFF.y - P0.y, d = Math.hypot(dx, dy); if (d < .6) return;
  const ux = dx / d, uy = dy / d, n = Math.min(9, Math.floor(d / .8)), a = Math.min(1, (SNIFF.until - t) / 600);
  ctx.save();
  for (let i = 1; i <= n; i++) {
    const s = i * .8, side = i % 2 ? .14 : -.14, x = (P0.x + ux * s - uy * side) * TS + X, y = (P0.y + uy * s + ux * side) * TS + Y;
    const p = .45 + .55 * Math.max(0, Math.sin(t / 160 - i * .7));
    ctx.globalAlpha = a * p; ctx.fillStyle = '#ffd86b'; ctx.shadowColor = '#ffb020'; ctx.shadowBlur = 8;
    ctx.save(); ctx.translate(x, y); ctx.rotate(Math.atan2(uy, ux) + Math.PI / 2);
    ctx.beginPath(); ctx.ellipse(0, TS * .05, TS * .09, TS * .07, 0, 0, 7); ctx.fill();
    for (const [ox, oy] of [[-.08, -.07], [-.03, -.11], [.03, -.11], [.08, -.07]]) { ctx.beginPath(); ctx.arc(ox * TS, oy * TS, TS * .03, 0, 7); ctx.fill(); }
    ctx.restore();
  }
  ctx.restore();
}
