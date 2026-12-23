'use strict';
// 🐈🍃 What moves on the loading screen (23 Dec): the town's people walking home behind the tuxedo cat, and drifting leaves (the login page has those too: leafLoop).
// loadscr.js runs this file in a worker, so everybody keeps walking while the phone is busy unpacking the town; a browser without OffscreenCanvas runs it on the page.
// No page code in here: sizes, progress and taps come in as messages, the headline and the sounds go out.
(self => {
  const pic = u => typeof Image === 'undefined' ? fetch(u).then(r => r.blob()).then(b => createImageBitmap(b)) : new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = u; });
  const shut = cv => { cv.width = cv.height = 1; };   // frees its memory while playing

  // ---- 🍃 hand-drawn leaves on a soft breeze, all over the canvas
  function leaves(cv) {
    const g = cv.getContext('2d'); let im = null, W = 0, H = 0, dpr = 1, ps = [], wind = 0, windTo = 0, gustT = 0, last = 0;
    const mk = init => { const z = .55 + Math.random() * .45; return { x: init ? Math.random() * W : -30 - Math.random() * W * .3, y: init ? Math.random() * H : -30 - Math.random() * H * .5, z, sz: 28 + z * 22, vy: 10 + z * 18, vx: 8 + Math.random() * 10, ph: Math.random() * 7, row: Math.random() < .55 ? 0 : 1, f: Math.random() * 8, fps: 3 + Math.random() * 2.5, fl: Math.random() < .5 ? -1 : 1 }; };
    return {
      fit(w, h, d) { W = w; H = h; dpr = d; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); ps = Array.from({ length: Math.max(3, Math.min(8, Math.round(W / 120))) }, () => mk(true)); if (!im) pic('assets/login/leaves.webp?v=1').then(i => { im = i; }, () => { }); },
      draw(t) {
        if (t - last < 30 || !W) return; const dt = Math.min(.1, (t - last) / 1000); last = t; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H); if (!im) return;
        if (t > gustT) { windTo = Math.random() < .35 ? 26 + Math.random() * 22 : Math.random() * 8; gustT = t + 5000 + Math.random() * 6000; }
        wind += (windTo - wind) * Math.min(1, dt * .8);
        for (const p of ps) {
          const sway = Math.sin(t / 1300 + p.ph);
          p.y += p.vy * dt * (1 - wind / 120); p.x += (p.vx + wind * p.z + sway * 14) * dt; p.f += p.fps * dt * (1 + wind / 40);
          if (p.y > H + 40 || p.x > W + 40) Object.assign(p, mk(false));
          const i = Math.floor(p.f) % 8, j = (i + 1) % 8, k = p.f % 1, s = p.sz;
          g.save(); g.translate(p.x, p.y); g.rotate(sway * .25); g.scale(p.fl, 1); g.globalAlpha = .7 + p.z * .3; g.shadowColor = 'rgba(25,12,0,.4)'; g.shadowBlur = 4; g.shadowOffsetY = 2 + p.z * 4;
          g.drawImage(im, i * 64, p.row * 64, 64, 64, -s / 2, -s / 2, s, s);
          if (k > .5) { g.globalAlpha *= (k - .5) * 2; g.drawImage(im, j * 64, p.row * 64, 64, 64, -s / 2, -s / 2, s, s); }
          g.restore();
        }
      },
      off() { W = 0; im = null; shut(cv); },
    };
  }
  // on the page (login): over the whole screen until alive() says stop
  self.leafLoop = (cv, alive) => {
    const L = leaves(cv), fit = () => L.fit(innerWidth, innerHeight, Math.min(2, devicePixelRatio || 1)); fit(); addEventListener('resize', fit);
    requestAnimationFrame(function tick(t) { if (!alive()) { removeEventListener('resize', fit); return L.off(); } requestAnimationFrame(tick); L.draw(t); });
  };

  // ---- 🐈 the walk home. The cat keeps to the end of the gold fill and the others follow in a line, so more of them come in from the left as the bar fills;
  // a big step of progress = they leap there. While they wait somebody cheers and says what this life can be; at 100% everybody cheers until the town shows.
  function walkers(cv, { F, still }, out) {
    const g = cv.getContext('2d'), N = F.says.length, STEP = [1, 0, 2, 0], HOP = 560, PETAL = ['#ff5fa8', '#ff9ccb', '#ffd24a'];
    let folk = null, cat = null, meta = null, line = [], bits = [], W = 0, H = 0, S = 0, x0 = 0, x1 = 0, gap = 0, dpr = 1, p = 0, last = 0, talkAt = 0, won = false, busy = true;   // S = how tall a person is; line[0] = the cat
    const load = () => { if (folk) return; pic('assets/login/folk.webp?v=' + F.V).then(i => { folk = i; }, () => { }); fetch('assets/login/cat.json?v=' + F.CAT).then(r => r.json()).then(m => { meta = m; return pic('assets/login/cat.webp?v=' + F.CAT); }).then(i => { cat = i; }, () => { }); };
    const cheer = (o, now, n) => { o.hop = o.said = now; for (; n-- > 0;) bits.push({ x: o.x + (Math.random() - .5) * S * .5, y: -S * (.5 + Math.random() * .4), vx: (Math.random() - .5) * S * .004, vy: -S * (.0012 + Math.random() * .0022), a: Math.random() * 6, va: (Math.random() - .5) * .02, c: PETAL[Math.random() * 3 | 0], t: 0 }); };
    function fit(m) {   // m = { W, H, dpr } of the canvas, x0..x1 = where the cat may walk (never under the %)
      ({ W, H, dpr, x0 } = m); S = H / 1.6; x1 = m.x1 - S * .24; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      const n = Math.max(2, Math.min(N, (x1 - x0) / (S * .52) | 0)), first = line[1] ? line[1].r : Math.random() * N | 0; gap = Math.min(S * 1.25, (x1 - x0 + S * .2) / (n + .35)); line.length = Math.min(line.length, n + 1);
      for (let i = line.length; i <= n; i++) line.push({ r: i ? (first + i - 1) % N : -1, x: -S * .7, y: 0, ph: 0, wait: 0, hop: -1e4, meow: -1e4, land: -1e4, said: 0, shy: Math.random() * .16 - .08, slow: i ? .14 + Math.random() * .24 : .04, turn: 350 + Math.random() * 700 });
      line.forEach((o, i) => { o.off = i ? gap * (i - .08 + o.shy) : 0; });
    }
    function step(dt, now) {
      const goal = x0 + (x1 - x0) * p, end = p >= 1; busy = bits.length > 0;
      line.forEach((o, i) => {
        const to = goal - o.off, d = to - o.x, far = Math.abs(d); if (still) { o.x = to; o.wait = 1e4; return; }
        if (o.leap) { const l = o.leap; l.t += dt; const k = Math.max(0, Math.min(1, l.t / l.d)); o.x = l.a + (l.b - l.a) * k; o.y = Math.sin(k * Math.PI) * S * .36; if (k >= 1) { o.leap = null; o.y = o.wait = 0; o.land = now; } busy = true; return; }
        if (to < -S * .6) return;   // not their turn to come in yet
        if (far > gap * (end ? .35 : i ? 1.5 : 3)) { o.leap = { a: o.x, b: to, t: -i * 45, d: 300 + Math.min(240, far * .3) }; o.walk = false; busy = true; return; }
        if (!o.walk && far > gap * o.slow && now - o.hop > HOP) o.walk = true;
        if (o.walk) { const mv = Math.min(far, Math.max(.05, Math.min(.3, far / 420)) * S / 90 * dt); o.x += Math.sign(d) * mv; o.ph += mv / (S * .17); o.back = d < 0; busy = true; if (mv >= far - .5) { o.walk = false; o.wait = 0; } }
        else o.wait += dt;
        if (end && !o.walk && now > (o.yay || 0)) { if (i) cheer(o, now, o.yay ? 3 : 7); else if (!o.yay) { o.meow = now; out({ snd: ['ding'] }); } o.yay = now + 1300 + Math.random() * 900; }   // the town may still take a moment: they go on hopping
        if (now - o.hop < HOP + 300) busy = true;
      });
      for (const b of bits) { b.t += dt; b.vy += S * .0000075 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.va * dt; } bits = bits.filter(b => b.t < 1300 && b.y < 0);
      if (end) { if (!won) { won = true; out({ say: -1 }); } return; }
      if (now < talkAt || still) return;   // somebody who stands and waits says what they do, the one who talked longest ago first
      const o = line.filter(o => o.r >= 0 && !o.walk && !o.leap && o.x > S * .25).sort((a, b) => a.said - b.said)[0]; if (o) { cheer(o, now, 0); out({ say: o.r }); } talkAt = now + (o ? 2600 : 200);
    }
    function draw(now) {
      const foot = H - 4, k = S / 112, c = meta?.cell, A = meta?.anims; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.globalAlpha = 1; g.clearRect(0, 0, W, H);
      for (let i = line.length; i--;) {   // the cat is drawn last: it walks in front
        const o = line[i], h = now - o.hop, up = o.y + (h < HOP && !still ? Math.abs(Math.sin(h / HOP * Math.PI * 2)) * S * .1 : 0), sq = 1 - Math.max(0, 1 - (now - o.land) / 160) * .1; if (o.x < -S * .6 || !(i ? folk : cat)) continue;
        g.fillStyle = 'rgba(28,18,6,.28)'; g.beginPath(); g.ellipse(o.x, foot, S * (i ? .25 : .17) * (1 - up / S), S * .05, 0, 0, 7); g.fill();
        g.save(); g.translate(o.x, foot - up); g.scale(2 - sq, sq);
        if (i) {
          const f = (o.leap ? o.leap.t > 0 : h < HOP + 260 || o.yay) ? 4 : o.walk ? STEP[o.ph & 3] : o.wait < o.turn ? 0 : 3; if (f < 3 && !o.back) g.scale(-1, 1);   // (the art looks to the left)
          g.drawImage(folk, f * F.w, o.r * F.h, F.w, F.h, -F.fx * k, -F.fy * k, F.w * k, F.h * k);
        } else {
          const m = now - o.meow, b = o.wait % 3100, f = o.leap ? A.jump[Math.min(6, Math.max(0, o.leap.t / o.leap.d) * 7 | 0)] : o.walk ? A.walk[o.ph & 3] : m < 760 ? A.meow[Math.min(3, m / 160 | 0)] : A.blink[b < 2800 ? 0 : b < 2870 ? 1 : b < 2960 ? 2 : 1], w = S * .68; if (o.back && (o.walk || o.leap)) g.scale(-1, 1);
          g.drawImage(cat, f % meta.cols * c, (f / meta.cols | 0) * c, c, c, -w / 2, -w * .975, w, w);
        }
        g.restore();
      }
      for (const b of bits) { g.globalAlpha = Math.min(1, (1300 - b.t) / 400); g.fillStyle = b.c; g.beginPath(); g.ellipse(b.x, foot + b.y, S * .034, S * .02, b.a, 0, 7); g.fill(); }
    }
    load();
    return {
      open(m) { load(); line = []; bits = []; last = p = 0; won = false; fit(m); talkAt = performance.now() + 1500; out({ say: line[1].r }); },
      fit, set p(v) { p = v; }, off() { shut(cv); folk?.close?.(); cat?.close?.(); folk = cat = null; line = []; bits = []; },
      tick(now) { const dt = last ? now - last : 16; if (last && dt < (busy ? 14 : 45)) return; last = now; step(Math.min(250, dt), now); draw(now); },   // (250: a phone that draws slowly still has them walk at full speed)
      tap(x) {
        const now = performance.now(), o = line.filter(o => !o.leap && Math.abs(o.x - x) < S * .42).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0]; if (!o || still) return;
        if (o.r < 0) { o.walk = false; o.meow = now; return out({ snd: ['pet', 'cat'] }); }
        cheer(o, now, 6); if (!won) out({ say: o.r }); talkAt = now + 2600; out({ snd: ['pop'] });
      },
    };
  }

  // ---- both on one clock. first message = { F, still, cv, lv }, then { open | fit: sizes } · { p } · { tap } · { off }
  self.ldStage = (m0, out) => {
    const w = walkers(m0.cv, m0, out), l = m0.still ? null : leaves(m0.lv), raf = self.requestAnimationFrame?.bind(self) || (f => setTimeout(() => f(performance.now()), 16)); let on = false, run = false;
    const tick = t => { run = on; if (!on) return; raf(tick); l?.draw(t); w.tick(t); };
    return m => {
      const s = m.open || m.fit; if (s) { if (m.open) w.open(s); else if (on) w.fit(s); if (m.open || on) l?.fit(s.w, s.h, s.dpr); } if (m.open) { on = true; if (!run) { run = true; raf(tick); } }
      if (m.p !== undefined) w.p = m.p; if (m.tap !== undefined && on) w.tap(m.tap); if (m.off && on) { on = false; w.off(); l?.off(); }
    };
  };
  if (typeof document === 'undefined') { let S = null; self.onmessage = e => { if (S) S(e.data); else S = self.ldStage(e.data, o => self.postMessage(o)); }; }
})(self);
