// Stick on the left half, buttons on the right, or keys. In.x / In.y = where to, In.hit = held, In.tap(k) = pressed once.
const In = (() => {
  const I = { x: 0, y: 0, hit: 0, q: {} }, K = {}, $ = i => document.getElementById(i);
  I.press = k => { I.q[k] = performance.now(); Sound.wake(); };
  I.tap = k => { const t = I.q[k]; if (t && performance.now() - t < 260) { I.q[k] = 0; return 1; } return 0; };   // a press just before it is allowed still counts
  const MAP = { KeyJ: 'hit', KeyZ: 'hit', KeyK: 'roll', Space: 'roll', KeyU: 'spin', KeyI: 'lunge', KeyO: 'pet', KeyH: 'pill' }, busy = () => Bag.open || Home.open;
  const keys = () => { I.x = (K.ArrowRight || K.KeyD ? 1 : 0) - (K.ArrowLeft || K.KeyA ? 1 : 0); I.y = (K.ArrowDown || K.KeyS ? 1 : 0) - (K.ArrowUp || K.KeyW ? 1 : 0); };
  addEventListener('keydown', e => { const m = MAP[e.code]; if (e.code === 'KeyB' && !Home.open && !e.repeat) return Bag.flip(); const d = /^Digit([1-8])$/.exec(e.code); if (d && !Home.open && !e.repeat) return Bag.tap(d[1] - 1); if (busy()) return; if (e.code === 'Space' && e.target.tagName === 'BUTTON') return; if (/^Arrow|^Key[WASD]$/.test(e.code)) { e.preventDefault(); K[e.code] = 1; keys(); } if (m) { e.preventDefault(); if (!e.repeat) I.press(m); if (m === 'hit') I.hit = 1; } });
  addEventListener('keyup', e => { K[e.code] = 0; if (/^Arrow|^Key[WASD]$/.test(e.code)) keys(); if (MAP[e.code] === 'hit') I.hit = 0; });
  const stop = () => { for (const k in K) K[k] = 0; I.x = I.y = I.hit = 0; };
  addEventListener('blur', stop); document.addEventListener('visibilitychange', stop); addEventListener('contextmenu', e => e.preventDefault());
  I.start = () => {
    const pad = $('pad'), ring = $('ring'), nub = $('nub'); let id = null, ox, oy, t0, far;
    pad.onpointerdown = e => { if (id !== null) return; id = e.pointerId; try { pad.setPointerCapture(id); } catch { } const r = pad.getBoundingClientRect(); ox = Math.max(r.left + 56, e.clientX); oy = Math.min(r.bottom - 50, e.clientY); t0 = performance.now(); far = 0; ring.style.left = ox - r.left + 'px'; ring.style.top = oy - r.top + 'px'; Sound.wake(); };
    pad.onpointermove = e => { if (e.pointerId !== id) return; let x = e.clientX - ox, y = e.clientY - oy, d = Math.hypot(x, y); far = Math.max(far, d); if (d > 46) { x *= 46 / d; y *= 46 / d; } nub.style.transform = `translate(${x}px,${y}px)`; I.x = d < 9 ? 0 : x / 46; I.y = d < 9 ? 0 : y / 46; };
    pad.onpointerup = pad.onpointercancel = e => { if (e.pointerId !== id) return; id = null; if (far < 9 && performance.now() - t0 < 300) Game.tapAt(e.clientX, e.clientY); I.x = I.y = 0; nub.style.transform = ''; ring.style.left = ring.style.top = ''; };
    for (const b of document.querySelectorAll('[data-k]')) { const k = b.dataset.k; b.onpointerdown = e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch { } b.classList.add('on'); I.press(k); if (k === 'hit') I.hit = 1; }; b.onpointerup = b.onpointercancel = () => { b.classList.remove('on'); if (k === 'hit') I.hit = 0; }; }
  };
  return I;
})();
