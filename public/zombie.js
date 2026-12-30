'use strict';
// 🧟 the zombies of the toxic forest, who sees whom in a round of "ใครคือคนร้าย", and the small card in the middle of the screen (znCard / wwCard) (part of game.js: the server puts it back in place, see server/static.js)
let ZB = null, zbImg = null;
let zbAsked = false; const zbLoad = () => { if (zbAsked) return; zbAsked = true; fetch('assets/zombie.json?v=1').then(r => r.json()).then(j => { const im = new Image(); im.onload = () => { ZB = j; zbImg = im; }; im.src = 'assets/zombie.webp?v=1'; }).catch(() => {}); };   // only in the forest
const zSilC = {};
function zSil(row, col) {   // a solid red copy of one zombie frame (cached) for the outline
  const key = row * 16 + col; if (zSilC[key]) return zSilC[key];
  const c = document.createElement('canvas'); c.width = ZB.w; c.height = ZB.h; const g = c.getContext('2d');
  g.drawImage(zbImg, col * ZB.w, row * ZB.h, ZB.w, ZB.h, 0, 0, ZB.w, ZB.h); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#ff2a2a'; g.fillRect(0, 0, ZB.w, ZB.h);
  return (zSilC[key] = c);
}
function drawZombie(p, X, Y, t) {
  const px = Math.round(p.rx * TS + X), py = Math.round(p.ry * TS + Y + TS * .32);
  if (px < -120 || py < -160 || px > VW + 120 || py > VH + 160) return;
  const f0 = ((p.f | 0) % 8 + 8) % 8;
  if (p.zfS == null) p.zfS = f0;
  if (f0 !== p.zfS) { p.zfT = p.zfT || t; if (t - p.zfT > 140) { p.zfS = f0; p.zfT = 0; } } else p.zfT = 0;   // a facing must hold a moment before the sprite turns (no flicker-spin)
  const f8 = p.zfS, dir = { 0: 'left', 1: 'left', 2: 'up', 3: 'right', 4: 'right', 5: 'right', 6: 'down', 7: 'left' }[f8];
  const moving = Math.hypot(p.x - p.rx, p.y - p.ry) > .02;
  p.walk = (p.walk || 0) + (moving ? (p.zb === 'run' ? .3 : .16) * FDT * 60 : 0);
  const fi = moving ? [1, 0, 2, 0][Math.floor(p.walk / 1.4) % 4] : 0, col = (dir === 'down' ? 0 : dir === 'up' ? 3 : 6) + fi;
  ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(px, py, TS * (p.zb === 'brute' ? .5 : .32), TS * .12, 0, 0, 7); ctx.fill();
  if (!zbImg) { zbLoad(); ctx.font = `${Math.round(TS * .9)}px 'Apple Color Emoji','Noto Color Emoji',serif`; ctx.textAlign = 'center'; ctx.fillText('🧟', px, py - TS * .3); return; }
  const k = TS * 1.55 / 96, w = ZB.w * k, h = ZB.h * k, row = ZB.rows[p.zb] || 0;
  const pul = .75 + Math.sin(t / 180) * .25;             // a pulsing red ring on the ground so they stand out in the dark
  ctx.strokeStyle = `rgba(255,40,40,${.55 * pul})`; ctx.lineWidth = Math.max(2, TS * .06); ctx.beginPath(); ctx.ellipse(px, py, TS * (p.zb === 'brute' ? .62 : .44), TS * .17, 0, 0, 7); ctx.stroke();
  const sil = zSil(row, col), o = Math.max(3, Math.round(TS * .075));
  ctx.save(); ctx.translate(px, py);
  if (dir === 'left') ctx.scale(-1, 1);
  if (sil) { ctx.globalAlpha = pul; for (const [dx, dy] of [[-o, 0], [o, 0], [0, -o], [0, o], [-o, -o], [o, -o], [-o, o], [o, o]]) ctx.drawImage(sil, -ZB.feet[0] * k + dx, -ZB.feet[1] * k + dy, w, h); ctx.globalAlpha = 1; }   // thick red outline
  ctx.drawImage(zbImg, col * ZB.w, row * ZB.h, ZB.w, ZB.h, -ZB.feet[0] * k, -ZB.feet[1] * k, w, h);
  ctx.restore();
}
// 🕵️ culprit game: players and non-players don't see each other
const cuDim = () => CU.ph === 'play' || CU.ph === 'vote';
const pDim = p => p.id === myId ? (CU.me ? 1 : 0) : p.npc ? -1 : CU.ids?.includes(p.id) ? 1 : 0;
function inMyDim(p) { if (obHideOther(p)) return false; if (!cuDim()) return true; const d = pDim(p); return d < 0 || d === (CU.me ? 1 : 0); }
function znCard(html, cls, ms) {
  const d = document.createElement('div'); d.className = 'znCard ' + (cls || ''); d.innerHTML = html; document.body.appendChild(d);
  d.onclick = () => d.remove(); setTimeout(() => d.classList.add('out'), ms); setTimeout(() => d.remove(), ms + 600);
}
function wwCard(html, cls, ms) { if (joy) joyEnd(); keysUp(); znCard(html, cls, ms); }   // a card over the stick must not leave you walking
