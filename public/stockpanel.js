'use strict';
// 📈 stock market panel (part of game.js, split out 12 Dec: the server puts it back in place, see server/static.js)
// ---- stock market (bank tab): price list with sparklines, a candlestick chart with moving averages and volume, holdings and trading
const stockHist = {};
const SK_COL = { up: '#26a69a', dn: '#ef5350' };
const skCostTxt = (q, price) => { const g = q * price, fee = Math.max(G.stockFee[1], Math.round(g * G.stockFee[0])), tot = Math.ceil(g) + fee; return `💰 เงินที่มี <b>${money(me.money)}</b> · ${q.toLocaleString()} การ์ดบริษัท ใช้เงิน <b style="color:${tot > me.money ? 'var(--bad)' : 'inherit'}">${money(tot)}</b> (รวมค่าธรรมเนียม ${money(fee)})${tot > me.money ? ' · เงินไม่พอ' : ''}`; };
function stockPanel(p, st) {
  const sk = wd?.sk; if (!sk) return '<div class="sub">กำลังโหลดตลาด...</div>';
  const sid = p.sid || sk.l[0][0], row = sk.l.find(x => x[0] === sid) || sk.l[0], meta = G.stocks.find(x => x.id === row[0]);
  if (stockHist[row[0]]?.i !== sk.i && !p['req' + sk.i + row[0]]) { p['req' + sk.i + row[0]] = 1; send({ t: 'stockhist', id: row[0] }); }
  const n = p.sn || 60, hold = (me.stocks || {})[row[0]], price = row[1];
  const port = Object.entries(me.stocks || {}).reduce((t, [id, [q, avg]]) => { const pr = sk.l.find(x => x[0] === id)?.[1] || 0; t.v += q * pr; t.c += q * avg; return t; }, { v: 0, c: 0 });
  const pct = v => `<b style="color:${v >= 0 ? SK_COL.up : SK_COL.dn}">${v >= 0 ? '▲' : '▼'} ${Math.abs(v).toFixed(2)}%</b>`;
  const list = sk.l.map(([id, c, ch, sp]) => { const m2 = G.stocks.find(x => x.id === id), mine = (me.stocks || {})[id];
    return `<button class="skRow ${id === row[0] ? 'on' : ''}" data-m='${JSON.stringify({ fn: 'qtab', set: { sid: id } })}'><span class="skN">${m2.icon} <b>${id}</b><small>${esc(m2.name)}${mine ? ` · ถือ ${mine[0].toLocaleString()}` : ''}</small></span><canvas data-spark="${sp.join(',')}" width="70" height="26"></canvas><span class="skP">${c.toFixed(2)}<small>${pct(ch)}</small></span></button>`; }).join('');
  const maxBuy = Math.max(0, Math.floor((me.money - G.stockFee[1]) / (price * (1 + G.stockFee[0]))));
  const pl = hold ? (price - hold[1]) * hold[0] : 0;
  const ranges = [[30, '15 นาที'], [60, '30 นาที'], [120, '1 ชม.'], [240, '2 ชม.']].map(([k, l]) => B(l, { fn: 'qtab', set: { sn: k } }, n === k ? 'primary' : '')).join('');
  return `<div class="sub">เปิดตามเวลาธนาคาร · ราคาเปลี่ยนทุก 30 วินาที · ค่าธรรมเนียมซื้อขาย ${(G.stockFee[0] * 100).toFixed(2)}% (ขั้นต่ำ ${money(G.stockFee[1])}) · ขายได้กำไรเสียภาษี 15% ของกำไร · ขึ้นได้ก็ลงได้ ลงทุนแต่พอดี</div>
    <div class="jobbox">💼 พอร์ตของคุณ มูลค่า <b>${money(Math.round(port.v))}</b>${port.c ? ` · ${port.v - port.c >= 0 ? 'กำไร' : 'ขาดทุน'} <b style="color:${port.v - port.c >= 0 ? SK_COL.up : SK_COL.dn}">${money(Math.round(Math.abs(port.v - port.c)))}</b> (${((port.v / port.c - 1) * 100).toFixed(1)}%)` : ' · ยังไม่มีการ์ดบริษัท'}</div>
    <div class="skList">${list}</div>
    <div class="skHead"><div>${meta.icon} <b>${row[0]}</b> ${esc(meta.name)}<small>${esc(meta.desc)}</small></div><div class="skBig">${price.toFixed(2)}<small>${pct(row[2])} <i>24 ชม.เกม</i></small></div></div>
    <div class="tabs skR">${ranges}</div>
    <canvas class="skChart" data-chart="${row[0]}" data-n="${n}"></canvas>
    <div class="grid2" style="margin-top:6px"><div class="item"><div class="nm">📦 ถืออยู่<small><b>${hold ? hold[0].toLocaleString() : 0}</b> การ์ดบริษัท${hold ? ` · ทุนเฉลี่ย ${hold[1].toFixed(2)}` : ''}</small></div></div><div class="item"><div class="nm">${pl >= 0 ? '💹 กำไร' : '📉 ขาดทุน'}<small><b style="color:${pl >= 0 ? SK_COL.up : SK_COL.dn}">${money(Math.round(Math.abs(pl)))}</b>${hold ? ` (${((price / hold[1] - 1) * 100).toFixed(1)}%)` : ''}</small></div></div></div>
    <div class="rowf" style="margin-top:8px"><input id="skQty" type="number" min="1" value="${+p.skq > 0 ? Math.floor(+p.skq) : Math.min(10, maxBuy) || 1}" inputmode="numeric" data-price="${price}"><span class="sub" style="margin:0">การ์ดบริษัท · ซื้อได้สูงสุด ${maxBuy.toLocaleString()}</span></div>
    <div class="sub" id="skCost" style="margin-top:4px">${skCostTxt(+p.skq > 0 ? Math.floor(+p.skq) : Math.min(10, maxBuy) || 1, price)}</div>
    <div class="grid2" style="margin-top:6px">${B('🟢 ซื้อ', { fn: 'stock', st, op: 'buy', id: row[0] }, 'good')}${B('🔴 ขาย', { fn: 'stock', st, op: 'sell', id: row[0] }, 'warn', !hold)}${B(`ซื้อเต็มเงิน (${maxBuy.toLocaleString()})`, { fn: 'stock', st, op: 'buy', id: row[0], qty: maxBuy }, '', !maxBuy)}${B('ขายหมด', { fn: 'stock', st, op: 'sell', id: row[0], qty: hold ? hold[0] : 0 }, '', !hold)}</div>`;
}
function drawSpark(c) {
  const v = c.dataset.spark.split(',').map(Number), g = c.getContext('2d'), W = c.width, H = c.height, lo = Math.min(...v), hi = Math.max(...v), up = v[v.length - 1] >= v[0];
  g.clearRect(0, 0, W, H); g.strokeStyle = up ? SK_COL.up : SK_COL.dn; g.lineWidth = 1.6; g.beginPath();
  v.forEach((y, i) => { const px = i / (v.length - 1) * (W - 2) + 1, py = H - 2 - (y - lo) / ((hi - lo) || 1) * (H - 4); i ? g.lineTo(px, py) : g.moveTo(px, py); }); g.stroke();
}
function drawStockChart(c, hover) {
  const h = stockHist[c.dataset.chart]; const dpr = window.devicePixelRatio || 1, W = c.clientWidth || 340, H = 230;
  if (c.width !== Math.round(W * dpr)) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); }
  const g = c.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = '#141a22'; g.fillRect(0, 0, W, H);
  if (!h) { g.fillStyle = '#8a96a8'; g.font = '13px sans-serif'; g.textAlign = 'center'; g.fillText('กำลังโหลดกราฟ...', W / 2, H / 2); return; }
  const all = h.c, n = Math.min(+c.dataset.n || 60, all.length), cs = all.slice(-n), off = all.length - n;
  const ma = k => all.map((_, i) => i < k - 1 ? null : all.slice(i - k + 1, i + 1).reduce((t, x) => t + x[3], 0) / k).slice(-n);
  const R0 = 50, PH = H * .74, VH = H * .16, top = 8, cw = (W - R0 - 6) / n;
  let lo = Math.min(...cs.map(x => x[2])), hi = Math.max(...cs.map(x => x[1])); const pad = (hi - lo) * .08 || hi * .01; lo -= pad; hi += pad;
  const Y = p => top + (hi - p) / (hi - lo) * (PH - top), vmax = Math.max(...cs.map(x => x[4]));
  g.font = '10px sans-serif'; g.textAlign = 'left'; g.textBaseline = 'middle';
  for (let k = 0; k <= 4; k++) { const p = lo + (hi - lo) * k / 4, y = Y(p); g.strokeStyle = 'rgba(255,255,255,.07)'; g.beginPath(); g.moveTo(4, y); g.lineTo(W - R0, y); g.stroke(); g.fillStyle = '#8a96a8'; g.fillText(p.toFixed(p < 20 ? 2 : 1), W - R0 + 4, y); }
  cs.forEach(([o, hh, l, cl, v], i) => {
    const x = 4 + i * cw + cw / 2, up = cl >= o, col = up ? SK_COL.up : SK_COL.dn;
    g.strokeStyle = col; g.lineWidth = 1; g.beginPath(); g.moveTo(x, Y(hh)); g.lineTo(x, Y(l)); g.stroke();
    const bw = Math.max(1, cw * .68), y1 = Y(Math.max(o, cl)), y2 = Y(Math.min(o, cl)); g.fillStyle = col; g.fillRect(x - bw / 2, y1, bw, Math.max(1, y2 - y1));
    g.globalAlpha = .45; const vh = v / vmax * VH; g.fillRect(x - bw / 2, H - 14 - vh, bw, vh); g.globalAlpha = 1;
  });
  for (const [k, col] of [[10, '#ffd34d'], [30, '#6aa9ff']]) { const m = ma(k); g.strokeStyle = col; g.lineWidth = 1.3; g.beginPath(); let st = false; m.forEach((v, i) => { if (v == null) return; const x = 4 + i * cw + cw / 2; st ? g.lineTo(x, Y(v)) : g.moveTo(x, Y(v)); st = true; }); g.stroke(); }
  const last = cs[cs.length - 1][3], ly = Y(last), upL = last >= cs[cs.length - 1][0];
  g.setLineDash([4, 3]); g.strokeStyle = upL ? SK_COL.up : SK_COL.dn; g.beginPath(); g.moveTo(4, ly); g.lineTo(W - R0, ly); g.stroke(); g.setLineDash([]);
  g.fillStyle = upL ? SK_COL.up : SK_COL.dn; g.fillRect(W - R0 + 1, ly - 8, R0 - 2, 16); g.fillStyle = '#fff'; g.fillText(last.toFixed(2), W - R0 + 4, ly);
  g.fillStyle = '#8a96a8'; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  for (let k = 1; k < 4; k++) { const i = Math.floor(n * k / 4), mins = (n - i) * (wd?.sk?.ms || 30000) / 60000; g.fillText(`-${mins >= 60 ? (mins / 60).toFixed(1) + 'ชม.' : Math.round(mins) + 'น.'}`, 4 + i * cw + cw / 2, H - 2); }
  g.textAlign = 'left'; g.fillStyle = '#ffd34d'; g.fillText('MA10', 8, H * .74 + 12); g.fillStyle = '#6aa9ff'; g.fillText('MA30', 44, H * .74 + 12);
  if (hover != null) {                          // crosshair + OHLC of the candle under the finger
    const i = clamp(Math.floor((hover - 4) / cw), 0, n - 1), [o, hh, l, cl, v] = cs[i], x = 4 + i * cw + cw / 2;
    g.strokeStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.moveTo(x, top); g.lineTo(x, H - 14); g.stroke();
    g.fillStyle = 'rgba(20,26,34,.92)'; g.fillRect(6, 6, 200, 18); g.fillStyle = cl >= o ? SK_COL.up : SK_COL.dn; g.textBaseline = 'middle';
    g.fillText(`เปิด ${o} สูง ${hh} ต่ำ ${l} ปิด ${cl}`, 10, 15);
  }
}
function rewardsPanel() {
  const L = me.login; if (!L) return '';
  const it = L.big.item && G.shop.furniture[L.big.item], into = L.every - L.toBig;
  const gifts = Object.entries(G.shop.furniture).filter(([, f]) => f.gift).map(([k, f]) => `<span class="gift ${(me.keep || []).includes(k) ? 'own' : ''}" title="${esc(f.name)}">${f.icon}<small>${(me.keep || []).includes(k) ? '✓' : ''}</small></span>`).join('');
  const w = me.wquests, todo = achTodo();
  return `<h2>🎁 รางวัลและความคืบหน้า</h2>
    ${passportCard(me.passport)}
    <div class="secT">📅 โบนัสเข้าเกม</div>
    <div class="grid2"><div class="item"><div class="nm">🔥 ติดต่อกัน<small>${L.streak} วัน</small></div></div><div class="item"><div class="nm">📆 เข้าเกมรวม<small>${L.days} วัน</small></div></div>
      <div class="item"><div class="nm">✅ วันนี้ได้แล้ว<small>${money(L.today)}</small></div></div><div class="item"><div class="nm">⏭️ พรุ่งนี้จะได้<small><b style="color:var(--acc)">${money(L.tomorrow)}</b> (ถ้าเข้าต่อเนื่อง)</small></div></div></div>
    <div class="days">${L.table.map((v, i) => `<div class="${i + 1 < Math.min(L.streak, 7) ? 'got' : i + 1 === Math.min(L.streak, 7) ? 'now' : ''}"><small>วัน ${i + 1}${i === 6 ? '+' : ''}</small><b>${i === 6 ? Math.max(v, L.today) : v} LC</b></div>`).join('')}</div>
    <div class="sub">หลังวันที่ 7 ได้เพิ่มวันละ 10 LC จนถึง 500 LC/วัน · ขาดหนึ่งวัน โบนัสรายวันเริ่มนับใหม่</div>
    <div class="jobbox"><b>🎉 รางวัลใหญ่ทุก ${L.every} วันที่เข้าเกม</b> (นับรวม ขาดได้ไม่หาย)
      <div class="wbar big"><u style="width:${into / L.every * 100}%"></u></div>
      <div class="sub">${into}/${L.every} วัน · <b>อีก ${L.toBig} วัน</b> ได้ ${money(L.big.cash)}${it ? ` + ${it.icon} <b>${it.name}</b> (เฟอร์นิเจอร์พิเศษ ความสบาย +${it.comfort})` : ''}</div>
      <div class="gifts">${gifts}</div><div class="sub">ของพิเศษหาซื้อไม่ได้ ได้จากรางวัลใหญ่เท่านั้น เก็บไว้ตลอดแม้ยังไม่มีบ้าน มีบ้านเมื่อไหร่จะตั้งให้อัตโนมัติ</div></div>
    ${w ? `<div class="secT">🗓️ เควสต์รายสัปดาห์ ${w.list.filter(x => x.done).length}/3</div>${w.list.map(x => `<div class="sub">${x.done ? '✅' : '◻️'} ${esc(x.text)} · ${x.p.toLocaleString()}/${x.n.toLocaleString()}</div>`).join('')}${B('ดูเควสต์รายสัปดาห์', { fn: 'open', kind: 'quests', set: { tab: 'week' } }, 'good')}` : ''}
    <div class="secT">🏅 ความสำเร็จ ${(me.ach || []).length}/${G.ach.length}</div>
    ${B(todo.length ? `🎁 รับรางวัลความสำเร็จ (${todo.length})` : 'ดูความสำเร็จทั้งหมด', { fn: 'open', kind: 'achv' }, todo.length ? 'primary' : '')}`;
}
// 🏅 titles as a grid of coloured name tags (colour = rarity, 🔒 = not yet), tap one: it shows big on top with how to get it
function achGrid() {
  const L = G.ach.filter(a => !a.nt), mine = me.ach || [], got = L.filter(a => mine.includes(a.id)).length;
  const sel = L.find(a => a.id === panel.tsel) || L.find(a => a.id === me.title) || L.find(a => mine.includes(a.id)) || L[0]; if (!sel) return '';
  const has = mine.includes(sel.id), on = me.title === sel.id, c = sel.c ? G.careers[sel.c] : null, prog = Math.min(sel.n, me.stats?.[sel.stat] || 0);
  const chip = a => `<button class="tchip q${a.r || 1}${mine.includes(a.id) ? '' : ' lock'}${a === sel ? ' sel' : ''}${me.title === a.id ? ' on' : ''}" data-m="${esc(JSON.stringify({ fn: 'tsel', id: a.id }))}">${esc(a.title)}</button>`;
  // 🏅 one section per rarity (user, 14 Dec): rarest first, unlocked ones first inside each
  const chips = [...new Set(L.map(a => a.r || 1))].sort((x, y) => y - x).map(r => { const R = L.filter(a => (a.r || 1) === r).sort((x, y) => !mine.includes(x.id) - !mine.includes(y.id));
    return `<div class="achRar"><span class="rtag r${r}">${RAR[r] || ''}</span><small>${R.filter(a => mine.includes(a.id)).length}/${R.length}</small></div><div class="tgrid">${R.map(chip).join('')}</div>`; }).join('');
  return `<div class="secT">🏅 ฉายาจากความสำเร็จ <span class="tcount">${got}/${L.length}</span></div><div class="tprevBox"><div class="tprev q${sel.r || 1}${has ? '' : ' lock'}"><i class="tpin"></i>${esc(sel.title)}</div>
    <div class="sub" style="text-align:center"><span class="rtag r${sel.r || 1}">${RAR[sel.r || 1]}</span>${c ? ` <span class="tag">${c.icon} ${c.name}</span>` : ''}<br>${sel.desc}<br><b>${prog.toLocaleString()}/${sel.n.toLocaleString()}</b></div>
    ${has ? B(on ? 'ใช้อยู่ ✓ (แตะเพื่อถอด)' : 'ใช้ฉายานี้', { t: 'title', id: on ? '' : sel.id }, on ? 'primary big' : 'good big') : B('ยังไม่ได้รับ', { fn: 'tsel', id: sel.id }, 'big', true)}</div>${chips}`;
}
function achRows() {
  const has = id => (me.ach || []).includes(id) ? 0 : 1;   // unlocked titles first, then by rarity
  let lastR = 0;
  return G.ach.filter(a => !a.nt).sort((x, y) => (y.r || 1) - (x.r || 1) || has(x.id) - has(y.id)).map(a => { const hd = (a.r || 1) !== lastR ? `<div class="achRar"><span class="rtag r${a.r || 1}">${RAR[a.r || 1] || ''}</span></div>` : ''; lastR = a.r || 1;
    const has = (me.ach || []).includes(a.id), c = a.c ? G.careers[a.c] : null, prog = Math.min(a.n, me.stats?.[a.stat] || 0), on = me.title === a.id;
    return hd + `<div class="item ${has ? 'done' : ''}"><div class="em">${has ? '🏅' : '🔒'}</div><div class="nm">${titleHtml(a.title, a.r)}<span class="rtag r${a.r || 1}">${RAR[a.r || 1]}</span> ${c ? `<span class="tag">${c.icon} ${c.name}</span>` : ''}<small>${a.desc} · ${prog.toLocaleString()}/${a.n.toLocaleString()}</small></div>${has ? B(on ? 'ใช้อยู่ ✓' : 'ใช้ฉายานี้', { t: 'title', id: on ? '' : a.id }, on ? 'primary' : 'good') : ''}</div>`;
  }).join('');
}
function paintTradeChat() {
  const box = document.getElementById('tchatLog'); if (!box) return;
  box.innerHTML = tradeChat.map(x => `<div class="${x.mine ? 'me' : ''}"><b>${esc(x.name)}</b>: ${esc(x.text)}</div>`).join('') || '<div class="sub">พิมพ์คุยต่อรองกันได้ตรงนี้</div>';
  box.scrollTop = box.scrollHeight;
}
const hoursTxt = k => { const o = G.hours[k]; return o ? (o[1] - o[0] >= 24 ? 'เปิด 24 ชม.' : `เปิด ${hhmm(o[0])}–${hhmm(o[1])}`) : ''; };
const lic = id => me.licenses.includes(id);
// buildings point you to their staff NPC (a separate spot) for applying
function staffHint(career) {
  const c = G.careers[career], n = STAFF.find(x => x.career === career && !x.keeper);
  if (!c) return '';
  if (me.career === career) return `<div class="jobbox ok">${c.icon} คุณทำงานเป็น<b>${c.name}</b> · Lv.${me.lv}</div>`;
  return `<div class="jobbox">💬 อยากเป็น ${c.icon} <b>${c.name}</b>? คุยกับ <b>${esc(n?.name || 'เจ้าหน้าที่')}</b> ที่ยืนอยู่ข้างๆ เพื่อสมัครงาน</div>`;
}
// 🕵️ the detective's case notebook: every closed case with its clues (newest first)
// 💼 every job's level + rank (worked ones first, from me.jh); tap a name to walk to where you apply · ℹ️ = what the job does · own job: 📦 resign
function jobLvHtml(p) {
  const h = new Map((me.jh || []).map(j => [j.c, j])), stOf = id => STAFF.find(x => x.career === id && !x.keeper)?.st || G.stations.find(x => x.type === 'staff' && x.career === id)?.id || CAREER_TARGET[id] || G.careers[id]?.where;
  const goBtn = (id, c) => `<button class="jobGo" data-m='${JSON.stringify({ fn: 'guide', key: stOf(id) })}'>${c.icon} ${esc(c.name)} 📍</button>`;
  if (p.jinfo && G.careers[p.jinfo]) {   // ℹ️ one job: what you do, where to apply, what you need
    const id = p.jinfo, c = G.careers[id], j = h.get(id), stf = STAFF.find(x => x.career === id && !x.keeper), where = STN(c.where);
    const need = (c.need || []).map(l => `${lic(l) ? '✅' : '❌'} ${esc(G.licenses[l]?.name || l)}`).join(' · ');
    return `${B('‹ กลับ', { fn: 'mtab', set: { jinfo: '' } })}<div class="jobbox ok" style="margin-top:6px"><b style="font-size:16px">${goBtn(id, c)}</b>${me.career === id ? ' <span class="tag">ปัจจุบัน</span>' : ''}<br><small>${j ? `Lv.${j.L} · ขั้น ${esc(j.t)}` : 'ยังไม่เคยทำ'}</small></div>
      <div class="secT">🛠️ ทำอะไรได้บ้าง</div><div class="sub" style="font-size:13px;line-height:1.55">${c.desc || '-'}</div>
      <div class="secT">📍 สมัครที่ไหน</div><div class="sub">คุยกับ <b>${esc(stf?.short || 'เจ้าหน้าที่')}</b> ที่${esc(where?.label || '-')}</div>
      ${need ? `<div class="secT">🪪 ต้องมี</div><div class="sub">${need}</div>` : ''}
      <div class="grid2" style="margin-top:8px">${me.career === id ? B('📦 ลาออก', { fn: 'resignAsk' }, 'warn') : B('🚶 เดินไปสมัคร', { fn: 'guide', key: stOf(id) }, 'good')}</div>`;
  }
  const all = Object.entries(G.careers).filter(([id, c]) => id !== 'none' && (!c.secret || h.has(id)));
  all.sort((x, y) => (y[0] === me.career) - (x[0] === me.career) || (h.get(y[0])?.L || 0) - (h.get(x[0])?.L || 0));
  const rows = all.map(([id, c]) => { const j = h.get(id), mine = me.career === id;
    return `<div class="item${j ? '' : ' off'}"><div class="nm">${goBtn(id, c)}${mine ? ' <span class="tag">ปัจจุบัน</span>' : ''}<small>${j ? `Lv.${j.L} · ขั้น ${esc(j.t)}` : 'ยังไม่เคยทำ'}</small></div><div class="jobAct">${mine ? B('📦 ลาออก', { fn: 'resignAsk' }, 'warn') : ''}${B('ℹ️ ดูข้อมูล', { fn: 'mtab', set: { jinfo: id } })}</div></div>`; }).join('');
  return `<div class="sub">เลเวลของทุกอาชีพที่เคยทำ · แตะชื่ออาชีพเพื่อเดินไปสมัคร</div><div class="list">${rows}</div>`;
}
function caseBook() {
  const cs = me.cases || []; if (me.career !== 'detective' && !cs.length) return '';
  const rows = cs.slice().reverse().map(c => `<div class="item" style="display:block"><b>${c.i || '🔎'} ${esc(c.t)}</b> <span class="tag">ปิดคดีแล้ว</span>
    <div class="sub">${new Date(c.d).toLocaleDateString('th-TH', { day: 'numeric', month: 'short' })}${(c.c || []).length ? ' · เบาะแส: ' + c.c.map(esc).join(' → ') : ''}</div></div>`).join('');
  return `<div class="jobbox"><b>📓 สมุดคดี</b> · ปิดคดีแล้ว ${cs.length} คดี${cs.length >= 40 ? ' (แสดง 40 คดีล่าสุด)' : ''}
    ${rows ? `<div class="list" style="max-height:260px;overflow:auto">${rows}</div>` : '<div class="sub">ยังไม่มีคดี · ไปรับคดีแรกกับผู้กองเดชในหอสมุดเมือง</div>'}</div>`;
}
// 🪪 no driving licence yet: what it is for and the way to the test
const driveBox = why => lic('driving') ? '' : `<div class="jobbox needLic">🪪 <b>${why}</b><div class="sub">สอบที่โชว์รูมรถ ${money(G.licenses.driving.price)} · ตอบ 3 ข้อ · ครั้งเดียวใช้ได้ตลอดชีพ</div>${B('🧭 พาไปสอบใบขับขี่', { fn: 'guide', key: 'dealer' }, 'primary')}</div>`;
const needLic = why => popup(`🪪 <b>ต้องมีใบขับขี่ก่อนถึงจะ${esc(why)}ได้</b><br><small>สอบที่โชว์รูมรถ ${money(G.licenses.driving.price)} · ตอบ 3 ข้อ · ครั้งเดียวใช้ได้ตลอดชีพ</small>`, [['🧭 พาไปสอบ', 'good', () => FN.guide({ key: 'dealer' })], ['ไว้ทีหลัง', '', () => { }]]);
// "apply for this job here" block, shown in every building that hires
function applyBox(career, st) {
  const c = G.careers[career];
  const tip = me.jobTip || c.desc || '';
  if (me.career === career) return `<div class="jobbox ok">${c.icon} คุณทำงานเป็น<b>${c.name}</b>ที่นี่ · Lv.${me.lv}${tip ? `<div class="sub" style="margin-top:4px">💡 <b>ทำยังไงต่อ:</b> ${esc(tip)}</div>` : ''}${MIS_CAREERS.includes(career) ? `<div style="margin-top:6px">${B('📋 รับภารกิจอาชีพทันที (⚡5)', { t: 'mission', op: 'start', car: career, st }, 'primary')}</div>` : ''}</div>${ownBox(career)}`;
  const miss = (c.need || []).filter(l => !lic(l)).map(l => G.licenses[l].name);
  const gT = G.gear?.types?.[career];
  const hasT = !gT || Object.keys(me.inv || {}).some(k => (me.inv[k] || 0) > 0 && G.items[k]?.kind === 'gear' && G.items[k].gt === career) || (me.gup || []).some(u => u && u.t === career);
  const wait = me.jobWait > 0 ? `<div class="sub" style="color:var(--bad)">⏳ เพิ่งเปลี่ยนงาน ต้องรออีก ${Math.ceil(me.jobWait / 60000)} นาที</div>` : '';
  return `<div class="jobbox"><b>📝 รับสมัคร ${c.icon} ${c.name}</b><div class="sub">${c.desc}</div>
    ${!hasT ? `<div class="sub" style="color:var(--bad)">🛠️ <b>ต้องซื้ออุปกรณ์ก่อน:</b> ${gT.icon} ${esc(gT.name)} (${money(gT.price)}) ที่ร้านช่างเปี๊ยก</div><div style="margin:4px 0">${B('📍 พาไปซื้อที่ร้านช่างเปี๊ยก', { fn: 'guide', key: 'toolshop' }, 'good')}</div>` : ''}
    ${miss.length ? `<div class="sub" style="color:var(--bad)">ต้องมี: ${miss.join(', ')}</div>` : ''}${wait}
    ${career === 'rider' ? driveBox('สมัครได้เลย แต่จะรับออเดอร์ได้ต้องมีใบขับขี่ก่อน') : ''}
    ${me.career !== 'none' ? `<div class="sub">ตอนนี้คุณเป็น${G.careers[me.career].name} สมัครงานนี้ = ลาออกจากงานเดิม</div>` : ''}
    ${B(`✍️ สมัครงาน${c.name}`, { t: 'act', st, a: 'apply', career }, 'primary big', !hasT || miss.length > 0 || me.jobWait > 0)}</div>`;
}
const needCareer = c => job(c) || !G.careers[c] ? '' : `<div class="sub" style="color:var(--bad)">⚠️ ต้องเป็น ${G.careers[c].icon} ${G.careers[c].name} ก่อน</div>`;

// what's new: a short summary of every update (newest first). Shown once after each update; also under ⚙️ → 🆕 อัปเดต
// 🔒 jail: countdown bar while you're inside; the police station lists inmates (online) and the wanted
const jailLeft = () => { const ms = Math.max(0, (me?.jail?.until || 0) - (Date.now() + clockOff)), sec = Math.ceil(ms / 1000); return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`; };
function jailBar() {
  let e = $('#jailBar'); const j = me?.jail, w = !j && me?.wanted;
  if (w) {   // 🚨 wanted: tell the crook what happens next
    if (e && !e.classList.contains('wd')) { e.remove(); e = null; }
    if (!e) { e = document.createElement('div'); e.id = 'jailBar'; e.className = 'wd'; e.innerHTML = '<b></b>'; document.body.appendChild(e); }
    const sec = Math.max(0, Math.ceil(((me.wantedAt || 0) - Date.now()) / 1000));
    e.querySelector('b').textContent = me.wLock ? `🚨 ติดหมายจับ ${'⭐'.repeat(me.wanted)} · 👑 โหมด God กันโดนจับอยู่ (ปิดใน God เพื่อทดสอบ)` : `🚨 ติดหมายจับ ${'⭐'.repeat(me.wanted)} · ตำรวจหรือสายตรวจจะจับใน ${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
    return;
  }
  if (e && e.classList.contains('wd')) { e.remove(); e = null; }
  if (!j) { if (e) e.remove(); return; }
  if (!e) { e = document.createElement('div'); e.id = 'jailBar'; e.innerHTML = '<b></b><s><u></u></s><button type="button">💸 ประกันตัว</button>'; document.body.appendChild(e); e.querySelector('button').onclick = () => send({ t: 'bail' }); }
  const tot = j.s * 120e3, left = Math.max(0, j.until - (Date.now() + clockOff));
  e.querySelector('b').textContent = `🔒 ติดคุก ${'⭐'.repeat(j.s)} · พ้นโทษใน ${jailLeft()} · เดินไปพับผ้าลดโทษ`;
  e.querySelector('u').style.width = (100 - left / tot * 100).toFixed(1) + '%';
  e.querySelector('button').textContent = `💸 ประกันตัว ${money(j.bail)}`;
}
setInterval(() => { if (me?.jail || me?.wanted || $('#jailBar')) jailBar(); }, 1000);
function jailList() {
  const ps = [...P.values()].filter(o => !o.npc && o.id !== myId), jl = ps.filter(o => o.jl), wd = ps.filter(o => o.wd && !o.jl);
  return `<div class="sub" style="margin-top:8px"><b>🔒 ห้องขัง</b> (${jl.length} คน) · ประกันตัวให้เพื่อนได้</div>${jl.length ? `<div class="list">${jl.map(o => itemRowRaw('🔒', esc(o.name), 'ติดคุกอยู่', B('💸 ประกันตัว', { t: 'bail', id: o.id }, 'good', !!me.jail))).join('')}</div>` : ''}
    ${wd.length ? `<div class="sub" style="margin-top:6px"><b>🚨 หมายจับ</b></div><div class="list">${wd.map(o => itemRowRaw('🦹', esc(o.name), '⭐'.repeat(o.wd), '')).join('')}</div>` : ''}`;
}
// 📸 photo mode: the 👁️ button hides every button and box so only the town is left (tap again to bring them back)
// ✋ drag a floating button anywhere (spot remembered per button); a real drag doesn't count as a tap
// 🔒 HUD lock (⚙️ settings, on unless the player turns it off): floating buttons stay where they are
function hudLocked() { try { return localStorage.getItem('lt_hudlock') !== '0'; } catch { return true; } }
function makeDrag(e, key, free) {   // free: drags even while the HUD lock is on (👁️ 👑 🔥, user ask 13 Dec)
  if (!e || e._drag) return; e._drag = 1;
  let drag = null; e._moved = false;
  const put = (x, y) => { if (e._keepW && !e.style.width && e.offsetWidth) e.style.setProperty('width', e.offsetWidth + 'px', 'important'); x = Math.max(0, Math.min(innerWidth - e.offsetWidth, x)); y = Math.max(0, Math.min(innerHeight - e.offsetHeight, y)); for (const [k, v] of Object.entries({ left: x + 'px', top: y + 'px', right: 'auto', bottom: 'auto', transform: 'none' })) e.style.setProperty(k, v, 'important'); return [x, y]; };   // (important: beats the phone layout's fixed top/right)
  try { const v = JSON.parse(localStorage.getItem(key) || 'null'); if (v) requestAnimationFrame(() => put(v[0], v[1])); } catch { }
  e.style.touchAction = 'none';
  e._fit = () => { if (e.style.left && !e._auto /* chipSync places it by its centre */ && e.offsetWidth) put(parseFloat(e.style.left), parseFloat(e.style.top)); };   // pull back on screen (text grew, screen turned, was hidden when loaded)
  addEventListener('resize', e._fit);
  e.addEventListener('pointerdown', ev => { const r = e.getBoundingClientRect(); drag = [ev.clientX - r.left, ev.clientY - r.top, ev.clientX, ev.clientY]; e._moved = false; try { e.setPointerCapture(ev.pointerId); } catch { } });
  e.addEventListener('pointermove', ev => { if (!drag || (!free && hudLocked())) return; if (!e._moved && Math.hypot(ev.clientX - drag[2], ev.clientY - drag[3]) < 6) return; e._moved = true; e._auto = 0; const p = put(ev.clientX - drag[0], ev.clientY - drag[1]); try { localStorage.setItem(key, JSON.stringify(p)); } catch { } });
  e.addEventListener('pointerup', () => { drag = null; }); e.addEventListener('pointercancel', () => { drag = null; });
  e.addEventListener('click', ev => { if (e._moved) { e._moved = false; ev.stopImmediatePropagation(); ev.preventDefault(); } }, true);
}
makeDrag(document.getElementById('misChip'), 'lt_mis');   // 🔵 quest chip + 📢 event bar: drag them out of the way
try { localStorage.removeItem('lt_evbar'); } catch { }   // 📢 event bar is a top ticker now (no dragging)
{ const e = document.getElementById('eyeBtn'); makeDrag(e, 'lt_eye', 1);
  if (e) e.onclick = () => {   // 2 states (user-set 12 Dec): hide every button ↔ show everything; hidden = the eye gets a red slash
    const b = document.body.classList, hide = !b.contains('photo');
    b.toggle('noHud', hide); b.toggle('photo', hide); e.classList.toggle('off', hide);
    e.textContent = '👁️'; e.title = hide ? 'แสดงปุ่มกลับมา' : 'ซ่อนปุ่มทั้งหมด';
    if (hide) toast('ซ่อนปุ่มทั้งหมดแล้ว · แตะรูปตาอีกทีเพื่อแสดงกลับมา', '👁️');
  }; }
// in-game date for the HUD and phone: «4 มกราคม»
const dtTxt = dt => `${dt.day} ${G.months?.[dt.month % 12] || ''}`.trim();
