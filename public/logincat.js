'use strict';
// 🐈 Login-page cat: jumps in from a screen edge, strolls, sits and does little things (blink, wave, groom,
// hide its eyes, meow), then strolls off and comes back later. Tap it and it waves/meows.
// Wide screens: the cat lives on the bottom edge of the screen. Phones: on the top plank of the login frame.
// Art: assets/login/cat.webp (+cat.json), made by tools/cat_pack.py. Runs only while #login is visible.
(() => {
  const V = 1, login = document.getElementById('login'); if (!login) return;
  const cv = document.createElement('canvas'); cv.id = 'lgCat'; cv.setAttribute('aria-hidden', 'true');
  cv.style.cssText = 'position:fixed;left:0;top:0;width:100vw;height:100vh;pointer-events:none;z-index:3';
  login.appendChild(cv);
  const ctx = cv.getContext('2d'), img = new Image();
  let meta = null, ready = false, raf = 0, last = 0, dpr = 1, W = 0, H = 0;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0];
  const easeOut = t => 1 - Math.pow(1 - t, 3), easeIO = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

  // --- where the cat may stand -------------------------------------------------------------------
  function stage() {
    const f = document.getElementById('loginForm'), r = f && f.offsetParent ? f.getBoundingClientRect() : null;
    if (innerWidth <= 860 && r) {   // phone: top plank of the frame, sit only near the corners (logo is in the middle)
      const y = r.top - 6, a = r.left + 6, b = r.right - 6;
      return { y, size: 58, min: a + 26, max: b - 26, spots: [[a + 26, a + 74], [b - 74, b - 26]], speed: 34 };
    }
    const y = H - 6, avoid = r ? [r.left - 40, r.right + 40] : [W, W];
    const spots = [[50, Math.max(60, avoid[0] - 40)], [Math.min(W - 60, avoid[1] + 40), W - 50]].filter(s => s[1] - s[0] > 40);
    return { y, size: Math.min(96, Math.max(72, H * .11)), min: 40, max: W - 40, spots: spots.length ? spots : [[50, W - 50]], speed: 52 };
  }

  // --- tiny state machine ----------------------------------------------------------------------------
  // cat = { x, y(offset above ground), dir (1 right, -1 left), anim, f (frame index in anim), t (time in state) }
  const cat = { x: -200, lift: 0, dir: 1, anim: 'walk', fi: 0, on: false };
  let plan = [], cur = null, prev = null, fade = 0, wait = rnd(600, 1600);
  const A = n => meta.anims[n];
  function queueVisit(st) {
    const fromLeft = Math.random() < .5, s1 = pick(st.spots), land = fromLeft ? st.min + rnd(30, 90) : st.max - rnd(30, 90);
    cat.dir = fromLeft ? 1 : -1; cat.x = fromLeft ? -st.size * 1.3 : W + st.size * 1.3; cat.on = true;
    plan = [{ k: 'walk', to: Math.min(Math.max(land, st.min), st.max), stroll: 1 }];   // strolls in from the side (no jump)
    const n = 1 + (Math.random() < .55 ? 1 : 0);
    for (let i = 0; i < n; i++) {
      const s = i ? pick(st.spots) : s1;
      plan.push({ k: 'walk', to: rnd(s[0], s[1]) }, { k: 'sit', dur: rnd(2600, 4200) });
      const acts = ['wave', 'groom', 'hide', 'meow'].sort(() => Math.random() - .5).slice(0, 1 + (Math.random() * 2 | 0));
      for (const a of acts) plan.push({ k: a }, { k: 'sit', dur: rnd(1800, 3400) });
    }
    const exitRight = Math.random() < .5;
    plan.push({ k: 'walk', to: exitRight ? W + st.size * 1.5 : -st.size * 1.5, off: 1 });
  }
  // one-shot actions: frames + how long each one holds (ms), so it reads like hand-timed animation
  const ACT = {
    wave: { seq: [0, 1, 2, 3, 2, 3, 2, 1, 0], ms: [160, 140, 150, 150, 150, 150, 160, 150, 200] },
    groom: { seq: [0, 1, 2, 1, 2, 1, 2, 3, 0], ms: [200, 170, 170, 170, 170, 170, 220, 260, 200] },
    hide: { seq: [0, 1, 2, 2, 3, 2, 3, 1, 0], ms: [180, 180, 700, 300, 260, 400, 260, 200, 160] },
    meow: { seq: [0, 1, 2, 2, 1, 3], ms: [200, 260, 520, 180, 200, 300] },
  };
  function next(st) {
    prev = cur ? { idx: frameIdx(), x: cat.x, lift: cat.lift, dir: cat.dir } : null; fade = 1;
    cur = plan.shift() || null; if (!cur) { cat.on = false; wait = rnd(9000, 16000); return; }
    cur.t = 0; cur.from = cat.x;
    if (cur.k === 'walk') { cat.dir = cur.to >= cat.x ? 1 : -1; cur.dur = Math.abs(cur.to - cat.x) / st.speed * 1000; }
    if (ACT[cur.k]) cur.dur = ACT[cur.k].ms.reduce((a, b) => a + b, 0);
    if (cur.k === 'walk' && prev && prev.idx >= A('walk')[0] && prev.idx <= A('walk')[3] && prev.dir === cat.dir) fade = 0; // no blend inside a stroll
  }
  function frameIdx() {
    if (!cur) return A('blink')[0];
    const t = cur.t;
    if (cur.k === 'walk') return A('walk')[(t / 150 | 0) % 4];
    if (cur.k === 'jump') { const j = A('jump'), p = t / cur.dur; return j[Math.min(j.length - 1, p < .12 ? 0 : p < .3 ? 1 : p < .5 ? 2 : p < .66 ? 3 : p < .78 ? 4 : p < .9 ? 5 : 6)]; }
    if (cur.k === 'sit') { const b = A('blink'), c = t % 2900; return c < 2650 ? b[0] : c < 2720 ? b[1] : c < 2810 ? b[2] : b[1]; }
    const a = ACT[cur.k], fr = A(cur.k); let acc = 0;
    for (let i = 0; i < a.seq.length; i++) { acc += a.ms[i]; if (t < acc) return fr[a.seq[i]]; }
    return fr[a.seq[a.seq.length - 1]];
  }
  function step(dt, st) {
    if (!cat.on) { wait -= dt; if (wait <= 0) { queueVisit(st); next(st); } return; }
    if (!cur) { next(st); return; }
    cur.t += dt; fade = Math.max(0, fade - dt / 170);
    const p = Math.min(1, cur.t / cur.dur);
    if (cur.k === 'jump') { cat.x = cur.from + (cur.to - cur.from) * easeOut(p); cat.lift = Math.sin(Math.PI * Math.min(1, p / .82)) * st.size * .75; }
    else cat.lift = 0;
    if (cur.k === 'walk') cat.x = cur.from + (cur.to - cur.from) * (cur.off || cur.stroll ? p : easeIO(p) * .15 + p * .85);
    cat.x = cur.off || cur.stroll || cur.k === 'jump' ? cat.x : Math.min(Math.max(cat.x, st.min), st.max);
    if (cur.t >= cur.dur) next(st);
  }
  function drawFrame(idx, x, lift, dir, size, gy, alpha) {
    const c = meta.cell, sx = (idx % meta.cols) * c, sy = (idx / meta.cols | 0) * c, k = size / (c * .9);
    const w = c * k, sitting = idx >= A('blink')[0];
    ctx.save(); ctx.globalAlpha = alpha; ctx.translate(x * dpr, (gy - lift) * dpr);
    if (dir < 0 && !sitting) ctx.scale(-1, 1);
    // soft contact shadow, shrinks while airborne
    const sh = Math.max(.25, 1 - lift / (size * .9));
    ctx.save(); ctx.scale(1, .28); ctx.globalAlpha = alpha * .22 * sh; ctx.fillStyle = '#1c1206';
    ctx.beginPath(); ctx.arc(0, (lift * dpr) / .28, w * .3 * sh * dpr, 0, 7); ctx.fill(); ctx.restore();
    ctx.drawImage(img, sx, sy, c, c, -w / 2 * dpr, -(w - 4 * k) * dpr, w * dpr, w * dpr);
    ctx.restore();
  }
  function frame(now) {
    raf = 0;
    if (login.classList.contains('hidden') || !login.offsetParent && getComputedStyle(login).display === 'none') return sleep();
    const dt = Math.min(64, last ? now - last : 16); last = now;
    if (cv.width !== Math.round(innerWidth * dpr) || cv.height !== Math.round(innerHeight * dpr)) size();
    const st = stage();
    if (!still) step(dt, st);
    ctx.clearRect(0, 0, cv.width, cv.height);
    if (cat.on || still) {
      if (still) { if (!cat.on) { cat.on = true; cat.x = rnd(st.spots[0][0], st.spots[0][1]); } drawFrame(A('blink')[0], cat.x, 0, 1, st.size, st.y, 1); }
      else {
        const idx = frameIdx();
        if (prev && fade > 0) drawFrame(prev.idx, prev.x, prev.lift, prev.dir, st.size, st.y, fade);
        drawFrame(idx, cat.x, cat.lift, cat.dir, st.size, st.y, prev && fade > 0 ? 1 - fade * .5 : 1);
      }
    }
    raf = requestAnimationFrame(frame);
  }
  function size() { dpr = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
  function sleep() { cv.width = cv.height = 0; last = 0; }   // frees the canvas memory while playing
  function wake() { if (raf || !ready || login.classList.contains('hidden')) return; size(); raf = requestAnimationFrame(frame); }
  // tap the cat: it waves or meows (the canvas ignores taps, so listen on the page)
  login.addEventListener('pointerdown', e => {
    if (!ready || !cat.on || !cur || still) return; const st = stage();
    if (Math.abs(e.clientX - cat.x) > st.size * .6 || e.clientY > st.y + 6 || e.clientY < st.y - st.size * 1.1) return;
    if (cur.k === 'sit' || cur.k === 'walk' && !cur.off) { plan.unshift({ k: pick(['wave', 'meow']) }, { k: 'sit', dur: 2200 }, ...(cur.k === 'walk' ? [{ k: 'walk', to: cur.to }] : [])); next(st); }
  });
  fetch('assets/login/cat.json?v=' + V).then(r => r.json()).then(m => {
    meta = m; img.onload = () => { ready = true; wake(); }; img.src = 'assets/login/cat.webp?v=' + V;
  }).catch(() => { });
  setInterval(wake, 1500);   // comes back after a logout
})();
// 📐 Login fits one screen on short phones: shrink the logo + form together (CSS zoom) instead of scrolling.
(() => {
  const login = document.getElementById('login'); if (!login || !('zoom' in document.body.style)) return;
  const parts = ['loginHero', 'loginForm', 'createBox'].map(id => document.getElementById(id)).filter(Boolean);
  let busy = false, lastKey = '';
  // one box height for both tabs: measure the taller register layout and keep it, so switching tabs never resizes the page
  const form = document.getElementById('loginForm'), extra = ['pin2Wrap', 'regAgreeWrap'].map(id => document.getElementById(id)).filter(Boolean);
  function lockH() {
    if (!form || form.classList.contains('hidden')) return;
    const was = extra.map(e => e.classList.contains('hidden'));
    form.style.minHeight = ''; extra.forEach(e => e.classList.remove('hidden'));
    const h = form.offsetHeight;
    extra.forEach((e, i) => e.classList.toggle('hidden', was[i]));
    form.style.minHeight = (h + 1) + 'px';   // +1: offsetHeight rounds down a fraction
  }
  function fit() {
    if (busy || login.classList.contains('hidden')) return;
    const key = innerWidth + 'x' + innerHeight + (document.getElementById('createBox')?.classList.contains('hidden') ? '' : 'c');
    if (key === lastKey) return;   // same screen, same page: keep the size (tab switches must not re-zoom)
    busy = true; lastKey = key;
    parts.forEach(p => p.style.zoom = '');
    lockH();
    const base = innerWidth > 860 ? 1.12 : 1;   // desktop .box is drawn at 1.12 by CSS
    const over = login.scrollHeight - login.clientHeight;
    if (over > 0) {   // phones, and short desktop windows (the character maker is tall)
      let z = base;
      for (let i = 0; i < 4 && login.scrollHeight > login.clientHeight && z > .66; i++) {
        z = Math.max(.66, z * (login.clientHeight - 6) / login.scrollHeight); parts.forEach(p => p.style.zoom = z.toFixed(3));
      }
    }
    busy = false;
  }
  addEventListener('resize', fit); const ro = new ResizeObserver(fit); ro.observe(login); parts.forEach(p => ro.observe(p));   // tab switch (register adds rows) refits too
  const refit = () => { lastKey = ''; fit(); };   // fonts/images arrived: measure again once
  if (document.fonts) document.fonts.ready.then(refit); setTimeout(refit, 300); addEventListener('load', refit); fit();
})();
