'use strict';
/* 🏮 the market street in the phone (23 Dec, user-set: pretty and fun to use): every stall is drawn as the stall it is in town, its owner behind the counter and the goods on it with their price tags.
   Two tabs: walk the street (buy) and my own stall (goods, sign, awning, what it earned). Tap a thing = the closer look (FKPOP, people.js).
   (part of game.js: the server puts this file back at its `//#part stallview.js` line, inside game.js's wrapper) Look = the "👥 Phone windows" block at the end of style.css · rules = server/stalls.js */
const ST_MAX = 3, ST_FEE = .97, stTh = id => (me.stallThemeDefs || []).find(t => t.id === id);
const stSell = () => Object.entries(me.inv || {}).filter(([id, q]) => q > 0 && mkCan(id) && !LOCKS.has(id)).sort((a, b) => mkRef(b[0]) * b[1] - mkRef(a[0]) * a[1]);
// one stall: s = { theme, sign, name, f: face, items } · slot(i) = what stands on place i of the counter
const stBox = (s, slots, x = {}) => `<div class="stl th-${esc(s.theme || 'classic')} ${x.c || ''}"><i class="stlIn"></i>${pplPic({ L: [{ f: s.f || {}, x: 50 }], h: 1.02, d: .2, c: 'stlW' })}<canvas class="stlF" data-stl="${esc(s.theme || 'classic')}"></canvas>
  <b class="stlN" ${x.raw === 0 ? '' : 'data-raw'}>${esc(s.sign)}</b><span class="stlO" data-raw>${esc(s.name)}</span><div class="stlG">${slots.join('')}</div></div>`;
const stGood = (x, m, tag = '') => `<button class="stlI" data-m="${svJ(m)}" aria-label="${esc(G.items[x.item]?.name || '')}">${tag ? `<u>${tag}</u>` : ''}<span class="svPic">${mkPic(x.item)}</span><i>×${x.qty > 999 ? '999+' : x.qty}</i><em>${money(x.price)}</em></button>`;
const stFree = m => `<button class="stlI fr" data-m="${svJ(m)}" aria-label="วางของ"><span class="svPic"><b>+</b></span><em>วางของ</em></button>`;
const stMeBox = (sign, slots, o = {}) => stBox({ theme: o.theme || me.stallTheme || 'classic', sign, name: me.name, f: pplMe() }, slots, o);
function stSales(book) {   // what this stall sold since it was opened (only its owner gets these numbers)
  if (!book?.units) return ''; const fee = book.gross - book.net;
  return `<div class="stSum"><span><small>ขายได้แล้ว ${book.units} ชิ้น</small><b>+${money(book.net)}</b></span><em>หักค่าแผงแล้ว ${money(fee)}</em></div>${book.recent.length ? `<div class="stLog">${book.recent.map(r => `<span><b>${esc(tr(G.items[r.item]?.name || r.item))} ×${r.qty}</b><i>+${money(r.net)}</i></span>`).join('')}</div>` : ''}`;
}
const stHot = mine => { const L = (wd?.hot || []).filter(h => G.items[h.id]).slice(0, 4); return L.length ? `<div class="fkHd"><span><b>วันนี้คนซื้ออะไรกัน</b></span></div><div class="stHot">${L.map(h => { const n = me.inv?.[h.id] || 0, sell = mine && n && mkCan(h.id); return `<button data-m="${svJ(sell ? { fn: 'fkPop', k: 'stAdd', id: h.id } : { fn: 'hotPick', q: G.items[h.id].name })}"><span class="svPic">${mkPic(h.id)}</span><b>${esc(G.items[h.id].name)}</b><small>${sell ? `คุณมี ${n}` : `ขายไป ${h.q}`}</small></button>`; }).join('')}</div>` : ''; };
const stIdea = open => { const L = stSell().slice(0, 4); return L.length ? `<div class="fkHd"><span><b>ในกระเป๋าคุณมีของน่าขาย</b><small>ราคาตลาดตอนนี้ หักค่าแผงแล้ว</small></span></div><div class="stHot">${L.map(([id, n]) => `<button data-m="${svJ(open ? { fn: 'fkPop', k: 'stAdd', id } : { fn: 'svTab', k: 'tab', v: 'mine' })}"><span class="svPic">${mkPic(id)}</span><b>${esc(G.items[id].name)}</b><small>×${n}</small><em>${money(Math.floor(mkRef(id) * ST_FEE) * n)}</em></button>`).join('')}</div>` : ''; };
function stallsPanel(p) {
  const V = window.STALLSV, bar = on => fkTabBar([['walk', '🏮', 'เดินตลาด', { fn: 'svTab', k: 'tab', v: 'walk' }], ['mine', '🧺', 'แผงของฉัน', { fn: 'svTab', k: 'tab', v: 'mine' }, V?.sales?.units && on !== 'mine']], on);
  if (!V) return `<h2>แผงลอย</h2><div class="fk n5">${bar('walk')}<p class="fkNo">กำลังเดินไปที่ตลาด…</p></div>`;
  const mine = V.mine, tab = p.tab || 'walk', L = V.list.filter(s => s.l !== mine?.l).sort((a, b) => (b.l === p.at) - (a.l === p.at)), need = mkNeeds();
  let body;
  if (tab === 'mine') {
    const free = ST_MAX - (mine?.items.length || 0), th = stTh(me.stallTheme || 'classic');
    const slots = Array.from({ length: ST_MAX }, (_, i) => mine?.items[i] ? stGood(mine.items[i], { fn: 'fkPop', k: 'stMine', id: mine.items[i].id }) : stFree(mine ? { fn: 'fkPop', k: 'stAdd' } : { fn: 'fkPop', k: 'stSign' }));
    body = stMeBox(mine?.sign || tr('แผงของ') + ' ' + me.name, slots, mine ? {} : { c: 'dim' })
      + (mine ? (mine.items.length ? '' : '<p class="stTip">แตะช่องว่างบนแผง เลือกของจากกระเป๋ามาวางขาย</p>') + stSales(V.sales)
        : V.atSq ? `<div class="stGo"><b>เปิดแผงตรงนี้ได้เลย</b><p>คนทั้งเมืองเห็นป้ายของคุณ และซื้อผ่านมือถือได้</p><div class="fkBt"><button class="primary" data-m="${svJ({ fn: 'fkPop', k: 'stSign' })}">ตั้งแผง</button></div></div>`
        : `<div class="stGo"><b>ตั้งแผงได้ที่จัตุรัสกลางเมือง</b><p>ไปยืนแถวลานน้ำพุ แล้วเปิดหน้านี้อีกครั้ง</p><div class="fkBt"><button class="primary" data-m="${svJ({ fn: 'guide', key: 'square' })}">พาไปจัตุรัส</button></div></div>`)
      + `<div class="stTool">${mine ? fkRow('✏️', 'เปลี่ยนชื่อป้าย', '', { fn: 'fkPop', k: 'stSign' }) : ''}${fkRow(th?.icon || '🎨', 'เปลี่ยนลายแผง', esc(th?.name || ''), { fn: 'fkPop', k: 'stTheme' })}${mine ? fkRow('📦', 'เก็บแผง', mine.items.length ? 'ของที่เหลือกลับเข้ากระเป๋า' : '', { t: 'stall', op: 'close' }) : ''}</div>`
      + (free ? stIdea(!!mine) : '') + stHot(1) + `<details class="elR"><summary>เรื่องที่ควรรู้</summary><p>วางได้ ${ST_MAX} อย่าง ราคาไม่เกิน 5 เท่าของราคาปกติ</p><p>ขายที่แผงได้เงิน 97% ส่วนตลาดกลางได้ 92%</p><p>ออกจากเกมแล้วแผงเก็บเอง ของกลับเข้ากระเป๋าครบ</p></details>`;
  } else {
    body = L.length ? `<div class="fkHd"><span><b>แผงที่เปิดอยู่ตอนนี้</b><small>แตะของที่อยากได้</small></span><em>${L.length} แผง</em></div><div class="stSt">${L.map(s => stBox(s, s.items.slice(0, ST_MAX).map(x => stGood(x, { fn: 'fkPop', k: 'stBuy', l: s.l, id: x.id }, need.has(x.item) ? 'ต้องใช้' : '')))).join('')}</div>`
      : `<div class="stSt">${stMeBox(tr('แผงแรกของวัน'), Array(ST_MAX).fill('<span class="stlI fr"><span class="svPic"></span></span>'), { c: 'dim' })}</div><div class="stGo"><b>ตอนนี้ยังไม่มีใครตั้งแผง</b><p>เปิดเป็นคนแรก ของคุณจะได้อยู่แผงเดียวทั้งตลาด</p><div class="fkBt"><button class="primary" data-m="${svJ({ fn: 'svTab', k: 'tab', v: 'mine' })}">${mine ? 'ไปดูแผงของฉัน' : 'ตั้งแผงของฉัน'}</button></div></div>${mine ? '' : stIdea()}`;
    body += stHot();
  }
  return `<h2>แผงลอย</h2><div class="fk n5">${bar(tab)}${body}</div>`;
}
// ------------------------------------------------------------------ the closer looks
const stLine = (s, sub) => `<div class="mkWho"><div>${pplFace(s.f, s.name)}<span><b data-raw>${esc(s.name)}</b><small data-raw>${esc(s.sign)}</small></span>${sub}</div></div>`;
function stTotal(owner, x, n) {   // the buy button: what it costs, and the same words the server checks
  const max = Math.min(50, x.qty), k = Number.isInteger(n) && n >= 1 && n <= max ? n : 1, sum = k * x.price, have = Math.max(0, Math.round(me.money)) + Math.floor(me.bank || 0);
  return { k, max, sum, lack: Math.max(0, sum - have), m: { t: 'stall', op: 'buy', owner, id: x.id, qty: k, price: x.price, item: x.item } };
}
FKPOP.stBuy = q => {
  const s = window.STALLSV?.list.find(s => s.l === q.l), x = s?.items.find(x => x.id === q.id); if (!x) return ''; const T = stTotal(s.l, x, q.n), have = me.inv?.[x.item] || 0, step = (v, off, t, c = '') => `<button class="${c}" data-m="${svJ({ fn: 'fkPopSet', set: { n: v } })}" ${off ? 'disabled' : ''} ${c ? '' : `aria-label="${t}"`}>${c ? t : t === 'ลด' ? '−' : '+'}</button>`;
  return `${mkHead(x.item, `<span>เหลือ ${x.qty} ชิ้น</span>${mkNeeds().get(x.item) ? `<span class="nd">ใช้ใน${mkNeeds().get(x.item)}</span>` : ''}${have ? `<span>มีแล้ว ${have} ชิ้น</span>` : ''}`)}${mkFx(x.item)}</div>${stLine(s, `<em>${money(x.price)}</em>`)}
    <div class="mkBox">${T.max > 1 ? `<div class="mkSt">${step(T.k - 1, T.k < 2, 'ลด')}<b>${T.k}</b>${step(T.k + 1, T.k >= T.max, 'เพิ่ม')}${[5, 10].filter(v => v <= T.max).map(v => step(v, 0, '×' + v, 'w')).join('')}</div>` : ''}${T.lack ? `<p class="mkLa">เงินยังขาดอีก ${money(T.lack)}</p>` : ''}
      <div class="fkBt"><button class="primary" data-sure="1" data-m="${svJ(T.m)}" ${T.lack ? 'disabled' : ''}>ซื้อ ${T.k > 1 ? `${T.k} ชิ้น ` : ''}${money(T.sum)}</button></div></div>`;
};
FKPOP.stMine = q => { const x = window.STALLSV?.mine?.items.find(x => x.id === q.id); return x ? `${mkHead(x.item, `<span>เหลือ ${x.qty} ชิ้น</span><span>ชิ้นละ ${money(x.price)}</span>`)}<p>ขายหมดได้ ${money(Math.floor(x.price * ST_FEE) * x.qty)}</p></div><div class="mkBox"><div class="fkBt"><button data-m="${svJ({ t: 'stall', op: 'rem', id: x.id })}">เก็บคืนกระเป๋า</button></div></div>` : ''; };
FKPOP.stAdd = q => {
  if (!window.STALLSV?.mine) return ''; const id = me.inv?.[q.id] && mkCan(q.id) ? q.id : '', L = stSell();
  if (!id) return `<div class="mdX"><b>จะวางอะไรขาย</b><p>${L.length ? 'เรียงจากของที่ขายได้เงินมากสุด' : 'ยังไม่มีของในกระเป๋าที่ขายได้ ลองไปตกปลาหรือเก็บผักก่อน'}</p></div><div class="mkPk">${L.slice(0, 40).map(([k, n]) => `<button data-m="${svJ({ fn: 'fkPopSet', set: { id: k } })}"><span class="svPic">${mkPic(k)}</span><b>${esc(G.items[k].name)}</b><small>×${n}</small></button>`).join('')}</div>`;
  const n = me.inv[id], top = G.items[id].base * 5;
  return `${mkHead(id, `<span>มี ${n} ชิ้น</span><span>ราคาตลาดราว ${money(mkRef(id))}</span>`)}</div><div class="mkBox"><label>วางกี่ชิ้น</label>${mkStep(id, n, n)}<label>ชิ้นละ <small>ไม่เกิน ${money(top)}</small></label><div class="mkSt"><button data-m="${svJ({ fn: 'mkAdj', f: 'lp_' + id, k: .9 })}" aria-label="ลด 10%">−</button><input id="lp_${id}" type="number" inputmode="numeric" min="1" max="${top}" value="${Math.min(top, mkRef(id))}"><button data-m="${svJ({ fn: 'mkAdj', f: 'lp_' + id, k: 1.1, top })}" aria-label="เพิ่ม 10%">+</button><button class="w" data-m="${svJ({ fn: 'mkAdj', f: 'lp_' + id, set: Math.min(top, mkRef(id)) })}">ราคาตลาด</button></div>
    <p class="mkLa" id="stNet"></p><div class="fkBt"><button class="primary" id="stPut" data-m="${svJ({ fn: 'stPut', id })}">วางบนแผง</button></div></div>`;
};
const ST_SIGNS = ['ผักสดจากไร่', 'ปลาสดวันนี้', 'ของดีราคาถูก', 'อาหารอร่อย', 'ของหายาก'];
FKPOP.stSign = () => { const s = window.STALLSV?.mine, v = s?.sign || tr('แผงของ') + ' ' + me.name; return `<div class="mdX"><b>${s ? 'เปลี่ยนชื่อป้าย' : 'ตั้งชื่อป้าย'}</b><p>ชื่อนี้อยู่บนแผงของคุณ ทุกคนที่เดินผ่านเห็น</p></div><div class="mkBox"><input id="stSign" type="text" maxlength="24" value="${esc(v)}" autocomplete="off"><div class="fkChips stSg">${ST_SIGNS.map(t => `<button data-m="${svJ({ fn: 'stSay', v: tr(t) })}">${t}</button>`).join('')}</div>${window.STALLSV?.atSq ? '' : '<p class="mkLa">ต้องอยู่แถวลานน้ำพุที่จัตุรัสก่อนนะ</p>'}<div class="fkBt"><button class="primary" data-m="${svJ({ fn: 'stOpen' })}" ${window.STALLSV?.atSq ? '' : 'disabled'}>${s ? 'ใช้ชื่อนี้' : 'ตั้งแผงเลย'}</button></div></div>`; };
FKPOP.stTheme = q => {
  const D = me.stallThemeDefs || [], own = me.stallThemes || ['classic'], cur = me.stallTheme || 'classic', t = stTh(q.id) || stTh(cur) || D[0]; if (!t) return ''; const has = own.includes(t.id), gem = t.cur === 'gem', lack = has ? 0 : Math.max(0, t.cost - (gem ? me.gems || 0 : me.money + (me.bank || 0))), price = gem ? fkGem(t.cost) : fkCoin(t.cost);
  return `<div class="stPv">${stMeBox(window.STALLSV?.mine?.sign || tr('แผงของ') + ' ' + me.name, Array(ST_MAX).fill(''), { theme: t.id })}</div><div class="mdX"><b>${esc(t.name)}</b></div><div class="stThs">${D.map(d => `<button class="${d.id === t.id ? 'on' : ''}" data-m="${svJ({ fn: 'fkPopSet', set: { id: d.id } })}" aria-label="${esc(d.name)}"><i style="background-position:${STALL_TH.indexOf(d.id) / (STALL_TH.length - 1) * 100}% 0"></i><small>${d.id === cur ? 'ใช้อยู่' : own.includes(d.id) ? 'มีแล้ว' : d.cur === 'gem' ? `💎${d.cost}` : money(d.cost)}</small></button>`).join('')}</div>
    <div class="mkBox"><div class="fkBt"><button class="primary" data-sure="1" data-m="${svJ({ t: 'stalltheme', id: t.id })}" ${t.id === cur || lack ? 'disabled' : ''}>${t.id === cur ? 'ใช้ลายนี้อยู่' : has ? 'ใช้ลายนี้' : lack ? `ขาดอีก ${gem ? fkGem(lack) : fkCoin(lack)}` : `ซื้อ ${price}`}</button></div></div>`;
};
// ------------------------------------------------------------------ drawing the stall: assets/stalls.webp (one frame a theme, 144 × 156 at 2x), taken apart so it fits any width: both ends stay, the awning's stripes repeat, posts and planks grow
let ST_IMG = null; const ST_L = 49, ST_R = 79, ST_ROWS = [[0, 100, 0], [90, 91, 1], [100, 126, 0], [128, 141, 2], [141, 156, 0]];   // rows of the picture: from, to, 0 = as it is, 1 = post (as tall as needed), 2 = planks (× 1.9)
function stDraw(c) {
  if (!c.isConnected) return; const w = c.clientWidth, h = c.clientHeight, im = ST_IMG ||= Object.assign(new Image(), { src: 'assets/stalls.webp?v=2' });
  if (!im.naturalWidth || !w) return void ((c._n = (c._n || 0) + 1) < 160 && setTimeout(() => stDraw(c), 90));
  const z = parseFloat(getComputedStyle(c).getPropertyValue('--z')) || 1.15, W = Math.round(w / z), H = Math.round(h / z), q = im.naturalWidth / 576, g = (c.width = W * q, c.height = H * q, c.getContext('2d')), f = Math.max(0, STALL_TH.indexOf(c.dataset.stl)) * 144, mid = W - ST_L - (144 - ST_R), n = Math.max(1, Math.round(mid / (ST_R - ST_L))), grow = [0, H - 100 - 26 - 25 - 15, 25];
  g.scale(q, q); g.imageSmoothingEnabled = false; let y = 0;
  for (const [a, b, k] of ST_ROWS) { const dh = k ? grow[k] : b - a, bit = (sx, sw, dx, dw) => g.drawImage(im, ((k === 1 ? 0 : f) + sx) * q, a * q, sw * q, (b - a) * q, Math.round(dx), y, Math.round(dx + dw) - Math.round(dx), dh); if (dh <= 0) continue;
    if (k !== 1) for (let i = 0; i < n; i++) bit(ST_L, ST_R - ST_L, ST_L + mid * i / n, mid / n); bit(0, ST_L, 0, ST_L); bit(ST_R, 144 - ST_R, W - (144 - ST_R), 144 - ST_R); y += dh; }
}
function stBind(root) {   // (called by bindPanel)
  root.querySelectorAll('canvas[data-stl]').forEach(stDraw);
  const net = root.querySelector('#stNet'); if (!net) return; const id = panel.pop?.id, q = root.querySelector('#lq_' + id), p = root.querySelector('#lp_' + id), bt = root.querySelector('#stPut'); if (!q || !p) return;
  const live = () => { const r = stNet(+q.value, +p.value, me.inv?.[id] || 0, G.items[id].base * 5); bt.disabled = !r; net.innerHTML = r ? `ขายหมดได้ <b>${money(r)}</b>` : 'จำนวนหรือราคาไม่ถูกต้อง'; };
  q.oninput = p.oninput = live; mkBind.live = live; live();
}
const stNet = (n, p, have, top) => Number.isInteger(n) && Number.isInteger(p) && n >= 1 && n <= have && p >= 1 && p <= top ? Math.floor(p * ST_FEE) * n : 0;   // what the whole lot brings, sold one by one; 0 = these numbers won't do
function stallsNew(m) {   // the server's answer (network.js)
  const was = window.STALLSV?.mine; window.STALLSV = m; if (panel?.kind !== 'stalls') return; const k = panel.pop?.k;
  if (k === 'stAdd' && (m.mine?.items.length || 0) > (was?.items.length || 0) || k === 'stSign' && m.mine && m.mine.sign !== was?.sign || k === 'stSign' && m.mine && !was) { panel.pop = null; panel.tab = 'mine'; }
  refreshPanel();
}
Object.assign(FN, {
  openStalls(m) { send({ t: 'stall', op: 'list' }); openPanel({ kind: 'stalls', at: m?.at || '' }); },
  stOpen() { const v = $('#stSign')?.value || '', s = window.STALLSV?.mine; if (s && s.sign === v.trim()) return FN.fkPop({}); send({ t: 'stall', op: 'open', sign: v }); },
  stSay(m) { const i = $('#stSign'); if (i) i.value = m.v; },
  stPut(m) { send({ t: 'stall', op: 'add', item: m.id, qty: +($('#lq_' + m.id)?.value || 0), price: +($('#lp_' + m.id)?.value || 0) }); },
});
