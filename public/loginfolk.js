'use strict';
// 🧑‍⚕️ Login page townsfolk: eight people of the town stroll by; the one in the middle stops, turns to you, cheers and says what this life can be
// ("ชีวิตนี้ เป็นหมอก็ได้" = the game's name, live). While a PIN is typed they all turn their backs (#login.shy, the cat covers its eyes too).
// Phones: on the wooden rail at the top of the login box (#lgStage). Wide screens, where that stage is hidden: on the street, on the roomier side of the box.
// Art: assets/login/folk.webp, drawn by the game's own character code (tools/bake_loginfolk.js, same order as FOLK). Draws only while #loginForm shows and somebody moves.
(() => {
  const V = 1, D = document, login = D.getElementById('login'), form = D.getElementById('loginForm'), box = D.getElementById('lgStage'); if (!login || !form || !box) return;
  const C = { w: 126, h: 122, fx: 63, fy: 118 }, FOLK = ['เป็นหมอ', 'เป็นตำรวจ', 'เป็นเชฟ', 'เลี้ยงวัว', 'เป็นนักสืบ', 'ขายของจนรวย', 'ตกปลาทั้งวัน', 'ซิ่งส่งอาหาร'], N = FOLK.length;
  const STEP = [1, 0, 2, 0], WALK = 950, HOP = 560, STAY = 2400, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cv = D.createElement('canvas'), g = cv.getContext('2d'), img = new Image(), says = login.querySelectorAll('.lgSay'); cv.id = 'lgFolk';
  let ready = false, mid = Math.random() * N | 0, walk = false, t = 0, last = 0, raf = 0, timer = 0, W = 0, H = 0, size = 0, gap = 0, dpr = 1, inner = 0, shy = false, poke = -1, pokeT = 0;
  const off = () => !ready || login.classList.contains('hidden') || form.classList.contains('hidden');

  const say = i => says.forEach(e => { e.innerHTML = i < 0 ? '<b>พิมพ์ PIN ได้เลย</b> <span>พวกเราไม่แอบดู</span>' : `<span>ชีวิตนี้ </span><b>${still ? 'เป็นอะไร' : FOLK[i]}</b><span>ก็ได้</span>`; });
  function place() {
    const wide = !box.offsetParent, r = form.getBoundingClientRect(), right = innerWidth - r.right > r.left, home = wide ? login : box;
    if (cv.parentNode !== home) home.appendChild(cv); cv.classList.toggle('wide', wide);
    inner = wide ? right ? -1 : 1 : 0; W = Math.round(wide ? (right ? innerWidth - r.right : r.left) - 30 : box.clientWidth); size = wide ? Math.max(76, Math.min(200, innerHeight * .19, W * .3)) : box.clientHeight * .7; H = Math.ceil(wide ? size * 1.2 : box.clientHeight);
    dpr = Math.min(2, devicePixelRatio || 1); gap = Math.max(size * .86, (W + size) / N);
    cv.style.cssText = `position:${wide ? 'fixed' : 'absolute'};width:${W}px;height:${H}px` + (wide ? `;left:${right ? innerWidth - W : 0}px` : ''); if (wide) { const f = D.getElementById('lgFoot'); login.style.setProperty('--floor', (f && getComputedStyle(f).position === 'fixed' ? f.offsetHeight + 2 : 0) + 'px'); } cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  }
  function draw(now) {
    const p = walk ? t / WALK : 0, k = size / 112, foot = H - 4; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.globalAlpha = 1; g.clearRect(0, 0, W, H);
    for (let i = 0; i < N; i++) {
      const d = ((i - mid - p + N * 1.5) % N) - N / 2, x = W / 2 + d * gap; if (x < -size || x > W + size) continue;   // d: how many people away from the middle
      const h = i === poke ? now - pokeT : !walk && !shy && i === mid ? t : 1e9, up = h < HOP + 260;   // two hops with the arms up
      const f = up ? 4 : shy && !walk ? 5 : walk ? STEP[(t / 118 | 0) % 4] : i === mid || i === poke ? 3 : 0, lift = h < HOP ? Math.abs(Math.sin(h / HOP * Math.PI * 2)) * size * .1 : 0;
      if (inner) g.globalAlpha = Math.max(0, Math.min(1, (inner > 0 ? W - x : x) / size - .15));   // on the street: they fade as they come up to the login box
      g.fillStyle = 'rgba(28,18,6,.28)'; g.beginPath(); g.ellipse(x, foot, size * .25 * (1 - lift / size), size * .055, 0, 0, 7); g.fill();
      g.drawImage(img, f * C.w, i * C.h, C.w, C.h, x - C.fx * k, foot - lift - C.fy * k, C.w * k, C.h * k);
    }
  }
  function tick(now) {
    raf = 0; if (off()) return; const dt = last ? now - last : 0; if (last && dt < 30) { raf = requestAnimationFrame(tick); return; }
    last = now; t += Math.min(80, dt);
    if (poke >= 0 && now - pokeT > 1700) poke = -1;
    if (walk && t >= WALK) { walk = false; t = 0; mid = (mid + 1) % N; if (!shy) say(mid); } else if (!walk && !shy && t >= STAY && poke < 0) { walk = true; t = 0; }
    draw(now);
    if (walk || poke >= 0 || (!shy && t < HOP + 300)) raf = requestAnimationFrame(tick);
    else if (!shy) { last = 0; const rest = STAY - t; t = STAY; timer = setTimeout(wake, rest); }   // everybody stands: nothing to draw until the next stroll
  }
  function wake() {
    clearTimeout(timer); if (off()) { cancelAnimationFrame(raf); raf = 0; cv.width = cv.height = 0; W = 0; return; }   // (frees the memory while playing)
    if (!W) place(); if (still) { t = 1e6; draw(0); return; }
    if (!raf) { last = 0; raf = requestAnimationFrame(tick); }
  }
  const again = () => { W = 0; wake(); };
  cv.addEventListener('pointerdown', e => {   // tap somebody: they hop and tell you what they do
    if (shy || still || walk) return; const x = e.offsetX, i = Math.round((x - W / 2) / gap); if (Math.abs(x - W / 2 - i * gap) > size * .45) return;
    poke = ((mid + i) % N + N) % N; pokeT = performance.now(); say(poke); if (t > HOP) t = HOP; try { FX.ensure(); FX.play('pop'); } catch { } wake();
  });
  const look = () => { const on = /^inPin2?$/.test(D.activeElement?.id || ''); if (on === shy) return; shy = on; login.classList.toggle('shy', on); if (!on && !walk) t = HOP + 300; say(on ? -1 : mid); wake(); };
  form.addEventListener('focusin', look); form.addEventListener('focusout', () => setTimeout(look, 60));   // (moving from PIN to PIN again keeps them turned)
  say(mid);
  img.onload = () => { ready = true; wake(); cv.classList.add('in'); }; img.src = 'assets/login/folk.webp?v=' + V;
  addEventListener('resize', again); const ro = new ResizeObserver(again); [box, form, D.getElementById('loginHero')].forEach(e => e && ro.observe(e));
  const mo = new MutationObserver(wake); [login, form].forEach(e => mo.observe(e, { attributes: true, attributeFilter: ['class'] }));   // after a logout, back from the character maker
})();
