'use strict';
// 🏞️ the twelve backdrops behind the characters, one per SHOW_BG entry (showcase.js): assets/scene/<i>.webp, 320×138, cut by tools/cut_scenes.py (31 Dec: painted pictures in place of the ones drawn in code)
// (part of game.js: the server puts this file back at its `//#part scenes.js` line, inside game.js's wrapper)
const SC_W = 320, SC_H = 138, SC_G = 96, SC_V = 1, SCENE = [];   // SC_G = where the ground starts; people and cars stand near the bottom edge
// a picture is fetched when it is first asked for; until then its sky and floor colours stand in, and what was drawn with them is drawn again
function sceneArt(i) {
  i = SHOW_BG[i] ? i : 0; if (SCENE[i]) return SCENE[i];
  const c = SCENE[i] = document.createElement('canvas'), g = c.getContext('2d'), b = SHOW_BG[i], s = g.createLinearGradient(0, 0, 0, SC_G); c.width = SC_W; c.height = SC_H;
  s.addColorStop(0, b[1]); s.addColorStop(1, b[2]); g.fillStyle = s; g.fillRect(0, 0, SC_W, SC_G); g.fillStyle = b[3]; g.fillRect(0, SC_G, SC_W, SC_H - SC_G);
  const im = new Image(), src = `assets/scene/${i}.webp?v=${SC_V}`; let n = 0;
  im.onerror = () => { if (n++ < 6) setTimeout(() => { im.src = src; }, 1500 * n); };
  im.onload = () => { g.drawImage(im, 0, 0); for (const e of document.querySelectorAll('canvas[data-ppl],canvas[data-show]')) { const d = JSON.parse(e.dataset.ppl || e.dataset.show), k = SHOW_BG[d.bg] ? d.bg : 0; if (k === i && (e.dataset.show || d.bg !== undefined)) e.dataset.show ? drawShow(e) : pplDraw(e); } };
  im.src = src; return c;
}
