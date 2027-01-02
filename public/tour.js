'use strict';
/* 📔 The town book (24 Dec, user ask: how do players find out what there is?): everything the town has on one page of a stamp album.
   Tried it = its stamp is stuck in, with a red postmark; not yet = the empty frame with a faint print. A full row = gems. Tap one = what it is, what it costs, "take me there".
   + 💡 one line at the right moment, once a day (server/tour.js tells when; it waits here for a calm second, see tbTick).
   (part of game.js: the server puts this file back at its `//#part tour.js` line, inside game.js's wrapper) Look = public/css/tour.css
   me.tour = { s: { key: day of the stamp, 0 = before the book }, r: rows paid (6 = whole book), off, op } · G.tour = { rows, pay, all, st } · pictures: tools/cut_tour.py */
const TB_V = 1, TBH = { q: null, t: 0, el: null };
const tbKeys = () => G.tour.rows.flatMap(r => r[1]), tbHas = k => me.tour?.s?.[k] !== undefined;
const tbFull = i => i === 6 ? tbKeys().every(tbHas) : G.tour.rows[i][1].every(tbHas), tbOwed = () => !G?.tour || !me?.tour ? [] : [0, 1, 2, 3, 4, 5, 6].filter(i => !me.tour.r.includes(i) && tbFull(i));   // rows waiting to be paid
const tbNew = () => !!me?.tour && (!me.tour.op || tbOwed().length > 0);   // 🔴 on the phone: never opened, or gems waiting
const tbPic = (k, on = 1) => { const i = tbKeys().indexOf(k); return `<i class="tbI" style="background:url(assets/tour${on ? '' : '_n'}.webp?v=${TB_V}) ${i % 6 * 20}% ${Math.floor(i / 6) * 100 / 3}%/600% 400% no-repeat"></i>`; };
const tbDay = d => { const t = new Date(d * 864e5); return `${t.getUTCDate()} ${calMs(t.getUTCMonth())}`; };
const tbMark = d => { const [n, mo] = d ? tbDay(d).split(' ') : []; return `<svg class="tbM" viewBox="0 0 64 64" aria-hidden="true"><g fill="none" stroke="#c22d24"><circle cx="32" cy="32" r="28.5" stroke-width="3.4"/><circle cx="32" cy="32" r="22" stroke-width="1.6"/>${d ? '' : '<path d="M22 33l7 7 14-16" stroke-width="5.4" stroke-linecap="round" stroke-linejoin="round"/>'}</g>${d ? `<text x="32" y="34" text-anchor="middle" fill="#c22d24">${n}</text><text x="32" y="46" text-anchor="middle" fill="#c22d24" class="m">${mo}</text>` : ''}</svg>`; };
// what to try next: the row nearest to full first, then something you can pay for now
function tbNext() {
  const can = k => (me.money || 0) >= G.tour.st[k].min;
  return G.tour.rows.map(([, L]) => L.filter(k => !tbHas(k))).filter(L => L.length).sort((a, b) => a.length - b.length || can(b[0]) - can(a[0])).map(L => L.find(can)).find(Boolean) || tbKeys().find(k => !tbHas(k));
}
function tourPanel() {
  const box = h => `<h2>สมุดเที่ยวเมือง</h2><div class="fk tb">${bsBack('สมุดเที่ยวเมือง') || fkName('สมุดเที่ยวเมือง')}${h}</div>`, T = me.tour; if (!T || !G.tour) return box('<p class="fkNo">สมัครเล่นก่อน แล้วสมุดจะเป็นของคุณ</p>');
  if (!T.op) { T.op = 1; send({ t: 'tour', op: 'open' }); }
  const { rows, st, pay, all } = G.tour, n = tbKeys().filter(tbHas).length, nx = tbNext(), won = i => T.r.includes(i), prize = (i, g) => won(i) ? '<em class="tbOk">รับแล้ว</em>' : tbFull(i) ? `<button class="tbGet" data-m="${svJ({ t: 'tour', op: 'claim', i })}">รับ ${fkGem(g)}</button>` : `<em class="tbPr">ครบได้ ${fkGem(g)}</em>`;
  return box(`<div class="tbH"><div><b>${n === 24 ? 'ลองครบทุกอย่างในเมืองแล้ว' : `ลองแล้ว ${n} จาก 24 อย่าง`}</b><span class="fkBar"><s style="width:${n / 24 * 100}%"></s></span></div>${prize(6, all)}</div>
    ${nx ? `<div class="tbN"><button class="tbNp" data-m="${svJ({ fn: 'fkPop', k: 'tour', id: nx })}" aria-label="${esc(st[nx].t)}">${tbPic(nx)}</button><div><small>ลองอันนี้ต่อไหม</small><b>${esc(st[nx].t)}</b><p>${esc(st[nx].h)}</p><div class="fkBt">${B('พาไป', { fn: 'tbGo', k: nx }, 'primary')}</div></div></div>` : ''}
    <div class="tbR">${rows.map(([t, L], i) => `<section class="${won(i) || tbFull(i) ? 'ok' : ''}"><div class="fkHd"><b>${esc(t)}</b><small>${L.filter(tbHas).length}/4</small>${prize(i, pay)}</div><div class="tbG">${L.map((k, j) => { const on = tbHas(k); return `<button class="${on ? 'on' : ''}" style="--r:${[-1.6, 1.1, -.7, 1.8][(i + j) % 4]}deg" data-m="${svJ({ fn: 'fkPop', k: 'tour', id: k })}">${tbPic(k, on)}<b>${esc(st[k].t)}</b>${on ? tbMark(T.s[k]) : ''}</button>`; }).join('')}</div></section>`).join('')}</div>
    <div class="tbS">${fkSw('คำใบ้วันละเรื่อง', 'บอกของที่เล่นต่อกันได้ วันละ 1 บรรทัด', !T.off, { fn: 'tbOff' })}</div>`);
}
FKPOP.tour = q => { const s = G.tour?.st[q.id]; if (!s) return ''; const on = tbHas(q.id), d = me.tour.s[q.id], poor = (me.money || 0) < s.min;
  return `<div class="tbB${on ? ' on' : ''}">${tbPic(q.id)}${on ? tbMark(d) : ''}</div><h3 class="ggPh">${esc(s.t)}</h3><p class="mdX">${esc(s.h)}</p><p class="tbQ">${s.c ? `<span>${esc(s.c)}</span>` : '<span>ไม่เสียเงิน</span>'}${on ? `<span class="ok">${d ? `ลองครั้งแรก ${tbDay(d)}` : 'ลองแล้ว'}</span>` : poor ? '<span class="no">เงินยังไม่พอ</span>' : ''}</p>
    <div class="fkBt">${B('พาไป', { fn: 'tbGo', k: q.id }, 'primary')}</div>`; };
// 🧭 take me there: walk to the place, or open what it needs
function tbWalk(k) {
  const go = g => { if (!g) return; setGuide(g, false, true); if (guide?.here) ngBlink(); }, noHome = me.house < 0;   // (standing there already: the big button is next)
  switch (k) {
    case 'fish': return go(['pier_l1', 'nbwater'].map(ngSpot).filter(Boolean).sort((a, b) => ngFar(a) - ngFar(b))[0]);
    case 'job': return me.career === 'none' ? jobPick() : go(ngSpot(ngBoss() || workTarget(me.career)));
    case 'home': return noHome || inMyHome() ? openPanel({ kind: 'homedeco' }) : go(ngSpot('door_house' + me.house));
    case 'veg': return noHome ? openPanel({ kind: 'homedeco' }) : go(inMyHome() ? ngBed() : ngSpot('door_house' + me.house));
    case 'gift': return FN.openFolks();
    case 'friend': return openPanel({ kind: 'friends' });
    case 'story': return msGo();
    case 'gang': return FN.openGang();
  }
  go(ngSpot(G.tour.st[k].at));
}
// 🧭 one short word for a place or a window, for today's card and for the "ลองเลย" of the update list (NEWS go): 't:claw' a stamp of the book · 's:workshop' a building or spot · 'p:x,y' a place in town · 'w:guests', 'w:phone:fish' a window
function goTo(g) {
  const [k, v, w] = String(g).split(':'); if (panel) closePanel();
  if (k === 't') return FN.tbGo({ k: v });
  if (k === 'w' && v === 'tpass') return FN.openPass();   // (the pass asks the server first)
  if (k === 'w' && v === 'gacha') return FN.gacha({ gk: 'w' });   // (so does the machine; the plain wheel first)
  if (k === 'w' && v === 'spon') return FN.openSpon(); if (k === 'w' && v === 'eggbook') return FN.openEggBook(); if (k === 'w' && v === 'cal') return FN.openCal();   // (and these three)
  if (k === 'w') return openPanel({ kind: v, ...(w && { tab: w }) });
  const [x, y] = v.split(',').map(Number), t = k === 'p' ? { x, y, area: 'town', label: 'ตรงนี้' } : ngSpot(v); if (!t) return; setGuide(t, false, true); if (guide?.here) ngBlink();
}
Object.assign(FN, {
  goTo(m) { if (m.n) send({ t: 'td', k: 'news' }); goTo(m.g); },
  openTour() { openPanel({ kind: 'tour' }); },
  tbGo(m) { if (!G.tour?.st[m.k]) return; send({ t: 'tour', op: 'go', k: m.k, ...(m.h ? { h: 1 } : {}) }); if (panel) closePanel(); tbWalk(m.k); },
  tbOff() { if (!me.tour) return; me.tour.off = me.tour.off ? 0 : 1; send({ t: 'tour', op: 'off', on: me.tour.off ? 0 : 1 }); refreshPanel(true); },
});
// ------------------------------------------------------------------ 💡 the line at the right moment, and what the server says
function tbMsg(m) {
  if (!me || !G?.tour) return;
  if (m.paid) { FX.play('legend'); const s = P.get(myId); if (s) FX.burst(s.x, s.y - .8, '#8fd3ff', 18); return; }
  if (m.hint) { TBH.q = m.hint; TBH.t = performance.now(); return; }
  if (m.got) {   // (the state with the stamps can come a moment later: counted from both)
    const had = new Set([...Object.keys(me.tour?.s || {}), ...m.got]);
    const say = t => gainText(t, '📚'), full = G.tour.rows.filter(([, L]) => L.some(k => m.got.includes(k)) && L.every(k => had.has(k)));
    for (const [name] of full) say(`ครบแถว ${tr(name)} แล้ว รับเพชรได้ในสมุดเที่ยวเมือง`);
    if (m.got.length > 1) say(`ได้ตรา ${m.got.length} ดวง ในสมุดเที่ยวเมือง ${had.size}/24`); else if (!full.length) say(`ได้ตรา ${tr(G.tour.st[m.got[0]].t)} ในสมุดเที่ยวเมือง ${had.size}/24`);
  }
}
// shown once you stand still with nothing open, two minutes late at most; ✕ or 9 s and it is gone for today
function tbTick() {
  if (!TBH.q) return; const t = performance.now(), [k, text] = TBH.q;
  if (t - TBH.t > 12e4 || !me?.tour || me.tour.off || tbHas(k)) { TBH.q = null; return; }
  if (t - TBH.t < 2500 || ngBusy() || $('#notices').firstChild || GF.on.length || GF.q.length) return;
  TBH.q = null; const d = document.createElement('div'); d.className = 'tbHint'; d.setAttribute('role', 'status');
  d.innerHTML = `${tbPic(k)}<span>${esc(text)}</span><button type="button" class="tbHg">พาไป</button><button type="button" class="tbHx" aria-label="ปิด"></button>`;
  d.querySelector('.tbHg').onclick = e => { e.stopPropagation(); stgEnd(); FX.play('click'); FN.tbGo({ k, h: 1 }); }; d.querySelector('.tbHx').onclick = e => { e.stopPropagation(); stgEnd(); FX.play('click'); };
  stage(d, 9000, { low: true, shapes: ['', 'slim'], show: () => FX.play('pop') });
}
setInterval(tbTick, 500);
