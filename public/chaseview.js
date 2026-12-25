'use strict';
/* 🏃 running quests seen in town: the thief and runaway animals with their breath over their heads, the shy lost dog and its trust, the stars on the way of a long walk. Rules: server/chase.js.
   (part of game.js: the server puts this file back at its `//#part chaseview.js` line) */
const CHS = { b: null, mt: 0 };   // b = the last word from the server about the thief / the dog
function chaseMsg(m) {
  CHS.b = m; const q = me?.dogq; if (!q) return; q.x = m.x; q.y = m.y;
  if (m.ev === 'slip') chaseSay(m.x, m.y, 'สะบัดหลุด! อีกครั้งเดียว', '#ffd873');
  if (m.ev === 'shy') chaseSay(m.x, m.y, 'ตกใจ! ลองยืนนิ่งๆ', '#ffd873');
}
function chaseSay(x, y, s, col) { FX.float(x, y + 1.2, s, col, .4); FX.burst(x, y - .3, '#e9dcc0', 10); FX.play('notice'); if (navigator.vibrate) navigator.vibrate(40); }
function starGot(m) { FX.burst(m.x, m.y - .3, '#ffd34d', 12); FX.float(m.x, m.y - 1, m.full ? 'โบนัสเต็มแล้ว' : `ค่าแรง +${m.p}%`, '#ffe28a', .4); FX.play('coin'); }
// warmer, colder: how near the lost dog is, for the chip
function dogWarm(q) { const m = P.get(myId), d = m ? Math.hypot(m.rx - q.x, m.ry - q.y) : 99; return areaOf(m?.x, m?.y)?.id !== 'town' ? '' : d < 6 ? 'ยืนนิ่งๆ' : d < 16 ? 'ได้ยินเสียงเห่า' : d < 32 ? 'ใกล้แล้ว' : 'ยังไกล'; }
// e = { k: 'breath', x, y, st, ti } a bar over somebody who runs · { k: 'trust', x, y, tr } three paws that fill up · { k: 'star', x, y }
function drawChase(e, X, Y, t) {
  const px = e.x * TS + X, py = e.y * TS + Y;
  if (e.k === 'star') {
    const b = Math.sin(t / 260 + e.x * 2) * TS * .06, r = TS * .27, w = Math.abs(Math.cos(t / 520 + e.y)) * .55 + .45, cy = py - TS * .28 + b;
    ctx.fillStyle = 'rgba(40,25,10,.25)'; ctx.beginPath(); ctx.ellipse(px, py + TS * .16, TS * .2, TS * .07, 0, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,221,110,.28)'; ctx.beginPath(); ctx.arc(px, cy, r * 1.55, 0, 7); ctx.fill();
    ctx.translate(px, cy); ctx.scale(w, 1); ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .5 : r; ctx.lineTo(Math.cos(a) * q, Math.sin(a) * q); } ctx.closePath();
    ctx.lineJoin = 'round'; ctx.lineWidth = TS * .09; ctx.strokeStyle = '#7a4308'; ctx.stroke(); ctx.fillStyle = '#ffcb3a'; ctx.fill(); ctx.fillStyle = '#fff3b8'; ctx.beginPath(); ctx.arc(-r * .22, -r * .28, r * .17, 0, 7); ctx.fill(); return;
  }
  const w = TS * 1.05, h = TS * .15, x = px - w / 2, y = py - TS * (e.up || 1.2);
  if (e.k === 'breath') {
    ctx.fillStyle = '#2b1a10'; ctx.beginPath(); ctx.roundRect(x - 2, y - 2, w + 4, h + 4, h); ctx.fill();
    if (e.st > .03) { ctx.fillStyle = e.ti ? '#e0533a' : '#6cc04a'; ctx.beginPath(); ctx.roundRect(x, y, Math.max(h, w * e.st), h, h / 2); ctx.fill(); }
    if (e.ti) chaseTxt('หอบแล้ว รีบเข้าไป!', px, y - TS * .24, '#ffd873'); return;
  }
  for (let i = 0; i < 3; i++) {   // paws
    const cx = px + (i - 1) * TS * .4, f = Math.max(0, Math.min(1, e.tr * 3 - i)), r = TS * .11;
    for (const [c, k] of [['#2b1a10', 1.45], [f >= 1 ? '#ff9fb0' : f > 0 ? '#ffd9c0' : '#8b7a68', 1]]) { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(cx, y + r * .5, r * .95 * k, r * .75 * k, 0, 0, 7); ctx.fill(); for (const [dx, dy] of [[-1, -.5], [-.35, -1.1], [.35, -1.1], [1, -.5]]) { ctx.beginPath(); ctx.arc(cx + dx * r, y + r * .3 + dy * r, r * .36 * (k > 1 ? 1.9 : 1), 0, 7); ctx.fill(); } }
  }
  chaseTxt(e.tr >= 1 ? 'มาแล้ว!' : e.tr > 0 ? 'นิ่งไว้ มันกำลังมา' : 'ยืนนิ่งๆ ให้มันเข้ามาหา', px, y - TS * .36, '#fff');
}
function chaseTxt(s, x, y, col) { ctx.font = `700 ${Math.round(TS * .29)}px 'Kodchasan',sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.lineWidth = TS * .09; ctx.strokeStyle = '#2b1a10'; ctx.fillStyle = col; ctx.strokeText(s, x, y); ctx.fillText(s, x, y); }
// what stands in the world for all this
function chaseEnts(ents, vis) {
  const m = P.get(myId), q = me?.dogq, b = CHS.b; if (!m || areaOf(m.x, m.y)?.id !== 'town') return; const add = e => ents.push([1e8 + e.y, 7, { ...e, chs: 1 }]);
  if (q && b && Math.hypot(b.x - q.x, b.y - q.y) < 1) {
    if (q.kind === 'thief' && thiefQ && Math.hypot(m.rx - q.x, m.ry - q.y) < 9) add({ k: 'breath', x: thiefQ.rx, y: thiefQ.ry, st: b.st, ti: b.ti, up: 2.2 });
    if (q.kind !== 'thief' && lostQ && Math.hypot(m.rx - q.x, m.ry - q.y) < 6) add({ k: 'trust', x: lostQ.x, y: lostQ.y, tr: b.tr, up: 1.15 });
  }
  for (const s of me?.docjob?.co || []) if (!s[2] && vis(s[0], s[1], 2)) ents.push([s[1] + .2, 7, { k: 'star', x: s[0], y: s[1], chs: 1 }]);   // 📄 on the way of an envelope too
  const c = me?.mis?.cur; if (!c || c.area && c.area !== 'town') return;
  if (c.k === 'chase' && misLive?.k === 'chase' && misLive.st !== undefined && Math.hypot(m.rx - misLive.cx, m.ry - misLive.cy) < 8) { const a = Object.values(misAnim)[0]; if (a) add({ k: 'breath', x: a.x, y: a.y, st: misLive.st, ti: misLive.ti, up: 1.15 }); }
  for (const s of c.co || []) if (!s[2] && vis(s[0], s[1], 2)) ents.push([s[1] + .2, 7, { k: 'star', x: s[0], y: s[1], chs: 1 }]);
}
