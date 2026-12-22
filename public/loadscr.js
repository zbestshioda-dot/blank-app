// 🐈 Loading screen life: the tuxedo cat strolls along the wooden loading bar to where the gold fill ends,
// sits and blinks while it waits, meows at 100%. Leaves drift behind (leafLoop in game.js).
// Reads LD (game.js) for on/off; the fill width comes from CSS var --p set by loadTick.
(function () {
  const scr = document.getElementById('loadScr'), cv = document.getElementById('ldCat'), fill = document.getElementById('ldFill'), pct = document.getElementById('ldPct'), leaves = document.getElementById('ldLeaves');
  if (!scr || !cv || !fill) return;
  const ctx = cv.getContext('2d'), img = new Image(), V = 3; let meta = null, raf = 0, last = 0, dpr = 1;
  const cat = { x: -40, dir: 1, t: 0, mode: 'walk', mt: 0, done: 0 };
  const SIZE = 56, open = () => !scr.classList.contains('hidden');
  fetch('assets/login/cat.json?v=' + V).then(r => r.json()).then(m => { meta = m; img.src = 'assets/login/cat.webp?v=' + V; }).catch(() => { });
  function fit() { dpr = Math.min(2, devicePixelRatio || 1); const r = cv.getBoundingClientRect(); cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr); }
  function frameIdx() {
    const A = meta.anims;
    if (cat.mode === 'walk') return A.walk[(cat.t / 140 | 0) % 4];
    if (cat.mode === 'meow') return A.meow[Math.min(3, cat.mt / 160 | 0)];
    const c = cat.mt % 3100; return c < 2800 ? A.blink[0] : c < 2870 ? A.blink[1] : c < 2960 ? A.blink[2] : A.blink[1];
  }
  function frame(now) {
    raf = 0; if (!open()) { cv.width = cv.height = 0; return; }
    raf = requestAnimationFrame(frame);
    const dt = Math.min(64, last ? now - last : 16); last = now;
    if (!meta || !img.complete || !img.naturalWidth) return;
    if (cv.width !== Math.round(cv.getBoundingClientRect().width * dpr)) fit();
    const cr = cv.getBoundingClientRect(), fr = fill.getBoundingClientRect(), ch = fill.parentElement.getBoundingClientRect();
    const p = +getComputedStyle(fill).getPropertyValue('--p') || 0;
    const goal = Math.min(p > .02 ? fr.right - 8 : ch.left + 6, pct.getBoundingClientRect().left - 34) - cr.left,   /* never over the % */ gap = goal - cat.x;
    cat.mt += dt;
    if (p >= 1 && !cat.done && Math.abs(gap) < 6) { cat.done = 1; cat.mode = 'meow'; cat.mt = 0; try { FX.ensure(); FX.play('ding'); } catch (_) { } }
    if (cat.mode !== 'meow' && Math.abs(gap) > (cat.mode === 'walk' ? 2 : 14)) {
      if (cat.mode !== 'walk') { cat.mode = 'walk'; cat.mt = 0; }
      const sp = Math.abs(gap) > 80 ? .16 : .07;               // px per ms: hurry when the bar jumps ahead
      cat.dir = gap > 0 ? 1 : -1; cat.x += Math.sign(gap) * Math.min(Math.abs(gap), sp * dt); cat.t += dt * (sp / .07);
    } else if (cat.mode === 'walk') { cat.mode = 'sit'; cat.mt = 0; }
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height);
    const idx = frameIdx(), c = meta.cell, k = SIZE / (c * .9), w = c * k, gy = cr.height, sitting = idx >= meta.anims.blink[0];
    ctx.save(); ctx.translate(cat.x * dpr, gy * dpr); if (cat.dir < 0 && !sitting) ctx.scale(-1, 1);
    ctx.save(); ctx.scale(1, .28); ctx.globalAlpha = .25; ctx.fillStyle = '#1c1206'; ctx.beginPath(); ctx.arc(0, 0, w * .28 * dpr, 0, 7); ctx.fill(); ctx.restore();
    ctx.drawImage(img, (idx % meta.cols) * c, (idx / meta.cols | 0) * c, c, c, -w / 2 * dpr, -(w - 4 * k) * dpr, w * dpr, w * dpr);
    ctx.restore();
  }
  function start() {
    if (!open() || raf) return;
    cat.x = -40; cat.mode = 'walk'; cat.done = 0; last = 0; fit(); raf = requestAnimationFrame(frame);
    if (leaves && typeof leafLoop === 'function' && !matchMedia('(prefers-reduced-motion:reduce)').matches) leafLoop(leaves, open);
  }
  new MutationObserver(start).observe(scr, { attributes: true, attributeFilter: ['class'] });
  start();
})();
