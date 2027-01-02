'use strict';
// 📊 HUD (NB_HUD block, NB_ART_V) (part of game.js, split out 12 Dec: the server puts it back in place, see server/static.js)
// ------------------------------------------------------------------ HUD
let clockHits99 = 0, lastHit99 = -Infinity, clockGlitch99 = false;
function hitClock99(e) {
  e.stopPropagation();
  if (!G || !me || clockGlitch99) return;
  const t = performance.now();
  clockHits99 = t - lastHit99 > 650 ? 1 : clockHits99 + 1;
  lastHit99 = t;
  if (clockHits99 < 13) return;
  clockHits99 = 0;
  clockGlitch99 = true;
  const el = $('#cTime');
  el.classList.add('glitch99');
  el.textContent = '03:17';
  FX.play('tick99');
  setTimeout(() => {
    clockGlitch99 = false;
    el.classList.remove('glitch99');
    if (G && me) el.textContent = hhmm(hourNow());
  }, 950);
}
$('#cTime').addEventListener('click', hitClock99);
// how many of the town's own players are in: an admin's page only (nobody else is told who they are); in place of the word "ออนไลน์", both ran out of the clock's card
const onBots = () => { let n = 0; if (me?.admin) for (const p of P.values()) if (p.ai) n++; return n ? `<i> · บอท ${n}</i>` : ''; };
function paintCardClock(h) {
  const dt = me?.date; if (dt) $('#cDate').textContent = dtTxt(dt);
  $('#cTime').textContent = clockGlitch99 ? '03:17' : eerClock(h);
  if (wd) { const t = smTxt ? smTag() : `${wd.on}${onBots() || '<i> ออนไลน์</i>'}`; if ($('#cbOn').innerHTML !== t) $('#cbOn').innerHTML = t; }
  { const w = $('#cWx'), k = wd?.ev?.id === 'rain' ? 'rain' : h >= 19 || h < 6 ? 'moon' : 'sun'; w.textContent = { rain: '🌧️', moon: '🌙' }[k] || (h < 8 || h >= 17 ? '⛅' : '☀️'); w.dataset.w = k; }
}
// today's quests listed in the card: tap one and you walk there by yourself
// 🌱 starter path in the quest card (new players until it is done): tap a step to be walked there
function nbTap(i) {
  nbTapped.add(i); try { nbHudApply(); } catch { }
  const st = G.nbSteps[i]; FX.play('click');
  if (st.go) return setGuide(nbGo(i), false, true);
  if (i === 3) { foldChat(false); const c = $('#cbIn'); if (c) c.focus(); return toast('พิมพ์ทักทาย หรือปิดแชทแล้วคุยกับชาวเมือง', '💬'); }
  if (i >= 5) return me.nb?.egg && !me.nb.egg.h ? nbEggCard() : i === 6 ? (send({ t: 'nb.eggpet' }), FX.play('pop'), toast('🤚 ลูบไข่แล้ว! ไข่สั่นดุ๊กดิ๊กเหมือนดีใจ', '🥚')) : toast('ตก-ขายปลาให้ครบก่อน แล้วจะได้ไข่สัตว์เลี้ยง', '🥚');
}
// 🌱 newcomers: the starter list is running / a v2 newcomer's first day (quiet mode, egg, tomorrow card)
function nbActive() { return false; }   // 🙈 starter list taken off (user-set 19 Dec; server GUIDES_OFF). Was: !!me?.nb && !me.nb.done
function nbDay1() { return false; }   // (was: me?.nb?.v === 2)
function nextThaiMidnight() { const t = Date.now() + clockOff, D = 864e5, B = 7 * 3600e3; return (Math.floor((t + B) / D) + 1) * D - B; }   // server time, not the phone's clock
const thaiDay = t => new Date(t + 7 * 3600e3).toISOString().slice(0, 10);
function nbFirstDay() { return nbDay1() && thaiDay(me.nb.t0) === thaiDay(Date.now() + clockOff); }
// 🌱 somebody's very first day in town (28 Dec): no town news, no ticker, one gift window, the egg asks to call them back
const newDay = () => me?.nb?.v === 2 && thaiDay(me.nb.t0) === thaiDay(Date.now() + clockOff);
function nbQuiet() { return nbFirstDay() && nbActive(); }   // the newcomer's first day, starter path still running: one thing at a time
// show / hide the HUD buttons for a v2 newcomer (tools/hud.test.js covers hudVisible); a button that appears glows once and is named
const nbTapped = new Set();   // starter steps the player tapped: their buttons show at once (the list points at them)
const NB_HUD_NAME = { runBtn: '👟 วิ่ง (กดค้าง = วิ่ง)', restBtn: '😌 พัก (นั่งพักฟื้นพลัง)', cbOpen: '💬 แชท', emoBtn: '😀 อิโมจิ' };
let nbHudShown = null;
const nbHudQuiet = () => nbActive() && nbDay1() && (nbFirstDay() || (me.lv || 1) < 3);   // 🌱 fewer buttons: first day, or until Lv.3 while the starter path runs
function nbHudApply() {
  const on = nbHudQuiet(), p = me?.nb?.p || [], done = !!me?.nb?.done, was = nbHudShown; nbHudShown = {};
  for (const id of Object.keys(NB_HUD)) {
    const el = $('#' + id); if (!el) continue;
    const vis = !on || hudVisible(id, p, done) || (NB_HUD[id][0] === 'cur' && nbTapped.has(NB_HUD[id][1])); nbHudShown[id] = vis;
    el.classList.toggle('nbHide', !vis);
    if (on && was && vis && was[id] === false) { el.classList.add('nbNew'); setTimeout(() => el.classList.remove('nbNew'), 2600); if (NB_HUD_NAME[id]) toast(`ปุ่มใหม่: ${NB_HUD_NAME[id]}`, '✨'); }
  }
}
const nbToolJob = () => { const T = G.gear?.types || {}, cs = [...Object.keys(me?.inv || {}).map(k => G.items[k]?.kind === 'gear' && G.items[k].gt), ...(me?.gup || []).map(u => u.t)]; return cs.find(c => c && T[c]?.career && targetOf('staff_' + c)) || ''; };   // the career whose tool you bought: the 'first job' step walks you to its staff
const nbGo = i => i === 1 && nbDay1() ? 'nbwater' : G.nbSteps?.[i]?.id === 'job' && nbToolJob() ? 'staff_' + nbToolJob() : G.nbSteps?.[i]?.go;   // the starter step's guide target (v2: the fishing step points at the water itself)
// 🎉 newcomer moments: a small card per starter step, the first fish held up, the first money counting up
let nbCount = null, nbMoneyLast = null, nbMoneyPrev = null;
// 🌾 short numbers on the HUD sign (user ask 12 Dec): 1,050 → 1.05k, 2,500,000 → 2.5M (the full amount is in the tooltip and the bank)
const kNum = n => { n = Math.round(n || 0); const a = Math.abs(n), f = (v, u) => +(v).toFixed(v < 10 ? 2 : v < 100 ? 1 : 0) + u; return a < 1000 ? String(n) : a < 999500 ? f(n / 1e3, 'k') : a < 999.5e6 ? f(n / 1e6, 'M') : f(n / 1e9, 'B'); };
function nbMoneyUp(from) {
  const el = $('#meMoney'), t0 = performance.now(); nbCount = 1;
  const tick = () => { const k = Math.min(1, (performance.now() - t0) / 1000), to = Math.round(me.money); el.textContent = Math.round(from + (to - from) * k).toLocaleString('en-US'); el.classList.toggle('nbUp', k < 1); if (k < 1) requestAnimationFrame(tick); else nbCount = null; };
  tick();
}
function nbStepCard(i) {
  const S = G.nbSteps || [], p = me?.nb?.p || [], done = S.filter((st, j) => j === i || (p[j] || 0) >= st.n).length, st = S[i];   // the step just finished counts even before its update arrives
  if (!st) return;
  const d = document.createElement('div'); d.className = 'nbStepCard';
  d.innerHTML = `<b>✅ ${esc(st.text.split(' (')[0])}</b><small>${st.money ? '+' + money(st.money) : st.gems ? '+💎' + st.gems : ''}</small><i><u style="width:${Math.round(done / S.length * 100)}%"></u></i><em>${done}/${S.length}</em>`;
  stage(d, 1700, { shapes: ['', 'low'], show: nbCoins });
}
function nbCoins() {
  let r = $('#meMoney').getBoundingClientRect(); if (!r.width) r = ($('#bagBtn') || $('#meMoney')).getBoundingClientRect();   // money sign sits in the bag on the farm HUD: coins fly to the bag
  for (let k = 0; k < 6; k++) { const c = document.createElement('span'); c.className = 'nbCoin'; c.innerHTML = nbImg('coin', 22); c.style.left = (innerWidth / 2 - 10 + (k - 3) * 14) + 'px'; c.style.top = (innerHeight * .42) + 'px'; document.body.appendChild(c);
    setTimeout(() => { c.style.left = r.left + 'px'; c.style.top = r.top + 'px'; c.style.opacity = '.2'; }, 60 + k * 70); setTimeout(() => c.remove(), 1000 + k * 70); }
}
function nbSalePending() {
  return nbDay1() && nbActive() && !me.nb.p?.[2];
}
function nbFirstFish(id) {
  const it = G.items[id]; if (!it) return;
  const en = window.LT_LANG === 'en', starter = obOn() && ['fish', 'sell'].includes(me.ob.id);
  const sell = (starter || nbSalePending()) && it.kind === 'fish' && !it.nosell;
  $('.nbFishPop')?.remove();
  const d = document.createElement('div'); d.className = 'hatchPop nbFishPop';
  d.innerHTML = `<div role="dialog" aria-modal="true" aria-labelledby="firstCatchTitle">
    <small id="firstCatchTitle">🎉 ${en ? 'Your first catch!' : 'ตกได้ตัวแรกแล้ว!'}</small>
    <div class="nbCatchBody">
      <div class="nbCatchFish"><b>${fishBig(id) ? `<img src="${fishBig(id)}" alt="">` : it.icon}</b><b>${esc(it.name)}</b></div>
      <div class="nbCatchNotes">
        ${sell ? `<strong>${en ? 'Your first money is swimming right here!' : 'นี่แหละ เงินก้อนแรกของคุณ!'}</strong>` : ''}
        ${starter ? '' : `<small>🍾 ${en ? 'A secret letter! Read Chapter 1 in phone chat.' : 'พบจดหมายลับในขวด อ่านบทที่ 1 ในแชทมือถือ'}</small>`}
      </div>
    </div>
    <div class="nbCatchActions">
      ${sell ? `<button class="primary" type="button">${en ? 'Walk to sell fish' : 'พาไปขายปลา'}</button>` : ''}
      <button type="button">${en ? 'Keep fishing' : 'ตกปลาต่อ'}</button>
    </div></div>`;
  d.onclick = ev => {
    const button = ev.target.closest('button');
    if (!button && ev.target !== d) return;
    d.remove();
    if (button?.classList.contains('primary')) obWalk(fishShop());
  };
  document.body.appendChild(d);
  d.querySelector('.nbCatchActions button').focus({ preventScroll: true });
  FX.play('levelup');
  const q = P.get(myId); if (q) { FX.burst(q.x, q.y - .6, '#ffe27a', 30); FX.sparkle(q.x, q.y - .8, '#fff3c4', 24); }
  try { localStorage.removeItem('lt_chatSeen'); } catch { }
  msHud();
}
// Offer one unlocked fish, leaving larger sales and special orders to the player.
function nbSaleOffer(fish, st, selected) {
  if (!nbSalePending() || !me.nb.p?.[1]) return '';
  const pick = fish.find(([id]) => id === selected) || fish[0];
  if (!pick) return '';
  const id = pick[0], en = window.LT_LANG === 'en';
  const price = wd?.mk?.[id]?.farm;
  return `<div class="jobbox nbSaleOffer"><b>🥚 ${en ? 'Sell one fish for your pet egg' : 'ขายปลา 1 ตัวเพื่อรับไข่สัตว์เลี้ยง'}</b>
    ${B((en ? 'Sell 1 · ' : 'ขาย 1 ตัว · ') + esc(G.items[id].name) + (price > 0 ? ' · ~' + money(price) : ''), { t: 'act', st, a: 'sell', item: id, qty: 1 }, 'good')}</div>`;
}
// 🥚 the newcomer's egg: name it, pat it, watch the countdown (hatches 30 min – 2 h after it is earned)
function nbEggCard() {
  const e = me?.nb?.egg; if (!e || e.h) return;
  $('.nbEgg')?.remove();
  const d = document.createElement('div'); d.className = 'hatchPop nbCard nbEgg';
  const left = () => e.at ? Math.max(1, Math.ceil((e.at - Date.now() - clockOff) / 60e3)) + ' นาที' : 'พรุ่งนี้';
  const nameUi = e.n
    ? `<div class="nbEggLocked" style="padding:6px 10px;border-radius:10px;background:#e6f9e6;color:#1b6b28;font-weight:700;margin:4px 0">ตั้งชื่อแล้ว: เจ้า${esc(e.n)}</div>`
    : `<div class="nbEggForm"><input class="nbEggName" maxlength="12" placeholder="ตั้งชื่อไข่..."><button type="button" class="nbEggOk good">ตั้งชื่อ</button></div>`;
  d.innerHTML = `<div>${nbImg('egg', 96, 'nbEggPic')}<b>${e.n ? 'เจ้า' + esc(e.n) : 'ไข่สัตว์เลี้ยงของคุณ!'}</b><span class="nbEggLeft">ฟักใน ${left()}</span>
    <div class="nbEggMsg" style="min-height:18px;font-size:12.5px;color:#8a4f16;font-weight:600;margin:2px 0"></div>
    ${nameUi}
    <button type="button" class="${e.n ? 'good ' : ''}nbEggPat">ลูบไข่</button>${e.at && pushOK() && Notification.permission === 'default' ? '<button type="button" class="nbEggBell">เตือนฉันตอนไข่ฟัก</button>' : ''}<button type="button" class="nbEggX">ปิด</button></div>`;
  d.onclick = ev => { if (ev.target === d || ev.target.closest('.nbEggX')) d.remove(); };
  const bell = d.querySelector('.nbEggBell'); if (bell) bell.onclick = () => { bell.remove(); pushOn(true); };   // 🔔 the phone says when it hatches (eggCall in server/town_guide.js)
  const okBtn = d.querySelector('.nbEggOk');
  if (okBtn) okBtn.onclick = () => {
    const n = d.querySelector('.nbEggName').value.trim(); if (!n) return toast('พิมพ์ชื่อก่อนนะ', '✏️');
    e.n = n; send({ t: 'nb.eggname', name: n }); d.querySelector('b').textContent = 'เจ้า' + n;
    d.querySelector('.nbEggForm').outerHTML = `<div class="nbEggLocked" style="padding:6px 10px;border-radius:10px;background:#e6f9e6;color:#1b6b28;font-weight:700;margin:4px 0">ตั้งชื่อแล้ว: เจ้า${esc(n)}</div>`;
    FX.play('chime'); const pb = d.querySelector('.nbEggPat'); pb.textContent = `ลูบเจ้า${n}หน่อย!`; pb.classList.add('go', 'good');
  };
  const patLines = ['💕 ไข่สั่นดุ๊กดิ๊ก! เหมือนจะชอบใจนะ', '✨ ไข่อุ่นขึ้นนิดนึง! ฟักไวขึ้นด้วย', '🎵 มีเสียงตึกตักเบาๆ ข้างในไข่!', '💛 เจ้าไข่ดีใจใหญ่เลย! (ความสุข +2)'];
  d.querySelector('.nbEggPat').onclick = () => {
    const p = d.querySelector('.nbEggPic'); p.classList.remove('wob'); void p.offsetWidth; p.classList.add('wob');
    send({ t: 'nb.eggpet' }); FX.play('chime');
    const meP = P.get(myId); if (meP) { FX.float(meP.x, meP.y - 1.1, '💕', '#ff7aa8', .6); FX.burst(meP.x, meP.y - .5, '#ffd86b', 12); }
    e.pat = (e.pat || 0) + 1; if (e.pat <= 5 && e.at) { e.at = Math.max(Date.now() + clockOff + 60e3, e.at - 60e3); d.querySelector('.nbEggLeft').textContent = 'ฟักใน ' + left(); }
    d.querySelector('.nbEggMsg').textContent = patLines[e.pat % patLines.length];
  };
  document.body.appendChild(d); FX.play('chime');
}
// 📲 end of the starter path: add the game to the home screen = 💎50 (claimed when the game is opened from there)
const isPwa = () => matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || navigator.standalone;
function nbPwaCard() {
  if (isPwa()) return send({ t: 'nb.pwa', on: 1 });
  const d = document.createElement('div'); d.className = 'hatchPop nbCard nbPwa';
  d.innerHTML = `<div><img class="pcApp" src="assets/ui/icon192.png?v=6" alt="" width="84" height="84"><b>เพิ่มเกมลงหน้าจอมือถือ</b><ul><li><img src="assets/gemshop/gem.webp?v=1" alt="" width="34" height="34"><p>เปิดจากไอคอนครั้งแรก รับ <b>50 เพชร</b></p></li><li>${nbImg('gift', 34)}<p>พรุ่งนี้กลับมา รับ<b>สกู๊ตเตอร์ไฟฟ้าฟรี</b></p></li></ul>
    <button type="button" class="primary nbPwaGo">เพิ่มลงหน้าจอ</button><button type="button" class="nbPwaX">ไว้ทีหลัง</button></div>`;
  d.onclick = ev => { if (ev.target === d || ev.target.closest('.nbPwaX')) d.remove(); };
  d.querySelector('.nbPwaGo').onclick = () => { d.remove(); document.querySelector('.instBtn[data-inst="m"]')?.click(); };
  document.body.appendChild(d); FX.play('invite');
}
// ✨ a glowing fish shadow in the lake right in front of a newcomer's spawn, until the first fish is caught
function drawNbFish(X, Y, t) {
  if (!me?.nb || me.nb.v !== 2 || me.nb.f1 || me.cast) return;
  const s = Date.now() / 1000, x = (74.3 + Math.sin(s * .7) * .35) * TS + X, y = (52.7 + Math.cos(s * .5) * .2) * TS + Y; if (x < -TS || y < -TS || x > VW + TS || y > VH + TS) return; const a = .55 + Math.sin(s * 3) * .25;
  ctx.save(); const g = ctx.createRadialGradient(x, y, 0, x, y, TS * .9); g.addColorStop(0, `rgba(150,250,255,${a * .8})`); g.addColorStop(1, 'rgba(150,250,255,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, TS * .9, 0, 7); ctx.fill();
  ctx.globalAlpha = .85; ctx.shadowColor = '#bffcff'; ctx.shadowBlur = TS * .6; ctx.fillStyle = 'rgba(25,70,105,.85)';
  ctx.beginPath(); ctx.ellipse(x, y, TS * .42, TS * .16, Math.sin(s * .7) * .3, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x - TS * .38, y); ctx.lineTo(x - TS * .62, y - TS * .14); ctx.lineTo(x - TS * .62, y + TS * .14); ctx.fill();
  ctx.restore();
}
const nbFishHelp = () => nbDay1() && !me.nb.f1;   // talk a newcomer through their very first fish
const nbEggWaiting = () => nbDay1() && !!me.nb.egg && !me.nb.egg.h;
// 🖼️ newcomer + festival art (tools/add_nb_icons.py → assets/nb)
const NB_ART_V = 1;
const nbImg = (n, px, cls = '') => `<img class="nbI ${cls}" src="assets/nb/${n}.webp?v=${NB_ART_V}" alt="" style="width:${px}px;height:${px}px">`;
function nbTomorrowCard() {
  try { localStorage.setItem('lt_nbcard', '1'); } catch { }
  const e = me.nb?.egg, tmr = me.login?.tomorrow || 0, d = document.createElement('div'); d.className = 'hatchPop nbCard';
  const egg = e && !e.h ? `ไข่ของคุณฟักใน ${e.at ? Math.max(1, Math.ceil((e.at - Date.now() - clockOff) / 60e3)) + ' นาที' : 'เร็วๆ นี้'}` : 'ตกปลา 1 ตัว + ขายปลา = ได้ไข่สัตว์เลี้ยง';
  d.innerHTML = `<div>${nbImg('moon', 72)}<b>พรุ่งนี้รอคุณอยู่!</b><ul><li>${nbImg('gift', 34)}<p><b>สกู๊ตเตอร์ไฟฟ้าฟรี</b>และเงิน ${money(500)}</p></li><li>${nbImg('egg', 34)}<p>${egg}</p></li>${tmr ? `<li>${nbImg('coin', 34)}<p>โบนัสเข้าเกม ${money(tmr)}</p></li>` : ''}</ul><button class="primary">พรุ่งนี้เจอกัน</button></div>`;
  d.onclick = () => { d.remove(); };
  document.body.appendChild(d); FX.play('chime');
  if (nbTomorrowCard.sent !== 1) { nbTomorrowCard.sent = 1; send({ t: 'nbev', k: 'card' }); }
}
// 🌙 show the tomorrow card early (5 min in, or once the egg is earned): only half the newcomers stayed long enough to see it at the end
setInterval(() => {
  if (!nbDay1() || coachOn() || nbTomorrowCard.sent || panel || me.cast || $('.hatchPop') || !$('#tut')?.classList.contains('hidden')) return;
  try { if (localStorage.getItem('lt_nbcard')) return void (nbTomorrowCard.sent = 1); } catch { }
  if (Date.now() + clockOff - (me.nb.t0 || 0) >= 5 * 60e3 || me.nb.egg) nbTomorrowCard();
}, 15000);
// 🧩 HUD settings (Phase 2C, 13 Dec): the player hides HUD groups one by one (CSS body.hvOff-<k>, rules in the body.nlt block).
// Separate from NB_HUD (nbHide) and 👁️ (noHud/photo): those still work on top. Saved in localStorage lt_hudvis {k:1|0}; bad/missing = shown.
const HV_KEYS = ['status', 'quests', 'map', 'chat', 'ticker', 'buttons'];
function hvGet() { let o = {}; try { o = JSON.parse(localStorage.getItem('lt_hudvis') || '{}') || {}; } catch { o = {}; } const r = {}; for (const k of HV_KEYS) r[k] = o && typeof o === 'object' && o[k] === 0 ? 0 : 1; return r; }
function hvApply() { const v = hvGet(); for (const k of HV_KEYS) document.body.classList.toggle('hvOff-' + k, !v[k]); }
function hvSet(k) { if (!HV_KEYS.includes(k)) return; const v = hvGet(); v[k] = v[k] ? 0 : 1; try { localStorage.setItem('lt_hudvis', JSON.stringify(v)); } catch { } hvApply(); }
function hvReset() { try { localStorage.removeItem('lt_hudvis'); } catch { } hvApply(); }
hvApply();
// 🔠 text size 100 / 115 / 130 % (panels, dialogue, phone screens; never the HUD). This browser only.
const TS_STEPS = [1, 1.15, 1.3];
function txScale(v) { if (v !== undefined) { try { localStorage.setItem('lt_ts', String(v)); } catch { } } let x = 1; try { x = +localStorage.getItem('lt_ts') || 1; } catch { } if (!TS_STEPS.includes(x)) x = 1; document.documentElement.style.setProperty('--ts', String(x)); return x; }
txScale();
// ≪ ≫ beside the player's name: fold / unfold the status frame only (saved in this browser, user 14 Dec)
{ const pf = document.querySelector('#card .pfp'), b = document.createElement('button'); b.id = 'stFold'; b.type = 'button';
  const set = on => { document.body.classList.toggle('stFold', on); b.textContent = on ? '»' : '«'; b.title = on ? 'แสดงสเตตัส' : 'ซ่อนสเตตัส'; };
  let on = false; try { on = localStorage.getItem('lt_stfold') === '1'; } catch { }
  set(on); pf?.append(b);
  b.addEventListener('click', e => { e.stopPropagation(); e.preventDefault(); FX.play('click'); on = !on; set(on); try { localStorage.setItem('lt_stfold', on ? '1' : '0'); } catch { } }); }
// ---- NB_HUD start (pure: tools/hud.test.js reads this block)
// a v2 newcomer's first day: which HUD buttons show. ['cur', k] = from when step k is the current one (or done);
// ['done', k] = once step k is done; 'end' = after the whole path. Anything not listed is always shown.
const NB_N = [1, 1, 1, 1, 1, 1, 1];   // how many of each starter step (server NB: rod, first fish, sell, chat, buy, egg name, first job)
const NB_HUD = { runBtn: ['done', 0], restBtn: ['done', 1], phoneBtn: ['done', 2], cbOpen: ['cur', 3], emoBtn: 'end', passBtn: 'end', busBtn: 'end', evBtn: 'end', eyeBtn: 'end', ev7Btn: 'end', lkBtn: 'end', paperBtn: 'end', nmBtn: 'end', topupBtn: 'end', eventBar: 'end', goHomeBtn: 'end' };
function hudVisible(id, p, done) {
  const r = NB_HUD[id]; if (!r || done) return true;
  if (r === 'end') return false;
  const ok = k => (p[k] || 0) >= NB_N[k], cur = NB_N.findIndex((n, k) => !ok(k));
  return r[0] === 'done' ? ok(r[1]) : ok(r[1]) || cur >= r[1] || cur < 0;
}
// ---- NB_HUD end
function paintNb(box) {
  if (!paintNb.opened) { paintNb.opened = 1; if ($('#card')?.classList.contains('mini')) setCard(false); }   // newcomers see the list open (once; they can fold it)
  const S = G.nbSteps, p = me.nb.p || [], done = S.filter((st, i) => (p[i] || 0) >= st.n).length, first = S.findIndex((st, i) => (p[i] || 0) < st.n);
  $('#qBox').classList.add('nb'); $('#qBox').classList.remove('qDone'); $('#qCount').textContent = `${done}/${S.length}`; const hd = $('#qBox .qHead span'); if (hd) hd.textContent = '🌱 ภารกิจมือใหม่';
  const html = S.map((st, i) => { const ok = (p[i] || 0) >= st.n; return `<button class="qRow ${ok ? 'done' : ''} ${i === first ? 'cur' : ''}" data-nb="${ok ? '' : i}"><i>${ok ? '☑' : i === first ? '◆' : '☐'}</i><span>${esc(st.text)} <small>${st.n > 1 ? `(${Math.min(p[i] || 0, st.n)}/${st.n}) ` : ''}${st.money ? '+' + money(st.money) : '+💎' + st.gems}</small></span></button>`; }).join('')
    + `<div class="qRow rew"><i>🎁</i><span>ครบ ${S.length} ข้อ: 💎${G.nbEnd.gems} + 🥚 ไข่สัตว์เลี้ยง</span></div>`;
  if (box.dataset.h === html) return; box.dataset.h = html; box.innerHTML = html;
  box.querySelectorAll('[data-nb]').forEach(b => b.onclick = () => { if (b.dataset.nb !== '') nbTap(+b.dataset.nb); });
}
// 📘 town guide (rules: server/tguide.js): the current chapter sits on top of today's quests; tap a step = arrow there / open its app
function tgRows() {
  return '';   // 🙈 📘 town guide taken off (user-set 19 Dec)
  const T = me?.tg, C = G.tguide?.ch, ch = T && !T.done && C?.[T.c]; if (!ch) return '';
  const s = T.s || {}, first = ch.steps.findIndex(st => !s[st.id]);
  const head = `<button class="qRow tgHead" data-tgp="1"><i>📘</i><span>คู่มือเมือง บทที่ ${T.c + 1}/${C.length}: ${ch.icon} ${esc(ch.name)} <small>+${money(ch.money)}${ch.gems ? ' 💎' + ch.gems : ''} ›</small></span></button>`;
  if (ch.lv && (me.lv || 1) < ch.lv) return '';   // nothing to do until that level: hide the guide (it comes back at the level)
  return head + ch.steps.map((st, i) => `<button class="qRow tg ${s[st.id] ? 'done' : ''} ${i === first ? 'cur' : ''}" data-tg="${s[st.id] ? '' : st.id}"><i>${s[st.id] ? '☑' : i === first ? '◆' : '☐'}</i><span>${esc(st.text)}${i === first && (tgGo(st) || st.open) ? `<em>› แตะเพื่อ${tgGo(st) ? 'เดินไปอัตโนมัติ' : 'เปิดเลย'}</em>` : ''}</span></button>`).join('');
}
const tgGo = st => st?.go === '@job' ? workTarget(me.career) : st?.go;
function tgTap(id) {
  const ch = G.tguide.ch[me.tg.c], st = ch?.steps.find(x => x.id === id); if (!st) return; FX.play('click');
  const k = tgGo(st); if (k && targetOf(k)) return setGuide(k, false, true);
  if (st.open === 'pets') return FN.openPets(); if (st.open === 'ideas') return FN.openIdeas(); if (st.open === 'folks') return FN.openFolks(); if (st.open === 'gang') return FN.openGang();
  toast(st.text, ch.icon);
}
function tguidePanel() {
  const C = G.tguide?.ch || [], T = me.tg;
  if (!T) return '<h2>📘 คู่มือเมือง</h2><div class="sub">ทำภารกิจมือใหม่ให้ครบก่อน แล้วคู่มือเมืองจะเปิดให้ทีละบท</div>';
  const rw = ch => `<span class="tgR">${fkCoin(ch.money)}${ch.gems ? fkGem(ch.gems) : ''}</span>`, cur = T.done ? null : C[T.c], lock = cur?.lv && (me.lv || 1) < cur.lv;
  const now = cur ? `<div class="tgN"><header><i>${cur.icon}</i><p><small>บทที่ ${T.c + 1} จาก ${C.length}</small><b>${esc(cur.name)}</b></p>${rw(cur)}</header>${cur.steps.map(st => { const ok = T.s?.[st.id]; return `<div class="${ok ? 'ok' : ''}"><u></u><p>${esc(st.text)}</p>${ok || lock ? '' : B('ไป', { fn: 'tgStep', id: st.id })}</div>`; }).join('')}${lock ? `<small>🔒 ถึง Lv.${cur.lv} แล้วค่อยทำบทนี้</small>` : ''}</div>` : '';
  const rest = C.map((ch, i) => i === T.c && !T.done ? '' : `<div class="tgL${i < T.c || T.done ? ' ok' : ''}"><i>${ch.icon}</i><p><small>บทที่ ${i + 1}</small><b>${esc(ch.name)}</b></p>${i < T.c || T.done ? '<em>ผ่านแล้ว</em>' : rw(ch)}</div>`);
  return `<h2>📘 คู่มือเมือง</h2>${T.done ? '<div class="jobbox ok">จบคู่มือเมืองแล้ว เก่งมาก!</div>' : `${now}<div class="tgE"><span>จบครบ ${C.length} บท รับเพิ่ม</span>${rw(G.tguide.end)}</div>`}
    ${rest.slice(T.done ? 0 : T.c + 1).some(Boolean) ? `<div class="secT">${T.done ? 'ทุกบท' : 'บทต่อไป'}</div><div class="tgG">${rest.slice(T.done ? 0 : T.c + 1).join('')}</div>` : ''}${!T.done && T.c ? `<details><summary>บทที่ผ่านแล้ว ${T.c} บท</summary><div class="tgG">${rest.slice(0, T.c).join('')}</div></details>` : ''}${T.done ? '' : B('ไม่ต้องแนะนำแล้ว', { fn: 'tgSkip' }, 'rwQ')}`;
}
function paintQuestBox() {
  const q = me.quests, box = $('#qList'); if (!box) return;
  if (nbActive() && G.nbSteps) return paintNb(box);
  const tgr = tgRows(); $('#qBox').classList.toggle('nb', !!tgr);   // 📘 guide running: the compact card shows its current step (phones too)
  if (tgr && !paintQuestBox.tgOpen) { paintQuestBox.tgOpen = 1; if ($('#card')?.classList.contains('mini')) setCard(false); }   // open once per visit, like the starter list
  { const t = tgr ? '📘 คู่มือเมือง' : '📜 เควสต์วันนี้', hd = $('#qBox .qHead span'); if (hd && hd.textContent !== t) { hd.textContent = t; box.dataset.h = ''; } }
  if (!q) return;
  const jt = me.jobTip ? `<div class="qRow cur"><i>💼</i><span>${esc(me.jobTip)}</span></div>` : '';
  const done = q.list.filter(x => x.done).length; $('#qBox').classList.toggle('qDone', !tgr && !jt && done === 3); $('#qBox').classList.toggle('hasJt', !!jt); $('#qCount').textContent = tgr ? `${me.tg.c + 1}/${G.tguide.ch.length}` : `${done}/3`;
  const first = tgr ? -1 : q.list.findIndex(x => !x.done);
  const html = tgr + jt + q.list.map((x, i) => {
    const tgt = x.type === 'earn' ? workTarget(me.career) : questTgt(x.type);
    return `<button class="qRow ${x.done ? 'done' : ''} ${i === first ? 'cur' : ''}" data-q="${x.done ? '' : tgt || ''}"><i>${x.done ? '☑' : i === first ? '◆' : '☐'}</i><span>${esc(x.text)} <small>(${Math.min(x.p, x.n)}/${x.n})</small>${i === first && tgt ? '<em>› แตะเพื่อเดินไปอัตโนมัติ</em>' : ''}</span></button>`;
  }).join('') + `<button class="qRow rew" data-open-r="1"><i>🎁</i><span>รางวัลความคืบหน้า${achTodo().length ? ' <i class="dot"></i>' : ''} <small>เข้าเกม ${me.login?.streak || 0} วันติด</small></span></button><button class="qRow more" data-open-q="1"><span>ดูเควสต์ทั้งหมด ›</span></button>`;
  if (box.dataset.h === html) return; box.dataset.h = html; box.innerHTML = html;
  box.querySelectorAll('[data-q]').forEach(b => b.onclick = () => { FX.play('click'); if (b.dataset.q) setGuide(b.dataset.q, false, true); else openPanel({ kind: 'quests', tab: 'day' }); });
  box.querySelector('[data-open-q]').onclick = () => { FX.play('click'); openPanel({ kind: 'quests', tab: 'day' }); };
  box.querySelectorAll('[data-tg]').forEach(b => b.onclick = () => { if (b.dataset.tg) tgTap(b.dataset.tg); });
  box.querySelector('[data-tgp]')?.addEventListener('click', () => { FX.play('click'); openPanel({ kind: 'tguide' }); });
  box.querySelector('[data-open-r]').onclick = () => { FX.play('click'); openPanel({ kind: 'rewards' }); };
}
function paintPhoneBadge() {
  if (!me) return;
  const pending = me.mailN > 0 || !!me.bills?.length || achTodo().length > 0 ||
    chatNew() || tbOwed().length > 0 || (job('rider') && me.jobs?.some(j => j.state === 'open'));
  $('#phoneBtn')?.classList.toggle('has', !!pending);
  $('#fmPI')?.classList.toggle('has', !!pending);
}

function paintHud() {
  try { nbHudApply(); } catch { }
  if (pendingDaily && !dailyWait() && !panel && !$('.hatchPop')) { const d = pendingDaily; pendingDaily = null; setTimeout(() => showDaily(d), 1500); }
  if (!me) return;
  const c = G.careers[me.career];
  if (window.__lastCar !== undefined && window.__lastCar === 'none' && me.career !== 'none' && CAREER_TARGET[me.career] && !obOn() && !(fsOn() && ngBoss()) /* first steps: the boss who hands out the work stands right here */) setGuide(me.career === 'rider' && !lic('driving') ? 'dealer' : CAREER_TARGET[me.career], true);   // just hired: arrow to the first workplace
  window.__lastCar = me.career;
  if ((me.docjob?.dest || '') !== (window.__docDest || '')) { const o = targetOf(window.__docDest); if (guide && o && guide.x === o.x && guide.y === o.y) { guide = null; paintNav(); } window.__docDest = me.docjob?.dest || ''; if (me.docjob) setGuide(me.docjob.dest, true); }   // a new envelope: point the way · none any more: its arrow goes too
  $('#card').classList.toggle('admin', !!me.admin); $('#godBtn').classList.toggle('hidden', !me.admin); { const fb = $('#flyBtn'); if (fb) { fb.classList.toggle('hidden', !me.admin); fb.classList.toggle('on', !!me.god?.fly); } }
  $('#meCareer').textContent = me.career === 'none' ? '🙂 ว่างงาน' : `${c.icon} ${c.name} Lv.${me.lv}`;
  // ring around the portrait: progress to the next job level
  const jx = me.jx, pct = !jx ? 0 : jx.max ? 100 : Math.min(100, jx.cur / jx.need * 100);
  $('#jx').classList.toggle('hidden', !jx && !document.body.classList.contains('farm') && !document.body.classList.contains('warm'));   // 🍂 warm: long 'EXP อาชีพ' bar always shown (user ask 13 Dec)   // 🌾 farm HUD: the EXP bar always sits under health (empty until a job)
  if (!jx) { $('#jxL').textContent = document.body.classList.contains('farm') ? '' : document.body.classList.contains('warm') ? 'EXP อาชีพ' : 'EXP'; $('#jxV').textContent = 'ยังไม่มีอาชีพ'; $('#jxU').style.width = '0%'; }
  if (jx) {
    $('#jxL').textContent = `${document.body.classList.contains('farm') ? '' : document.body.classList.contains('warm') ? 'EXP อาชีพ · ' : 'EXP '}${c.name} Lv.${jx.L}${jx.pay ? ` · เงิน +${jx.pay}%` : ''}`;
    $('#jxV').textContent = jx.max ? 'MAX' : me.career === 'office' ? `${Math.floor(jx.cur)}/${jx.need} กะ · ${pct.toFixed(1)}%` : `${(Math.floor(jx.cur * 10) / 10).toFixed(1)}/${jx.need}${jx.gain < 100 ? ` · ได้ ${jx.gain}%` : ''}`;
    $('#jxU').style.width = pct + '%';
    { const pj = window.__jxP, k = me.career; if (pj && pj.k === k && !jx.max) { const d = jx.L === pj.L ? jx.cur - pj.cur : 0; if (d > 0.004 && P.get(myId)) gain('xp', '⭐', 'EXP', d); } window.__jxP = { k, L: jx.L, cur: jx.cur }; }   // ⭐ show the EXP each action gave
  }
  $('#lvRing').style.background = `conic-gradient(#ffc94d ${pct}%, rgba(255,255,255,.12) 0)`; $('#lvPct').textContent = `★ ${pct.toFixed(1)}%`;
  paintQuestBox();
  // status pills (icons from the UI sheet where we have one)
  const ic = (f, alt) => f ? `<img src="assets/ui/${f}.png" alt="">` : alt;
  const DZ_IC = { cold: 'cold', flu: 'cold', poison: 'belly', insomnia: 'sleepless', exhaust: 'tired', malnut: 'hungry' };
  const chips = (me.dz || []).map(d => `<span class="chip bad" data-dz="${d}">${DZ_IC[d] ? `<img src="assets/lbi/dz_${DZ_IC[d]}.webp?v=1" alt="">` : G.diseases[d].icon} ${G.diseases[d].name}</span>`);
  if (me.awake > 32 * 60 && !(me.dz || []).includes('insomnia')) chips.push(`<span class="chip warnc" data-dz="_sleepy">${ic('i_sleepy')} ง่วงนอน</span>`);
  if (me.happy < 20) chips.push(`<span class="chip bad" data-dz="_sad">${ic('i_sad')} ซึมเศร้า</span>`);
  if (me.craving) chips.push(`<span class="chip crave" data-dz="_crave">${ic('i_bulb')} อยากกิน${itemIco(me.craving.item, 24, 18)}${esc(G.items[me.craving.item].name)}</span>`);
  { const d = P.get(myId)?.dk, l = dkLv(P.get(myId)); if (l) chips.push(`<span class="chip crave" data-dz="_drunk">${l === 2 ? '🥴 เมาหนัก' : '🍺 มึนๆ'} ${Math.max(1, Math.ceil((d[0] - Date.now() - clockOff) / 60e3))}น.</span>`); }   // 🍸 how long until sober
  for (const [k, u] of me.bf || []) { const b = G.buffs?.[k], m = Math.ceil((u - Date.now() - clockOff) / 60e3); if (b && m > 0) chips.push(`<span class="chip study" data-dz="_bf" title="${esc(b.desc)}">${b.icon} ${b.name} ${m}น.</span>`); }   // 🍳 chef dish buffs
  if (me.docjob) chips.push(`<span class="chip study" data-dz="_doc">📄 ${me.docjob.lim ? `ด่วน <b class="docT" data-t="${me.docjob.lim}"></b>` : 'ส่งเอกสาร'}</span>`);
  if (me.spouseNear) chips.push('<span class="chip buff" data-dz="_spouse">💞 คู่รัก +10%</span>');
  if (me.gpty) { const m = Math.ceil((me.gpty[1] - Date.now() - clockOff) / 60e3); if (m > 0) chips.push(`<span class="chip buff" data-dz="_gpty" title="${tr('เงินจากงานเพิ่ม')}">🍖 ${tr('ปาร์ตี้หมูกระทะ')} +${Math.round(me.gpty[0] * 100)}% ${m}น.</span>`); }   // 🎉 gang BBQ party pay buff
  if (me.desk >= 0 && me.enrolled) chips.push(`<span class="chip study" data-dz="_study">📖 คาบ ${me.classes + 1}/${G.licenses[me.enrolled]?.classes || 1}</span>`);
  if (nbEggWaiting()) chips.push(`<span class="chip study" data-dz="_nbegg">${nbImg('egg', 18)} ${me.nb.egg.n ? esc(me.nb.egg.n) : 'ไข่'} ฟักใน ${me.nb.egg.at ? Math.max(1, Math.ceil((me.nb.egg.at - Date.now() - clockOff) / 60e3)) + ' น.' : 'พรุ่งนี้'}</span>`);
  { const tn = Date.now() + clockOff, mn = x => Math.ceil((x - tn) / 60e3);   // 🙏 active buffs (blessing from praying / giving alms, merit from releasing fish)
    if ((me.bless || 0) > tn) chips.push(`<span class="chip buff" data-dz="_bless">✨ พร ${mn(me.bless)}น.</span>`);
    if ((me.merit || 0) > tn) chips.push(`<span class="chip buff" data-dz="_merit">🙏 บุญ ${mn(me.merit)}น.</span>`); }
  if (me.prayed === 0 && (me.lv || 0) >= 2) chips.push('<span class="chip study" data-dz="_pray">🪷 ยังไม่ได้ทำบุญวันนี้</span>');
  const jobC = me.career === 'none' && !nbActive() && !ngOn() ? '<span class="chip jobC" data-dz="_job">💼 ยังว่างงาน · แตะหางาน</span>' : '';
  $('#statusBox').classList.toggle('hidden', !chips.length && !jobC); guestBar(!!me?.guest);
  { const n = me.mailN || 0, f = $('#mailFab'); if (f) { f.classList.toggle('hidden', !n); $('#mailFabN').textContent = n > 9 ? '9+' : n; if (!f.onclick) f.onclick = () => openPanel({ kind: 'mail' }); } }
  { const lv = 'Lv.' + (me.lv || 1), e = $('#meLv'); if (e && e.textContent !== lv) e.textContent = lv; }   // 🎀 Career Level ribbon: me.lv = the current career's level (same number as the job label), not an account level (body.nlt shows it; #lvRing stays the job EXP ring)
  paintPortrait();
  paintPhoneBadge();
  const dzBox = $('#dzChips'), fold = lsGet('lt_stFold') === '1', html = jobC + (!chips.length ? '' : fold ? `<span class="chip ${chips.some(x => x.includes('chip bad')) ? 'bad' : 'study'}" data-dz="_fold">📋 สถานะ ${chips.length} ▸</span>` : (() => { const bad = c => /chip (bad|warnc)/.test(c), up = chips.filter(c => !bad(c)), dn = chips.filter(bad); return (up.length ? `<div class="bfRow"><b class="bfT">${tr('บัพ')}</b>${up.join('')}</div>` : '') + (dn.length ? `<div class="bfRow dn"><b class="bfT">${tr('ดีบัพ')}</b>${dn.join('')}</div>` : ''); })() + '<span class="chip" data-dz="_fold">◂ ซ่อน</span>');   // ✨ buffs row, 💢 debuffs row (user ask 13 Dec)   // 📋 tap to fold the status chips (they cover the map on phones)
  if (dzBox.dataset.h !== html) { dzBox.dataset.h = html; dzBox.innerHTML = html; dzBox.querySelectorAll('[data-dz]').forEach(c => c.onclick = () => dzInfo(c.dataset.dz)); bindSpr(dzBox); }
  if (me.money !== nbMoneyLast) { nbMoneyPrev = nbMoneyLast ?? me.money; nbMoneyLast = me.money; }
  if (!nbCount) { const m = $('#meMoney'); m.textContent = me.monInf ? '∞' : Math.abs(me.money) >= (CLN.on ? 1e6 : 1e7) ? kNum(me.money) : Math.floor(me.money).toLocaleString('en-US'); /* full amount up to 7 digits, then 12.3M (user ask 14 Dec; tap title = full) */ m.title = Math.round(me.money).toLocaleString('en-US') + ' LC'; } { const g = $('#meGems'); g.textContent = me.gemInf ? '∞' : kNum(me.gems); g.title = (me.gems || 0).toLocaleString('en-US') + ' 💎'; }
  const qs = me.quests; if (qs) { const d = qs.list.filter(x => x.done).length; const ql = $('#qline'); ql.textContent = d === 3 ? '📜 เควสต์ครบแล้ว ✅' : `📜 เควสต์ ${d}/3 · กดดู`; ql.title = d === 3 ? 'เควสต์ครบแล้ว' : `เควสต์ ${d}/3`; ql.classList.toggle('done', d === 3); ql.classList.toggle('all', d === 3); ql.classList.toggle('hidden', d === 3); }
  $('#bJ').style.width = (me.happy ?? 80) + '%'; $('#vJ').textContent = Math.floor(me.happy ?? 80);
  jailBar();
  { const v = me.virtue || 0, e = $('#meVirtue'), t = `😇 ${v > 0 ? '+' : ''}${v}`; if (e.dataset.v !== t) { e.dataset.v = t; e.textContent = t; e.style.background = v >= 500 ? '#e8b923' : v > 0 ? '#3a9a4a' : v <= -500 ? '#8a1c1c' : v < 0 ? '#c0482b' : '#6b6b6b'; e.dataset.tier = v >= 500 ? 'gold' : v > 0 ? 'good' : v < 0 ? 'bad' : 'zero'; } }
  $('#bJ').style.background = me.happy < 20 ? '#7d7d9c' : me.happy < 45 ? '#d9a94a' : '#f08ad0';
  $('#bE').style.width = Math.min(100, me.energy / (me.eCap || 100) * 100) + '%'; $('#bH').style.width = me.hunger + '%'; $('#bL').style.width = Math.min(100, me.health / (me.hCap || 100) * 100) + '%';
  $('#vE').textContent = Math.floor(me.energy) + (me.eCap > 100 ? '/' + me.eCap : ''); $('#vH').textContent = Math.floor(me.hunger); $('#vL').textContent = Math.floor(me.health) + (me.hCap > 100 ? '/' + me.hCap : '');
  hudDelta('money', me.monInf ? null : me.money, $('#card .l1'), 1);   // floating +n / -n on the HUD when a value really moves
  for (const [k, v] of [['energy', me.energy], ['hunger', me.hunger], ['health', me.health], ['happy', me.happy ?? 80]]) { const b = $(`.bar[data-bar="${k}"]`); if (!b) continue; b.classList.toggle('low', v < 25); hudDelta(k, v, b, 3); }
  { const fun = me.pose === 'fun', bed = me.pose === 'bed';   // ▶▶ next to the bars that are filling fast (park rides, sleeping)
    for (const [k, on] of [['energy', (fun || bed) && me.energy < (me.eCap || 100) || (me.pose === 'seat' || me.pose === 'rest') && me.energy < 50], ['health', fun && me.health < (me.hCap || 100)], ['happy', fun && (me.happy ?? 80) < 100]]) document.querySelector(`.bar[data-bar="${k}"]`)?.classList.toggle('boost', !!on); }
  $('#card').style.borderLeftColor = COLORS[me.avatar ?? 0] || '#999';
  // (card size changes are caught by the ResizeObserver in music.js: reading offsetHeight here forced a layout on every 'me' message)
  $('#restBtn').classList.toggle('on', me.pose === 'rest');
  { const fl = me.pose !== 'rest' && me.ride && [...P.values()].some(p => p.ps === myId) ? 'fling' : '', rb = $('#restBtn'); if ((rb.dataset.s || '') !== fl) rb.dataset.s = fl; }
  const atDesk = me.career === 'office' && me.chair != null && me.chair >= 0 || me.desk != null && me.desk >= 0; $('#mgBtn').classList.add('hidden'); if (!$('#mg').classList.contains('hidden') && !JG.cur && !$('#mgBody .mgEnd') && !$('#mg.sftW') && !$('#gLinkBtn')) mgClose();   // (mini-games were removed)
  if (!placing && !picking) $('#restBtn').innerHTML = me.pose === 'rest' ? '<span>🧍</span><small>ลุก</small>' : me.ride && [...P.values()].some(p => p.ps === myId) ? '<span>🤸</span><small>เหวี่ยงลง</small>' : '<span>😌</span><small>พัก</small>';   // 🤸 riding with passengers: rest = fling them off
  $('#begBtn').classList.toggle('hidden', !job('beggar'));
  $('#begBtn').classList.toggle('on', me.pose === 'beg');
  $('#begBtn').innerHTML = me.pose === 'beg' ? '<span>🧍</span><small>ลุก</small>' : '<span>🥣</span><small>ขอทาน</small>';

  paintNav(); CLN.paint();
  const dn = $('#downView');
  if (me.down) {
    dn.classList.remove('hidden');
    paintDown();
  } else dn.classList.add('hidden');
}
// knocked out / jailed: show what is happening and when it ends
function paintDown() {
  const dn = $('#downView'); if (!me?.down) return;
  const left = me.down.until ? Math.max(0, Math.ceil((me.down.until - Date.now() - clockOff) / 1000)) : 0, mm = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
  dn.innerHTML = me.down.kind === 'veg' ? `<b>🥬 หิวจนหมดแรง นอนเป็นผัก</b><span>ฟื้นในอีก <b class="big-cd">${mm}</b></span>`
    : me.down.kind === 'jail' ? `<b>⛓️ ติดคุกอยู่ที่สถานีตำรวจ</b><span>พ้นโทษในอีก <b class="big-cd">${mm}</b></span>`
    : `<b>🚑 หมดสติอยู่บนเตียงโรงพยาบาล</b><span>พักฟื้นสักครู่ เจ้าหน้าที่กำลังรักษาให้</span><span>ฟื้นในอีก <b class="big-cd">${mm}</b> · รักษาโรคให้หายด้วย${me.down.free ? ' · <b>ฟรี 💚</b>' : ''}</span>`;
}
setInterval(() => { if (me?.down) paintDown(); }, 500);
// 🎉 a festival on now (server/data.js FESTS): its line in the event bar; on New Year's Eve a live countdown to midnight
function festText() {
  const F = wd?.fest; if (!F) return '';
  if (F.ny) { const left = Math.max(0, Math.floor((F.ny - (Date.now() + clockOff)) / 1000)); if (left > 0) { const h = Math.floor(left / 3600), mm = Math.floor(left / 60) % 60, ss = left % 60; return `🎆 นับถอยหลังปีใหม่ ${h}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')} · เที่ยงคืนมีพลุทั้งเมืองที่ลานน้ำพุ`; } }
  return `${F.icon} ${F.text}`;
}
setInterval(() => { if (wd?.fest?.ny && !wd.ev) paintEvent(); }, 1000);
setInterval(() => { if (panel?.kind === 'bag' && typeof nbEggWaiting === 'function' && nbEggWaiting()) refreshPanel(true); }, 30000);   // the egg countdown in the bag
const FEST_ART = { newyear: ['ev_newyear', 'firework'], cny: ['ev_cny', 'angpao'], valentine: ['ev_valentine', 'heart'] };   // [banner, icon] (null = emoji only)
function festCardSoon(ms = 2500) { if (!festCardSoon.t) festCardSoon.t = setTimeout(() => { festCardSoon.t = 0; festCard(); }, ms); }   // one pending check at a time (wd arrives every second)
function festCard() {   // 🎉 a festival's card with its banner, once a day (never over a newcomer's first steps or an open panel)
  const F = wd?.fest, art = F && FEST_ART[F.id]; if (!art || !me || newDay() || $('.festCard')) return;   // (nothing on somebody's first day: they get it tomorrow)
  if (F.id === 'newyear' && [23, 0].includes(new Date(Date.now() + clockOff + 252e5).getUTCHours())) return void festCardSoon(6e5);   // not over the countdown, the fireworks and the group picture (a new day = a new card, at midnight sharp)
  if (panel || dlgQ || msQ || placing || obOn() || $('#reqs .req') || $('#daily')?.offsetParent || $('.hatchPop') || !$('#tut').classList.contains('hidden')) return void festCardSoon(3000);   // wait for the newcomer's first steps, a notice with buttons, the daily bonus, tutorial or another card
  const k = 'lt_fest_' + F.id + '_' + thaiDay(Date.now() + clockOff); try { if (localStorage.getItem(k)) return; localStorage.setItem(k, '1'); } catch { }
  const d = document.createElement('div'); d.className = 'hatchPop festCard';
  const ico = px => art[1] ? nbImg(art[1], px) : `<i style="font-style:normal;font-size:${px}px">${F.icon}</i>`;
  d.innerHTML = `<div>${art[0] ? `<img class="festBan" src="assets/nb/${art[0]}.webp?v=${NB_ART_V}" alt="">` : `<div style="font-size:64px">${F.icon}</div>`}<b>${ico(34)} ${esc(F.name)}</b><span>${esc(F.text)}</span><button class="primary">${ico(24)} เย้!</button></div>`;
  d.onclick = () => d.remove(); document.body.appendChild(d); FX.play('chime');
}
function paintEvent() {
  const e = $('#eventBar'), ev = wd?.ev || (wd?.fest ? { text: festText() } : null);
  // 📢 a new event runs once along the top, then goes away (still in 📱 weather + 📅 events)
  // a clock inside it (New Year's countdown) only changes its digits: painting the whole line again each second started the run anew (31 Dec)
  const T = ev ? tr(ev.text) : '', CD = /\d+:\d\d:\d\d/, key = T.replace(CD, '#');
  if (ev) { if (e.dataset.t === key) { const c = e.querySelector('.evCd'), n = T.match(CD)?.[0]; if (c && n && c.textContent !== n) c.textContent = n; } else { e.dataset.t = key; e.innerHTML = `<span>${esc(T).replace(CD, '<b class="evCd">$&</b>')}</span>`; e.classList.remove('hidden');
    e.firstElementChild.addEventListener('animationend', () => e.classList.add('hidden'), { once: true }); } } else { e.classList.add('hidden'); e.dataset.t = ''; }
  document.body.classList.toggle('hasEvent', false);
  placeLogSoon();   // once per frame at most (was a forced layout on every world message)
}
// same clock as the server: days are slow, nights run twice as fast (server/data.js CLOCK)
const hourOfPhase = m => { const c = G.clock || { dawn: 0, dusk: 24, dayMin: 24 }, dayH = c.dusk - c.dawn; return m < c.dayMin ? c.dawn + m * dayH / c.dayMin : (c.dusk + (m - c.dayMin) * (24 - dayH) / (G.dayMs / 60000 - c.dayMin)) % 24; };
const hourNow = () => FORCE_PHASE !== null ? +FORCE_PHASE * 24 : hourOfPhase(((((Date.now() + clockOff + (wd?.toff || 0)) % G.dayMs) + G.dayMs) % G.dayMs) / 60000);
// 🍗 hunger has no bar or chip: your character grumbles over their head instead (user-set 12 Dec)
const HUNGRY = [['หิวจัง… หาอะไรกินดีกว่า', 'ท้องเริ่มร้องแล้วนะ', 'อยากกินข้าวมันไก่จัง'], ['หิวมากเลย ไม่ไหวแล้ว', 'ท้องร้องจ๊อกๆ เลย', 'ขอข้าวสักจานเถอะ'], ['หิวจนตาลาย… ต้องกินเดี๋ยวนี้!', 'ไม่มีแรงแล้ว ขอกินก่อน']];
let hungryT = 0;
setInterval(() => {
  if (!me || me.hunger == null || me.hunger >= 35 || me.down || G?.foodE) return;
  const lv = me.hunger < 10 ? 2 : me.hunger < 20 ? 1 : 0, gap = [60, 35, 20][lv] * 1000, t = performance.now(), s = P.get(myId);
  if (!s || t - hungryT < gap || s.bubble && t < s.bt) return;
  const L = HUNGRY[lv]; hungryT = t; s.bubble = tr(L[Math.random() * L.length | 0]); s.bt = t + 4500;
}, 3000);
