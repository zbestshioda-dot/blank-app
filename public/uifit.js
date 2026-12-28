'use strict';
// 📐 responsive UI core (user ask 15 Dec). Runs before game.js, only on resize / rotate / keyboard (never per frame).
//   <html data-ui="pc|pn|pl|lc|ln|tab|desk">  layout mode from the real usable screen (no device names)
//   --uiz   HUD scale for the normal theme (1 on ordinary phones, smaller on tiny screens, bigger on tablets/desktop)
//   --uik / --uikp  farm HUD + farm windows scale (same numbers as before)
//   --vvh / --kb    visible height / keyboard height; <html class="kb"> while the on-screen keyboard is up
//   ⚙️ เล็ก/กลาง/ใหญ่ (lt_uis) multiplies both scales. window.uiSize(v) sets it; 'uifit' event after each change.
(() => {
  const R = document.documentElement, PICK = { s: .87, m: 1, l: 1.15 }, cl = (v, a, b) => Math.min(b, Math.max(a, v));
  let pick = 'm'; try { const v = localStorage.getItem('lt_uis'); if (PICK[v]) pick = v; } catch { }
  // ⚙️ walk-stick size (lt_joys s/m/l) and left-handed (lt_lefty: stick right, action buttons left)
  const JK = { s: .85, m: 1, l: 1.15 }; let joys = 'm', lefty = false;
  try { const v = localStorage.getItem('lt_joys'); if (JK[v]) joys = v; lefty = localStorage.getItem('lt_lefty') === '1'; } catch { }
  const hand = () => R.classList.toggle('lefty', lefty);
  const fine = matchMedia('(hover:hover) and (pointer:fine)');
  const mode = (w, h) => {
    const sh = Math.min(w, h), lg = Math.max(w, h);
    if (sh >= 600 && lg >= 900) return fine.matches ? 'desk' : 'tab';
    if (w > h) return h < 400 ? 'lc' : 'ln';
    return w < 360 ? 'pc' : w < 430 ? 'pn' : 'pl';
  };
  let raf = 0, last = '';
  const fit = () => {
    raf = 0;
    const w = innerWidth, h = innerHeight, vv = window.visualViewport, p = PICK[pick], s = Math.min(w, h) / 412;
    // farm: unchanged formula
    const k = cl(cl(s, .85, 1.35) * p, .8, 1.45), kp = cl(cl(s, 1, 1.25) * p, .9, 1.3);
    // normal theme: phones in the usual band stay exactly as today (1), small screens shrink a little, big ones grow
    const m = mode(w, h), z = cl((s < .95 ? Math.max(.84, s + .05) : s > 1.1 ? Math.min(fine.matches ? 1.25 : 1.3, s - .1) : 1) * (m === 'lc' ? Math.min(p, 1) : p), .78, 1.45);   // low landscape: ใหญ่ would push the left column onto the walk stick
    const zm = vv ? vv.scale || 1 : 1, big = zm > 1.02, vh = vv && !big ? vv.height : h, kb = vv && !big ? Math.max(0, Math.round(h - vv.height - vv.offsetTop)) : 0;   // a zoomed page is not a keyboard
    const key = [w, h, k, kp, z, vh, kb, m, joys, lefty].join();
    if (key === last) return; last = key;
    window.UIK = +k.toFixed(3); window.UIZ = +z.toFixed(3);
    const S = R.style; S.setProperty('--uik', UIK); S.setProperty('--uikp', kp.toFixed(3)); S.setProperty('--uiz', UIZ);
    S.setProperty('--ui-joy-k', m === 'lc' ? Math.min(JK[joys], 1) : JK[joys]);   // low landscape: a big stick would reach the left column
    S.setProperty('--vvh', Math.round(vh) + 'px'); S.setProperty('--kb', kb + 'px');
    R.dataset.ui = m; R.classList.toggle('kb', kb > 80);
    dispatchEvent(new Event('uifit'));
    if (kb > 80) { const a = document.activeElement; if (a && /^(INPUT|TEXTAREA)$/.test(a.tagName) && !a.closest('#feed')) try { a.scrollIntoView({ block: 'nearest' }); } catch { } }   // ⌨️ a form field in a window: keep it above the keyboard
  };
  // 🔍 the page must never zoom (28 Dec: iPad Safari ignores user-scalable=no; two thumbs on the buttons while farming = a pinch, and the picture has touch-action none, so nobody could pinch back out)
  //    at normal size a pinch or a double tap does nothing; a page that is zoomed all the same lets two fingers pinch it back (html.zoomed in css/base.css)
  const zoomed = () => (window.visualViewport?.scale || 1) > 1.02, noZoom = e => { if (e.cancelable && !zoomed()) e.preventDefault(); };
  for (const e of ['gesturestart', 'gesturechange', 'dblclick']) document.addEventListener(e, noZoom, { passive: false });
  document.addEventListener('touchmove', e => { if (e.touches.length > 1) noZoom(e); }, { passive: false });
  const seeZoom = () => R.classList.toggle('zoomed', zoomed());
  const ask = () => { if (!raf) raf = requestAnimationFrame(fit); };
  window.uiFit = ask;
  window.uiSize = v => { if (v && PICK[v]) { pick = v; try { localStorage.setItem('lt_uis', v); } catch { } last = ''; fit(); } return pick; };
  const save = (k, v) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch { } };
  window.uiJoy = v => { if (v && JK[v]) { joys = v; save('lt_joys', v); hand(); last = ''; fit(); } return joys; };
  window.uiLefty = v => { if (v !== undefined) { lefty = !!v; save('lt_lefty', lefty ? '1' : null); hand(); last = ''; fit(); } return lefty; };
  window.uiReset = () => { for (const k of ['lt_uis', 'lt_joys', 'lt_lefty', 'lt_ts', 'lt_cbpos_l', 'lt_cbpos_p']) save(k, null); pick = joys = 'm'; lefty = false; hand(); last = ''; fit(); };   // ↺ UI back to default (game progress untouched)
  addEventListener('resize', ask); addEventListener('orientationchange', () => { ask(); setTimeout(ask, 350); });   // some phones report the new size late
  if (window.visualViewport) { visualViewport.addEventListener('resize', () => { seeZoom(); ask(); }); seeZoom(); visualViewport.addEventListener('scroll', ask); }
  fine.addEventListener?.('change', () => { last = ''; ask(); });
  hand(); fit();
})();
