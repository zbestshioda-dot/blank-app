'use strict';
// 🤝 trade window (part of game.js, split out 12 Dec: the server puts it back in place, see server/static.js)
// ------------------------------------------------------------------ trade window
let tradeCat = 'all', tradeQ = '';
function renderTrade() {
  const w = $('#tradeWin');
  if (!trade) { w.classList.add('hidden'); tradeSig = ''; tradeChat = []; tradeQ = ''; return; }
  if (w.classList.contains('hidden')) paintTradeChat();
  w.classList.remove('hidden'); closePanel();
  const { mine, theirs } = trade;
  const ico = id => itemIco(id, 40, 30), TT_OUT = 'แตะเพื่อเอาออก 1';
  const col = (o, me0) => {   // the offer: small tiles; on my side a tap takes one back out
    const items = Object.entries(o.items).filter(([id]) => G.items[id]).map(([id, q]) => `<button class="tChip${me0 ? '' : ' them'}" ${me0 ? `data-ti="${id}" data-d="-1" title="${TT_OUT}"` : ''}>${ico(id)}<i>${q}</i><s>${esc(G.items[id].name)}</s></button>`).join('');
    return `<div class="tOffer">${items || '<div class="sub tEmpty">— ยังไม่ใส่ของ —</div>'}</div><div class="tMon">💵 <b>${money(o.money)}</b></div>`;
  };
  const TC = [['all', '📦 ทั้งหมด'], ['star', '⭐ ติดดาว'], ['use', '🍱 กินได้'], ['fish', '🐟 ปลา'], ['crop', '🌾 ผัก'], ['goods', '🧺 ของ']], tcOf = id => { const it = G.items[id]; return it.eat || it.egg ? 'use' : it.kind === 'fish' ? 'fish' : it.kind === 'crop' ? 'crop' : 'goods'; };
  const ents = Object.entries(me.inv).filter(([id, q]) => G.items[id] && q > 0), inC = (id, k) => k === 'all' || (k === 'star' ? STARS.has(id) : tcOf(id) === k);
  const tcat = TC.some(c => c[0] === tradeCat) ? tradeCat : 'all', q0 = tradeQ.trim().toLowerCase();
  const ttabs = `<div class="tTabs">${TC.map(([k, l]) => { const n = ents.filter(([id]) => inC(id, k)).length; return n || k === 'all' ? `<button data-tc="${k}" class="${tcat === k ? 'on' : ''}">${l}<i>${n}</i></button>` : ''; }).join('')}</div>`;
  const inv = ents.filter(([id]) => inC(id, tcat) && (!q0 || G.items[id].name.toLowerCase().includes(q0))).sort(([a], [b]) => STARS.has(b) - STARS.has(a) || G.items[a].name.localeCompare(G.items[b].name, 'th')).map(([id, q]) => {
    const cur = mine.items[id] || 0, left = q - cur;
    return `<button class="tTile r${itemGrade(id)}${cur ? ' on' : ''}${left ? '' : ' full'}" data-ti="${id}" data-d="1" title="${esc(G.items[id].name)}">${ico(id)}<i>${left}</i>${cur ? `<em>+${cur}</em>` : ''}<s>${esc(G.items[id].name)}</s>${cur && left > 0 ? `<u data-ti="${id}" data-d="all" title="ใส่ทั้งหมด">ทั้งหมด</u>` : ''}</button>`;
  }).join('');
  const html = `<h2>🤝 แลกกับ ${esc(trade.with.name)}</h2><div class="sub">แตะของด้านล่างเพื่อใส่ · แตะของฝั่งคุณเพื่อเอาออก · ยืนยันทั้งสองฝ่ายจึงแลก</div>
    <div class="trade"><div class="col ${mine.ok ? 'ok' : ''}"><b>คุณให้ ${mine.ok ? '✅' : ''}</b>${col(mine, 1)}</div><div class="col ${theirs.ok ? 'ok' : ''}"><b>${esc(trade.with.name)} ให้ ${theirs.ok ? '✅' : ''}</b>${col(theirs, 0)}</div></div>
    <div class="rowf tMoneyRow"><span>💵 ใส่เงิน</span><input id="tMoney" type="number" min="0" value="${mine.money}" placeholder="0"><button id="tSet">ตั้ง</button></div>
    <div class="tFind"><input id="tQ" type="search" placeholder="🔍 หาของในกระเป๋า..." value="${esc(tradeQ)}" autocomplete="off"></div>${ttabs}
    <div class="tGrid">${inv || `<div class="sub">${q0 ? 'ไม่เจอของชื่อนี้' : 'ไม่มีของ'}</div>`}</div>
    <div class="rowf tBtns"><button class="warn" id="tCancel" style="flex:1">ยกเลิก</button><button class="primary" id="tOk" style="flex:2">${mine.ok ? '⏳ รออีกฝ่ายยืนยัน' : '✅ ยืนยันการแลกเปลี่ยน'}</button></div>`;
  const body = $('#tradeBody');
  if (html === tradeSig) return; tradeSig = html;
  const sc = body.querySelector('.tGrid')?.scrollTop || 0, fid = document.activeElement?.id, keep = fid === 'tMoney' || fid === 'tQ' ? document.activeElement.value : null;
  body.innerHTML = html; bindSpr(body);
  const g0 = body.querySelector('.tGrid'); if (g0) g0.scrollTop = sc;
  if (keep !== null) { const n = $('#' + fid); n.value = keep; n.focus(); try { n.setSelectionRange(keep.length, keep.length); } catch { } }
  $('#tQ').oninput = e => { tradeQ = e.target.value; tradeSig = ''; renderTrade(); };
  const sendOffer = (items, mon) => send({ t: 'trade_offer', items, money: mon });
  body.querySelectorAll('[data-ti]').forEach(b => b.onclick = e => { e.stopPropagation(); FX.play('click');
    const id = b.dataset.ti, d = b.dataset.d, items = { ...mine.items }, have = me.inv[id] || 0;
    let v = d === 'all' ? have : (items[id] || 0) + +d; v = clamp(v, 0, have);
    if (v) items[id] = v; else delete items[id];
    sendOffer(items, mine.money);
  });
  body.querySelectorAll('[data-tc]').forEach(b => b.onclick = () => { tradeCat = b.dataset.tc; tradeSig = ''; renderTrade(); });
  $('#tSet').onclick = () => sendOffer(mine.items, +$('#tMoney').value || 0);
  $('#tOk').onclick = () => { if (+$('#tMoney').value !== mine.money) sendOffer(mine.items, +$('#tMoney').value || 0); send({ t: 'trade_confirm' }); };
  $('#tCancel').onclick = () => send({ t: 'trade_cancel' });
}
setInterval(() => { if (trade) renderTrade(); }, 800);
