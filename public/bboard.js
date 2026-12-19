// 📋 daily request board (กระดานคำขอประจำวัน): the panel, the "!" over the board, the tracker line and the reward floats
// (part of game.js: the server puts this file back at its `//#part bboard.js` line, inside game.js's wrapper)
// Rules live on the server (server/board.js); this only shows me.bb and sends { t: 'bb', op, i }.
const BB_TIER = [['ง่าย', 'e'], ['กลาง', 'm'], ['ยาก', 'h']];
let bbSentAt = 0;
function bbSend(op, i) { const t = performance.now(); if (t - bbSentAt < 500) return; bbSentAt = t; send({ t: 'bb', op, i }); }   // no double taps
FN.bbTake = m => bbSend('take', m.i); FN.bbSwap = m => bbSend('swap', m.i); FN.bbGive = m => bbSend('give', m.i); FN.bbBox = () => bbSend('box');
function bbLeftTxt() { const ms = Math.max(0, (me.bbLeft || 0) - (Date.now() - (me._bbAt || Date.now()))), h = Math.floor(ms / 36e5), mi = Math.floor(ms % 36e5 / 6e4); return `${h} ชม. ${mi} นาที`; }
function bbPanel() {
  const b = me.bb; if (!b) return `<h2>📋 กระดานคำขอประจำวัน</h2><div class="sub">กำลังโหลด...</div>`;
  const cards = b.cards.map(c => {
    const it = G.items[c.item] || {}, ready = c.have >= c.n, [tn, tc] = BB_TIER[c.i];
    const btn = c.done ? B('✅ ส่งแล้ว', {}, '', true)
      : !c.acc ? B('📌 รับงาน', { fn: 'bbTake', i: c.i }, 'primary')
      : ready ? B('🎁 ส่งงานรับรางวัล', { fn: 'bbGive', i: c.i }, 'good bbGlow')
      : B(`⏳ กำลังทำ (${c.have}/${c.n})`, {}, 'bbWait', true);
    const swap = !c.done && !b.rr ? B('🔄 เปลี่ยนงานฟรี (1/1)', { fn: 'bbSwap', i: c.i }, 'bbSwap') : '';
    return `<div class="bbCard${c.done ? ' done' : ''}"><div class="bbTop"><span class="bbTier ${tc}">${tn}</span><b>${c.icon} ${esc(c.npc)}</b></div>
      <div class="bbSay">“${esc(c.say)}”</div>
      <div class="bbNeed">${itemIco(c.item, 34, 30)}<span>${esc(it.name || c.item)}</span><b class="${ready ? 'ok' : ''}">${c.have}/${c.n}</b></div>
      <div class="bbRew">รางวัล: 💰${money(c.money)} · ⭐ ${c.xp} EXP${c.gems ? ` · 💎${c.gems}` : ''}</div>
      <div class="bbBtns">${btn}${swap}</div></div>`;
  }).join('');
  const all = b.n >= 3, box = b.box ? B('🎁 รับโบนัสแล้ว', {}, '', true) : B(`🎁 กล่องโบนัส (💰${money(b.boxR.money)} · 💎${b.boxR.gems})`, { fn: 'bbBox' }, all ? 'good bbGlow' : '', !all);
  return `<h2>📋 กระดานคำขอประจำวัน</h2><div class="sub">🕛 งานใหม่ในอีก ${bbLeftTxt()}</div>
    <div class="bbProg"><div class="bbBar"><i style="width:${b.n / 3 * 100}%"></i></div><b>${b.n}/3</b>${box}</div>
    <div class="bbList">${cards}</div>`;
}
// 📋 "!" bobbing over the board when there's a card to take / hand in, or the box waiting
function drawBoardMark(X, Y, t) {
  if (!me?.bb?.alert) return; const s = G.stations.find(x => x.id === 'bboard'); if (!s || drawArea?.id !== s.area) return;
  const x = s.x * TS + X, y = (s.y - 2.9) * TS + Y + Math.sin(t / 300) * TS * .08, r = TS * .26;
  ctx.save(); ctx.fillStyle = '#f2c14e'; ctx.strokeStyle = '#5a3a12'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#4a2c0a'; ctx.font = `900 ${Math.round(r * 1.5)}px system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('!', x, y + 1); ctx.restore();
}
// the taken cards under the top bar while you go and find the items (tap = walk arrow to the board when ready)
function bbTrack() {
  let el = $('#bbTrack'); const b = me?.bb, show = b && !obOn?.() && !panel ? b.cards.filter(c => c.acc && !c.done) : [];
  if (!show.length) { if (el) el.classList.add('hidden'); return; }
  if (!el) { el = document.createElement('div'); el.id = 'bbTrack'; document.body.appendChild(el); el.addEventListener('click', () => { FX.play('click'); try { setGuide('bboard', true, true); } catch { } }); }
  const html = show.map(c => `<div class="${c.have >= c.n ? 'ok' : ''}">${G.items[c.item]?.icon || '📦'} ${c.have}/${c.n}${c.have >= c.n ? ' ✅ ไปส่งที่กระดาน' : ''}</div>`).join('');
  if (el.dataset.h !== html) { el.dataset.h = html; el.innerHTML = `<b>📋 คำขอวันนี้</b>${html}`; }
  el.classList.remove('hidden');
}
setInterval(() => { try { if (G && me) bbTrack(); } catch (e) { } }, 500);
// "+150 เหรียญ / +1 EXP" floating up from you after handing in
function bbDone(m) {
  const p = P.get(myId); if (!p) return; FX.play('coin');
  const txt = [m.money && `+${money(m.money)}`, m.xp && `+${m.xp} EXP`, m.gems && `+💎${m.gems}`].filter(Boolean).join(' / ');
  HVST.push({ x: p.x, y: p.y - .6, at: performance.now(), txt });
  if (panel?.kind === 'bboard') setTimeout(() => refreshPanel(true), 50);
}
