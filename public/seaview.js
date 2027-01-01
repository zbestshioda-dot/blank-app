'use strict';
/* 🛖 the village on the water (server/seaplan.js): its decks. Every deck there meets another one, so they are drawn tile by tile (the piers of the
   town are one long picture each: pierTile in drawtile.js). Painted into the ground pieces. (part of game.js: `//#part seaview.js`) */
let SEA_A;
const inSeaV = (x, y) => { if (SEA_A === undefined) SEA_A = G.areas?.find(a => a.id === 'sea') || null; return !!SEA_A && x >= SEA_A.x && y >= SEA_A.y && x < SEA_A.x + SEA_A.w && y < SEA_A.y + SEA_A.h; };
const DK = { w: ['#a96d43', '#b57648', '#bf8050', '#b87a4c'], gap: '#5f3b2c', hi: '#d79a63', nail: '#6d4430', rim: '#8a5536', rimHi: '#e0a66c', post: '#70452f', postHi: '#a86f47', postDk: '#472b20' };
// one tile = 48 art pixels, like everything else in the town
function dkPen(px, py) { const k = Math.ceil(TS) / 48, x0 = Math.round(px), y0 = Math.round(py); return (c, x, y, w, h) => { ctx.fillStyle = c; const a = Math.round(x * k), b = Math.round(y * k); ctx.fillRect(x0 + a, y0 + b, Math.max(1, Math.round((x + w) * k) - a), Math.max(1, Math.round((y + h) * k) - b)); }; }
function deckTile(tx, ty, px, py) {
  const B = dkPen(px, py), on = (a, b) => pT(tx + a, ty + b) === 'p', N = on(0, -1), E = on(1, 0), S = on(0, 1), W = on(-1, 0);
  for (let i = 0; i < 4; i++) {   // four planks a tile, each three tiles long, their ends stepped
    const row = ty * 4 + i, off = (row * 5) % 12, u = tx * 4 + off, id = Math.floor(u / 12), y = i * 12, cut = (12 - u % 12) % 12;   // cut: quarter tiles until the next joint
    const paint = (from, to, k) => { B(DK.w[Math.floor(hash(k, row) * 4)], from, y, to - from, 12); B(DK.hi, from, y, to - from, 1); if (hash(row, k) > .55) B('#83503455', from + 5, y + 5, Math.min(22, to - from - 8), 1); };
    if (cut > 0 && cut < 4) { paint(0, cut * 12, id); paint(cut * 12, 48, id + 1); } else paint(0, 48, id);
    B(DK.gap, 0, y + 11, 48, 1);
    if (cut < 4) { const x = cut * 12; B(DK.gap, x, y, 1, 12); B(DK.nail, x + 3, y + 5, 2, 2); if (x > 4) B(DK.nail, x - 4, y + 5, 2, 2); }
  }
  // a beam along every open side
  if (!W) { B(DK.rim, 0, 0, 5, 48); B(DK.rimHi, 1, 0, 1, 48); B(DK.gap, 5, 0, 1, 48); }
  if (!E) { B(DK.rim, 43, 0, 5, 48); B(DK.gap, 42, 0, 1, 48); B(DK.gap, 47, 0, 1, 48); }
  if (!N) { B(DK.gap, 0, 0, 48, 1); B(DK.rim, 0, 1, 48, 4); B(DK.rimHi, 0, 1, 48, 1); B(DK.gap, 0, 5, 48, 1); }
  if (!S) { B(DK.gap, 0, 41, 48, 1); B(DK.rim, 0, 42, 48, 6); B(DK.rimHi, 0, 42, 48, 1); }
  for (const [open, x, y] of [[!N && !W, 0, 0], [!N && !E, 38, 0], [!S && !W, 0, 38], [!S && !E, 38, 38]]) if (open) {   // a round post head at every corner, tied with rope
    B(DK.postDk, x, y, 10, 10); B(DK.postHi, x + 1, y + 1, 8, 7); B('#c98e5c', x + 2, y + 2, 5, 3); B(DK.post, x + 1, y + 8, 8, 1);
  }
}
function deckWater(tx, ty, px, py) {   // the sea beside a deck: its front with the posts it stands on, its shade
  const on = (a, b) => pT(tx + a, ty + b) === 'p', B = dkPen(px, py);
  if (on(-1, 0)) { B('#0a2a441f', 0, 0, 12, 48); B('#0a2a441f', 0, 0, 6, 48); }
  if (!on(0, -1)) return;
  B('#0a2a4459', 0, 0, 48, 20); B('#0a2a442e', 0, 20, 48, 8);
  B(DK.postDk, 0, 0, 48, 8); B(DK.post, 0, 1, 48, 5); B(DK.postHi, 0, 1, 48, 1);
  const leg = x => { B('#d9f4f033', x - 5, 30, 18, 3); B(DK.postDk, x - 1, 6, 10, 26); B(DK.post, x, 6, 8, 25); B(DK.postHi, x + 1, 6, 2, 24); B('#2f5a5c', x, 27, 8, 4); B('#e9fbf6b0', x - 4, 31, 16, 1); B('#e9fbf670', x - 7, 33, 9, 1); B('#e9fbf670', x + 6, 33, 9, 1); };
  if (!on(-1, -1)) leg(1); if (!on(1, -1)) leg(39); if ((tx & 1) === 0) leg(20);
}
