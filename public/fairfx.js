'use strict';
// 🎆 the light of the January pass outfit (OF_AURA 'fair', drawn from drawAura in pchar.js): a garland of marigold and jasmine turning round the feet, paper lanterns floating up round the body, fireworks behind the head.
// (part of game.js: the server puts this file back at its `//#part fairfx.js` line) Every picture is painted once, tiny (1 dot = 1 dot of the town's art), then only stamped.
const FAIR = {}, FAIR_C = [['#fff6cf', '#ffc93c', '#f08a1c'], ['#e9fffa', '#4fe0cf', '#149c9c'], ['#fff0f4', '#ff7d9c', '#d63a5e']], FAIR_N = 10;
function fairPic(k, w, h, paint) { if (FAIR[k]) return FAIR[k]; const c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d')); return FAIR[k] = c; }
const fairDots = (g, rows, pal) => rows.forEach((r, y) => [...r].forEach((q, x) => { if (pal[q]) { g.fillStyle = pal[q]; g.fillRect(x, y, 1, 1); } }));
const fairGold = () => fairPic('gold', 9, 9, g => fairDots(g, ['..kkkkk..', '.kooyook.', 'koyyoyyok', 'kyoyyyoyk', 'koyywyyok', 'kyoyyyoyk', 'koyyoyyok', '.kooyook.', '..kkkkk..'], { k: '#8a3d0c', o: '#f08a1c', y: '#ffc02e', w: '#ffec9a' }));
const fairJas = () => fairPic('jas', 7, 7, g => fairDots(g, ['..kkk..', '.kwwwk.', 'kwwgwwk', 'kwgyGwk', 'kwwGwwk', '.kwwwk.', '..kkk..'], { k: '#7f8a62', w: '#fffdf0', g: '#e6e8c4', G: '#d3d8a6', y: '#ffd55a' }));
const fairLamp = () => fairPic('lamp', 27, 31, g => {   // a paper lantern in its own warm light
  const r = g.createRadialGradient(13.5, 15, 2, 13.5, 15, 13.5); r.addColorStop(0, 'rgba(255,190,70,.75)'); r.addColorStop(.5, 'rgba(255,150,40,.28)'); r.addColorStop(1, 'rgba(255,130,20,0)'); g.fillStyle = r; g.fillRect(0, 0, 27, 31);
  g.translate(8, 8); fairDots(g, ['...kkkkk...', '..kooyook..', '.koyyyyyok.', 'koyywwwyyok', 'koyywwwyyok', 'koyywwwyyok', 'koyywwwyyok', '.koywwwyok.', '.kooywyook.', '..kooyook..', '..krrrrrk..', '...kfwfk...', '....kfk....'], { k: '#8c3510', o: '#f4872a', y: '#ffb845', w: '#fff0b0', r: '#c2442a', f: '#ffe066' });
});
const fairBurst = (c, f) => fairPic(`b${c}_${f}`, 65, 65, g => {   // one frame of a firework: rays with a tail, two rings, then sparks that fall and go out
  const u = (f + 1) / FAIR_N, out = 1 - Math.pow(1 - u, 2.6), P = FAIR_C[c], fade = u > .6 ? (1 - u) / .4 : 1;
  for (const [n, R, turn] of [[16, 30, 0], [10, 17, .3]]) for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2 + turn, r1 = R * out * (i % 2 ? .88 : 1), tail = Math.max(2, 13 * (1 - u) + 3);
    for (let k = 0; k < tail; k++) {
      const r = r1 - k; if (r < 2 || u > .6 && (k + i + f) % 2) continue;
      g.globalAlpha = fade * (1 - k / (tail + 2)); g.fillStyle = P[k < 2 ? 0 : k < tail * .55 ? 1 : 2]; const s = k < 2 && u < .75 ? 2 : 1;
      g.fillRect(Math.round(32 + Math.cos(a) * r), Math.round(32 + Math.sin(a) * r + u * u * 5), s, s);
    }
  }
  if (f < 3) { g.globalAlpha = 1 - f * .3; g.fillStyle = '#fffbe6'; g.fillRect(31 - f, 31 - f, 3 + f * 2, 3 + f * 2); }
});
const FAIR_AT = [[-31, 52, 1.55], [32, 60, 1.45], [-4, 84, 1.7]];   // where the fireworks open, in dots from the feet
function fairFx(px, py, H, t, front, w) {
  const u = H / 74, put = (c, x, y, k = 1) => ctx.drawImage(c, Math.round(x - c.width * u * k / 2), Math.round(y - c.height * u * k / 2), Math.round(c.width * u * k), Math.round(c.height * u * k));
  ctx.save(); const sm = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false;
  if (w & 2 && !front) FAIR_AT.forEach(([x, y, k], i) => {
    const T = t / 2700 + i / 3, c = T % 1, col = (Math.floor(T) + i) % 3, X = px + x * u, Y = py - y * u;
    if (c < .2) { const q = c / .2, h = Y + (1 - q * (2 - q)) * 44 * u; ctx.fillStyle = FAIR_C[col][1]; for (let j = 0; j < 6; j++) { ctx.globalAlpha = 1 - j / 6; ctx.fillRect(Math.round(X + (j % 2) * u), Math.round(h + j * 2.4 * u), Math.ceil(u * (j < 2 ? 2 : 1)), Math.ceil(u * 2)); } ctx.globalAlpha = 1; }   // the rocket going up
    else if (c < .82) put(fairBurst(col, Math.min(FAIR_N - 1, Math.floor((c - .2) / .62 * FAIR_N))), X, Y, k);
  });
  if (w & 1) for (let i = 0; i < 16; i++) {   // the garland: far half behind the feet, near half in front
    const a = i / 16 * Math.PI * 2 + t / 2600, s = Math.sin(a); if (s > 0 !== front) continue;
    put(i % 2 ? fairJas() : fairGold(), px + Math.cos(a) * 27 * u, py + (s * 9 - 1) * u, i % 2 ? .9 : 1);
  }
  if (w & 2) for (let i = 0; i < 4; i++) {   // the lanterns: they rise, sway and go round
    const f = (t / 5200 + i / 4) % 1, a = f * 5 + i * 1.9; if ((Math.sin(a) > 0 && Math.abs(Math.cos(a)) > .72) !== front) continue;   // (never across the face)
    ctx.globalAlpha = Math.min(1, f * 6, (1 - f) * 4); put(fairLamp(), px + Math.cos(a) * 35 * u, py - (8 + f * 66) * u, front ? 1 : .8);
  }
  ctx.imageSmoothingEnabled = sm; ctx.restore();
}
