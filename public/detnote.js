// ---- 🕵️ detective notebook (3 tabs: case file · statements · name the culprit) + 🐾 pet sniff trail to the nearest clue
const DETN = { tab: 0, s: -1, e: -1 }, SNIFF = { until: 0, next: 0, x: 0, y: 0 };
// what the pages of the working people share (looks = css/rolewin.css): tabs, a fact line, steps in a row, a polaroid of somebody
const rwTabs = (L, on, at) => `<div class="rwT" role="tablist">${L.map(([t, n], i) => `<button role="tab" aria-selected="${on === i}" class="${on === i ? 'on' : ''}" ${at(i)}>${t}${n ? `<small>${n}</small>` : ''}</button>`).join('')}</div>`;
const rwFacts = L => `<div class="rwF">${L.filter(Boolean).map(([s, b]) => `<span><small>${s}</small><b>${b}</b></span>`).join('')}</div>`;
const rwSteps = L => `<ol class="rwS">${L.map(([p, t]) => `<li><span>${p}</span>${t}</li>`).join('')}</ol>`;
const rwPola = q => `<span class="rwP">${pplPic({ bg: 0, h: 1.25, d: .5, L: [{ f: { g: q.g, lk: q.lk || {}, of: '' } }] })}</span>`;
function detPanel() {
  const k = me.case; if (!k) return `<h2>🗂️ สมุดนักสืบ</h2><div class="sub">ยังไม่มีคดี · รับคดีได้ที่ผู้กองเดชในหอสมุดเมือง</div>${B('พาไปหาผู้กองเดช', { fn: 'guide', key: 'staff_detective' }, 'primary')}`;
  const nav = (x, y, label) => `<button class="go" data-detnav="${x},${y}" data-label="${esc(label)}">นำทาง</button>`, clTxt = q => esc(q.text.replace(/^[^\p{L}\p{N}]+/u, ''));
  const found = k.clues.filter(q => q.found).length, asked = k.sus.filter(q => q.said).length;
  const note = (q, i) => `<div class="rwN${q.found ? '' : ' no'}"><i>${q.found ? q.icon : '❓'}</i><p>${q.found ? clTxt(q) : `เบาะแสที่ ${i + 1}<small>อยู่ที่จุดเรืองแสง</small>`}</p>${q.found ? '' : nav(q.x, q.y, 'เบาะแส')}</div>`;
  let body = '';
  if (DETN.tab === 0) {
    const pet = me.pet && G.pets?.[me.pet], sn = Math.max(0, Math.ceil((SNIFF.next - Date.now()) / 1000));
    body = `${rwFacts([['ที่เกิดเหตุ', esc(k.scene)], ['เหลือเวลา', '<span class="miscd"></span>'], k.hr && ['คดียาก', 'ค่าจ้าง +25%']])}
      <div class="rwB">${k.clues.map(note).join('')}</div>
      ${pet && found < k.clues.length ? B(sn ? `${pet.icon} พักจมูก ${sn} วิ` : `${pet.icon} ให้${esc(pet.name)}ดมกลิ่นหาเบาะแส`, { fn: '_sniff' }, 'good', !!sn) : ''}
      ${rwSteps([['🔎', 'เก็บเบาะแส'], ['💬', 'สอบปากคำ'], ['🚨', 'ชี้ตัวคนร้าย']])}<div class="sub">คนร้ายจะโกหกว่าอยู่ที่ไหน${k.hr ? ' และมีเบาะแสหลอก 1 ชิ้น' : ''}</div>`;
  } else if (DETN.tab === 1) {
    body = `<div class="rwB one">${k.sus.map((q, i) => { const x = DETX.has(i);
      return `<div class="rwU${x ? ' x' : ''}">${rwPola(q)}<div><b>${esc(q.name)}</b><small>${esc(q.desc)}</small>${q.said ? `<p>"${esc(q.said)}"</p>` : '<p class="no">ยังไม่ได้สอบปากคำ</p>'}${q.sign ? `<p class="sg">🔍 ${esc(q.sign)}</p>` : ''}
        <span class="rwR">${q.said ? '' : nav(q.x, q.y, q.name)}<button data-detx="${i}">${x ? 'เอากลับมา' : 'ตัดออก'}</button></span></div></div>`; }).join('')}</div>
      <div class="sub">คุยเสร็จแล้วกด 🔍 สังเกต ร่องรอยบนตัวบอกว่าไปไหนมาจริง · ชี้ถูกโดยไม่ใช้กล้อง 📹 ได้ +20%</div>`;
  } else if (!found || !asked) body = `<div class="rwL"><i>🔒</i><b>ยังชี้ตัวไม่ได้</b><p>${found ? '✅' : '▫️'} เจอเบาะแสอย่างน้อย 1 ชิ้น</p><p>${asked ? '✅' : '▫️'} สอบปากคำอย่างน้อย 1 คน</p></div>`;
  else body = `<div class="secT">1. ใครคือคนร้าย</div><div class="rwB pick">${k.sus.map((q, i) => `<button class="rwK${DETN.s === i ? ' on' : ''}${DETX.has(i) ? ' x' : ''}" data-dsus="${i}">${rwPola(q)}<b>${esc(q.name)}</b></button>`).join('')}</div>
      <div class="secT">2. หลักฐานที่มัดตัว</div><div class="rwB">${k.clues.map((q, i) => q.found ? `<button class="rwN${DETN.e === i ? ' on' : ''}" data-dev="${i}"><i>${q.icon}</i><p>${clTxt(q)}</p></button>` : '').join('')}</div>
      ${B('🚨 ปิดคดี', { fn: '_detacc' }, 'primary big', DETN.s < 0 || DETN.e < 0)}<div class="sub">ชี้ผิดก็ยังได้ค่าเหนื่อย 20% และผู้กองเฉลยให้ทุกคดี</div>`;
  return `<h2>🗂️ ${k.icon} ${esc(k.title)}</h2>${rwTabs([['กระดานคดี', `${found}/${k.clues.length}`], ['ผู้ต้องสงสัย', `${asked}/${k.sus.length}`], ['ชี้ตัว', '']], DETN.tab, i => `data-dtab="${i}"`)}${body}${B('ส่งคดีคืน', { t: 'det', op: 'quit' }, 'rwQ')}`;
}
FN._sniff = () => {
  const k = me.case, t = Date.now(), p = P.get(myId); if (!k || !p || SNIFF.next > t) return;
  let b = null, bd = 1e9; for (const q of k.clues) { const d = Math.hypot(q.x - p.x, q.y - p.y); if (!q.found && d < bd) { bd = d; b = q; } }
  if (!b) return; Object.assign(SNIFF, { until: t + 4000, next: t + 30000, x: b.x, y: b.y });
  closePanel(); FX.play('pop'); toast('🐾 ฟุดฟิด... ตามรอยเท้าเรืองแสงไปเลย!', '🐾', false);
};
FN._detacc = () => { const q = me.case?.sus[DETN.s], e = DETN.e; if (!q) return;
  popup(`🚨 ชี้ตัว <b>${esc(q.name)}</b> เป็นคนร้าย?<br><small>ผิด = คนร้ายหนี</small>`, [['ปิดคดี', 'warn', () => { DETX.clear(); closePanel(); send({ t: 'det', op: 'accuse', i: DETN.s, e }); DETN.s = DETN.e = -1; DETN.tab = 0; }], ['ยังก่อน', 'good', () => { }]], 15000); };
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
