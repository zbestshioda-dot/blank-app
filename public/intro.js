'use strict';
// 📖 what follows the opening (public/newscene.js): login bonus, button tour, driving test
// (part of game.js, split out 12 Dec: the server puts this file back at its `//#part intro.js` line, inside game.js's wrapper)
let tutPending = false, pendingDaily = null;
// the login bonus waits through the tutorial, and for newcomers until their first starter step is done (one thing at a time)
const dailyWait = () => OBX.egg || !!OBX.rewardAt || !!NXT.el || !!me?.nx?.w || tutPending || obOn() || nbQuiet() || !!(nbActive() && !(me.nb.p || []).some(Boolean));   // v2 newcomers: after the starter path (or tomorrow)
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
function showDaily(d, force) {
  if (!force && (dailyWait() || obBusy() || (guide && autoNav))) { pendingDaily = d; return; }
  if (!force && newDay() && N3V && !N3V.got.includes(N3V.day)) { autoPop = 1; return openPanel({ kind: 'n3' }); }   // 🌱 the first day: one gift window, not two (today's login pay is already in the purse)
  const box = $('#daily');
  if (d.streak > 1) FX.play('dawn');
  // the seven days shown: the first week, later the days around today; what a day brings = loginReward / gems / BIG_EVERY in server/index.js
  const L = d.login, S = d.streak, ev = L?.every || 30, from = S <= 7 ? 1 : S - 2, pay = n => n <= 7 ? d.table[n - 1] : Math.min(500, 300 + 10 * (n - 7)), it = k => k && G.shop.furniture[k], nx = L && it(L.big.item), won = d.big && it(d.big.item), into = L ? L.toBig === ev ? d.big ? ev : 0 : ev - L.toBig : 0;
  const day = n => { const big = (d.days + n - S) % ev === 0, g = n % 7 === 0; return `<span class="${n < S ? 'ok' : n === S ? 'on' : ''}${big ? ' big' : ''}"><small>${n === S ? 'วันนี้' : `วัน ${n}`}</small><i><img src="assets/${big ? 'nb/gift' : g ? 'gemshop/gem' : 'nb/coin'}.webp?v=1" alt=""></i><b>${big ? 'ใหญ่!' : g ? '+10' : pay(n)}</b></span>`; };
  const pic = '<img src="assets/nb/gift.webp?v=1" alt="">', go = !force && !!BKD && bkOn(), K = d.back;   // 🌅 go = the page of today comes next (backview.js)
  box.className = 'dbo';
  box.innerHTML = `<div class="dbS"><img class="dbF" src="${tcSrc('fah', 'h')}" alt=""><div><small>เข้าเมืองติดกัน</small><b>${S}<u>วัน</u></b></div></div>
    <div class="dbB"><div class="dbR"><span><img src="assets/nb/coin.webp?v=1" alt=""><b>+${money(d.reward)}</b></span><span><img src="assets/gemshop/gem.webp?v=2" alt=""><b>+${d.gems}</b></span></div>
    ${K ? `<div class="dbW">${pic}<span><small>ดีใจที่กลับมา! ของต้อนรับวันที่ ${K.n}/${K.of}</small><b>+${money(K.lc)} · 💎${K.gems}</b>${K.next ? `<small>เข้ามาอีกวัน รับ ${money(K.next[0])} · 💎${K.next[1]}</small>` : ''}</span></div>` : ''}
    ${d.saved ? '<p class="dbK">ขาดไป 1 วัน แต่นับต่อให้แล้ว ช่วยได้สัปดาห์ละครั้ง</p>' : ''}
    ${d.big ? `<div class="dbW">${pic}<span><small>รางวัลใหญ่ เข้าเกมครบ ${d.days} วัน</small><b>+${money(d.big.cash)} · 💎50</b>${won ? `<small>${esc(won.name)} ตั้งในบ้านให้แล้ว</small>` : ''}</span></div>` : ''}
    <div class="dbD">${Array.from({ length: 7 }, (_, i) => day(from + i)).join('')}</div>
    ${L && !d.big ? `<div class="dbG">${pic}<span><small>${L.toBig === 1 ? 'พรุ่งนี้ได้รางวัลใหญ่' : `อีก ${L.toBig} วันได้รางวัลใหญ่`}</small><b>${money(L.big.cash)}${nx ? ` + ${esc(nx.name)}` : ''}</b><u><s style="width:${into / ev * 100}%"></s></u></span></div>` : ''}
    <button class="primary" id="dailyOk">${go ? 'รับแล้วดูว่าวันนี้มีอะไร' : 'รับเลย!'}</button><button id="dailyMore">${go ? 'รับแล้วเดินเล่นเอง' : 'ดูรางวัลทั้งหมด'}</button></div>`;
  $('#dailyWrap').classList.remove('hidden');
  const shut = then => { if (box.dataset.go) return; box.dataset.go = 1; FX.play('coin', true); navigator.vibrate?.(15); box.classList.add('go'); const r = box.querySelector('.dbR'); for (let i = 0; i < 12; i++) r.insertAdjacentHTML('beforeend', `<img class="dbC" src="assets/${i % 4 ? 'nb/coin' : 'gemshop/gem'}.webp?v=2" alt="" style="--x:${Math.round((Math.random() - .5) * 300)}px;--y:${-60 - Math.round(Math.random() * 130)}px;animation-delay:${i * 18}ms">`);
    setTimeout(() => { delete box.dataset.go; $('#dailyWrap').classList.add('hidden'); then?.(); }, matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : 620); };
  $('#dailyOk').onclick = () => shut(go ? bkOpen : null); $('#dailyMore').onclick = () => shut(go ? bkWalk : () => openPanel({ kind: 'rewards' }));
}
// driving test
function showDriveTest(m) {
  const qs = m.qs, box = $('#daily'), ans = [], dr = m.lic === 'driving', who = picOf(STAFF_AT[m.st]?.name || ''), say = () => { const n = qs.filter((_, k) => ans[k] !== undefined).length; return n < qs.length ? `ตอบแล้ว ${n}/${qs.length} ข้อ` : 'ส่งคำตอบ'; };
  box.className = 'exC'; box.innerHTML = `<div class="exH">${owStrip(dr ? 's:mech' : 's:police', `${TACHIE.has(who) ? `<img src="${tcSrc(who, 'h')}" alt="" draggable="false">` : ''}<p>${dr ? 'ตอบถูกครบทุกข้อ รับใบขับขี่ได้เลย' : 'ตอบถูกครบทุกข้อก็ผ่านแล้ว'}</p>`)}</div><h2>สอบ${esc(m.title)}</h2>${qs.map((q, i) => `<div class="exQ"><b><i>${i + 1}</i>${esc(q.q)}</b>${q.a.map((a, j) => `<button data-q="${i}" data-a="${j}">${esc(a)}</button>`).join('')}</div>`).join('')}<div class="exF"><button class="primary" id="dtOk" disabled>${say()}</button></div>`;
  $('#dailyWrap').classList.remove('hidden');
  box.querySelectorAll('[data-q]').forEach(b => b.onclick = () => {
    const i = +b.dataset.q; ans[i] = +b.dataset.a;
    box.querySelectorAll(`[data-q="${i}"]`).forEach(x => x.classList.toggle('on', x === b)); FX.play('click');
    $('#dtOk').disabled = qs.some((_, k) => ans[k] === undefined); $('#dtOk').textContent = tr(say());
  });
  $('#dtOk').onclick = () => { $('#dailyWrap').classList.add('hidden'); doAct(m.st, 'answer', { ans }); };
}

