'use strict';
// 🧟 zombie night (part of game.js, split out 12 Dec: the server puts it back in place, see server/static.js)
// ---- ZOMBIE NIGHT (every 13th, 20:00): zombie sprites, slime where they rise, the countdown / survival bar, overrun + end cards
let ZB = null, zbImg = null, ZN = { ph: 'off' }, zDecals = [];
let zbAsked = false; const zbLoad = () => { if (zbAsked) return; zbAsked = true; fetch('assets/zombie.json?v=1').then(r => r.json()).then(j => { const im = new Image(); im.onload = () => { ZB = j; zbImg = im; }; im.src = 'assets/zombie.webp?v=1'; }).catch(() => {}); };   // only on a zombie night
const zDecalImg = new Image(); zDecalImg.src = 'assets/zdecal.webp?v=1';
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
// 🌌 Separate event dimension: participants & spectators live in dim 1; non-participants live peacefully in dim 0
function myDim() {
  if (WW.ph === 'on') return (WW.me === 'wolf' || WW.me === 'alive' || !!specId) ? 1 : 0;
  if (ZN.ph === 'on') return (ZN.me === 'alive' || !!specId) ? 1 : 0;
  if (cuDim()) return CU.me ? 1 : 0;
  return 0;
}
const cuDim = () => (CU.ph === 'play' || CU.ph === 'vote') && WW.ph !== 'on' && ZN.ph !== 'on';   // 🕵️ culprit game: players and non-players don't see each other
function pDim(p) {
  if (!p) return 0;
  if (p.id === myId) return myDim();
  if (WW.ph === 'on') {
    if (p.wwm) return 1;
    if (p.npc) return -1;
    return (WW.wolves?.includes(p.id) || WW.aliveIds?.includes(p.id)) ? 1 : 0;
  }
  if (ZN.ph === 'on') {
    if (p.zb && areaOf(p.x, p.y)?.id !== 'toxic') return 1;
    if (p.npc) return -1;
    return ZN.aliveIds?.includes(p.id) ? 1 : 0;
  }
  if (cuDim()) return p.npc ? -1 : CU.ids?.includes(p.id) ? 1 : 0;
  return 0;
}
function inMyDim(p) { if (obHideOther(p)) return false; if (WW.ph !== 'on' && ZN.ph !== 'on' && !cuDim()) return true; const d = pDim(p); return d < 0 || d === myDim(); }
let zGroanT = 0;
function drawZDecals(X, Y, t, A) {
  if (ZN.ph === 'on' && myDim() !== 1) return;
  if (ZN.ph === 'on' && (ZN.me === 'alive' || specId) && t > zGroanT) { zGroanT = t + 2500 + Math.random() * 3000; const m = P.get(myId); if (m && [...P.values()].some(p => p.zb && Math.hypot(p.x - m.x, p.y - m.y) < 7)) FX.play('groan'); }

  if (!zDecals.length) return;
  const now0 = performance.now(); zDecals = zDecals.filter(d => now0 - d.t < 40000);
  for (const d of zDecals) {
    if (A && d.area !== A.id) continue;
    const px = d.x * TS + X, py = d.y * TS + Y + TS * .3, s = TS * (d.big ? 1.3 : 1);
    if (px < -s || py < -s || px > VW + s || py > VH + s || !zDecalImg.complete) continue;
    const age = (now0 - d.t) / 40000, grow = Math.min(1, (now0 - d.t) / 400);
    ctx.globalAlpha = Math.max(0, 1 - age * age) * .9;
    ctx.drawImage(zDecalImg, d.i * 96, 0, 96, 96, px - s / 2 * grow, py - s / 2 * .55 * grow, s * grow, s * .55 * grow);
    ctx.globalAlpha = 1;
  }
}
function drawZTint(t) {
  if (!(ZN.me === 'alive' || (ZN.ph === 'warn' && ZN.joined) || (ZN.ph === 'on' && specId))) return;
  const a = ZN.ph === 'on' ? .2 + Math.sin(t / 900) * .03 : .1 + Math.sin(t / 250) * .04;   // a sickly green air, still light enough to see where you run
  ctx.fillStyle = ZN.ph === 'on' ? `rgba(40,110,30,${a})` : `rgba(14,48,26,${a})`; ctx.fillRect(0, 0, VW, VH);
  const g = ctx.createRadialGradient(VW / 2, VH / 2, Math.min(VW, VH) * .32, VW / 2, VH / 2, Math.max(VW, VH) * .72);
  if (ZN.ph === 'warn') { g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(120,0,0,${.28 + Math.sin(t / 250) * .1})`); }
  else { g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.55, 'rgba(6,30,8,.35)'); g.addColorStop(1, 'rgba(0,6,0,.86)'); }   // dark edges: you only see what is close
  ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH);
}
const watchTxt = S => S.watch ? ` · 👁 มีคนดูอยู่ ${S.watch} คน${S.watchMe ? ` (ดูคุณ ${S.watchMe})` : ''}` : '';   // spectators of zombie / werewolf night
const zIcon = (i, sz) => `<i class="zic" style="width:${sz}px;height:${sz}px;background-size:${sz * 9}px ${sz}px;background-position:-${i * sz}px 0"></i>`;
let ZWIN = { ids: new Set(), until: 0 }, znListOpen = true;
function znList() {   // a small, tap-to-fold survivor list on the left edge: never in the way of running
  let el = $('#znList');
  if (ZN.ph !== 'on' || !ZN.names || (ZN.me === 'out' && !specId)) { if (el) el.remove(); return; }
  if (!el) { el = document.createElement('div'); el.id = 'znList'; document.body.appendChild(el); el.onclick = () => { znListOpen = !znListOpen; FX.play('click'); el.dataset.k = ''; znList(); }; }
  const ns = ZN.names, myName = me?.name, k = `${znListOpen}|${ZN.alive}|${ns.join(',')}`;
  if (el.dataset.k === k) return; el.dataset.k = k;
  const show = ns.slice(0, 8), more = ZN.alive - show.length;
  el.classList.toggle('shut', !znListOpen);
  el.innerHTML = `<b>🧍 ผู้รอด ${ZN.alive} ${znListOpen ? '▾' : '▸'}</b>` + (znListOpen ? show.map(n => `<span class="${n === myName ? 'me' : ''}">${esc(n)}</span>`).join('') + (more > 0 ? `<i>+อีก ${more} คน</i>` : '') : '');
}
function znWinner(m) {   // big floating winner announcement, no taps needed, fades on its own
  if (m.won) shareOffer({ k: 'zn' });
  ZWIN = { ids: new Set(m.ids || []), until: performance.now() + 180e3 };
  document.querySelectorAll('.znWin').forEach(e => e.remove());
  const d = document.createElement('div'); d.className = 'znWin';
  const ns = m.names || [], more = (m.n || 0) - ns.slice(0, 10).length;
  d.innerHTML = m.n ? `<div class="t">🏆 ผู้รอดชีวิตคืนนี้ 🏆</div><div class="n">${ns.slice(0, 10).map(n => `<span>${esc(n)}</span>`).join('')}${more > 0 ? `<span>+อีก ${more} คน</span>` : ''}</div>${m.won ? '<div class="y">คุณคือหนึ่งในผู้รอด! รางวัลอยู่ในกล่องจดหมาย ✉️</div>' : ''}`
    : `<div class="t">🌅 ฟ้าสางแล้ว</div><div class="y">คืนนี้ไม่มีใครรอดเลย... เดือนหน้าแก้มือนะ</div>`;
  document.body.appendChild(d); setTimeout(() => d.remove(), 8200);
}
