'use strict';
// 📖 what follows the opening (public/newscene.js): login bonus, button tour, driving test
// (part of game.js, split out 12 Dec: the server puts this file back at its `//#part intro.js` line, inside game.js's wrapper)
let tutPending = false, pendingDaily = null;
// the login bonus waits through the tutorial, and for newcomers until their first starter step is done (one thing at a time)
const dailyWait = () => OBX.egg || !!OBX.rewardAt || !!NXT.el || tutPending || obOn() || nbQuiet() || !!(nbActive() && !(me.nb.p || []).some(Boolean));   // v2 newcomers: after the starter path (or tomorrow)
// 👆 button tour: a spotlight on each main button, once for newcomers (after the first fish is sold) and from the help again
function btnTour(i = 0) {
  const S = [[document.body.classList.contains('farm') ? '#fmMap' : '#miniWrap', '🗺️ แผนที่', 'แตะดูทั้งเมือง แตะสถานที่ = มีลูกศรพาไป'], ['#bagBtn', '🎒 กระเป๋า', 'ของที่มี · กินอาหาร · ใช้ยา'], ['#phoneBtn', '📱 มือถือ', 'หางาน · เพื่อน · ร้านค้า · แอปต่างๆ'], ['#moreBtn', '⋯ เพิ่มเติม', 'วิ่ง · พัก · อิโมจิ'], ['#hamBtn', '☰ เมนู', 'ตั้งค่า · ข่าวอัปเดต · ดูวิธีเล่นซ้ำ']].filter(([q]) => $(q)?.offsetParent);
  document.getElementById('bTour')?.remove(); if (i >= S.length) { try { localStorage.setItem('lt_btour', '1'); } catch { } return; }
  const [q, h, b0] = S[i], b = tr(b0), r = $(q).getBoundingClientRect(), d = document.createElement('div'), pad = 6, below = r.top < innerHeight / 2;
  d.id = 'bTour'; d.innerHTML = `<i style="left:${r.left - pad}px;top:${r.top - pad}px;width:${r.width + pad * 2}px;height:${r.height + pad * 2}px"></i><div style="${below ? `top:${r.bottom + 14}px` : `bottom:${innerHeight - r.top + 14}px`};left:${clamp(r.left + r.width / 2 - 120, 8, innerWidth - 248)}px"><b>${h}</b><p>${b}</p><small>${i + 1}/${S.length} · แตะเพื่อไปต่อ</small></div>`;
  d.onclick = () => { FX.play('click'); btnTour(i + 1); }; document.body.appendChild(d);
}
function nbAutoGuide() { if (coachOn() || coEndAt) return; const p = me.nb.p || [], i = G.nbSteps.findIndex((st, j) => (p[j] || 0) < st.n); if (i >= 0 && nbGo(i)) setGuide(nbGo(i), false, true); }   // 🧭 yellow arrow to the next starter step
function btnTourOnce() { try { if (localStorage.getItem('lt_btour')) return; } catch { } if (panel || !$('#tut').classList.contains('hidden')) return void setTimeout(btnTourOnce, 3000); btnTour(); }
function endTut(full) {   // the opening is over (or there was none) · full: "how to play" was opened from the menu
  if (me?.nb?.v === 2) send({ t: 'nbev', k: 'tut' });
  tutPending = false; if (pendingDaily && !dailyWait()) { const d = pendingDaily; pendingDaily = null; setTimeout(() => showDaily(d), 600); }
  try { localStorage.setItem('lt_tut2', '1'); } catch { }
  if (full) return void setTimeout(() => btnTour(), 400);   // 🎬 สอนเล่น: also walk through the buttons
  if (nbActive() && G.nbSteps) nbAutoGuide();
  else if (me && me.career === 'none' && !me.rod) { setGuide('staff_fishing', true); toast('ลูกศรสีเหลืองจะพาไปหาน้าเล็ก ซื้อเบ็ดแล้วตกปลาหาเงินก้อนแรก!', '🎣'); }
}
function showDaily(d) {
  if (dailyWait() || obBusy() || (guide && autoNav)) { pendingDaily = d; return; }
  const box = $('#daily');
  if (d.streak > 1) FX.play('dawn');
  const L = d.login, bigIt = d.big?.item && G.shop.furniture[d.big.item];
  box.innerHTML = `<div class="tutIcon">${d.big ? '🎉' : '🎁'}</div><h2>โบนัสเข้าเกมวันที่ ${d.streak}</h2><p>เข้าเล่นทุกวันติดต่อกัน รางวัลจะเพิ่มขึ้นเรื่อยๆ${d.streak > 7 ? ' (หลังวันที่ 7 เพิ่มวันละ 10 LC สูงสุด 500 LC)' : ''}</p>
    <div class="days">${d.table.map((v, i) => `<div class="${i + 1 < Math.min(d.streak, 7) ? 'got' : i + 1 === Math.min(d.streak, 7) ? 'now' : ''}"><small>วัน ${i + 1}${i === 6 ? '+' : ''}</small><b>${(i === 6 ? Math.max(v, d.reward) : v).toLocaleString()} LC</b></div>`).join('')}</div>
    <div class="big-reward">+${money(d.reward)}</div>
    ${d.big ? `<div class="bigGift">🎉 <b>รางวัลใหญ่ เข้าเกมครบ ${d.days} วัน!</b><br>+${money(d.big.cash)}${bigIt ? ` และ ${bigIt.icon} <b>${bigIt.name}</b> (เฟอร์นิเจอร์พิเศษ ความสบาย +${bigIt.comfort} ตั้งในบ้านให้อัตโนมัติ)` : ''}</div>` : ''}
    ${L ? `<div class="sub">พรุ่งนี้ได้ <b>${money(L.tomorrow)}</b> · อีก <b>${L.toBig}</b> วันถึงรางวัลใหญ่ 🎉</div>` : ''}
    <div class="rowf" style="margin-top:8px"><button id="dailyMore">📅 ดูความคืบหน้า</button><button class="primary big" id="dailyOk" style="flex:1">รับเลย!</button></div>`;
  $('#dailyWrap').classList.remove('hidden');
  $('#dailyOk').onclick = () => { $('#dailyWrap').classList.add('hidden'); FX.play('coin', true); };
  $('#dailyMore').onclick = () => { $('#dailyWrap').classList.add('hidden'); FX.play('coin', true); openPanel({ kind: 'rewards' }); };
}
// driving test
function showDriveTest(m) {
  const qs = m.qs, box = $('#daily'), ans = [];
  box.innerHTML = `<div class="tutIcon">${m.lic === 'driving' ? '🪪' : '👮'}</div><h2>สอบ${esc(m.title)}</h2><p>ตอบให้ถูกทุกข้อ</p>${qs.map((q, i) => `<div class="dq"><b>${i + 1}. ${esc(q.q)}</b>${q.a.map((a, j) => `<button data-q="${i}" data-a="${j}">${esc(a)}</button>`).join('')}</div>`).join('')}<button class="primary big" id="dtOk" disabled>ส่งคำตอบ</button>`;
  $('#dailyWrap').classList.remove('hidden');
  box.querySelectorAll('[data-q]').forEach(b => b.onclick = () => {
    const i = +b.dataset.q; ans[i] = +b.dataset.a;
    box.querySelectorAll(`[data-q="${i}"]`).forEach(x => x.classList.toggle('good', x === b));
    $('#dtOk').disabled = qs.some((_, k) => ans[k] === undefined);
  });
  $('#dtOk').onclick = () => { $('#dailyWrap').classList.add('hidden'); doAct(m.st, 'answer', { ans }); };
}

