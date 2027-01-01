'use strict';
// 🍃 help for a slow device or a slow line (part of game.js: the server puts this file back at its `//#part smooth.js` line; owner, 2 Jan). The watchers of phones = paceWatch / dprWatch in input.js.
const smPut = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { } };
const smOn = () => ECO && FX_LOW && SMX && AUTO30;
// one tap: everything that makes the picture lighter at once; a second tap gives it all back (only how it looks: nothing of the player's game)
FN.smooth = () => {
  const on = !smOn(), full = !HALF_ATLAS; ECO = on || TOUCH_UI; ECO_SET = on; SMX = FX_LOW = AUTO30 = on; DPR_LOW = false; FPS_CAP = 0; smHint(false);
  for (const k of ['lt_eco', 'lt_smx', 'lt_fxlow', 'lt_auto30']) smPut(k, on ? '1' : null);
  for (const k of ['lt_ecoauto', 'lt_fps', 'lt_dprlow2']) smPut(k, null);   // (not DPR_LOW: a ground baked at 1x and stretched on a sharper screen took 4 times as long without a graphics card, 2 Jan)
  if (on && full) { smPut('lt_lite', '1'); location.reload(); return; }   // (the big pictures only go with a new page)
  resize(); if (panel) refreshPanel(true); toast(on ? 'ลดภาพให้แล้ว คืนได้ที่ตั้งค่า แท็บจอ' : 'คืนภาพเต็มแล้ว', '🍃');
};
// 💻 a computer that is slow while walking turns the battery saver on by itself (it was phones only); never for someone who turned it off. The phone watchers go on from there.
let eaS = 0, eaN = 0, eaL = 0;
function pcWatch(dt, idle) {
  if (ECO || ECO_SET || FPS_CAP || idle || document.hidden || LD.on || performance.now() < 25e3) return;
  eaN++; eaS += dt; if (dt > .03) eaL++; if (eaS < 8) return;
  const slow = eaL / eaN > .35; eaS = eaN = eaL = 0; if (!slow) return;
  ECO = true; smPut('lt_ecoauto', '1'); resize(); toast('เครื่องเริ่มหน่วง เกมลดแสงเงาให้แล้ว', '🍃');
}
// 🚶 passers-by: with the button on, every second one of them is drawn (always the same ones). Measured 2 Jan: all of them together are only 2–8% of a picture, so nobody loses them without asking
const smCrowd = p => SMX && smOn() && !!p.crowd && p.id % 2 !== 0;
// 📶 the clock's last line says when the line is slow or gone; 🍃 a small button, once a day at most, when the device stays slow
let smTxt = '', smBad = 0, smGood = 0, smAt = 0;
function smHint(on) {
  let e = document.getElementById('smHint'); if (!on) { e?.remove(); return; } if (e) return;
  e = document.createElement('div'); e.id = 'smHint'; e.innerHTML = `<b>เครื่องเริ่มหน่วง</b><button data-k="go">ทำให้ลื่น</button><button data-k="x" aria-label="ปิด">✕</button>`; document.body.append(e);
  e.addEventListener('click', v => { const k = v.target.closest('button')?.dataset.k; if (k === 'go') FN.smooth(); else if (k) smHint(false); });
  setTimeout(() => smHint(false), 15e3);
}
const smTag = () => `<i style="color:#ffb35c!important">${smTxt}</i>`;
function smLine() {   // '' = fine
  if (!G || !me || restartAt || document.hidden || LD.on) return '';
  if (!ws || ws.readyState !== 1) return 'เน็ตหลุด กำลังต่อ';
  return Date.now() - lastMsgT > 3500 || LG.ask && performance.now() - LG.ask > 2500 || LG.rtt > 900 ? 'สัญญาณช้า' : '';
}
setInterval(() => {
  const s = smLine(); if (s) { smBad++; smGood = 0; } else { smGood++; if (smGood > 3) smBad = 0; }
  const show = s && smBad > 1 ? s : smGood <= 3 ? smTxt : ''; if (smTxt !== show) smNet(show);
  const t = performance.now(); if (t < 150e3 || t - smAt < 20e3 || !G || !me || me.guest || document.hidden || panel || document.querySelector('.hatchPop,#reqs .req') || smOn()) return;   // (150 s: the quiet steps of the watchers come first)
  smAt = t;
  const f = LG.wn ? 1000 * LG.wn / LG.ws : 99, secs = LG.ws; LG.wn = LG.ws = 0; if (secs < 8000 || f >= 24) return;
  const day = new Date().toDateString(); try { if (localStorage.getItem('lt_smask') === day) return; } catch { } smPut('lt_smask', day); smHint(true);
}, 1000);
function smNet(s) { smTxt = s; const e = $('#cbOn'); if (e && s) e.innerHTML = smTag(); }   // (hud.js puts the number of players back)
