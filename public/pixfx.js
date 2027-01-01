'use strict';
// ✨ the seven pixel effects (1 Jan, the owner's pick): confetti, hearts, zzz, dizzy, splash, gold, poof. Small, at one place, never over the whole screen.
// (part of game.js: the server puts this file back at its `//#part pixfx.js` line) Pictures + table = tools/bake_pixfx.py; each sheet loads the first time it is needed.
// name: [frame w, h, origin x, y in the frame (head top for hearts / zzz / dizzy, the ground for the rest), columns, frames, frames a second]
const PFX_T = { confetti: [156, 84, 75, 81, 4, 31, 12], hearts: [41, 47, 20, 23, 5, 24, 10], zzz: [33, 39, 4, 31, 5, 24, 10], dizzy: [43, 27, 21, 16, 4, 20, 10], splash: [122, 67, 62, 54, 4, 27, 15], gold: [70, 77, 32, 76, 4, 17, 15], poof: [81, 68, 36, 61, 4, 21, 15] };
const PFX = {
  im: {}, on: [],
  sheet(n) { let i = PFX.im[n]; if (!i) { i = PFX.im[n] = new Image(); i.src = `assets/fx/${n}.webp?v=1`; } return i.complete && i.naturalWidth ? i : null; },
  // one frame at a point of the screen; an art pixel is always the same size on the map
  put(n, x, y, f, a = 1) {
    const i = PFX.sheet(n); if (!i) return; const [w, h, ox, oy, cols] = PFX_T[n], k = Math.max(1, Math.round(TS / 27 * 2) / 2), X = Math.round(x - ox * k), Y = Math.round(y - oy * k);
    if (X > VW || Y > VH || X + w * k < 0 || Y + h * k < 0) return;
    const sm = ctx.imageSmoothingEnabled, ga = ctx.globalAlpha; ctx.imageSmoothingEnabled = false; ctx.globalAlpha = ga * a;
    ctx.drawImage(i, f % cols * w, Math.floor(f / cols) * h, w, h, X, Y, w * k, h * k); ctx.imageSmoothingEnabled = sm; ctx.globalAlpha = ga;
  },
  // goes on and on, on somebody (screen point): id = not everybody in step
  loop(n, x, y, t, id = 0) { const T = PFX_T[n]; PFX.put(n, x, y, Math.floor(t / 1000 * T[6] + id * 5) % T[5]); },
  // plays once at a place of the town (tiles); the same one on the same spot starts again instead of piling up
  at(n, x, y) { PFX.sheet(n); PFX.on = PFX.on.filter(e => e.n !== n || Math.hypot(e.x - x, e.y - y) > 1); PFX.on.push({ n, x, y, t0: 0, born: performance.now() }); if (PFX.on.length > 12) PFX.on.shift(); },
  draw(X, Y) {
    const t = performance.now();
    PFX.on = PFX.on.filter(e => {
      if (!e.t0) { if (!PFX.sheet(e.n)) return t - e.born < 1500; e.t0 = t; }   // the picture is still on its way: wait a moment, late is worse than never
      const T = PFX_T[e.n], f = Math.floor((t - e.t0) / 1000 * T[6]); if (f >= T[5]) return false;
      PFX.put(e.n, e.x * TS + X, e.y * TS + Y, f, Math.min(1, (T[5] - f) / 3)); return true;
    });
  },
};
