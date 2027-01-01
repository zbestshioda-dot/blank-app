'use strict';
/* 🐾 a pet as a picture in a window (1 Jan, user: the pets in the shop and the pets window looked broken up): its own 96 px drawing, assets/petbig/<id>.webp, 1 art pixel = 1 css pixel.
   5 cells of 112, feet at the bottom: 0 = standing, 1-4 = steps to the right. Made by `python3 tools/cut_new_art.py petbig`; the size of cell 0 is `b` in pets.json (none = the small town picture).
   pets.webp (64 px) stays for the pets that walk in town.
   (part of game.js: the server puts this file back at its `//#part petpic.js` line, inside game.js's wrapper) */
// the drawn part of a pet's first frame (cells have empty margins that differ per animal), so every icon comes out the same size
const PET_BOX = new Map();
function petBox(row) {
  let b = PET_BOX.get(row); if (b) return b;
  const C = PET_AT.cell; b = [0, 0, C, C];
  try {
    const t = document.createElement('canvas'); t.width = t.height = C; const g = t.getContext('2d'); petDraw(g, 0, row * C, C, C, 0, 0, C, C);
    const d = g.getImageData(0, 0, C, C).data; let x0 = C, y0 = C, x1 = -1, y1 = -1;
    for (let y = 0; y < C; y++) for (let x = 0; x < C; x++) if (d[(y * C + x) * 4 + 3] > 20) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 >= x0) b = [x0, y0, x1 - x0 + 1, y1 - y0 + 1];
  } catch { }
  PET_BOX.set(row, b); return b;
}
const PBIG = new Map(), PBIG_C = 112;
// what to draw for this pet: { w, h } of its front + put(g, x, y, k, f) = feet at x, y, k times bigger, f = 0 standing, 1-4 steps. null = still loading
function petPic(id) {
  const m = PET_AT?.pets[id]; if (!m) return null;
  let im = m.b && PBIG.get(id);
  if (m.b && !im) { im = new Image(); im.onerror = () => { im.bad = 1; }; im.src = `assets/petbig/${id}.webp?v=1`; PBIG.set(id, im); }
  const put = (src, c, sx) => (g, x, y, k, f = 0) => {   // whole steps bigger first, then down to size: edges stay sharp at any size
    const n = Math.max(1, Math.ceil(k)), t = document.createElement('canvas'), q = t.getContext('2d'), s = Math.round(c * n); t.width = t.height = s; q.imageSmoothingEnabled = false; src(q, sx(f), s);
    const sm = g.imageSmoothingEnabled; g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(t, x - c * k / 2, y - c * k, c * k, c * k); g.imageSmoothingEnabled = sm; t.width = 0;
  };
  if (im && !im.bad) return im.complete && im.naturalWidth ? { w: m.b[0], h: m.b[1], put: put((q, x, s) => q.drawImage(im, x, 0, PBIG_C, PBIG_C, 0, 0, s, s), PBIG_C, f => f * PBIG_C) } : null;
  if (!petGet()) return null;
  const C = PET_AT.cell, [bx, by, w, h] = petBox(m.row), one = put((q, x, s) => petDraw(q, x, m.row * C, C, C, 0, 0, s, s), C, f => (f ? 7 + f : 0) * C);
  return { w, h, put: (g, x, y, k, f) => one(g, x + (C / 2 - bx - w / 2) * k, y + (C - by - h) * k, k, f) };
}
function drawPetIcon(c, id) {
  const p = petPic(id); if (!p) return c.isConnected && setTimeout(() => drawPetIcon(c, id), 150);
  const w = c.clientWidth, h = c.clientHeight, R = Math.min(3, Math.max(1, devicePixelRatio || 1));
  if (w && h) { c.width = Math.round(w * R); c.height = Math.round(h * R); if (c.clientWidth !== w || c.clientHeight !== h) { c.style.width = w + 'px'; c.style.height = h + 'px'; } }   // as many dots as the phone really has (it was 84, stretched to 220: blurred)
  const g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height); p.put(g, c.width / 2, c.height * .92, Math.min(c.width * .74 / p.w, c.height * .74 / p.h));
}
