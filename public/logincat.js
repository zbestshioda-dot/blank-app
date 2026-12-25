'use strict';
// 🐈 Login-page cat: jumps in from a screen edge, strolls, sits and does little things (blink, wave, groom,
// hide its eyes, meow), then strolls off and comes back later. Tap it and it waves/meows.
// Wide screens: the cat lives on the bottom edge of the screen. Phones: on the top plank of the login frame.
// Art: assets/login/cat.webp (+cat.json), made by tools/cat_pack.py. Runs only while #login is visible.
(() => {
  const V = 3, login = document.getElementById('login'); if (!login) return;
  const cv = document.createElement('canvas'); cv.id = 'lgCat'; cv.setAttribute('aria-hidden', 'true');
  cv.style.cssText = 'position:fixed;left:0;top:0;pointer-events:none;z-index:3'; cv.width = cv.height = 0;
  login.appendChild(cv);
  const ctx = cv.getContext('2d'), img = new Image();
  let meta = null, ready = false, raf = 0, last = 0, dpr = 1, W = 0, H = 0, st = null, stT = 0, bx = 0, by = 0, bw = 0, shown = '';
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0];

  // --- where the cat may stand -------------------------------------------------------------------
  function stage() {   // the cat just sits on the top plank of the login frame, near the right corner
    const f = document.getElementById('loginForm'), r = f && f.offsetParent ? f.getBoundingClientRect() : null;
    const size = innerWidth <= 860 ? 58 : r ? Math.max(54, Math.min(72, (r.top - 62) * .9)) : 72;   // (its ears stay below the buttons at the top right)
    if (r && (innerHeight <= 520 && innerWidth > innerHeight || r.top < size * .9)) {   // no room above the frame (a phone on its side, short windows): sit on the ground at the edge of the screen, in front of the people strolling by (loginfolk.js)
      const f = document.getElementById('lgFolk'), y = f?.classList.contains('wide') ? f.getBoundingClientRect().bottom - 4 : H - 8, right = W - r.right > r.left;
      return { y, size: size * .92, sitX: right ? W - size * .62 : size * .62, min: 0, max: W, spots: [[0, W]], speed: 40 };
    }
    if (r) return { y: r.top - 6, size, sitX: r.right + size * .2, min: 0, max: W, spots: [[0, W]], speed: 40 };
    const c = document.getElementById('createBox'), k = c?.offsetParent && H > W ? c.getBoundingClientRect() : null;   // the character maker on an upright phone: on its frame's left corner (the floor is behind "start"); a phone on its side: close to the screen's edge, clear of that button
    return k ? { y: k.top - 6, size: 52, sitX: k.left + 8, min: 0, max: W, spots: [[0, W]], speed: 40 } : { y: H - 6, size, sitX: W - (H > 520 ? 60 : size * .4), min: 0, max: W, spots: [[0, W]], speed: 40 };
  }

  // --- tiny state machine ----------------------------------------------------------------------------
  // cat = { x, y(offset above ground), dir (1 right, -1 left), anim, f (frame index in anim), t (time in state) }
  const cat = { x: -200, lift: 0, dir: 1, anim: 'walk', fi: 0, on: false };
  let plan = [], cur = null, prev = null, fade = 0, wait = 300, shy = false;
  const A = n => meta.anims[n];
  function queueVisit(st) {   // sits still; now and then blinks, grooms, waves or meows (never walks)
    cat.on = true; cat.dir = -1; cat.x = st.sitX;
    plan = [{ k: 'sit', dur: rnd(3500, 7000) }, { k: pick(['groom', 'wave', 'meow', 'groom']) }, { k: 'sit', dur: rnd(4000, 8000) }];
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
    cur = plan.shift() || null; if (!cur) { queueVisit(st); cur = plan.shift(); }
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
    if (cur.k === 'cover') { const h = A('hide'); return t < 160 ? h[0] : t < 320 ? h[1] : (t - 320) % 3600 > 3200 ? h[3] : h[2]; }   // both paws over the eyes; a quick peek now and then
    if (cur.k === 'sit') { const b = A('blink'), c = t % 2900; return c < 2650 ? b[0] : c < 2720 ? b[1] : c < 2810 ? b[2] : b[1]; }
    const a = ACT[cur.k], fr = A(cur.k); let acc = 0;
    for (let i = 0; i < a.seq.length; i++) { acc += a.ms[i]; if (t < acc) return fr[a.seq[i]]; }
    return fr[a.seq[a.seq.length - 1]];
  }
  function step(dt, st) {
    if (!cat.on) { wait -= dt; if (wait <= 0) { queueVisit(st); next(st); } return; }
    if (shy !== login.classList.contains('shy')) { shy = !shy; plan = [shy ? { k: 'cover', dur: 1e9 } : { k: 'sit', dur: 3000 }]; next(st); }   // 🔑 a PIN is being typed (loginfolk.js)
    if (!cur) { next(st); return; }
    cur.t += dt; fade = Math.max(0, fade - dt / 170);
    cat.lift = 0; cat.x = st.sitX; cat.dir = -1;   // fixed seat on the frame (follows it when the page resizes)
    if (cur.t >= cur.dur) next(st);
  }
  function drawFrame(idx, x, lift, dir, size, gy, alpha) {
    const c = meta.cell, sx = (idx % meta.cols) * c, sy = (idx / meta.cols | 0) * c, k = size / (c * .9);
    const w = c * k, sitting = idx >= A('blink')[0];
    ctx.save(); ctx.globalAlpha = alpha; ctx.translate((x - bx) * dpr, (gy - lift - by) * dpr);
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
    if (now > stT) { stT = now + 250; seat(); }
    if (!still) step(dt, st);
    const idx = still ? A('blink')[0] : frameIdx(), mix = !still && prev && fade > 0 ? fade : 0, key = still || cat.on ? idx + ' ' + mix.toFixed(2) : '';
    if (key !== shown) {   // (it sits still most of the time: nothing to repaint)
      shown = key; ctx.clearRect(0, 0, cv.width, cv.height);
      if (mix) drawFrame(prev.idx, st.sitX, 0, -1, st.size, st.y, mix);
      if (key) drawFrame(idx, st.sitX, 0, -1, st.size, st.y, mix ? 1 - mix * .5 : 1);
    }
    if (!still) raf = requestAnimationFrame(frame);   // (reduced motion: one picture; wake() looks again every 1.5 s)
  }
  function seat() {   // the canvas is only as big as the cat (it used to cover the whole screen and was repainted 60 times a second)
    dpr = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; st = stage();
    const w = Math.ceil(st.size * 1.4), h = Math.ceil(st.size * 1.4), x = Math.round(st.sitX - w / 2), y = Math.round(st.y - h + st.size * .16), px = Math.round(w * dpr);
    if (x === bx && y === by && w === bw && cv.width === px) return;
    bx = x; by = y; bw = w; if (cv.width !== px) cv.width = cv.height = px; cv.style.left = x + 'px'; cv.style.top = y + 'px'; cv.style.width = cv.style.height = w + 'px'; shown = '-';
  }
  function sleep() { cv.width = cv.height = 0; last = stT = 0; }   // frees the canvas memory while playing
  function wake() { if (raf || !ready || login.classList.contains('hidden')) return; seat(); raf = requestAnimationFrame(frame); }
  for (const ev of ['resize', 'scroll']) (ev === 'scroll' ? login : window).addEventListener(ev, () => { if (raf) seat(); }, { passive: true });   // keeps its seat on the frame
  // tap the cat: it waves or meows (the canvas ignores taps, so listen on the page)
  login.addEventListener('pointerdown', e => {
    if (!ready || !cat.on || !cur || still || !st) return;
    if (Math.abs(e.clientX - cat.x) > st.size * .6 || e.clientY > st.y + 6 || e.clientY < st.y - st.size * 1.1) return;
    if (cur.k === 'sit') { plan.unshift({ k: pick(['wave', 'meow']) }, { k: 'sit', dur: 2200 }); next(st); }
  });
  fetch('assets/login/cat.json?v=' + V).then(r => r.json()).then(m => {
    meta = m; img.onload = () => { ready = true; wake(); }; img.src = 'assets/login/cat.webp?v=' + V;
  }).catch(() => { });
  setInterval(wake, 1500);   // comes back after a logout
})();
// 📐 Login fits one screen on short phones: shrink the logo + form together (CSS zoom) instead of scrolling.
(() => {
  const login = document.getElementById('login'); if (!login || !('zoom' in document.body.style)) return;
  const more = document.getElementById('lgMore');   // 📖 what the game is, one screen further down: not part of what must fit
  const parts = ['loginHero', 'loginForm', 'lgFoot', 'createBox'].map(id => document.getElementById(id)).filter(Boolean);
  let busy = false, lastKey = '', fitW = 0, fitH = 0;
  // one box height for both tabs: the taller one, so switching tabs never resizes the page
  const form = document.getElementById('loginForm');
  function lockH() {
    if (!form || form.classList.contains('hidden')) return;
    const was = form.dataset.mode; form.style.minHeight = '';
    const h = Math.max(...['register', 'login'].map(m => { form.dataset.mode = m; return form.offsetHeight; }));
    form.dataset.mode = was; form.style.minHeight = (h + 1) + 'px';   // +1: offsetHeight rounds down a fraction
  }
  function fit() {
    if (busy || login.classList.contains('hidden')) return;
    const key = innerWidth + 'x' + innerHeight + (document.getElementById('createBox')?.classList.contains('hidden') ? '' : 'c') + (login.classList.contains('pick') ? 'p' : '');
    if (key === lastKey) return;   // same screen, same page: keep the size (tab switches must not re-zoom)
    const el = document.activeElement;
    if (innerWidth === fitW && innerHeight < fitH - 90 && form?.contains(el) && /^in/.test(el.id)) return;   // ⌨️ the keyboard took the room (Facebook / LINE browsers shrink the window): keep every size, the browser scrolls to the field
    busy = true; if (more) more.style.display = 'none'; lastKey = key; fitW = innerWidth; fitH = innerHeight; login.style.setProperty('--vh', innerHeight / 100 + 'px');
    parts.forEach(p => p.style.zoom = '');
    lockH();
    const base = innerWidth > 860 ? 1.12 : 1;   // desktop .box is drawn at 1.12 by CSS
    const over = login.scrollHeight - login.clientHeight;
    if (over > 0) {   // phones, and short desktop windows (the character maker is tall)
      let z = base, hz = 9;
      const hero = document.getElementById('loginHero'), cb = document.getElementById('createBox');
      if (hero && cb?.classList.contains('hidden') && hero.offsetTop < form.offsetTop - 40 && innerWidth <= 860) {   // upright phones: shrink the logo above first, keep the form big
        const hh = hero.offsetHeight; hz = Math.max(innerHeight < 620 ? .6 : .85, (hh - over - 6) / hh); hero.style.zoom = (hz * base).toFixed(3);
      }
      const MIN = matchMedia('(pointer:coarse)').matches ? .8 : .66;   // 📐 touch screens: never shrink the form below finger size; the page scrolls instead (15 Dec)
      for (let i = 0; i < 4 && login.scrollHeight > login.clientHeight && z > MIN; i++) {
        z = Math.max(MIN, z * (login.clientHeight - 6) / login.scrollHeight); parts.forEach(p => p.style.zoom = (p === hero ? Math.min(z, hz * base) : z).toFixed(3));
      }
    }
    if (more) more.style.display = ''; busy = false;
  }
  addEventListener('resize', fit); const ro = new ResizeObserver(fit); ro.observe(login); parts.forEach(p => ro.observe(p));   // tab switch (register adds rows) refits too
  const refit = () => { lastKey = ''; fit(); };   // fonts/images arrived: measure again once
  const gw = document.getElementById('gWrap'); if (gw) new MutationObserver(() => { if (gw.classList.contains('hidden')) refit(); }).observe(gw, { attributes: true, attributeFilter: ['class'] });   // no Google here after all: measure again
  if (document.fonts) document.fonts.ready.then(refit); setTimeout(refit, 300); addEventListener('load', refit); fit();
  const go = (id, y) => { const e = document.getElementById(id); if (e) e.onclick = ev => { ev.preventDefault(); login.scrollTo({ top: y(), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }; };
  go('lgDown', () => more.offsetTop); go('lgUp', () => 0);
})();
