// 🍃 clean HUD (part of game.js, see server/static.js; owner's pick 31 Dec, docs/design/ux_hud.md draft E): one dark see-through material, few things on the screen, look = public/css/hudclean.css
// body.cln = this look; ⚙️ ตั้งค่า → จอ → หน้าตาปุ่ม goes back to the old one (lt_hudlook = 'old', this browser only)
const CLN = { on: true };
{
  const B = document.body, still = matchMedia('(prefers-reduced-motion:reduce)'); try { CLN.on = localStorage.getItem('lt_hudlook') !== 'old'; } catch { }
  const live = () => B.classList.contains('cln'), put = () => { B.classList.toggle('cln', CLN.on && B.classList.contains('nlt') && !B.classList.contains('farm') && !B.classList.contains('x')); { const v = $('#meVirtue'); if (live()) $('#card .pfp').append(v); else if (v.parentElement.classList.contains('pfp') && !B.classList.contains('farm')) $('#card .sInfo').prepend(v); }   /* good points sit on the face, the old look has them in its box */
    untight(); placeLog.full = 0; placeLog(); try { paintHud(); } catch { } };
  CLN.set = on => { CLN.on = !!on; try { on ? localStorage.removeItem('lt_hudlook') : localStorage.setItem('lt_hudlook', 'old'); } catch { } CLN.was = null; put(); };
  // ⋯ what is used now and then: each line presses the real button, which is only out of sight (css), so every rule of that button stays its own
  const LIST = [['restBtn', 'พัก', 'ui/pi_sleep'], ['emoBtn', 'อิโมจิ', 'ui/pi_smile'], ['rideBtn', 'ขี่รถ', 'ui/pi_ride'], ['camBtn', 'ถ่ายรูป', 'ui/pi_camera'], ['eyeBtn', 'ซ่อนปุ่ม', 'ui/pi_eye']];
  const can = id => { const b = $('#' + id); return b && !b.disabled && !b.classList.contains('hidden') && !b.classList.contains('nbHide') && !b.classList.contains('on'); };
  const dots = document.createElement('button'), box = document.createElement('div'); dots.id = 'clDots'; dots.type = 'button'; dots.className = 'round sm hidden'; dots.title = 'เพิ่มเติม'; dots.setAttribute('aria-label', 'เพิ่มเติม'); dots.setAttribute('aria-expanded', 'false'); box.id = 'clMore'; box.className = 'hidden'; $('#thumbs').append(dots, box);
  const shut = () => { box.classList.add('hidden'); dots.setAttribute('aria-expanded', 'false'); };
  dots.onclick = () => { FX.play('click'); if (!box.classList.contains('hidden')) return shut(); $('#emoPick').classList.add('hidden'); box.innerHTML = LIST.filter(x => can(x[0])).map(([id, t, i]) => `<button type="button" data-b="${id}"><img src="assets/${i}.webp?v=1" alt="">${tr(t)}</button>`).join(''); box.classList.remove('hidden'); dots.setAttribute('aria-expanded', 'true'); };
  box.onclick = e => { const b = e.target.closest('[data-b]'); if (!b) return; shut(); if (can(b.dataset.b)) $('#' + b.dataset.b).click(); };
  document.addEventListener('pointerdown', e => { if (!box.classList.contains('hidden') && !e.target.closest?.('#clMore,#clDots')) shut(); }, { capture: true, passive: true });
  const nudge = el => { if (!el || still.matches || !el.animate || document.hidden) return; el.animate([{ transform: 'none' }, { transform: 'translateY(-3px)', offset: .35 }, { transform: 'none' }], { duration: 320, easing: 'ease-out' }); };
  // called at the end of paintHud(): writes only what changed, nothing runs per frame
  CLN.paint = () => {
    if (!live() || !me) return;
    const c = $('#card'), jx = me.jx, xp = (!jx ? 0 : jx.max ? 100 : Math.min(100, jx.cur / jx.need * 100)).toFixed(1), w = CLN.was, lv = $('#meLv'), n = String(me.lv || 1);
    if (w?.xp !== xp) c.style.setProperty('--xp', xp + '%'); if (lv.dataset.n !== n) lv.dataset.n = n;
    c.classList.toggle('hap', (me.happy ?? 100) < 100);   // happiness stays full since server/vitals.js OFF: its bar comes back by itself when it moves again
    for (const k of ['energy', 'hunger', 'health', 'happy']) { const b = c.querySelector(`[data-bar=${k}]`), v = Math.round(me[k] ?? 100); if (!b) continue; b.classList.toggle('low', v < 30); const s = b.querySelector('s'); if (s.dataset.n !== String(v)) s.dataset.n = v; }   // the number shows by itself under 30 (css .low)
    dots.classList.toggle('hidden', !LIST.some(x => can(x[0])));
    if (w && me.money > w.money) nudge($('#meMoney')); CLN.was = { xp, money: me.money };
  };
  $('#meMoney').addEventListener('click', e => { if (!live() || !me || me.monInf || me.money < 1e6) return; e.stopPropagation(); FX.play('click'); toastNow(`มีเงิน ${me.money.toLocaleString()} LC`, '🪙'); });   // from a million on it is said short (hud.js)
  put();
}
