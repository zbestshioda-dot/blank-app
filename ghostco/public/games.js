// การแตะแบบต่างๆ: แต่ละเกม = ฟังก์ชันที่คืน Promise<true|false>  ·  เปิดด้วย MINI.play(ชื่อ, { say, more, art })
(() => {
  const K = '#20122e', $ = (e, q) => e.querySelector(q), wait = ms => new Promise(r => setTimeout(r, ms));
  let host = null;
  const GAMES = {
    // แตะรัว
    mash(b, o, done) {
      const need = o.need || 13; let n = 0; b.innerHTML = `<div class="mash"><div class="shake">${o.art || ''}</div><div class="bar"><i></i></div><button class="big">แตะรัวๆ</button></div>`;
      const i = $(b, '.bar i'), s = $(b, '.shake');
      b.onpointerdown = e => { n++; SND.play('hit'); i.style.width = n / need * 100 + '%'; s.style.transform = `rotate(${n % 2 ? 5 : -5}deg) scale(${1 + n / need * .12})`; if (n >= need) done(true); };
      return 5.5;
    },
    // แตะค้าง ปล่อยให้ตรงช่อง (กลั้นหายใจ)
    hold(b, o, done) {
      let v = 0, down = false; const z = 62, w = 20 + (o.more || 0);
      b.innerHTML = `<div class="hold"><div class="peek">${o.art || ''}</div><div class="lung"><em style="left:${z}%;width:${w}%"></em><i></i></div><button class="big">แตะค้าง แล้วปล่อยในช่องเขียว</button></div>`;
      const i = $(b, '.lung i'), btn = $(b, '.big');
      btn.onpointerdown = e => { down = true; btn.classList.add('on'); try { btn.setPointerCapture(e.pointerId); } catch { } };
      btn.onpointerup = btn.onpointercancel = () => { if (!down) return; down = false; done(v >= z && v <= z + w); };
      return { time: 9, tick: dt => { if (down) { v += dt * 34; i.style.width = Math.min(100, v) + '%'; if (v > 100) { down = false; done(false); } } } };
    },
    // กรวดน้ำ: ค้างแล้วปล่อย 3 จอก ผ่าน 2
    pour(b, o, done) {
      let n = 0, good = 0, v = 0, down = false, z = 0, busy = false; const w = 20 + (o.more || 0);
      b.innerHTML = `<div class="hold"><svg class="o cupv" viewBox="0 0 200 170"><path d="M52 40h96l-14 112h-68z" fill="#fff6df"/><clipPath id="cp"><path d="M54 42h92l-13 108h-66z"/></clipPath><g clip-path="url(#cp)"><rect class="zone" x="40" width="120" fill="#6ff0a8" stroke="none"/><rect class="wat" x="40" width="120" y="152" height="0" fill="#4bb8ff" stroke="none" opacity=".85"/></g><path d="M52 40h96l-14 112h-68z" fill="none"/><path class="jet" d="M100-10v150" stroke="#4bb8ff" stroke-width="8" opacity="0"/></svg><div class="pips"><i></i><i></i><i></i></div><button class="big">ค้างเพื่อเท ปล่อยที่ขีดเขียว</button></div>`;
      const wat = $(b, '.wat'), zone = $(b, '.zone'), jet = $(b, '.jet'), btn = $(b, '.big'), H = 110, set = () => { v = 0; z = 42 + (n * 23 + 11) % 34; zone.setAttribute('y', 152 - (z + w) / 100 * H); zone.setAttribute('height', w / 100 * H); draw(); }, draw = () => { const h = v / 100 * H; wat.setAttribute('y', 152 - h); wat.setAttribute('height', h); jet.setAttribute('opacity', down ? 1 : 0); };
      const end = () => { if (!down) return; down = false; busy = true; const ok = v >= z && v <= z + w; good += ok; b.querySelectorAll('.pips i')[n].className = ok ? 'y' : 'n'; SND.play(ok ? 'ok' : 'empty'); draw(); n++; setTimeout(() => { if (n === 3 || good === 2 || n - good === 2) return done(good >= 2); busy = false; set(); }, 550); };
      btn.onpointerdown = e => { if (busy) return; down = true; try { btn.setPointerCapture(e.pointerId); } catch { } }; btn.onpointerup = btn.onpointercancel = end; set();
      return { time: 18, tick: dt => { if (down) { v += dt * (38 + n * 9); if (Math.random() < .3) SND.play('pour'); draw(); if (v >= 100) end(); } } };
    },
    // ลากต่อจุดเป็นยันต์
    trace(b, o, done) {
      const P = [[[150, 30], [250, 190], [50, 90], [250, 90], [50, 190], [150, 30]], [[60, 50], [240, 50], [90, 200], [150, 20], [210, 200], [60, 50]], [[150, 25], [235, 115], [150, 205], [65, 115], [150, 25], [150, 115]], [[50, 60], [150, 200], [250, 60], [60, 150], [240, 150]]][Math.random() * 4 | 0];
      let i = 0, down = false, path = []; const R = 26 + (o.more || 0);
      b.innerHTML = `<svg class="o yant" viewBox="0 0 300 230"><rect x="6" y="4" width="288" height="222" rx="6" fill="#ffcf3a"/><rect x="16" y="14" width="268" height="202" rx="3" fill="none" stroke="#d6433c" stroke-width="3"/><path class="gd" d="M${P.map(q => q.join(' ')).join('L')}" fill="none" stroke="#c98a1c" stroke-dasharray="2 10"/><path class="ink" fill="none" stroke="#c8202f" stroke-width="9"/>${P.map((q, k) => `<circle data-k="${k}" cx="${q[0]}" cy="${q[1]}" r="11" fill="#fff"/>`).join('')}<circle class="nx" r="20" fill="none" stroke="#c8202f" stroke-width="5"/></svg><p class="tip">ลากนิ้วไปตามวงแดงทีละจุด ไม่ต้องยกนิ้ว</p>`;
      const s = $(b, 'svg'), ink = $(b, '.ink'), nx = $(b, '.nx'), at = e => { const q = s.getBoundingClientRect(); return [(e.clientX - q.left) / q.width * 300, (e.clientY - q.top) / q.height * 230]; };
      const next = () => { if (P[i]) { nx.setAttribute('cx', P[i][0]); nx.setAttribute('cy', P[i][1]); } };
      const move = e => { if (!down) return; const q = at(e); if (P[i] && Math.hypot(q[0] - P[i][0], q[1] - P[i][1]) < R) { $(b, `[data-k="${i}"]`).setAttribute('fill', '#c8202f'); path.push(P[i]); i++; SND.play('tap'); next(); if (i === P.length) { down = false; ink.setAttribute('d', 'M' + path.map(x => x.join(' ')).join('L')); return done(true); } } ink.setAttribute('d', path.length ? 'M' + [...path, q].map(x => x.join(' ')).join('L') : ''); };
      s.onpointerdown = e => { down = true; try { s.setPointerCapture(e.pointerId); } catch { } move(e); }; s.onpointermove = move; s.onpointerup = s.onpointercancel = () => { down = false; ink.setAttribute('d', path.length ? 'M' + path.map(x => x.join(' ')).join('L') : ''); }; next();
      return 9 + (o.more || 0) / 4;
    },
    // แตะตามจังหวะ: วงหดมาทับกลอง 7 ครั้ง ผ่าน 4
    beat(b, o, done) {
      const N = 7, GAP = .95, t0 = 1.5, W = .2 + (o.more || 0) / 200; let n = 0, good = 0, t = 0; const hit = [];
      b.innerHTML = `<div class="beat"><svg class="o" viewBox="0 0 240 240"><circle cx="120" cy="120" r="54" fill="#e8313f"/><circle cx="120" cy="120" r="40" fill="#fff0d0"/><circle cx="120" cy="120" r="13" fill="${K}" stroke="none"/><circle class="rg" cx="120" cy="120" r="118" fill="none" stroke="#6ff0a8" stroke-width="7"/></svg><div class="pips">${'<i></i>'.repeat(N)}</div><p class="tip">แตะตอนวงเขียวทับขอบกลอง</p></div>`;
      const rg = $(b, '.rg'), pip = (k, ok) => { if (hit[k] != null) return; hit[k] = ok; good += ok; b.querySelectorAll('.pips i')[k].className = ok ? 'y' : 'n'; if (++n === N) setTimeout(() => done(good >= 4), 350); };
      b.onpointerdown = () => { SND.play('drum'); const k = Math.round((t - t0) / GAP); if (k >= 0 && k < N && hit[k] == null) { const d = Math.abs(t - t0 - k * GAP); if (d <= W) pip(k, true); else if (d < GAP * .42) pip(k, false); } };
      return { time: t0 + N * GAP + .8, tick: dt => { t += dt; const k = Math.max(0, Math.ceil((t - t0 - W) / GAP)), left = t0 + k * GAP - t; for (let i = 0; i < Math.min(k, N); i++) pip(i, false); rg.setAttribute('r', 54 + Math.max(-6, left / GAP * 64)); rg.setAttribute('opacity', k < N ? 1 : 0); rg.setAttribute('stroke', Math.abs(left) < W ? '#ffe066' : '#6ff0a8'); }, beatAt: k => t0 + k * GAP - t };
    },
    // จับให้ทันตอนโผล่
    hide(b, o, done) {
      let got = 0, at = -1, left = .5; const need = 5, up = .95 + (o.more || 0) / 40;
      b.innerHTML = `<div class="hide">${Array.from({ length: 6 }, (_, i) => `<button data-i="${i}"><span>${ART.ghost('kuman')}</span><svg class="o jar" viewBox="0 0 100 80"><path d="M18 8h64q18 20 12 44-4 24-44 24t-44-24q-6-24 12-44z" fill="${['#b0522c', '#38b6a7', '#e8a02c', '#d95ca0', '#3f6bd8', '#7fa65a'][i]}"/><ellipse cx="50" cy="10" rx="33" ry="7" fill="#3a2016"/></svg></button>`).join('')}</div><div class="pips">${'<i></i>'.repeat(need)}</div><p class="tip">แตะน้องตอนโผล่จากโอ่ง</p>`;
      const J = [...b.querySelectorAll('button')];
      J.forEach((j, i) => j.onpointerdown = () => { if (i === at) { b.querySelectorAll('.pips i')[got].className = 'y'; got++; SND.play('ok'); j.classList.remove('up'); at = -1; left = .3; if (got === need) done(true); } else { SND.play('empty'); j.classList.remove('no'); void j.offsetWidth; j.classList.add('no'); } });
      return { time: 13, tick: dt => { left -= dt; if (left > 0) return; if (at >= 0) { J[at].classList.remove('up'); at = -1; left = .25; } else { let k; do k = Math.random() * 6 | 0; while (k === b._l); b._l = at = k; J[k].classList.add('up'); left = up; } } };
    },
    // ส่องไฟตามกระสือให้ค้างบนตัว
    light(b, o, done) {
      let t = Math.random() * 9, v = 0, x = -99, y = -99, on = false; const Q = 52 + (o.more || 0) * 2;
      b.innerHTML = `<div class="lamp"><span>${ART.ghost('krasue')}</span><div class="dk1"></div></div><div class="bar"><i></i></div><p class="tip">ลากไฟฉายตามหน้ากระสือ อย่าให้หลุดแสง</p>`;
      const f = $(b, '.lamp'), g = $(b, 'span'), i = $(b, '.bar i'), at = e => { const q = f.getBoundingClientRect(); x = e.clientX - q.left; y = e.clientY - q.top; f.style.setProperty('--x', x + 'px'); f.style.setProperty('--y', y + 'px'); }; f.style.setProperty('--q', Q + 'px');
      f.onpointerdown = e => { try { f.setPointerCapture(e.pointerId); } catch { } at(e); }; f.onpointermove = at;
      return { time: 14, tick: dt => { t += dt; const W = f.clientWidth, H = f.clientHeight, gx = W / 2 + Math.sin(t * 1.15) * W * .34, gy = H / 2 + Math.sin(t * 1.9) * H * .24; g.style.transform = `translate(${gx}px,${gy}px)`; const h = Math.hypot(gx - x, gy - y) < Q; if (h !== on) { on = h; f.classList.toggle('on', h); if (h) SND.play('tap'); } v = Math.max(0, v + (h ? dt : -dt * .3)); i.style.width = v / 3.2 * 100 + '%'; if (v >= 3.2) done(true); } };
    },
    // ผีอำทับอก: แตะข้างที่ไฟติดเพื่อดิ้นหลุด
    sway(b, o, done) {
      let v = 0, s = 0; const need = Math.max(8, 14 - Math.round((o.more || 0) / 3));
      b.innerHTML = `<div class="mash"><div class="shake amz">${ART.ghost('am')}</div><div class="bar"><i></i></div><div class="lr"><button class="big" data-i="0">ดิ้นซ้าย</button><button class="big" data-i="1">ดิ้นขวา</button></div></div>`;
      const i = $(b, '.bar i'), k = $(b, '.shake'), B = [...b.querySelectorAll('.big')], lit = () => B.forEach((e, n) => e.classList.toggle('lit', n === s)); lit();
      B.forEach((e, n) => e.onpointerdown = () => { if (n === s) { v++; SND.play('hit'); if (Math.random() < .7) s = 1 - s; } else { v = Math.max(0, v - 2); SND.play('empty'); } i.style.width = v / need * 100 + '%'; k.style.transform = `translateX(${n ? 16 : -16}px) rotate(${n ? 7 : -7}deg)`; lit(); if (v >= need) done(true); });
      return 9 + (o.more || 0) / 8;
    },
  };
  // หน้าต่างเกม: หัวข้อ เวลา แล้วปิดเองเมื่อจบ
  function play(name, o = {}) {
    return new Promise(res => {
      const w = document.createElement('div'); w.className = 'mini'; w.innerHTML = `<div class="mcard"><h3>${o.say || ''}</h3><div class="time"><i></i></div><div class="stage g-${name}"></div></div>`;
      document.getElementById('app').append(w); host = w; const b = $(w, '.stage'), bar = $(w, '.time i'); let over = false, raf, last = 0, t = 0;
      const done = ok => { if (over) return; over = true; cancelAnimationFrame(raf); MINI.now = null; SND.play(ok ? 'ok' : 'bad'); w.classList.add(ok ? 'win' : 'lose'); const m = document.createElement('b'); m.className = 'stamp'; m.textContent = ok ? 'สำเร็จ' : 'พลาด'; $(w, '.mcard').append(m); setTimeout(() => { w.remove(); res(ok); }, 750); };
      const g = GAMES[name](b, o, done), G = typeof g === 'number' ? { time: g } : g; MINI.now = { name, ...G };
      const step = now => { if (over) return; const dt = last ? Math.min(.05, (now - last) / 1000) : 0; last = now; t += dt; G.tick && G.tick(dt); bar.style.width = Math.max(0, 100 - t / G.time * 100) + '%'; if (t >= G.time) return done(false); raf = requestAnimationFrame(step); };
      raf = requestAnimationFrame(step);
    });
  }
  window.MINI = { play, wait, now: null };
})();
