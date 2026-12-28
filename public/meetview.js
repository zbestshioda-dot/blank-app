'use strict';
/* 📅 "พรุ่งนี้มีนัด" (29 Dec, user ask): a townsperson asks you along for tomorrow, stands at the place until you come, you do one thing together, then somebody else asks.
   Rules and words = the server (server/meet.js, town_meet.js); here: whoever waits for you in town (also the envelope of แผนซ้อนแผน, plotview.js), the question, the card on "วันนี้".
   (part of game.js: the server puts this file back at its `//#part meetview.js` line) Only you see them. Test tools/meetview.test.js, design docs/design/meet.md */
let MTV = null; const WT = { act: [], bye: null, im: null };
const mtNow = () => Date.now() + clockOff, mtDue = () => MTV?.cur && mtNow() >= MTV.cur.on ? MTV.cur : null;
// ---- somebody or something that waits for you at a place: beside it, on free ground
const wtSpot = at => [[-1.7, .4], [1.7, .4], [-1.7, -.3], [1.7, -.3], [-.8, -.5], [.8, -.5], [0, 1.2], [-2.6, .4], [2.6, .4], [0, -1.2], [0, 0]].map(([x, y]) => [at.x + x, at.y + y]).find(([x, y]) => !blockedAt(x, y)) || [at.x, at.y];
function wtNew() {
  const L = [], add = (k, id, at, o) => { const w = WT.act.find(q => q.k === k && q.id === id), [x, y] = w ? [w.x, w.y] : wtSpot(at); L.push({ fig: w?.fig, ...o, k, id, at, x, y }); }, c = mtDue(), p = plAt(); if (!G || !P.get(myId)) return;
  if (c) add('meet', c.f, c.at, c); if (p) add('plot', p.x + ',' + p.y, p, { n: '' }); WT.act = L;
}
function wtEnts(ents, vis) {
  const m = P.get(myId), A = m && areaOf(m.x, m.y)?.id; if (!m) return; if (WT.bye && !(WT.bye.at.area === A && vis(WT.bye.x, WT.bye.y, 2))) WT.bye = null;   // (after it is done they stay until you walk away)
  for (const a of WT.bye ? [...WT.act, WT.bye] : WT.act) {
    if (a.at.area !== A || !vis(a.x, a.y, 3)) continue;
    if (a.k === 'plot') { ents.push([a.y + .3, 41, { draw: (X, Y, t) => wtMail(a, X, Y, t) }]); continue; }
    const near = Math.hypot(m.x - a.x, m.y - a.y) < 4, p = a.fig ||= { id: 'wt:' + a.id, npc: 1, dz: [], ox: 0, oy: 0, bubble: '', bt: 0 };
    Object.assign(p, { name: a.n, g: a.g, lk: a.lk, of: a.of, rx: a.x, ry: a.y, x: a.x, y: a.y, f: near ? Math.round((Math.atan2(m.y - a.y, m.x - a.x) + Math.PI) / (Math.PI / 4)) % 8 : 6 });
    if (a !== WT.bye && !a.st && !near) Object.assign(p, { bubble: 'ทางนี้!', bt: performance.now() + 500 }); ents.push([a.y + .3, 4, p]);
  }
}
function wtMail(a, X, Y, t) {
  const im = WT.im ||= Object.assign(new Image(), { src: 'assets/hud/mail.webp?v=d1' }), x = a.x * TS + X, y = a.y * TS + Y, w = TS * .95; softShadow(x, y, w * .4, TS * .13, .3); if (!im.complete || !im.naturalWidth) return;
  ctx.drawImage(im, Math.round(x - w / 2), Math.round(y - w * 1.25 + Math.sin((t || performance.now()) / 420) * TS * .07), Math.round(w), Math.round(w));
}
const wtOn = a => !(a.k === 'meet' && a.st);   // (met already: the big button is free for what the two of you came for)
function wtNear(m, bd) { let q = null, d0 = Math.min(bd + .5, 1.9); const A = areaOf(m.x, m.y)?.id; for (const a of WT.act) { const d = Math.hypot(a.x - m.x, a.y - m.y); if (a.at.area === A && wtOn(a) && d < d0) { d0 = d; q = a; } } return q && { d: Math.min(d0, bd), b: { id: 'wt:' + q.k, type: 'wait', k: q.k, icon: '💬', label: q.k === 'plot' ? 'ดูแผนซ้อนแผน' : `คุยกับ${q.n}`, x: q.x, y: q.y, r: 1.9 } }; }
function wtTap(wx, wy) {
  const m = P.get(myId), A = m && areaOf(m.x, m.y)?.id, q = A && WT.act.find(a => a.at.area === A && Math.abs(a.x - wx) < .75 && wy < a.y + .3 && wy > a.y - (a.k === 'plot' ? 1.3 : 2.2)); if (!q) return false; FX.play('click');
  if (Math.hypot(q.x - m.x, q.y - m.y) > 2.6) { autoNav = false; walkTo(q.x, q.y + .9); return true; } wtGo(q.k); return true;
}
const wtGo = k => k === 'plot' ? send({ t: 'plot', op: 'go' }) : mtDue()?.st ? toast(MTV.cur.do, '📅') : send({ t: 'meet', op: 'at' });
// walk there: to the one who waits, not to the door beside them
function wtWalk(k) { closePanel(); wtNew(); const a = WT.act.find(q => q.k === k); if (a) setGuide({ x: a.x + (a.x > a.at.x ? -1 : 1), y: a.y + .3, area: a.at.area, label: a.at.label }, false, true); }
// ---- what the server says
function mtNew(m) {
  const was = JSON.stringify([MTV?.cur, MTV?.nx, MTV?.no]), old = WT.act.find(a => a.k === 'meet'); if (m.done && old) WT.bye = { ...old, st: 1 }; MTV = m; wtNew();
  if (m.pop && m.nx) mtAsk(m.nx, ''); if (m.done) mtDone(m); if (was !== JSON.stringify([m.cur, m.nx, m.no]) && panel?.kind === 'quests') refreshPanel(true);
}
const mtPic = f => `<img class="mtF" src="assets/folk/${f}_h.webp?v=${FK_V}" alt="">`, mtYes = f => () => { FX.play('affection'); send({ t: 'meet', op: 'yes', f }); };
function mtAsk(q, top) { popup(`${top}<div class="mtQ">${mtPic(q.f)}<span><b>${esc(q.n)}</b>${esc(q.ask)}</span></div>`, [['ตกลง พรุ่งนี้เจอกัน', 'primary', mtYes(q.f)], ['ไว้ก่อน', '', () => send({ t: 'meet', op: 'no' })]], 45000, 'soft'); }
function mtDone(m) {
  const d = m.done, got = `<div class="mtQ">${mtPic(d.f)}<span><b>${esc(d.n)}</b>${esc(d.x)}</span></div><div class="mtG">${fkCoin(d.lc)}${d.gems ? fkGem(d.gems) : ''}<span>${esc(G.items[d.it]?.name || '')} 1</span><span>สนิทกันขึ้น +${d.p}</span></div>`; FX.play('progress');
  if (m.nx) return mtAsk(m.nx, got); popup(got, [['ไว้เจอกันอีกนะ', 'primary', () => { }]], 30000, 'soft');
}
// the talk is over: now the thing itself
const mtAfter = () => { const c = mtDue(); if (c) toast(c.do, '📅'); };
// ---- "วันนี้"
function mtCard() {   // takes the place of the card of the townsfolk on the day of the appointment
  const c = mtDue(); if (!c) return null;
  return { k: 'meet', tag: 'วันนี้มีนัด', pic: mtPic(c.f), t: `${esc(c.n)}รออยู่`, p: esc(c.st ? c.do : `นัด${c.w}กันที่${c.pl} มาเมื่อไรก็ได้`), b: B('พาไปเลย', { fn: 'mtGo' }, 'primary') + B('ชาวเมือง', { fn: 'openFolks' }, 'flat') };
}
function mtRow() {   // nothing arranged: who would like to
  const q = MTV?.nx; if (!q || MTV.no || obOn() || newDay()) return '';
  return `<div class="bkT gstT">${mtPic(q.f)}<span><small>${esc(q.n)}ชวนไปพรุ่งนี้ · มาแล้ว ${MTV.k % MTV.of}/${MTV.of} นัด ${fkGem(MTV.gems)}</small><b>${esc(q.ask)}</b></span><div class="fkBt">${B('นัดเลย', { fn: 'mtTake', f: q.f }, 'primary')}</div></div>`;
}
Object.assign(FN, { mtGo() { wtWalk('meet'); }, mtTake(m) { mtYes(m.f)(); } });
setInterval(() => { if (me && (WT.act.length !== (mtDue() ? 1 : 0) + (plAt() ? 1 : 0))) wtNew(); }, 5000);   // midnight passes while you play
