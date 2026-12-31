'use strict';
// 🎆 the light of the January pass outfit (OF_AURA 'fair', drawn from drawAura in pchar.js): a flower garland on the ground, paper lanterns floating up round the body, fireworks behind the head.
// (part of game.js: the server puts this file back at its `//#part fairfx.js` line) Picture = tools/fair_art.py, loaded only once somebody in sight wears it. No flat glow behind the body (user-set 31 Dec).
let FAIR_IM = null;
const FAIR_AT = [[-31, 54, 74], [32, 62, 70], [-3, 84, 84]];   // where the fireworks open and how wide, in dots from the feet
function fairFx(px, py, H, t, front, w) {
  if (!FAIR_IM) { FAIR_IM = new Image(); FAIR_IM.src = 'assets/pass/fair.webp?v=1'; }
  if (!FAIR_IM.complete || !FAIR_IM.naturalWidth) return;
  const u = H / 74, put = (sx, sy, sw, sh, x, y, W, h) => ctx.drawImage(FAIR_IM, sx, sy, sw, sh, Math.round(x - W * u / 2), Math.round(y - h * u / 2), Math.round(W * u), Math.round(h * u));
  ctx.save();
  if (w & 2 && !front) FAIR_AT.forEach(([x, y, d], i) => {
    const T = t / 2700 + i / 3, c = T % 1, col = (Math.floor(T) + i) % 3, X = px + x * u, Y = py - y * u;
    if (c < .2) { const q = c / .2, h = Y + (1 - q * (2 - q)) * 44 * u; for (let j = 0; j < 5; j++) { ctx.globalAlpha = 1 - j / 5; put(0, col * 92, 92, 92, X + (j % 2) * u, h + j * 2.6 * u, 60 - j * 9, 60 - j * 9); } ctx.globalAlpha = 1; }   // the rocket going up
    else if (c < .86) put(Math.min(7, Math.floor((c - .2) / .66 * 8)) * 92, col * 92, 92, 92, X, Y, d, d);
  });
  if (w & 1 && !front) put(Math.floor(t / 240) % 4 * 110, 276, 110, 82, px, py - u, 78, 46);
  if (w & 2) for (let i = 0; i < 4; i++) {   // the lanterns: they rise, sway and go round, never across the face
    const f = (t / 5600 + i / 4) % 1, a = f * 5 + i * 1.9; if ((Math.sin(a) > 0 && Math.abs(Math.cos(a)) > .72) !== front) continue;
    const k = front ? 1 : .82, x = px + Math.cos(a) * 37 * u, y = py - (10 + f * 64) * u, r = 15 * u * k; ctx.globalAlpha = Math.min(1, f * 6, (1 - f) * 4);
    const g = glowImg('255,170,60', r, r, [[0, .55], [.5, .2], [1, 0]]); ctx.drawImage(g, x - r, y - r, r * 2, r * 2);
    put(Math.floor(t / 260 + i) % 6 * 32, 358, 32, 36, x, y, 17 * k, 19 * k);
  }
  ctx.restore();
}
