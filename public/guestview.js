'use strict';
/* 🌼 guests in the garden (28 Dec, user ask): townsfolk who came by while you were away stand in your yard beside the thing they like, with a present over their head, until you talk to them. Only the owner sees them.
   Who came and what they leave = the server (server/guests.js, town_guests.js); here: where they stand, the talk, the guest book, the line on "วันนี้".
   (part of game.js: the server puts this file back at its `//#part guestview.js` line) Look = public/css/guestview.css, test tools/visitview.test.js, design docs/design/garden_guests.md */
let GSV = null; const GVA = { act: [], key: '' };
const gstJoin = L => L.length < 2 ? L[0] || '' : L.slice(0, -1).join(' ') + ' และ' + L[L.length - 1], gstNames = () => gstJoin(GSV.L.map(g => g.n));
const gstYard = () => { const m = P.get(myId), A = m && areaOf(m.x, m.y); return A?.yard && A.house === me?.house ? A : null; };
// where a guest stands: next to the piece they like (never in it, never on closed ground nor in a zone not opened yet), else on the lawn inside the gate
function gstSpot(A, g, i, L) {
  const h = wd?.houses?.[A.house], free = (x, y) => yzOpen(A.house, yZone(x - yX(A), y - yY(A))) && !blockedAt(x, y) && !L.some(q => Math.hypot(q.x - x, q.y - y) < 1.4), T = [];
  if (g.p && h) for (const k of h[2]) if (fbase(k) === g.p) { const p = furnPos(h, k); if (p && p[0] === 9) { const x = yX(A) + p[1], y = yY(A) + p[2]; for (const [dx, dy] of [[0, .75], [1.5, .2], [-1.5, .2], [2.4, .2], [-2.4, .2], [0, 1.6]]) T.push([x + dx, y + dy]); } }
  const s = A.spawn || STN('ygate' + A.house); for (const [dx, dy] of [[-2.2, -2.5], [2.2, -2.5], [-3.4, -4], [3.4, -4], [0, -5], [-1, -3.4], [1, -3.4]]) T.push([s.x + dx, s.y + dy]);
  return T.find(p => free(p[0], p[1])) || [s.x + i - 1, s.y - 2];
}
function gstEnts(ents, vis) {
  const A = GSV?.L.length && gstYard(); if (!A) { GVA.act = []; GVA.key = ''; return; }
  const key = A.id + '|' + GSV.L.map(g => g.f).join(); if (GVA.key !== key) { const old = GVA.key ? GVA.act : [], L = []; GVA.key = key; for (const [i, g] of GSV.L.entries()) { const o = old.find(q => q.f === g.f), [x, y] = o ? [o.x, o.y] : gstSpot(A, g, i, L); L.push({ ...g, say: g.x, id: 'gst:' + g.f, x, y }); } GVA.act = L; }   // (one leaves: the others stay where they are)
  const m = P.get(myId);
  for (const a of GVA.act) {
    if (!vis(a.x, a.y, 3)) continue; const near = m && Math.hypot(m.x - a.x, m.y - a.y) < 3, p = a.fig ||= { id: a.id, npc: 1, dz: [], ox: 0, oy: 0, bubble: '', bt: 0 };
    Object.assign(p, { name: a.n, g: a.g, lk: a.lk, of: a.of, rx: a.x, ry: a.y, x: a.x, y: a.y, f: near ? Math.round((Math.atan2(m.y - a.y, m.x - a.x) + Math.PI) / (Math.PI / 4)) % 8 : 6 });
    ents.push([a.y + .3, 4, p], [a.y + .31, 41, { draw(X, Y, t) { spr('i_gift2', a.x, a.y - 2.15 + Math.sin((t || performance.now()) / 420 + a.x) * .07, X, Y, .8); } }]);
  }
}
function gstNear(m, bd) { let q = null, d0 = Math.min(bd, 1.8); for (const a of GVA.act) { const d = Math.hypot(a.x - m.x, a.y - m.y); if (d < d0) { d0 = d; q = a; } } return q && { d: d0, b: { id: q.id, type: 'guest', f: q.f, icon: '💬', label: `คุยกับ${q.n}`, x: q.x, y: q.y, r: 1.8 } }; }
function gstTap(wx, wy) {
  const q = GVA.act.find(a => Math.abs(a.x - wx) < .75 && wy < a.y + .3 && wy > a.y - 2.4), m = P.get(myId); if (!q || !m) return false; FX.play('click');
  if (Math.hypot(q.x - m.x, q.y - m.y) > 2.6) { autoNav = false; walkTo(q.x, q.y + .9); return true; } gstTalk(q.f); return true;
}
const gstFig = id => GVA.act.find(a => a.id === id)?.fig || null;   // the talk window's picture
function gstTalk(f) {
  const a = GVA.act.find(q => q.f === f); if (!a) return;
  dialog({ name: a.n, face: fmFace(f), npc: a.id, lines: [a.say], choices: [{ label: 'ขอบคุณที่แวะมานะ', cls: 'big primary', fn: () => { dialogClose(); send({ t: 'gst', op: 'talk', f }); FX.play('affection'); FX.burst(a.x, a.y - 1, '#ffd98a', 12); } }, { label: 'ดูสมุดแขก', fn: () => { dialogClose(); openPanel({ kind: 'guests' }); } }] });
}
function gstNew(m) { const was = JSON.stringify([GSV?.L, GSV?.c]); GSV = m; if (was !== JSON.stringify([m.L, m.c]) && ['guests', 'quests', 'myhome'].includes(panel?.kind)) refreshPanel(true); }
// ---- "วันนี้": who is waiting · my home: the way to the guest book
const gstFc = (f, on = 1) => `<img class="gstF${on ? '' : ' no'}" src="assets/folk/${f}_h.webp?v=${FK_V}" alt="">`;
const gstTop = () => GSV?.L.length ? `<div class="bkT gstT"><span class="gstS">${GSV.L.map(g => gstFc(g.f)).join('')}</span><span><small>แวะมาตอนคุณไม่อยู่</small><b>${esc(gstNames())} รออยู่ที่สวน</b></span><div class="fkBt">${gstYard() ? '' : B('กลับบ้าน', { fn: 'gstGo' }, 'primary')}</div></div>` : '';
const gstRow = () => me.hown ? fkRow(gstFc(GSV?.L[0]?.f || 'nuan'), 'แขกที่มาสวน', GSV?.L.length ? `${esc(gstNames())} รออยู่ในสวน` : `มาแล้ว ${Object.keys(GSV?.c || {}).length}/${Object.keys(G.guests.f).length} คน`, { fn: 'open', kind: 'guests' }) : '';
// ---- the guest book
function guestsPanel() {
  if (!panel.gst) { panel.gst = 1; send({ t: 'gst' }); } const c = GSV?.c || {}, F = Object.entries(G.guests.f), n = F.filter(([f]) => c[f]).length;
  return `<h2>สมุดแขก</h2><div class="fk gst">${fkName('สมุดแขก')}${gstTop()}<p class="gstN">ออกจากเกมไปสัก ${G.guests.away} ชั่วโมง กลับมาอาจมีคนแวะมาที่สวน วางของที่เขาชอบไว้ เขาจะมาบ่อยขึ้น และฝากของให้มากขึ้น</p>
    <div class="gstL">${F.map(([f, x]) => { const k = c[f] || 0, wait = GSV?.L.some(g => g.f === f); return `<div class="${k || wait ? '' : 'no'}">${gstFc(f, k || wait)}<span><b>${esc(x.n)}</b><small>ชอบ${x.l}</small><em>${wait ? 'รออยู่ในสวนตอนนี้' : k ? `มาแล้ว ${k} ครั้ง` : 'ยังไม่เคยมา'}</em><i class="gstP">${Array.from({ length: G.guests.keep }, (_, i) => `<s class="${i < k ? 'on' : ''}"></s>`).join('')}<img src="assets/nb/gift.webp?v=d1" class="${k >= G.guests.keep ? 'on' : ''}" alt=""></i></span></div>`; }).join('')}</div>
    <p class="gstN">มาครบ ${G.guests.keep} ครั้ง ฝากของแต่งสวนไว้ให้ 1 ชิ้น · ${GSV?.all ? 'แขกมาครบทุกคนแล้ว' : `ครบทุกคนรับ ${fkGem(G.guests.gems)} (${n}/${F.length})`}</p></div>`;
}
FN.gstGo = () => { closePanel(); goHome(); };
