'use strict';
// 📖 first-time tutorial, opening story, button tour, driving test
// (part of game.js, split out 12 Dec: the server puts this file back at its `//#part intro.js` line, inside game.js's wrapper)
// first-time tutorial
const TUT = () => [
  ['👋', 'ยินดีต้อนรับสู่เมือง!', 'ตัวคุณคือตัวละครที่มีป้ายชื่อ<b>สีเหลือง</b> คนอื่นในเมืองเป็นผู้เล่นจริงทั้งนั้น ทักทายกันได้เลย!'],
  ['👣', 'วิธีเดิน', 'มือถือ: <b>แตะจอยสติ๊กมุมซ้ายล่างแล้วลากนิ้ว</b> (หรือแตะพื้นที่อยากไป)<br>คอม: ปุ่ม <b>W A S D</b> หรือลูกศร · ใช้งาน/เข้าประตู: <b>ปุ่มกลมสีแดง</b> (คอม: E)'],
  ['🌱', 'ภารกิจมือใหม่ 10 นาที', 'ทำตามรายการ<b>ภารกิจมือใหม่</b>มุมซ้ายบน: ซื้อเบ็ด → ตกปลา → ขาย = <b>เงินก้อนแรก</b> → ซื้อของ → ทักทายเพื่อน<br>ทุกข้อได้รางวัลทันที ครบได้ 🥚 <b>ไข่สัตว์เลี้ยง</b> · แตะแต่ละข้อ ตัวละครจะเดินไปเอง'],
  ['🗺️', 'หลงทาง?', 'แตะ<b>แผนที่เล็ก</b>มุมขวาบน แล้วแตะสถานที่ จะมี<b>ลูกศรสีเหลือง</b>พาไป · หางานทำได้กับ NPC เจ้าหน้าที่ 💬 ตามร้านต่างๆ'],
];
let tutStep = 0, tutPending = false, pendingDaily = null, tutFull = false;
// 📖 opening story: a few talking faces right after the character is made, then the usual tutorial
let storyStep = -1;
const STORY = () => [
  ['office_f', 'พี่ฟ้า', `"{n} ชื่อเพราะจัง! ยินดีต้อนรับสู่<b>Lifetown ชีวิตนี้เลือกได้</b>นะ<br>ใครหลงมาที่นี่ได้เริ่มชีวิตใหม่ทุกคน"`],
  ['office_f', 'พี่ฟ้า', `"หมอบอกว่าน้องกระแทกหัว เลย<b>จำอะไรไม่ค่อยได้</b> ไม่ต้องห่วงนะ<br>ในกระเป๋ามีเงิน <b>{m}</b> พอตั้งตัวได้"`],
  ['office_f', 'พี่ฟ้า', `"เขาลือกันว่าใครเจอ<b>ที่ลับ 5 แห่ง</b>ในเมือง<br>จะรู้ความจริงว่าตัวเองมาที่นี่ได้ยังไง..."`],
  ['office_f', 'พี่ฟ้า', `"ก่อนอื่นต้องมีเงินกินข้าว! พี่พามาส่ง<b>ริมทะเลสาบ</b> แล้วนะ นี่<b>เบ็ด</b>ให้ยืม 🎣<br>เห็น<b>เงาปลาเรืองแสง</b>ตรงหน้าไหม? กดปุ่มใหญ่เหวี่ยงเบ็ดเลย!<br>สงสัยอะไร พี่ยืน<b>ข้างน้ำพุกลางเมือง</b> มาถามได้ตลอดเลย!"`],
];
function showStory(i) {
  const st = STORY(); storyStep = i; const [f, title, b0] = st[i], body = tr(b0).replace('{n}', `<b>${esc(me?.name || tr('คุณ'))}</b>`).replace('{m}', money(me?.money || 0)), face = /^[a-z]/.test(f) && FACES ? faceStyle(f, 96) : '';
  $('#tut').classList.remove('hidden');
  $('#tutBody').innerHTML = `<div class="storyPic">${picOf(title) ? dlgFace('pic:' + picOf(title), null, 96) : face ? `<i class="qface" style="${face}"></i>` : `<span>${/^[a-z]/.test(f) ? '🙂' : f}</span>`}</div><h2>${esc(title)}</h2><p>${body}</p><div class="dots">${st.map((_, j) => `<i class="${j === i ? 'on' : ''}"></i>`).join('')}</div>`;
  $('#tutBody').scrollTop = 0;
  $('#tutNext').textContent = i === st.length - 1 ? 'ไปกันเลย! →' : 'ต่อ →'; $('#tutSkip').textContent = 'ข้ามเรื่อง';
}
function endStory() { storyStep = -1; $('#tutSkip').textContent = 'ข้าม'; tutFull = false; endTut(); }   // 🙈 no tutorial cards after the story any more (user-set 19 Dec; ❔ วิธีเล่น still has them)
const TUT_NB = () => [['👋', 'ยินดีต้อนรับสู่เมือง!', 'ตัวคุณคือคนที่มีป้ายชื่อ<b>สีเหลือง</b><br>มี<b>เบ็ดในมือ</b>แล้ว! เห็น<b>เงาปลาเรืองแสง</b>ในน้ำตรงหน้าไหม?<br>กดปุ่มใหญ่ <b>🎣 เหวี่ยงเบ็ด</b> ได้เลย']];
const tutSteps = () => tutFull || !nbDay1() ? TUT() : TUT_NB();
// the login bonus waits through the tutorial, and for newcomers until their first starter step is done (one thing at a time)
const dailyWait = () => OBX.egg || !!OBX.rewardAt || tutPending || obOn() || nbQuiet() || !!(nbActive() && !(me.nb.p || []).some(Boolean));   // v2 newcomers: after the starter path (or tomorrow)
function showTut(i = 0, full) {
  if (i === 0) tutFull = !!full;
  tutStep = i; const steps = tutSteps(), [icon, title, b0] = steps[i], body = tr(b0);
  $('#tut').classList.remove('hidden');
  $('#tutBody').innerHTML = `<div class="tutIcon">${icon}</div><h2>${esc(title)}</h2><p>${body}</p><div class="dots">${steps.map((_, j) => `<i class="${j === i ? 'on' : ''}"></i>`).join('')}</div>`;
  $('#tutBody').scrollTop = 0;
  $('#tutNext').textContent = i === steps.length - 1 ? (nbDay1() && !tutFull ? '🎣 เริ่มตกปลาเลย!' : '🚀 เริ่มเลย! (พาไปซื้อเบ็ด)') : 'ถัดไป →';
}
$('#tutNext').onclick = () => { FX.play('click'); if (storyStep >= 0) return storyStep < STORY().length - 1 ? showStory(storyStep + 1) : endStory(); if (tutStep < tutSteps().length - 1) return showTut(tutStep + 1); endTut(); };
$('#tutSkip').onclick = () => storyStep >= 0 ? endStory() : endTut();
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
function endTut() {
  if (me?.nb?.v === 2) send({ t: 'nbev', k: 'tut' });
  if (nbQuiet() && JOYFIX && TOUCH_UI && !nbMoved && (me.nb?.p?.[1] || 0) >= 1) nbStickHint();   // 🕹️ show where to drag, until the first drag (at the lake start no walk is needed yet: one hint at a time)
  tutPending = false; if (pendingDaily && !dailyWait()) { const d = pendingDaily; pendingDaily = null; setTimeout(() => showDaily(d), 600); }
  $('#tut').classList.add('hidden'); try { localStorage.setItem('lt_tut2', '1'); } catch { }
  if (tutFull) return void setTimeout(() => btnTour(), 400);   // help → วิธีเล่น: also walk through the buttons
  if (nbActive() && G.nbSteps) nbAutoGuide();
  else if (me && me.career === 'none' && !me.rod) { setGuide('staff_fishing', true); toast('ลูกศรสีเหลืองจะพาไปหาน้าเล็ก ซื้อเบ็ดแล้วตกปลาหาเงินก้อนแรก!', '🎣'); }
}
function showDaily(d) {
  if (dailyWait() || obBusy() || (guide && autoNav)) { pendingDaily = d; return; }
  const box = $('#daily');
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

