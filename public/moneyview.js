'use strict';
/* 🎫🏦💸🏆 windows about money (24 Dec, user ask: pretty and fun to use): the lottery stall, the bank (account book, loan, company cards), the money log as a pass book, the weekly auction on its pedestal.
   (part of game.js: the server puts this file back at its `//#part moneyview.js` line, inside game.js's wrapper) Look = the "🗂️ Sixteen windows" block at the end of style.css */
// ------------------------------------------------------------------ 🎫 lottery: one real ticket to fill in or shuffle, your tickets below
const LT_MO = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'], ltDay = k => { const [y, m, d] = k.split('-').map(Number); return window.LT_LANG === 'en' ? `${'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')[m - 1]} ${d}` : `${d} ${LT_MO[m - 1]} ${y < 2400 ? y + 543 : y}`; };
function lottoPanel() {
  const L = window.__lotto; if (!L) return `<h2>ลอตเตอรี่</h2><div class="fk lt">${fkName('ลอตเตอรี่')}<p class="fkNo">กำลังโหลด…</p></div>`;
  const r = L.last, mine = r && L.myLast?.key === r.key ? L.myLast : null, full = L.my.length >= L.max, balls = s => [...String(s)].map(c => `<i>${c}</i>`).join('');
  return `<h2>ลอตเตอรี่</h2><div class="fk lt">${fkName('ลอตเตอรี่')}
    <div class="ltH"><img class="ltP" src="${tcSrc('lotto', full ? 'n' : 'h')}" alt="" draggable="false"><div><small>งวดวันที่ ${ltDay(L.key)}</small><b>${money(L.prize.first)}</b><small>รางวัลที่ 1 ออกในอีก <span class="qcd" data-t="${L.at}"></span></small></div></div>
    <div class="ltT"><header><b>เลือกเลขของคุณ</b><small>ใบละ ${money(L.price)}</small></header><input id="lottoIn" inputmode="numeric" maxlength="6" placeholder="000000" aria-label="เลข 6 หลัก" autocomplete="off"><div class="fkBt">${B('สุ่มเลข', { fn: 'ltRoll' })}${B('ซื้อเลขนี้', { fn: 'lotto', pick: 1 }, 'primary', full)}</div></div>
    <div class="fkChips ltQ">${[1, 5, 10].map(n => `<button ${L.my.length + n > L.max ? 'disabled' : ''} data-m="${svJ({ fn: 'lotto', qty: n })}">ซื้อสุ่ม ${n} ใบ</button>`).join('')}</div>
    <div class="fkHd"><b>ใบของฉันงวดนี้</b><small>${L.my.length}/${L.max} ใบ</small></div>
    ${L.my.length ? `<div class="ltM">${L.my.map(n => `<span><b>${n}</b></span>`).join('')}</div>` : '<p class="fkNo">ยังไม่มีใบงวดนี้ ลองสุ่มเลขดูสักใบ</p>'}
    ${r ? `<div class="fkHd"><b>ผลงวดล่าสุด</b><small>${ltDay(r.key)}</small></div><div class="ltR"><small>รางวัลที่ 1</small><p class="big">${balls(r.first)}</p><div><span><small>3 ตัวท้าย</small><p>${r.l3.map(balls).join('<u></u>')}</p></span><span><small>2 ตัวท้าย</small><p>${balls(r.l2)}</p></span></div>${mine ? `<em class="${mine.won ? 'won' : ''}">${mine.won ? `คุณถูกรางวัล ${money(mine.won)} รับที่จดหมาย` : `คุณซื้อ ${mine.n} ใบ งวดนี้ยังไม่ถูก`}</em>` : ''}</div>` : ''}
    <div class="fkHd"><b>รางวัล</b></div><dl class="bgD ltD"><div><dt>ตรงทั้ง 6 หลัก</dt><dd>${money(L.prize.first)}</dd></div><div><dt>3 ตัวท้าย (ออก 2 เลข)</dt><dd>${money(L.prize.l3)}</dd></div><div><dt>2 ตัวท้าย</dt><dd>${money(L.prize.l2)}</dd></div></dl>
    <p class="fkTip">ออกวันที่ 1 และ 16 ของเดือนในเกม 16:00 น. (ทุก 6 ชม. จริง) เล่นแต่พอดี ใช้เงินในเกมเท่านั้น</p></div>`;
}
// ------------------------------------------------------------------ 🏦 bank
function bankPanel(p, st) {
  const bk = G.shop.bank, t = ['stock', 'loan'].includes(p.btab) ? p.btab : 'acct', T = (k, l, d) => [k, '', l, { fn: 'qtab', set: { btab: k } }, d];
  return `<h2>ธนาคาร</h2><div class="fk bk">${fkTabBar([T('acct', 'บัญชี'), T('loan', 'กู้เงิน', me.loan > 0), T('stock', 'การ์ดบริษัท')], t)}${t === 'stock' ? skBody(p, st) : t === 'loan' ? bkLoan(bk, st) : bkAcct(bk, st)}</div>`;
}
const bkIn = (v, L) => `<div class="bkI"><input id="bankAmt" type="number" min="1" value="${v}" inputmode="numeric" aria-label="จำนวนเงิน"><small>LC</small></div><div class="fkChips bkQ">${L.map(([t, n]) => `<button data-m="${svJ({ fn: 'bkSet', v: n })}">${t}</button>`).join('')}</div>`;
function bkAcct(bk, st) {
  const cash = Math.floor(me.money), sav = Math.floor(me.bank), day = Math.round(Math.min(sav, bk.cap) * bk.rate);
  return `<div class="bkC"><small>เงินฝากของ <span data-raw>${esc(me.name)}</span></small><b>${sav.toLocaleString()}</b><em>${day > 0 ? `ได้ดอกเบี้ยราว ${money(day)} ทุก ${Math.round(G.dayMs / 60000)} นาที` : `ฝากไว้ได้ดอกเบี้ย ${+(bk.rate * 100).toFixed(2)}% ทุก ${Math.round(G.dayMs / 60000)} นาที`}</em><i></i></div>
    <div class="bkW"><span>เงินสดในกระเป๋า</span>${fkCoin(cash)}</div>
    <div class="fkHd"><b>จะฝากหรือถอนเท่าไหร่</b></div>${bkIn(1000, [['1,000', 1000], ['10,000', 10000], ['100,000', 100000], ['ครึ่งกระเป๋า', Math.max(1, cash >> 1)]])}
    <div class="fkBt bkB">${B('ฝากเงิน', { fn: 'bank', st, op: 'deposit' }, 'primary', !cash)}${B('ถอนเงิน', { fn: 'bank', st, op: 'withdraw' }, '', !sav)}</div>
    <div class="fkBt">${B('ฝากทั้งหมด', { fn: 'bank', st, op: 'deposit', all: cash }, 'flat', !cash)}${B('ถอนทั้งหมด', { fn: 'bank', st, op: 'withdraw', all: sav }, 'flat', !sav)}</div>
    <p class="fkTip">${hoursTxt('bank')} ดอกเบี้ยคิดจากยอดไม่เกิน ${money(bk.cap)}</p>${fkRow('💸', 'ประวัติเงินเข้าออก', '150 รายการล่าสุด', { fn: 'openLedger' })}`;
}
function bkLoan(bk, st) {
  const L = me.loan || 0, left = Math.max(0, bk.loanMax - L);
  return `<div class="bkC loan"><small>หนี้ที่เหลือ</small><b>${L.toLocaleString()}</b><em>${L ? `${bk.repayShare * 100}% ของรายได้ถูกหักใช้หนี้ให้เอง` : `กู้ได้สูงสุด ${money(bk.loanMax)}`}</em><i></i></div><div class="bkW"><span>เงินสดในกระเป๋า</span>${fkCoin(Math.floor(me.money))}</div>
    <div class="fkHd"><b>จำนวนเงิน</b></div>${bkIn(1000, [['1,000', 1000], ['5,000', 5000], ...(L ? [['หนี้ทั้งหมด', L]] : []), ...(left ? [['กู้เต็มวงเงิน', left]] : [])])}
    <div class="fkBt bkB">${B('กู้เงิน', { fn: 'bank', st, op: 'borrow' }, L ? '' : 'primary', !left)}${B('ใช้หนี้คืน', { fn: 'bank', st, op: 'repay' }, L ? 'primary' : '', !L)}</div>
    <p class="fkTip">ค่าธรรมเนียม ${bk.loanFee * 100}% ตอนกู้ ดอกเบี้ย ${bk.loanRate * 100}% ทุก ${Math.round(G.dayMs / 60000)} นาทีบนยอดหนี้</p>`;
}
// 📈 company cards: what you hold, the companies as cards; tap one = chart and trading
const skPct = v => `<em class="${v >= 0 ? 'up' : 'dn'}">${v >= 0 ? '▲' : '▼'} ${Math.abs(v).toFixed(2)}%</em>`;
// 🪜 the day's profit and the tax on the next baht of it
function skTaxBox() {
  const T = G.stockTax, d = me.stkP || 0, on = skStep(d);
  return `<div class="fkHd"><b>ภาษีกำไรต่อวัน</b><small>วันนี้กำไรแล้ว ${money(Math.round(d))}</small></div><div class="skTax">${T.map((s, i) => `<span class="${s === on ? 'on' : ''}"><b>${Math.round(s[1] * 100)}%</b><small>${s[0] ? `ไม่เกิน ${s[0].toLocaleString()}` : `เกิน ${T[i - 1][0].toLocaleString()}`}</small></span>`).join('')}</div><p class="fkTip">คิดเฉพาะกำไรส่วนที่อยู่ในแต่ละขั้น เงินต้นไม่เสียภาษี ขาดทุนไม่เสียภาษี เริ่มนับใหม่ทุกเที่ยงคืน</p>`;
}
function skBody(p, st) {
  const sk = wd?.sk; if (!sk) return '<p class="fkNo">กำลังโหลดตลาด…</p>';
  const H = me.stocks || {}, port = Object.entries(H).reduce((t, [id, [q, avg]]) => { const pr = sk.l.find(x => x[0] === id)?.[1] || 0; t.v += q * pr; t.c += q * avg; return t; }, { v: 0, c: 0 }), d = port.v - port.c;
  return `<div class="bkC card"><small>การ์ดที่ถืออยู่ตอนนี้มีค่า</small><b>${Math.round(port.v).toLocaleString()}</b><em>${port.c ? `${d >= 0 ? 'กำไร' : 'ขาดทุน'} ${money(Math.round(Math.abs(d)))} (${((port.v / port.c - 1) * 100).toFixed(1)}%)` : 'ยังไม่มีการ์ดบริษัท'}</em><i></i></div>
    <div class="fkHd"><b>บริษัทในเมือง</b><small>ราคาเปลี่ยนทุก 30 วินาที</small></div><div class="skL">${sk.l.map(([id, c, ch, sp]) => { const m = G.stocks.find(x => x.id === id), q = H[id]; return `<button data-m="${svJ({ fn: 'skOpen', id })}"><i>${m.icon}</i><span><b>${esc(m.name)}</b><small>${q ? `ถืออยู่ ${q[0].toLocaleString()} ใบ` : id}</small></span><canvas data-spark="${sp.join(',')}" width="78" height="32"></canvas><strong>${c.toFixed(2)}${skPct(ch)}</strong></button>`; }).join('')}</div>
    <p class="fkTip">ค่าธรรมเนียมซื้อขาย ${(G.stockFee[0] * 100).toFixed(2)}% ขั้นต่ำ ${money(G.stockFee[1])} ขึ้นได้ก็ลงได้ ลงทุนแต่พอดี</p>${skTaxBox()}`;
}
FKPOP.skOne = q => { const sk = wd?.sk, row = sk?.l.find(x => x[0] === q.id), m = G.stocks.find(x => x.id === q.id); if (!row) return '';
  const p = panel, st = p.st, price = row[1], hold = (me.stocks || {})[q.id], n = q.n || 60, max = Math.max(0, Math.floor((me.money - G.stockFee[1]) / (price * (1 + G.stockFee[0])))), v = +p.skq > 0 ? Math.floor(+p.skq) : Math.min(10, max) || 1, pl = hold ? (price - hold[1]) * hold[0] : 0;
  if (stockHist[q.id]?.i !== sk.i && !p['req' + sk.i + q.id]) { p['req' + sk.i + q.id] = 1; send({ t: 'stockhist', id: q.id }); }
  return `<div class="skH"><i>${m.icon}</i><span><b>${esc(m.name)}</b><small>${esc(m.desc)}</small></span><strong>${price.toFixed(2)}${skPct(row[2])}</strong></div>
    <canvas class="skChart" data-chart="${q.id}" data-n="${n}"></canvas><div class="fkChips skR">${[[30, '15 นาที'], [60, '30 นาที'], [120, '1 ชม.'], [240, '2 ชม.']].map(([k, l]) => `<button class="${n === k ? 'on' : ''}" data-m="${svJ({ fn: 'fkPopSet', set: { n: k } })}">${l}</button>`).join('')}</div>
    ${hold ? `<dl class="bgD"><div><dt>ถืออยู่</dt><dd>${hold[0].toLocaleString()} ใบ ทุนใบละ ${hold[1].toFixed(2)}</dd></div><div><dt>${pl >= 0 ? 'กำไร' : 'ขาดทุน'}</dt><dd class="${pl >= 0 ? 'ok' : 'no'}">${money(Math.round(Math.abs(pl)))} (${((price / hold[1] - 1) * 100).toFixed(1)}%)</dd></div><div><dt>ขายหมดได้เงิน</dt><dd>${money(skNet(hold[0], price, hold[1]))}</dd></div></dl>` : ''}
    <div class="bkI"><input id="skQty" type="number" min="1" value="${esc(p.skq ?? v)}" inputmode="numeric" data-price="${price}" aria-label="จำนวนใบ"><small>ใบ</small></div><p class="skC" id="skCost">${p.skq === '' ? '&nbsp;' : skCostTxt(v, price)}</p>
    <div class="fkBt ptB">${B('ซื้อ', { fn: 'stock', st, op: 'buy', id: q.id }, 'primary', !max)}${B('ขาย', { fn: 'stock', st, op: 'sell', id: q.id }, 'bad', !hold)}</div><div class="fkBt ptB">${B(`ซื้อเต็มเงิน ${max.toLocaleString()} ใบ`, { fn: 'stock', st, op: 'buy', id: q.id, qty: max }, 'flat', !max)}${B('ขายหมด', { fn: 'stock', st, op: 'sell', id: q.id, qty: hold ? hold[0] : 0 }, 'flat', !hold)}</div>`; };
Object.assign(FN, {
  ltRoll() { const e = $('#lottoIn'); if (!e) return; let k = 0; FX.play('click'); const go = () => { if (!e.isConnected) return; e.value = String(Math.floor(Math.random() * 1e6)).padStart(6, '0'); if (++k < 9) setTimeout(go, 45); else FX.play('ding'); }; go(); },
  bkSet(m) { const e = $('#bankAmt') || $('#aucWAmt'); if (e) { e.value = m.v; FX.play('click'); } },
  skOpen(m) { if (panel) delete panel.skq; FN.fkPop({ k: 'skOne', id: m.id }); },
});
// ------------------------------------------------------------------ 💸 money log = the bank's pass book
const lgSplit = t => { const m = /^(\p{Extended_Pictographic}[\u200d\ufe0f\p{Extended_Pictographic}]*)\s*(.+)$/u.exec(t || ''); return m ? [m[1], m[2]] : ['', t]; };
function ledgerHtml(p) {
  const back = p.admin ? `<div class="fkBt mlX">${B('กลับไปหน้าแอดมิน', { fn: 'open', kind: 'god' }, 'flat')}</div>` : '', R = ledgerRes;
  if (!R) return `<h2>การเงิน</h2><div class="fk mny">${fkName('การเงิน')}${back}<p class="fkNo">กำลังโหลด…</p></div>`;
  const all = (R.list || []).slice().reverse(), dayOf = t => new Date(t).toLocaleDateString('th-TH', { day: 'numeric', month: 'short' }), today = dayOf(Date.now() + clockOff), td = all.filter(e => dayOf(e[0]) === today), sum = f => td.filter(f).reduce((s, e) => s + Math.abs(e[1]), 0);
  const inc = sum(e => e[1] > 0), out = sum(e => e[1] < 0), f = p.lgf || '', L = all.filter(e => !f || (f === 'in' ? e[1] > 0 : e[1] < 0)), cats = {}; for (const e of td) if (e[1] < 0) cats[e[2]] = (cats[e[2]] || 0) - e[1];
  const top = Object.entries(cats).sort((x, y) => y[1] - x[1]).slice(0, 4); let cur = '', rows = '';
  for (const e of L) { const d = dayOf(e[0]), [ic, t] = lgSplit(e[2]); if (d !== cur) { rows += `${cur ? '</section>' : ''}<section><h4>${d === today ? 'วันนี้' : d}</h4>`; cur = d; }
    rows += `<div><i>${ic || (e[1] > 0 ? '＋' : '−')}</i><span><b>${esc(t)}${e[4] > 1 ? ` <u>×${e[4]}</u>` : ''}</b><small>${new Date(e[0]).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' })} เหลือ ${money(e[3])}</small></span><em class="${e[1] > 0 ? 'up' : 'dn'}">${e[1] > 0 ? '+' : '−'}${Math.abs(e[1]).toLocaleString()}</em></div>`; }
  return `<h2>การเงิน${R.who ? ` · ${esc(R.who)}` : ''}</h2><div class="fk mny">${fkName(R.who ? esc(R.who) : 'การเงิน')}${back}
    <div class="lgT"><small>วันนี้</small><b class="${inc >= out ? 'up' : 'dn'}">${inc >= out ? '+' : '−'}${money(Math.abs(inc - out))}</b><div><span class="up"><s style="width:${inc / (Math.max(inc, out) || 1) * 100}%"></s><small>เงินเข้า</small><b>${money(inc)}</b></span><span class="dn"><s style="width:${out / (Math.max(inc, out) || 1) * 100}%"></s><small>เงินออก</small><b>${money(out)}</b></span></div></div>
    ${top.length > 1 ? `<div class="fkHd"><b>วันนี้จ่ายไปกับอะไร</b></div><div class="lgC">${top.map(([k, v]) => `<span><b>${esc(lgSplit(k)[1])}</b><i><s style="width:${v / top[0][1] * 100}%"></s></i><small>${money(v)}</small></span>`).join('')}</div>` : ''}
    <div class="fkHd"><b>รายการ</b><small>150 รายการล่าสุด</small></div><div class="fkChips">${[['', 'ทั้งหมด'], ['in', 'เงินเข้า'], ['out', 'เงินออก']].map(([k, l]) => `<button class="${f === k ? 'on' : ''}" data-m="${svJ({ fn: 'mtab', set: { lgf: k } })}">${l}</button>`).join('')}</div>
    ${rows ? `<div class="lgB">${rows}</section></div>` : '<p class="fkNo">ยังไม่มีรายการ</p>'}</div>`;
}
// ------------------------------------------------------------------ 🏆 weekly auction (AUC, couple.js)
function aucWHtml() {
  const A = AUC, box = h => `<h2>ประมูลประจำสัปดาห์</h2><div class="fk au">${fkName('ประมูลประจำสัปดาห์')}${h}</div>`; if (!A) return box('<p class="fkNo">กำลังโหลด…</p>');
  if (!A.lot) return box('<p class="fkNo">ของประมูลชุดนี้ขายหมดแล้ว รอชุดใหม่นะ</p>');
  const up = k => Math.ceil(Math.max(A.min, (A.bid || A.min) * k) / 100) * 100, can = Math.floor(me.money) >= A.min;
  return box(`<div class="auS"><u></u><canvas data-spr="${A.spr}" width="230" height="170"></canvas><s></s><b>${esc(A.name)}</b><small>มีชิ้นเดียวในเมือง ความสบาย +${A.comfort}</small></div>
    <div class="auP"><span><small>${A.bid ? 'ราคาตอนนี้' : 'ราคาเริ่มต้น'}</small><b>${money(A.bid || A.min)}</b></span><span><small>ปิดประมูลในอีก</small><b class="qcd" data-t="${A.ends}"></b></span></div>
    ${A.by ? `<div class="auW ${A.mine ? 'me' : ''}">${pplFace(A.mine ? 'me' : pplIn(A.by), A.by)}<span><small>${A.mine ? 'คุณนำอยู่ตอนนี้' : 'คนที่นำอยู่'}</small><b data-raw>${esc(A.by)}</b></span></div>` : '<p class="fkNo">ยังไม่มีใครเสนอราคา เป็นคนแรกได้เลย</p>'}
    ${A.mine ? '<p class="fkTip">ถ้ามีคนแซง เงินคืนให้ทันที แล้วกลับมาเสนอใหม่ได้</p>' : `<div class="fkHd"><b>เสนอราคาของคุณ</b><small>มีเงิน ${money(me.money)}</small></div><div class="bkI"><input id="aucWAmt" type="number" inputmode="numeric" min="${A.min}" step="100" value="${A.min}" aria-label="ราคาที่เสนอ"><small>LC</small></div>
    <div class="fkChips bkQ">${[['ขั้นต่ำ', A.min], ['+10%', up(1.1)], ['+25%', up(1.25)], ['+50%', up(1.5)]].map(([t, v]) => `<button data-m="${svJ({ fn: 'bkSet', v })}">${t}</button>`).join('')}</div><div class="fkBt auB">${B('เสนอราคา', { fn: 'aucWBid' }, 'primary', !can)}</div>${can ? '' : `<p class="fkTip">ต้องมีเงินอย่างน้อย ${money(A.min)}</p>`}<p class="fkTip">เงินถูกหักตอนเสนอ ถ้ามีคนแซงได้คืนทันที</p>`}`);
}
