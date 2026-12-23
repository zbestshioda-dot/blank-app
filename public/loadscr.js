// 🐈 Loading screen: the town's people walk home behind the tuxedo cat, along the wooden bar (loadwalk.js draws them, in a worker when the browser can).
// Here: when it opens, sizes, progress (CSS --p on #loadScr, set by loadTick in game.js), taps, sounds and the headline: "ชีวิตนี้ เป็นหมอก็ได้", at 100% "ชีวิตนี้ เลือกได้!" (the game's name).
// LTFOLK = the people on assets/login/folk.webp (drawn by tools/bake_loginfolk.js, same order); the login page uses it too (loginfolk.js). CAT = version of the cat's sheet.
window.LTFOLK = { V: 1, CAT: 3, w: 126, h: 122, fx: 63, fy: 118, says: ['เป็นหมอ', 'เป็นตำรวจ', 'เป็นเชฟ', 'เลี้ยงวัว', 'เป็นนักสืบ', 'ขายของจนรวย', 'ตกปลาทั้งวัน', 'ซิ่งส่งอาหาร'] };
(() => {
  const $ = id => document.getElementById(id), scr = $('loadScr'), bar = $('ldBar'), say = $('ldSay'), F = window.LTFOLK, still = matchMedia('(prefers-reduced-motion:reduce)').matches; if (!scr || !bar || !say) return;
  const open = () => !scr.classList.contains('hidden'); let S = null, on = false, p = -1;
  const out = m => {
    if (m.snd) try { FX.ensure(); FX.play(...m.snd); } catch { }
    if (m.say !== undefined && on) say.innerHTML = '<span>ชีวิตนี้ </span>' + (m.say < 0 ? '<b>เลือกได้!</b>' : `<b>${still ? 'เป็นอะไร' : F.says[m.say]}</b><span>ก็ได้</span>`);
  };
  function boot() {   // once, when the login page is done loading: the worker and every picture are ready before the screen opens (a hidden screen fetches none of its own)
    if (S) return; for (const f of ['street_' + (innerWidth > innerHeight ? 'l' : 'p') + '_soft.webp?v=1', 'lb_l.webp?v=2', 'lb_c.webp?v=2', 'lb_r.webp?v=2', 'lf_c.webp?v=2']) new Image().src = 'assets/login/' + f;
    const cv = $('ldCat'), lv = $('ldLeaves'), here = (a, b) => { S = window.ldStage({ F, still, cv: a, lv: b }, out); };
    try {
      const w = new Worker('loadwalk.js'), a = cv.transferControlToOffscreen(), b = lv.transferControlToOffscreen(); w.onmessage = e => out(e.data); w.postMessage({ F, still, cv: a, lv: b }, [a, b]); S = m => w.postMessage(m);
      w.onerror = () => { w.terminate(); here(...[cv, lv].map(c => { const n = c.cloneNode(); c.replaceWith(n); return n; })); if (on) { size('open'); S({ p }); } };   // a canvas that was handed over can't come back: fresh ones, drawn on the page
    } catch { here(cv, lv); }
  }
  function size(how) {   // read once per opening / turn of the phone
    const c = $('ldCat').getBoundingClientRect(), k = bar.querySelector('.ldwChan').getBoundingClientRect(); if (!c.width) return;
    S({ [how]: { W: c.width, H: c.height, w: innerWidth, h: innerHeight, dpr: Math.min(2, devicePixelRatio || 1), x0: k.left - c.left, x1: k.right - c.left - parseFloat(getComputedStyle($('ldPct')).fontSize) * 2.6 } });
  }
  function look() {   // the screen opened, closed or got further
    const o = open(); if (o && !on) { on = true; p = -1; boot(); size('open'); } else if (!o && on) { on = false; S({ off: 1 }); }
    const v = +scr.style.getPropertyValue('--p') || 0; if (on && v !== p) S({ p: p = v });
  }
  bar.addEventListener('pointerdown', e => { if (e.target.id === 'ldCat') S?.({ tap: e.offsetX }); });
  addEventListener('resize', () => { if (on) size('fit'); });
  new MutationObserver(look).observe(scr, { attributes: true, attributeFilter: ['class', 'style'] });
  if (document.readyState === 'complete') boot(); else addEventListener('load', boot); look();
})();
