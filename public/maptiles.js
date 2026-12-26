'use strict';
// 🗺️ map readability, atlas + tiles (AV stays in game.js) (part of game.js, split out 12 Dec: the server puts it back in place, see server/static.js)
// ------------------------------------------------------------------ map readability
const nightLevel = () => clamp((0.2 - Math.cos((hourNow() / 24 - 0.5) * Math.PI * 2)) / 1.2, 0, 0.55);
function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = n >> 8 & 255, b = n & 255;
  const t = f < 0 ? 0 : 255, p = Math.abs(f);
  return `rgb(${Math.round((t - r) * p + r)},${Math.round((t - g) * p + g)},${Math.round((t - b) * p + b)})`;
}
const signCache = new Map();
try { document.fonts?.ready?.then(() => { signCache.clear(); textWCache.clear(); TBOX.clear(); }); document.fonts?.addEventListener?.("loadingdone", () => { signCache.clear(); textWCache.clear(); TBOX.clear(); }); } catch { }   // Safari draws blank text while a web font loads: redraw the tags once fonts arrive
// 💳 VIP level card in the name tag: a little bank card coloured by level, the number in the middle
const VIP_CARD = [null, ['#e7a35f', '#9c5a1f'], ['#eef2f7', '#98a3b3'], ['#ffe066', '#d99a00'], ['#7ff0e0', '#1ea89a'], ['#ff8be0', '#8b5cff']];
function vipCard(g, x, y, w, fs, lv, glow) {   // glow = ✨ topped up this month (server/vip.js MONTH)
  const [c1, c2] = VIP_CARD[Math.min(5, Math.max(1, lv | 0))], h = fs * 1.02, t = y - h / 2 + fs * .04;
  const gr = g.createLinearGradient(x, t, x + w, t + h); gr.addColorStop(0, c1); gr.addColorStop(1, c2);
  g.save(); if (glow) { g.shadowColor = '#fff6b0'; g.shadowBlur = fs * .7; }
  g.fillStyle = gr; g.beginPath(); g.roundRect(x, t, w, h, h * .18); g.fill(); g.shadowBlur = 0;
  if (glow) { const sh = g.createLinearGradient(x, t, x + w, t + h); sh.addColorStop(.35, 'rgba(255,255,255,0)'); sh.addColorStop(.5, 'rgba(255,255,255,.75)'); sh.addColorStop(.65, 'rgba(255,255,255,0)'); g.fillStyle = sh; g.fill(); }
  g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 1; g.stroke();
  g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(x + 1, t + h * .14, w - 2, h * .14);   // magnetic stripe
  g.font = `900 ${Math.round(fs * .82)}px 'Kodchasan','Noto Sans Thai',sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineJoin = 'round'; g.lineWidth = Math.max(2, fs * .2); g.strokeStyle = 'rgba(40,24,8,.85)'; g.strokeText(String(lv), x + w / 2, t + h * .6); g.fillStyle = '#fff'; g.fillText(String(lv), x + w / 2, t + h * .6);
  if (glow) { g.font = `${Math.round(fs * .6)}px sans-serif`; g.fillText('✨', x + w - fs * .05, t + fs * .05); }
  g.restore();
}
// 📏 where a text really lands, from the pixels: drawn once, centred, on a scratch canvas. The browser's own width can be
// off for Thai + emoji (iPad Safari by a lot, some Android a little), so tags sized from it spilled out of their pill.
// -> { dx: nudge to add to a centred x, w: drawn width } (CSS px, cached per font + text)
const TBOX = new Map();
function textBox(t, font = ctx.font) {
  const k = font + '|' + t; let b = TBOX.get(k); if (b) return b;
  const c = textBox.c || (textBox.c = document.createElement('canvas')), g = c.getContext('2d', { willReadFrequently: true });
  g.font = font; const est = g.measureText(t).width, fs = +(/([\d.]+)px/.exec(font)?.[1] || 16);
  const W = Math.ceil(est * 2 + fs * 6), H = Math.ceil(fs * 3); c.width = W; c.height = H;   // resizing resets the font
  g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#000'; g.fillText(t, W / 2, H / 2);
  const d = g.getImageData(0, 0, W, H).data; let x0 = -1, x1 = -1;
  for (let x = 0; x < W; x++) for (let y = 0; y < H; y++) if (d[(y * W + x) * 4 + 3] > 8) { if (x0 < 0) x0 = x; x1 = x; break; }
  b = x0 < 0 ? { dx: 0, w: est } : { dx: W / 2 - (x0 + x1 + 1) / 2, w: x1 - x0 + 1 };
  if (TBOX.size > 2000) TBOX.clear(); TBOX.set(k, b); return b;
}
const SIGNB = Object.assign(new Image(), { src: 'assets/ui/signboard.webp?v=1' });   // 🪵 building name board (user art 17 Dec): ends kept, middle stretched to the name
SIGNB.onload = () => signCache.clear();