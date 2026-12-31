// 🪵 HUD "hanging wood signs" (part of game.js, see server/static.js): look = public/css/hudsign.css, pictures = tools/bake_hudsign.py
// PAUSED 31 Dec: the owner finds it cluttered, so it is off unless picked in the settings.
// body.sgn = the new look; without it everything is as before (⚙️ ตั้งค่า → จอ → หน้าตาปุ่มและป้าย, lt_hudlook in this browser)
const SGN = { on: false };
{
  const B = document.body, still = matchMedia('(prefers-reduced-motion:reduce)'); try { SGN.on = localStorage.getItem('lt_hudlook') === 'sign'; } catch { }
  const has = () => SGN.on && B.classList.contains('nlt') && !B.classList.contains('farm') && !B.classList.contains('x');
  const put = () => { B.classList.toggle('sgn', has()); untight(); placeLog.full = 0; placeLog(); try { paintHud(); } catch { } };
  SGN.set = on => { SGN.on = !!on; try { on ? localStorage.setItem('lt_hudlook', 'sign') : localStorage.removeItem('lt_hudlook'); } catch { } SGN.was = null; put(); };
  const sway = el => { if (!el || still.matches || !el.animate || document.hidden) return; el.getAnimations?.().forEach(a => a.id === 'sway' && a.cancel()); const a = el.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(1.6deg)', offset: .22 }, { transform: 'rotate(-1.2deg)', offset: .5 }, { transform: 'rotate(.6deg)', offset: .76 }, { transform: 'rotate(0)' }], { duration: 760, easing: 'ease-in-out' }); a.id = 'sway'; };
  // called at the end of paintHud(): only writes what changed, nothing runs per frame
  SGN.paint = () => {
    if (!B.classList.contains('sgn') || !me) return;
    const card = $('#card'), jx = me.jx, pct = !jx ? 0 : jx.max ? 100 : Math.min(100, jx.cur / jx.need * 100), w = SGN.was || {};
    const now = { money: me.money, gems: me.gems || 0, xp: jx ? me.career + jx.L + '|' + jx.cur : '', goal: $('#ngLine')?.classList.contains('win') };
    if (w.pct !== pct) card.style.setProperty('--xp', pct.toFixed(1) + '%'); now.pct = pct;
    card.classList.toggle('hap', (me.happy ?? 100) < 100);   // happiness stays full since server/vitals.js OFF: its bar comes back by itself when it moves again
    for (const [k, id] of [['energy', '#bE'], ['hunger', '#bH'], ['health', '#bL'], ['happy', '#bJ']]) $(id)?.closest('.bar')?.classList.toggle('low', (me[k] ?? 100) < 20);
    if (SGN.was) { if (now.money > w.money || now.gems > w.gems || now.xp !== w.xp && w.xp) sway(card.querySelector('.sInfo')); if (now.goal && !w.goal) sway($('#ngLine')); }
    SGN.was = now;
  };
  // from a million on the board says it short (hud.js), a tap shows all of it
  $('#meMoney')?.addEventListener('click', e => { if (!B.classList.contains('sgn') || !me || me.monInf || me.money < 1e6) return; e.stopPropagation(); FX.play('click'); toast(`มีเงิน ${me.money.toLocaleString()} LC`, '🪙', false); });
  put();
}
