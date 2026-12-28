'use strict';
/* 🔗 the central market comes to you: 1) at the workshop and the tool shop every missing piece has its own buy button (nobody sells it: ask for it), 2) a card when somebody is asking for a thing in your bag.
   Both use the market's own windows (market.js: FKPOP.mkBuy / mkBid / mkSell) and work from anywhere, like the market app of the phone. Rules: server/bids.js, server/act_market.js.
   (part of game.js: the server puts this file back at its `//#part marketlink.js` line) */
// need = [[item id, how many], …]: rows for what is still missing, or ''
function mkLack(need) {
  const L = need.map(([id, q]) => [id, q - (me.inv?.[id] || 0)]).filter(([id, n]) => n > 0 && mkCan(id)); if (!L.length) return '';
  return `<div class="mkLk"><b>หาของที่ขาดจากผู้เล่น</b>${L.map(([id, n]) => { const sell = mkN(id), b = (me.bids || []).find(x => x.item === id), go = k => ({ fn: 'fkPop', k, id, n });
    return `<div><span class="mkLi">${itemIco(id, 34, 34)}</span><span><b>${esc(G.items[id].name)} ×${n}</b><small>${sell ? `มีคนขาย ${sell} ชิ้น` : b ? `ประกาศหาอยู่ ให้ชิ้นละ ${money(b.price)}` : 'ยังไม่มีใครขาย'}</small></span>${sell ? B(`ซื้อ ${money(mkOf(id).best)}`, go('mkBuy'), 'good') : b ? '' : B('ประกาศหา', go('mkBid'))}</div>`; }).join('')}</div>`;
}
// ------------------------------------------------------------------ 📢 somebody wants what you carry
const MKW = { said: new Map(), at: 0, el: null }, MKW_GAP = 45e3;   // said: item -> the price you were told (again only when somebody pays more); one card at a time, 45 s apart
// what your own next upgrades take is not for sale
function mkKeep() { const o = {}, g = G.gear; for (const k in me.inv || {}) { const it = G.items[k]; if (it?.kind === 'gear') for (const [m, q] of Object.entries(g?.mats?.[it.gt]?.[it.glv + 1] || {})) o[m] = (o[m] || 0) + q; } return o; }
// the best offer for something in the bag: { id, p: each, k: how many at that price, sum: what you get } or null
function mkWanted() {
  const keep = mkKeep(); let best = null;
  for (const id in me.inv || {}) {
    const m = mkOf(id), n = me.inv[id] - (keep[id] || 0); if (!m.bp || n < 1 || !mkCan(id) || LOCKS.has(id) || (MKW.said.get(id) || 0) >= m.bp || (me.bids || []).some(b => b.item === id)) continue;
    const k = Math.min(n, m.bt || 1), sum = Math.floor(k * m.bp * MK_NET); if (sum <= k * Math.max(mkNpc(id), G.items[id].kind === 'fish' ? m.farm || 0 : 0)) continue;   // a shop pays as much: not worth a card
    if (!best || sum > best.sum) best = { id, p: m.bp, k, sum };
  }
  return best;
}
function mkWant() {   // (a newcomer still on the first steps is left alone)
  if (!me?.inv || !wd?.mk || me.down || me.nb && !me.nb.done || MKW.el?.isConnected || Date.now() - MKW.at < MKW_GAP || stgBlocked() || !isOpen('market')) return;
  const w = mkWanted(); if (!w) return; MKW.at = Date.now(); MKW.said.set(w.id, w.p);
  MKW.el = popup(`<span class="mkWt">${itemIco(w.id, 40, 40)}<span><b>มีคนอยากได้ ${esc(G.items[w.id].name)}</b><br><small>ให้ชิ้นละ ${money(w.p)}</small></span></span>`, [
    [w.k > 1 ? `ขาย ${w.k} ชิ้น ได้ ${money(w.sum)}` : `ขายเลย ได้ ${money(w.sum)}`, 'good', () => { send({ t: 'act', st: 'market', a: 'fill', item: w.id, qty: w.k, min: w.p, ph: 1 }); setTimeout(() => MKW.said.delete(w.id), 8000); }],   // (min: never for less than the card says) · the next one you find is told again
    ['ดูก่อน', '', () => { openPanel({ kind: 'market', st: 'market', ph: 1, tab: 'sell' }); FN.fkPop({ k: 'mkSell', id: w.id }); }]], 20000, 'soft');
  bindSpr(MKW.el); FX.play('ding');
}
