'use strict';
/* 🏪 the central market (23 Dec, user-set: pretty and fun to use; was a case in gang.js): the same shop front as every other shop (shopview.js) with เจ๊ศรี behind the counter, the players' goods on the shelves, one closer look for buying, one for selling.
   Selling shows what each way really pays before you tap: to players (92% of the price), to somebody who asked for it, to the keeper at once. Rules: server/market.js, server/bids.js. Look = public/css/market.css
   (part of game.js: the server puts this file back at its `//#part market.js` line, inside game.js's wrapper) */
const MK_NET = .92, MK_MAX = 8;                     // the market keeps 8%; at most 8 listings at a time (server)
let MKB = null, MKB_ASK = '';                       // the price list of the piece you are looking at
const mkOf = id => wd?.mk?.[id] || {}, mkSig = id => `${id}|${mkOf(id).n || 0}|${mkOf(id).best || 0}`;
const mkMine = id => (me.listings || []).filter(L => L.item === id).reduce((t, L) => t + L.qty, 0), mkN = id => Math.max(0, (mkOf(id).n || 0) - mkMine(id));   // pieces other players sell
const mkRef = id => Math.max(1, Math.round(mkOf(id).ref || G.items[id].base)), mkNpc = id => me.npcp?.[id] || mkOf(id).npc || 0;
const mkNpcSum = (id, n) => { let p = mkNpc(id) * (mkOf(id).bp ? .5 : 1), t = 0; for (let i = 0; i < n; i++) { t += p; p *= .985; } return Math.round(t); };   // เจ๊ศรี pays 1.5% less for each next piece (server: sell), and half while a player is asking for it
const mkCan = id => { const it = G.items[id]; return it && !it.egg && !it.nosell && it.base > 0; };
const mkPic = id => { const it = G.items[id] || {}; return it.kind === 'fish' && !it.img && it.spr ? `<img class="svIm" src="assets/fish/s/${id}.webp" alt="" loading="lazy" onerror="this.outerHTML=svFb('${id}')">` : it.pa !== undefined ? `<span class="mkIc">${itemIco(id, 78, 62)}</span>` : svIco(id); };
window.svFb = id => `<span class="mkIc">${itemIco(id, 78, 62)}</span>`;
// what a quest or a story wants from you right now: item id -> why
function mkNeeds() {
  const o = new Map(), add = (s, t) => { for (const [id, q] of [...s?.item ? [[s.item, s.n || s.qty || 1]] : [], ...s?.items || []]) if (G.items[id] && !o.has(id) && (me.inv?.[id] || 0) < (q || 1)) o.set(id, t); }, L = x => Array.isArray(x) ? x : x?.list || [];
  if (MSV?.step && !MSV.end) add(MSV.step, 'เนื้อเรื่อง');
  for (const s of STORIES || []) if (s.state === 'on') add(s.step, 'ชาวเมือง');
  for (const q of [...L(me.quests), ...L(me.wquests)]) if (!q.done && q.item && G.items[q.item] && !o.has(q.item)) o.set(q.item, 'เควส');
  return o;
}
// a piece on the shelf: the picture opens the closer look, the button does the obvious thing
const mkCard = (id, k, o) => { const g = itemGrade(id); return `<div class="svK${g > 1 ? ' r' + g : ''}"><button class="svLk" data-m="${svJ({ fn: 'fkPop', k, id })}"><span class="svPic">${mkPic(id)}</span>${o.tag ? `<i class="svNw ${o.tc || 'ok'}">${o.tag}</i>` : ''}${o.n ? `<i class="svCt">×${o.n > 999 ? '999+' : o.n}</i>` : ''}<b>${esc(G.items[id].name)}</b><span class="svS">${o.sub || ''}</span></button>${o.btn}</div>`; };
const mkSt = () => panel?.kind === 'market' && panel.st || 'market';   // the closer looks open in other windows too (marketlink.js): the market itself does the work
function mkBuyBtn(id) {
  const c = mkOf(id).best, m = svJ({ fn: 'fkPop', k: 'mkBuy', id }); if (!mkN(id)) return `<button class="svB alt" data-m="${svJ({ fn: 'fkPop', k: 'mkBid', id })}">ประกาศหา</button>`;
  return me.money < c ? `<button class="svB no" style="--p:${Math.floor(100 * me.money / c)}%" data-m="${m}">${money(c)}</button>` : c < SV_BIG ? `<button class="svB" data-m="${svJ({ t: 'act', st: panel?.st || 'market', a: 'buy', item: id, qty: 1 })}">${money(c)}</button>` : `<button class="svB" data-m="${m}">${money(c)}</button>`;
}
function marketPanel(p) {
  const st = p.st || 'market', tab = ['buy', 'sell', 'bid', 'mine'].includes(p.tab) ? p.tab : 'buy', cat = p.cat || 'all', q = (p.q || '').trim().toLowerCase(), find = p.find || !!q, keeper = STAFF_AT[st] || STAFF_AT.market, L = me.listings || [], bids = me.bids || [];
  const en = window.LT_LANG === 'en', nm = it => it.name.toLowerCase() + (en ? ' ' + String(tr(it.name)).toLowerCase() : ''), match = id => { const it = G.items[id]; return (cat === 'all' || it.kind === cat) && (!q || nm(it).includes(q) || id.includes(q) || buffTxt(id).includes(q)); };
  const talk = p.ph || !keeper ? '' : ` data-m="${svJ({ fn: 'svTalk', st })}"`, tb = (ic, l, m, on) => `<button class="svTb${on ? ' on' : ''}" data-m="${svJ(m)}" aria-label="${l}">${ic}</button>`, stock = Object.keys(wd?.mk || {}).filter(id => G.items[id] && mkN(id) > 0);
  const say = tab === 'sell' ? 'วางขายให้ผู้เล่นได้ราคาดีกว่าขายให้เจ๊เยอะเลยนะ' : tab === 'bid' ? 'มีของที่เขาหากันอยู่ไหมจ๊ะ ขายได้ทันทีเลย' : tab === 'mine' ? 'เจ๊เฝ้าแผงให้ ออกจากเกมไปก็ยังขายได้จ้ะ' : stock.length ? `วันนี้มีของ ${stock.length} อย่าง เดินดูให้ทั่วก่อนนะ` : unmood(keeper?.line(me).trim() || '');
  const chips = `<div class="mkCh"><div class="svCs">${[['all', 'ทั้งหมด'], ...Object.entries(G.cats)].map(([k, l]) => `<button class="${cat === k ? 'on' : ''}" data-m="${svJ({ fn: 'mtab', set: { cat: k } })}">${l}</button>`).join('')}</div></div>`;
  const search = find ? `<div class="mkQ"><input id="mSearch" type="search" placeholder="ชื่อของ หรือผลของอาหาร เช่น วิ่งเร็ว" value="${esc(p.q || '')}" autocomplete="off" enterkeyhint="search"><button class="svCx" data-m="${svJ({ fn: 'mkFind' })}">ยกเลิก</button></div><div class="mkCh"><div class="svCs">${Object.values(G.buffs || {}).map(b => `<button class="${p.q === b.name ? 'on' : ''}" data-m="${svJ({ fn: 'mtab', set: { q: p.q === b.name ? '' : b.name } })}">${b.icon} ${b.name}</button>`).join('')}</div></div>` : '';
  const none = (t, s, b) => `<div class="mkNo"><b>${t}</b>${s ? `<p>${s}</p>` : ''}${b || ''}</div>`, go = (l, m) => `<button class="svB wide" data-m="${svJ(m)}">${l}</button>`, hd = (t, s = '') => `<div class="mkHd"><b>${t}</b>${s ? `<small>${s}</small>` : ''}</div>`, grid = h => `<div class="svG sh_wood">${h}</div>`;
  let body = '';
  if (tab === 'buy') {
    const need = mkNeeds(), grp = id => need.has(id) ? 0 : G.items[id].fam ? G.items[id].fam === me.career ? 2 : 3 : 1;   // what you need now, then goods, then the parts of your own career
    const ids = Object.keys(G.items).filter(id => match(id) && (mkN(id) > 0 || mkMine(id) > 0 || q && mkCan(id) && !G.items[id].menu && G.items[id].base < 1000)).sort((x, y) => !mkN(x) - !mkN(y) || grp(x) - grp(y) || (grp(x) > 1 ? String(G.items[x].fam).localeCompare(G.items[y].fam) || G.items[y].pr - G.items[x].pr : mkOf(x).best - mkOf(y).best));
    const hot = !q && cat === 'all' ? (wd?.hot || []).filter(h => G.items[h.id]).slice(0, 3) : [];
    body = search + chips + (hot.length ? `${hd('ขายดีวันนี้')}<div class="mkHot">${hot.map((h, i) => `<button data-m="${svJ({ fn: 'fkPop', k: 'mkBuy', id: h.id })}"><u>${i + 1}</u><span class="svPic">${mkPic(h.id)}</span><b>${esc(G.items[h.id].name)}</b><small>ขายไป ${h.q} ชิ้น</small></button>`).join('')}</div>` : '')
      + (ids.length ? (hot.length ? hd('ของบนแผง', `${ids.filter(mkN).length} อย่าง`) : '') + grid(ids.map(id => mkCard(id, 'mkBuy', { tag: need.get(id) || (mkMine(id) ? 'ของคุณ' : ''), tc: need.has(id) ? 'ok' : 'my', n: mkN(id), sub: mkN(id) ? eatText(G.items[id].eat || {}) || buffTxt(id) || `มี ${mkN(id)} ชิ้น` : mkMine(id) ? `คุณวางไว้ ${mkMine(id)} ชิ้น` : 'ยังไม่มีคนขาย', btn: !mkN(id) && mkMine(id) ? `<button class="svB do" data-m="${svJ({ fn: 'svTab', k: 'tab', v: 'mine' })}">ดูแผงของฉัน</button>` : mkBuyBtn(id) })).join(''))
        : q ? none('ไม่เจอของที่ค้นหา', 'ลองพิมพ์คำสั้นลง หรือเปลี่ยนหมวดด้านบน') : none(cat === 'all' ? 'ตอนนี้ยังไม่มีใครวางขาย' : 'หมวดนี้ยังไม่มีใครวางขาย', 'มาเป็นเจ้าแรกของวันกันไหม', go('เอาของในกระเป๋ามาขาย', { fn: 'svTab', k: 'tab', v: 'sell' })));
  } else if (tab === 'sell') {
    const bag = Object.entries(me.inv || {}).filter(([id, n]) => n > 0 && G.items[id] && mkCan(id)), inv = bag.filter(([id]) => match(id)).sort((x, y) => !!mkOf(y[0]).bp - !!mkOf(x[0]).bp || mkRef(y[0]) * y[1] - mkRef(x[0]) * x[1]), all = bag.reduce((t, [id, n]) => t + (LOCKS.has(id) ? 0 : mkNpcSum(id, Math.min(n, 500))), 0);
    body = bag.length ? `<div class="mkSum"><span class="mkIc"><img src="assets/hud/bag.webp?v=d1" alt="" onerror="this.remove()"></span><span><small>ขายให้เจ๊ศรีทั้งกระเป๋า ได้ทันที</small><b>ราว ${money(Math.round(all))}</b></span></div>${search}${chips}${inv.length ? grid(inv.map(([id, n]) => mkCard(id, 'mkSell', { tag: LOCKS.has(id) ? 'ล็อกอยู่' : mkOf(id).bp ? 'มีคนหา' : '', tc: LOCKS.has(id) ? 'my' : 'ok', n, sub: `เจ๊ให้ชิ้นละ ${money(mkNpcSum(id, 1))}`, btn: `<button class="svB do" data-m="${svJ({ fn: 'fkPop', k: 'mkSell', id })}">ขาย</button>` })).join('')) : none('ไม่มีของในหมวดนี้', 'เลือกหมวดอื่นด้านบน')}`
      : none('กระเป๋ายังไม่มีของขาย', 'ตกปลา ปลูกผัก หรือทำอาหาร แล้วเอามาขายที่นี่ได้เลย');
  } else if (tab === 'bid') {
    const open = Object.entries(wd?.mk || {}).filter(([id, v]) => v.bp && G.items[id]).sort((x, y) => (me.inv[y[0]] > 0) - (me.inv[x[0]] > 0) || y[1].bp * y[1].bn - x[1].bp * x[1].bn);
    body = `<div class="mkAsk"><span><b>หาของที่ไม่มีใครขาย?</b><small>ตั้งราคาไว้ ใครมีของกดขายให้คุณได้ทันที แม้คุณไม่อยู่</small></span><button class="svB" data-m="${svJ({ fn: 'fkPop', k: 'mkBid' })}">ประกาศหา</button></div>${hd('ผู้เล่นกำลังหา', open.length ? `${open.length} อย่าง` : '')}${open.map(([id, v]) => { const n = LOCKS.has(id) ? 0 : me.inv[id] || 0, k = Math.min(n, v.bn);
      return `<div class="mkR${n ? ' hot' : ''}"><span class="svPic">${mkPic(id)}</span><span><b>${esc(G.items[id].name)}</b><small>ให้ชิ้นละ <em>${money(v.bp)}</em> · อยากได้ ${v.bn} ชิ้น</small>${n ? `<small class="ok">คุณมี ${n} ชิ้น ได้ราว ${money(Math.floor(k * v.bp * MK_NET))}</small>` : ''}</span>${n ? `<button class="svB" data-m="${svJ({ t: 'act', st, a: 'fill', item: id, qty: n })}">ขายให้</button>` : ''}</div>`; }).join('') || none('ตอนนี้ยังไม่มีใครหาของ', 'ลองประกาศหาของที่คุณอยากได้ดู')}`;
  } else {
    const day = 864e5, left = x => { const d = Math.max(0, x.t + 7 * day - (Date.now() + clockOff)); return d >= day ? `เหลือ ${Math.floor(d / day)} วัน` : `เหลือ ${Math.max(1, Math.floor(d / 36e5))} ชม.`; };
    body = `${hd('ของที่วางขายอยู่', `${L.length}/${MK_MAX} ช่อง`)}${L.map(x => `<div class="mkR"><span class="svPic">${mkPic(x.item)}<i class="svCt">×${x.qty}</i></span><span><b>${esc(G.items[x.item]?.name || x.item)}</b><small>ชิ้นละ <em>${money(x.price)}</em>${x.t ? ` · ${left(x)}` : ''}</small><small class="ok">ขายหมดได้ ${money(Math.floor(x.price * MK_NET) * x.qty)}</small></span><button class="svB warn" data-m="${svJ({ t: 'act', st, a: 'unlist', id: x.id })}">เก็บคืน</button></div>`).join('')}
      ${L.length < MK_MAX ? `<button class="mkFree" data-m="${svJ({ fn: 'svTab', k: 'tab', v: 'sell' })}"><b>+</b><span>${L.length ? `ว่างอีก ${MK_MAX - L.length} ช่อง` : 'แผงของคุณยังว่าง'}<small>แตะเพื่อเลือกของในกระเป๋ามาวางขาย</small></span></button>` : ''}
      ${bids.length ? hd('ของที่ประกาศหาอยู่') + bids.map(b => `<div class="mkR"><span class="svPic">${mkPic(b.item)}<i class="svCt">×${b.qty}</i></span><span><b>${esc(G.items[b.item]?.name || b.item)}</b><small>ให้ชิ้นละ <em>${money(b.price)}</em></small><small>กันเงินไว้ ${money(b.qty * b.price)}</small></span><button class="svB warn" data-m="${svJ({ t: 'act', st, a: 'unbid', id: b.id })}">ยกเลิก</button></div>`).join('') : ''}`;
  }
  const pick = (me.jobs || []).some(j => j.mine && j.state === 'taken' && j.src === 'market') ? `<div class="svRow hot"><i>🛵</i><span><b>มีของต้องไปส่ง</b>รับของจากตลาดก่อนออกรถ</span><button class="svB" data-m="${svJ({ t: 'act', st, a: 'pickup' })}">รับของ</button></div>` : '', dot = tab !== 'bid' && Object.keys(me.inv || {}).some(id => me.inv[id] > 0 && mkOf(id).bp);
  return `<div class="svShop mkt noFind sv-market" style="--a1:#3F8F56;--a2:#F4FBEA;--a3:#2C6B3E;--sp:#DFF3CF"><div class="svFront"><div class="svSce"><i class="svAwn"><u></u></i><div class="svKp"${talk}><img src="${tcSrc('sri', 'h')}" style="${tcFit('sri')}" alt="" draggable="false"></div>
    <div class="svHd"><b class="svTi">ตลาดกลาง</b><div class="svSay"${talk}><p>${esc(say)}</p>${talk ? '<i class="npcTk">💬</i>' : ''}</div></div><div class="svBar"><span class="svMo">🪙 ${Math.floor(me.money).toLocaleString('en-US')}</span><span class="svTl">${tab === 'buy' || tab === 'sell' ? tb('🔍', 'ค้นหา', { fn: 'mkFind' }, find) : ''}${tb('?', 'ข้อมูลร้าน', { fn: 'svInfo' }, p.svi)}</span></div></div>
    ${p.svi ? `<div class="svInfo">${hoursTxt('market')} · ซื้อขายกันระหว่างผู้เล่น ของที่ถูกที่สุดขายออกก่อนเสมอ · ขายได้แล้วตลาดหัก 8% · วางครบ 7 วันยังไม่มีคนซื้อ ของกลับเข้ากระเป๋าให้เอง · อยากให้ไปส่งถึงที่ สั่งได้ในแอพไรเดอร์</div>` : ''}</div>
    <div class="svCats mkT">${[['buy', 'ซื้อ'], ['sell', 'ขาย'], ['bid', 'มีคนหา'], ['mine', 'แผงฉัน']].map(([k, l]) => `<button class="${tab === k ? 'on' : ''}" data-m="${svJ({ fn: 'svTab', k: 'tab', v: k })}">${l}${k === 'mine' && L.length + bids.length ? `<em>${L.length + bids.length}</em>` : k === 'bid' && dot ? '<em></em>' : ''}</button>`).join('')}</div><div class="svMain">${pick}${body}</div></div>`;
}
// ------------------------------------------------------------------ the closer looks
const mkHead = (id, s = '') => { const g = itemGrade(id); return `<div class="mkP g${g}">${mkPic(id)}</div><div class="mdX"><b>${esc(G.items[id].name)}</b><div class="mdTg">${rarTag(id)}${s}</div>`; };
const mkFx = id => { const it = G.items[id], t = [it.eat && eatText(it.eat), it.buff && buffTxt(id)].filter(Boolean).join(' · '); return t ? `<p>กินแล้ว ${t}</p>` : it.desc ? `<p>${esc(it.desc)}</p>` : ''; };
const mkStep = (id, v, top, ask) => `<div class="mkSt"><button data-m="${svJ({ fn: 'mkAdj', f: 'lq_' + id, d: -1, top })}" aria-label="ลด">−</button><input id="lq_${id}" type="number" inputmode="numeric" min="1" max="${top}" value="${v}"><button data-m="${svJ({ fn: 'mkAdj', f: 'lq_' + id, d: 1, top })}" aria-label="เพิ่ม">+</button>${top > 1 ? `<button class="w" data-m="${svJ({ fn: 'mkAdj', f: 'lq_' + id, set: ask ? 10 : top, top })}">${ask ? '×10' : 'ทั้งหมด'}</button>` : ''}</div>`;
FKPOP.mkBuy = q => {
  const id = q.id, it = G.items[id]; if (!it) return ''; const n = mkN(id), sig = mkSig(id), B0 = MKB?.id === id ? MKB : null, st = mkSt(), need = mkNeeds().get(id), have = me.inv?.[id] || 0;
  if (n && (!B0 || B0.sig !== sig) && MKB_ASK !== sig) { MKB_ASK = sig; send({ t: 'mkbook', id }); }
  const head = mkHead(id, `${need ? `<span class="nd">ใช้ใน${need}</span>` : ''}${have ? `<span>มีแล้ว ${have} ชิ้น</span>` : ''}`) + mkFx(id);
  if (!n) return `${head}<p class="mkLa">ตอนนี้ยังไม่มีผู้เล่นขายของชิ้นนี้</p>${mkCan(id) ? `<div class="fkBt">${B('ประกาศหา', { fn: 'fkPop', k: 'mkBid', id, n: q.n }, 'primary')}</div>` : ''}</div>`;
  const b = B0?.b || [], top = Math.min(50, B0?.n || 1), k = clamp(q.n || 1, 1, top), ppl = new Map(); for (const r of b) { const x = ppl.get(r.n) || { ...r, q: 0 }; x.q += r.q; ppl.set(r.n, x); }
  const sum = (() => { let t = 0, m = k; for (const r of b) { const c = Math.min(m, r.q); t += c * r.p; m -= c; } return t || mkOf(id).best * k; })(), lack = sum - me.money;
  return `${head}</div>${ppl.size ? `<div class="mkWho">${[...ppl.values()].slice(0, 3).map(r => `<div>${pplFace(r.f, r.n)}<span><b data-raw>${esc(r.n)}</b><small>มี ${r.q} ชิ้น</small></span><em>${money(r.p)}</em></div>`).join('')}${ppl.size > 3 ? `<p>และอีก ${ppl.size - 3} คน</p>` : ''}</div>` : ''}
    <div class="mkBox">${top > 1 ? `<div class="mkSt"><button data-m="${svJ({ fn: 'fkPopSet', set: { n: Math.max(1, k - 1) } })}" aria-label="ลด" ${k < 2 ? 'disabled' : ''}>−</button><b>${k}</b><button data-m="${svJ({ fn: 'fkPopSet', set: { n: Math.min(top, k + 1) } })}" aria-label="เพิ่ม" ${k >= top ? 'disabled' : ''}>+</button>${[5, 10, 50].filter(x => x <= top).slice(-2).map(x => `<button class="w" data-m="${svJ({ fn: 'fkPopSet', set: { n: x } })}">×${x}</button>`).join('')}</div>` : ''}
      ${lack > 0 ? `<p class="mkLa">เงินสดยังขาดอีก ${money(lack)}</p>` : ''}<div class="fkBt">${`<button class="primary" data-sure="1" data-m="${svJ({ t: 'act', st, a: 'buy', item: id, qty: k })}" ${lack > 0 && me.money < mkOf(id).best ? 'disabled' : ''}>ซื้อ ${k > 1 ? `${k} ชิ้น ` : ''}${money(sum)}</button>`}</div></div>`;
};
FKPOP.mkSell = q => {
  const id = q.id, n = me.inv?.[id] || 0, m = mkOf(id), st = mkSt(); if (!n || !mkCan(id)) return '';
  const sug = mkN(id) ? Math.max(1, m.best - 1) : mkRef(id), pr = q.pr || sug, k = clamp(q.n || n, 1, n), full = (me.listings || []).length >= MK_MAX;
  if (LOCKS.has(id)) return `${mkHead(id, `<span>มี ${n} ชิ้น</span>`)}<p class="mkLa">คุณล็อกของชิ้นนี้ไว้ ปลดล็อกในกระเป๋าก่อนถึงจะขายได้</p></div>`;
  return `${mkHead(id, `<span>มี ${n} ชิ้น</span>${mkN(id) ? `<span>คนอื่นขายถูกสุด ${money(m.best)}</span>` : '<span>ยังไม่มีใครขาย</span>'}`)}</div><div class="mkBox"><label>ขายกี่ชิ้น</label>${mkStep(id, k, n)}</div>
    ${m.bp ? `<div class="mkWay buy"><span><b>มีคนหาอยู่ ให้ชิ้นละ ${money(m.bp)}</b><small>ได้ทันทีราว <em data-mk="fill"></em></small></span><button class="primary" data-m="${svJ({ fn: 'mkFill', st, item: id, max: n })}">ขายให้เลย</button></div>` : ''}
    <div class="mkWay best"><span><b>วางขายให้ผู้เล่น</b><small>ขายหมดได้ <em data-mk="list"></em></small></span><div class="mkPr"><small>ชิ้นละ</small><button data-m="${svJ({ fn: 'mkAdj', f: 'lp_' + id, k: .9 })}" aria-label="ลด 10%">−</button><input id="lp_${id}" type="number" inputmode="numeric" min="1" value="${pr}"><button data-m="${svJ({ fn: 'mkAdj', f: 'lp_' + id, k: 1.1 })}" aria-label="เพิ่ม 10%">+</button><button class="w" data-m="${svJ({ fn: 'mkAdj', f: 'lp_' + id, set: mkRef(id) })}">ราคาตลาด</button></div><button class="primary" data-m="${svJ({ fn: 'mkList', st, item: id, max: n })}" ${full ? 'disabled' : ''}>${full ? 'แผงเต็มแล้ว 8 ช่อง' : 'วางขาย'}</button></div>
    <div class="mkWay"><span><b>ขายให้เจ๊ศรี ชิ้นละ ${money(mkNpcSum(id, 1))}</b><small>ได้ทันทีราว <em data-mk="npc"></em></small></span><button data-m="${svJ({ fn: 'npcSell', st, item: id, max: n })}">ขายเลย</button></div>`;
};
FKPOP.mkBid = q => {
  const id = G.items[q.id] ? q.id : '', st = mkSt(), s = (q.q || '').trim();
  if (!id) return `<div class="mdX"><b>อยากได้อะไร</b><p>พิมพ์ชื่อของ แล้วแตะเลือก</p></div><div class="mkBox"><input id="mkQ" type="search" placeholder="เช่น ข้าว ไข่ แซลมอน" value="${esc(q.q || '')}" autocomplete="off"></div><div class="mkPk" id="mkPk">${mkPicks(s)}</div>`;
  const pr = q.pr || mkRef(id), n = q.n || 1, m = mkOf(id);
  return `${mkHead(id, `<span>ราคาตลาดราว ${money(mkRef(id))}</span>${mkN(id) ? `<span>มีคนขายอยู่ ${money(m.best)}</span>` : ''}`)}</div><div class="mkBox"><label>อยากได้กี่ชิ้น</label>${mkStep(id, n, 500, 1)}<label>ให้ชิ้นละ</label><div class="mkSt"><button data-m="${svJ({ fn: 'mkAdj', f: 'lp_' + id, k: .9 })}" aria-label="ลด 10%">−</button><input id="lp_${id}" type="number" inputmode="numeric" min="1" value="${pr}"><button data-m="${svJ({ fn: 'mkAdj', f: 'lp_' + id, k: 1.1 })}" aria-label="เพิ่ม 10%">+</button><button class="w" data-m="${svJ({ fn: 'mkAdj', f: 'lp_' + id, set: mkRef(id) })}">ราคาตลาด</button></div>
    <p class="mkLa">กันเงินไว้ <em data-mk="bid"></em> ไม่มีคนขายใน 3 วัน คืนให้ครบ</p><div class="fkBt"><button class="primary" data-sure="1" data-m="${svJ({ fn: 'mkBidGo', st, item: id })}">ประกาศหา</button></div></div>`;
};
const mkPicks = s => { const t = s.toLowerCase(), en = window.LT_LANG === 'en', L = Object.keys(G.items).filter(id => mkCan(id) && G.items[id].kind !== 'gear' && (!t || G.items[id].name.toLowerCase().includes(t) || en && String(tr(G.items[id].name)).toLowerCase().includes(t))); const need = mkNeeds();
  return (t ? L : [...[...need.keys()].filter(mkCan), ...L.filter(id => !need.has(id) && !mkN(id) && !mkOf(id).bp && !G.items[id].menu && G.items[id].base < 1000)]).slice(0, 12).map(id => `<button data-m="${svJ({ fn: 'fkPop', k: 'mkBid', id })}"><span class="svPic">${mkPic(id)}</span><b>${esc(G.items[id].name)}</b></button>`).join('') || (t ? '<p>ไม่เจอชื่อนี้ ลองพิมพ์สั้นลง</p>' : ''); };
// the numbers under the ways to sell follow what is typed, without drawing the window again (the keyboard stays up)
function mkBind(root) {
  const id = panel?.pop?.id, q = $('#lq_' + id), p = $('#lp_' + id), set = (k, v) => { const e = root.querySelector(`[data-mk="${k}"]`); if (e) e.textContent = money(v); };
  if (root.id === 'fkPop' && id && (q || p)) {
    const live = () => { const n = Math.max(0, Math.floor(+q?.value || 0)), v = Math.max(0, Math.floor(+p?.value || 0)), m = mkOf(id); if (panel?.pop) { panel.pop.n = n || undefined; panel.pop.pr = v || undefined; }
      set('list', Math.floor(v * MK_NET) * n); set('npc', mkNpcSum(id, Math.min(n, 5000))); set('fill', Math.floor(Math.min(n, m.bn || 0) * (m.bp || 0) * MK_NET)); set('bid', n * v); };
    for (const e of [q, p]) if (e) e.oninput = live; mkBind.live = live; live();
  }
  const f = root.querySelector('#mkQ'); if (f) f.oninput = () => { panel.pop.q = f.value; const b = $('#mkPk'); b.innerHTML = mkPicks(f.value.trim()); bindPanel(b); };
}
const mkVal = k => Math.floor(+$('#' + k)?.value || 0);
Object.assign(FN, {
  mkFind() { if (!panel) return; panel.find = !(panel.find || panel.q); if (!panel.find) panel.q = ''; refreshPanel(true); if (panel.find) $('#mSearch')?.focus(); },
  mkAdj(m) { const i = $('#' + m.f); if (!i) return; const v = +i.value || 0; i.value = Math.max(1, Math.min(m.top || 1e9, Math.round(m.set || (m.k ? m.k > 1 ? Math.max(v + 1, v * m.k) : v * m.k : v + m.d)))); mkBind.live?.(); },
  mkFill(m) { send({ t: 'act', st: m.st, a: 'fill', item: m.item, qty: clamp(mkVal('lq_' + m.item), 1, m.max) }); },
  mkList(m) { send({ t: 'act', st: m.st, a: 'list', item: m.item, qty: clamp(mkVal('lq_' + m.item), 1, m.max), price: mkVal('lp_' + m.item) }); },
  mkBidGo(m) { send({ t: 'act', st: m.st, a: 'bid', item: m.item, qty: mkVal('lq_' + m.item), price: mkVal('lp_' + m.item) }); },
});
