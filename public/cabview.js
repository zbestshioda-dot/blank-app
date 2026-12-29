'use strict';
/* 🕹️ the arcade machine of the town (29 Dec, second story of the week): the game of this week, the board and PLAYER 0 inside the window of the story, and the machine itself in front of the game centre.
   (part of game.js: the server puts this file back at its `//#part cabview.js` line) Rules = server/cab.js, town_cab.js · the games = cabgames.js · look = css/cabview.css · called by weekview.js */
let CABV = null;   // { g, p0, top: [[name, score]], me, rank, beat, last, end }
const CAB_G = { tower: 'ต่อตึกเสียดฟ้า', bus: 'รถเมล์สาย 99' };
function cabNew(m) { CABV = m; if (panel?.kind === 'week') refreshPanel(true); }
const cabPic = k => `<i class="tgmPw ${k}"></i>`;
function cabHtml(S, near) {
  const V = CABV; if (!V) return ''; const other = Object.keys(CAB_G).find(k => k !== V.g), days = Math.max(1, Math.ceil((V.end - wkNow()) / 864e5)), p = G.cab.price;
  // PLAYER 0 stands in the list where her score belongs
  const L = V.top.map(([n, s], i) => ({ n, s, me: V.rank === i + 1 })); const at = L.findIndex(x => x.s <= V.p0); L.splice(at < 0 ? L.length : at, 0, { n: 'PLAYER 0', s: V.p0, z: 1 });
  return `<div class="tgmTw">${cabPic(V.g)}<div><small>เกมของสัปดาห์นี้</small><b>${CAB_G[V.g]}</b><p>${V.me ? `คะแนนของคุณ ${V.me}${V.rank ? ` · อันดับ ${V.rank}` : ''}` : `ชนะ PLAYER 0 ได้ ${fkGem(G.cab.beat)}`}</p></div><div class="fkBt">${near ? B(`เล่น ${fkCoin(p)}`, { t: 'cab', op: 'start' }, 'primary', me.money < p) : B('พาไปที่ตู้', { fn: 'guide', key: S.st }, 'primary')}</div></div>
    <div class="fkHd"><b>กระดานคะแนน</b><small>อีก ${days} วันเปลี่ยนเป็น${CAB_G[other]}</small></div><ol class="tgmLw" data-raw>${L.map((x, i) => `<li class="${x.z ? 'z' : x.me ? 'me' : ''}"><i>${x.z ? '0' : i + 1 - (L.findIndex(q => q.z) < i ? 1 : 0)}</i><b>${esc(x.n)}</b><s>${x.s}</s></li>`).join('')}</ol>
    <p class="wkN">วันจันทร์ 3 อันดับแรกได้ ${G.cab.prize.map(n => fkGem(n)).join(' ')} และได้ตั๋วทุกครั้งที่เล่น เอาไปแลกตุ๊กตาในเกมเซ็นเตอร์${V.last ? ` · แชมป์ล่าสุด <span data-raw>${esc(V.last.n)}</span> ${V.last.sc}` : ''}</p>`;
}
// the machine on the map: dark among crates while it is mended, its screen alive once it works
function cabDraw(s, y, v, X, Y, t) {
  const sc = 1.28; if (!spr('xg_sarc', s.x, y, X, Y, sc)) return;
  const k = sc * TS / 48, sx = s.x * TS + X - 17.5 * k, sy = y * TS + Y - 69.5 * k, w = 35 * k, h = 21.5 * k, on = !!v.open;
  ctx.fillStyle = '#0c1130'; ctx.fillRect(sx, sy, w, h);
  if (!on) { if (Math.floor(t / 700) % 3) { ctx.font = `700 ${Math.round(9 * k)}px monospace`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#ff5a4a'; ctx.fillText('P0', sx + w / 2, sy + h / 2); } spr('crate', s.x - 1.35, y + .25, X, Y); if (v.pct < 70) spr('firewood', s.x + 1.35, y + .3, X, Y); return; }
  if (CABV?.g === 'bus') { const n = Math.floor(t / 180) % 14; for (let i = 0; i < 5; i++) { const q = (n - i + 14) % 14; ctx.fillStyle = i ? '#f3b532' : '#ffe27a'; ctx.fillRect(sx + (q % 7) * w / 7 + 1, sy + (q > 6 ? .55 : .2) * h, w / 7 - 2, h * .22); } }
  else { const n = Math.floor(t / 420) % 7; for (let i = 0; i <= n && i < 6; i++) { ctx.fillStyle = TGM_C[i]; ctx.fillRect(sx + w * (.28 + (i % 2) * .05), sy + h - (i + 1) * h / 6.5, w * .4, h / 7.5); } }
}
function cabGlow(s, X, Y, t) { const px = s.x * TS + X, py = (s.y - 1.9) * TS + Y; if (px < -200 || py < -200 || px > VW + 200 || py > VH + 200) return; ctx.save(); ctx.globalCompositeOperation = 'lighter'; glowAt(glowImg('110,190,255', TS * 2.6), px, py, .42 + Math.sin(t / 500) * .05); ctx.restore(); }
